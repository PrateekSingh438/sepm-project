const s = require('./notices.service');

async function create(req, res) {
  res.status(201).json({ success: true, data: await s.create(req.user.id, req.body) });
}

async function list(req, res) {
  res.json({ success: true, data: await s.list(req.query) });
}

module.exports = { create, list };
