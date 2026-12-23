const express = require('express');
const router = express.Router();
const {
    checkout,
    getMyOrders,
    getAllOrders,
    updateOrderStatus
} = require('../controllers/orderController');
const protect = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/roleMiddleware');
router.post('/checkout', protect, checkout);
router.get('/my-orders', protect, getMyOrders);
router.get(
    '/admin/all',
    protect,
    authorizeRole('admin'),
    getAllOrders
);
router.put(
    '/admin/:id/status',
    protect,
    authorizeRole('admin'),
    updateOrderStatus
);
module.exports = router;
