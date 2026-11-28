const s = require('./visitors.service');

async function create(req, res) {
  res.status(201).json({ success: true, data: await s.create(req.body) });
}

async function list(req, res) {
  res.json({ success: true, data: await s.list(req.query) });
}

async function exit(req, res) {
  res.json({ success: true, data: await s.exit(+req.params.id) });
}

module.exports = { create, list, exit };
