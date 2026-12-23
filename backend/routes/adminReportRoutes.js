const express = require('express');
const router = express.Router();
const {
    getSalesSummary,
    getLowStockProducts
} = require('../controllers/adminReportController');
const protect = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/roleMiddleware');
router.get(
    '/sales-summary',
    protect,
    authorizeRole('admin'),
    getSalesSummary
);
router.get(
    '/low-stock',
    protect,
    authorizeRole('admin'),
    getLowStockProducts
);
module.exports = router;
