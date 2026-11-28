const db = require('../../config/db');

async function findByEmail(email) {
  const { rows } = await db.query(
    'SELECT id, name, email, password_hash, role, phone, is_active FROM users WHERE LOWER(email) = LOWER($1)',
    [email]
  );

  return rows[0];
}

async function findPublicById(id) {
  const { rows } = await db.query(
    'SELECT id, name, email, role, phone FROM users WHERE id = $1 AND is_active = TRUE',
    [id]
  );

  return rows[0];
}

module.exports = { findByEmail, findPublicById };
