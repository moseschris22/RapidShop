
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
console.log('PRODUCT ROUTES LOADED');
router.post(
    '/',
    (req, res, next) => {
        console.log('POST PRODUCT ROUTE REACHED');
        next();
    },
    protect,
    authorizeRole('admin'),
    upload.single('image'),
    createProduct
);
router.get('/', getAllProducts);
router.get('/:id', getProductById);
router.put(
    '/:id',
    protect,
    authorizeRole('admin'),
    upload.single('image'),
    updateProduct
);
router.delete(
    '/:id',
    protect,
    authorizeRole('admin'),
    deleteProduct
);
module.exports = router;
