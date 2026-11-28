const db = require('../../config/db');

async function occupancy(hostelId) {
  const { rows } = await db.query(
    'SELECT h.id AS hostel_id,h.name,COALESCE(SUM(r.capacity),0)::int AS total_capacity,COALESCE(SUM(r.current_occupancy),0)::int AS current_occupancy,COALESCE(SUM(r.capacity-r.current_occupancy),0)::int AS vacant_beds FROM hostels h LEFT JOIN rooms r ON r.hostel_id=h.id WHERE ($1::int IS NULL OR h.id=$1) GROUP BY h.id ORDER BY h.name',
    [hostelId || null]
  );
  return rows;
}

async function messCount(from, to) {
  const { rows } = await db.query(
    "SELECT m.menu_date,m.meal_type,COUNT(a.id) FILTER (WHERE a.status=$3)::int AS present_count FROM menu m LEFT JOIN meal_attendance a ON a.menu_id=m.id WHERE m.menu_date BETWEEN COALESCE($1::date,CURRENT_DATE-INTERVAL '30 days') AND COALESCE($2::date,CURRENT_DATE) GROUP BY m.menu_date,m.meal_type ORDER BY m.menu_date,m.meal_type",
    [from || null, to || null, 'PRESENT']
  );
  return rows;
}

async function defaulters() {
  const { rows } = await db.query(
    'SELECT s.id AS student_id,s.reg_no,u.name,COALESCE(SUM(f.amount-COALESCE(p.paid,0)),0)::numeric AS amount_owed FROM fees f JOIN students s ON s.id=f.student_id JOIN users u ON u.id=s.user_id LEFT JOIN (SELECT fee_id,SUM(amount) AS paid FROM payments GROUP BY fee_id) p ON p.fee_id=f.id WHERE f.status=$1 GROUP BY s.id,u.name ORDER BY amount_owed DESC',
    ['PENDING']
  );
  return rows;
}

async function leaveSummary(from, to) {
  const { rows } = await db.query(
    "SELECT status,COUNT(*)::int AS count FROM leave_requests WHERE status IN ($3,$4) AND from_date BETWEEN COALESCE($1::date,CURRENT_DATE-INTERVAL '30 days') AND COALESCE($2::date,CURRENT_DATE) GROUP BY status ORDER BY status",
    [from || null, to || null, 'APPROVED', 'REJECTED']
  );
  return rows;
}

module.exports = { occupancy, messCount, defaulters, leaveSummary };

async function summary(user) {
  const sid =
    user.role === 'STUDENT'
      ? (await db.query('SELECT id FROM students WHERE user_id=$1', [user.id])).rows[0]?.id
      : null;

  if (user.role === 'STUDENT' && !sid)
    return [
      { label: 'Profile pending', value: 0, hint: 'Contact hostel administration', tone: 'amber' },
    ];

  const metric = async (label, sql, values = [], tone = 'teal', hint = '') => ({
    label,
    value: (await db.query(sql, values)).rows[0].value,
    tone,
    hint,
  });

  if (user.role === 'STUDENT')
    return Promise.all([
      metric(
        'My room',
        `SELECT COALESCE((SELECT r.room_number FROM room_allotments a JOIN rooms r ON r.id=a.room_id WHERE a.student_id=$1 AND a.status='ACTIVE'),'Unassigned') AS value`,
        [sid],
        'teal',
        'Current allocation'
      ),

      metric(
        'Outstanding dues',
        `SELECT COALESCE(SUM(f.amount-COALESCE(p.paid,0)),0) AS value FROM fees f LEFT JOIN (SELECT fee_id,SUM(amount) AS paid FROM payments GROUP BY fee_id)p ON p.fee_id=f.id WHERE student_id=$1 AND status='PENDING'`,
        [sid],
        'amber',
        'INR · after recorded payments'
      ),

      metric(
        'Pending leave',
        `SELECT COUNT(*) AS value FROM leave_requests WHERE student_id=$1 AND status='PENDING'`,
        [sid],
        'violet',
        'Awaiting warden decision'
      ),

      metric(
        'Open complaints',
        `SELECT COUNT(*) AS value FROM complaints WHERE student_id=$1 AND status<>'RESOLVED'`,
        [sid],
        'rose',
        'Maintenance in progress'
      ),
    ]);

  if (['ADMIN', 'WARDEN'].includes(user.role))
    return Promise.all([
      metric(
        'Occupied beds',
        'SELECT COALESCE(SUM(current_occupancy),0) AS value FROM rooms',
        [],
        'teal',
        'Across all hostel blocks'
      ),

      metric(
        'Available beds',
        `SELECT COALESCE(SUM(capacity-current_occupancy),0) AS value FROM rooms WHERE status='AVAILABLE'`,
        [],
        'blue',
        'Ready for allotment'
      ),

      metric(
        'Pending leave',
        `SELECT COUNT(*) AS value FROM leave_requests WHERE status='PENDING'`,
        [],
        'amber',
        'Requests to review'
      ),

      metric(
        'Open complaints',
        `SELECT COUNT(*) AS value FROM complaints WHERE status<>'RESOLVED'`,
        [],
        'rose',
        'Open and assigned requests'
      ),
    ]);

  if (user.role === 'MESS_MANAGER')
    return Promise.all([
      metric(
        'Active enrolments',
        `SELECT COUNT(*) AS value FROM mess_enrolments WHERE status='ACTIVE' AND start_date<=CURRENT_DATE`,
        [],
        'teal',
        'Students on meal plans'
      ),

      metric(
        'Today’s meals',
        'SELECT COUNT(*) AS value FROM menu WHERE menu_date=CURRENT_DATE',
        [],
        'blue',
        'Published menu entries'
      ),

      metric(
        'Meals served today',
        `SELECT COUNT(*) AS value FROM meal_attendance a JOIN menu m ON m.id=a.menu_id WHERE m.menu_date=CURRENT_DATE AND a.status='PRESENT'`,
        [],
        'amber',
        'Recorded attendance'
      ),

      metric(
        'Unpaid bills',
        `SELECT COUNT(*) AS value FROM mess_bills WHERE status='UNPAID'`,
        [],
        'rose',
        'Follow up with accounts'
      ),
    ]);

  if (user.role === 'SECURITY')
    return Promise.all([
      metric(
        'Visitors inside',
        'SELECT COUNT(*) AS value FROM visitors WHERE out_time IS NULL',
        [],
        'amber',
        'Awaiting exit recording'
      ),

      metric(
        'Approved outpasses',
        `SELECT COUNT(*) AS value FROM leave_requests WHERE status='APPROVED' AND CURRENT_DATE BETWEEN from_date AND to_date`,
        [],
        'teal',
        'Valid today'
      ),
    ]);

  return Promise.all([
    metric(
      'Assigned to me',
      `SELECT COUNT(*) AS value FROM complaints WHERE assigned_to=$1 AND status='IN_PROGRESS'`,
      [user.id],
      'amber',
      'Ready to work on'
    ),

    metric(
      'Resolved by me',
      `SELECT COUNT(*) AS value FROM complaints WHERE assigned_to=$1 AND status='RESOLVED'`,
      [user.id],
      'teal',
      'Completed maintenance'
    ),
  ]);
}

async function auditLog(query) {
  const { getPagination } = require('../../utils/pagination');
  const { page, limit, offset } = getPagination(query);
  const entity = query.entity?.trim() || null;
  const action = query.action?.trim() || null;
  const from = query.from?.trim() || null;
  const to = query.to?.trim() || null;
  const { rows } = await db.query(
    'SELECT a.*,u.name AS performed_by FROM audit_logs a LEFT JOIN users u ON u.id=a.user_id WHERE ($3::text IS NULL OR a.entity=$3) AND ($4::text IS NULL OR a.action=$4) AND ($5::date IS NULL OR a.created_at::date>=$5::date) AND ($6::date IS NULL OR a.created_at::date<=$6::date) ORDER BY a.created_at DESC LIMIT $1 OFFSET $2',
    [limit, offset, entity, action, from, to]
  );
  const count = await db.query(
    'SELECT COUNT(*)::int AS total FROM audit_logs a WHERE ($1::text IS NULL OR a.entity=$1) AND ($2::text IS NULL OR a.action=$2) AND ($3::date IS NULL OR a.created_at::date>=$3::date) AND ($4::date IS NULL OR a.created_at::date<=$4::date)',
    [entity, action, from, to]
  );
  return { items: rows, page, limit, total: count.rows[0].total };
}

module.exports.summary = summary;
module.exports.auditLog = auditLog;
