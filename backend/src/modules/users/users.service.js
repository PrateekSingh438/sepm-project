const bcrypt = require('bcrypt');
const AppError = require('../../utils/AppError');
const repo = require('./users.repository');

/** Creates an account with a bcrypt password hash. */
async function createUser(input) {
  return repo.create({ ...input, passwordHash: await bcrypt.hash(input.password, 10) });
}

/** Updates the supported account profile fields. */
async function updateUser(id, input) {
  const user = await repo.update(id, input);
  if (!user) throw new AppError('User not found', 404);
  return user;
}

module.exports = { createUser, updateUser };
