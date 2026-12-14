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
const connectDB = require('./config/db');
const app = express();
app.use(cors({
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(helmet());
app.use('/api/', apiLimiter);
app.get('/', (req, res) => {
    res.send('APPLICATION IS RUNNING');
});
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use(errorHandler);
app.use('/api/', apiLimiter);
const startServer = async () => {
    await connectDB();
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => { console.log("E-COMMERCE SERVER IS RUNNING");});
};
startServer();