const fs = require('fs');
const path = require('path');
require('../src/config/loadEnv');
const { Client } = require('pg');

async function main() {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    await c.query('BEGIN');
    await c.query(fs.readFileSync(path.join(__dirname, '../../database/seed.sql'), 'utf8'));
    await c.query('COMMIT');
    const { generateBill } = require('../src/modules/mess/mess.service');
    const { pool } = require('../src/config/db');

    const people = await c.query(
      "SELECT s.id,u.email FROM students s JOIN users u ON u.id=s.user_id WHERE u.email IN ('asha@hostel.test','dev@hostel.test')"
    );

    const admin = (await c.query("SELECT id FROM users WHERE email='admin@hostel.test'")).rows[0];

    const now = new Date(),
      month = now.getUTCMonth() || 12,
      year = now.getUTCFullYear() - (now.getUTCMonth() === 0 ? 1 : 0);

    try {
      for (const student of people.rows) {
        const existing = await c.query(
          'SELECT id FROM mess_bills WHERE student_id=$1 AND month=$2 AND year=$3',
          [student.id, month, year]
        );
        if (!existing.rowCount)
          await generateBill({ studentId: student.id, month, year, extras: 0 }, admin.id);
      }
    } finally {
      await pool.end();
    }

    console.log('Synthetic development data ready (existing fixtures preserved).');
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    await c.end();
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
