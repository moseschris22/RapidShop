const express = require('express');
const router = express.Router();
const { createProduct, 
        getAllProducts,
        getProductById,
        updateProduct,
        deleteProduct} = require('../controllers/productController');
const protect = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/roleMiddleware');
router.post(
    '/',
    protect,
    authorizeRole('admin'),
    createProduct
)
router.get('/', getAllProducts);
router.get('/:id', getProductById);
router.put(
    '/:id',
    protect,
    authorizeRole('admin'),
    updateProduct
);
router.delete(
    '/:id',
    protect,
    authorizeRole('admin'),
    deleteProduct
);
module.exports = router;
