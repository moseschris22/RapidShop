const express = require('express');
const router = express.Router();
const {
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct
} = require('../controllers/productController');
const protect = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/roleMiddleware');
const upload = require('../middleware/upload');
router.post(
    '/',
    protect,
    authorizeRole('admin'),
    upload.array('images', 5),
    createProduct
);
router.get(
    '/',
    getAllProducts
);
router.get(
    '/:id',
    getProductById
);
router.put(
    '/:id',
    protect,
    authorizeRole('admin'),
    upload.array('images', 5),
    updateProduct
);
router.delete(
    '/:id',
    protect,
    authorizeRole('admin'),
    deleteProduct
);
module.exports = router;
