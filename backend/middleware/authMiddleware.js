
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');

const protect = async (req, res, next) => {
    try {
        if (!process.env.JWT_SECRET) {
            console.error('JWT_SECRET is missing');

            return res.status(500).json({
                message: 'Authentication service is not configured'
            });
        }

        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Access denied. No token provided.'
            });
        }

        const token = authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                message: 'Invalid authentication token'
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (
            !decoded ||
            typeof decoded !== 'object' ||
            typeof decoded.id !== 'string' ||
            !mongoose.Types.ObjectId.isValid(decoded.id) ||
            !['customer', 'admin'].includes(decoded.role)
        ) {
            return res.status(401).json({
                message: 'Invalid authentication token'
            });
        }

        // Retrieve the actual user from MongoDB
        const user = await User.findById(decoded.id).select('-password');

        if (!user) {
            return res.status(401).json({
                message: 'User account not found'
            });
        }

        // Attach the database user to the request
        req.user = user;

        next();

    } catch (error) {
        console.error('Authentication Error:', error.name, error.message);

        return res.status(401).json({
            message: 'Invalid or expired token'
        });
    }
};

module.exports = protect;
