const db = require('../../config/db'),
  { getPagination } = require('../../utils/pagination');

async function studentId(user) {
  const { rows } = await db.query('SELECT id FROM students WHERE user_id=$1', [user]);
  return rows[0]?.id;
}

async function create(c, sid, input) {
  const { rows } = await c.query(
    'INSERT INTO leave_requests(student_id,from_date,to_date,reason) VALUES($1,$2,$3,$4) RETURNING *',
    [sid, input.fromDate, input.toDate, input.reason]
  );
  return rows[0];
}

async function lockStudent(c, id) {
  await c.query('SELECT id FROM students WHERE id=$1 FOR UPDATE', [id]);
}

async function findOverlaps(c, sid, start, end) {
  const { rows } = await c.query(
    'SELECT from_date::text AS from_date,to_date::text AS to_date FROM leave_requests WHERE student_id=$1 AND status IN ($4,$5) AND from_date<=$3 AND to_date>=$2',
    [sid, start, end, 'PENDING', 'APPROVED']
  );
  return rows;
}

async function listMine(sid, query) {
  const { page, limit, offset } = getPagination(query);
  const { rows } = await db.query(
    'SELECT * FROM leave_requests WHERE student_id=$1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
    [sid, limit, offset]
  );
  const count = await db.query(
    'SELECT COUNT(*)::int AS total FROM leave_requests WHERE student_id=$1',
    [sid]
  );
  return { items: rows, page, limit, total: count.rows[0].total };
}

async function list(query) {
  const { page, limit, offset } = getPagination(query),
    status = query.status || null;
  const { rows } = await db.query(
    'SELECT l.*,s.reg_no,u.name AS student_name FROM leave_requests l JOIN students s ON s.id=l.student_id JOIN users u ON u.id=s.user_id WHERE ($1::text IS NULL OR l.status=$1) ORDER BY l.created_at DESC LIMIT $2 OFFSET $3',
    [status, limit, offset]
  );
  const count = await db.query(
    'SELECT COUNT(*)::int AS total FROM leave_requests WHERE ($1::text IS NULL OR status=$1)',
    [status]
  );
  return { items: rows, page, limit, total: count.rows[0].total };
}

async function findPending(c, id) {
  const { rows } = await c.query('SELECT * FROM leave_requests WHERE id=$1 FOR UPDATE', [id]);
  return rows[0];
}

async function decide(c, id, status, user) {
  const { rows } = await c.query(
    'UPDATE leave_requests SET status=$1,decided_by=$2 WHERE id=$3 RETURNING *',
    [status, user, id]
  );
  return rows[0];
}

async function findOwnerForUpdate(c, id) {
  const { rows } = await c.query(
    'SELECT l.*,s.user_id FROM leave_requests l JOIN students s ON s.id=l.student_id WHERE l.id=$1 FOR UPDATE OF l',
    [id]
  );
  return rows[0];
}

async function remove(c, id) {
  const { rows } = await c.query('DELETE FROM leave_requests WHERE id=$1 RETURNING *', [id]);
  return rows[0];
}

async function audit(c, user, id, action = 'LEAVE_DECIDED') {
  await c.query('INSERT INTO audit_logs(user_id,action,entity,entity_id) VALUES($1,$2,$3,$4)', [
    user,
    action,
    'leave_requests',
    id,
  ]);
}

async function todayOutpasses() {
  const { rows } = await db.query(
    'SELECT l.*,u.name AS student_name,s.reg_no FROM leave_requests l JOIN students s ON s.id=l.student_id JOIN users u ON u.id=s.user_id WHERE l.status=$1 AND CURRENT_DATE BETWEEN l.from_date AND l.to_date ORDER BY l.from_date',
    ['APPROVED']
  );
  return rows;
}

module.exports = {
  studentId,
  create,
  lockStudent,
  findOverlaps,
  listMine,
  list,
  findPending,
  findOwnerForUpdate,
  remove,
  decide,
  audit,
  todayOutpasses,
};
