const db = require('../../config/db');
const { getPagination } = require('../../utils/pagination');

async function create(client, input, passwordHash) {
  const account = await client.query('INSERT INTO users (name,email,password_hash,role,phone) VALUES ($1,$2,$3,$4,$5) RETURNING id,name,email,phone', [input.name,input.email,passwordHash,'STUDENT',input.phone || null]);
  const student = await client.query('INSERT INTO students (user_id,reg_no,department,year,gender,guardian_name,guardian_phone,address) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *', [account.rows[0].id,input.reg_no,input.department,input.year,input.gender,input.guardian_name || null,input.guardian_phone || null,input.address || null]);
  return { ...student.rows[0], user: account.rows[0] };
}

async function list(query) {
  const { page, limit, offset } = getPagination(query);
  const result = await db.query('SELECT s.*,u.name,u.email,u.phone FROM students s JOIN users u ON u.id=s.user_id ORDER BY s.id LIMIT $1 OFFSET $2', [limit,offset]);
  const count = await db.query('SELECT COUNT(*)::int AS total FROM students');
  return { items: result.rows, page, limit, total: count.rows[0].total };
}

async function findById(id) {
  const { rows } = await db.query('SELECT s.*,u.id AS account_id,u.name,u.email,u.phone FROM students s JOIN users u ON u.id=s.user_id WHERE s.id=$1', [id]);
  return rows[0];
}

async function update(id, input) {
  const { rows } = await db.query('UPDATE students SET department=$1,year=$2,guardian_name=$3,guardian_phone=$4,address=$5 WHERE id=$6 RETURNING *', [input.department,input.year,input.guardian_name || null,input.guardian_phone || null,input.address || null,id]);
  return rows[0];
}

module.exports = { create, list, findById, update };
