INSERT INTO users (name, email, password_hash, role, phone) VALUES
  ('Development Admin','admin@hostel.test','$2b$10$6JCxsgcCr85VPOAGZcQSkeNfzJs86ubECkNxhxKQpMjg1a9p4Ipom','ADMIN','9000000001'),
  ('Development Warden','warden@hostel.test','$2b$10$6JCxsgcCr85VPOAGZcQSkeNfzJs86ubECkNxhxKQpMjg1a9p4Ipom','WARDEN','9000000002'),
  ('Development Mess Manager','mess@hostel.test','$2b$10$6JCxsgcCr85VPOAGZcQSkeNfzJs86ubECkNxhxKQpMjg1a9p4Ipom','MESS_MANAGER','9000000003'),
  ('Development Security','security@hostel.test','$2b$10$6JCxsgcCr85VPOAGZcQSkeNfzJs86ubECkNxhxKQpMjg1a9p4Ipom','SECURITY','9000000004'),
  ('Development Maintenance','maintenance@hostel.test','$2b$10$6JCxsgcCr85VPOAGZcQSkeNfzJs86ubECkNxhxKQpMjg1a9p4Ipom','MAINTENANCE','9000000005'),
  ('Asha Rao','asha@hostel.test','$2b$10$6JCxsgcCr85VPOAGZcQSkeNfzJs86ubECkNxhxKQpMjg1a9p4Ipom','STUDENT','9000000011'),
  ('Dev Shah','dev@hostel.test','$2b$10$6JCxsgcCr85VPOAGZcQSkeNfzJs86ubECkNxhxKQpMjg1a9p4Ipom','STUDENT','9000000012'),
  ('Mina Das','mina@hostel.test','$2b$10$6JCxsgcCr85VPOAGZcQSkeNfzJs86ubECkNxhxKQpMjg1a9p4Ipom','STUDENT','9000000013'),
  ('Ravi Iyer','ravi@hostel.test','$2b$10$6JCxsgcCr85VPOAGZcQSkeNfzJs86ubECkNxhxKQpMjg1a9p4Ipom','STUDENT','9000000014'),
  ('Sara Khan','sara@hostel.test','$2b$10$6JCxsgcCr85VPOAGZcQSkeNfzJs86ubECkNxhxKQpMjg1a9p4Ipom','STUDENT','9000000015');

INSERT INTO students (user_id, reg_no, department, year, gender, guardian_name, guardian_phone, address) VALUES
  (6,'DEV001','Computer Science',2,'FEMALE','Parent Rao','9000000101','Campus Road'),
  (7,'DEV002','Mechanical',3,'MALE','Parent Shah','9000000102','River Street'),
  (8,'DEV003','Biology',1,'FEMALE','Parent Das','9000000103','Hill Road'),
  (9,'DEV004','Physics',4,'MALE','Parent Iyer','9000000104','Lake Avenue'),
  (10,'DEV005','Mathematics',2,'FEMALE','Parent Khan','9000000105','Garden Street');

INSERT INTO hostels (name, gender_type, total_floors, warden_id) VALUES
  ('North Hostel','MALE',3,2), ('South Hostel','FEMALE',3,2);
INSERT INTO rooms (hostel_id, room_number, floor, capacity) VALUES
  (1,'101',1,2),(1,'102',1,2),(1,'103',1,2),(1,'201',2,2),(1,'202',2,2),
  (2,'101',1,2),(2,'102',1,2),(2,'103',1,2),(2,'201',2,2),(2,'202',2,2);
INSERT INTO mess_plans (name, meals_per_day, rate_per_day) VALUES
  ('Standard',3,180.00),('Lite',2,130.00),('Basic',1,75.00);

INSERT INTO menu (menu_date, meal_type, items)
SELECT d::date, m.meal_type, m.items
FROM generate_series(CURRENT_DATE, CURRENT_DATE + INTERVAL '6 days', INTERVAL '1 day') AS d
CROSS JOIN (VALUES
  ('BREAKFAST','Idli, fruit and tea'),
  ('LUNCH','Rice, dal, vegetables and curd'),
  ('DINNER','Roti, seasonal vegetables and soup')
) AS m(meal_type, items);
