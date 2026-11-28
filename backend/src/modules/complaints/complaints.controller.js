const s = require('./complaints.service');

async function create(req, res) {
  res.status(201).json({ success: true, data: await s.create(req.user.id, req.body) });
}

async function list(req, res) {
  res.json({ success: true, data: await s.list(req.user, req.query) });
}

async function assign(req, res) {
  res.json({ success: true, data: await s.assign(+req.params.id, req.body.assignedTo) });
}

async function status(req, res) {
  res.json({ success: true, data: await s.resolve(+req.params.id, req.user) });
}

module.exports = { create, list, assign, status };
