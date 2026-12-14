const Cart = require('../models/Cart');
const Product = require('../models/Product');
const mongoose = require('mongoose');
const addToCart = async (req, res) => {
    try {
        const { productId, quantity } = req.body;
        console.log('Request Body:', req.body);
console.log('Quantity:', quantity);
console.log('Quantity Type:', typeof quantity);
        if (
    typeof productId !== 'string' ||
    !mongoose.Types.ObjectId.isValid(productId)
) {
    return res.status(400).json({
        message: 'Invalid product ID'
    });
}
        if (!Number.isInteger(quantity) || quantity < 1) {
            return res.status(400).json({
                message: 'Quantity must be a positive integer'
            });
        }
const product = await Product.findById(productId);
if (!product) {
    return res.status(404).json({
        message: 'Product not found'
    });
}
let cart = await Cart.findOne({
    user: req.user.id
});
if (!cart) {
    cart = await Cart.create({
        user: req.user.id,
        items: []
    });
}
const existingItem = cart.items.find(
    item => item.product.toString() === productId
);
const currentQuantity = existingItem
    ? existingItem.quantity
    : 0;
if (currentQuantity + quantity > product.stock) {
    return res.status(400).json({
        message: 'Insufficient product stock'
    });
}
if (existingItem) {
    existingItem.quantity += quantity;
} else {
    cart.items.push({
        product: productId,
        quantity: quantity
    });
}
await cart.save();
res.status(200).json({
    message: 'Product added to cart successfully',
    cart
});
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to add product to cart'
        });
    }
};
const getCart = async (req, res) => {
    try {
        const cart = await Cart.findOne({
            user: req.user.id
        }).populate('items.product');
        if (!cart || cart.items.length === 0) {
    return res.status(200).json({
        message: 'Your cart is empty',
        cart: []
    });
}
        let totalAmount = 0;
        const items = cart.items.map(item => {
            const subtotal = item.product.price * item.quantity;
            totalAmount += subtotal;
            return {
                product: item.product,
                quantity: item.quantity,
                subtotal
            };
        });
        res.status(200).json({
            message: 'Cart retrieved successfully',
            items,
            totalAmount
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to retrieve cart'
        });
    }
};
const updateCartQuantity = async (req, res) => {
    try {
        const { productId, quantity } = req.body;
        if (
    typeof productId !== 'string' ||
    !mongoose.Types.ObjectId.isValid(productId)
) {
    return res.status(400).json({
        message: 'Invalid product ID'
    });
}

if (!Number.isInteger(quantity) || quantity < 1) {
    return res.status(400).json({
        message: 'Quantity must be a positive integer'
    });
}
        const cart = await Cart.findOne({
            user: req.user.id
        });
        if (!cart) {
            return res.status(404).json({
                message: 'Cart not found'
            });
        }
        const cartItem = cart.items.find(
            item => item.product.toString() === productId
        );
        if (!cartItem) {
            return res.status(404).json({
                message: 'Product not found in cart'
            });
        }
        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }
        if (quantity > product.stock) {
            return res.status(400).json({
                message: 'Insufficient product stock'
            });
        }
        cartItem.quantity = quantity;
        await cart.save();
        res.status(200).json({
            message: 'Cart quantity updated successfully',
            cart
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to update cart quantity'
        });
    }
};
const removeFromCart = async (req, res) => {
    try {
        const { productId } = req.body;
    if (
    typeof productId !== 'string' ||
    !mongoose.Types.ObjectId.isValid(productId)
) {
    return res.status(400).json({
        message: 'Invalid product ID'
    });
}
    const cart = await Cart.findOne({
            user: req.user.id
        });
        if (!cart) {
            return res.status(404).json({
                message: 'Cart not found'
            });
        }
        const itemExists = cart.items.some(
            item => item.product.toString() === productId
        );
        if (!itemExists) {
            return res.status(404).json({
                message: 'Product not found in cart'
            });
        }
        cart.items = cart.items.filter(
            item => item.product.toString() !== productId
        );
        await cart.save();
        res.status(200).json({
            message: 'Product removed from cart successfully',
            cart
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Failed to remove product from cart'
        });
    }
};
module.exports = {
    addToCart,
    getCart,
    updateCartQuantity,
    removeFromCart
};