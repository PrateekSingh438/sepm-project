-- Synthetic local-development fixtures. No real student records.
-- Rerunning preserves existing records and does not reset passwords or workflows.
DO $$
DECLARE hash TEXT := '$2b$10$6JCxsgcCr85VPOAGZcQSkeNfzJs86ubECkNxhxKQpMjg1a9p4Ipom';
BEGIN
 INSERT INTO users(name,email,password_hash,role,phone)
 SELECT v.name,v.email,hash,v.role,v.phone FROM (VALUES
 ('Demo Administrator','admin@hostel.test','ADMIN','9000000001'),
 ('Demo Warden','warden@hostel.test','WARDEN','9000000002'),
 ('Demo Mess Manager','mess@hostel.test','MESS_MANAGER','9000000003'),
 ('Demo Security','security@hostel.test','SECURITY','9000000004'),
 ('Demo Maintenance','maintenance@hostel.test','MAINTENANCE','9000000005'),
 ('Asha Rao','asha@hostel.test','STUDENT','9000000011'),
 ('Dev Shah','dev@hostel.test','STUDENT','9000000012'),
 ('Mina Das','mina@hostel.test','STUDENT','9000000013'),
 ('Ravi Iyer','ravi@hostel.test','STUDENT','9000000014'),
 ('Sara Khan','sara@hostel.test','STUDENT','9000000015'),
 ('Ishaan Mehta','ishaan@hostel.test','STUDENT','9000000016'),
 ('Inactive Demo','inactive@hostel.test','STUDENT','9000000017'))v(name,email,role,phone) ON CONFLICT DO NOTHING;
 UPDATE users SET is_active=FALSE WHERE email='inactive@hostel.test';
 INSERT INTO students(user_id,reg_no,department,year,gender,guardian_name,guardian_phone,address)
 SELECT u.id,v.reg_no,v.department,v.year,v.gender,'Demo Guardian','9000000100','Synthetic campus address'
 FROM (VALUES ('asha@hostel.test','DEMO001','Computer Science',2,'FEMALE'),('dev@hostel.test','DEMO002','Mechanical Engineering',3,'MALE'),('mina@hostel.test','DEMO003','Biology',1,'FEMALE'),('ravi@hostel.test','DEMO004','Physics',4,'MALE'),('sara@hostel.test','DEMO005','Mathematics',2,'FEMALE'),('ishaan@hostel.test','DEMO006','Computer Science',1,'MALE'))v(email,reg_no,department,year,gender) JOIN users u ON u.email=v.email ON CONFLICT DO NOTHING;
 INSERT INTO hostels(name,gender_type,total_floors,warden_id) SELECT v.name,v.gender,3,u.id FROM (VALUES('North Hostel','MALE'),('South Hostel','FEMALE'))v(name,gender) CROSS JOIN users u WHERE u.email='warden@hostel.test' ON CONFLICT DO NOTHING;
 INSERT INTO rooms(hostel_id,room_number,floor,capacity,allowed_year) SELECT h.id,v.room,v.floor,2,CASE WHEN v.room='202' THEN 1 ELSE NULL END FROM hostels h CROSS JOIN (VALUES('101',1),('102',1),('103',1),('201',2),('202',2))v(room,floor) WHERE h.name IN('North Hostel','South Hostel') ON CONFLICT DO NOTHING;
 INSERT INTO mess_plans(name,meals_per_day,rate_per_day) VALUES('Standard',3,180),('Lite',2,130),('Basic',1,75) ON CONFLICT DO NOTHING;
 -- A marker makes the richer scenario fixtures repeatable without restoring edited workflows.
 IF NOT EXISTS(SELECT 1 FROM notices WHERE title='Welcome to the demonstration hostel') THEN
  INSERT INTO room_allotments(student_id,room_id) SELECT s.id,r.id FROM (VALUES('asha@hostel.test','South Hostel','101'),('mina@hostel.test','South Hostel','101'),('dev@hostel.test','North Hostel','101'),('ravi@hostel.test','North Hostel','102'))v(email,hostel,room) JOIN users u ON u.email=v.email JOIN students s ON s.user_id=u.id JOIN hostels h ON h.name=v.hostel JOIN rooms r ON r.hostel_id=h.id AND r.room_number=v.room WHERE NOT EXISTS(SELECT 1 FROM room_allotments a WHERE a.student_id=s.id AND a.status='ACTIVE');
  UPDATE rooms r SET current_occupancy=(SELECT COUNT(*) FROM room_allotments a WHERE a.room_id=r.id AND a.status='ACTIVE') WHERE hostel_id IN(SELECT id FROM hostels WHERE name IN('North Hostel','South Hostel'));
  UPDATE rooms SET status='MAINTENANCE' WHERE room_number='201' AND hostel_id=(SELECT id FROM hostels WHERE name='North Hostel');
  INSERT INTO mess_enrolments(student_id,plan_id,start_date) SELECT s.id,p.id,(date_trunc('month',CURRENT_DATE)-interval '1 month')::date FROM students s JOIN users u ON u.id=s.user_id CROSS JOIN mess_plans p WHERE u.email IN('asha@hostel.test','dev@hostel.test','mina@hostel.test','ravi@hostel.test') AND p.name='Standard' AND NOT EXISTS(SELECT 1 FROM mess_enrolments e WHERE e.student_id=s.id AND e.status='ACTIVE');
  INSERT INTO leave_requests(student_id,from_date,to_date,reason,status,decided_by) SELECT s.id,CURRENT_DATE,CURRENT_DATE+1,'Synthetic approved family visit','APPROVED',w.id FROM students s JOIN users u ON u.id=s.user_id CROSS JOIN users w WHERE u.email='asha@hostel.test' AND w.email='warden@hostel.test';
  INSERT INTO leave_requests(student_id,from_date,to_date,reason) SELECT s.id,CURRENT_DATE+3,CURRENT_DATE+4,'Synthetic university event' FROM students s JOIN users u ON u.id=s.user_id WHERE u.email='dev@hostel.test';
  INSERT INTO leave_requests(student_id,from_date,to_date,reason,status,decided_by) SELECT s.id,CURRENT_DATE-4,CURRENT_DATE-3,'Synthetic rejected request','REJECTED',w.id FROM students s JOIN users u ON u.id=s.user_id CROSS JOIN users w WHERE u.email='mina@hostel.test' AND w.email='warden@hostel.test';
  INSERT INTO room_change_requests(student_id,current_room_id,requested_room_id,reason) SELECT s.id,a.room_id,r.id,'Synthetic request for a quieter room' FROM students s JOIN users u ON u.id=s.user_id JOIN room_allotments a ON a.student_id=s.id AND a.status='ACTIVE' JOIN rooms r ON r.hostel_id=(SELECT id FROM hostels WHERE name='South Hostel') AND r.room_number='102' WHERE u.email='asha@hostel.test';
  INSERT INTO complaints(student_id,room_id,category,description,status,assigned_to) SELECT s.id,a.room_id,v.category,v.description,v.status,CASE WHEN v.status<>'OPEN' THEN m.id END FROM (VALUES('asha@hostel.test','Plumbing','Synthetic issue: washbasin tap is leaking.','OPEN'),('dev@hostel.test','Electrical','Synthetic issue: desk light needs replacement.','IN_PROGRESS'),('mina@hostel.test','Furniture','Synthetic completed repair: cupboard hinge.','RESOLVED'))v(email,category,description,status) JOIN users u ON u.email=v.email JOIN students s ON s.user_id=u.id JOIN room_allotments a ON a.student_id=s.id AND a.status='ACTIVE' CROSS JOIN users m WHERE m.email='maintenance@hostel.test';
  INSERT INTO fees(student_id,fee_type,amount,due_date,description) SELECT s.id,'HOSTEL',12000,CURRENT_DATE+14,'Synthetic semester hostel fee' FROM students s JOIN users u ON u.id=s.user_id WHERE u.email LIKE '%@hostel.test';
  INSERT INTO fees(student_id,fee_type,amount,due_date,status,description) SELECT s.id,'FINE',200,CURRENT_DATE-7,'PAID','Synthetic settled late-return fine' FROM students s JOIN users u ON u.id=s.user_id WHERE u.email='dev@hostel.test';
  INSERT INTO payments(fee_id,amount,method,recorded_by) SELECT f.id,CASE WHEN f.fee_type='FINE' THEN f.amount ELSE 3000 END,'DEMO_CASH',a.id FROM fees f JOIN students s ON s.id=f.student_id JOIN users u ON u.id=s.user_id CROSS JOIN users a WHERE a.email='admin@hostel.test' AND (f.description='Synthetic settled late-return fine' OR (f.description='Synthetic semester hostel fee' AND u.email='asha@hostel.test'));
  INSERT INTO visitors(student_id,visitor_name,relation,in_time,out_time) SELECT s.id,'Demo Guardian','Parent',NOW()-interval '2 hours',NULL FROM students s JOIN users u ON u.id=s.user_id WHERE u.email='asha@hostel.test';
  INSERT INTO visitors(student_id,visitor_name,relation,in_time,out_time) SELECT s.id,'Demo Cousin','Family',NOW()-interval '1 day',NOW()-interval '23 hours' FROM students s JOIN users u ON u.id=s.user_id WHERE u.email='dev@hostel.test';
  INSERT INTO mess_feedback(student_id,meal_type,rating,comments,feedback_date) SELECT s.id,'LUNCH',4,'Synthetic feedback: please add more seasonal vegetables.',CURRENT_DATE-1 FROM students s JOIN users u ON u.id=s.user_id WHERE u.email='asha@hostel.test' ON CONFLICT DO NOTHING;
  INSERT INTO notices(title,content,posted_by) SELECT v.title,v.content,u.id FROM users u CROSS JOIN (VALUES('Welcome to the demonstration hostel','All people and operational records in this local demo are synthetic. Explore your workspace using the navigation.'),('Water tank maintenance','South Hostel: routine maintenance is scheduled for Sunday, 10:00 to 12:00. Store drinking water beforehand.'),('Mess feedback is open','Share your meal feedback from your student workspace. The mess team reviews suggestions each week.'))v(title,content) WHERE u.email='warden@hostel.test';
 END IF;
 INSERT INTO menu(menu_date,meal_type,items) SELECT d::date,v.meal,v.items FROM generate_series(CURRENT_DATE-interval '7 days',CURRENT_DATE+interval '6 days',interval '1 day')d CROSS JOIN (VALUES('BREAKFAST','Idli, sambar, seasonal fruit and tea'),('LUNCH','Rice, dal, seasonal vegetables and curd'),('DINNER','Roti, mixed vegetables, soup and salad'))v(meal,items) ON CONFLICT DO NOTHING;
 INSERT INTO meal_attendance(student_id,menu_id,status) SELECT e.student_id,m.id,'PRESENT' FROM mess_enrolments e CROSS JOIN menu m WHERE m.menu_date BETWEEN CURRENT_DATE-7 AND CURRENT_DATE AND e.start_date<=m.menu_date AND (e.end_date IS NULL OR e.end_date>=m.menu_date) ON CONFLICT DO NOTHING;
END $$;
