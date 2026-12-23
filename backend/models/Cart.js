const mongoose = require('mongoose');
const cartSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Cart user is required'],
            unique: true
        },
        items: {
            type: [
                {
                    product: {
                        type: mongoose.Schema.Types.ObjectId,
                        ref: 'Product',
                        required: [true, 'Product is required']
                    },

                    quantity: {
                        type: Number,
                        required: [true, 'Quantity is required'],
                        min: [1, 'Quantity must be at least 1'],
                        default: 1,

                        validate: {
                            validator: Number.isInteger,
                            message: 'Quantity must be a whole number'
                        }
                    }
                }
            ],

            default: []
        }
    },
    {
        timestamps: true
    }
);
module.exports = mongoose.model('Cart', cartSchema);
