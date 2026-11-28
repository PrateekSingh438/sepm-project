const service = require('./students.service');

async function create(req, res) {
  res.status(201).json({
    success: true,
    data: await service.createStudent(req.body),
    message: 'Student created successfully',
  });
}

async function list(req, res) {
  res.json({ success: true, data: await service.listStudents(req.query) });
}

async function get(req, res) {
  res.json({ success: true, data: await service.getStudent(Number(req.params.id), req.user) });
}

async function update(req, res) {
  res.json({ success: true, data: await service.updateStudent(Number(req.params.id), req.body) });
}

module.exports = { create, list, get, update };

module.exports.directory = async (req, res) =>
  res.json({ success: true, data: await service.directory(req.query) });

module.exports.mine = async (req, res) =>
  res.json({ success: true, data: await service.getMine(req.user.id) });
