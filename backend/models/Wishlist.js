const mongoose = require('mongoose');
const wishlistSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'User is required'],
            unique: true
        },
        products: {
            type: [
                {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'Product'
                }
            ],
            default: []
        }
    },
    {
        timestamps: true
    }
);
module.exports = mongoose.models.Wishlist ||
    mongoose.model('Wishlist', wishlistSchema);
