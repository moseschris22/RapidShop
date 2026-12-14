const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        trim: true,
        maxlength: 100,
        minlength: 3,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        minlength: 4,
        maxlength: 100,
        trim: true,
        match: [/^\S+@\S+\.\S+$/,'Please enter a valid email id']
    },
    password: {
        type: String,
        minlength: 8,
        required: true,
        match: /^\S+$/
    },
    role: {
        type: String,
        enum: ['customer','admin'],
        default: 'customer'
    }
},
{
    timestamps: true
}
);
module.exports = mongoose.model('User', userSchema);