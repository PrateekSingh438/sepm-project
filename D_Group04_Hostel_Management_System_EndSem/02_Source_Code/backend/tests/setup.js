require('../src/config/loadEnv');
if (!process.env.DATABASE_URL_TEST)
  throw new Error('DATABASE_URL_TEST is required; tests never use the development database');
if (process.env.DATABASE_URL_TEST === process.env.DATABASE_URL)
  throw new Error('Test and development databases must be separate');
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret';
