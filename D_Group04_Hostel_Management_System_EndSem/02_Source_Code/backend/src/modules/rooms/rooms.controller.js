const service = require('./rooms.service');

async function createHostel(req, res) {
  res.status(201).json({ success: true, data: await service.createHostel(req.body) });
}

async function listHostels(req, res) {
  res.json({ success: true, data: await service.listHostels(req.query) });
}

async function createRoom(req, res) {
  res.status(201).json({ success: true, data: await service.createRoom(req.body) });
}

async function listRooms(req, res) {
  res.json({ success: true, data: await service.listRooms(req.query) });
}

async function updateRoom(req, res) {
  res.json({ success: true, data: await service.updateRoom(Number(req.params.id), req.body) });
}

module.exports = { createHostel, listHostels, createRoom, listRooms, updateRoom };

module.exports.updateHostel = async (req, res) =>
  res.json({ success: true, data: await service.updateHostel(+req.params.id, req.body) });
