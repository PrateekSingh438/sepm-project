const router = require('express').Router();

const auth = require('../../middleware/auth');

const authorize = require('../../middleware/authorize');

const validate = require('../../middleware/validate');

const asyncHandler = require('../../utils/asyncHandler');

const controller = require('./users.controller');

const schema = require('./users.schema');

router.use(auth);

router.get('/staff', authorize('ADMIN', 'WARDEN'), asyncHandler(controller.staff));

router.use(authorize('ADMIN'));

router.get('/', asyncHandler(controller.list));

router.post('/', validate(schema.createUserSchema), asyncHandler(controller.create));

router.patch('/:id', validate(schema.updateUserSchema), asyncHandler(controller.update));

module.exports = router;
