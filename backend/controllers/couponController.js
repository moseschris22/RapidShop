const mongoose = require('mongoose');
const Coupon = require('../models/coupon');
const Cart = require('../models/Cart');
const createCoupon = async (req, res) => {
    try {
        const {
            code,
            discountType,
            discountValue,
            minOrderValue,
            maxDiscount,
            startDate,
            expiryDate,
            usageLimit
        } = req.body;

        if (
            !code ||
            !discountType ||
            discountValue === undefined ||
            !startDate ||
            !expiryDate ||
            usageLimit === undefined
        ) {
            return res.status(400).json({
                message: 'Please provide all required coupon fields'
            });
        }

        const normalizedCode = String(code).trim().toUpperCase();

        if (!/^[A-Z0-9_-]{3,30}$/.test(normalizedCode)) {
            return res.status(400).json({
                message: 'Coupon code must contain 3-30 letters, numbers, hyphens or underscores'
            });
        }

        if (!['PERCENTAGE', 'FIXED'].includes(discountType)) {
            return res.status(400).json({
                message: 'Invalid discount type'
            });
        }

        if (
            !Number.isFinite(Number(discountValue)) ||
            Number(discountValue) <= 0 ||
            (discountType === 'PERCENTAGE' && Number(discountValue) > 100)
        ) {
            return res.status(400).json({
                message: 'Invalid discount value'
            });
        }

        if (
            !Number.isFinite(Number(minOrderValue)) ||
            Number(minOrderValue) < 0
        ) {
            return res.status(400).json({
                message: 'Invalid minimum order value'
            });
        }

        if (
            !Number.isInteger(Number(usageLimit)) ||
            Number(usageLimit) < 1
        ) {
            return res.status(400).json({
                message: 'Usage limit must be a positive whole number'
            });
        }

        if (
            maxDiscount !== undefined &&
            maxDiscount !== null &&
            (
                !Number.isFinite(Number(maxDiscount)) ||
                Number(maxDiscount) < 0
            )
        ) {
            return res.status(400).json({
                message: 'Invalid maximum discount'
            });
        }

        if (
            maxDiscount !== undefined &&
            maxDiscount !== null &&
            discountType !== 'PERCENTAGE'
        ) {
            return res.status(400).json({
                message: 'Maximum discount is only applicable to percentage coupons'
            });
        }

        const start = new Date(startDate);
        const expiry = new Date(expiryDate);

        if (
            Number.isNaN(start.getTime()) ||
            Number.isNaN(expiry.getTime()) ||
            expiry <= start
        ) {
            return res.status(400).json({
                message: 'Please provide valid coupon dates. Expiry must be after start date.'
            });
        }

        const existingCoupon = await Coupon.findOne({
            code: normalizedCode
        });

        if (existingCoupon) {
            return res.status(409).json({
                message: 'Coupon code already exists'
            });
        }

        const coupon = await Coupon.create({
            code: normalizedCode,
            discountType,
            discountValue: Number(discountValue),
            minOrderValue: Number(minOrderValue),
            maxDiscount:
                maxDiscount === undefined || maxDiscount === null
                    ? null
                    : Number(maxDiscount),
            startDate: start,
            expiryDate: expiry,
            usageLimit: Number(usageLimit)
        });

        return res.status(201).json({
            message: 'Coupon created successfully',
            coupon
        });

    } catch (error) {
        console.error('CREATE COUPON ERROR:', error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Coupon code already exists'
            });
        }

        if (error.name === 'ValidationError' || error.name === 'CastError') {
            return res.status(400).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message: 'Failed to create coupon'
        });
    }
};

const getAllCoupons = async (req, res) => {
    try {
        const coupons = await Coupon.find().sort({
            createdAt: -1
        });

        return res.status(200).json({
            message: 'Coupons retrieved successfully',
            coupons
        });

    } catch (error) {
        console.error('GET COUPONS ERROR:', error);

        return res.status(500).json({
            message: 'Failed to retrieve coupons'
        });
    }
};

const validateCoupon = async (req, res) => {
    try {
        const { code } = req.body;
        const userId = req.user.id;

        if (
            typeof code !== 'string' ||
            !code.trim() ||
            code.trim().length > 30
        ) {
            return res.status(400).json({
                message: 'Please provide a valid coupon code'
            });
        }

        const normalizedCode = code.trim().toUpperCase();

        const coupon = await Coupon.findOne({
            code: normalizedCode
        });

        if (!coupon) {
            return res.status(404).json({
                message: 'Invalid coupon code'
            });
        }

        if (!coupon.isActive) {
            return res.status(400).json({
                message: 'This coupon is inactive'
            });
        }

        const now = new Date();

        if (now < coupon.startDate) {
            return res.status(400).json({
                message: 'This coupon is not active yet'
            });
        }

        if (now > coupon.expiryDate) {
            return res.status(400).json({
                message: 'This coupon has expired'
            });
        }

        if (coupon.usedCount >= coupon.usageLimit) {
            return res.status(400).json({
                message: 'This coupon usage limit has been reached'
            });
        }
        const cart = await Cart.findOne({
            user: userId
        }).populate('items.product');

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({
                message: 'Your cart is empty'
            });
        }

        const { productIds } = req.body;

        let selectedItems = cart.items.filter(
            item => item.product
        );

        if (productIds !== undefined) {
            if (
                !Array.isArray(productIds) ||
                productIds.length === 0 ||
                productIds.some(
                    id =>
                        typeof id !== 'string' ||
                        !mongoose.Types.ObjectId.isValid(id)
                )
            ) {
                return res.status(400).json({
                    message: 'Invalid selected product IDs'
                });
            }

            const selectedIds = productIds.map(id =>
                id.toLowerCase()
            );

            if (new Set(selectedIds).size !== selectedIds.length) {
                return res.status(400).json({
                    message: 'Duplicate product IDs are not allowed'
                });
            }

            selectedItems = selectedItems.filter(item =>
                selectedIds.includes(item.product._id.toString().toLowerCase())
            );

            if (selectedItems.length !== selectedIds.length) {
                return res.status(400).json({
                    message: 'One or more selected products are not in your cart'
                });
            }
        }

        const subtotal = selectedItems.reduce(
            (total, item) =>
                total + item.product.price * item.quantity,
            0
        );

        if (subtotal < coupon.minOrderValue) {
            return res.status(400).json({
                message: `Minimum order value is ${coupon.minOrderValue}`,
                minOrderValue: coupon.minOrderValue,
                subtotal
            });
        }

        let discount = 0;

        if (coupon.discountType === 'PERCENTAGE') {
            discount =
                subtotal * coupon.discountValue / 100;

            if (coupon.maxDiscount !== null) {
                discount = Math.min(
                    discount,
                    coupon.maxDiscount
                );
            }
        } else {
            discount = coupon.discountValue;
        }

        discount = Math.min(
            Number(discount.toFixed(2)),
            subtotal
        );

        const finalAmount = Number(
            (subtotal - discount).toFixed(2)
        );

        return res.status(200).json({
            message: 'Coupon applied successfully',
            couponCode: coupon.code,
            discountType: coupon.discountType,
            discountValue: coupon.discountValue,
            subtotal: Number(subtotal.toFixed(2)),
            discount,
            finalAmount
        });

    } catch (error) {
        console.error('VALIDATE COUPON ERROR:', error);

        return res.status(500).json({
            message: 'Failed to validate coupon'
        });
    }
};

module.exports = {
    createCoupon,
    getAllCoupons,
    validateCoupon
};
