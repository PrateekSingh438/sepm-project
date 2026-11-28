BEGIN;
ALTER TABLE rooms ADD COLUMN IF NOT EXISTS allowed_year INTEGER CHECK (allowed_year BETWEEN 1 AND 10);
ALTER TABLE fees ADD COLUMN IF NOT EXISTS mess_bill_id INTEGER UNIQUE REFERENCES mess_bills(id) ON DELETE RESTRICT;
CREATE UNIQUE INDEX IF NOT EXISTS users_email_case_insensitive ON users(LOWER(email));
-- Existing fees are not linked by matching free text; reconcile historical bills explicitly.
COMMIT;
