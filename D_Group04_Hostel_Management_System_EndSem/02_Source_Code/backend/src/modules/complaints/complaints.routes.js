const router = require('express').Router(),
  auth = require('../../middleware/auth'),
  allow = require('../../middleware/authorize'),
  validate = require('../../middleware/validate'),
  wrap = require('../../utils/asyncHandler'),
  c = require('./complaints.controller'),
  s = require('./complaints.schema');

router.use(auth);

router.post('/', allow('STUDENT'), validate(s.createSchema), wrap(c.create));

router.get('/', allow('STUDENT', 'WARDEN', 'ADMIN', 'MAINTENANCE'), wrap(c.list));

router.patch('/:id/assign', allow('WARDEN', 'ADMIN'), validate(s.assignSchema), wrap(c.assign));

router.patch('/:id/status', allow('MAINTENANCE'), validate(s.statusSchema), wrap(c.status));

module.exports = router;
