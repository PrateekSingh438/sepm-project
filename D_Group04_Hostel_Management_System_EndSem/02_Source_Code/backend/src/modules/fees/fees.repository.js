const db = require('../../config/db'),
  { getPagination } = require('../../utils/pagination');

async function create(input) {
  const { rows } = await db.query(
    'INSERT INTO fees(student_id,fee_type,amount,due_date,description) VALUES($1,$2,$3,$4,$5) RETURNING *',
    [input.studentId, input.feeType, input.amount, input.dueDate, input.description || null]
  );
  return rows[0];
}

async function list(studentId, query) {
  const { page, limit, offset } = getPagination(query);
  const status = query.status?.trim() || null;
  const feeType = query.feeType?.trim() || null;
  const { rows } = await db.query(
    'SELECT f.*,s.reg_no,u.name AS student_name,COALESCE(SUM(p.amount),0)::numeric AS paid_amount FROM fees f JOIN students s ON s.id=f.student_id JOIN users u ON u.id=s.user_id LEFT JOIN payments p ON p.fee_id=f.id WHERE ($1::int IS NULL OR f.student_id=$1) AND ($4::text IS NULL OR f.status=$4) AND ($5::text IS NULL OR f.fee_type=$5) GROUP BY f.id,s.reg_no,u.name ORDER BY f.due_date DESC LIMIT $2 OFFSET $3',
    [studentId, limit, offset, status, feeType]
  );
  const count = await db.query(
    'SELECT COUNT(*)::int AS total FROM fees WHERE ($1::int IS NULL OR student_id=$1) AND ($2::text IS NULL OR status=$2) AND ($3::text IS NULL OR fee_type=$3)',
    [studentId, status, feeType]
  );
  return { items: rows, page, limit, total: count.rows[0].total };
}

async function studentId(user) {
  const { rows } = await db.query('SELECT id FROM students WHERE user_id=$1', [user]);
  return rows[0]?.id;
}

async function findForUpdate(c, id) {
  const { rows } = await c.query('SELECT * FROM fees WHERE id=$1 FOR UPDATE', [id]);
  return rows[0];
}

async function paidTotal(c, id) {
  const { rows } = await c.query(
    'SELECT COALESCE(SUM(amount),0)::numeric AS amount FROM payments WHERE fee_id=$1',
    [id]
  );
  return Number(rows[0].amount);
}

async function createPayment(c, id, amount, method, user) {
  const { rows } = await c.query(
    'INSERT INTO payments(fee_id,amount,method,recorded_by) VALUES($1,$2,$3,$4) RETURNING *',
    [id, amount, method, user]
  );
  return rows[0];
}

async function markPaid(c, id) {
  const { rows } = await c.query('UPDATE fees SET status=$1 WHERE id=$2 RETURNING *', ['PAID', id]);
  if (rows[0]?.mess_bill_id)
    await c.query("UPDATE mess_bills SET status='PAID' WHERE id=$1", [rows[0].mess_bill_id]);
  return rows[0];
}

async function audit(c, user, id) {
  await c.query('INSERT INTO audit_logs(user_id,action,entity,entity_id) VALUES($1,$2,$3,$4)', [
    user,
    'PAYMENT_RECORDED',
    'payments',
    id,
  ]);
}

module.exports = {
  create,
  list,
  studentId,
  findForUpdate,
  paidTotal,
  createPayment,
  markPaid,
  audit,
};
