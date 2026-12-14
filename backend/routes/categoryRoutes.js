const express = require('express');
const router = express.Router();
const {
    createCategory,
    getAllCategories,
    getCategoryById,
    updateCategory,
    deleteCategory
} = require('../controllers/categoryController');
const protect = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/roleMiddleware');
router.get('/', getAllCategories);
router.get('/:id', getCategoryById);
router.post(
    '/',
    protect,
    authorizeRole('admin'),
    createCategory
);
router.put(
    '/:id',
    protect,
    authorizeRole('admin'),
    updateCategory
);
router.delete(
    '/:id',
    protect,
    authorizeRole('admin'),
    deleteCategory
);
module.exports = router;
