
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

// GET ALL CATEGORIES
router.get('/', getAllCategories);

// GET CATEGORY BY ID
router.get('/:id', getCategoryById);

// CREATE CATEGORY WITH IMAGE
router.post(
    '/',
    protect,
    authorizeRole('admin'),
    upload.single('image'),
    createCategory
);

// UPDATE CATEGORY WITH OPTIONAL NEW IMAGE
router.put(
    '/:id',
    protect,
    authorizeRole('admin'),
    upload.single('image'),
    updateCategory
);

// DELETE CATEGORY
router.delete(
    '/:id',
    protect,
    authorizeRole('admin'),
    deleteCategory
);

module.exports = router;
