const s = require('./fees.service');

async function create(req, res) {
  res.status(201).json({ success: true, data: await s.createFee(req.body) });
}

async function list(req, res) {
  res.json({ success: true, data: await s.listFees(req.query, req.user) });
}

async function pay(req, res) {
  res.status(201).json({
    success: true,
    data: await s.recordPayment(+req.params.id, req.body, req.user.id),
    message: 'Payment recorded successfully',
  });
}

module.exports = { create, list, pay };
