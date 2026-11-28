const db = require('../../config/db');

const { getPagination } = require('../../utils/pagination');

async function createHostel(input) {
  const { rows } = await db.query(
    'INSERT INTO hostels(name,gender_type,total_floors,warden_id) VALUES($1,$2,$3,$4) RETURNING *',
    [input.name, input.gender_type, input.total_floors, input.warden_id || null]
  );

  return rows[0];
}

async function listHostels(query) {
  const { page, limit, offset } = getPagination(query);
  const { rows } = await db.query(
    'SELECT h.*,u.name AS warden_name FROM hostels h LEFT JOIN users u ON u.id=h.warden_id ORDER BY h.name LIMIT $1 OFFSET $2',
    [limit, offset]
  );
  const count = await db.query('SELECT COUNT(*)::int AS total FROM hostels');
  return { items: rows, page, limit, total: count.rows[0].total };
}

async function createRoom(input) {
  const { rows } = await db.query(
    'INSERT INTO rooms(hostel_id,room_number,floor,capacity,allowed_year) VALUES($1,$2,$3,$4,$5) RETURNING *',
    [input.hostel_id, input.room_number, input.floor, input.capacity, input.allowed_year || null]
  );
  return rows[0];
}

async function listRooms(query) {
  const { page, limit, offset } = getPagination(query);

  const hostelId = query.hostelId ? Number(query.hostelId) : null;

  const vacant = query.vacant === 'true';

  const { rows } = await db.query(
    "SELECT r.*,h.name AS hostel_name,h.gender_type FROM rooms r JOIN hostels h ON h.id=r.hostel_id WHERE ($1::int IS NULL OR r.hostel_id=$1) AND ($5::int IS NULL OR r.floor=$5) AND ($6::int IS NULL OR r.capacity=$6) AND (NOT $2::boolean OR (r.current_occupancy < r.capacity AND r.status='AVAILABLE')) ORDER BY h.name,r.floor,r.room_number LIMIT $3 OFFSET $4",
    [hostelId, vacant, limit, offset, query.floor ?? null, query.capacity ?? null]
  );

  const count = await db.query(
    "SELECT COUNT(*)::int AS total FROM rooms r WHERE ($1::int IS NULL OR r.hostel_id=$1) AND ($3::int IS NULL OR r.floor=$3) AND ($4::int IS NULL OR r.capacity=$4) AND (NOT $2::boolean OR (r.current_occupancy < r.capacity AND r.status='AVAILABLE'))",
    [hostelId, vacant, query.floor ?? null, query.capacity ?? null]
  );

  return { items: rows, page, limit, total: count.rows[0].total };
}

async function updateRoom(id, input) {
  const { rows } = await db.query(
    'UPDATE rooms SET floor=$1,capacity=$2,status=$3,allowed_year=$5 WHERE id=$4 AND current_occupancy <= $2 RETURNING *',
    [input.floor, input.capacity, input.status, id, input.allowed_year || null]
  );
  return rows[0];
}

module.exports = { createHostel, listHostels, createRoom, listRooms, updateRoom };

async function updateHostel(id, input) {
  return (
    await db.query(
      'UPDATE hostels SET name=$1,total_floors=$2,warden_id=$3 WHERE id=$4 AND NOT EXISTS(SELECT 1 FROM rooms WHERE hostel_id=$4 AND floor>$2) RETURNING *',
      [input.name, input.total_floors, input.warden_id || null, id]
    )
  ).rows[0];
}

module.exports.updateHostel = updateHostel;

module.exports.findRoom = async (id) =>
  (await db.query('SELECT * FROM rooms WHERE id=$1', [id])).rows[0];

module.exports.findHostel = async (id) =>
  (await db.query('SELECT * FROM hostels WHERE id=$1', [id])).rows[0];

module.exports.hasIneligibleOccupant = async (id, year) =>
  (
    await db.query(
      "SELECT a.id FROM room_allotments a JOIN students s ON s.id=a.student_id WHERE a.room_id=$1 AND a.status='ACTIVE' AND s.year<>$2",
      [id, year]
    )
  ).rowCount > 0;
