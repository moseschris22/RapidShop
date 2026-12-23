const express = require('express');
const router = express.Router();
const {
    createCoupon,
    getAllCoupons,
    validateCoupon
} = require('../controllers/couponController');
const protect = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/roleMiddleware');
router.post('/', protect, authorizeRole('admin'), createCoupon);
router.get('/', protect, authorizeRole('admin'), getAllCoupons);
router.post('/validate', protect, authorizeRole('customer'), validateCoupon);
module.exports = router;
