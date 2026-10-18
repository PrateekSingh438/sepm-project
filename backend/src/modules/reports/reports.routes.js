const router=require('express').Router(),auth=require('../../middleware/auth'),allow=require('../../middleware/authorize'),validate=require('../../middleware/validate'),wrap=require('../../utils/asyncHandler'),c=require('./reports.controller'),s=require('./reports.schema');
router.use(auth,allow('ADMIN','WARDEN'));
router.get('/occupancy',wrap(c.occupancy));
router.get('/mess-count',validate(s.rangeSchema),wrap(c.messCount));
router.get('/defaulters',wrap(c.defaulters));
router.get('/leaves',validate(s.rangeSchema),wrap(c.leaves));
module.exports=router;
