const mongoose = require('mongoose');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const checkout = async (req, res) => {
   let session;
try {
    session = await mongoose.startSession();
        const { shippingAddress, paymentMethod, productIds } = req.body;
        if (paymentMethod !== 'CASH_ON_DELIVERY') {
            return res.status(400).json({
                message: 'Online payment will be available after payment gateway integration'
            });
        }
        if (productIds !== undefined) {
    if (!Array.isArray(productIds) || productIds.length === 0) {
        return res.status(400).json({
            message: 'Please select at least one product'
        });
    }
    if (
    productIds.some(id =>
        typeof id !== 'string' ||
        !mongoose.Types.ObjectId.isValid(id)
    ) ||
    new Set(productIds.map(id => id.toLowerCase())).size !== productIds.length
) {
        return res.status(400).json({
            message: 'Invalid or duplicate product IDs'
        });
    }
}
        const requiredFields = [
            'fullName',
            'phone',
            'addressLine',
            'city',
            'state',
            'postalCode',
            'country'
        ];
        if (
    !shippingAddress ||
    typeof shippingAddress !== 'object' ||
    Array.isArray(shippingAddress) ||
    requiredFields.some(field =>
        typeof shippingAddress[field] !== 'string' ||
        !shippingAddress[field].trim()
    )
) {
    return res.status(400).json({
        message: 'Please provide all shipping address details'
    });
}

if (!/^\d{10}$/.test(shippingAddress.phone.trim())) {
    return res.status(400).json({
        message: 'Please provide a valid 10-digit phone number'
    });
}
        let createdOrder;
        await session.withTransaction(async () => {
            const cart = await Cart.findOne({
                user: req.user.id
            })
                .populate('items.product')
                .session(session);
            if (!cart || cart.items.length === 0) {
                const error = new Error('Your cart is empty');
                error.statusCode = 400;
                throw error;
            }
            let totalAmount = 0;
const orderItems = [];
const selectedCartItems = productIds
    ? cart.items.filter(item =>
        item.product &&
        productIds.includes(item.product._id.toString())
    )
    : cart.items;
if (
    productIds &&
    selectedCartItems.length !== productIds.length
) {
    const error = new Error(
        'One or more selected products are not in your cart'
    );
    error.statusCode = 400;
    throw error;
}
for (const item of selectedCartItems) {
                const product = item.product;
                if (!product) {
                    const error = new Error('A product in your cart no longer exists');
                    error.statusCode = 400;
                    throw error;
                }
                if (product.stock < item.quantity) {
                    const error = new Error(
                        `Insufficient stock for ${product.name}`
                    );
                    error.statusCode = 400;
                    throw error;
                }
                totalAmount += product.price * item.quantity;
                orderItems.push({
                    product: product._id,
                    quantity: item.quantity,
                    price: product.price
                });
            }
            for (const item of orderItems) {
                const updatedProduct = await Product.findOneAndUpdate(
                    {
                        _id: item.product,
                        stock: { $gte: item.quantity }
                    },
                    {
                        $inc: { stock: -item.quantity }
                    },
                    {
                        new: true,
                        session
                    }
                );
                if (!updatedProduct) {
                    const error = new Error(
                        'Product stock changed. Please try checkout again.'
                    );
                    error.statusCode = 409;
                    throw error;
                }
            }
            const orders = await Order.create(
                [{
                    user: req.user.id,
                    items: orderItems,
                    totalAmount,
                    shippingAddress,
                    paymentMethod: 'CASH_ON_DELIVERY'
                }],
                { session }
            );
            createdOrder = orders[0];
const orderedProductIds = orderItems.map(item =>
    item.product.toString()
);
cart.items = cart.items.filter(item =>
    !orderedProductIds.includes(item.product._id.toString())
);
await cart.save({ session });
        });
        return res.status(201).json({
            message: 'Order placed successfully',
            order: createdOrder
        });
    } catch (error) {
        console.error('Checkout Error:', error);
        return res.status(error.statusCode || 500).json({
            message: error.message || 'Failed to place order'
        });
    } finally {
    if (session) {
        await session.endSession();
    }
}
};
const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({
            user: req.user.id
        })
            .populate('items.product', 'name image')
            .sort({ createdAt: -1 });
        return res.status(200).json({
            count: orders.length,
            orders
        });
    } catch (error) {
        console.error('Get My Orders Error:', error);

        return res.status(500).json({
            message: 'Failed to retrieve your orders'
        });
    }
};
const getAllOrders = async (req, res) => {
    try {
        const orders = await Order.find()
            .populate('user', 'name email')
            .populate('items.product', 'name image')
            .sort({ createdAt: -1 });
        return res.status(200).json({
            count: orders.length,
            orders
        });
    } catch (error) {
        console.error('Get All Orders Error:', error);

        return res.status(500).json({
            message: 'Failed to retrieve orders'
        });
    }
};
const updateOrderStatus = async (req, res) => {
    try {
        const { orderStatus } = req.body;
        const { id } = req.params;
        if (
    typeof orderStatus !== 'string' ||
    !orderStatus.trim()
) {
    return res.status(400).json({
        message: 'Please provide a valid order status'
    });
}
        if (
    typeof id !== 'string' ||
    !mongoose.Types.ObjectId.isValid(id)
) {
    return res.status(400).json({
        message: 'Invalid order ID'
    });
}
        const allowedStatuses = [
            'PLACED',
            'PROCESSING',
            'SHIPPED',
            'DELIVERED',
            'CANCELLED'
        ];
        if (!allowedStatuses.includes(orderStatus)) {
            return res.status(400).json({
                message: 'Invalid order status'
            });
        }
        const order = await Order.findById(id);
        if (!order) {
            return res.status(404).json({
                message: 'Order not found'
            });
        }
        order.orderStatus = orderStatus;
        await order.save();
        return res.status(200).json({
            message: 'Order status updated successfully',
            order
        });
    } catch (error) {
    console.error('Update Order Status Error:', error.message);
    return res.status(500).json({
        message: error.message
    });
}
};
module.exports = { checkout,
                   getMyOrders,
                   getAllOrders,
                   updateOrderStatus
 };