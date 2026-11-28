const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../../src/app');
const { pool } = require('../../src/config/db');

const email = 'integration-student@hostel.test';
let token;
beforeAll(async () => {
  await pool.query('DELETE FROM users WHERE email=$1', [email]);
  const passwordHash = await bcrypt.hash('development-password', 4);
  await pool.query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4)', [
    'Integration Student',
    email,
    passwordHash,
    'STUDENT',
  ]);
});
afterAll(async () => {
  await pool.query('DELETE FROM users WHERE email=$1', [email]);
  await pool.end();
});
describe('authentication and access', () => {
  test('logs in with a valid password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'development-password' });
    expect(response.status).toBe(200);
    expect(response.body.data.token).toBeTruthy();
    expect(response.body.data.user.role).toBe('STUDENT');
    token = response.body.data.token;
  });
  test('rejects an incorrect password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'wrong-password' });
    expect(response.status).toBe(401);
  });
  test('denies a student access to account administration', async () => {
    const response = await request(app)
      .get('/api/users')
      .set('Authorization', 'Bearer ' + token);
    expect(response.status).toBe(403);
  });
  test('returns an empty result when the student has no room assignment', async () => {
    const response = await request(app)
      .get('/api/allotments/me')
      .set('Authorization', 'Bearer ' + token);
    expect(response.status).toBe(200);
    expect(response.body.data).toBeNull();
  });
});

test('PRIV02 student accounts without a profile cannot read global complaints or feedback', async () => {
  for (const endpoint of ['/api/complaints', '/api/mess/feedback']) {
    const r = await request(app)
      .get(endpoint)
      .set('Authorization', 'Bearer ' + token);
    expect(r.status).toBe(404);
  }
});
