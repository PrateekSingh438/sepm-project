const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../../src/app');
const { pool } = require('../../src/config/db');

const suffix = String(process.pid);
const accounts = [
  {
    name: 'Integration Admin',
    email: 'integration-admin-' + suffix + '@hostel.test',
    role: 'ADMIN',
  },
  {
    name: 'Integration Warden',
    email: 'integration-warden-' + suffix + '@hostel.test',
    role: 'WARDEN',
  },
  {
    name: 'Integration One',
    email: 'integration-one-' + suffix + '@hostel.test',
    role: 'STUDENT',
    reg: 'ITEST-' + suffix + '-1',
    gender: 'MALE',
  },
  {
    name: 'Integration Two',
    email: 'integration-two-' + suffix + '@hostel.test',
    role: 'STUDENT',
    reg: 'ITEST-' + suffix + '-2',
    gender: 'MALE',
  },
  {
    name: 'Integration Three',
    email: 'integration-three-' + suffix + '@hostel.test',
    role: 'STUDENT',
    reg: 'ITEST-' + suffix + '-3',
    gender: 'FEMALE',
  },
];
const password = 'workflow-password';
let ids = {};
let adminToken, wardenToken, studentToken;
async function login(email) {
  const r = await request(app).post('/api/auth/login').send({ email, password });
  return r.body.data.token;
}
function datePlus(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
beforeAll(async () => {
  const emails = accounts.map((a) => a.email);
  await pool.query('DELETE FROM users WHERE email=ANY($1::text[])', [emails]);
  const passwordHash = await bcrypt.hash(password, 4);
  for (const account of accounts) {
    const result = await pool.query(
      'INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id',
      [account.name, account.email, passwordHash, account.role]
    );
    ids[account.role === 'STUDENT' ? account.reg : account.role] = result.rows[0].id;
    if (account.role === 'STUDENT') {
      const student = await pool.query(
        'INSERT INTO students(user_id,reg_no,department,year,gender) VALUES($1,$2,$3,$4,$5) RETURNING id',
        [result.rows[0].id, account.reg, 'Integration', 1, account.gender]
      );
      ids[account.reg] = student.rows[0].id;
    }
  }
  const hostel = await pool.query(
    'INSERT INTO hostels(name,gender_type,total_floors,warden_id) VALUES($1,$2,$3,$4) RETURNING id',
    ['Integration Hostel ' + suffix, 'MALE', 1, ids.WARDEN]
  );
  ids.hostel = hostel.rows[0].id;
  const room = await pool.query(
    'INSERT INTO rooms(hostel_id,room_number,floor,capacity) VALUES($1,$2,$3,$4) RETURNING id',
    [ids.hostel, 'I-' + suffix, 1, 1]
  );
  ids.room = room.rows[0].id;
  const openRoom = await pool.query(
    'INSERT INTO rooms(hostel_id,room_number,floor,capacity) VALUES($1,$2,$3,$4) RETURNING id',
    [ids.hostel, 'O-' + suffix, 1, 1]
  );
  ids.openRoom = openRoom.rows[0].id;
  adminToken = await login(accounts[0].email);
  wardenToken = await login(accounts[1].email);
  studentToken = await login(accounts[2].email);
});
afterAll(async () => {
  const emails = accounts.map((a) => a.email);
  await pool.query(
    'DELETE FROM audit_logs WHERE user_id=ANY(SELECT id FROM users WHERE email=ANY($1::text[]))',
    [emails]
  );
  await pool.query('DELETE FROM users WHERE email=ANY($1::text[])', [emails]);
  await pool.query('DELETE FROM hostels WHERE name=$1', ['Integration Hostel ' + suffix]);
  await pool.end();
});
describe('room allotment flow', () => {
  test('allots a matching student and rejects a duplicate active allotment', async () => {
    const first = await request(app)
      .post('/api/allotments')
      .set('Authorization', 'Bearer ' + wardenToken)
      .send({ studentId: ids['ITEST-' + suffix + '-1'], roomId: ids.room });
    expect(first.status).toBe(201);
    const duplicate = await request(app)
      .post('/api/allotments')
      .set('Authorization', 'Bearer ' + wardenToken)
      .send({ studentId: ids['ITEST-' + suffix + '-1'], roomId: ids.room });
    expect(duplicate.status).toBe(409);
  });
  test('rejects a full room and a room with the wrong gender', async () => {
    const full = await request(app)
      .post('/api/allotments')
      .set('Authorization', 'Bearer ' + wardenToken)
      .send({ studentId: ids['ITEST-' + suffix + '-2'], roomId: ids.room });
    expect(full.status).toBe(409);
    const wrongGender = await request(app)
      .post('/api/allotments')
      .set('Authorization', 'Bearer ' + wardenToken)
      .send({ studentId: ids['ITEST-' + suffix + '-3'], roomId: ids.openRoom });
    expect(wrongGender.status).toBe(409);
  });
});
describe('leave request flow', () => {
  test('creates a request and blocks overlapping pending or approved dates', async () => {
    const fromDate = datePlus(2),
      toDate = datePlus(3);
    const create = await request(app)
      .post('/api/leaves')
      .set('Authorization', 'Bearer ' + studentToken)
      .send({ fromDate, toDate, reason: 'Integration test' });
    expect(create.status).toBe(201);
    const overlap = await request(app)
      .post('/api/leaves')
      .set('Authorization', 'Bearer ' + studentToken)
      .send({ fromDate: toDate, toDate: datePlus(4), reason: 'Overlapping test' });
    expect(overlap.status).toBe(409);
    const decision = await request(app)
      .patch('/api/leaves/' + create.body.data.id + '/decision')
      .set('Authorization', 'Bearer ' + wardenToken)
      .send({ decision: 'APPROVED' });
    expect(decision.status).toBe(200);
  });
});
describe('fee payment flow', () => {
  test('records partial payment, rejects overpayment, and closes the balance', async () => {
    const fee = await request(app)
      .post('/api/fees')
      .set('Authorization', 'Bearer ' + adminToken)
      .send({
        studentId: ids['ITEST-' + suffix + '-1'],
        feeType: 'HOSTEL',
        amount: 100,
        dueDate: datePlus(30),
      });
    expect(fee.status).toBe(201);
    const partial = await request(app)
      .post('/api/fees/' + fee.body.data.id + '/payments')
      .set('Authorization', 'Bearer ' + adminToken)
      .send({ amount: 60, method: 'CASH' });
    expect(partial.status).toBe(201);
    const over = await request(app)
      .post('/api/fees/' + fee.body.data.id + '/payments')
      .set('Authorization', 'Bearer ' + adminToken)
      .send({ amount: 41, method: 'CASH' });
    expect(over.status).toBe(409);
    const final = await request(app)
      .post('/api/fees/' + fee.body.data.id + '/payments')
      .set('Authorization', 'Bearer ' + adminToken)
      .send({ amount: 40, method: 'CASH' });
    expect(final.status).toBe(201);
    const list = await request(app)
      .get('/api/fees?studentId=' + ids['ITEST-' + suffix + '-1'])
      .set('Authorization', 'Bearer ' + adminToken);
    expect(list.body.data.items[0].status).toBe('PAID');
    expect(list.body.data.items[0].student_name).toBe('Integration One');
    expect(typeof list.body.data.total).toBe('number');
  });
});
describe('account, room and profile update safeguards', () => {
  test('blocks self-deactivation, closing occupied rooms, and supports clearing student phone', async () => {
    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer ' + adminToken);
    const selfDeactivate = await request(app)
      .patch('/api/users/' + me.body.data.id)
      .set('Authorization', 'Bearer ' + adminToken)
      .send({ name: me.body.data.name, role: 'ADMIN', is_active: false });
    expect(selfDeactivate.status).toBe(409);

    const occupiedClose = await request(app)
      .patch('/api/rooms/' + ids.room)
      .set('Authorization', 'Bearer ' + wardenToken)
      .send({ floor: 1, capacity: 1, status: 'CLOSED' });
    expect(occupiedClose.status).toBe(409);

    const sid = ids['ITEST-' + suffix + '-1'];
    const withPhone = await request(app)
      .patch('/api/students/' + sid)
      .set('Authorization', 'Bearer ' + adminToken)
      .send({ department: 'Integration', year: 1, phone: '9876543210' });
    expect(withPhone.status).toBe(200);
    const preserved = await request(app)
      .patch('/api/students/' + sid)
      .set('Authorization', 'Bearer ' + adminToken)
      .send({ department: 'CS', year: 1 });
    expect(preserved.status).toBe(200);
    expect(
      (
        await request(app)
          .get('/api/students/' + sid)
          .set('Authorization', 'Bearer ' + adminToken)
      ).body.data.phone
    ).toBe('9876543210');
    const cleared = await request(app)
      .patch('/api/students/' + sid)
      .set('Authorization', 'Bearer ' + adminToken)
      .send({ department: 'CS', year: 1, phone: null });
    expect(cleared.status).toBe(200);
    expect(
      (
        await request(app)
          .get('/api/students/' + sid)
          .set('Authorization', 'Bearer ' + adminToken)
      ).body.data.phone
    ).toBeNull();
  });
});
describe('table search filters, mess plans CRUD, and weekly menu copy', () => {
  test('supports search and status/date filters across students, users, fees, complaints, and audit log', async () => {
    const stuRes = await request(app)
      .get('/api/students?q=' + encodeURIComponent('ITEST-' + suffix + '-1') + '&year=1')
      .set('Authorization', 'Bearer ' + adminToken);
    expect(stuRes.status).toBe(200);
    expect(stuRes.body.data.items.some((s) => s.reg_no === 'ITEST-' + suffix + '-1')).toBe(true);

    const usrRes = await request(app)
      .get('/api/users?role=WARDEN&is_active=true&q=' + encodeURIComponent('Integration Warden'))
      .set('Authorization', 'Bearer ' + adminToken);
    expect(usrRes.status).toBe(200);
    expect(usrRes.body.data.items.every((u) => u.role === 'WARDEN' && u.is_active)).toBe(true);

    const feeRes = await request(app)
      .get('/api/fees?status=PAID&feeType=HOSTEL&studentId=' + ids['ITEST-' + suffix + '-1'])
      .set('Authorization', 'Bearer ' + adminToken);
    expect(feeRes.status).toBe(200);
    expect(
      feeRes.body.data.items.every((f) => f.status === 'PAID' && f.fee_type === 'HOSTEL')
    ).toBe(true);

    const comp = await request(app)
      .post('/api/complaints')
      .set('Authorization', 'Bearer ' + studentToken)
      .send({ category: 'Electrical', description: 'Fan switch ' + suffix });
    expect(comp.status).toBe(201);
    const compRes = await request(app)
      .get(
        '/api/complaints?status=OPEN&category=Electrical&q=' +
          encodeURIComponent('Fan switch ' + suffix)
      )
      .set('Authorization', 'Bearer ' + wardenToken);
    expect(compRes.status).toBe(200);
    expect(compRes.body.data.items.some((c) => c.id === comp.body.data.id)).toBe(true);

    const auditRes = await request(app)
      .get('/api/reports/audit?entity=payments&action=PAYMENT_RECORDED')
      .set('Authorization', 'Bearer ' + adminToken);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data.items.length).toBeGreaterThanOrEqual(1);
    expect(auditRes.body.data.items.every((a) => a.entity === 'payments')).toBe(true);
    expect(
      (
        await request(app)
          .get('/api/reports/audit?from=2026-10-10&to=2026-10-01')
          .set('Authorization', 'Bearer ' + adminToken)
      ).status
    ).toBe(400);

    const secEmail = 'integration-sec-' + suffix + '@hostel.test';
    const secHash = await bcrypt.hash(password, 4);
    await pool.query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4)', [
      'Integration Security',
      secEmail,
      secHash,
      'SECURITY',
    ]);
    const secToken = await login(secEmail);
    const vis = await request(app)
      .post('/api/visitors')
      .set('Authorization', 'Bearer ' + secToken)
      .send({ studentId: ids['ITEST-' + suffix + '-1'], visitorName: 'Guest ' + suffix });
    expect(vis.status).toBe(201);
    const insideRes = await request(app)
      .get('/api/visitors?status=inside&q=' + encodeURIComponent('Guest ' + suffix))
      .set('Authorization', 'Bearer ' + secToken);
    expect(insideRes.status).toBe(200);
    expect(insideRes.body.data.items.some((v) => v.id === vis.body.data.id)).toBe(true);
    await request(app)
      .patch('/api/visitors/' + vis.body.data.id + '/exit')
      .set('Authorization', 'Bearer ' + secToken);
    const exitedRes = await request(app)
      .get('/api/visitors?status=exited&q=' + encodeURIComponent('Guest ' + suffix))
      .set('Authorization', 'Bearer ' + secToken);
    expect(exitedRes.status).toBe(200);
    expect(exitedRes.body.data.items.some((v) => v.id === vis.body.data.id)).toBe(true);
    await pool.query('DELETE FROM visitors WHERE id=$1', [vis.body.data.id]);
    await pool.query('DELETE FROM users WHERE email=$1', [secEmail]);
  });

  test('manages mess plans CRUD and copies previous week menu cleanly', async () => {
    const messEmail = 'integration-mess-' + suffix + '@hostel.test';
    const hash = await bcrypt.hash(password, 4);
    await pool.query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4)', [
      'Integration Mess',
      messEmail,
      hash,
      'MESS_MANAGER',
    ]);
    const messToken = await login(messEmail);

    expect(
      (
        await request(app)
          .post('/api/mess/plans')
          .set('Authorization', 'Bearer ' + studentToken)
          .send({ name: 'Blocked Plan', meals_per_day: 2, rate_per_day: 90 })
      ).status
    ).toBe(403);

    const created = await request(app)
      .post('/api/mess/plans')
      .set('Authorization', 'Bearer ' + adminToken)
      .send({ name: 'Plan ' + suffix, meals_per_day: 2, rate_per_day: 115.5 });
    expect(created.status).toBe(201);
    const updated = await request(app)
      .patch('/api/mess/plans/' + created.body.data.id)
      .set('Authorization', 'Bearer ' + messToken)
      .send({ name: 'Updated Plan ' + suffix, meals_per_day: 3, rate_per_day: 165 });
    expect(updated.status).toBe(200);
    expect(Number(updated.body.data.rate_per_day)).toBe(165);

    const sourceDate = '2099-05-01',
      targetStart = '2099-05-08',
      emptyTarget = '2099-06-15';
    expect(
      (
        await request(app)
          .post('/api/mess/menu/copy-week')
          .set('Authorization', 'Bearer ' + messToken)
          .send({ targetStartDate: emptyTarget })
      ).status
    ).toBe(404);

    await request(app)
      .post('/api/mess/menu')
      .set('Authorization', 'Bearer ' + messToken)
      .send({ menuDate: sourceDate, mealType: 'LUNCH', items: 'Copy template ' + suffix });
    const copied = await request(app)
      .post('/api/mess/menu/copy-week')
      .set('Authorization', 'Bearer ' + messToken)
      .send({ targetStartDate: targetStart });
    expect(copied.status).toBe(201);
    expect(copied.body.data.copiedCount).toBe(1);
    expect(copied.body.data.items[0].menu_date).toBe(targetStart);

    await pool.query('DELETE FROM mess_plans WHERE id=$1', [created.body.data.id]);
    await pool.query('DELETE FROM menu WHERE menu_date IN ($1,$2)', [sourceDate, targetStart]);
    await pool.query('DELETE FROM users WHERE email=$1', [messEmail]);
  });
});
describe('student leave cancellation and roommate view', () => {
  test('cancels pending leave owned by student and blocks others or decided leaves', async () => {
    const otherToken = await login(accounts[3].email);
    const pending = await request(app)
      .post('/api/leaves')
      .set('Authorization', 'Bearer ' + studentToken)
      .send({ fromDate: datePlus(10), toDate: datePlus(11), reason: 'Cancel me ' + suffix });
    expect(pending.status).toBe(201);

    expect(
      (
        await request(app)
          .delete('/api/leaves/' + pending.body.data.id + '/cancel')
          .set('Authorization', 'Bearer ' + otherToken)
      ).status
    ).toBe(403);

    const cancelled = await request(app)
      .delete('/api/leaves/' + pending.body.data.id + '/cancel')
      .set('Authorization', 'Bearer ' + studentToken);
    expect(cancelled.status).toBe(200);
    expect(
      (
        await request(app)
          .get('/api/leaves/me')
          .set('Authorization', 'Bearer ' + studentToken)
      ).body.data.items.some((l) => l.id === pending.body.data.id)
    ).toBe(false);

    const approved = await request(app)
      .post('/api/leaves')
      .set('Authorization', 'Bearer ' + studentToken)
      .send({ fromDate: datePlus(12), toDate: datePlus(13), reason: 'Approved ' + suffix });
    await request(app)
      .patch('/api/leaves/' + approved.body.data.id + '/decision')
      .set('Authorization', 'Bearer ' + wardenToken)
      .send({ decision: 'APPROVED' });
    expect(
      (
        await request(app)
          .delete('/api/leaves/' + approved.body.data.id + '/cancel')
          .set('Authorization', 'Bearer ' + studentToken)
      ).status
    ).toBe(409);
  });

  test('includes roommates on My room when sharing a room', async () => {
    await request(app)
      .patch('/api/rooms/' + ids.openRoom)
      .set('Authorization', 'Bearer ' + wardenToken)
      .send({ floor: 1, capacity: 2, status: 'AVAILABLE' });
    const otherToken = await login(accounts[3].email);
    await request(app)
      .post('/api/allotments')
      .set('Authorization', 'Bearer ' + wardenToken)
      .send({ studentId: ids['ITEST-' + suffix + '-2'], roomId: ids.openRoom });
    const myRoom = await request(app)
      .get('/api/allotments/me')
      .set('Authorization', 'Bearer ' + studentToken);
    expect(myRoom.status).toBe(200);
    expect(myRoom.body.data.roommates).toEqual([]);
    expect(myRoom.body.data.roommates_summary).toBe('None yet');

    const active = myRoom.body.data.id;
    await request(app)
      .patch('/api/allotments/' + active + '/vacate')
      .set('Authorization', 'Bearer ' + wardenToken);
    await request(app)
      .post('/api/allotments')
      .set('Authorization', 'Bearer ' + wardenToken)
      .send({ studentId: ids['ITEST-' + suffix + '-1'], roomId: ids.openRoom });

    const shared = await request(app)
      .get('/api/allotments/me')
      .set('Authorization', 'Bearer ' + studentToken);
    expect(shared.body.data.roommates.map((r) => r.name)).toContain('Integration Two');
    expect(shared.body.data.roommates_summary).toContain('Integration Two');
    const mateRoom = await request(app)
      .get('/api/allotments/me')
      .set('Authorization', 'Bearer ' + otherToken);
    expect(mateRoom.body.data.roommates.map((r) => r.name)).toContain('Integration One');
  });
});
