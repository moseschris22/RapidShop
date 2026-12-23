const mongoose = require('mongoose');
const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Product name is required'],
            trim: true,
            minlength: [3, 'Product name must contain at least 3 characters'],
            maxlength: [100, 'Product name cannot exceed 100 characters']
        },
        description: {
            type: String,
            required: [true, 'Product description is required'],
            trim: true,
            minlength: [10, 'Description must contain at least 10 characters'],
            maxlength: [2000, 'Description cannot exceed 2000 characters']
        },

        price: {
            type: Number,
            required: [true, 'Product price is required'],
            min: [0, 'Product price cannot be negative']
        },
        image: {
            type: String,
            default: ''
        },
        images: {
            type: [String],
            default: [],
            validate: {
                validator: function (images) {
                    return images.length <= 5;
                },
                message: 'A product can have a maximum of 5 images'
            }
        },
        imagePublicIds: {
            type: [String],
            default: []
        },
        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Category',
            required: [true, 'Product category is required']
        },
        stock: {
            type: Number,
            default: 0,
            min: [0, 'Stock cannot be negative'],
            validate: {
                validator: Number.isInteger,
                message: 'Stock must be a whole number'
            }
        },
        rating: {
            type: Number,
            default: 0,
            min: [0, 'Rating cannot be less than 0'],
            max: [5, 'Rating cannot exceed 5']
        },
        numReviews: {
            type: Number,
            default: 0,
            min: [0, 'Number of reviews cannot be negative'],
            validate: {
                validator: Number.isInteger,
                message: 'Number of reviews must be a whole number'
            }
        }
    },
    {
        timestamps: true
    }
);
module.exports = mongoose.model('Product', productSchema);
