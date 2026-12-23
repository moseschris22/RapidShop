const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config();
const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const wishlistRoutes = require('./routes/wishlistRoutes');
const couponRoutes = require('./routes/couponRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const adminReportRoutes = require('./routes/adminReportRoutes');
const errorHandler = require('./middleware/errorMiddleware');
const connectDB = require('./config/db');
const app = express();
const PORT = process.env.PORT || 3000;
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    message: {
        message: 'Too many requests. Please try again later.'
    },
    standardHeaders: 'draft-8',
    legacyHeaders: false
});
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: {
        message: 'Too many login or registration attempts. Please try again later.'
    },
    standardHeaders: 'draft-8',
    legacyHeaders: false
});
app.use(
    helmet({
        contentSecurityPolicy: false,

        crossOriginOpenerPolicy: {
            policy: 'same-origin-allow-popups'
        }
    })
);
const allowedOrigins = (
    process.env.FRONTEND_URL ||
    'http://localhost:5173,http://localhost:4173'
)
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
console.log('ALLOWED FRONTEND ORIGINS:', allowedOrigins);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        console.log('CORS BLOCKED ORIGIN:', origin);

        return callback(null, false);
    },

    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],

    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({
    limit: '1mb'
}));

app.use(express.urlencoded({
    extended: true,
    limit: '100kb'
}));
app.use((req, res, next) => {
    console.log(
        `[${new Date().toISOString()}] ${req.method} ${req.path}`
    );

    res.on('finish', () => {
        console.log(
            `Response: ${req.method} ${req.path} - ${res.statusCode}`
        );
    });

    next();
});
app.use('/api/', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.get('/', (req, res) => {
    res.status(200).send('APPLICATION IS RUNNING');
});
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin/reports', adminReportRoutes);
app.use(express.static(path.join(__dirname, 'public')));
app.use((req, res, next) => {
    const error = new Error(
        `Route not found: ${req.method} ${req.originalUrl}`
    );
    error.statusCode = 404;
    next(error);
});
app.use(errorHandler);
let server;
const startServer = async () => {
    try {
        await connectDB();
        server = app.listen(PORT, () => {
            console.log('====================================');
            console.log('E-COMMERCE SERVER IS RUNNING');
            console.log(`SERVER RUNNING ON PORT ${PORT}`);
            console.log('SECURITY MIDDLEWARE ENABLED');
            console.log('====================================');
        });
    } catch (error) {
        console.error('SERVER START ERROR:', error.message);
        process.exit(1);
    }
};
const shutdownServer = async (signal) => {
    console.log(`${signal} received. Shutting down server...`);
    try {
        if (server) {
            await new Promise((resolve, reject) => {
                server.close(error => {
                    if (error) {
                        return reject(error);
                    }
                    resolve();
                });
            });
        }
        await mongoose.connection.close();
        console.log('Server and database connection closed.');
        process.exit(0);
    } catch (error) {
        console.error('SHUTDOWN ERROR:', error.message);
        process.exit(1);
    }
};
process.on('SIGINT', () => shutdownServer('SIGINT'));
process.on('SIGTERM', () => shutdownServer('SIGTERM'));
startServer();
