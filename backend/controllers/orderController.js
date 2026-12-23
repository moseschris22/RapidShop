const mongoose = require('mongoose');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const checkout = async (req, res) => {
    let session;

    try {
        const {
            shippingAddress,
            paymentMethod,
            productIds,
            couponCode
        } = req.body;

        if (paymentMethod !== 'CASH_ON_DELIVERY') {
            return res.status(400).json({
                message: 'Online payment will be available after payment gateway integration'
            });
        }

        let normalizedCouponCode = null;

        if (couponCode !== undefined && couponCode !== null) {
            if (typeof couponCode !== 'string') {
                return res.status(400).json({
                    message: 'Invalid coupon code'
                });
            }

            const cleanCouponCode = couponCode.trim();

            if (cleanCouponCode) {
                if (
                    cleanCouponCode.length < 3 ||
                    cleanCouponCode.length > 30
                ) {
                    return res.status(400).json({
                        message: 'Coupon code must contain between 3 and 30 characters'
                    });
                }

                normalizedCouponCode = cleanCouponCode.toUpperCase();
            }
        }

        let normalizedProductIds;

        if (productIds !== undefined) {
            if (
                !Array.isArray(productIds) ||
                productIds.length === 0
            ) {
                return res.status(400).json({
                    message: 'Please select at least one product'
                });
            }

            if (
                productIds.some(id =>
                    typeof id !== 'string' ||
                    !mongoose.Types.ObjectId.isValid(id)
                )
            ) {
                return res.status(400).json({
                    message: 'Invalid product IDs'
                });
            }

            normalizedProductIds = productIds.map(id =>
                id.toLowerCase()
            );

            if (
                new Set(normalizedProductIds).size !==
                normalizedProductIds.length
            ) {
                return res.status(400).json({
                    message: 'Duplicate product IDs are not allowed'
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
            Array.isArray(shippingAddress)
        ) {
            return res.status(400).json({
                message: 'Please provide a valid shipping address'
            });
        }

        for (const field of requiredFields) {
            if (
                typeof shippingAddress[field] !== 'string' ||
                !shippingAddress[field].trim()
            ) {
                return res.status(400).json({
                    message: `Please provide a valid ${field}`
                });
            }
        }

        const cleanShippingAddress = {
            fullName: shippingAddress.fullName.trim(),
            phone: shippingAddress.phone.trim(),
            addressLine: shippingAddress.addressLine.trim(),
            city: shippingAddress.city.trim(),
            state: shippingAddress.state.trim(),
            postalCode: shippingAddress.postalCode.trim(),
            country: shippingAddress.country.trim()
        };

        if (!/^\d{10}$/.test(cleanShippingAddress.phone)) {
            return res.status(400).json({
                message: 'Please provide a valid 10-digit phone number'
            });
        }

        if (
            cleanShippingAddress.fullName.length > 100 ||
            cleanShippingAddress.addressLine.length > 250 ||
            cleanShippingAddress.city.length > 100 ||
            cleanShippingAddress.state.length > 100 ||
            cleanShippingAddress.postalCode.length > 20 ||
            cleanShippingAddress.country.length > 100
        ) {
            return res.status(400).json({
                message: 'One or more shipping address fields exceed the allowed length'
            });
        }

        session = await mongoose.startSession();

        let createdOrder;

        await session.withTransaction(async () => {

            const cart = await Cart.findOne({
                user: req.user._id
            })
                .populate('items.product')
                .session(session);

            if (!cart || cart.items.length === 0) {
                const error = new Error('Your cart is empty');
                error.statusCode = 400;
                throw error;
            }

            const selectedCartItems = normalizedProductIds
                ? cart.items.filter(item =>
                    item.product &&
                    normalizedProductIds.includes(
                        item.product._id.toString().toLowerCase()
                    )
                )
                : cart.items;

            if (
                normalizedProductIds &&
                selectedCartItems.length !== normalizedProductIds.length
            ) {
                const error = new Error(
                    'One or more selected products are not in your cart'
                );

                error.statusCode = 400;
                throw error;
            }

            if (selectedCartItems.length === 0) {
                const error = new Error(
                    'Please select at least one product'
                );

                error.statusCode = 400;
                throw error;
            }

            let subtotal = 0;
            const orderItems = [];

            for (const item of selectedCartItems) {
                const product = item.product;

                if (!product) {
                    const error = new Error(
                        'A product in your cart no longer exists'
                    );

                    error.statusCode = 400;
                    throw error;
                }

                if (
                    !Number.isInteger(item.quantity) ||
                    item.quantity < 1
                ) {
                    const error = new Error(
                        `Invalid quantity for ${product.name}`
                    );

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

                const itemTotal =
                    product.price * item.quantity;

                subtotal += itemTotal;

                orderItems.push({
                    product: product._id,
                    quantity: item.quantity,
                    price: product.price
                });
            }

            subtotal = Number(subtotal.toFixed(2));

            let discountAmount = 0;
            let finalCouponCode = null;

            if (normalizedCouponCode) {
                const now = new Date();

                const coupon = await Coupon.findOne({
                    code: normalizedCouponCode
                }).session(session);

                if (!coupon) {
                    const error = new Error('Invalid coupon code');
                    error.statusCode = 400;
                    throw error;
                }

                if (!coupon.isActive) {
                    const error = new Error('This coupon is inactive');
                    error.statusCode = 400;
                    throw error;
                }

                if (now < coupon.startDate) {
                    const error = new Error('This coupon is not active yet');
                    error.statusCode = 400;
                    throw error;
                }

                if (now > coupon.expiryDate) {
                    const error = new Error('This coupon has expired');
                    error.statusCode = 400;
                    throw error;
                }

                if (coupon.usedCount >= coupon.usageLimit) {
                    const error = new Error(
                        'This coupon usage limit has been reached'
                    );

                    error.statusCode = 400;
                    throw error;
                }

                if (subtotal < coupon.minOrderValue) {
                    const error = new Error(
                        `Minimum order value for this coupon is ${coupon.minOrderValue}`
                    );

                    error.statusCode = 400;
                    throw error;
                }

                if (coupon.discountType === 'PERCENTAGE') {
                    discountAmount =
                        subtotal * coupon.discountValue / 100;

                    if (
                        coupon.maxDiscount !== null &&
                        coupon.maxDiscount !== undefined
                    ) {
                        discountAmount = Math.min(
                            discountAmount,
                            coupon.maxDiscount
                        );
                    }

                } else if (coupon.discountType === 'FIXED') {
                    discountAmount = coupon.discountValue;
                }

                discountAmount = Math.min(
                    discountAmount,
                    subtotal
                );

                discountAmount = Number(
                    discountAmount.toFixed(2)
                );

                finalCouponCode = coupon.code;

                const updatedCoupon =
                    await Coupon.findOneAndUpdate(
                        {
                            _id: coupon._id,
                            isActive: true,
                            usedCount: {
                                $lt: coupon.usageLimit
                            },
                            startDate: {
                                $lte: now
                            },
                            expiryDate: {
                                $gte: now
                            },
                            minOrderValue: {
                                $lte: subtotal
                            }
                        },
                        {
                            $inc: {
                                usedCount: 1
                            }
                        },
                        {
                            new: true,
                            session
                        }
                    );

                if (!updatedCoupon) {
                    const error = new Error(
                        'This coupon is no longer available. Please try another coupon.'
                    );

                    error.statusCode = 409;
                    throw error;
                }
            }

            const totalAmount = Number(
                (subtotal - discountAmount).toFixed(2)
            );

            for (const item of orderItems) {
                const updatedProduct =
                    await Product.findOneAndUpdate(
                        {
                            _id: item.product,
                            stock: {
                                $gte: item.quantity
                            }
                        },
                        {
                            $inc: {
                                stock: -item.quantity
                            }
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
                [
                    {
                        user: req.user._id,
                        items: orderItems,
                        subtotal,
                        discountAmount,
                        couponCode: finalCouponCode,
                        totalAmount,
                        shippingAddress: cleanShippingAddress,
                        paymentMethod: 'CASH_ON_DELIVERY',
                        paymentStatus: 'PENDING',
                        orderStatus: 'PLACED',
                        statusHistory: [
                            {
                                status: 'PLACED',
                                updatedBy: req.user._id,
                                changedAt: new Date(),
                                note: 'Order placed successfully'
                            }
                        ]
                    }
                ],
                {
                    session
                }
            );

            createdOrder = orders[0];

            const orderedProductIds = orderItems.map(item =>
                item.product.toString()
            );

            cart.items = cart.items.filter(item =>
                !orderedProductIds.includes(
                    item.product?._id?.toString()
                )
            );

            await cart.save({
                session
            });
        });

        return res.status(201).json({
            message: 'Order placed successfully',
            order: createdOrder
        });

    } catch (error) {
        console.error('Checkout Error:', error);

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        if (
            error.name === 'ValidationError' ||
            error.name === 'CastError'
        ) {
            return res.status(400).json({
                message: 'Order validation failed'
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'A duplicate record was detected'
            });
        }

        return res.status(500).json({
            message: 'Failed to place order'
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
            user: req.user._id
        })
            .populate('items.product', 'name image')
            .populate('statusHistory.updatedBy', 'name email')
            .sort({
                createdAt: -1
            });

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
            .populate('statusHistory.updatedBy', 'name email')
            .sort({
                createdAt: -1
            });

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
    let session;

    try {
        const { orderStatus, note } = req.body;
        const { id } = req.params;

        if (
            typeof id !== 'string' ||
            !mongoose.Types.ObjectId.isValid(id)
        ) {
            return res.status(400).json({
                message: 'Invalid order ID'
            });
        }

        if (
            typeof orderStatus !== 'string' ||
            !orderStatus.trim()
        ) {
            return res.status(400).json({
                message: 'Please provide a valid order status'
            });
        }

        const cleanOrderStatus = orderStatus.trim().toUpperCase();

        const allowedStatuses = [
            'PLACED',
            'PROCESSING',
            'SHIPPED',
            'DELIVERED',
            'CANCELLED'
        ];

        if (!allowedStatuses.includes(cleanOrderStatus)) {
            return res.status(400).json({
                message: 'Invalid order status'
            });
        }

        if (
            note !== undefined &&
            (
                typeof note !== 'string' ||
                note.trim().length > 300
            )
        ) {
            return res.status(400).json({
                message: 'Note must be a string with a maximum of 300 characters'
            });
        }

        session = await mongoose.startSession();

        let updatedOrder;

        await session.withTransaction(async () => {

            const order = await Order.findById(id).session(session);

            if (!order) {
                const error = new Error('Order not found');
                error.statusCode = 404;
                throw error;
            }

            if (order.orderStatus === 'CANCELLED') {
                if (cleanOrderStatus === 'CANCELLED') {
                    updatedOrder = order;
                    return;
                }

                const error = new Error(
                    'A cancelled order cannot be changed to another status'
                );

                error.statusCode = 400;
                throw error;
            }

            if (
                cleanOrderStatus === 'CANCELLED' &&
                order.orderStatus === 'DELIVERED'
            ) {
                const error = new Error(
                    'A delivered order cannot be cancelled'
                );

                error.statusCode = 400;
                throw error;
            }

            if (order.orderStatus === cleanOrderStatus) {
                updatedOrder = order;
                return;
            }

            if (cleanOrderStatus === 'CANCELLED') {

                const stockWasDeducted =
                    order.paymentMethod === 'CASH_ON_DELIVERY' ||
                    (
                        order.paymentMethod === 'ONLINE' &&
                        order.paymentStatus === 'PAID'
                    );

                if (stockWasDeducted && !order.stockRestored) {

                    for (const item of order.items) {
                        const restoredProduct = await Product.updateOne(
                            {
                                _id: item.product
                            },
                            {
                                $inc: {
                                    stock: item.quantity
                                }
                            },
                            {
                                session
                            }
                        );

                        if (restoredProduct.matchedCount !== 1) {
                            const error = new Error(
                                'A product from this order no longer exists. Stock restoration could not be completed.'
                            );

                            error.statusCode = 409;
                            throw error;
                        }
                    }

                    order.stockRestored = true;
                }
            }

            order.statusHistory.push({
                status: cleanOrderStatus,
                updatedBy: req.user._id,
                changedAt: new Date(),
                note: note ? note.trim() : null
            });

            order.orderStatus = cleanOrderStatus;

            await order.save({
                session
            });

            updatedOrder = order;
        });

        return res.status(200).json({
            message: 'Order status updated successfully',
            order: updatedOrder
        });

    } catch (error) {
        console.error('Update Order Status Error:', error);

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        if (
            error.name === 'ValidationError' ||
            error.name === 'CastError'
        ) {
            return res.status(400).json({
                message: 'Order validation failed'
            });
        }

        return res.status(500).json({
            message: 'Failed to update order status'
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};
module.exports = {
    checkout,
    getMyOrders,
    getAllOrders,
    updateOrderStatus
};
