const service = require('./auth.service');

async function login(req, res) {
  res.json({ success: true, data: await service.login(req.body) });
}

async function getMe(req, res) {
  res.json({ success: true, data: await service.getMe(req.user.id) });
}

module.exports = { login, getMe };
