const { withTransaction } = require('../../config/db'),
  AppError = require('../../utils/AppError'),
  repo = require('./leaves.repository');

/** Checks whether a leave interval overlaps pending or approved requests. */

function hasLeaveOverlap(fromDate, toDate, existing) {
  return existing.some((item) => item.from_date <= toDate && item.to_date >= fromDate);
}

/** Validates date order and that leave begins today or later. */

function validateLeaveDates(fromDate, toDate, today = new Date().toISOString().slice(0, 10)) {
  if (fromDate < today) throw new AppError('Leave cannot start in the past', 400);
  if (fromDate > toDate) throw new AppError('From date must not be after to date', 400);
}

/** Creates a leave request after checking active overlaps. */

async function requestLeave(user, input) {
  validateLeaveDates(input.fromDate, input.toDate);
  const sid = await repo.studentId(user);
  if (!sid) throw new AppError('Student record not found', 404);
  return withTransaction(async (c) => {
    await repo.lockStudent(c, sid);
    const existing = await repo.findOverlaps(c, sid, input.fromDate, input.toDate);
    if (hasLeaveOverlap(input.fromDate, input.toDate, existing))
      throw new AppError('Leave overlaps an existing pending or approved request', 409);
    return repo.create(c, sid, input);
  });
}

/** Lists the signed-in student's leave requests. */

async function listMine(user, query) {
  const sid = await repo.studentId(user);
  if (!sid) throw new AppError('Student record not found', 404);
  return repo.listMine(sid, query);
}

/** Lists leave requests for staff review. */

async function list(query) {
  return repo.list(query);
}

/** Decides a pending leave request and records an audit entry. */

async function decide(id, status, user) {
  return withTransaction(async (c) => {
    const leave = await repo.findPending(c, id);
    if (!leave) throw new AppError('Leave request not found', 404);
    if (leave.status !== 'PENDING') throw new AppError('Leave request was already decided', 409);
    const result = await repo.decide(c, id, status, user);
    await repo.audit(c, user, id);
    return result;
  });
}

/** Cancels a pending leave request owned by the signed-in student. */

async function cancel(id, userId) {
  return withTransaction(async (c) => {
    const leave = await repo.findOwnerForUpdate(c, id);
    if (!leave) throw new AppError('Leave request not found', 404);
    if (leave.user_id !== userId)
      throw new AppError('You can only cancel your own leave request', 403);
    if (leave.status !== 'PENDING')
      throw new AppError('Only pending leave requests can be cancelled', 409);
    const removed = await repo.remove(c, id);
    await repo.audit(c, userId, id, 'LEAVE_CANCELLED');
    return removed;
  });
}

/** Returns approved outpasses that include today. */

async function todayOutpasses() {
  return repo.todayOutpasses();
}

module.exports = {
  validateLeaveDates,
  hasLeaveOverlap,
  requestLeave,
  listMine,
  list,
  decide,
  cancel,
  todayOutpasses,
};
