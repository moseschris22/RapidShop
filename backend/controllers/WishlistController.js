const mongoose = require('mongoose');
const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const addToWishlist = async (req, res) => {
    try {
        const { productId } = req.body;
        const userId = req.user.id;

        if (
            typeof productId !== 'string' ||
            !mongoose.Types.ObjectId.isValid(productId)
        ) {
            return res.status(400).json({
                message: 'Invalid product ID'
            });
        }

        const normalizedProductId = productId.toLowerCase();

        const product = await Product.findById(normalizedProductId);

        if (!product) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }

        const wishlist = await Wishlist.findOneAndUpdate(
            { user: userId },
            {
                $setOnInsert: {
                    user: userId
                },
                $addToSet: {
                    products: product._id
                }
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        );

        return res.status(200).json({
            message: 'Product added to wishlist successfully',
            wishlist
        });

    } catch (error) {
        console.error('ADD TO WISHLIST ERROR:', error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Wishlist already exists. Please try again.'
            });
        }

        if (
            error.name === 'ValidationError' ||
            error.name === 'CastError'
        ) {
            return res.status(400).json({
                message: 'Invalid wishlist data'
            });
        }

        return res.status(500).json({
            message: 'Failed to add product to wishlist'
        });
    }
};

const getWishlist = async (req, res) => {
    try {
        const userId = req.user.id;

        const wishlist = await Wishlist.findOne({
            user: userId
        }).populate({
            path: 'products',
            select: 'name price image images stock category'
        });

        if (!wishlist || !wishlist.products || wishlist.products.length === 0) {
            return res.status(200).json({
                message: 'Your wishlist is empty',
                products: []
            });
        }

        return res.status(200).json({
            message: 'Wishlist retrieved successfully',
            products: wishlist.products
        });

    } catch (error) {
        console.error('GET WISHLIST ERROR:', error);

        return res.status(500).json({
            message: 'Failed to retrieve wishlist'
        });
    }
};

const removeFromWishlist = async (req, res) => {
    try {
        const { productId } = req.params;
        const userId = req.user.id;

        if (
            typeof productId !== 'string' ||
            !mongoose.Types.ObjectId.isValid(productId)
        ) {
            return res.status(400).json({
                message: 'Invalid product ID'
            });
        }

        const normalizedProductId = productId.toLowerCase();

        const wishlist = await Wishlist.findOneAndUpdate(
            {
                user: userId,
                products: normalizedProductId
            },
            {
                $pull: {
                    products: normalizedProductId
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!wishlist) {
            return res.status(404).json({
                message: 'Product not found in wishlist'
            });
        }

        return res.status(200).json({
            message: 'Product removed from wishlist successfully',
            wishlist
        });

    } catch (error) {
        console.error('REMOVE FROM WISHLIST ERROR:', error);

        if (
            error.name === 'ValidationError' ||
            error.name === 'CastError'
        ) {
            return res.status(400).json({
                message: 'Invalid wishlist data'
            });
        }

        return res.status(500).json({
            message: 'Failed to remove product from wishlist'
        });
    }
};

module.exports = {
    addToWishlist,
    getWishlist,
    removeFromWishlist
};
