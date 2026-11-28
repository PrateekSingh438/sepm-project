const router = require('express').Router();

const auth = require('../../middleware/auth');

const authorize = require('../../middleware/authorize');

const validate = require('../../middleware/validate');

const asyncHandler = require('../../utils/asyncHandler');

const controller = require('./students.controller');

const schema = require('./students.schema');

router.use(auth);

router.post(
  '/',
  authorize('ADMIN'),
  validate(schema.createStudentSchema),
  asyncHandler(controller.create)
);

router.get('/', authorize('ADMIN', 'WARDEN'), asyncHandler(controller.list));

router.get('/me', authorize('STUDENT'), asyncHandler(controller.mine));

router.get(
  '/directory',
  authorize('ADMIN', 'WARDEN', 'MESS_MANAGER', 'SECURITY'),
  asyncHandler(controller.directory)
);

router.get(
  '/:id',
  authorize('ADMIN', 'WARDEN', 'STUDENT'),
  validate(schema.idSchema),
  asyncHandler(controller.get)
);

router.patch(
  '/:id',
  authorize('ADMIN', 'WARDEN'),
  validate(schema.updateSchema),
  asyncHandler(controller.update)
);

module.exports = router;
