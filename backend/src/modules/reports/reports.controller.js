const s = require('./reports.service');

async function occupancy(req, res) {
  res.json({ success: true, data: await s.occupancy(req.query) });
}

async function messCount(req, res) {
  res.json({ success: true, data: await s.messCount(req.query) });
}

async function defaulters(_req, res) {
  res.json({ success: true, data: await s.defaulters() });
}

async function leaves(req, res) {
  res.json({ success: true, data: await s.leaveSummary(req.query) });
}

module.exports = { occupancy, messCount, defaulters, leaves };

module.exports.summary = async (req, res) =>
  res.json({ success: true, data: await s.summary(req.user) });
module.exports.auditLog = async (req, res) =>
  res.json({ success: true, data: await s.auditLog(req.query) });
