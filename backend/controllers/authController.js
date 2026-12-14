
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;
if (
    typeof name !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !name.trim() ||
    !email.trim() ||
    !password
) {
    return res.status(400).json({
        message: 'Please provide valid name, email and password'
    });
}
const cleanName = name.trim();
const cleanEmail = email.trim().toLowerCase();
if (cleanName.length < 2 || cleanName.length > 50) {
    return res.status(400).json({
        message: 'Name must be between 2 and 50 characters'
    });
}
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
if (!emailRegex.test(cleanEmail)) {
    return res.status(400).json({
        message: 'Please enter a valid email address'
    });
}
if (password.length < 8 || password.length > 128) {
    return res.status(400).json({
        message: 'Password must be between 8 and 128 characters'
    });
}
        const existingUser = await User.findOne({ email: cleanEmail });
        if (existingUser) {
            return res.status(409).json({
                message: 'Email already registered'
            });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
    name: cleanName,
    email: cleanEmail,
    password: hashedPassword
});
        res.status(201).json({
            message: 'Registration successful',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Registration Error:', error);
        res.status(500).json({
            message: 'Registration failed',
            error: error.message
        });
    }
};
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !email.trim() ||
    !password
) {
    return res.status(400).json({
        message: 'Please enter a valid email and password'
    });
}
const cleanEmail = email.trim().toLowerCase();
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
if (!emailRegex.test(cleanEmail)) {
    return res.status(400).json({
        message: 'Please enter a valid email address'
    });
}
if (password.length < 8 || password.length > 128) {
    return res.status(400).json({
        message: 'Invalid email or password'
    });
}
        const user = await User.findOne({ email: cleanEmail });
        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }
        const isMatch = await bcrypt.compare(
            password,
            user.password
        );
        if (!isMatch) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }
        if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
}
        const token = jwt.sign(
            {
                id: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );
        res.status(200).json({
            message: 'Login successful',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        res.status(500).json({
            message: 'Login failed'
        });
    }
};
module.exports = {
    registerUser,
    loginUser
};
