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

        if (!authHeader) {
            return res.status(401).json({
                message: 'Access denied. No token provided.'
            });
        }

        const parts = authHeader.trim().split(/\s+/);

        if (
            parts.length !== 2 ||
            parts[0].toLowerCase() !== 'bearer' ||
            !parts[1]
        ) {
            return res.status(401).json({
                message: 'Invalid authentication token format'
            });
        }

        const token = parts[1];
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ['HS256']
            }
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

        const user = await User.findById(decoded.id)
            .select('-password');

        if (!user) {
            return res.status(401).json({
                message: 'User account not found'
            });
        }
        if (user.role !== decoded.role) {
            return res.status(401).json({
                message: 'Authentication token is no longer valid. Please log in again.'
            });
        }
        req.user = user;

        next();

    } catch (error) {

        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                message: 'Your session has expired. Please log in again.'
            });
        }

        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                message: 'Invalid authentication token'
            });
        }

        console.error('Authentication Error:', error);

        return res.status(500).json({
            message: 'Authentication failed due to a server error'
        });
    }
};
module.exports = protect;
