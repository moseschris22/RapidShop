const mongoose = require('mongoose');
const categorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Category name is required'],
            unique: true,
            trim: true,
            lowercase: true,
            minlength: [3, 'Category name must contain at least 3 characters'],
            maxlength: [100, 'Category name cannot exceed 100 characters']
        },
        description: {
            type: String,
            trim: true,
            maxlength: [1000, 'Category description cannot exceed 1000 characters'],
            default: ''
        },
        image: {
            type: String,
            default: ''
        }
    },
    {
        timestamps: true
    }
);
module.exports = mongoose.model('Category', categorySchema);
