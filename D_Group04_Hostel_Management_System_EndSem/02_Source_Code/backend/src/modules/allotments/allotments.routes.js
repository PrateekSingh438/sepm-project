const router = require('express').Router(),
  auth = require('../../middleware/auth'),
  allow = require('../../middleware/authorize'),
  validate = require('../../middleware/validate'),
  asyncHandler = require('../../utils/asyncHandler'),
  c = require('./allotments.controller'),
  s = require('./allotments.schema');

router.use(auth);

router.post(
  '/allotments',
  allow('WARDEN', 'ADMIN'),
  validate(s.allotSchema),
  asyncHandler(c.allot)
);

router.patch(
  '/allotments/:id/vacate',
  allow('WARDEN', 'ADMIN'),
  validate(s.vacateSchema),
  asyncHandler(c.vacate)
);

router.get('/allotments/me', allow('STUDENT'), asyncHandler(c.myRoom));

router.get('/allotments', allow('ADMIN', 'WARDEN'), asyncHandler(c.list));

router.post(
  '/room-changes',
  allow('STUDENT'),
  validate(s.changeSchema),
  asyncHandler(c.createChange)
);

router.get('/room-changes', allow('WARDEN', 'ADMIN', 'STUDENT'), asyncHandler(c.listChanges));

router.patch(
  '/room-changes/:id/decision',
  allow('WARDEN', 'ADMIN'),
  validate(s.decisionSchema),
  asyncHandler(c.decideChange)
);

module.exports = router;
