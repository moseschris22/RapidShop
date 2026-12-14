const express = require('express');
const router = express.Router();
const { addToCart,
        getCart,
        updateCartQuantity,
        removeFromCart
 } = require('../controllers/cartController');
const protect = require('../middleware/authMiddleware');
router.post('/add', protect, addToCart);
router.get('/', protect, getCart);
router.put('/update', protect, updateCartQuantity);
router.delete('/remove', protect, removeFromCart);
module.exports = router;