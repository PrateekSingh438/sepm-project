# HostelDesk

Hostel Management System including Mess Management · Group 4 · Section D.

React/Vite frontend, Express API, PostgreSQL (`pg`), JWT/bcrypt and Zod. Administrators, wardens, mess managers, students, security and maintenance staff share one database with role-specific workspaces.

## Requirements

- Node.js 20.19+ or 22.12+ and npm (verified here with Node 22.13.1).
- PostgreSQL 18 was verified locally; PostgreSQL 14+ supports the SQL features used but was not separately tested.
- A modern browser. Automated API checks passed; interactive browser and responsive visual checks are pending because computer-use access failed in the preparation environment.
- Ports 5000 (API) and 5173 (frontend) available.

## One-command Windows demo

With Node and PostgreSQL installed, run from this source directory:

```powershell
node scripts/demo.mjs
```

The launcher creates an isolated local PostgreSQL cluster under `tmp/postgres` on port 55432, initialises/seeds separate demo/test databases and starts the API/frontend in hidden background processes. It creates an ignored `backend/.env.local` demo profile and preserves your existing `.env`. It binds the database and web servers to loopback; its local demo database uses trust authentication and only synthetic data. It installs dependencies only when absent. Stop its own web processes with `node scripts/demo.mjs --stop`; the demo database stays available until explicitly stopped with node scripts/demo.mjs --stop --stop-db. The regular setup below supports an existing PostgreSQL service instead.

Local configuration is loaded from `backend/.env.local`, then `backend/.env`, using absolute paths. Existing environment variables take priority. Remove/rename the local profile when switching back to another database configuration.

## Install

Run from this source directory (`02_Source_Code` inside the submission):

```powershell
npm.cmd ci --prefix backend
npm.cmd ci --prefix frontend
Copy-Item backend/.env.example backend/.env
```

Configure `backend/.env` with your local PostgreSQL account and a generated `JWT_SECRET`. The development and test URLs must identify different databases. Never package `.env`.

```dotenv
PORT=5000
DATABASE_URL=postgres://USER:PASSWORD@127.0.0.1:5432/hostel_db
DATABASE_URL_TEST=postgres://USER:PASSWORD@127.0.0.1:5432/hostel_db_test
JWT_SECRET=replace_with_a_long_random_local_value
JWT_EXPIRES_IN=8h
```

Create the two empty databases using pgAdmin or PostgreSQL's CLI:

```powershell
createdb -h 127.0.0.1 -U YOUR_POSTGRES_USER hostel_db
createdb -h 127.0.0.1 -U YOUR_POSTGRES_USER hostel_db_test
cd backend
npm.cmd run db:setup
npm.cmd run db:setup:test
npm.cmd run db:seed
```

`db:setup` applies `database/schema.sql` to an empty database. It leaves an existing schema unchanged. For the original mid-semester schema, apply `database/migrations/001_endsem.sql` with `psql -v ON_ERROR_STOP=1 -d YOUR_DATABASE -f PATH_TO_MIGRATION` to both databases first. Historical manually created MESS fees are not automatically linked to old bills; new generated bills have an explicit fee link.

Seeding is repeatable and preserves edited workflow records. It creates six synthetic residents, six operational roles, an inactive login example, two blocks, ten rooms, three plans, a rolling meal schedule, attendance, leave, room-change, complaints, visitor, feedback, fee, payment and bill examples. Do not seed a production database. Boundary and invalid scenarios are generated in the separate test database by the test suite.

## Start

In one terminal from the source directory:

```powershell
cd backend
npm.cmd run dev
```

In a second terminal:

```powershell
cd frontend
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open `http://127.0.0.1:5173`. API liveness is `http://127.0.0.1:5000/api/health`; database readiness is `/api/ready`. The frontend uses `http://localhost:5000/api` by default. Set `VITE_API_URL` in `frontend/.env` if the API port changes. Rebuild after changing frontend environment values.

The preparation run used an isolated workspace cluster at port 55432 with databases `hostel_endsem` and `hostel_endsem_test`. Its database files, `.env`, caches and node_modules are deliberately excluded from the ZIP. Follow the normal setup above on another machine.

## Synthetic development accounts

All accounts below use password **`password`**, for local demonstration only. The login page can fill these sample accounts; signing in still calls the real API.

| Role | Email |
|---|---|
| Administrator | admin@hostel.test |
| Warden | warden@hostel.test |
| Mess manager | mess@hostel.test |
| Student | asha@hostel.test |
| Security | security@hostel.test |
| Maintenance | maintenance@hostel.test |

Additional students: `dev@hostel.test`, `mina@hostel.test`, `ravi@hostel.test`, `sara@hostel.test`, `ishaan@hostel.test`. `inactive@hostel.test` demonstrates rejected inactive logins. All operational names, contact details and transactions are synthetic. Group identities in the final report come from the supplied course document.

## Test and build

From `backend`, after configuring the separate test database:

```powershell
npm.cmd test
npm.cmd run lint
npx.cmd prettier --check src tests scripts
```

From `frontend`:

```powershell
npm.cmd run lint
npm.cmd run build
npx.cmd prettier --check src
```

The API suite creates its own fixtures and cleans them up. Never set the test URL to the development database; setup rejects identical URLs. Tests include unit logic, API workflows, negative input, concurrent allotment, regression and simulated database outage/recovery. They are automated acceptance checks, not a user study.

For a running-server smoke check of every role's configured workspace endpoint, run `node scripts/live-smoke.mjs` from the source directory. It uses only the documented sample accounts and writes `smoke-results.json` in the current directory (ignored). It checks API responses and the served frontend shell, not browser interactions.

## Daily use

See `docs/Usage_Guide.md` for role workflows and `docs/Demo_Walkthrough.md` for a final demonstration script. The submission report is `../01_Final_Report/Final_Project_Report.pdf`. Detailed test cases, traceability and execution evidence are in `../03_Testing/`.

Billing uses enrolled calendar days minus approved overlapping leave, multiplied by each plan's daily rate, plus extras. Attendance is tracked for meal counts; it does not independently reduce the fixed daily-plan charge. Multiple plan periods are summed. If plans have different rates in one month, the displayed daily rate is a weighted average; the bill total is computed from the individual periods. Payments are records of externally collected money; there is no payment gateway. A fully paid linked MESS fee also marks its bill paid.

Registration is managed by an administrator. Academic-year room reservation is optional; gender and capacity checks always apply. Room changes move into a vacant bed; two-way swaps and a waiting-list queue are outside the final scope. Notifications are in-app notices with an unread indicator; no email or SMS service is configured.

## Troubleshooting

- **Connection refused / readiness 503:** start PostgreSQL and check the host/port/database in the configured URL. Confirm the account can connect using pgAdmin or psql.
- **`psql` or `createdb` not found:** use their full path, such as `C:\Program Files\PostgreSQL\18\bin\psql.exe`, or create databases in pgAdmin.
- **Missing column after upgrading:** apply the end-semester migration to the intended development and test databases.
- **Port already used:** stop only the server you own, or change PORT and VITE_API_URL together. Vite uses strictPort in the command above to avoid silently moving to another address.
- **401:** sign out and sign in again. Inactive accounts and changed roles are checked against the database on every API call.
- **409:** read the business message: common causes are a full room, duplicate enrolment/bill, overlapping leave or an already-decided request.
- **Lookup selection empty:** initialise/seed the database, refresh, and check the API response. A student with no free eligible bed needs the warden to arrange availability.
- **Repeat seeding does not restore a changed demo:** this preserves entered records. Use a newly created empty development database if a completely fresh demo is required.

## Source layout

```text
backend/src/        Routes, controllers, services, repositories and validation
backend/tests/      Jest unit and integration/system API tests
backend/scripts/    Database initialisation and repeatable synthetic seeding
database/           Schema, migration and sample SQL
frontend/src/       Role workspaces, shared UI and local CSS
scripts/            Running-server smoke verification
docs/               Usage, final demo script and factual change notes
```

## Acknowledgements and AI disclosure

Uses React, Vite, React Router, Axios, Express, node-postgres, bcrypt, jsonwebtoken, Zod, Jest, Supertest, ESLint and Prettier under their respective licences. Lockfiles record exact installed dependencies.

OpenAI Codex assisted with auditing, implementation, UI styling, synthetic fixtures, tests and submission documentation. Outputs were checked with automated tests, live HTTP requests, lint, production build, and PDF rendering. Browser interaction and user evaluation were not completed. Student review, individual contributions and the final live demonstration still require the group's genuine confirmation.

Dependency security updates: bcrypt 6, Zod 4 and patched Express 4 dependencies retain the existing stack. Vite/plugin React and React Router were updated to patched supported releases; development watching uses Node's built-in watcher. Exact versions are locked. Final npm audit results are recorded in the submission evidence.
