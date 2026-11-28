const router = require('express').Router(),
  auth = require('../../middleware/auth'),
  allow = require('../../middleware/authorize'),
  validate = require('../../middleware/validate'),
  wrap = require('../../utils/asyncHandler'),
  c = require('./notices.controller'),
  s = require('./notices.schema');

router.use(auth);

router.post('/', allow('ADMIN', 'WARDEN'), validate(s.createSchema), wrap(c.create));

router.get('/', wrap(c.list));

module.exports = router;
