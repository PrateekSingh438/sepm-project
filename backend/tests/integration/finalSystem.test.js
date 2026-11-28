const request = require('supertest');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const db = require('../../src/config/db');
const { pool } = db;
const key = 'final-' + process.pid;
const users = {},
  tokens = {},
  students = {};
const roles = ['ADMIN', 'WARDEN', 'MESS_MANAGER', 'SECURITY', 'MAINTENANCE', 'STUDENT'];
let north,
  south,
  room,
  room2,
  fullRoom,
  yearRoom,
  plan,
  changeId,
  enrolment,
  menu,
  leave,
  fee,
  bill,
  complaint,
  visitor;
const start = new Date();
start.setUTCMonth(start.getUTCMonth() + 2, 1);
const year = start.getUTCFullYear(),
  month = start.getUTCMonth() + 1,
  days = new Date(Date.UTC(year, month, 0)).getUTCDate();
const day = (n) => `${year}-${String(month).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
const call = (role, method, url, body) =>
  request(app)
    [method]('/api' + url)
    .set('Authorization', 'Bearer ' + tokens[role])
    .send(body);
async function sql(text, values = []) {
  return (await pool.query(text, values)).rows;
}
beforeAll(async () => {
  const hash = await bcrypt.hash('test-password', 4);
  for (const role of [...roles, 'OTHER_STUDENT', 'FEMALE_STUDENT', 'OTHER_MAINTENANCE']) {
    const actual = role.includes('STUDENT')
      ? 'STUDENT'
      : role.includes('MAINTENANCE')
        ? 'MAINTENANCE'
        : role;
    users[role] = (
      await sql(
        'INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING *',
        [key + ' ' + role, key + '-' + role.toLowerCase() + '@hostel.test', hash, actual]
      )
    )[0];
    if (actual === 'STUDENT')
      students[role] = (
        await sql(
          'INSERT INTO students(user_id,reg_no,department,year,gender) VALUES($1,$2,$3,2,$4) RETURNING id',
          [users[role].id, key + '-' + role, 'Test', role === 'FEMALE_STUDENT' ? 'FEMALE' : 'MALE']
        )
      )[0].id;
    const r = await request(app)
      .post('/api/auth/login')
      .send({ email: users[role].email, password: 'test-password' });
    tokens[role] = r.body.data.token;
  }
  north = (
    await sql(
      "INSERT INTO hostels(name,gender_type,total_floors,warden_id) VALUES($1,'MALE',3,$2) RETURNING id",
      [key + ' North', users.WARDEN.id]
    )
  )[0].id;
  south = (
    await sql(
      "INSERT INTO hostels(name,gender_type,total_floors,warden_id) VALUES($1,'FEMALE',3,$2) RETURNING id",
      [key + ' South', users.WARDEN.id]
    )
  )[0].id;
  const createRoom = async (number, capacity = 2, allowedYear = null) =>
    (
      await sql(
        'INSERT INTO rooms(hostel_id,room_number,floor,capacity,allowed_year) VALUES($1,$2,1,$3,$4) RETURNING id',
        [north, number, capacity, allowedYear]
      )
    )[0].id;
  room = await createRoom('101');
  room2 = await createRoom('102');
  fullRoom = await createRoom('103', 1);
  yearRoom = await createRoom('202', 2, 1);
  plan = (
    await sql(
      'INSERT INTO mess_plans(name,meals_per_day,rate_per_day) VALUES($1,3,100) RETURNING id',
      [key + ' plan']
    )
  )[0].id;
});
afterAll(async () => {
  const ids = Object.values(users).map((u) => u.id),
    sids = Object.values(students);
  await pool.query('DELETE FROM visitors WHERE student_id=ANY($1::int[])', [sids]);
  await pool.query('DELETE FROM notices WHERE posted_by=ANY($1::int[])', [ids]);
  await pool.query('DELETE FROM audit_logs WHERE user_id=ANY($1::int[])', [ids]);
  await pool.query('DELETE FROM users WHERE id=ANY($1::int[])', [ids]);
  await pool.query('DELETE FROM hostels WHERE name LIKE $1', [key + '%']);
  await pool.query('DELETE FROM mess_plans WHERE name LIKE $1', [key + '%']);
  await pool.query('DELETE FROM menu WHERE items=$1', [key]);
  await pool.end();
});
describe('identity, privacy and recovery', () => {
  test('AUTH01 missing and invalid tokens are rejected', async () => {
    expect((await request(app).get('/api/students')).status).toBe(401);
    expect(
      (await request(app).get('/api/students').set('Authorization', 'Bearer invalid')).status
    ).toBe(401);
  });
  test('AUTH02 signed token uses the current database role', async () => {
    const forged = jwt.sign({ userId: users.STUDENT.id, role: 'ADMIN' }, process.env.JWT_SECRET);
    expect(
      (
        await request(app)
          .get('/api/users')
          .set('Authorization', 'Bearer ' + forged)
      ).status
    ).toBe(403);
  });
  test('AUTH03 disabled accounts lose existing sessions and cannot log in', async () => {
    await sql('UPDATE users SET is_active=FALSE WHERE id=$1', [users.OTHER_STUDENT.id]);
    expect((await call('OTHER_STUDENT', 'get', '/auth/me')).status).toBe(401);
    expect(
      (
        await request(app)
          .post('/api/auth/login')
          .send({ email: users.OTHER_STUDENT.email, password: 'test-password' })
      ).status
    ).toBe(401);
    await sql('UPDATE users SET is_active=TRUE WHERE id=$1', [users.OTHER_STUDENT.id]);
  });
  test('AUTH04 API never exposes password hashes', async () => {
    const r = await call('ADMIN', 'get', '/users?limit=100');
    expect(r.status).toBe(200);
    expect(JSON.stringify(r.body)).not.toContain('password_hash');
  });
  test('AUTH05 invalid credentials and malformed JSON return useful client errors', async () => {
    expect(
      (await request(app).post('/api/auth/login').send({ email: 'bad', password: '' })).status
    ).toBe(400);
    expect(
      (
        await request(app)
          .post('/api/auth/login')
          .set('Content-Type', 'application/json')
          .send('{bad')
      ).status
    ).toBe(400);
  });
  test('PRIV01 students can read only their own profile, fees and complaints', async () => {
    expect((await call('STUDENT', 'get', '/students/me')).body.data.id).toBe(students.STUDENT);
    expect((await call('STUDENT', 'get', '/students/' + students.OTHER_STUDENT)).status).toBe(403);
    expect((await call('STUDENT', 'get', '/students')).status).toBe(403);
    expect(
      (await call('SECURITY', 'get', '/students/directory')).body.data.items[0]
    ).not.toHaveProperty('guardian_phone');
  });
  test('REC01 missing related records are validation errors and a following read works', async () => {
    expect(
      (
        await call('ADMIN', 'post', '/fees', {
          studentId: 2147483647,
          feeType: 'HOSTEL',
          amount: 20,
          dueDate: day(1),
        })
      ).status
    ).toBe(400);
    expect((await call('ADMIN', 'get', '/fees')).status).toBe(200);
  });
  test('REC02 database outage returns 503 and readiness recovers', async () => {
    const spy = jest
      .spyOn(db, 'query')
      .mockRejectedValueOnce(Object.assign(new Error('offline'), { code: 'ECONNREFUSED' }));
    const unavailable = await request(app).get('/api/ready');
    spy.mockRestore();
    expect(unavailable.status).toBe(503);
    expect((await request(app).get('/api/ready')).status).toBe(200);
  });
  test('ACC01 admin creates and updates staff; students cannot create staff', async () => {
    const input = {
      name: 'Test Colleague',
      email: key + '-new@hostel.test',
      password: 'long-password',
      role: 'SECURITY',
    };
    expect((await call('STUDENT', 'post', '/users', input)).status).toBe(403);
    const r = await call('ADMIN', 'post', '/users', input);
    expect(r.status).toBe(201);
    users.NEW = r.body.data;
    expect(
      (
        await call('ADMIN', 'patch', '/users/' + r.body.data.id, {
          name: 'Updated Colleague',
          role: 'SECURITY',
          is_active: false,
        })
      ).body.data.is_active
    ).toBe(false);
  });
  test('STU01 admin registers and updates a student profile', async () => {
    const input = {
      name: 'New Resident',
      email: key + '-resident@hostel.test',
      password: 'long-password',
      reg_no: key + '-new',
      department: 'Physics',
      year: 1,
      gender: 'MALE',
    };
    const r = await call('ADMIN', 'post', '/students', input);
    expect(r.status).toBe(201);
    users.RESIDENT = r.body.data.user;
    students.RESIDENT = r.body.data.id;
    expect(
      (
        await call('ADMIN', 'patch', '/students/' + r.body.data.id, {
          department: 'Mathematics',
          year: 2,
        })
      ).body.data.department
    ).toBe('Mathematics');
  });
});
describe('hostel and room workflows', () => {
  test('ROOM01 admin/warden edit hostel and reject a nonexistent floor', async () => {
    expect(
      (
        await call('WARDEN', 'patch', '/hostels/' + north, {
          name: key + ' North',
          total_floors: 3,
          warden_id: users.WARDEN.id,
        })
      ).status
    ).toBe(200);
    expect(
      (
        await call('ADMIN', 'post', '/rooms', {
          hostel_id: north,
          room_number: 'bad',
          floor: 9,
          capacity: 2,
        })
      ).status
    ).toBe(400);
  });
  test('ROOM02 room creation rejects duplicates, and filters use block/floor/capacity', async () => {
    const input = { hostel_id: south, room_number: '101', floor: 1, capacity: 2 };
    expect((await call('ADMIN', 'post', '/rooms', input)).status).toBe(201);
    expect((await call('ADMIN', 'post', '/rooms', input)).status).toBe(409);
    const r = await call(
      'WARDEN',
      'get',
      `/rooms?hostelId=${north}&floor=1&capacity=1&vacant=true`
    );
    expect(r.body.data.items.map((x) => x.id)).toEqual([fullRoom]);
    expect((await call('WARDEN', 'get', '/rooms?floor=wrong')).status).toBe(400);
  });
  test('ALLOT01 gender and year restrictions reject ineligible students', async () => {
    expect(
      (
        await call('WARDEN', 'post', '/allotments', {
          studentId: students.FEMALE_STUDENT,
          roomId: room,
        })
      ).status
    ).toBe(409);
    expect(
      (
        await call('WARDEN', 'post', '/allotments', {
          studentId: students.STUDENT,
          roomId: yearRoom,
        })
      ).status
    ).toBe(409);
  });
  test('ALLOT02 room and occupancy update atomically; duplicate active allocation is rejected', async () => {
    const r = await call('WARDEN', 'post', '/allotments', {
      studentId: students.STUDENT,
      roomId: room,
    });
    expect(r.status).toBe(201);
    expect(r.body.data.id).toBeGreaterThan(0);
    expect(
      (await sql('SELECT current_occupancy FROM rooms WHERE id=$1', [room]))[0].current_occupancy
    ).toBe(1);
    expect(
      (await call('WARDEN', 'post', '/allotments', { studentId: students.STUDENT, roomId: room2 }))
        .status
    ).toBe(409);
  });
  test('ROOM03 year rules cannot exclude current occupants', async () => {
    expect(
      (
        await call('WARDEN', 'patch', '/rooms/' + room, {
          floor: 1,
          capacity: 1,
          status: 'AVAILABLE',
          allowed_year: 1,
        })
      ).status
    ).toBe(409);
  });
  test('ALLOT03 concurrent requests cannot overfill one remaining bed', async () => {
    const results = await Promise.all([
      call('WARDEN', 'post', '/allotments', {
        studentId: students.OTHER_STUDENT,
        roomId: fullRoom,
      }),
      call('WARDEN', 'post', '/allotments', { studentId: students.RESIDENT, roomId: fullRoom }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(
      (await sql('SELECT current_occupancy FROM rooms WHERE id=$1', [fullRoom]))[0]
        .current_occupancy
    ).toBe(1);
  });
  test('CHANGE01 room request is visible only to its owner', async () => {
    const r = await call('STUDENT', 'post', '/room-changes', {
      requestedRoomId: room2,
      reason: 'Quiet study space',
    });
    expect(r.status).toBe(201);
    changeId = r.body.data.id;
    expect(
      (await call('STUDENT', 'get', '/room-changes')).body.data.items.some((x) => x.id === changeId)
    ).toBe(true);
    expect(
      (await call('OTHER_STUDENT', 'get', '/room-changes')).body.data.items.some(
        (x) => x.id === changeId
      )
    ).toBe(false);
  });
  test('CHANGE02 approval moves room occupancy and cannot be decided twice', async () => {
    const r = await call('WARDEN', 'patch', '/room-changes/' + changeId + '/decision', {
      decision: 'APPROVED',
    });
    expect(r.status).toBe(200);
    expect((await call('STUDENT', 'get', '/allotments/me')).body.data.room_id).toBe(room2);
    expect(
      (await sql('SELECT current_occupancy FROM rooms WHERE id=$1', [room]))[0].current_occupancy
    ).toBe(0);
    expect(
      (
        await call('WARDEN', 'patch', '/room-changes/' + changeId + '/decision', {
          decision: 'REJECTED',
        })
      ).status
    ).toBe(409);
  });
  test('CHANGE03 failed move rolls back and rejection keeps the current allocation', async () => {
    const r = await call('STUDENT', 'post', '/room-changes', {
      requestedRoomId: fullRoom,
      reason: 'Test full room',
    });
    expect(r.status).toBe(201);
    expect(
      (
        await call('WARDEN', 'patch', '/room-changes/' + r.body.data.id + '/decision', {
          decision: 'APPROVED',
        })
      ).status
    ).toBe(409);
    expect((await call('STUDENT', 'get', '/allotments/me')).body.data.room_id).toBe(room2);
    expect(
      (
        await call('WARDEN', 'patch', '/room-changes/' + r.body.data.id + '/decision', {
          decision: 'REJECTED',
        })
      ).status
    ).toBe(200);
  });
  test('VACATE01 vacating releases a bed and appends audit evidence', async () => {
    const active = (await call('STUDENT', 'get', '/allotments/me')).body.data;
    expect((await call('WARDEN', 'patch', '/allotments/' + active.id + '/vacate', {})).status).toBe(
      200
    );
    expect((await call('STUDENT', 'get', '/allotments/me')).body.data).toBeNull();
    expect(
      (
        await sql("SELECT id FROM audit_logs WHERE user_id=$1 AND action='ROOM_VACATED'", [
          users.WARDEN.id,
        ])
      ).length
    ).toBe(1);
  });
});
describe('mess, leave, billing and payments', () => {
  test('MESS01 available plans and enrolment creation are visible to students', async () => {
    expect((await call('STUDENT', 'get', '/mess/plans')).body.data.some((p) => p.id === plan)).toBe(
      true
    );
    const r = await call('STUDENT', 'post', '/mess/enrolments', {
      planId: plan,
      startDate: day(1),
    });
    expect(r.status).toBe(201);
    enrolment = r.body.data.id;
    expect(
      (await call('STUDENT', 'post', '/mess/enrolments', { planId: plan, startDate: day(1) }))
        .status
    ).toBe(409);
  });
  test('MESS02 another student cannot end an enrolment, and future starts cannot end today', async () => {
    expect(
      (await call('OTHER_STUDENT', 'patch', '/mess/enrolments/' + enrolment + '/end', {})).status
    ).toBe(403);
    expect(
      (await call('STUDENT', 'patch', '/mess/enrolments/' + enrolment + '/end', {})).status
    ).toBe(409);
  });
  test('MENU01 saving a menu twice updates a single date/meal entry', async () => {
    const input = { menuDate: day(1), mealType: 'LUNCH', items: key };
    const first = await call('MESS_MANAGER', 'post', '/mess/menu', input);
    expect(first.status).toBe(201);
    menu = first.body.data.id;
    expect((await call('MESS_MANAGER', 'post', '/mess/menu', input)).body.data.id).toBe(menu);
  });
  test('ATT01 attendance requires enrolment and repeat marking updates one row', async () => {
    expect(
      (
        await call('MESS_MANAGER', 'post', '/mess/attendance', {
          studentId: students.OTHER_STUDENT,
          menuId: menu,
          status: 'PRESENT',
        })
      ).status
    ).toBe(409);
    const a = await call('MESS_MANAGER', 'post', '/mess/attendance', {
      studentId: students.STUDENT,
      menuId: menu,
      status: 'PRESENT',
    });
    expect(a.status).toBe(200);
    const b = await call('MESS_MANAGER', 'post', '/mess/attendance', {
      studentId: students.STUDENT,
      menuId: menu,
      status: 'ABSENT',
    });
    expect(b.body.data.id).toBe(a.body.data.id);
    expect(b.body.data.status).toBe('ABSENT');
  });
  test('LEAVE01 valid leave is approved and overlap is blocked inclusively', async () => {
    const r = await call('STUDENT', 'post', '/leaves', {
      fromDate: day(10),
      toDate: day(11),
      reason: 'Family event',
    });
    expect(r.status).toBe(201);
    leave = r.body.data.id;
    expect(
      (
        await call('STUDENT', 'post', '/leaves', {
          fromDate: day(11),
          toDate: day(12),
          reason: 'Overlap',
        })
      ).status
    ).toBe(409);
    expect(
      (await call('WARDEN', 'patch', '/leaves/' + leave + '/decision', { decision: 'APPROVED' }))
        .status
    ).toBe(200);
    expect(
      (await call('WARDEN', 'patch', '/leaves/' + leave + '/decision', { decision: 'REJECTED' }))
        .status
    ).toBe(409);
  });
  test('LEAVE02 invalid dates and whitespace-only reasons are rejected', async () => {
    expect(
      (
        await call('STUDENT', 'post', '/leaves', {
          fromDate: day(12),
          toDate: day(10),
          reason: 'Invalid order',
        })
      ).status
    ).toBe(400);
    expect(
      (
        await call('STUDENT', 'post', '/leaves', {
          fromDate: day(20),
          toDate: day(21),
          reason: '   ',
        })
      ).status
    ).toBe(400);
  });
  test('BILL01 approved leave produces exact rebate and linked fee, with duplicates blocked', async () => {
    const r = await call('MESS_MANAGER', 'post', '/mess/bills/generate', {
      studentId: students.STUDENT,
      month,
      year,
      extras: 5,
    });
    expect(r.status).toBe(201);
    bill = r.body.data.bill;
    fee = r.body.data.fee;
    expect(Number(bill.rebate)).toBe(200);
    expect(Number(bill.total_amount)).toBe((days - 2) * 100 + 5);
    expect(fee.mess_bill_id).toBe(bill.id);
    expect(
      (
        await call('MESS_MANAGER', 'post', '/mess/bills/generate', {
          studentId: students.STUDENT,
          month,
          year,
          extras: 0,
        })
      ).status
    ).toBe(409);
  });
  test('BILL02 students cannot read another student’s bill or fee using query overrides', async () => {
    const bills = await call('OTHER_STUDENT', 'get', '/mess/bills?studentId=' + students.STUDENT);
    expect(bills.body.data.items).toEqual([]);
    const fees = await call('OTHER_STUDENT', 'get', '/fees?studentId=' + students.STUDENT);
    expect(fees.body.data.items).toEqual([]);
  });
  test('PAY01 partial and full payments synchronise the bill and reject overpayment', async () => {
    expect(
      (await call('ADMIN', 'post', '/fees/' + fee.id + '/payments', { amount: 10, method: 'CASH' }))
        .status
    ).toBe(201);
    expect(
      (
        await call('ADMIN', 'post', '/fees/' + fee.id + '/payments', {
          amount: Number(fee.amount),
          method: 'CASH',
        })
      ).status
    ).toBe(409);
    expect(
      (
        await call('ADMIN', 'post', '/fees/' + fee.id + '/payments', {
          amount: Number(fee.amount) - 10,
          method: 'UPI',
        })
      ).status
    ).toBe(201);
    expect((await sql('SELECT status FROM mess_bills WHERE id=$1', [bill.id]))[0].status).toBe(
      'PAID'
    );
    expect(
      (await call('ADMIN', 'post', '/fees/' + fee.id + '/payments', { amount: 1, method: 'CASH' }))
        .status
    ).toBe(409);
  });
  test('PAY02 invalid and sub-paise payment amounts are rejected', async () => {
    expect(
      (await call('ADMIN', 'post', '/fees/' + fee.id + '/payments', { amount: 0, method: 'CASH' }))
        .status
    ).toBe(400);
    expect(
      (
        await call('ADMIN', 'post', '/fees/' + fee.id + '/payments', {
          amount: 0.001,
          method: 'CASH',
        })
      ).status
    ).toBe(400);
  });
  test('MESS03 multiple non-overlapping plan periods are billed together', async () => {
    await sql(
      "INSERT INTO mess_enrolments(student_id,plan_id,start_date,end_date,status) VALUES($1,$2,$3,$4,'ENDED'),($1,$2,$5,$6,'ENDED')",
      [students.OTHER_STUDENT, plan, day(1), day(5), day(10), day(12)]
    );
    const r = await call('MESS_MANAGER', 'post', '/mess/bills/generate', {
      studentId: students.OTHER_STUDENT,
      month,
      year,
      extras: 0,
    });
    expect(r.status).toBe(201);
    expect(Number(r.body.data.bill.total_amount)).toBe(800);
    expect(
      (
        await call('OTHER_STUDENT', 'post', '/mess/enrolments', {
          planId: plan,
          startDate: day(11),
        })
      ).status
    ).toBe(409);
  });
  test('MESS04 ending a current enrolment preserves its historical dates', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const r = await call('FEMALE_STUDENT', 'post', '/mess/enrolments', {
      planId: plan,
      startDate: today,
    });
    expect(r.status).toBe(201);
    const ended = await call(
      'FEMALE_STUDENT',
      'patch',
      '/mess/enrolments/' + r.body.data.id + '/end',
      {}
    );
    expect(ended.status).toBe(200);
    expect(ended.body.data.status).toBe('ENDED');
    expect(
      (await call('FEMALE_STUDENT', 'patch', '/mess/enrolments/' + r.body.data.id + '/end', {}))
        .status
    ).toBe(409);
  });
  test('FB01 feedback permits one valid rating per student, meal and day', async () => {
    const input = { mealType: 'DINNER', rating: 4, comments: 'More fruit please' };
    expect((await call('STUDENT', 'post', '/mess/feedback', input)).status).toBe(201);
    expect((await call('STUDENT', 'post', '/mess/feedback', input)).status).toBe(409);
    expect((await call('STUDENT', 'post', '/mess/feedback', { ...input, rating: 6 })).status).toBe(
      400
    );
  });
  test('FB02 feedback insights aggregates meal sentiment for managers and blocks students', async () => {
    const manager = await call('MESS_MANAGER', 'get', '/mess/feedback/insights');
    expect(manager.status).toBe(200);
    const dinner = manager.body.data.find((x) => x.meal_type === 'DINNER');
    expect(dinner).toBeTruthy();
    expect(dinner.responses).toBeGreaterThanOrEqual(1);
    expect(dinner.top_keywords).toContain('fruit');
    expect((await call('STUDENT', 'get', '/mess/feedback/insights')).status).toBe(403);
  });
});
describe('service operations and reports', () => {
  test('COMP01 complaints follow open, assigned and resolved states with staff ownership', async () => {
    const r = await call('STUDENT', 'post', '/complaints', {
      category: 'Plumbing',
      description: 'Leaking tap',
    });
    expect(r.status).toBe(201);
    complaint = r.body.data.id;
    expect(
      (await call('OTHER_STUDENT', 'get', '/complaints')).body.data.items.some(
        (x) => x.id === complaint
      )
    ).toBe(false);
    expect(
      (
        await call('WARDEN', 'patch', '/complaints/' + complaint + '/assign', {
          assignedTo: users.MAINTENANCE.id,
        })
      ).status
    ).toBe(200);
    expect(
      (
        await call('OTHER_MAINTENANCE', 'patch', '/complaints/' + complaint + '/status', {
          status: 'RESOLVED',
        })
      ).status
    ).toBe(403);
    expect(
      (
        await call('MAINTENANCE', 'patch', '/complaints/' + complaint + '/status', {
          status: 'RESOLVED',
        })
      ).body.data.status
    ).toBe('RESOLVED');
    expect(
      (
        await call('WARDEN', 'patch', '/complaints/' + complaint + '/assign', {
          assignedTo: users.MAINTENANCE.id,
        })
      ).status
    ).toBe(409);
  });
  test('VIS01 visitor entry and exit persist; duplicate exit is rejected', async () => {
    const r = await call('SECURITY', 'post', '/visitors', {
      studentId: students.STUDENT,
      visitorName: 'Demo Guest',
      relation: 'Family',
    });
    expect(r.status).toBe(201);
    visitor = r.body.data.id;
    const out = await call('SECURITY', 'patch', '/visitors/' + visitor + '/exit', {});
    expect(out.status).toBe(200);
    expect(new Date(out.body.data.out_time) > new Date(out.body.data.in_time)).toBe(true);
    expect((await call('SECURITY', 'patch', '/visitors/' + visitor + '/exit', {})).status).toBe(
      409
    );
  });
  test('OUT01 security sees only currently approved outpasses', async () => {
    await sql(
      "INSERT INTO leave_requests(student_id,from_date,to_date,reason,status) VALUES($1,CURRENT_DATE,CURRENT_DATE,'Today approved','APPROVED')",
      [students.OTHER_STUDENT]
    );
    const r = await call('SECURITY', 'get', '/leaves/outpasses/today');
    expect(r.status).toBe(200);
    expect(r.body.data.every((x) => x.status === 'APPROVED')).toBe(true);
    expect(r.body.data.some((x) => x.student_id === students.OTHER_STUDENT)).toBe(true);
  });
  test('NOTICE01 wardens publish notices readable by all roles', async () => {
    const r = await call('WARDEN', 'post', '/notices', {
      title: key,
      content: 'Maintenance schedule',
    });
    expect(r.status).toBe(201);
    for (const role of roles)
      expect(
        (await call(role, 'get', '/notices?limit=100')).body.data.items.some(
          (x) => x.id === r.body.data.id
        )
      ).toBe(true);
    expect(
      (await call('STUDENT', 'post', '/notices', { title: 'No', content: 'Not permitted' })).status
    ).toBe(403);
  });
  test('PAGE01 pagination reaches records after the first page', async () => {
    await sql(
      "INSERT INTO notices(title,content,posted_by) SELECT $1||n::text,'Pagination fixture',$2 FROM generate_series(1,25)n",
      [key, users.WARDEN.id]
    );
    const a = await call('STUDENT', 'get', '/notices?limit=20&page=1'),
      b = await call('STUDENT', 'get', '/notices?limit=20&page=2');
    expect(a.body.data.items.length).toBe(20);
    expect(b.body.data.items.length).toBeGreaterThan(0);
    expect(
      a.body.data.items.map((x) => x.id).some((id) => b.body.data.items.some((x) => x.id === id))
    ).toBe(false);
  });
  test('REPORT01 reports reflect occupancy, outstanding dues and date-filtered attendance', async () => {
    expect((await call('ADMIN', 'get', '/reports/occupancy')).status).toBe(200);
    const dues = await call('ADMIN', 'get', '/reports/defaulters');
    expect(dues.body.data.some((x) => x.student_id === students.STUDENT)).toBe(false);
    expect(
      dues.body.data.some(
        (x) => x.student_id === students.OTHER_STUDENT && Number(x.amount_owed) === 800
      )
    ).toBe(true);
    expect(
      (await call('ADMIN', 'get', `/reports/mess-count?from=${day(1)}&to=${day(days)}`)).status
    ).toBe(200);
    expect(
      (await call('ADMIN', 'get', `/reports/leaves?from=${day(20)}&to=${day(1)}`)).status
    ).toBe(400);
    expect((await call('STUDENT', 'get', '/reports/defaulters')).status).toBe(403);
  });
  test('DASH01 every role receives its own summary without private details', async () => {
    for (const role of roles) {
      const r = await call(role, 'get', '/reports/summary');
      expect(r.status).toBe(200);
      expect(r.body.data.length).toBeGreaterThan(0);
      expect(JSON.stringify(r.body)).not.toContain('guardian');
    }
  });
});
