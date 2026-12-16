const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();
const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const errorHandler = require('./middleware/errorMiddleware');
const connectDB = require('./config/db');
const app = express();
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
app.use(helmet());
app.use(cors({
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use((req, res, next) => {
    console.log('INCOMING REQUEST:', req.method, req.originalUrl);
    next();
});
app.use('/api/', apiLimiter);
app.get('/', (req, res) => {
    res.send('APPLICATION IS RUNNING');
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use((req, res, next) => {
    res.status(404).json({
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
});
app.use(errorHandler);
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
