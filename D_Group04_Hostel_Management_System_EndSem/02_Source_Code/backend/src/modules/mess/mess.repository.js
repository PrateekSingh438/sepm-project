const db = require('../../config/db');

const { getPagination } = require('../../utils/pagination');

async function upsertMenu({ menuDate, mealType, items }) {
  const { rows } = await db.query(
    'INSERT INTO menu(menu_date,meal_type,items) VALUES($1,$2,$3) ON CONFLICT(menu_date,meal_type) DO UPDATE SET items=EXCLUDED.items RETURNING *',
    [menuDate, mealType, items]
  );
  return rows[0];
}

async function listMenu(date, query) {
  const { page, limit, offset } = getPagination(query);
  const { rows } = await db.query(
    'SELECT * FROM menu WHERE ($1::date IS NULL OR menu_date=$1) ORDER BY menu_date,meal_type LIMIT $2 OFFSET $3',
    [date || null, limit, offset]
  );
  const count = await db.query(
    'SELECT COUNT(*)::int AS total FROM menu WHERE ($1::date IS NULL OR menu_date=$1)',
    [date || null]
  );
  return { items: rows, page, limit, total: count.rows[0].total };
}

async function studentId(user) {
  const { rows } = await db.query('SELECT id FROM students WHERE user_id=$1', [user]);
  return rows[0]?.id;
}

async function createEnrolment(c, studentId, planId, startDate) {
  const { rows } = await c.query(
    'INSERT INTO mess_enrolments(student_id,plan_id,start_date) VALUES($1,$2,$3) RETURNING *',
    [studentId, planId, startDate]
  );
  return rows[0];
}

async function listEnrolments(studentId, query) {
  const { page, limit, offset } = getPagination(query);
  const { rows } = await db.query(
    'SELECT e.*,s.reg_no,p.name AS plan_name,p.rate_per_day,u.name AS student_name FROM mess_enrolments e JOIN students s ON s.id=e.student_id JOIN users u ON u.id=s.user_id JOIN mess_plans p ON p.id=e.plan_id WHERE ($1::int IS NULL OR e.student_id=$1) ORDER BY e.start_date DESC LIMIT $2 OFFSET $3',
    [studentId, limit, offset]
  );
  const count = await db.query(
    'SELECT COUNT(*)::int AS total FROM mess_enrolments WHERE ($1::int IS NULL OR student_id=$1)',
    [studentId]
  );
  return { items: rows, page, limit, total: count.rows[0].total };
}

async function findActiveEnrolment(c, id) {
  const { rows } = await c.query(
    'SELECT * FROM mess_enrolments WHERE student_id=$1 AND status=$2 FOR UPDATE',
    [id, 'ACTIVE']
  );
  return rows[0];
}

async function findEnrolmentOwner(id) {
  const { rows } = await db.query(
    'SELECT s.user_id,e.start_date FROM mess_enrolments e JOIN students s ON s.id=e.student_id WHERE e.id=$1',
    [id]
  );
  return rows[0];
}

async function endEnrolment(id) {
  const { rows } = await db.query(
    'UPDATE mess_enrolments SET status=$1,end_date=CURRENT_DATE WHERE id=$2 AND status=$3 RETURNING *',
    ['ENDED', id, 'ACTIVE']
  );
  return rows[0];
}

async function getMenuItem(c, id) {
  const { rows } = await c.query('SELECT * FROM menu WHERE id=$1', [id]);
  return rows[0];
}

async function isEnrolled(c, studentId, date) {
  const { rows } = await c.query(
    'SELECT id FROM mess_enrolments WHERE student_id=$1 AND start_date<=$2 AND (end_date IS NULL OR end_date>=$2)',
    [studentId, date]
  );
  return rows[0];
}

async function upsertAttendance(c, studentId, menuId, status) {
  const { rows } = await c.query(
    'INSERT INTO meal_attendance(student_id,menu_id,status) VALUES($1,$2,$3) ON CONFLICT(student_id,menu_id) DO UPDATE SET status=EXCLUDED.status RETURNING *',
    [studentId, menuId, status]
  );
  return rows[0];
}

async function findBill(c, studentId, month, year) {
  const { rows } = await c.query(
    'SELECT id FROM mess_bills WHERE student_id=$1 AND month=$2 AND year=$3',
    [studentId, month, year]
  );
  return rows[0];
}

async function enrolmentForMonth(c, studentId, start, end) {
  const { rows } = await c.query(
    'SELECT e.*,p.rate_per_day FROM mess_enrolments e JOIN mess_plans p ON p.id=e.plan_id WHERE e.student_id=$1 AND e.start_date<=$3 AND COALESCE(e.end_date,$3)>=$2 ORDER BY e.start_date',
    [studentId, start, end]
  );
  return rows;
}

async function approvedLeaves(c, studentId, start, end) {
  const { rows } = await c.query(
    'SELECT from_date,to_date FROM leave_requests WHERE student_id=$1 AND status=$2 AND from_date<=$3 AND to_date>=$4',
    [studentId, 'APPROVED', end, start]
  );
  return rows;
}

async function createBill(c, b) {
  const { rows } = await c.query(
    'INSERT INTO mess_bills(student_id,month,year,billable_days,rate_per_day,extras,rebate,total_amount) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',
    [b.studentId, b.month, b.year, b.billableDays, b.ratePerDay, b.extras, b.rebate, b.totalAmount]
  );
  return rows[0];
}

async function createMessFee(c, studentId, amount, dueDate, description, billId) {
  const { rows } = await c.query(
    'INSERT INTO fees(student_id,fee_type,amount,due_date,description,mess_bill_id) VALUES($1,$2,$3,$4,$5,$6) RETURNING *',
    [studentId, 'MESS', amount, dueDate, description, billId]
  );
  return rows[0];
}

async function audit(c, user, action, id) {
  await c.query('INSERT INTO audit_logs(user_id,action,entity,entity_id) VALUES($1,$2,$3,$4)', [
    user,
    action,
    'mess_bills',
    id,
  ]);
}

async function listBills(query) {
  const { page, limit, offset } = getPagination(query);
  const sid = query.studentId ? Number(query.studentId) : null,
    month = query.month ? Number(query.month) : null,
    year = query.year ? Number(query.year) : null;
  const { rows } = await db.query(
    'SELECT b.*,s.reg_no,u.name AS student_name FROM mess_bills b JOIN students s ON s.id=b.student_id JOIN users u ON u.id=s.user_id WHERE ($1::int IS NULL OR b.student_id=$1) AND ($2::int IS NULL OR b.month=$2) AND ($3::int IS NULL OR b.year=$3) ORDER BY b.year DESC,b.month DESC LIMIT $4 OFFSET $5',
    [sid, month, year, limit, offset]
  );
  const count = await db.query(
    'SELECT COUNT(*)::int AS total FROM mess_bills WHERE ($1::int IS NULL OR student_id=$1) AND ($2::int IS NULL OR month=$2) AND ($3::int IS NULL OR year=$3)',
    [sid, month, year]
  );
  return { items: rows, page, limit, total: count.rows[0].total };
}

async function createFeedback(user, meal, rating, comments, date) {
  const sid = await studentId(user);
  const { rows } = await db.query(
    'INSERT INTO mess_feedback(student_id,meal_type,rating,comments,feedback_date) VALUES($1,$2,$3,$4,COALESCE($5::date,CURRENT_DATE)) RETURNING *',
    [sid, meal, rating, comments || null, date || null]
  );
  return rows[0];
}

module.exports = {
  upsertMenu,
  listMenu,
  studentId,
  createEnrolment,
  listEnrolments,
  findActiveEnrolment,
  findEnrolmentOwner,
  endEnrolment,
  getMenuItem,
  isEnrolled,
  upsertAttendance,
  findBill,
  enrolmentForMonth,
  approvedLeaves,
  createBill,
  createMessFee,
  audit,
  listBills,
  createFeedback,
};

async function listPlans() {
  return (await db.query('SELECT * FROM mess_plans ORDER BY rate_per_day DESC')).rows;
}

async function createPlan({ name, meals_per_day, rate_per_day }) {
  const { rows } = await db.query(
    'INSERT INTO mess_plans(name,meals_per_day,rate_per_day) VALUES($1,$2,$3) RETURNING *',
    [name, meals_per_day, rate_per_day]
  );
  return rows[0];
}

async function updatePlan(id, { name, meals_per_day, rate_per_day }) {
  const { rows } = await db.query(
    'UPDATE mess_plans SET name=$1,meals_per_day=$2,rate_per_day=$3 WHERE id=$4 RETURNING *',
    [name, meals_per_day, rate_per_day, id]
  );
  return rows[0];
}

async function copyWeekMenu(targetStartDate) {
  const { rows } = await db.query(
    `INSERT INTO menu(menu_date,meal_type,items)
     SELECT (menu_date + INTERVAL '7 days')::date, meal_type, items
     FROM menu
     WHERE menu_date BETWEEN ($1::date - INTERVAL '7 days')::date AND ($1::date - INTERVAL '1 day')::date
     ON CONFLICT(menu_date,meal_type) DO UPDATE SET items=EXCLUDED.items
     RETURNING *`,
    [targetStartDate]
  );
  return rows;
}

async function listAttendance(query) {
  const { page, limit, offset } = getPagination(query);
  const { rows } = await db.query(
    `SELECT a.*,u.name AS student_name,m.menu_date,m.meal_type FROM meal_attendance a JOIN students s ON s.id=a.student_id JOIN users u ON u.id=s.user_id JOIN menu m ON m.id=a.menu_id ORDER BY m.menu_date DESC,a.id DESC LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  const count = await db.query('SELECT COUNT(*)::int AS total FROM meal_attendance');
  return { items: rows, page, limit, total: count.rows[0].total };
}

async function listFeedback(user, query) {
  const { page, limit, offset } = getPagination(query);
  const sid = user.role === 'STUDENT' ? await studentId(user.id) : null;
  const { rows } = await db.query(
    'SELECT f.*,s.reg_no,u.name AS student_name FROM mess_feedback f JOIN students s ON s.id=f.student_id JOIN users u ON u.id=s.user_id WHERE ($1::int IS NULL OR f.student_id=$1) ORDER BY f.created_at DESC LIMIT $2 OFFSET $3',
    [sid, limit, offset]
  );
  const count = await db.query(
    'SELECT COUNT(*)::int AS total FROM mess_feedback WHERE ($1::int IS NULL OR student_id=$1)',
    [sid]
  );
  return { items: rows, page, limit, total: count.rows[0].total };
}

async function feedbackForInsights(days = 30) {
  const { rows } = await db.query(
    "SELECT meal_type, rating, comments, feedback_date FROM mess_feedback WHERE feedback_date >= CURRENT_DATE - ($1::int * INTERVAL '1 day') ORDER BY feedback_date DESC",
    [days]
  );
  return rows;
}

module.exports.listPlans = listPlans;
module.exports.createPlan = createPlan;
module.exports.updatePlan = updatePlan;
module.exports.copyWeekMenu = copyWeekMenu;
module.exports.listAttendance = listAttendance;
module.exports.listFeedback = listFeedback;
module.exports.feedbackForInsights = feedbackForInsights;

module.exports.lockStudent = async (c, id) =>
  (await c.query('SELECT id FROM students WHERE id=$1 FOR UPDATE', [id])).rowCount;
module.exports.overlappingEnrolment = async (c, id, start) =>
  (
    await c.query(
      'SELECT id FROM mess_enrolments WHERE student_id=$1 AND COALESCE(end_date,$2::date)>=$2::date',
      [id, start]
    )
  ).rowCount;
module.exports.markBillPaid = async (c, id) =>
  c.query("UPDATE mess_bills SET status='PAID' WHERE id=$1", [id]);
