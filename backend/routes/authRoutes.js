const express = require('express');
const router = express.Router();
const {
    registerUser,
    loginUser,
    updateProfile,
    getSavedAddresses,
    addSavedAddress,
    updateSavedAddress,
    deleteSavedAddress
} = require('../controllers/authController');
const protect = require('../middleware/authMiddleware');
router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/profile', protect, (req, res) => {
    res.status(200).json({
        message: 'Profile retrieved successfully',
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            phone: req.user.phone || '',
            countryCode: req.user.countryCode || '+91',
            role: req.user.role
        }
    });
});
router.put('/profile', protect, updateProfile);
router.get('/addresses', protect, getSavedAddresses);
router.post('/addresses', protect, addSavedAddress);
router.put('/addresses/:addressId', protect, updateSavedAddress);
router.delete('/addresses/:addressId', protect, deleteSavedAddress);
module.exports = router;
