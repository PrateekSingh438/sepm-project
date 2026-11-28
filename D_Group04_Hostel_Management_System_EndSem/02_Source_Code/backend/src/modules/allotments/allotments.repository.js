const db = require('../../config/db'),
  { getPagination } = require('../../utils/pagination');

async function findStudentForUpdate(c, id) {
  const { rows } = await c.query('SELECT id,gender,year FROM students WHERE id=$1 FOR UPDATE', [
    id,
  ]);
  return rows[0];
}

async function findActive(c, id) {
  const { rows } = await c.query(
    'SELECT * FROM room_allotments WHERE student_id=$1 AND status=$2 FOR UPDATE',
    [id, 'ACTIVE']
  );
  return rows[0];
}

async function findRoomForUpdate(c, id) {
  const { rows } = await c.query(
    'SELECT r.*,h.gender_type AS hostel_gender FROM rooms r JOIN hostels h ON h.id=r.hostel_id WHERE r.id=$1 FOR UPDATE OF r',
    [id]
  );
  return rows[0];
}

async function create(c, studentId, roomId) {
  const { rows } = await c.query(
    'INSERT INTO room_allotments(student_id,room_id) VALUES($1,$2) RETURNING *',
    [studentId, roomId]
  );
  return rows[0];
}

async function increment(c, id) {
  await c.query('UPDATE rooms SET current_occupancy=current_occupancy+1 WHERE id=$1', [id]);
}

async function decrement(c, id) {
  await c.query(
    'UPDATE rooms SET current_occupancy=current_occupancy-1 WHERE id=$1 AND current_occupancy>0',
    [id]
  );
}

async function findAllotmentForUpdate(c, id) {
  const { rows } = await c.query('SELECT * FROM room_allotments WHERE id=$1 FOR UPDATE', [id]);
  return rows[0];
}

async function vacate(c, id) {
  const { rows } = await c.query(
    'UPDATE room_allotments SET status=$1,to_date=CURRENT_DATE WHERE id=$2 RETURNING *',
    ['VACATED', id]
  );
  return rows[0];
}

async function audit(c, userId, action, entity, id) {
  await c.query('INSERT INTO audit_logs(user_id,action,entity,entity_id) VALUES($1,$2,$3,$4)', [
    userId,
    action,
    entity,
    id,
  ]);
}

async function createChange(c, sid, current, rid, reason) {
  const { rows } = await c.query(
    'INSERT INTO room_change_requests(student_id,current_room_id,requested_room_id,reason) VALUES($1,$2,$3,$4) RETURNING *',
    [sid, current, rid, reason]
  );
  return rows[0];
}

async function findChangeForUpdate(c, id) {
  const { rows } = await c.query('SELECT * FROM room_change_requests WHERE id=$1 FOR UPDATE', [id]);
  return rows[0];
}

async function decideChange(c, id, status, user) {
  const { rows } = await c.query(
    'UPDATE room_change_requests SET status=$1,decided_by=$2 WHERE id=$3 RETURNING *',
    [status, user, id]
  );
  return rows[0];
}

async function findStudentId(user) {
  const { rows } = await db.query('SELECT id FROM students WHERE user_id=$1', [user]);
  return rows[0]?.id;
}

async function findMyRoom(user) {
  const { rows } = await db.query(
    'SELECT a.*,r.room_number,r.floor,h.name AS hostel_name FROM room_allotments a JOIN students s ON s.id=a.student_id JOIN rooms r ON r.id=a.room_id JOIN hostels h ON h.id=r.hostel_id WHERE s.user_id=$1 AND a.status=$2',
    [user, 'ACTIVE']
  );
  const allocation = rows[0];
  if (!allocation) return null;
  const mates = (
    await db.query(
      'SELECT u.name,s.department,s.year FROM room_allotments a JOIN students s ON s.id=a.student_id JOIN users u ON u.id=s.user_id WHERE a.room_id=$1 AND a.status=$2 AND s.user_id<>$3 ORDER BY u.name',
      [allocation.room_id, 'ACTIVE', user]
    )
  ).rows;
  return {
    ...allocation,
    roommates: mates,
    roommates_summary: mates.length
      ? mates.map((m) => `${m.name} (${m.department}, Year ${m.year})`).join(', ')
      : 'None yet',
  };
}

async function listChanges(query, studentId = null) {
  const { page, limit, offset } = getPagination(query);
  const { rows } = await db.query(
    'SELECT q.*,s.reg_no,u.name AS student_name,cr.room_number AS current_room,rr.room_number AS requested_room FROM room_change_requests q JOIN students s ON s.id=q.student_id JOIN users u ON u.id=s.user_id JOIN rooms cr ON cr.id=q.current_room_id JOIN rooms rr ON rr.id=q.requested_room_id WHERE ($3::int IS NULL OR q.student_id=$3) ORDER BY q.created_at DESC LIMIT $1 OFFSET $2',
    [limit, offset, studentId]
  );
  const count = await db.query(
    'SELECT COUNT(*)::int AS total FROM room_change_requests WHERE ($1::int IS NULL OR student_id=$1)',
    [studentId]
  );
  return { items: rows, page, limit, total: count.rows[0].total };
}

module.exports = {
  findStudentForUpdate,
  findActive,
  findRoomForUpdate,
  create,
  increment,
  decrement,
  findAllotmentForUpdate,
  vacate,
  audit,
  createChange,
  findChangeForUpdate,
  decideChange,
  findStudentId,
  findMyRoom,
  listChanges,
};

async function listAllotments(query) {
  const { page, limit, offset } = getPagination(query);

  const { rows } = await db.query(
    `SELECT a.*,u.name AS student_name,s.reg_no,r.room_number,h.name AS hostel_name FROM room_allotments a JOIN students s ON s.id=a.student_id JOIN users u ON u.id=s.user_id JOIN rooms r ON r.id=a.room_id JOIN hostels h ON h.id=r.hostel_id WHERE a.status='ACTIVE' ORDER BY h.name,r.room_number LIMIT $1 OFFSET $2`,
    [limit, offset]
  );

  const count = await db.query(
    "SELECT COUNT(*)::int AS total FROM room_allotments WHERE status='ACTIVE'"
  );

  return { items: rows, page, limit, total: count.rows[0].total };
}

module.exports.listAllotments = listAllotments;
