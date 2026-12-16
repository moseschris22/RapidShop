const Product = require('../models/Product');
const mongoose = require('mongoose');
const Category = require('../models/Category');
const cloudinary = require('../config/cloudinary');
const uploadImageToCloudinary = (fileBuffer) => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: 'rapidshop/products',
                resource_type: 'image'
            },
            (error, result) => {
                if (error) {
                    return reject(error);
                }

                resolve(result);
            }
        );
        stream.end(fileBuffer);
    });
};
const createProduct = async (req, res) => {
    try {
        console.log('CREATE PRODUCT CONTROLLER REACHED');
console.log('BODY:', req.body);
console.log('FILE:', req.file);
        const {
            name,
            description,
            price,
            category,
            stock
        } = req.body;
        if (
            typeof name !== 'string' ||
            typeof description !== 'string' ||
            typeof category !== 'string' ||
            price === undefined ||
            stock === undefined ||
            !req.file
        ) {
            return res.status(400).json({
                message: 'Please provide all product details and an image'
            });
        }
        if (
            !name.trim() ||
            !description.trim() ||
            name.trim().length < 2 ||
            name.trim().length > 100 ||
            description.trim().length > 2000
        ) {
            return res.status(400).json({
                message: 'Invalid product name or description'
            });
        }
        const productPrice = Number(price);
        const productStock = Number(stock);
        if (
            price === '' ||
            !Number.isFinite(productPrice) ||
            productPrice < 0
        ) {
            return res.status(400).json({
                message: 'Price must be a valid non-negative number'
            });
        }
        if (
            stock === '' ||
            !Number.isInteger(productStock) ||
            productStock < 0
        ) {
            return res.status(400).json({
                message: 'Stock must be a non-negative integer'
            });
        }
        if (!mongoose.Types.ObjectId.isValid(category)) {
            return res.status(400).json({
                message: 'Invalid category ID'
            });
        }
        const categoryExists = await Category.exists({
            _id: category
        });
        if (!categoryExists) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }
        const uploadResult = await uploadImageToCloudinary(
            req.file.buffer
        );
        const product = await Product.create({
            name: name.trim(),
            description: description.trim(),
            price: productPrice,
            image: uploadResult.secure_url,
            category,
            stock: productStock
        });
        res.status(201).json({
            message: 'Product created successfully',
            product
        });
    } catch (error) {
        console.error('Create Product Error:', error);

        res.status(500).json({
            message: 'Failed to create product',
                error: error.message

        });
    }
};
const getAllProducts = async (req, res) => {
    try {
        const {
            search,
            minPrice,
            maxPrice,
            category,
            sort
        } = req.query;
        if (search !== undefined) {
            if (
                typeof search !== 'string' ||
                !search.trim() ||
                search.trim().length > 100
            ) {
                return res.status(400).json({
                    message: 'Invalid search value'
                });
            }
        }
        if (minPrice !== undefined) {
            if (
                !minPrice.trim() ||
                !Number.isFinite(Number(minPrice)) ||
                Number(minPrice) < 0
            ) {
                return res.status(400).json({
                    message: 'Invalid minimum price'
                });
            }
        }
        if (maxPrice !== undefined) {
            if (
                !maxPrice.trim() ||
                !Number.isFinite(Number(maxPrice)) ||
                Number(maxPrice) < 0
            ) {
                return res.status(400).json({
                    message: 'Invalid maximum price'
                });
            }
        }
        if (
            minPrice !== undefined &&
            maxPrice !== undefined &&
            Number(minPrice) > Number(maxPrice)
        ) {
            return res.status(400).json({
                message: 'Minimum price cannot exceed maximum price'
            });
        }
        if (
            category !== undefined &&
            (
                typeof category !== 'string' ||
                !mongoose.Types.ObjectId.isValid(category)
            )
        ) {
            return res.status(400).json({
                message: 'Invalid category ID'
            });
        }
        const allowedSortOptions = [
            'price_asc',
            'price_desc',
            'newest',
            'oldest'
        ];
      if (
            sort !== undefined &&
            !allowedSortOptions.includes(sort)
        ) {
            return res.status(400).json({
                message: 'Invalid sorting option'
            });
        }

        let filter = {};
        if (search) {
            const safeSearch = search.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                '\\$&'
            );
            filter.name = {
                $regex: safeSearch,
                $options: 'i'
            };
        }
        if (minPrice !== undefined) {
            filter.price = {
                ...filter.price,
                $gte: Number(minPrice)
            };
        }
        if (maxPrice !== undefined) {
            filter.price = {
                ...filter.price,
                $lte: Number(maxPrice)
            };
        }
        if (category) {
            filter.category = category;
        }
        let sortOption = {};
        if (sort === 'price_asc') {
            sortOption.price = 1;
        } else if (sort === 'price_desc') {
            sortOption.price = -1;
        } else if (sort === 'newest') {
            sortOption.createdAt = -1;
        } else if (sort === 'oldest') {
            sortOption.createdAt = 1;
        }
        const products = await Product.find(filter)
            .populate('category', 'name')
            .sort(sortOption);
        res.status(200).json({
            message: 'Products retrieved successfully',
            count: products.length,
            products
        });
    } catch (error) {
        console.error('Get Products Error:', error);
        res.status(500).json({
            message: 'Failed to retrieve products'
        });
    }
};
const getProductById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid product ID'
            });
        }
        const product = await Product.findById(id)
            .populate('category', 'name');

        if (!product) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }
        res.status(200).json({
            message: 'Product retrieved successfully',
            product
        });
    } catch (error) {
        console.error('Get Product Error:', error);

        res.status(500).json({
            message: 'Failed to retrieve product'
        });
    }
};
const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid product ID'
            });
        }
        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }
        const allowedFields = [
            'name',
            'description',
            'price',
            'category',
            'stock'
        ];
        const updates = allowedFields.filter(
            field => req.body[field] !== undefined
        );
        if (updates.length === 0 && !req.file) {
            return res.status(400).json({
                message: 'Please provide at least one field to update'
            });
        }
        if (req.body.name !== undefined) {
            if (
                typeof req.body.name !== 'string' ||
                req.body.name.trim().length < 2 ||
                req.body.name.trim().length > 100
            ) {
                return res.status(400).json({
                    message: 'Product name must be between 2 and 100 characters'
                });
            }
            product.name = req.body.name.trim();
        }
        if (req.body.description !== undefined) {
            if (
                typeof req.body.description !== 'string' ||
                !req.body.description.trim() ||
                req.body.description.trim().length > 2000
            ) {
                return res.status(400).json({
                    message: 'Invalid product description'
                });
            }

            product.description = req.body.description.trim();
        }
        if (req.body.price !== undefined) {
            const newPrice = Number(req.body.price);

            if (
                req.body.price === '' ||
                !Number.isFinite(newPrice) ||
                newPrice < 0
            ) {
                return res.status(400).json({
                    message: 'Price must be a valid non-negative number'
                });
            }

            product.price = newPrice;
        }
        if (req.body.stock !== undefined) {
            const newStock = Number(req.body.stock);

            if (
                req.body.stock === '' ||
                !Number.isInteger(newStock) ||
                newStock < 0
            ) {
                return res.status(400).json({
                    message: 'Stock must be a non-negative integer'
                });
            }

            product.stock = newStock;
        }
        if (req.body.category !== undefined) {
            if (!mongoose.Types.ObjectId.isValid(req.body.category)) {
                return res.status(400).json({
                    message: 'Invalid category ID'
                });
            }
            const categoryExists = await Category.exists({
                _id: req.body.category
            });
            if (!categoryExists) {
                return res.status(404).json({
                    message: 'Category not found'
                });
            }

            product.category = req.body.category;
        }
        if (req.file) {
            const uploadResult = await uploadImageToCloudinary(
                req.file.buffer
            );

            product.image = uploadResult.secure_url;
        }
        await product.save();
        res.status(200).json({
            message: 'Product updated successfully',
            product
        });
    } catch (error) {
        console.error('Update Product Error:', error);

        res.status(500).json({
            message: 'Failed to update product'
        });
    }
};
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid product ID'
            });
        }
        const product = await Product.findById(id);
        if (!product) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }
        await Product.findByIdAndDelete(id);

        res.status(200).json({
            message: 'Product deleted successfully'
        });
    } catch (error) {
        console.error('Delete Product Error:', error);

        res.status(500).json({
            message: 'Failed to delete product'
        });
    }
};
module.exports = {
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct
};
