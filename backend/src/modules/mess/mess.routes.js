const router = require('express').Router(),
  auth = require('../../middleware/auth'),
  allow = require('../../middleware/authorize'),
  validate = require('../../middleware/validate'),
  wrap = require('../../utils/asyncHandler'),
  c = require('./mess.controller'),
  s = require('./mess.schema');

router.use(auth);

router.get('/plans', wrap(c.plans));

router.post(
  '/plans',
  allow('ADMIN', 'MESS_MANAGER'),
  validate(s.createPlanSchema),
  wrap(c.createPlan)
);

router.patch(
  '/plans/:id',
  allow('ADMIN', 'MESS_MANAGER'),
  validate(s.updatePlanSchema),
  wrap(c.updatePlan)
);

router.post(
  '/menu/copy-week',
  allow('MESS_MANAGER'),
  validate(s.copyWeekSchema),
  wrap(c.copyWeekMenu)
);

router.get('/attendance', allow('MESS_MANAGER'), wrap(c.attendanceList));

router.get('/feedback/insights', allow('MESS_MANAGER', 'ADMIN'), wrap(c.feedbackInsights));

router.get('/feedback', allow('STUDENT', 'MESS_MANAGER'), wrap(c.feedbackList));

router.post('/menu', allow('MESS_MANAGER'), validate(s.menuSchema), wrap(c.saveMenu));

router.get('/menu', wrap(c.listMenu));

router.get('/enrolments', allow('STUDENT', 'MESS_MANAGER'), wrap(c.listEnrolments));

router.post(
  '/enrolments',
  allow('STUDENT', 'MESS_MANAGER'),
  validate(s.enrolSchema),
  wrap(c.enrol)
);

router.patch(
  '/enrolments/:id/end',
  allow('STUDENT', 'MESS_MANAGER'),
  validate(s.idSchema),
  wrap(c.end)
);

router.post('/attendance', allow('MESS_MANAGER'), validate(s.attendanceSchema), wrap(c.attendance));

router.post(
  '/bills/generate',
  allow('ADMIN', 'MESS_MANAGER'),
  validate(s.billSchema),
  wrap(c.bill)
);

router.get('/bills', allow('ADMIN', 'MESS_MANAGER', 'STUDENT'), wrap(c.bills));

router.post('/feedback', allow('STUDENT'), validate(s.feedbackSchema), wrap(c.feedback));

module.exports = router;
