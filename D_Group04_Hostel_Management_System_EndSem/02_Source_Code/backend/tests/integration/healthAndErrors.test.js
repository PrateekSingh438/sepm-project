const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../../src/app');
const { pool } = require('../../src/config/db');

const email = 'health-check-' + process.pid + '@hostel.test';
let token;

beforeAll(async () => {
  await pool.query('DELETE FROM users WHERE email=$1', [email]);
  const passwordHash = await bcrypt.hash('health-password', 4);
  await pool.query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4)', [
    'Health Tester',
    email,
    passwordHash,
    'ADMIN',
  ]);
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'health-password' });
  token = res.body.data.token;
});

afterAll(async () => {
  await pool.query('DELETE FROM users WHERE email=$1', [email]);
  await pool.end();
});

describe('service health, routing, and parameter validation', () => {
  test('GET /api/health and GET /api/ready return operational status', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body).toEqual({ success: true, data: { status: 'ok' } });

    const ready = await request(app).get('/api/ready');
    expect(ready.status).toBe(200);
    expect(ready.body).toEqual({ success: true, data: { status: 'ready' } });
  });

  test('unknown routes return structured 404 JSON when authenticated or outside /api', async () => {
    const res = await request(app)
      .get('/api/does-not-exist')
      .set('Authorization', 'Bearer ' + token);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ success: false, message: 'Route not found' });

    const outside = await request(app).get('/unknown-path');
    expect(outside.status).toBe(404);
    expect(outside.body).toEqual({ success: false, message: 'Route not found' });
  });

  test('invalid numeric route parameters return 400 validation error', async () => {
    const res = await request(app)
      .get('/api/students/not-a-number')
      .set('Authorization', 'Bearer ' + token);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
