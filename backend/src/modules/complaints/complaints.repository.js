const db = require('../../config/db'),
  { getPagination } = require('../../utils/pagination');

async function studentId(user) {
  const { rows } = await db.query('SELECT id FROM students WHERE user_id=$1', [user]);
  return rows[0]?.id;
}

async function activeRoom(sid) {
  const { rows } = await db.query(
    'SELECT room_id FROM room_allotments WHERE student_id=$1 AND status=$2',
    [sid, 'ACTIVE']
  );
  return rows[0]?.room_id;
}

async function create(sid, roomId, input) {
  const { rows } = await db.query(
    'INSERT INTO complaints(student_id,room_id,category,description) VALUES($1,$2,$3,$4) RETURNING *',
    [sid, roomId || null, input.category, input.description]
  );
  return rows[0];
}

async function list(query) {
  const { page, limit, offset } = getPagination(query);
  const status = query.status?.trim() || null;
  const category = query.category?.trim() || null;
  const q = query.q?.trim() ? `%${query.q.trim()}%` : null;
  const { rows } = await db.query(
    'SELECT c.*,s.reg_no,u.name AS student_name,staff.name AS assigned_name,r.room_number,h.name AS hostel_name FROM complaints c JOIN students s ON s.id=c.student_id JOIN users u ON u.id=s.user_id LEFT JOIN users staff ON staff.id=c.assigned_to LEFT JOIN rooms r ON r.id=c.room_id LEFT JOIN hostels h ON h.id=r.hostel_id WHERE ($1::int IS NULL OR c.student_id=$1) AND ($2::int IS NULL OR c.assigned_to=$2) AND ($5::text IS NULL OR c.status=$5) AND ($6::text IS NULL OR c.category=$6) AND ($7::text IS NULL OR u.name ILIKE $7 OR c.description ILIKE $7 OR c.category ILIKE $7) ORDER BY c.created_at DESC LIMIT $3 OFFSET $4',
    [query.studentId || null, query.assignedTo || null, limit, offset, status, category, q]
  );
  const count = await db.query(
    'SELECT COUNT(*)::int AS total FROM complaints c JOIN students s ON s.id=c.student_id JOIN users u ON u.id=s.user_id WHERE ($1::int IS NULL OR c.student_id=$1) AND ($2::int IS NULL OR c.assigned_to=$2) AND ($3::text IS NULL OR c.status=$3) AND ($4::text IS NULL OR c.category=$4) AND ($5::text IS NULL OR u.name ILIKE $5 OR c.description ILIKE $5 OR c.category ILIKE $5)',
    [query.studentId || null, query.assignedTo || null, status, category, q]
  );
  return { items: rows, page, limit, total: count.rows[0].total };
}

async function maintenanceUser(id) {
  const { rows } = await db.query(
    'SELECT id FROM users WHERE id=$1 AND role=$2 AND is_active=TRUE',
    [id, 'MAINTENANCE']
  );
  return rows[0];
}

async function find(id) {
  const { rows } = await db.query('SELECT * FROM complaints WHERE id=$1', [id]);
  return rows[0];
}

async function assign(id, staff) {
  const { rows } = await db.query(
    'UPDATE complaints SET assigned_to=$1,status=$2 WHERE id=$3 AND status=$4 RETURNING *',
    [staff, 'IN_PROGRESS', id, 'OPEN']
  );
  return rows[0];
}

async function resolve(id, staff) {
  const { rows } = await db.query(
    'UPDATE complaints SET status=$1 WHERE id=$2 AND status=$3 AND assigned_to=$4 RETURNING *',
    ['RESOLVED', id, 'IN_PROGRESS', staff]
  );
  return rows[0];
}

module.exports = { studentId, activeRoom, create, list, maintenanceUser, find, assign, resolve };
