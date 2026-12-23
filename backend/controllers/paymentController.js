const mongoose = require('mongoose');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Coupon = require('../models/Coupon');
const Product = require('../models/Product');
const isRazorpayConfigured = Boolean(
    process.env.RAZORPAY_KEY_ID &&
    process.env.RAZORPAY_KEY_SECRET
);

const razorpay = isRazorpayConfigured
    ? new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET
    })
    : null;

if (!isRazorpayConfigured) {
    console.error('RAZORPAY CONFIGURATION IS MISSING');
}

const checkRazorpayReady = (res) => {

    if (!razorpay || !isRazorpayConfigured) {
        res.status(500).json({
            message: 'Razorpay payment service is not configured'
        });

        return false;
    }

    return true;
};

const findPaymentAttempt = (order, razorpayOrderId) => {
    return order.paymentHistory?.find(
        attempt => attempt.razorpayOrderId === razorpayOrderId
    );
};

const checkRazorpayConfiguration = (req, res) => {

    if (!checkRazorpayReady(res)) {
        return;
    }

    return res.status(200).json({
        message: 'Razorpay configuration loaded successfully'
    });
};

const createRazorpayOrder = async (req, res) => {

    try {

        if (!checkRazorpayReady(res)) {
            return;
        }

        if (!req.body || typeof req.body !== 'object') {
            return res.status(400).json({
                message: 'Request body is missing'
            });
        }

        const {
            shippingAddress,
            productIds,
            couponCode
        } = req.body;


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

        let normalizedProductIds;

        if (productIds !== undefined) {

            if (
                !Array.isArray(productIds) ||
                productIds.length === 0 ||
                productIds.some(id =>
                    typeof id !== 'string' ||
                    !mongoose.Types.ObjectId.isValid(id)
                )
            ) {
                return res.status(400).json({
                    message: 'Invalid selected product IDs'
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
                        message: 'Invalid coupon code length'
                    });
                }

                normalizedCouponCode = cleanCouponCode.toUpperCase();
            }
        }

        const cart = await Cart.findOne({
            user: req.user._id
        }).populate('items.product');

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({
                message: 'Your cart is empty'
            });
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
            return res.status(400).json({
                message: 'One or more selected products are not in your cart'
            });
        }

        if (selectedCartItems.length === 0) {
            return res.status(400).json({
                message: 'Please select at least one product'
            });
        }

        let subtotal = 0;
        const orderItems = [];

        for (const item of selectedCartItems) {

            const product = item.product;

            if (!product) {
                return res.status(400).json({
                    message: 'A product in your cart no longer exists'
                });
            }

            if (
                !Number.isInteger(item.quantity) ||
                item.quantity < 1
            ) {
                return res.status(400).json({
                    message: `Invalid quantity for ${product.name}`
                });
            }

            if (product.stock < item.quantity) {
                return res.status(400).json({
                    message: `Insufficient stock for ${product.name}`
                });
            }

            subtotal += product.price * item.quantity;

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
            });

            if (!coupon) {
                return res.status(400).json({
                    message: 'Invalid coupon code'
                });
            }

            if (!coupon.isActive) {
                return res.status(400).json({
                    message: 'This coupon is inactive'
                });
            }

            if (
                now < coupon.startDate ||
                now > coupon.expiryDate
            ) {
                return res.status(400).json({
                    message: 'This coupon is not currently active'
                });
            }

            if (coupon.usedCount >= coupon.usageLimit) {
                return res.status(400).json({
                    message: 'Coupon usage limit reached'
                });
            }

            if (subtotal < coupon.minOrderValue) {
                return res.status(400).json({
                    message: `Minimum order value is ${coupon.minOrderValue}`
                });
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

            discountAmount = Number(
                Math.min(discountAmount, subtotal).toFixed(2)
            );

            finalCouponCode = coupon.code;
        }

        const totalAmount = Number(
            (subtotal - discountAmount).toFixed(2)
        );

        const amountInPaise = Math.round(totalAmount * 100);

        if (amountInPaise < 100) {
            return res.status(400).json({
                message: 'Online payment amount must be at least ₹1'
            });
        }

        const razorpayOrder = await razorpay.orders.create({
            amount: amountInPaise,
            currency: 'INR',
            receipt: `rs_${Date.now()}`,
            notes: {
                customerId: req.user._id.toString()
            }
        });

        const createdOrders = await Order.create([
            {
                user: req.user._id,
                items: orderItems,
                subtotal,
                discountAmount,
                couponCode: finalCouponCode,
                totalAmount,
                shippingAddress: cleanShippingAddress,
                paymentMethod: 'ONLINE',
                paymentStatus: 'PENDING',
                orderStatus: 'PENDING_PAYMENT',

                statusHistory: [
                    {
                        status: 'PENDING_PAYMENT',
                        updatedBy: req.user._id,
                        changedAt: new Date(),
                        note: 'Online payment initiated'
                    }
                ],

                razorpayOrderId: razorpayOrder.id,
                razorpayPaymentId: null,

                paymentHistory: [
                    {
                        razorpayOrderId: razorpayOrder.id,
                        razorpayPaymentId: null,
                        status: 'CREATED',
                        attemptedAt: new Date()
                    }
                ]
            }
        ]);

        const savedOrder = createdOrders[0];

        return res.status(201).json({
            message: 'Razorpay order created successfully',
            orderId: savedOrder._id,
            razorpayOrderId: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            key: process.env.RAZORPAY_KEY_ID
        });

    } catch (error) {

        console.error('CREATE RAZORPAY ORDER ERROR:', error.message);

        return res.status(500).json({
            message: 'Failed to create Razorpay payment order'
        });
    }
};
const retryRazorpayPayment = async (req, res) => {

    try {

        if (!checkRazorpayReady(res)) {
            return;
        }

        const { orderId } = req.params;

        if (
            typeof orderId !== 'string' ||
            !mongoose.Types.ObjectId.isValid(orderId)
        ) {
            return res.status(400).json({
                message: 'Valid MongoDB order ID is required'
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            user: req.user._id
        });

        if (!order) {
            return res.status(404).json({
                message: 'Order not found'
            });
        }

        if (order.paymentStatus === 'PAID') {
            return res.status(409).json({
                message: 'This order has already been paid'
            });
        }

        if (
            order.paymentMethod !== 'ONLINE' ||
            order.paymentStatus !== 'PENDING' ||
            order.orderStatus !== 'PENDING_PAYMENT'
        ) {
            return res.status(400).json({
                message: 'This order is not eligible for payment retry'
            });
        }

        if (
            !Number.isInteger(order.paymentAttempts) ||
            order.paymentAttempts < 1
        ) {
            return res.status(400).json({
                message: 'No failed payment attempt has been recorded for this order'
            });
        }

        const amountInPaise = Math.round(
            Number(order.totalAmount) * 100
        );

        if (
            !Number.isFinite(amountInPaise) ||
            amountInPaise < 100
        ) {
            return res.status(400).json({
                message: 'Invalid order payment amount'
            });
        }

        for (const item of order.items) {

            const product = await Product.findById(
                item.product
            ).select('name stock');

            if (!product) {
                return res.status(400).json({
                    message: 'A product in this order no longer exists'
                });
            }

            if (
                !Number.isInteger(item.quantity) ||
                item.quantity < 1 ||
                product.stock < item.quantity
            ) {
                return res.status(409).json({
                    message: `Insufficient stock for ${product.name}. Payment retry is unavailable.`
                });
            }
        }

        const newRazorpayOrder = await razorpay.orders.create({
            amount: amountInPaise,
            currency: 'INR',
            receipt: `rr_${Date.now()}`,
            notes: {
                customerId: req.user._id.toString(),
                mongoOrderId: order._id.toString(),
                retryPayment: 'true'
            }
        });

        const historyEntries = [];

        const previousAttemptExists = order.razorpayOrderId
            ? Boolean(
                findPaymentAttempt(order, order.razorpayOrderId)
            )
            : false;

        if (
            order.razorpayOrderId &&
            !previousAttemptExists
        ) {
            historyEntries.push({
                razorpayOrderId: order.razorpayOrderId,
                razorpayPaymentId: null,
                status: 'CREATED',
                attemptedAt: order.lastPaymentAttemptAt || new Date()
            });
        }

        historyEntries.push({
            razorpayOrderId: newRazorpayOrder.id,
            razorpayPaymentId: null,
            status: 'CREATED',
            attemptedAt: new Date()
        });

        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: order._id,
                user: req.user._id,
                paymentStatus: 'PENDING',
                orderStatus: 'PENDING_PAYMENT',
                paymentMethod: 'ONLINE',
                paymentAttempts: {
                    $gte: 1
                },
                razorpayOrderId: order.razorpayOrderId
            },
            {
                $set: {
                    razorpayOrderId: newRazorpayOrder.id
                },
                $push: {
                    paymentHistory: {
                        $each: historyEntries
                    }
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedOrder) {
            return res.status(409).json({
                message: 'Order was changed during payment retry. Please refresh and check its status.'
            });
        }

        return res.status(200).json({
            message: 'Payment retry order created successfully',
            orderId: updatedOrder._id,
            razorpayOrderId: newRazorpayOrder.id,
            amount: newRazorpayOrder.amount,
            currency: newRazorpayOrder.currency,
            key: process.env.RAZORPAY_KEY_ID
        });

    } catch (error) {

        console.error('PAYMENT RETRY ERROR:', error.message);

        return res.status(500).json({
            message: 'Failed to create payment retry order'
        });
    }
};

const verifyRazorpayPayment = async (req, res) => {

    let session;

    try {

        if (!checkRazorpayReady(res)) {
            return;
        }

        if (!req.body || typeof req.body !== 'object') {
            return res.status(400).json({
                message: 'Request body is missing'
            });
        }

        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            orderId
        } = req.body;

        if (
            typeof razorpay_order_id !== 'string' ||
            typeof razorpay_payment_id !== 'string' ||
            typeof razorpay_signature !== 'string' ||
            typeof orderId !== 'string' ||
            !razorpay_order_id.trim() ||
            !razorpay_payment_id.trim() ||
            !razorpay_signature.trim() ||
            !orderId.trim()
        ) {
            return res.status(400).json({
                message: 'Valid payment details are required'
            });
        }

        if (!/^[a-f0-9]{64}$/i.test(razorpay_signature)) {
            return res.status(400).json({
                message: 'Invalid Razorpay signature format'
            });
        }

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: 'Invalid order ID'
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            user: req.user._id
        });

        if (!order) {
            return res.status(404).json({
                message: 'Order not found'
            });
        }

        const matchingAttempt = findPaymentAttempt(
            order,
            razorpay_order_id
        );

        const isCurrentOrderId =
            order.razorpayOrderId === razorpay_order_id;

        if (!matchingAttempt && !isCurrentOrderId) {
            return res.status(404).json({
                message: 'This Razorpay order does not belong to this MongoDB order'
            });
        }

        if (order.paymentStatus === 'PAID') {

            const samePayment =
                order.razorpayPaymentId === razorpay_payment_id ||
                order.paymentHistory?.some(
                    attempt =>
                        attempt.razorpayPaymentId === razorpay_payment_id
                );

            if (samePayment) {
                return res.status(200).json({
                    message: 'Payment already verified',
                    paymentStatus: order.paymentStatus,
                    orderStatus: order.orderStatus
                });
            }

            return res.status(409).json({
                message: 'This order has already been paid'
            });
        }

        if (order.paymentStatus !== 'PENDING') {
            return res.status(400).json({
                message: 'This payment cannot be verified'
            });
        }

        const generatedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest('hex');

        const generatedBuffer = Buffer.from(
            generatedSignature,
            'hex'
        );

        const receivedBuffer = Buffer.from(
            razorpay_signature,
            'hex'
        );

        const signaturesMatch =
            generatedBuffer.length === receivedBuffer.length &&
            crypto.timingSafeEqual(
                generatedBuffer,
                receivedBuffer
            );

        if (!signaturesMatch) {
            return res.status(400).json({
                message: 'Invalid payment signature'
            });
        }

        const paymentDetails = await razorpay.payments.fetch(
            razorpay_payment_id
        );

        if (paymentDetails.order_id !== razorpay_order_id) {
            return res.status(400).json({
                message: 'Payment does not belong to this Razorpay order'
            });
        }

        const expectedAmount = Math.round(
            Number(order.totalAmount) * 100
        );

        const actualAmount = Number(paymentDetails.amount);

        if (
            !Number.isSafeInteger(expectedAmount) ||
            !Number.isSafeInteger(actualAmount) ||
            expectedAmount < 100 ||
            actualAmount !== expectedAmount
        ) {
            return res.status(400).json({
                message: 'Payment amount mismatch'
            });
        }

        if (paymentDetails.currency !== 'INR') {
            return res.status(400).json({
                message: 'Invalid payment currency'
            });
        }

        if (paymentDetails.status !== 'captured') {
            return res.status(400).json({
                message: 'Payment has not been captured',
                paymentStatus: paymentDetails.status
            });
        }

        session = await mongoose.startSession();

        let updatedOrder = null;

        await session.withTransaction(async () => {

            const pendingOrder = await Order.findOne({
                _id: order._id,
                user: req.user._id,
                paymentStatus: 'PENDING'
            }).session(session);

            if (!pendingOrder) {
                const error = new Error(
                    'Order payment status has already changed'
                );

                error.statusCode = 409;
                throw error;
            }

            const transactionAttempt = findPaymentAttempt(
                pendingOrder,
                razorpay_order_id
            );

            const transactionIsCurrent =
                pendingOrder.razorpayOrderId === razorpay_order_id;

            if (!transactionAttempt && !transactionIsCurrent) {
                const error = new Error(
                    'Payment attempt is no longer associated with this order'
                );

                error.statusCode = 409;
                throw error;
            }

            for (const item of pendingOrder.items) {

                const stockUpdate = await Product.findOneAndUpdate(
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

                if (!stockUpdate) {
                    const error = new Error(
                        'Insufficient stock. Captured payment requires reconciliation or refund.'
                    );

                    error.statusCode = 409;
                    throw error;
                }
            }

            if (pendingOrder.couponCode) {

                const now = new Date();

                const couponUpdate = await Coupon.findOneAndUpdate(
                    {
                        code: pendingOrder.couponCode,
                        isActive: true,
                        startDate: {
                            $lte: now
                        },
                        expiryDate: {
                            $gte: now
                        },
                        $expr: {
                            $lt: [
                                '$usedCount',
                                '$usageLimit'
                            ]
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

                if (!couponUpdate) {
                    const error = new Error(
                        'Coupon is no longer valid or its usage limit has been reached. Captured payment requires reconciliation or refund.'
                    );

                    error.statusCode = 409;
                    throw error;
                }
            }

            const purchasedProductIds = pendingOrder.items.map(
                item => item.product
            );

            await Cart.updateOne(
                {
                    user: req.user._id
                },
                {
                    $pull: {
                        items: {
                            product: {
                                $in: purchasedProductIds
                            }
                        }
                    }
                },
                {
                    session
                }
            );

            const existingAttempt = findPaymentAttempt(
                pendingOrder,
                razorpay_order_id
            );

            if (existingAttempt) {

                existingAttempt.razorpayPaymentId =
                    razorpay_payment_id;

                existingAttempt.status = 'PAID';

            } else {

                pendingOrder.paymentHistory.push({
                    razorpayOrderId: razorpay_order_id,
                    razorpayPaymentId: razorpay_payment_id,
                    status: 'PAID',
                    attemptedAt: new Date()
                });
            }

            pendingOrder.paymentStatus = 'PAID';
            pendingOrder.razorpayPaymentId = razorpay_payment_id;

            pendingOrder.statusHistory.push({
                status: 'PLACED',
                updatedBy: req.user._id,
                changedAt: new Date(),
                note: 'Online payment successful and verified'
            });

            pendingOrder.orderStatus = 'PLACED';
            pendingOrder.paymentFailureReason = null;

            updatedOrder = await pendingOrder.save({
                session
            });
        });

        return res.status(200).json({
            message: 'Payment verified successfully',
            orderId: updatedOrder._id,
            paymentStatus: updatedOrder.paymentStatus,
            orderStatus: updatedOrder.orderStatus
        });

    } catch (error) {

        console.error('PAYMENT VERIFICATION ERROR:', error.message);

        if (mongoose.Types.ObjectId.isValid(req.body?.orderId)) {

            const latestOrder = await Order.findOne({
                _id: req.body.orderId,
                user: req.user._id
            }).catch(() => null);

            if (
                latestOrder &&
                latestOrder.paymentStatus === 'PAID' &&
                (
                    latestOrder.razorpayPaymentId ===
                        req.body.razorpay_payment_id ||
                    latestOrder.paymentHistory?.some(
                        attempt =>
                            attempt.razorpayPaymentId ===
                            req.body.razorpay_payment_id
                    )
                )
            ) {
                return res.status(200).json({
                    message: 'Payment already verified',
                    paymentStatus: latestOrder.paymentStatus,
                    orderStatus: latestOrder.orderStatus
                });
            }
        }

        if (error.statusCode === 409) {
            return res.status(409).json({
                message: error.message,
                paymentStatus: 'CAPTURED_REQUIRES_RECONCILIATION'
            });
        }

        return res.status(500).json({
            message: 'Payment verification failed'
        });

    } finally {

        if (session) {
            await session.endSession();
        }
    }
};
const recordPaymentFailure = async (req, res) => {

    try {

        if (!checkRazorpayReady(res)) {
            return;
        }

        if (!req.body || typeof req.body !== 'object') {
            return res.status(400).json({
                message: 'Request body is missing'
            });
        }

        const { orderId, razorpay_payment_id } = req.body;

        const cleanOrderId =
            typeof orderId === 'string' ? orderId.trim() : '';

        const cleanPaymentId =
            typeof razorpay_payment_id === 'string'
                ? razorpay_payment_id.trim()
                : '';

        if (
            !mongoose.Types.ObjectId.isValid(cleanOrderId) ||
            !/^pay_[a-zA-Z0-9_-]+$/.test(cleanPaymentId)
        ) {
            return res.status(400).json({
                message: 'Valid order ID and Razorpay payment ID are required'
            });
        }

        const order = await Order.findOne({
            _id: cleanOrderId,
            user: req.user._id
        });

        if (!order) {
            return res.status(404).json({
                message: 'Order not found'
            });
        }

        const payment = await razorpay.payments.fetch(cleanPaymentId);

        const paymentRazorpayOrderId = payment.order_id;

        const matchingAttempt = findPaymentAttempt(
            order,
            paymentRazorpayOrderId
        );

        const isCurrentOrderId =
            order.razorpayOrderId === paymentRazorpayOrderId;

        if (!matchingAttempt && !isCurrentOrderId) {
            return res.status(400).json({
                message: 'Payment does not belong to this order'
            });
        }

        if (payment.status !== 'failed') {
            return res.status(400).json({
                message: 'Razorpay has not confirmed this payment as failed',
                actualPaymentStatus: payment.status
            });
        }

        if (order.paymentStatus === 'PAID') {
            return res.status(200).json({
                message: 'Order is already paid. Failure notification ignored.',
                paymentStatus: order.paymentStatus,
                orderStatus: order.orderStatus
            });
        }

        if (order.paymentStatus !== 'PENDING') {
            return res.status(409).json({
                message: 'This order cannot accept another payment attempt',
                paymentStatus: order.paymentStatus
            });
        }

        const failureReason = [
            payment.error_code,
            payment.error_description,
            payment.error_reason
        ]
            .filter(Boolean)
            .join(' - ')
            .substring(0, 500) ||
            'Payment failed. Reason not provided by Razorpay.';

        if (order.failedPaymentIds?.includes(cleanPaymentId)) {
            return res.status(200).json({
                message: 'This payment failure was already recorded',
                paymentStatus: order.paymentStatus,
                orderStatus: order.orderStatus,
                paymentAttempts: order.paymentAttempts
            });
        }

        const updateQuery = {
            $set: {
                paymentFailureReason: failureReason,
                lastPaymentAttemptAt: new Date()
            },
            $inc: {
                paymentAttempts: 1
            },
            $addToSet: {
                failedPaymentIds: cleanPaymentId
            }
        };

        const arrayFilters = [];

        if (matchingAttempt) {

            updateQuery.$set[
                'paymentHistory.$[attempt].razorpayPaymentId'
            ] = cleanPaymentId;

            updateQuery.$set[
                'paymentHistory.$[attempt].status'
            ] = 'FAILED';

            arrayFilters.push({
                'attempt.razorpayOrderId': paymentRazorpayOrderId
            });

        } else {

            updateQuery.$push = {
                paymentHistory: {
                    razorpayOrderId: paymentRazorpayOrderId,
                    razorpayPaymentId: cleanPaymentId,
                    status: 'FAILED',
                    attemptedAt: new Date()
                }
            };
        }

        const updateOptions = {
            new: true,
            runValidators: true
        };

        if (arrayFilters.length > 0) {
            updateOptions.arrayFilters = arrayFilters;
        }

        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: cleanOrderId,
                user: req.user._id,
                paymentStatus: 'PENDING',
                failedPaymentIds: {
                    $ne: cleanPaymentId
                }
            },
            updateQuery,
            updateOptions
        );

        if (!updatedOrder) {

            const latestOrder = await Order.findOne({
                _id: cleanOrderId,
                user: req.user._id
            });

            if (!latestOrder) {
                return res.status(404).json({
                    message: 'Order not found'
                });
            }

            if (latestOrder.paymentStatus === 'PAID') {
                return res.status(200).json({
                    message: 'Order is already paid. Failure notification ignored.',
                    paymentStatus: latestOrder.paymentStatus,
                    orderStatus: latestOrder.orderStatus
                });
            }

            if (latestOrder.failedPaymentIds?.includes(cleanPaymentId)) {
                return res.status(200).json({
                    message: 'This payment failure was already recorded',
                    paymentStatus: latestOrder.paymentStatus,
                    orderStatus: latestOrder.orderStatus,
                    paymentAttempts: latestOrder.paymentAttempts
                });
            }

            return res.status(409).json({
                message: 'Order payment status changed. Please check the latest order status.'
            });
        }

        return res.status(200).json({
            message: 'Payment failure recorded successfully',
            paymentStatus: updatedOrder.paymentStatus,
            orderStatus: updatedOrder.orderStatus,
            paymentAttempts: updatedOrder.paymentAttempts,
            paymentFailureReason: updatedOrder.paymentFailureReason
        });

    } catch (error) {

        console.error('RECORD PAYMENT FAILURE ERROR:', error.message);

        return res.status(500).json({
            message: 'Unable to record payment failure'
        });
    }
};
const getRazorpayPaymentDetails = async (req, res) => {

    try {

        if (!checkRazorpayReady(res)) {
            return;
        }

        const paymentId =
            typeof req.params.paymentId === 'string'
                ? req.params.paymentId.trim()
                : '';

        if (!/^pay_[a-zA-Z0-9_-]+$/.test(paymentId)) {
            return res.status(400).json({
                message: 'Invalid Razorpay payment ID'
            });
        }

        const payment = await razorpay.payments.fetch(paymentId);

        if (!payment || payment.id !== paymentId) {
            return res.status(404).json({
                message: 'Payment not found'
            });
        }

        const order = await Order.findOne({
            user: req.user._id,
            $or: [
                {
                    razorpayPaymentId: paymentId
                },
                {
                    'paymentHistory.razorpayPaymentId': paymentId
                },
                {
                    failedPaymentIds: paymentId
                }
            ]
        }).select('_id razorpayOrderId paymentHistory');

        if (!order) {
            return res.status(404).json({
                message: 'Payment not found or you are not authorized to access it'
            });
        }

        const matchingOrderId =
            order.razorpayOrderId === payment.order_id ||
            order.paymentHistory?.some(
                attempt =>
                    attempt.razorpayOrderId === payment.order_id &&
                    (
                        attempt.razorpayPaymentId === paymentId ||
                        !attempt.razorpayPaymentId
                    )
            );

        if (!matchingOrderId) {
            return res.status(403).json({
                message: 'Payment does not belong to this order'
            });
        }

        return res.status(200).json({
            message: 'Payment details retrieved successfully',
            payment: {
                id: payment.id,
                order_id: payment.order_id,
                amount: payment.amount,
                currency: payment.currency,
                status: payment.status,
                method: payment.method,
                captured: payment.captured,
                description: payment.description,
                error_code: payment.error_code,
                error_description: payment.error_description,
                error_reason: payment.error_reason,
                created_at: payment.created_at
            }
        });

    } catch (error) {

        console.error(
            'RAZORPAY PAYMENT FETCH ERROR:',
            error.message
        );

        return res.status(500).json({
            message: 'Unable to retrieve Razorpay payment details'
        });
    }
};
module.exports = {
    checkRazorpayConfiguration,
    createRazorpayOrder,
    retryRazorpayPayment,
    verifyRazorpayPayment,
    recordPaymentFailure,
    getRazorpayPaymentDetails
};
