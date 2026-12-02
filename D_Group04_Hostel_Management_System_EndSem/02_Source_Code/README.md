# HostelDesk

[![HostelDesk CI/CD](https://github.com/PrateekSingh438/sepm-project/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/PrateekSingh438/sepm-project/actions/workflows/ci-cd.yml)

A hostel management application for rooms, mess services, fees, leave, visitors and maintenance. Built with React, Express and PostgreSQL.

**Group 4 · Section D** · Instructor: Dr. Satarupa Chakrabarti

| Member | Reg. No. | Development & Engineering Contributions | Verification & Quality Ownership |
|---|---|---|---|
| **Prateek Singh** *(Team Lead)* | 20243213 | Led project planning, team coordination, and milestone integration; engineered the Express REST API and core backend modules (`auth`, `users`, `students`, `rooms`, `allotments`, `mess`, `fees`, `leaves`, `complaints`, `visitors`, `notices`, `reports`); implemented JWT authentication, bcrypt password hashing, role-based authorization middleware (`auth.js`, `authorize.js`), Zod request validation (`validate.js`), centralized PostgreSQL error mapping (`errorHandler.js`), and concurrency-safe transactional workflows (`withTransaction`, row locking, mess billing rebates, and audit logging); integrated reviewed fixes and release packaging across the codebase. | Final integration review; updated final test records, SRS/design appendices, and requirements traceability (`D_Group04_Hostel_Management_System_EndSem/`). |
| **Pranjal Gupta** | 20243211 | Designed the layered `Controller → Service → Repository` architecture, UML/ER diagrams, and state workflows; authored the PostgreSQL schema, partial unique indexes, `FOR UPDATE` locking, and timezone-safe `DATE` config (`db.js`, `schema.sql`); fine-tuned backend queries, pagination totals, table filters, human-readable joins, and safety guards; implemented hybrid AI Mess Feedback Insights (`gemini-3.5-flash-lite` + local fallback), Mess Plan/weekly menu features, and the 3-stage GitHub Actions CI/CD pipeline (`.github/workflows/ci-cd.yml`). | **Performance verification:** API latency benchmarking (`scripts/live-smoke.mjs`), Windows `client.js` IPv4 loopback fix (~2.1s → ~15ms), and query/CI timing checks. |
| **Neeraj Singh** | 20243179 | Built the React + Vite frontend workspace (`frontend/src/`), role-specific dashboards, reusable data tables, dynamic forms, notice unread tracking, header actions, and CSV export UI. | **Security & privacy review:** RBAC route isolation, student self-only data checks, admin self-deactivation guard, occupied-room protection, and CSV formula-injection neutralization. |
| **Neeraj Sharma** | 20243178 | Authored the SRS, system documentation, usage guide, demonstration walkthrough (`docs/`), and README CI/feature docs; assisted in backend/frontend refinements including student roommate view, pending-leave cancellation, and filter UI controls. | **Usability & accessibility review:** form field validation (`step`, required indicators), human-readable table labels instead of raw IDs, status badges, and clear error/confirmation messaging. |
| **Nandgaonkar Sumedh Sandeep** | 20243173 | Built and maintained the Jest + Supertest automated test suite (69 unit/integration tests across `backend/tests/` including health/routing/validation checks), 88-check live HTTP smoke verification (`scripts/live-smoke.mjs`), and formal test cases/evidence. | **Compatibility & recovery verification:** Windows demo launcher (`scripts/demo.mjs`), GitHub Actions PostgreSQL CI verification, clean install verification, transaction rollback testing on conflicts, and idempotent schema/seed checks. |

## Screenshots

| Admin Overview | Warden Overview |
|---|---|
| ![Admin Overview](docs/screenshots/admin-overview.png) | ![Warden Overview](docs/screenshots/warden-overview.png) |
| **Student Overview** | **Mess Manager Overview** |
| ![Student Overview](docs/screenshots/student-overview.png) | ![Mess Manager Overview](docs/screenshots/mess-overview.png) |

## Architecture & core workflows

### System architecture

```mermaid
flowchart LR
  UI["React + Vite SPA (6 Role Workspaces)"] -->|Axios + JWT| API["Express API Router"]
  API --> MW["auth.js / authorize.js / validate.js (Zod)"]
  MW --> CTRL["Domain Controllers (12 Modules)"]
  CTRL --> SVC["Services (Transactions & Business Rules)"]
  SVC --> REPO["Repositories (Parameterized SQL)"]
  REPO --> DB["PostgreSQL 18 (Row Locking & Audit Logs)"]
  SVC -->|Optional GEMINI_API_KEY| AI["Gemini 3.5 Flash Lite (with Local Fallback)"]
```

### Mess billing & complaint lifecycles

```mermaid
flowchart TD
  subgraph mb["Mess Billing & Settlement"]
    E["mess_enrolments (Active/Ended)"] --> CALC["Billable Days = Enrolled - Approved Leave"]
    L["leave_requests (APPROVED)"] --> CALC
    CALC --> BILL["mess_bills (UNPAID)"]
    BILL --> FEE["fees (Linked mess_bill_id)"]
    FEE -->|Full/Partial payments| PAY["payments -> Marks Fee & Bill PAID"]
  end

  subgraph mc["Maintenance Complaints"]
    OPEN["OPEN (Student Report + Room)"] -->|Warden Assigns| PROG["IN_PROGRESS (Assigned Maintenance)"]
    PROG -->|Maintenance Resolves| RES["RESOLVED"]
  end
```

## Run the demo

Install **Node.js 20.19+ or 22.12+** and **PostgreSQL**. The demo launcher supports Windows and detects PostgreSQL under `C:\Program Files\PostgreSQL`.

From the repository root:

```powershell
node scripts/demo.mjs
```

Open **http://127.0.0.1:5173**.

The launcher installs missing dependencies, starts an isolated database on port 55432, loads synthetic data and starts both web servers in the background. It creates `backend/.env.local` and preserves any existing `.env`. The demo database accepts trusted loopback connections and is intended only for local sample data.

```powershell
# Stop the web servers
node scripts/demo.mjs --stop

# Stop the web servers and demo database
node scripts/demo.mjs --stop --stop-db
```

Runtime files and logs stay in the ignored `tmp/` directory.

## Sample accounts

All sample accounts use **`password`**. They contain synthetic data and are for local demonstration only.

| Role | Email |
|---|---|
| Administrator | admin@hostel.test |
| Warden | warden@hostel.test |
| Student | asha@hostel.test |
| Mess manager | mess@hostel.test |
| Security | security@hostel.test |
| Maintenance | maintenance@hostel.test |

Additional student accounts: `dev@hostel.test`, `mina@hostel.test`, `ravi@hostel.test`, `sara@hostel.test` and `ishaan@hostel.test`. The inactive account `inactive@hostel.test` demonstrates rejected login.

## What each role can do

- **Administrator:** manage staff and residents, hostels, rooms, allocations, mess plans, fees, payments, reports and filtered audit records.
- **Warden:** allot/vacate rooms, review room changes and leave, assign/filter complaints and publish notices.
- **Student:** view personal records and current roommates, request room changes/leave, cancel pending leave requests, enrol in mess, view bills/fees, report issues and rate meals.
- **Mess manager:** maintain menus (including copying the prior week's menu), manage mess plans/enrolments, record attendance, generate bills and review feedback and AI-assisted feedback insights.
- **Security:** record and filter visitor entry/exit and check approved outpasses.
- **Maintenance:** view assigned repairs with room details, filter by status/category and mark them resolved.

See the [usage guide](docs/Usage_Guide.md) and [demonstration walkthrough](docs/Demo_Walkthrough.md).

## Manual setup

Use this route for an existing PostgreSQL service or a non-Windows environment. PostgreSQL 18 and Node 22.13.1 were used for verification.

```powershell
npm ci --prefix backend
npm ci --prefix frontend
Copy-Item backend/.env.example backend/.env
```

Configure database URLs and a private `JWT_SECRET` in `backend/.env`. Create separate development and test databases with your PostgreSQL account:

```powershell
createdb -h 127.0.0.1 -U YOUR_POSTGRES_USER hostel_db
createdb -h 127.0.0.1 -U YOUR_POSTGRES_USER hostel_db_test
npm --prefix backend run db:setup
npm --prefix backend run db:setup:test
npm --prefix backend run db:seed
```

Example configuration:

```dotenv
PORT=5000
DATABASE_URL=postgres://USER:PASSWORD@127.0.0.1:5432/hostel_db
DATABASE_URL_TEST=postgres://USER:PASSWORD@127.0.0.1:5432/hostel_db_test
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=8h
# Optional: enables Gemini summaries on /api/mess/feedback/insights (falls back to local analysis if omitted)
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
```

Configuration loads from `backend/.env.local`, then `backend/.env`; existing environment variables take priority. Rename/remove the demo `.env.local` when switching to another database.

Run each server in a separate terminal:

```powershell
npm --prefix backend run dev
npm --prefix frontend run dev -- --port 5173 --strictPort
```

The API uses port 5000. `/api/health` checks liveness and `/api/ready` checks the database. Set `VITE_API_URL` in `frontend/.env` if the API address changes.

For an older project database, apply `database/migrations/001_endsem.sql` to both databases before running the updated application. Setup preserves existing tables; seeding preserves edited sample workflows. Historical mess fees are not automatically linked to old bills.

## Test and build

Configure the separate test database first. From the repository root:

```powershell
npm --prefix backend test
npm --prefix backend run lint
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix backend audit
npm --prefix frontend audit
```

With the demo running, check every role's configured API endpoints and lookups:

```powershell
node scripts/live-smoke.mjs
```

Recorded verification: **69 automated tests** across 5 Jest suites, **88 live HTTP checks**, Prettier formatting check, backend/frontend ESLint and Vite production build passed. Browser interaction, responsive visual checks, a user study and the live group demonstration remain unverified.

## CI/CD pipeline

Automated CI/CD runs via GitHub Actions in [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml) on every `push` and `pull_request` to `main` (and supports manual runs via `workflow_dispatch`):

1. **`lint-and-build`:** Installs `backend` and `frontend` dependencies (`npm ci`), runs ESLint on both packages, checks Prettier formatting across source/test files, and builds the Vite production bundle.
2. **`test-and-smoke`:** Spins up a `postgres:17-alpine` service container, creates separate development (`hostel_db`) and test (`hostel_db_test`) databases, runs `db:setup`, `db:setup:test` and `db:seed`, executes all Jest unit/integration tests, starts both servers, runs `node scripts/live-smoke.mjs`, and uploads `live-smoke-report` as a workflow artifact.
3. **`cd-release-bundle`:** Runs after both CI jobs pass on pushes to `main`, assembling `frontend/dist/`, `backend/` and `database/` into a deployable `hosteldesk-release-<sha>` artifact.

## Project files

```text
.github/       GitHub Actions CI/CD workflow
backend/       Express API, database scripts and Jest/Supertest tests
frontend/      React workspaces, forms, tables and CSS
database/      PostgreSQL schema, migration and synthetic seed data
scripts/       Local demo launcher and live HTTP verification
docs/          Usage, demonstration and change documentation
```

[Download the final submission ZIP](D_Group04_Hostel_Management_System_EndSem.zip). It contains `01_Final_Report/`, `02_Source_Code/` and `03_Testing/`, including the final SRS/design appendices, test cases, traceability and actual execution evidence. Both the ZIP and the expanded `D_Group04_Hostel_Management_System_EndSem/` folder are included in this repository.

Historical course instructions and the original SRS are retained in `docs/reference/` as baseline material. Final requirements and scope clarifications are in the submission report.

## Operating rules and limits

Room allocation enforces capacity, hostel gender and optional academic-year reservation, and `My room` displays current roommates. Registration is managed by staff. Room changes use vacant beds; swaps and waiting lists are outside this release. Students can cancel their own `PENDING` leave requests before a warden decision.

Mess bills charge enrolled calendar days minus approved leave, multiplied by the plan rate, plus extras. Attendance supports meal-count reports. Multiple enrolment periods are summed, and paying the linked fee settles its bill. Past plan/leave changes do not automatically adjust an issued bill. Feedback insights analyze ratings and comments locally by default and optionally use Gemini when `GEMINI_API_KEY` is configured.

Payments record externally collected money. Notices are in-app, with a browser-local unread indicator. No payment gateway, email/SMS delivery, biometric/RFID, mobile app or ERP integration is included.

## Troubleshooting

- **Database unavailable:** start PostgreSQL and check the URL/port in the active environment file.
- **PostgreSQL command not found:** use pgAdmin or the executables under your PostgreSQL `bin` directory.
- **Port in use:** stop your own previous demo, or update the API/frontend configuration together.
- **Missing column:** apply the end-semester migration to the correct database.
- **401:** sign in again; inactive accounts and current roles are checked on each request.
- **409:** correct the reported conflict, such as a full room, overlapping leave, duplicate bill or already-completed action.

## Acknowledgements

Uses React, Vite, React Router, Axios, Express, node-postgres, bcrypt, jsonwebtoken, Zod, Jest, Supertest, ESLint and Prettier under their respective licences. Exact dependencies are recorded in the lockfiles.

OpenAI Codex assisted with implementation, UI styling, synthetic fixtures, tests and documentation. Outputs were checked through automated tests, live HTTP requests, code-quality checks, production compilation and PDF rendering. Team review, individual contribution confirmation and the final live demonstration remain the group's responsibility.

## Evaluation folder structure

The end-semester instructions specify three top-level folders: `01_Final_Report/`, `02_Source_Code/` and `03_Testing/`. The final SRS, use cases and design diagrams belong in the report appendices. The seven-folder layout belongs to the mid-semester submission and is not required again. The end-semester PDF mentions five deliverables but explicitly defines only these three locations.
