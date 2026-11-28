const s = require('./allotments.service');

async function allot(req, res) {
  res.status(201).json({
    success: true,
    data: await s.allotRoom({ ...req.body, userId: req.user.id }),
    message: 'Room allotted successfully',
  });
}

async function vacate(req, res) {
  res.json({
    success: true,
    data: await s.vacateRoom(+req.params.id, req.user.id),
    message: 'Room vacated successfully',
  });
}

async function myRoom(req, res) {
  res.json({ success: true, data: await s.getMyRoom(req.user.id) });
}

async function createChange(req, res) {
  res.status(201).json({ success: true, data: await s.requestRoomChange(req.user.id, req.body) });
}

async function decideChange(req, res) {
  res.json({
    success: true,
    data: await s.decideRoomChange(+req.params.id, req.body.decision, req.user.id),
  });
}

async function listChanges(req, res) {
  res.json({ success: true, data: await s.listRoomChanges(req.query, req.user) });
}

async function list(req, res) {
  res.json({ success: true, data: await s.listAllotments(req.query) });
}

module.exports = { allot, vacate, myRoom, createChange, decideChange, listChanges, list };
