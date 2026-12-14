const authorizeRole = require('../middleware/roleMiddleware');
const express = require('express');
const router = express.Router();
const {registerUser,loginUser} = require('../controllers/authController');
const protect = require('../middleware/authMiddleware');
router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/profile', protect, (req, res) => {
    res.status(200).json({
        message: 'Authentication successful',
        user: req.user
    });
});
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
