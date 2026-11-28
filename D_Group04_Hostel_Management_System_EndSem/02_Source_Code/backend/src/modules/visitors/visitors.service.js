const AppError = require('../../utils/AppError'),
  repo = require('./visitors.repository');

/** Logs a visitor's entry. */

async function create(input) {
  return repo.create(input);
}

/** Lists visitor entries for security staff. */

async function list(query) {
  return repo.list(query);
}

/** Logs exit once and ensures it follows the entry time. */

async function exit(id) {
  const visitor = await repo.exit(id);
  if (!visitor) throw new AppError('Visitor not found or already checked out', 409);
  return visitor;
}

module.exports = { create, list, exit };
