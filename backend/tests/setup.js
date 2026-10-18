require('dotenv').config();
process.env.DATABASE_URL=process.env.DATABASE_URL_TEST;
process.env.JWT_SECRET=process.env.JWT_SECRET||'test-only-secret';
