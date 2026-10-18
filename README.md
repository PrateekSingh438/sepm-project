# Hostel Management System

A web application for college hostel operations: room allotments, mess menus and bills, fees, leave approvals, complaints, visitors, notices, and reports. The API uses role-based access for administrators, wardens, mess managers, students, security, and maintenance staff.

## Tech stack

- Frontend: React, Vite, React Router, Axios, plain CSS
- Backend: Node.js 20+, Express
- Database: PostgreSQL with the `pg` library
- Authentication and validation: JWT, bcrypt, zod
- Testing and quality: Jest, Supertest, ESLint, Prettier

## Prerequisites

Install Node.js 20 or later, npm, and PostgreSQL. Ensure `psql` and `createdb` are available from your terminal.

## Install and configure

From the repository root:

```powershell
createdb hostel_db
psql -d hostel_db -f database/schema.sql
psql -d hostel_db -f database/seed.sql
Copy-Item backend/.env.example backend/.env
```

Edit `backend/.env` with your PostgreSQL username and password and a private `JWT_SECRET`. Seed accounts are for local development only. Change their passwords before using any shared environment.

## Run the application

In one terminal:

```powershell
cd backend
npm install
npm run dev
```

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Vite prints the local URL. The frontend calls `http://localhost:5000/api` by default. To use another API URL, add `VITE_API_URL` to the frontend environment.

## Development-only sample logins

The seed accounts use the development-only password `password`.

| Role | Email |
|---|---|
| Admin | `admin@hostel.test` |
| Warden | `warden@hostel.test` |
| Mess manager | `mess@hostel.test` |
| Student | `asha@hostel.test` |
| Security | `security@hostel.test` |
| Maintenance | `maintenance@hostel.test` |

These are obvious dummy accounts and must not be used outside development.

## Tests and code quality

Create a separate test database and apply the schema:

```powershell
createdb hostel_db_test
psql -d hostel_db_test -f database/schema.sql
```

Set `DATABASE_URL_TEST` in `backend/.env`, then run:

```powershell
cd backend
npm test
npm run lint
npx prettier --check src tests
cd ../frontend
npm run lint
npm run build
npx prettier --check src
```

The unit tests cover mess bill math, leave dates and overlap, and payment amounts. The integration tests use the separate test database.

## Project layout

```
database/       PostgreSQL schema and development seed
backend/src/    Express app, middleware, utilities, and feature modules
backend/tests/  Jest unit and integration tests
frontend/src/   React app, role workspaces, shared components, and CSS
docs/           Architecture notes and test cases
```

Business logic lives in services. Repositories contain parameterized SQL. Multi-table operations use transactions. The frontend exposes the workflows available to each signed-in role.

## AI-tool usage disclosure

AI coding assistance was used to create and review this project scaffold and implementation. Review configuration, database migrations, and development credentials before deploying.
