const { Pool, types } = require('pg');

// Keep SQL DATE values timezone-independent for leave and billing calculations.

types.setTypeParser(1082, (value) => value);

const pool = new Pool({
  connectionString:
    process.env.NODE_ENV === 'test' ? process.env.DATABASE_URL_TEST : process.env.DATABASE_URL,
});

async function query(text, values = []) {
  return pool.query(text, values);
}

async function withTransaction(work) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const result = await work(client);

    await client.query('COMMIT');

    return result;
  } catch (error) {
    await client.query('ROLLBACK');

    throw error;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, withTransaction };
