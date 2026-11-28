const express = require('express');
const cors = require('cors');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./modules/auth/auth.routes');
const userRoutes = require('./modules/users/users.routes');
const studentRoutes = require('./modules/students/students.routes');
const roomRoutes = require('./modules/rooms/rooms.routes');
const allotmentRoutes = require('./modules/allotments/allotments.routes');
const messRoutes = require('./modules/mess/mess.routes');
const feeRoutes = require('./modules/fees/fees.routes');
const leaveRoutes = require('./modules/leaves/leaves.routes');
const complaintRoutes = require('./modules/complaints/complaints.routes');
const visitorRoutes = require('./modules/visitors/visitors.routes');
const noticeRoutes = require('./modules/notices/notices.routes');
const reportRoutes = require('./modules/reports/reports.routes');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.get(
  '/api/ready',
  require('./utils/asyncHandler')(async (_req, res) => {
    await require('./config/db').query('SELECT 1');
    res.json({ success: true, data: { status: 'ready' } });
  })
);
app.get('/api/health', (_req, res) => res.json({ success: true, data: { status: 'ok' } }));
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/students', studentRoutes);
app.use('/api', roomRoutes);
app.use('/api', allotmentRoutes);
app.use('/api/mess', messRoutes);
app.use('/api/fees', feeRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/visitors', visitorRoutes);
app.use('/api/notices', noticeRoutes);
app.use('/api/reports', reportRoutes);
app.use((_req, _res, next) =>
  next(Object.assign(new Error('Route not found'), { statusCode: 404 }))
);
app.use(errorHandler);

module.exports = app;
