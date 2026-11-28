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

  const { rows } = await db.query(
    'SELECT id,name,email,role,phone,is_active FROM users ORDER BY id LIMIT $1 OFFSET $2',
    [limit, offset]
  );

  const count = await db.query('SELECT COUNT(*)::int AS total FROM users');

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
