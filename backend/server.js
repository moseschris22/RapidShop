
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

require('dotenv').config();

// ROUTES
const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');

// MIDDLEWARE
const errorHandler = require('./middleware/errorMiddleware');

// DATABASE
const connectDB = require('./config/db');

const app = express();

// GENERAL API RATE LIMITER
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    message: {
        message: 'Too many requests. Please try again later.'
    },
    standardHeaders: 'draft-8',
    legacyHeaders: false
});

// LOGIN AND REGISTRATION RATE LIMITER
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: {
        message: 'Too many login or registration attempts. Please try again later.'
    },
    standardHeaders: 'draft-8',
    legacyHeaders: false
});

// SECURITY MIDDLEWARE
app.use(helmet());

app.use(cors({
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// BODY PARSER
app.use(express.json());

// REQUEST LOGGER
app.use((req, res, next) => {
    console.log('INCOMING REQUEST:', req.method, req.originalUrl);
    next();
});

// GENERAL API RATE LIMITER
app.use('/api/', apiLimiter);

// ROOT ROUTE
app.get('/', (req, res) => {
    res.send('APPLICATION IS RUNNING');
});

// AUTHENTICATION RATE LIMITER
// Apply only to login and registration
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// API ROUTES
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

// 404 HANDLER
app.use((req, res, next) => {
    res.status(404).json({
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
});

// GLOBAL ERROR HANDLER
app.use(errorHandler);

// START SERVER
const startServer = async () => {
    try {
        await connectDB();

        const PORT = process.env.PORT || 3000;

        app.listen(PORT, () => {
            console.log('E-COMMERCE SERVER IS RUNNING');
            console.log(`SERVER RUNNING ON PORT ${PORT}`);
        });

    } catch (error) {
        console.error('SERVER START ERROR:', error);
        process.exit(1);
    }
};

startServer();
