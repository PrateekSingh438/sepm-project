const router = require('express').Router();
const asyncHandler = require('../../utils/asyncHandler');
const auth = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const controller = require('./auth.controller');
const { loginSchema } = require('./auth.schema');

router.post('/login', validate(loginSchema), asyncHandler(controller.login));
router.get('/me', auth, asyncHandler(controller.getMe));
module.exports = router;
