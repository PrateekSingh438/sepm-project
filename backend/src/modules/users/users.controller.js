const service = require('./users.service');
async function create(req, res) { res.status(201).json({ success: true, data: await service.createUser(req.body), message: 'User created successfully' }); }
async function update(req, res) { res.json({ success: true, data: await service.updateUser(Number(req.params.id), req.body) }); }
module.exports = { create, update };
