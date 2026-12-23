const Order = require('../models/Order');
const Product = require('../models/Product');
const getSalesSummary = async (req, res) => {
    try {
        const now = new Date();
        const startOfToday = new Date(now);
        startOfToday.setHours(0, 0, 0, 0);
        const startOfTomorrow = new Date(startOfToday);
        startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);
        const startOfMonth = new Date(
            now.getFullYear(),
            now.getMonth(),
            1
        );
        const eligibleOrders = {
            paymentStatus: 'PAID',
            orderStatus: { $ne: 'CANCELLED' }
        };
        const totalOrders = await Order.countDocuments({
            orderStatus: { $ne: 'CANCELLED' }
        });
        const paidOrders = await Order.countDocuments(
            eligibleOrders
        );
        const totalSales = await Order.aggregate([
            { $match: eligibleOrders },
            {
                $group: {
                    _id: null,
                    revenue: { $sum: '$totalAmount' }
                }
            }
        ]);
        const todaySales = await Order.aggregate([
            {
                $match: {
                    ...eligibleOrders,
                    createdAt: {
                        $gte: startOfToday,
                        $lt: startOfTomorrow
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    revenue: { $sum: '$totalAmount' }
                }
            }
        ]);
        const monthlySales = await Order.aggregate([
            {
                $match: {
                    ...eligibleOrders,
                    createdAt: { $gte: startOfMonth }
                }
            },
            {
                $group: {
                    _id: null,
                    revenue: { $sum: '$totalAmount' }
                }
            }
        ]);
        res.status(200).json({
            message: 'Sales summary retrieved successfully',

            summary: {
                totalOrders,
                paidOrders,
                totalSales: totalSales[0]?.revenue || 0,
                todaySales: todaySales[0]?.revenue || 0,
                monthlySales: monthlySales[0]?.revenue || 0
            }
        });
    } catch (error) {
        console.error('Sales Summary Error:', error);

        res.status(500).json({
            message: 'Failed to retrieve sales summary'
        });
    }
};
const getLowStockProducts = async (req, res) => {
    try {
        const threshold = Number(req.query.threshold ?? 5);

        if (
            !Number.isInteger(threshold) ||
            threshold < 0 ||
            threshold > 100000
        ) {
            return res.status(400).json({
                message: 'Threshold must be a valid whole number between 0 and 100000'
            });
        }
        const products = await Product.find({
            stock: { $lte: threshold }
        })
            .select('name price stock image category')
            .populate('category', 'name')
            .sort({ stock: 1 });
        res.status(200).json({
            message: 'Low-stock products retrieved successfully',
            threshold,
            totalLowStockProducts: products.length,
            products
        });
    } catch (error) {
        console.error('Low Stock Report Error:', error);

        res.status(500).json({
            message: 'Failed to retrieve low-stock products'
        });
    }
};
module.exports = {
    getSalesSummary,
    getLowStockProducts
};
