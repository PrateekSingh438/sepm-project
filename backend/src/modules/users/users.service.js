const bcrypt = require('bcrypt');

const AppError = require('../../utils/AppError');

const repo = require('./users.repository');

/** Creates an account with a bcrypt password hash. */

async function createUser(input) {
  return repo.create({ ...input, passwordHash: await bcrypt.hash(input.password, 10) });
}

/** Updates the supported account profile fields. */

async function updateUser(id, input) {
  if (input.role !== 'STUDENT' && (await repo.hasStudent(id)))
    throw new AppError('A student profile must retain its student role', 409);

  const user = await repo.update(id, input);

  if (!user) throw new AppError('User not found', 404);

  return user;
}

async function listUsers(query) {
  return repo.list(query);
}

module.exports = { createUser, updateUser, listUsers };

module.exports.staff = () => repo.staff();
