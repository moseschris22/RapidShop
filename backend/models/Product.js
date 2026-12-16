
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        minlength: 3,
        required: true
    },
    description: {
        type: String,
        minlength: 10,
        required: true
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    image: {
        type: String
    },
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category'
    },
    stock: {
        type: Number,
        default: 0,
        min: 0
    },

    // PRODUCT RATING
    rating: {
        type: Number,
        default: 0,
        min: 0,
        max: 5
    },

    // NUMBER OF REVIEWS
    numReviews: {
        type: Number,
        default: 0,
        min: 0
    }

}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);
