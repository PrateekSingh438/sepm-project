# Hostel Management System: Build Specification

> **Purpose of this file:** Give this file to a developer or an AI coding assistant (e.g., Claude Code) so it can build the complete project, including all business logic, in one consistent style.
> **Golden rule:** Keep it simple. Prefer clear, boring, readable code over clever code. Do not add features, abstractions or libraries that are not listed here.

---

## 1. Project Summary

A web application to manage a college hostel:

- **Room allotment** (blocks, rooms, capacity, allot / vacate / room change)
- **Mess management** (menu, enrolment, daily attendance, leave rebate, monthly bill)
- **Fees and payments** (hostel fee, mess fee, fines, dues)
- **Leave / outpass** requests with warden approval
- **Complaints** and maintenance tracking
- **Visitor log**, **notices**, **mess feedback**, **reports**

**Roles:** `ADMIN`, `WARDEN`, `MESS_MANAGER`, `STUDENT`, `SECURITY`, `MAINTENANCE`

---

## 2. Tech Stack (fixed, do not substitute)

| Layer | Choice |
|---|---|
| Frontend | React (Vite), React Router, Axios, plain CSS or Tailwind |
| Backend | Node.js (v20+), Express.js |
| Database | PostgreSQL, accessed with the `pg` library (parameterised SQL only) |
| Auth | JWT (access token) + `bcrypt` for password hashing |
| Validation | `zod` |
| Testing | Jest + Supertest |
| Config | `dotenv` (`.env` is never committed; `.env.example` is) |
| Lint / format | ESLint + Prettier |

---

## 3. Folder Structure

```
hostel-management-system/
├── README.md
├── .gitignore
├── docs/                      # SRS, diagrams, test cases
├── database/
│   ├── schema.sql             # all CREATE TABLE statements
│   └── seed.sql               # sample data (no real credentials)
├── backend/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── server.js          # starts the server
│       ├── app.js             # express app, middleware, routes
│       ├── config/
│       │   └── db.js          # pg Pool + transaction helper
│       ├── middleware/
│       │   ├── auth.js        # verifies JWT
│       │   ├── authorize.js   # checks role
│       │   ├── validate.js    # runs zod schema
│       │   └── errorHandler.js
│       ├── utils/
│       │   ├── AppError.js    # custom error with status code
│       │   └── asyncHandler.js
│       └── modules/
│           ├── auth/          # routes, controller, service, repository, schema
│           ├── students/
│           ├── rooms/
│           ├── allotments/
│           ├── mess/
│           ├── fees/
│           ├── leaves/
│           ├── complaints/
│           ├── visitors/
│           ├── notices/
│           └── reports/
└── frontend/
    ├── package.json
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api/               # axios instance + one file per module
        ├── context/           # AuthContext
        ├── components/        # reusable UI (Table, Form, Navbar, ProtectedRoute)
        └── pages/             # one folder per role/feature
```

Each backend module has the same five files:

| File | Responsibility |
|---|---|
| `*.routes.js` | URL + HTTP method, attach middleware, call controller |
| `*.controller.js` | Read request, call service, send response. **No business logic.** |
| `*.service.js` | **All business rules live here.** |
| `*.repository.js` | **All SQL lives here.** No business rules. |
| `*.schema.js` | zod validation schemas for the module |

---

## 4. Coding Standards (follow strictly)

1. **Layering:** `route -> controller -> service -> repository -> database`. A layer only calls the layer below it.
2. **Small functions:** One function does one thing. Aim for under 30 lines. Name functions with verbs: `allotRoom`, `calculateMessBill`.
3. **Naming:** `camelCase` for variables and functions, `PascalCase` for classes and React components, `snake_case` for database columns, `UPPER_SNAKE_CASE` for constants and role names.
4. **async/await only.** No callback chains. Wrap controllers with `asyncHandler` so errors reach the error middleware.
5. **Errors:** Throw `new AppError(message, statusCode)` from services. Never send raw database errors to the client.
6. **SQL safety:** Always use parameterised queries (`$1, $2`). Never build SQL with string concatenation.
7. **Transactions:** Any operation that changes more than one table, or checks and then writes (allotment, billing, payments), must run inside a transaction.
8. **No magic values:** Put statuses and roles in constants (`constants.js`), not as scattered strings.
9. **Comments:** Only where the reason is not obvious. Explain *why*, not *what*. Add one short JSDoc line above each service function.
10. **No secrets in code.** Read everything from `process.env`.
11. **Consistent response format:**
    ```json
    { "success": true, "data": { }, "message": "Room allotted successfully" }
    { "success": false, "message": "Room is already full" }
    ```
12. **HTTP status codes:** 200 OK, 201 Created, 400 validation error, 401 not logged in, 403 wrong role, 404 not found, 409 conflict (duplicate / full), 500 server error.
13. **Pagination:** List endpoints accept `?page=1&limit=20`.
14. **Git:** Small commits with clear messages (`feat: add room allotment service`). Feature branches, merged via pull request.

### Reference example (the style to copy everywhere)

```js
// allotments.service.js
const { withTransaction } = require('../../config/db');
const AppError = require('../../utils/AppError');
const repo = require('./allotments.repository');
const roomsRepo = require('../rooms/rooms.repository');

/** Allots a student to a room if rules allow it. */
async function allotRoom({ studentId, roomId }) {
  return withTransaction(async (client) => {
    const student = await repo.findStudent(client, studentId);
    if (!student) throw new AppError('Student not found', 404);

    const active = await repo.findActiveAllotment(client, studentId);
    if (active) throw new AppError('Student already has a room', 409);

    const room = await roomsRepo.findByIdForUpdate(client, roomId); // row lock
    if (!room) throw new AppError('Room not found', 404);
    if (room.current_occupancy >= room.capacity) throw new AppError('Room is full', 409);
    if (room.hostel_gender !== student.gender) throw new AppError('Room not allowed for this student', 409);

    const allotment = await repo.createAllotment(client, studentId, roomId);
    await roomsRepo.incrementOccupancy(client, roomId);
    return allotment;
  });
}

module.exports = { allotRoom };
```

---

## 5. Database

Create everything in `database/schema.sql`. Use `SERIAL PRIMARY KEY`, `NOT NULL` where required, `UNIQUE` and `CHECK` constraints, and foreign keys with sensible `ON DELETE` rules.

### Tables

| Table | Columns |
|---|---|
| `users` | id, name, email (unique), password_hash, role, phone, is_active, created_at |
| `students` | id, user_id (FK, unique), reg_no (unique), department, year, gender, guardian_name, guardian_phone, address |
| `hostels` | id, name, gender_type (`MALE`/`FEMALE`), total_floors, warden_id (FK users) |
| `rooms` | id, hostel_id (FK), room_number, floor, capacity, current_occupancy, status; unique (hostel_id, room_number); CHECK `current_occupancy <= capacity` |
| `room_allotments` | id, student_id (FK), room_id (FK), from_date, to_date, status (`ACTIVE`/`VACATED`) |
| `room_change_requests` | id, student_id, current_room_id, requested_room_id, reason, status (`PENDING`/`APPROVED`/`REJECTED`), decided_by, created_at |
| `mess_plans` | id, name, meals_per_day, rate_per_day |
| `mess_enrolments` | id, student_id (FK), plan_id (FK), start_date, end_date, status |
| `menu` | id, menu_date, meal_type (`BREAKFAST`/`LUNCH`/`DINNER`), items; unique (menu_date, meal_type) |
| `meal_attendance` | id, student_id, menu_id, status (`PRESENT`/`ABSENT`); unique (student_id, menu_id) |
| `mess_bills` | id, student_id, month, year, billable_days, rate_per_day, extras, rebate, total_amount, status (`UNPAID`/`PAID`); unique (student_id, month, year) |
| `fees` | id, student_id, fee_type (`HOSTEL`/`MESS`/`FINE`), amount, due_date, status (`PENDING`/`PAID`) |
| `payments` | id, fee_id (FK), amount, method, paid_at, recorded_by |
| `leave_requests` | id, student_id, from_date, to_date, reason, status (`PENDING`/`APPROVED`/`REJECTED`), decided_by, created_at |
| `visitors` | id, student_id, visitor_name, relation, in_time, out_time |
| `complaints` | id, student_id, room_id, category, description, status (`OPEN`/`IN_PROGRESS`/`RESOLVED`), assigned_to, created_at |
| `notices` | id, title, content, posted_by, created_at |
| `mess_feedback` | id, student_id, meal_type, rating (1-5), comments, created_at |
| `audit_logs` | id, user_id, action, entity, entity_id, created_at |

Add indexes on every foreign key and on `students.reg_no`, `users.email`, `meal_attendance(student_id, menu_id)`.

`database/seed.sql` must contain: 1 admin, 1 warden, 1 mess manager, 5 students, 2 hostels, 10 rooms, 3 mess plans, one week of menu. Use obvious dummy passwords documented only in the README as "development only".

---

## 6. Business Rules (the logic to implement)

### 6.1 Authentication and Access

- Login with email + password. Compare using `bcrypt.compare`. Return a JWT containing `userId` and `role`, expiring in 8 hours.
- `auth` middleware rejects missing/invalid tokens (401). `authorize(...roles)` rejects wrong roles (403).
- A `STUDENT` can only read and modify **their own** records (check `student.user_id === req.user.id`).
- Inactive users cannot log in.

### 6.2 Room Allotment

1. A student can have **only one `ACTIVE` allotment**.
2. A room cannot exceed its `capacity`. Lock the room row (`SELECT ... FOR UPDATE`) while checking.
3. The student's `gender` must match the hostel's `gender_type`.
4. Allot = insert `room_allotments` (`ACTIVE`) and increase `rooms.current_occupancy` by 1 (single transaction).
5. Vacate = set allotment to `VACATED` with `to_date = today`, decrease occupancy by 1 (single transaction).
6. **Room change:** the student submits a request to a different room. On warden approval, in one transaction: vacate the old allotment, check the new room's capacity and gender rule, create the new allotment, mark the request `APPROVED`. If any step fails, nothing changes.
7. If no room is free, return 409 with a clear message (no waiting list in v1).

### 6.3 Mess Management

- **Menu:** The mess manager creates/updates one menu per date and meal type.
- **Enrolment:** A student can have only one active enrolment at a time. A student may opt out by ending the enrolment (`end_date`, status `ENDED`).
- **Attendance:** Mark `PRESENT`/`ABSENT` per student per menu item. Duplicate marking updates the existing row (use `ON CONFLICT ... DO UPDATE`). Only enrolled students can be marked.
- **Monthly bill formula (keep exactly this):**

```
enrolled_days   = days in the month the student was enrolled
leave_days      = days in the month covered by APPROVED leave (that overlap the enrolment)
billable_days   = enrolled_days - leave_days
base_amount     = billable_days * plan.rate_per_day
total_amount    = base_amount + extras
rebate (stored) = leave_days * plan.rate_per_day   (for display only)
```

- Generating a bill for a student/month that already has one returns 409.
- Billing runs per month via `POST /api/mess/bills/generate` (admin or mess manager). Generating a bill also creates a `MESS` row in `fees`.
- Put the calculation in one pure function `calculateMessBill(...)` with **no database access**, so it is easy to unit test.

### 6.4 Fees and Payments

- Fees are created for each student (hostel fee, mess fee, fines).
- A payment amount must be greater than zero and not exceed the remaining balance of the fee.
- After each payment, if total paid equals fee amount, set fee status to `PAID`.
- Record payment and update fee status in one transaction.
- Dues report = all fees with status `PENDING`, grouped by student.

### 6.5 Leave / Outpass

- `from_date` must not be in the past and must not be after `to_date`.
- Block overlapping leave requests (`PENDING` or `APPROVED`) for the same student.
- Only a `WARDEN` or `ADMIN` can approve or reject, and only while status is `PENDING`.
- Approved leave feeds the mess rebate calculation (6.3).
- Security can view today's approved outpasses.

### 6.6 Complaints

- A student creates a complaint (`OPEN`). Warden/admin assigns it to a maintenance user (`IN_PROGRESS`). Assigned staff marks it `RESOLVED`.
- Allowed status flow: `OPEN -> IN_PROGRESS -> RESOLVED` only (no skipping, no going back).

### 6.7 Visitors, Notices, Feedback

- Security logs visitor entry (`in_time = now`) and exit (`out_time = now`, must be after `in_time`).
- Notices: warden/admin create; everyone reads, newest first.
- Feedback: students submit a rating from 1 to 5 once per meal per day.

### 6.8 Reports (read-only, admin/warden)

- **Occupancy:** per hostel: total capacity, current occupancy, vacant beds.
- **Mess count:** present count per meal for a date range.
- **Defaulters:** students with pending fees and total amount owed.
- **Leave summary:** approved/rejected counts for a date range.

### 6.9 Audit Log

Write one `audit_logs` row for: room allotment/vacate, leave decision, payment recorded, bill generated.

---

## 7. API Endpoints

Base path: `/api`. All routes except `POST /auth/login` require a valid token.

| Module | Method + Path | Allowed Roles |
|---|---|---|
| Auth | `POST /auth/login` | Public |
| Auth | `GET /auth/me` | Any logged-in |
| Users | `POST /users`, `PATCH /users/:id` | ADMIN |
| Students | `POST /students`, `GET /students`, `GET /students/:id`, `PATCH /students/:id` | ADMIN, WARDEN (student: own `GET`) |
| Hostels/Rooms | `POST /hostels`, `GET /hostels` | ADMIN, WARDEN |
| Hostels/Rooms | `POST /rooms`, `GET /rooms?hostelId=&vacant=true`, `PATCH /rooms/:id` | ADMIN, WARDEN |
| Allotments | `POST /allotments` | WARDEN, ADMIN |
| Allotments | `PATCH /allotments/:id/vacate` | WARDEN, ADMIN |
| Allotments | `GET /allotments/me` | STUDENT |
| Room change | `POST /room-changes`, `PATCH /room-changes/:id/decision` | STUDENT create; WARDEN decide |
| Mess | `POST /mess/menu`, `GET /mess/menu?date=` | MESS_MANAGER create; all read |
| Mess | `POST /mess/enrolments`, `PATCH /mess/enrolments/:id/end` | STUDENT (own), MESS_MANAGER |
| Mess | `POST /mess/attendance` | MESS_MANAGER |
| Mess | `POST /mess/bills/generate`, `GET /mess/bills?studentId=&month=&year=` | MESS_MANAGER, ADMIN; student: own |
| Mess | `POST /mess/feedback` | STUDENT |
| Fees | `POST /fees`, `GET /fees?studentId=` | ADMIN; student: own `GET` |
| Fees | `POST /fees/:id/payments` | ADMIN |
| Leaves | `POST /leaves`, `GET /leaves/me` | STUDENT |
| Leaves | `GET /leaves?status=`, `PATCH /leaves/:id/decision` | WARDEN, ADMIN |
| Complaints | `POST /complaints`, `GET /complaints`, `PATCH /complaints/:id/assign`, `PATCH /complaints/:id/status` | By role (6.6) |
| Visitors | `POST /visitors`, `PATCH /visitors/:id/exit`, `GET /visitors` | SECURITY |
| Notices | `POST /notices`, `GET /notices` | WARDEN/ADMIN create; all read |
| Reports | `GET /reports/occupancy`, `/reports/mess-count`, `/reports/defaulters`, `/reports/leaves` | ADMIN, WARDEN |

---

## 8. Frontend (keep it simple)

- **Pages by role** after login:
  - Student: My Room, Mess (menu, enrolment, bill), Leave, Complaints, Fees, Notices
  - Warden: Rooms and Vacancy, Allot Room, Room Change Requests, Leave Approvals, Complaints, Notices
  - Mess Manager: Menu, Attendance, Generate Bills
  - Admin: Users, Students, Hostels and Rooms, Fees, Reports
  - Security: Visitor Log, Today's Outpasses
- `AuthContext` stores the token and user. `ProtectedRoute` checks the role before rendering a page.
- One Axios instance in `api/client.js` that attaches the token and redirects to login on 401.
- Each page: a table or form, loading state, error message. **No state-management library** (use `useState`, `useEffect`, context only).
- Reusable components: `DataTable`, `FormField`, `Button`, `Modal`, `Navbar`, `Alert`.

---

## 9. Testing

**Unit tests (Jest)** for pure logic and services:

- `calculateMessBill` (full month, with leave, mid-month enrolment, no enrolment)
- Leave date validation and overlap check
- Payment amount validation

**Integration tests (Supertest)** for: login success/failure, allot room (success, full room, wrong gender, duplicate allotment), leave request flow, payment flow, role-based access denial.

Use a separate test database (`DATABASE_URL_TEST`). Each test file prepares its own data and cleans up. Target: every business rule in Section 6 has at least one test. Keep a `docs/Test_Cases.md` table (ID, feature, input, expected, actual, status) matching the tests.

---

## 10. README Requirements

The root `README.md` must include: project description, tech stack, prerequisites, installation steps, database setup (`psql -f database/schema.sql` then `seed.sql`), copying `.env.example` to `.env`, how to run backend and frontend, how to run tests, folder structure, sample login for development, and the AI-tool usage disclosure if applicable.

`backend/.env.example`:

```
PORT=5000
DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/hostel_db
DATABASE_URL_TEST=postgres://USER:PASSWORD@localhost:5432/hostel_db_test
JWT_SECRET=change_me
JWT_EXPIRES_IN=8h
```

---

## 11. Build Order (do it in this order)

1. Initialise repo, folders, ESLint, Prettier, `.gitignore`, `.env.example`.
2. Write `schema.sql` and `seed.sql`; verify they run cleanly.
3. Backend foundation: `app.js`, `db.js` (pool + `withTransaction`), `AppError`, `asyncHandler`, `errorHandler`, `validate`.
4. Auth module + `auth` and `authorize` middleware. **Test it.**
5. Students, hostels and rooms modules.
6. **Room allotment** module (first end-to-end feature). **Test it.**
7. Room change requests.
8. Mess module (menu, enrolment, attendance), then billing. **Test `calculateMessBill`.**
9. Fees and payments.
10. Leave module (connect leave to mess rebate).
11. Complaints, visitors, notices, feedback.
12. Reports and audit logs.
13. Frontend: login, layout, routing, then role pages in the same order as the backend.
14. Final pass: README, test-case document, remove unused code, confirm no secrets are committed.

After each step: run lint, run tests, commit.

---

## 12. Definition of Done

- [ ] Every rule in Section 6 is implemented and has a test
- [ ] All endpoints in Section 7 work and respect role permissions
- [ ] No SQL string concatenation anywhere
- [ ] No business logic in controllers, no SQL in services
- [ ] No secrets, passwords or API keys committed
- [ ] Project runs from a fresh clone using only the README
- [ ] At least one complete end-to-end flow works from UI to database (room allotment)
- [ ] Code passes ESLint and Prettier checks

---

## 13. Out of Scope (do not build)

Online payment gateway, biometric/RFID, mobile apps, ERP integration, waiting-list automation, multi-campus support, kitchen inventory, real-time chat.
