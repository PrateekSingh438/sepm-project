const router = require('express').Router(),
  auth = require('../../middleware/auth'),
  allow = require('../../middleware/authorize'),
  validate = require('../../middleware/validate'),
  wrap = require('../../utils/asyncHandler'),
  c = require('./leaves.controller'),
  s = require('./leaves.schema');

router.use(auth);

router.post('/', allow('STUDENT'), validate(s.requestSchema), wrap(c.create));

router.get('/me', allow('STUDENT'), wrap(c.mine));

router.get('/outpasses/today', allow('SECURITY'), wrap(c.today));

router.get('/', allow('WARDEN', 'ADMIN'), wrap(c.list));

router.patch('/:id/decision', allow('WARDEN', 'ADMIN'), validate(s.decisionSchema), wrap(c.decide));

router.delete('/:id/cancel', allow('STUDENT'), validate(s.idSchema), wrap(c.cancel));

router.delete('/:id', allow('STUDENT'), validate(s.idSchema), wrap(c.cancel));

module.exports = router;
