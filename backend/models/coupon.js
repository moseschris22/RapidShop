const mongoose = require('mongoose');
const couponSchema = new mongoose.Schema(
    {
        code: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            uppercase: true,
            minlength: 3,
            maxlength: 30
        },
        discountType: {
            type: String,
            enum: ['PERCENTAGE', 'FIXED'],
            required: true
        },
        discountValue: {
            type: Number,
            required: true,
            min: 0,
            validate: {
                validator: function (value) {
                    if (this.discountType === 'PERCENTAGE') {
                        return value > 0 && value <= 100;
                    }

                    return value > 0;
                },
                message: 'Invalid discount value'
            }
        },
        minOrderValue: {
            type: Number,
            required: true,
            min: 0,
            default: 0
        },
        maxDiscount: {
            type: Number,
            min: 0,
            default: null
        },
        startDate: {
            type: Date,
            required: true
        },
        expiryDate: {
            type: Date,
            required: true
        },
        usageLimit: {
            type: Number,
            required: true,
            min: 1,
            validate: {
                validator: Number.isInteger,
                message: 'Usage limit must be a whole number'
            }
        },
        usedCount: {
            type: Number,
            default: 0,
            min: 0
        },
        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);
couponSchema.pre('validate', function () {
    if (
        this.startDate &&
        this.expiryDate &&
        this.expiryDate <= this.startDate
    ) {
        this.invalidate(
            'expiryDate',
            'Expiry date must be after the start date'
        );
    }
});
module.exports = mongoose.models.Coupon ||
    mongoose.model('Coupon', couponSchema);
