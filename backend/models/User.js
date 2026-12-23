const mongoose = require('mongoose');
const addressSchema = new mongoose.Schema({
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
            validator: function (value) {
                return /^\d{10}$/.test(value);
            },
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
        match: [
            /^\d{6}$/,
            'Please enter a valid 6-digit PIN code'
        ]
    },
    country: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100,
        default: 'India'
    },
    isDefault: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});
const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            trim: true,
            maxlength: 100,
            minlength: 3,
            required: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            minlength: 4,
            maxlength: 100,
            trim: true,
            match: [
                /^\S+@\S+\.\S+$/,
                'Please enter a valid email id'
            ]
        },

        password: {
            type: String,
            minlength: 8,
            maxlength: 128,
            required: true,
            match: [
                /^\S+$/,
                'Password must not contain whitespace'
            ],
            select: false
        },

        phone: {
            type: String,
            default: '',
            trim: true,
            validate: {
                validator: function (value) {
                    return value === '' || /^\d{10}$/.test(value);
                },
                message: 'Phone number must contain exactly 10 digits'
            }
        },

        countryCode: {
            type: String,
            default: '+91',
            trim: true
        },

        savedAddresses: {
            type: [addressSchema],
            default: []
        },

        role: {
            type: String,
            enum: ['customer', 'admin'],
            default: 'customer'
        }

    },
    {
        timestamps: true
    }
);
module.exports = mongoose.model('User', userSchema);
