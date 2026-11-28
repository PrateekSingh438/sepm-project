CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('ADMIN','WARDEN','MESS_MANAGER','STUDENT','SECURITY','MAINTENANCE')),
  phone TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE students (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  reg_no TEXT NOT NULL UNIQUE,
  department TEXT NOT NULL,
  year INTEGER NOT NULL CHECK (year BETWEEN 1 AND 10),
  gender TEXT NOT NULL CHECK (gender IN ('MALE','FEMALE','OTHER')),
  guardian_name TEXT,
  guardian_phone TEXT,
  address TEXT
);

CREATE TABLE hostels (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  gender_type TEXT NOT NULL CHECK (gender_type IN ('MALE','FEMALE')),
  total_floors INTEGER NOT NULL CHECK (total_floors > 0),
  warden_id INTEGER REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE rooms (
  id SERIAL PRIMARY KEY,
  hostel_id INTEGER NOT NULL REFERENCES hostels(id) ON DELETE CASCADE,
  room_number TEXT NOT NULL,
  floor INTEGER NOT NULL CHECK (floor >= 0),
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  current_occupancy INTEGER NOT NULL DEFAULT 0 CHECK (current_occupancy >= 0 AND current_occupancy <= capacity),
  status TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE','MAINTENANCE','CLOSED')),
  allowed_year INTEGER CHECK (allowed_year BETWEEN 1 AND 10),
  UNIQUE (hostel_id, room_number)
);

CREATE TABLE room_allotments (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  from_date DATE NOT NULL DEFAULT CURRENT_DATE,
  to_date DATE,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','VACATED'))
);
CREATE UNIQUE INDEX room_allotments_one_active_student ON room_allotments(student_id) WHERE status = 'ACTIVE';

CREATE TABLE room_change_requests (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  current_room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  requested_room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','APPROVED','REJECTED')),
  decided_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (current_room_id <> requested_room_id)
);

CREATE TABLE mess_plans (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  meals_per_day INTEGER NOT NULL CHECK (meals_per_day BETWEEN 1 AND 3),
  rate_per_day NUMERIC(10,2) NOT NULL CHECK (rate_per_day >= 0)
);

CREATE TABLE mess_enrolments (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  plan_id INTEGER NOT NULL REFERENCES mess_plans(id) ON DELETE RESTRICT,
  start_date DATE NOT NULL,
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','ENDED')),
  CHECK (end_date IS NULL OR end_date >= start_date)
);
CREATE UNIQUE INDEX mess_enrolments_one_active_student ON mess_enrolments(student_id) WHERE status = 'ACTIVE';

CREATE TABLE menu (
  id SERIAL PRIMARY KEY,
  menu_date DATE NOT NULL,
  meal_type TEXT NOT NULL CHECK (meal_type IN ('BREAKFAST','LUNCH','DINNER')),
  items TEXT NOT NULL,
  UNIQUE (menu_date, meal_type)
);

CREATE TABLE meal_attendance (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  menu_id INTEGER NOT NULL REFERENCES menu(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('PRESENT','ABSENT')),
  UNIQUE (student_id, menu_id)
);

CREATE TABLE mess_bills (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INTEGER NOT NULL CHECK (year >= 2000),
  billable_days INTEGER NOT NULL CHECK (billable_days >= 0),
  rate_per_day NUMERIC(10,2) NOT NULL CHECK (rate_per_day >= 0),
  extras NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (extras >= 0),
  rebate NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (rebate >= 0),
  total_amount NUMERIC(10,2) NOT NULL CHECK (total_amount >= 0),
  status TEXT NOT NULL DEFAULT 'UNPAID' CHECK (status IN ('UNPAID','PAID')),
  UNIQUE (student_id, month, year)
);

CREATE TABLE fees (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  fee_type TEXT NOT NULL CHECK (fee_type IN ('HOSTEL','MESS','FINE')),
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','PAID')),
  description TEXT,
  mess_bill_id INTEGER UNIQUE REFERENCES mess_bills(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payments (
  id SERIAL PRIMARY KEY,
  fee_id INTEGER NOT NULL REFERENCES fees(id) ON DELETE CASCADE,
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  method TEXT NOT NULL,
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  recorded_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE leave_requests (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  from_date DATE NOT NULL,
  to_date DATE NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','APPROVED','REJECTED')),
  decided_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (from_date <= to_date)
);

CREATE TABLE visitors (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  visitor_name TEXT NOT NULL,
  relation TEXT,
  in_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  out_time TIMESTAMPTZ,
  CHECK (out_time IS NULL OR out_time > in_time)
);

CREATE TABLE complaints (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  room_id INTEGER REFERENCES rooms(id) ON DELETE SET NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','IN_PROGRESS','RESOLVED')),
  assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notices (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  posted_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE mess_feedback (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  meal_type TEXT NOT NULL CHECK (meal_type IN ('BREAKFAST','LUNCH','DINNER')),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comments TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  feedback_date DATE NOT NULL DEFAULT CURRENT_DATE,
  UNIQUE (student_id, meal_type, feedback_date)
);

CREATE TABLE audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX students_reg_no_idx ON students(reg_no);
CREATE INDEX hostels_warden_id_idx ON hostels(warden_id);
CREATE INDEX rooms_hostel_id_idx ON rooms(hostel_id);
CREATE INDEX room_allotments_student_id_idx ON room_allotments(student_id);
CREATE INDEX room_allotments_room_id_idx ON room_allotments(room_id);
CREATE INDEX room_change_requests_student_id_idx ON room_change_requests(student_id);
CREATE INDEX room_change_requests_current_room_id_idx ON room_change_requests(current_room_id);
CREATE INDEX room_change_requests_requested_room_id_idx ON room_change_requests(requested_room_id);
CREATE INDEX room_change_requests_decided_by_idx ON room_change_requests(decided_by);
CREATE INDEX mess_enrolments_student_id_idx ON mess_enrolments(student_id);
CREATE INDEX mess_enrolments_plan_id_idx ON mess_enrolments(plan_id);
CREATE INDEX meal_attendance_student_id_menu_id_idx ON meal_attendance(student_id, menu_id);
CREATE INDEX meal_attendance_menu_id_idx ON meal_attendance(menu_id);
CREATE INDEX mess_bills_student_id_idx ON mess_bills(student_id);
CREATE INDEX fees_student_id_idx ON fees(student_id);
CREATE INDEX payments_fee_id_idx ON payments(fee_id);
CREATE INDEX payments_recorded_by_idx ON payments(recorded_by);
CREATE INDEX leave_requests_student_id_idx ON leave_requests(student_id);
CREATE INDEX leave_requests_decided_by_idx ON leave_requests(decided_by);
CREATE INDEX visitors_student_id_idx ON visitors(student_id);
CREATE INDEX complaints_student_id_idx ON complaints(student_id);
CREATE INDEX complaints_room_id_idx ON complaints(room_id);
CREATE INDEX complaints_assigned_to_idx ON complaints(assigned_to);
CREATE INDEX notices_posted_by_idx ON notices(posted_by);
CREATE INDEX mess_feedback_student_id_idx ON mess_feedback(student_id);
CREATE INDEX audit_logs_user_id_idx ON audit_logs(user_id);

CREATE UNIQUE INDEX users_email_case_insensitive ON users(LOWER(email));