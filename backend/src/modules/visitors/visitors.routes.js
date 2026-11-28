const router = require('express').Router(),
  auth = require('../../middleware/auth'),
  allow = require('../../middleware/authorize'),
  validate = require('../../middleware/validate'),
  wrap = require('../../utils/asyncHandler'),
  c = require('./visitors.controller'),
  s = require('./visitors.schema');

router.use(auth, allow('SECURITY'));

router.post('/', validate(s.createSchema), wrap(c.create));

router.patch('/:id/exit', validate(s.idSchema), wrap(c.exit));

router.get('/', wrap(c.list));

module.exports = router;
