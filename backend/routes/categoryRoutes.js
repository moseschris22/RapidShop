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
const upload = require('../middleware/upload');
router.get('/', getAllCategories);
router.get('/:id', getCategoryById);
router.post(
    '/',
    protect,
    authorizeRole('admin'),
    upload.single('image'),
    createCategory
);
router.put(
    '/:id',
    protect,
    authorizeRole('admin'),
    upload.single('image'),
    updateCategory
);
router.delete(
    '/:id',
    protect,
    authorizeRole('admin'),
    deleteCategory
);
module.exports = router;
