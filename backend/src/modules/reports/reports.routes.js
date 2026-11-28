const router = require('express').Router(),
  auth = require('../../middleware/auth'),
  allow = require('../../middleware/authorize'),
  validate = require('../../middleware/validate'),
  wrap = require('../../utils/asyncHandler'),
  c = require('./reports.controller'),
  s = require('./reports.schema');

router.use(auth);

router.get('/summary', wrap(c.summary));

router.use(allow('ADMIN', 'WARDEN'));

router.get('/audit', allow('ADMIN'), validate(s.auditSchema), wrap(c.auditLog));

router.get('/occupancy', validate(s.occupancySchema), wrap(c.occupancy));

router.get('/mess-count', validate(s.rangeSchema), wrap(c.messCount));

router.get('/defaulters', wrap(c.defaulters));

router.get('/leaves', validate(s.rangeSchema), wrap(c.leaves));

module.exports = router;
