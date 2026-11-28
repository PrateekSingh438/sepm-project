const s = require('./mess.service');

async function saveMenu(req, res) {
  res.status(201).json({ success: true, data: await s.saveMenu(req.body) });
}

async function listMenu(req, res) {
  res.json({ success: true, data: await s.listMenu(req.query.date, req.query) });
}

async function listEnrolments(req, res) {
  res.json({
    success: true,
    data: await s.listEnrolments(req.user.id, req.user.role === 'MESS_MANAGER', req.query),
  });
}

async function enrol(req, res) {
  res.status(201).json({
    success: true,
    data: await s.enrol(req.user.id, req.body, req.user.role === 'MESS_MANAGER'),
  });
}

async function end(req, res) {
  res.json({
    success: true,
    data: await s.endEnrolment(+req.params.id, req.user.id, req.user.role === 'MESS_MANAGER'),
  });
}

async function attendance(req, res) {
  res.json({ success: true, data: await s.markAttendance(req.body) });
}

async function bill(req, res) {
  res.status(201).json({ success: true, data: await s.generateBill(req.body, req.user.id) });
}

async function bills(req, res) {
  res.json({ success: true, data: await s.listBills(req.query, req.user) });
}

async function feedback(req, res) {
  res.status(201).json({ success: true, data: await s.submitFeedback(req.user.id, req.body) });
}

module.exports = {
  saveMenu,
  listMenu,
  listEnrolments,
  enrol,
  end,
  attendance,
  bill,
  bills,
  feedback,
};

async function plans(_req, res) {
  res.json({ success: true, data: await s.listPlans() });
}

async function createPlan(req, res) {
  res.status(201).json({ success: true, data: await s.createPlan(req.body) });
}

async function updatePlan(req, res) {
  res.json({ success: true, data: await s.updatePlan(Number(req.params.id), req.body) });
}

async function copyWeekMenu(req, res) {
  res.status(201).json({ success: true, data: await s.copyWeekMenu(req.body.targetStartDate) });
}

async function attendanceList(req, res) {
  res.json({ success: true, data: await s.listAttendance(req.query) });
}

async function feedbackList(req, res) {
  res.json({ success: true, data: await s.listFeedback(req.user, req.query) });
}

async function feedbackInsights(req, res) {
  const raw = Number(req.query.days);
  const days = Number.isFinite(raw) ? Math.min(Math.max(Math.trunc(raw), 1), 365) : 30;
  res.json({ success: true, data: await s.feedbackInsights(days) });
}

module.exports.plans = plans;
module.exports.createPlan = createPlan;
module.exports.updatePlan = updatePlan;
module.exports.copyWeekMenu = copyWeekMenu;
module.exports.attendanceList = attendanceList;
module.exports.feedbackList = feedbackList;
module.exports.feedbackInsights = feedbackInsights;
