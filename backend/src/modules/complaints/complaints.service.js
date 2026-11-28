const AppError = require('../../utils/AppError'),
  repo = require('./complaints.repository');

/** Creates a complaint for the student's current room. */

async function create(user, input) {
  const sid = await repo.studentId(user);
  if (!sid) throw new AppError('Student record not found', 404);
  const room = await repo.activeRoom(sid);
  return repo.create(sid, room, input);
}

/** Lists complaints limited to the caller's assigned or owned records. */

async function list(user, query = {}) {
  if (user.role === 'STUDENT') {
    const id = await repo.studentId(user.id);
    if (!id) throw new AppError('Student record not found', 404);
    return repo.list({ ...query, studentId: id });
  }
  if (user.role === 'MAINTENANCE') return repo.list({ ...query, assignedTo: user.id });
  return repo.list(query);
}

/** Assigns an open complaint to an active maintenance account. */

async function assign(id, staff) {
  if (!(await repo.maintenanceUser(staff)))
    throw new AppError('Active maintenance user not found', 404);
  if (!(await repo.find(id))) throw new AppError('Complaint not found', 404);
  const result = await repo.assign(id, staff);
  if (!result) throw new AppError('Only open complaints can be assigned', 409);
  return result;
}

/** Resolves an in-progress complaint assigned to the signed-in staff member. */

async function resolve(id, user) {
  const complaint = await repo.find(id);
  if (!complaint) throw new AppError('Complaint not found', 404);
  if (complaint.assigned_to !== user.id)
    throw new AppError('Complaint is assigned to another staff member', 403);
  const result = await repo.resolve(id, user.id);
  if (!result) throw new AppError('Only in-progress complaints can be resolved', 409);
  return result;
}

module.exports = { create, list, assign, resolve };
