const { withTransaction } = require('../../config/db'),
  AppError = require('../../utils/AppError'),
  repo = require('./fees.repository');

/** Creates a fee record. */

async function createFee(input) {
  return repo.create(input);
}

/** Lists fees while restricting students to their own account. */

async function listFees(query, user) {
  const id =
    user.role === 'STUDENT'
      ? await repo.studentId(user.id)
      : query.studentId
        ? Number(query.studentId)
        : null;
  if (user.role === 'STUDENT' && !id) throw new AppError('Student record not found', 404);
  return repo.list(id, query);
}

/** Validates that a payment is positive and within the outstanding balance. */

function validatePaymentAmount(amount, paid, total) {
  if (!Number.isFinite(amount) || amount <= 0)
    throw new AppError('Payment must be greater than zero', 400);
  if (Math.round((paid + amount) * 100) > Math.round(total * 100))
    throw new AppError('Payment exceeds remaining balance', 409);
}

/** Records a partial or full payment and updates status atomically. */

async function recordPayment(id, input, userId) {
  return withTransaction(async (c) => {
    const fee = await repo.findForUpdate(c, id);
    if (!fee) throw new AppError('Fee not found', 404);
    if (fee.status === 'PAID') throw new AppError('Fee is already paid', 409);
    const paid = await repo.paidTotal(c, id),
      amount = Number(input.amount),
      total = Number(fee.amount);
    validatePaymentAmount(amount, paid, total);
    const payment = await repo.createPayment(c, id, amount, input.method, userId);
    if (Math.round((paid + amount) * 100) === Math.round(total * 100)) await repo.markPaid(c, id);
    await repo.audit(c, userId, payment.id);
    return payment;
  });
}

module.exports = { createFee, listFees, recordPayment, validatePaymentAmount };
