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
                        min: 1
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
        totalAmount: {
            type: Number,
            required: true,
            min: 0
        },
        shippingAddress: {
            fullName: {
                type: String,
                required: true,
                trim: true
            },
            phone: {
                type: String,
                required: true,
                trim: true
            },
            addressLine: {
                type: String,
                required: true,
                trim: true
            },
            city: {
                type: String,
                required: true,
                trim: true
            },
            state: {
                type: String,
                required: true,
                trim: true
            },
            postalCode: {
                type: String,
                required: true,
                trim: true
            },
            country: {
                type: String,
                required: true,
                trim: true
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
            default: 'PENDING'
        },
        orderStatus: {
            type: String,
            enum: [
                'PLACED',
                'PROCESSING',
                'SHIPPED',
                'DELIVERED',
                'CANCELLED'
            ],
            default: 'PLACED'
        }
    },
    { timestamps: true }
);
module.exports = mongoose.model('Order', orderSchema);
