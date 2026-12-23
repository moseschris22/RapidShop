const mongoose = require('mongoose');
const orderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        items: {
            type: [
                {
                    product: {
                        type: mongoose.Schema.Types.ObjectId,
                        ref: 'Product',
                        required: true
                    },
                    quantity: {
                        type: Number,
                        required: true,
                        min: 1,
                        validate: {
                            validator: Number.isInteger,
                            message: 'Quantity must be a whole number'
                        }
                    },
                    price: {
                        type: Number,
                        required: true,
                        min: 0
                    }
                }
            ],
            required: true,
            validate: {
                validator: items => items.length > 0,
                message: 'An order must contain at least one product'
            }
        },
        subtotal: {
            type: Number,
            required: true,
            min: 0
        },
        discountAmount: {
            type: Number,
            default: 0,
            min: 0
        },
        couponCode: {
            type: String,
            trim: true,
            uppercase: true,
            default: null,
            maxlength: 30
        },
        totalAmount: {
            type: Number,
            required: true,
            min: 0.01
        },
        shippingAddress: {
            fullName: {
                type: String,
                required: true,
                trim: true,
                maxlength: 100
            },
            phone: {
                type: String,
                required: true,
                trim: true,
                validate: {
                    validator: value => /^\d{10}$/.test(value),
                    message: 'Phone number must contain exactly 10 digits'
                }
            },
            addressLine: {
                type: String,
                required: true,
                trim: true,
                maxlength: 250
            },
            city: {
                type: String,
                required: true,
                trim: true,
                maxlength: 100
            },
            state: {
                type: String,
                required: true,
                trim: true,
                maxlength: 100
            },
            postalCode: {
                type: String,
                required: true,
                trim: true,
                maxlength: 20
            },
            country: {
                type: String,
                required: true,
                trim: true,
                maxlength: 100
            }
        },
        paymentMethod: {
            type: String,
            enum: ['CASH_ON_DELIVERY', 'ONLINE'],
            required: true
        },
        paymentStatus: {
            type: String,
            enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED'],
            default: 'PENDING',
            required: true
        },
        paymentFailureReason: {
            type: String,
            default: null,
            maxlength: 500
        },
        paymentAttempts: {
            type: Number,
            default: 0,
            min: 0
        },
        lastPaymentAttemptAt: {
            type: Date,
            default: null
        },
        failedPaymentIds: {
            type: [String],
            default: []
        },
        paymentHistory: {
            type: [
                {
                    razorpayOrderId: {
                        type: String,
                        required: true
                    },
                    razorpayPaymentId: {
                        type: String,
                        default: null
                    },
                    status: {
                        type: String,
                        enum: ['CREATED', 'FAILED', 'PAID', 'EXPIRED'],
                        default: 'CREATED'
                    },
                    attemptedAt: {
                        type: Date,
                        default: Date.now
                    }
                }
            ],
            default: []
        },
        razorpayOrderId: {
            type: String,
            default: null
        },
        razorpayPaymentId: {
            type: String,
            default: null
        },
        orderStatus: {
            type: String,
            enum: [
                'PENDING_PAYMENT',
                'PLACED',
                'PROCESSING',
                'SHIPPED',
                'DELIVERED',
                'CANCELLED'
            ],
            default: 'PLACED',
            required: true
        },
        statusHistory: {
            type: [
                {
                    status: {
                        type: String,
                        enum: [
                            'PENDING_PAYMENT',
                            'PLACED',
                            'PROCESSING',
                            'SHIPPED',
                            'DELIVERED',
                            'CANCELLED'
                        ],
                        required: true
                    },
                    updatedBy: {
                        type: mongoose.Schema.Types.ObjectId,
                        ref: 'User',
                        default: null
                    },
                    changedAt: {
                        type: Date,
                        default: Date.now
                    },
                    note: {
                        type: String,
                        trim: true,
                        maxlength: 300,
                        default: null
                    }
                }
            ],
            default: []
        },
        stockRestored: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);
orderSchema.index({
    user: 1,
    createdAt: -1
});

orderSchema.index({
    orderStatus: 1,
    createdAt: -1
});
orderSchema.index(
    { razorpayOrderId: 1 },
    {
        unique: true,
        partialFilterExpression: {
            razorpayOrderId: { $type: 'string' }
        }
    }
);
orderSchema.index(
    { razorpayPaymentId: 1 },
    {
        unique: true,
        partialFilterExpression: {
            razorpayPaymentId: { $type: 'string' }
        }
    }
);
module.exports = mongoose.model('Order', orderSchema);
