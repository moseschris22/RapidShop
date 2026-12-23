const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const isValidBody = (body) => {
    return (
        body !== null &&
        typeof body === 'object' &&
        !Array.isArray(body)
    );
};
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const registerUser = async (req, res) => {
    try {
        if (!isValidBody(req.body)) {
            return res.status(400).json({
                message: 'Invalid request body'
            });
        }
        const { name, email, password } = req.body;
        if (
            typeof name !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !name.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: 'Please provide valid name, email and password'
            });
        }
        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        if (cleanName.length < 3 || cleanName.length > 100) {
            return res.status(400).json({
                message: 'Name must be between 3 and 100 characters'
            });
        }
        if (!emailRegex.test(cleanEmail) || cleanEmail.length > 100) {
            return res.status(400).json({
                message: 'Please enter a valid email address'
            });
        }
        if (password.length < 8 || password.length > 128) {
            return res.status(400).json({
                message: 'Password must be between 8 and 128 characters'
            });
        }
        if (/\s/.test(password)) {
            return res.status(400).json({
                message: 'Password must not contain whitespace'
            });
        }
        const existingUser = await User.findOne({
            email: cleanEmail
        });
        if (existingUser) {
            return res.status(409).json({
                message: 'Email already registered'
            });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            name: cleanName,
            email: cleanEmail,
            password: hashedPassword
        });
        return res.status(201).json({
            message: 'Registration successful',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Registration Error:', error);
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Email already registered'
            });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: 'Registration validation failed'
            });
        }
        return res.status(500).json({
            message: 'Registration failed'
        });
    }
};
const loginUser = async (req, res) => {
    try {
        if (!isValidBody(req.body)) {
            return res.status(400).json({
                message: 'Invalid request body'
            });
        }
        const { email, password } = req.body;
        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: 'Please enter a valid email and password'
            });
        }
        const cleanEmail = email.trim().toLowerCase();
        if (!emailRegex.test(cleanEmail) || cleanEmail.length > 100) {
            return res.status(400).json({
                message: 'Please enter a valid email address'
            });
        }
        if (password.length < 8 || password.length > 128) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }
        const user = await User.findOne({
            email: cleanEmail
        }).select('+password');
        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }
        const isMatch = await bcrypt.compare(
            password,
            user.password
        );
        if (!isMatch) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }
        if (!process.env.JWT_SECRET) {
            console.error('JWT_SECRET is not configured');
            return res.status(500).json({
                message: 'Authentication service is not configured'
            });
        }
        const token = jwt.sign(
            {
                id: user._id.toString(),
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '1d',
                algorithm: 'HS256'
            }
        );
        return res.status(200).json({
            message: 'Login successful',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Login Error:', error);

        return res.status(500).json({
            message: 'Login failed'
        });
    }
};
const updateProfile = async (req, res) => {
    try {
        if (!isValidBody(req.body)) {
            return res.status(400).json({
                message: 'Invalid request body'
            });
        }
        const allowedFields = [
            'name',
            'email',
            'phone',
            'countryCode'
        ];
        const unexpectedFields = Object.keys(req.body)
            .filter(field => !allowedFields.includes(field));
        if (unexpectedFields.length > 0) {
            return res.status(400).json({
                message: 'Request contains unsupported profile fields'
            });
        }
        const { name, email, phone, countryCode } = req.body;
        if (
            typeof name !== 'string' ||
            typeof email !== 'string' ||
            typeof phone !== 'string' ||
            typeof countryCode !== 'string' ||
            !name.trim() ||
            !email.trim() ||
            !phone.trim() ||
            !countryCode.trim()
        ) {
            return res.status(400).json({
                message: 'Please provide all profile details'
            });
        }
        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanPhone = phone.trim();
        const cleanCountryCode = countryCode.trim();
        if (cleanName.length < 3 || cleanName.length > 100) {
            return res.status(400).json({
                message: 'Name must be between 3 and 100 characters'
            });
        }
        if (!emailRegex.test(cleanEmail) || cleanEmail.length > 100) {
            return res.status(400).json({
                message: 'Please enter a valid email address'
            });
        }
        if (!/^\d{10}$/.test(cleanPhone)) {
            return res.status(400).json({
                message: 'Phone number must contain exactly 10 digits'
            });
        }
        if (!/^\+\d{1,4}$/.test(cleanCountryCode)) {
            return res.status(400).json({
                message: 'Please enter a valid country code'
            });
        }
        const existingUser = await User.findOne({
            email: cleanEmail,
            _id: { $ne: req.user._id }
        });
        if (existingUser) {
            return res.status(409).json({
                message: 'This email is already registered'
            });
        }
        const user = await User.findByIdAndUpdate(
            req.user._id,
            {
                name: cleanName,
                email: cleanEmail,
                phone: cleanPhone,
                countryCode: cleanCountryCode
            },
            {
                new: true,
                runValidators: true
            }
        ).select('-password');
        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }
        return res.status(200).json({
            message: 'Profile updated successfully',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                countryCode: user.countryCode,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Profile Update Error:', error);
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'This email is already registered'
            });
        }

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: 'Profile validation failed'
            });
        }

        return res.status(500).json({
            message: 'Profile update failed'
        });
    }
};
const validateAddress = (address) => {
    const fields = [
        'fullName',
        'phone',
        'addressLine',
        'city',
        'state',
        'postalCode',
        'country'
    ];

    if (!isValidBody(address)) {
        return {
            valid: false,
            message: 'Please provide a valid address'
        };
    }

    const cleanAddress = {};

    for (const field of fields) {
        if (
            typeof address[field] !== 'string' ||
            !address[field].trim()
        ) {
            return {
                valid: false,
                message: `Please provide a valid ${field}`
            };
        }

        cleanAddress[field] = address[field].trim();
    }

    if (
        cleanAddress.fullName.length > 100 ||
        cleanAddress.addressLine.length > 250 ||
        cleanAddress.city.length > 100 ||
        cleanAddress.state.length > 100 ||
        cleanAddress.country.length > 100
    ) {
        return {
            valid: false,
            message: 'One or more address fields exceed the allowed length'
        };
    }

    if (!/^\d{10}$/.test(cleanAddress.phone)) {
        return {
            valid: false,
            message: 'Phone number must contain exactly 10 digits'
        };
    }

    if (!/^\d{6}$/.test(cleanAddress.postalCode)) {
        return {
            valid: false,
            message: 'Please enter a valid 6-digit PIN code'
        };
    }

    return {
        valid: true,
        data: cleanAddress
    };
};
const getSavedAddresses = async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .select('savedAddresses');

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        return res.status(200).json({
            message: 'Saved addresses retrieved successfully',
            addresses: user.savedAddresses
        });

    } catch (error) {
        console.error('Get Addresses Error:', error);

        return res.status(500).json({
            message: 'Unable to retrieve saved addresses'
        });
    }
};
const addSavedAddress = async (req, res) => {
    try {
        if (!isValidBody(req.body)) {
            return res.status(400).json({
                message: 'Invalid request body'
            });
        }

        const allowedFields = [
            'fullName',
            'phone',
            'addressLine',
            'city',
            'state',
            'postalCode',
            'country',
            'isDefault'
        ];

        if (Object.keys(req.body).some(
            field => !allowedFields.includes(field)
        )) {
            return res.status(400).json({
                message: 'Request contains unsupported address fields'
            });
        }

        const validation = validateAddress(req.body);

        if (!validation.valid) {
            return res.status(400).json({
                message: validation.message
            });
        }

        const { isDefault } = req.body;

        if (
            isDefault !== undefined &&
            typeof isDefault !== 'boolean'
        ) {
            return res.status(400).json({
                message: 'isDefault must be true or false'
            });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        if (user.savedAddresses.length >= 20) {
            return res.status(400).json({
                message: 'You can save a maximum of 20 addresses'
            });
        }

        const makeDefault =
            user.savedAddresses.length === 0 ||
            isDefault === true;

        if (makeDefault) {
            user.savedAddresses.forEach(address => {
                address.isDefault = false;
            });
        }

        user.savedAddresses.push({
            ...validation.data,
            isDefault: makeDefault
        });

        await user.save();

        return res.status(201).json({
            message: 'Address saved successfully',
            addresses: user.savedAddresses
        });

    } catch (error) {
        console.error('Add Address Error:', error);

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: 'Address validation failed'
            });
        }

        return res.status(500).json({
            message: 'Unable to save address'
        });
    }
};
const updateSavedAddress = async (req, res) => {
    try {
        if (!isValidBody(req.body)) {
            return res.status(400).json({
                message: 'Invalid request body'
            });
        }

        if (!mongoose.Types.ObjectId.isValid(req.params.addressId)) {
            return res.status(400).json({
                message: 'Invalid address ID'
            });
        }

        const allowedFields = [
            'fullName',
            'phone',
            'addressLine',
            'city',
            'state',
            'postalCode',
            'country',
            'isDefault'
        ];

        if (Object.keys(req.body).some(
            field => !allowedFields.includes(field)
        )) {
            return res.status(400).json({
                message: 'Request contains unsupported address fields'
            });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        const address = user.savedAddresses.id(
            req.params.addressId
        );

        if (!address) {
            return res.status(404).json({
                message: 'Saved address not found'
            });
        }

        const updatedData = {
            fullName: address.fullName,
            phone: address.phone,
            addressLine: address.addressLine,
            city: address.city,
            state: address.state,
            postalCode: address.postalCode,
            country: address.country
        };

        const fields = [
            'fullName',
            'phone',
            'addressLine',
            'city',
            'state',
            'postalCode',
            'country'
        ];

        for (const field of fields) {
            if (req.body[field] !== undefined) {
                updatedData[field] = req.body[field];
            }
        }

        const validation = validateAddress(updatedData);

        if (!validation.valid) {
            return res.status(400).json({
                message: validation.message
            });
        }

        if (
            req.body.isDefault !== undefined &&
            typeof req.body.isDefault !== 'boolean'
        ) {
            return res.status(400).json({
                message: 'isDefault must be true or false'
            });
        }

        Object.assign(address, validation.data);

        if (req.body.isDefault === true) {
            user.savedAddresses.forEach(item => {
                item.isDefault = false;
            });

            address.isDefault = true;

        } else if (req.body.isDefault === false) {
            address.isDefault = false;

            if (
                user.savedAddresses.length > 0 &&
                !user.savedAddresses.some(item => item.isDefault)
            ) {
                user.savedAddresses[0].isDefault = true;
            }
        }

        await user.save();

        return res.status(200).json({
            message: 'Address updated successfully',
            addresses: user.savedAddresses
        });

    } catch (error) {
        console.error('Update Address Error:', error);

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: 'Address validation failed'
            });
        }

        return res.status(500).json({
            message: 'Unable to update address'
        });
    }
};
const deleteSavedAddress = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.addressId)) {
            return res.status(400).json({
                message: 'Invalid address ID'
            });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        const address = user.savedAddresses.id(
            req.params.addressId
        );

        if (!address) {
            return res.status(404).json({
                message: 'Saved address not found'
            });
        }

        const wasDefault = address.isDefault;

        user.savedAddresses.pull({
            _id: req.params.addressId
        });

        if (
            wasDefault &&
            user.savedAddresses.length > 0
        ) {
            user.savedAddresses[0].isDefault = true;
        }

        await user.save();

        return res.status(200).json({
            message: 'Address deleted successfully',
            addresses: user.savedAddresses
        });

    } catch (error) {
        console.error('Delete Address Error:', error);

        return res.status(500).json({
            message: 'Unable to delete address'
        });
    }
};
module.exports = {
    registerUser,
    loginUser,
    updateProfile,
    getSavedAddresses,
    addSavedAddress,
    updateSavedAddress,
    deleteSavedAddress
};
