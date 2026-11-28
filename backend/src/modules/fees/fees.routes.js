const router = require('express').Router(),
  auth = require('../../middleware/auth'),
  allow = require('../../middleware/authorize'),
  validate = require('../../middleware/validate'),
  wrap = require('../../utils/asyncHandler'),
  c = require('./fees.controller'),
  s = require('./fees.schema');

router.use(auth);

router.post('/', allow('ADMIN'), validate(s.createSchema), wrap(c.create));

router.get('/', allow('ADMIN', 'STUDENT'), wrap(c.list));

router.post('/:id/payments', allow('ADMIN'), validate(s.paymentSchema), wrap(c.pay));

module.exports = router;
