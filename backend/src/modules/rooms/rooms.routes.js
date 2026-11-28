const router = require('express').Router();

const auth = require('../../middleware/auth');

const authorize = require('../../middleware/authorize');

const validate = require('../../middleware/validate');

const asyncHandler = require('../../utils/asyncHandler');

const controller = require('./rooms.controller');

const schema = require('./rooms.schema');

router.use(auth);

router.post(
  '/hostels',
  authorize('ADMIN', 'WARDEN'),
  validate(schema.createHostelSchema),
  asyncHandler(controller.createHostel)
);

router.patch(
  '/hostels/:id',
  authorize('ADMIN', 'WARDEN'),
  validate(schema.updateHostelSchema),
  asyncHandler(controller.updateHostel)
);

router.get('/hostels', authorize('ADMIN', 'WARDEN'), asyncHandler(controller.listHostels));

router.post(
  '/rooms',
  authorize('ADMIN', 'WARDEN'),
  validate(schema.createRoomSchema),
  asyncHandler(controller.createRoom)
);

router.get(
  '/rooms',
  authorize('ADMIN', 'WARDEN', 'STUDENT'),
  validate(schema.listSchema),
  asyncHandler(controller.listRooms)
);

router.patch(
  '/rooms/:id',
  authorize('ADMIN', 'WARDEN'),
  validate(schema.updateRoomSchema),
  asyncHandler(controller.updateRoom)
);

module.exports = router;
