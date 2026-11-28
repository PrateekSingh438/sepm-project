const db = require('../../config/db'),
  { getPagination } = require('../../utils/pagination');

async function create(input) {
  const { rows } = await db.query(
    'INSERT INTO visitors(student_id,visitor_name,relation) VALUES($1,$2,$3) RETURNING *',
    [input.studentId, input.visitorName, input.relation || null]
  );
  return rows[0];
}

async function list(query) {
  const { page, limit, offset } = getPagination(query);
  const { rows } = await db.query(
    'SELECT v.*,s.reg_no,u.name AS student_name FROM visitors v JOIN students s ON s.id=v.student_id JOIN users u ON u.id=s.user_id ORDER BY v.in_time DESC LIMIT $1 OFFSET $2',
    [limit, offset]
  );
  const count = await db.query('SELECT COUNT(*)::int AS total FROM visitors');
  return { items: rows, page, limit, total: count.rows[0].total };
}

async function exit(id) {
  const { rows } = await db.query(
    'UPDATE visitors SET out_time=NOW() WHERE id=$1 AND out_time IS NULL AND NOW()>in_time RETURNING *',
    [id]
  );
  return rows[0];
}

module.exports = { create, list, exit };
