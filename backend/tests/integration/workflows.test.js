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
    const me = await request(app).get('/api/auth/me').set('Authorization', 'Bearer ' + adminToken);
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
      (await request(app).get('/api/students/' + sid).set('Authorization', 'Bearer ' + adminToken))
        .body.data.phone
    ).toBe('9876543210');
    const cleared = await request(app)
      .patch('/api/students/' + sid)
      .set('Authorization', 'Bearer ' + adminToken)
      .send({ department: 'CS', year: 1, phone: null });
    expect(cleared.status).toBe(200);
    expect(
      (await request(app).get('/api/students/' + sid).set('Authorization', 'Bearer ' + adminToken))
        .body.data.phone
    ).toBeNull();
  });
});
