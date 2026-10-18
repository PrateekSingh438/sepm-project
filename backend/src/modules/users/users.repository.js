const db = require('../../config/db');

async function create({ name, email, passwordHash, role, phone }) {
  const { rows } = await db.query('INSERT INTO users (name, email, password_hash, role, phone) VALUES ($1,$2,$3,$4,$5) RETURNING id, name, email, role, phone, is_active', [name, email, passwordHash, role, phone || null]);
  return rows[0];
}

async function update(id, { name, phone, is_active, role }) {
  const { rows } = await db.query('UPDATE users SET name=$1, phone=$2, is_active=$3, role=$4 WHERE id=$5 RETURNING id, name, email, role, phone, is_active', [name, phone || null, is_active, role, id]);
  return rows[0];
}

module.exports = { create, update };
