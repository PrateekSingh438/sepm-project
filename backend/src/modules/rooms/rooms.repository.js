const db = require('../../config/db');
const { getPagination } = require('../../utils/pagination');

async function createHostel(input) {
  const { rows } = await db.query('INSERT INTO hostels(name,gender_type,total_floors,warden_id) VALUES($1,$2,$3,$4) RETURNING *', [input.name,input.gender_type,input.total_floors,input.warden_id || null]);
  return rows[0];
}
async function listHostels(query) { const { page, limit, offset } = getPagination(query); const { rows } = await db.query('SELECT h.*,u.name AS warden_name FROM hostels h LEFT JOIN users u ON u.id=h.warden_id ORDER BY h.name LIMIT $1 OFFSET $2', [limit, offset]); const count = await db.query('SELECT COUNT(*)::int AS total FROM hostels'); return { items: rows, page, limit, total: count.rows[0].total }; }
async function createRoom(input) { const { rows } = await db.query('INSERT INTO rooms(hostel_id,room_number,floor,capacity) VALUES($1,$2,$3,$4) RETURNING *', [input.hostel_id,input.room_number,input.floor,input.capacity]); return rows[0]; }
async function listRooms(query) {
  const { page, limit, offset } = getPagination(query);
  const hostelId = query.hostelId ? Number(query.hostelId) : null;
  const vacant = query.vacant === 'true';
  const { rows } = await db.query('SELECT r.*,h.name AS hostel_name,h.gender_type FROM rooms r JOIN hostels h ON h.id=r.hostel_id WHERE ($1::int IS NULL OR r.hostel_id=$1) AND (NOT $2::boolean OR (r.current_occupancy < r.capacity AND r.status=\'AVAILABLE\')) ORDER BY h.name,r.floor,r.room_number LIMIT $3 OFFSET $4', [hostelId,vacant,limit,offset]);
  const count = await db.query('SELECT COUNT(*)::int AS total FROM rooms r WHERE ($1::int IS NULL OR r.hostel_id=$1) AND (NOT $2::boolean OR (r.current_occupancy < r.capacity AND r.status=\'AVAILABLE\'))', [hostelId,vacant]);
  return { items: rows, page, limit, total: count.rows[0].total };
}
async function updateRoom(id, input) { const { rows } = await db.query('UPDATE rooms SET floor=$1,capacity=$2,status=$3 WHERE id=$4 AND current_occupancy <= $2 RETURNING *', [input.floor,input.capacity,input.status,id]); return rows[0]; }
module.exports = { createHostel, listHostels, createRoom, listRooms, updateRoom };
