
const express = require('express');
const router = express.Router();

const {
    registerUser,
    loginUser,
    updateProfile
} = require('../controllers/authController');

const protect = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/roleMiddleware');

// CUSTOMER REGISTRATION
router.post('/register', registerUser);

// USER LOGIN
router.post('/login', loginUser);

// GET LOGGED-IN USER PROFILE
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

// UPDATE LOGGED-IN USER PROFILE
router.put('/profile', protect, updateProfile);

// CUSTOMER TEST
router.get(
    '/customer-test',
    protect,
    authorizeRole('customer'),
    (req, res) => {
        res.json({
            message: 'Welcome Customer!'
        });
    }
);

// ADMIN TEST
router.get(
    '/admin-test',
    protect,
    authorizeRole('admin'),
    (req, res) => {
        res.json({
            message: 'Welcome Admin!'
        });
    }
);

module.exports = router;
