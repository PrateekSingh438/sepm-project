const s = require('./leaves.service');

async function create(req, res) {
  res.status(201).json({
    success: true,
    data: await s.requestLeave(req.user.id, req.body),
    message: 'Leave requested successfully',
  });
}

async function mine(req, res) {
  res.json({ success: true, data: await s.listMine(req.user.id, req.query) });
}

async function list(req, res) {
  res.json({ success: true, data: await s.list(req.query) });
}

async function decide(req, res) {
  res.json({ success: true, data: await s.decide(+req.params.id, req.body.decision, req.user.id) });
}

async function cancel(req, res) {
  res.json({
    success: true,
    data: await s.cancel(Number(req.params.id), req.user.id),
    message: 'Leave request cancelled',
  });
}

async function today(req, res) {
  res.json({ success: true, data: await s.todayOutpasses() });
}

module.exports = { create, mine, list, decide, cancel, today };
