const { withTransaction } = require('../../config/db');

const AppError = require('../../utils/AppError'),
  repo = require('./allotments.repository');

/** Allots a student to an available room and updates occupancy atomically. */

async function allotRoom({ studentId, roomId, userId }) {
  return withTransaction(async (c) => {
    const s = await repo.findStudentForUpdate(c, studentId);
    if (!s) throw new AppError('Student not found', 404);
    if (await repo.findActive(c, studentId)) throw new AppError('Student already has a room', 409);
    const r = await repo.findRoomForUpdate(c, roomId);
    if (!r) throw new AppError('Room not found', 404);
    if (r.status !== 'AVAILABLE' || r.current_occupancy >= r.capacity)
      throw new AppError('Room is full or unavailable', 409);
    if (r.hostel_gender !== s.gender) throw new AppError('Room not allowed for this student', 409);
    if (r.allowed_year && r.allowed_year !== s.year)
      throw new AppError('Room is reserved for another academic year', 409);
    const a = await repo.create(c, studentId, roomId);
    await repo.increment(c, roomId);
    await repo.audit(c, userId, 'ROOM_ALLOTTED', 'room_allotments', a.id);
    return a;
  });
}

/** Vacates an active room and decreases its occupancy atomically. */

async function vacateRoom(id, user) {
  return withTransaction(async (c) => {
    const a = await repo.findAllotmentForUpdate(c, id);
    if (!a || a.status !== 'ACTIVE') throw new AppError('Active allotment not found', 404);
    const result = await repo.vacate(c, id);
    await repo.decrement(c, a.room_id);
    await repo.audit(c, user, 'ROOM_VACATED', 'room_allotments', id);
    return result;
  });
}

/** Submits a room change request for the signed-in student. */

async function requestRoomChange(user, { requestedRoomId, reason }) {
  const sid = await repo.findStudentId(user);
  if (!sid) throw new AppError('Student record not found', 404);
  return withTransaction(async (c) => {
    await repo.findStudentForUpdate(c, sid);
    const a = await repo.findActive(c, sid);
    if (!a) throw new AppError('You do not have an active room', 409);
    const target = await repo.findRoomForUpdate(c, requestedRoomId);
    if (!target) throw new AppError('Requested room not found', 404);
    if (a.room_id === requestedRoomId)
      throw new AppError('Requested room is already assigned', 400);
    return repo.createChange(c, sid, a.room_id, requestedRoomId, reason);
  });
}

/** Decides a pending change and moves room occupancy in the same transaction. */

async function decideRoomChange(id, status, user) {
  return withTransaction(async (c) => {
    const q = await repo.findChangeForUpdate(c, id);
    if (!q) throw new AppError('Room change request not found', 404);
    if (q.status !== 'PENDING') throw new AppError('Request was already decided', 409);
    if (status === 'REJECTED') return repo.decideChange(c, id, status, user);
    const s = await repo.findStudentForUpdate(c, q.student_id),
      a = await repo.findActive(c, q.student_id);
    if (!a || a.room_id !== q.current_room_id)
      throw new AppError('Current room assignment changed', 409);
    const r = await repo.findRoomForUpdate(c, q.requested_room_id);
    if (!r) throw new AppError('Requested room not found', 404);
    if (r.status !== 'AVAILABLE' || r.current_occupancy >= r.capacity)
      throw new AppError('Requested room is full or unavailable', 409);
    if (r.hostel_gender !== s.gender) throw new AppError('Room not allowed for this student', 409);
    if (r.allowed_year && r.allowed_year !== s.year)
      throw new AppError('Room is reserved for another academic year', 409);
    await repo.vacate(c, a.id);
    await repo.decrement(c, a.room_id);
    const next = await repo.create(c, q.student_id, r.id);
    await repo.increment(c, r.id);
    const request = await repo.decideChange(c, id, status, user);
    await repo.audit(c, user, 'ROOM_CHANGED', 'room_allotments', next.id);
    return { request, allotment: next };
  });
}

/** Returns the student's active room. */

async function getMyRoom(user) {
  return repo.findMyRoom(user);
}

/** Lists room change requests for warden review. */

async function listRoomChanges(query, user) {
  const sid = user.role === 'STUDENT' ? await repo.findStudentId(user.id) : null;
  if (user.role === 'STUDENT' && !sid) throw new AppError('Student record not found', 404);
  return repo.listChanges(query, sid);
}

module.exports = {
  allotRoom,
  vacateRoom,
  requestRoomChange,
  decideRoomChange,
  getMyRoom,
  listRoomChanges,
};

module.exports.listAllotments = (query) => repo.listAllotments(query);
