const db = require('../../config/db');

const { getPagination } = require('../../utils/pagination');

async function create(client, input, passwordHash) {
  const account = await client.query(
    'INSERT INTO users (name,email,password_hash,role,phone) VALUES ($1,$2,$3,$4,$5) RETURNING id,name,email,phone',
    [input.name, input.email, passwordHash, 'STUDENT', input.phone || null]
  );

  const student = await client.query(
    'INSERT INTO students (user_id,reg_no,department,year,gender,guardian_name,guardian_phone,address) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',
    [
      account.rows[0].id,
      input.reg_no,
      input.department,
      input.year,
      input.gender,
      input.guardian_name || null,
      input.guardian_phone || null,
      input.address || null,
    ]
  );

  return { ...student.rows[0], user: account.rows[0] };
}

async function list(query) {
  const { page, limit, offset } = getPagination(query);
  const q = query.q?.trim() ? `%${query.q.trim()}%` : null;
  const department = query.department?.trim() ? `%${query.department.trim()}%` : null;
  const parsedYear = Number(query.year);
  const year =
    Number.isInteger(parsedYear) && parsedYear >= 1 && parsedYear <= 10 ? parsedYear : null;

  const result = await db.query(
    'SELECT s.*,u.name,u.email,u.phone FROM students s JOIN users u ON u.id=s.user_id WHERE ($3::text IS NULL OR u.name ILIKE $3 OR s.reg_no ILIKE $3 OR s.department ILIKE $3) AND ($4::text IS NULL OR s.department ILIKE $4) AND ($5::int IS NULL OR s.year=$5) ORDER BY s.id LIMIT $1 OFFSET $2',
    [limit, offset, q, department, year]
  );

  const count = await db.query(
    'SELECT COUNT(*)::int AS total FROM students s JOIN users u ON u.id=s.user_id WHERE ($1::text IS NULL OR u.name ILIKE $1 OR s.reg_no ILIKE $1 OR s.department ILIKE $1) AND ($2::text IS NULL OR s.department ILIKE $2) AND ($3::int IS NULL OR s.year=$3)',
    [q, department, year]
  );

  return { items: result.rows, page, limit, total: count.rows[0].total };
}

async function findById(id) {
  const { rows } = await db.query(
    'SELECT s.*,u.id AS account_id,u.name,u.email,u.phone FROM students s JOIN users u ON u.id=s.user_id WHERE s.id=$1',
    [id]
  );

  return rows[0];
}

async function update(client, id, input) {
  const current = await client.query(
    "SELECT a.id FROM room_allotments a JOIN rooms r ON r.id=a.room_id WHERE a.student_id=$1 AND a.status='ACTIVE' AND r.allowed_year IS NOT NULL AND r.allowed_year<>$2",
    [id, input.year]
  );
  if (current.rowCount)
    throw new (require('../../utils/AppError'))(
      'Vacate or change the year-reserved room before updating the academic year',
      409
    );
  await client.query(
    'UPDATE users SET name=COALESCE($1,name),phone=CASE WHEN $2::boolean THEN $3 ELSE phone END WHERE id=(SELECT user_id FROM students WHERE id=$4)',
    [input.name ?? null, input.phone !== undefined, input.phone || null, id]
  );
  const { rows } = await client.query(
    'UPDATE students SET department=$1,year=$2,guardian_name=$3,guardian_phone=$4,address=$5 WHERE id=$6 RETURNING *',
    [
      input.department,
      input.year,
      input.guardian_name || null,
      input.guardian_phone || null,
      input.address || null,
      id,
    ]
  );

  return rows[0];
}

async function directory(query) {
  const { page, limit, offset } = getPagination(query);
  const { rows } = await db.query(
    'SELECT s.id,s.reg_no,u.name FROM students s JOIN users u ON u.id=s.user_id ORDER BY u.name LIMIT $1 OFFSET $2',
    [limit, offset]
  );
  return { items: rows, page, limit };
}

module.exports = { create, list, findById, update, directory };

module.exports.findMine = async (userId) =>
  (
    await db.query(
      'SELECT s.*,u.name,u.email,u.phone FROM students s JOIN users u ON u.id=s.user_id WHERE s.user_id=$1',
      [userId]
    )
  ).rows[0];
