const repo = require('./notices.repository');

/** Publishes a notice as the signed-in staff user. */

async function create(user, input) {
  return repo.create(user, input);
}

/** Lists notices newest first. */

async function list(query) {
  return repo.list(query);
}

module.exports = { create, list };
