const express = require('express');
const router = express.Router();
const {
    checkRazorpayConfiguration,
    createRazorpayOrder,
    retryRazorpayPayment,
    verifyRazorpayPayment,
    recordPaymentFailure,
    getRazorpayPaymentDetails
} = require('../controllers/paymentController');
const protect = require('../middleware/authMiddleware');
router.get('/config-check', protect, checkRazorpayConfiguration);
router.post('/create-order', protect, createRazorpayOrder);
router.post('/retry/:orderId', protect, retryRazorpayPayment);
router.post('/verify', protect, verifyRazorpayPayment);
router.post('/failure', protect, recordPaymentFailure);
router.get('/payment-details/:paymentId', protect, getRazorpayPaymentDetails);
module.exports = router;
