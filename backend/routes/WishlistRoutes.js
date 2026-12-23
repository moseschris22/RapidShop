const express = require('express');
const router = express.Router();
const {
    addToWishlist,
    getWishlist,
    removeFromWishlist
} = require('../controllers/WishlistController');
const protect = require('../middleware/authMiddleware');
router.post('/add', protect, addToWishlist);
router.get('/', protect, getWishlist);
router.delete('/remove/:productId', protect, removeFromWishlist);
module.exports = router;
