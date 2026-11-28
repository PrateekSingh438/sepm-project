const fs = require('fs');
const path = require('path');
require('../src/config/loadEnv');
const { Client } = require('pg');
async function main() {
  const target = process.argv.includes('--test')
    ? process.env.DATABASE_URL_TEST
    : process.env.DATABASE_URL;
  if (!target) throw new Error('Configure DATABASE_URL / DATABASE_URL_TEST first');
  const client = new Client({ connectionString: target });
  await client.connect();
  try {
    const exists = await client.query("SELECT to_regclass('public.users') AS name");
    if (exists.rows[0].name) {
      console.log(
        'Schema already exists; no tables changed. Apply database/migrations/001_endsem.sql for an older installation.'
      );
      return;
    }
    await client.query('BEGIN');
    await client.query(fs.readFileSync(path.join(__dirname, '../../database/schema.sql'), 'utf8'));
    await client.query('COMMIT');
    console.log('Schema initialised');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    await client.end();
  }
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
