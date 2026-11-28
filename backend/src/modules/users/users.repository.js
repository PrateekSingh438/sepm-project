const db = require('../../config/db');

async function create({ name, email, passwordHash, role, phone }) {
  const { rows } = await db.query(
    'INSERT INTO users (name, email, password_hash, role, phone) VALUES ($1,$2,$3,$4,$5) RETURNING id, name, email, role, phone, is_active',
    [name, email, passwordHash, role, phone || null]
  );

  return rows[0];
}

async function update(id, { name, phone, is_active, role }) {
  const { rows } = await db.query(
    'UPDATE users SET name=$1, phone=$2, is_active=$3, role=$4 WHERE id=$5 RETURNING id, name, email, role, phone, is_active',
    [name, phone || null, is_active, role, id]
  );

  return rows[0];
}

async function list(query) {
  const { getPagination } = require('../../utils/pagination');

  const { page, limit, offset } = getPagination(query);
  const q = query.q?.trim() ? `%${query.q.trim()}%` : null;
  const role = query.role?.trim() || null;
  const isActive =
    query.is_active === 'true' ? true : query.is_active === 'false' ? false : null;

  const { rows } = await db.query(
    'SELECT id,name,email,role,phone,is_active FROM users WHERE ($3::text IS NULL OR name ILIKE $3 OR email ILIKE $3) AND ($4::text IS NULL OR role=$4) AND ($5::boolean IS NULL OR is_active=$5) ORDER BY id LIMIT $1 OFFSET $2',
    [limit, offset, q, role, isActive]
  );

  const count = await db.query(
    'SELECT COUNT(*)::int AS total FROM users WHERE ($1::text IS NULL OR name ILIKE $1 OR email ILIKE $1) AND ($2::text IS NULL OR role=$2) AND ($3::boolean IS NULL OR is_active=$3)',
    [q, role, isActive]
  );

  return { items: rows, page, limit, total: count.rows[0].total };
}

module.exports = { create, update, list };

module.exports.hasStudent = async (id) =>
  (await db.query('SELECT id FROM students WHERE user_id=$1', [id])).rowCount > 0;

module.exports.staff = async () => ({
  items: (
    await db.query(
      "SELECT id,name,role FROM users WHERE role<>'STUDENT' AND is_active=TRUE ORDER BY name"
    )
  ).rows,
});
