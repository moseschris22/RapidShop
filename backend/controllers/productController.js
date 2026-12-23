const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const cloudinary = require('../config/cloudinary');
const deleteCloudinaryImages = async (publicIds = []) => {
    const validPublicIds = [
        ...new Set(
            publicIds.filter(
                id => typeof id === 'string' && id.trim()
            )
        )
    ];

    if (validPublicIds.length === 0) {
        return;
    }

    const results = await Promise.allSettled(
        validPublicIds.map(publicId =>
            cloudinary.uploader.destroy(publicId, {
                resource_type: 'image'
            })
        )
    );

    results.forEach((result, index) => {
        if (result.status === 'rejected') {
            console.error(
                'CLOUDINARY CLEANUP FAILED:',
                validPublicIds[index]
            );
        }
    });
};
const uploadImageToCloudinary = (file) => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: 'rapidshop/products',
                resource_type: 'image'
            },
            (error, result) => {
                if (error) {
                    return reject(error);
                }

                if (!result || !result.secure_url || !result.public_id) {
                    return reject(
                        new Error('Cloudinary returned an invalid upload result')
                    );
                }

                resolve({
                    url: result.secure_url,
                    publicId: result.public_id
                });
            }
        );

        uploadStream.on('error', reject);
        uploadStream.end(file.buffer);
    });
};
const uploadImagesToCloudinary = async (files) => {
    const results = await Promise.allSettled(
        files.map(file => uploadImageToCloudinary(file))
    );

    const uploadedImages = results
        .filter(result => result.status === 'fulfilled')
        .map(result => result.value);

    const failedUpload = results.some(
        result => result.status === 'rejected'
    );

    if (failedUpload) {
        await deleteCloudinaryImages(
            uploadedImages.map(image => image.publicId)
        );

        throw new Error('One or more product images failed to upload');
    }

    return uploadedImages;
};
const isValidProductName = (name) => {
    return (
        typeof name === 'string' &&
        name.trim().length >= 3 &&
        name.trim().length <= 100
    );
};
const isValidDescription = (description) => {
    return (
        typeof description === 'string' &&
        description.trim().length >= 10 &&
        description.trim().length <= 2000
    );
};
const createProduct = async (req, res) => {
    let uploadedImages = [];

    try {
        const {
            name,
            description,
            price,
            category,
            stock
        } = req.body;

        const files = req.files || [];

        if (!isValidProductName(name)) {
            return res.status(400).json({
                message: 'Product name must be between 3 and 100 characters'
            });
        }

        if (!isValidDescription(description)) {
            return res.status(400).json({
                message: 'Description must be between 10 and 2000 characters'
            });
        }

        if (
            price === undefined ||
            price === null ||
            typeof price === 'boolean' ||
            (typeof price === 'string' && !price.trim()) ||
            !Number.isFinite(Number(price)) ||
            Number(price) < 0
        ) {
            return res.status(400).json({
                message: 'Please provide a valid product price'
            });
        }

        if (
            stock === undefined ||
            stock === null ||
            typeof stock === 'boolean' ||
            (typeof stock === 'string' && !stock.trim()) ||
            !Number.isInteger(Number(stock)) ||
            Number(stock) < 0
        ) {
            return res.status(400).json({
                message: 'Stock must be a non-negative whole number'
            });
        }

        if (
            typeof category !== 'string' ||
            !mongoose.Types.ObjectId.isValid(category)
        ) {
            return res.status(400).json({
                message: 'Please provide a valid category ID'
            });
        }

        const existingCategory = await Category.findById(category);

        if (!existingCategory) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }

        if (files.length === 0) {
            return res.status(400).json({
                message: 'Please upload at least one product image'
            });
        }

        if (files.length > 5) {
            return res.status(400).json({
                message: 'Maximum 5 product images are allowed'
            });
        }

        uploadedImages = await uploadImagesToCloudinary(files);

        const imageUrls = uploadedImages.map(image => image.url);

        const imagePublicIds = uploadedImages.map(
            image => image.publicId
        );

        const product = await Product.create({
            name: name.trim(),
            description: description.trim(),
            price: Number(price),
            image: imageUrls[0],
            images: imageUrls,
            imagePublicIds,
            category,
            stock: Number(stock)
        });

        return res.status(201).json({
            message: 'Product created successfully',
            product
        });

    } catch (error) {
        console.error('CREATE PRODUCT ERROR:', error.message);

        await deleteCloudinaryImages(
            uploadedImages.map(image => image.publicId)
        );

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Product already exists'
            });
        }

        if (
            error.name === 'ValidationError' ||
            error.name === 'CastError'
        ) {
            return res.status(400).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message: 'Failed to create product'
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

        const filter = {};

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
            if (
                typeof minPrice !== 'string' ||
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
                typeof maxPrice !== 'string' ||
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

        if (minPrice !== undefined || maxPrice !== undefined) {
            filter.price = {};

            if (minPrice !== undefined) {
                filter.price.$gte = Number(minPrice);
            }

            if (maxPrice !== undefined) {
                filter.price.$lte = Number(maxPrice);
            }
        }

        if (category !== undefined) {
            if (
                typeof category !== 'string' ||
                !mongoose.Types.ObjectId.isValid(category)
            ) {
                return res.status(400).json({
                    message: 'Invalid category ID'
                });
            }

            filter.category = category;
        }

        const allowedSortOptions = [
            'price_asc',
            'price_desc',
            'newest',
            'oldest'
        ];

        if (
            sort !== undefined &&
            (
                typeof sort !== 'string' ||
                !allowedSortOptions.includes(sort)
            )
        ) {
            return res.status(400).json({
                message: 'Invalid sort option'
            });
        }

        let sortOption = { createdAt: -1 };

        if (sort === 'price_asc') {
            sortOption = { price: 1 };
        } else if (sort === 'price_desc') {
            sortOption = { price: -1 };
        } else if (sort === 'newest') {
            sortOption = { createdAt: -1 };
        } else if (sort === 'oldest') {
            sortOption = { createdAt: 1 };
        }

        const products = await Product.find(filter)
            .populate('category', 'name')
            .sort(sortOption);

        return res.status(200).json({
            message: 'Products retrieved successfully',
            totalProducts: products.length,
            products
        });

    } catch (error) {
        console.error('GET ALL PRODUCTS ERROR:', error.message);

        return res.status(500).json({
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

        return res.status(200).json({
            message: 'Product retrieved successfully',
            product
        });

    } catch (error) {
        console.error('GET PRODUCT BY ID ERROR:', error.message);

        return res.status(500).json({
            message: 'Failed to retrieve product'
        });
    }
};
const updateProduct = async (req, res) => {
    let uploadedImages = [];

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
            'stock',
            'existingImages'
        ];

        const unexpectedFields = Object.keys(req.body).filter(
            field => !allowedFields.includes(field)
        );

        if (unexpectedFields.length > 0) {
            return res.status(400).json({
                message: 'Unexpected update fields are not allowed',
                fields: unexpectedFields
            });
        }

        const files = req.files || [];

        if (Object.prototype.hasOwnProperty.call(req.body, 'name')) {
            if (!isValidProductName(req.body.name)) {
                return res.status(400).json({
                    message: 'Product name must be between 3 and 100 characters'
                });
            }

            product.name = req.body.name.trim();
        }

        if (Object.prototype.hasOwnProperty.call(req.body, 'description')) {
            if (!isValidDescription(req.body.description)) {
                return res.status(400).json({
                    message: 'Description must be between 10 and 2000 characters'
                });
            }

            product.description = req.body.description.trim();
        }

        if (Object.prototype.hasOwnProperty.call(req.body, 'price')) {
            const price = req.body.price;

            if (
                price === null ||
                typeof price === 'boolean' ||
                (typeof price === 'string' && !price.trim()) ||
                !Number.isFinite(Number(price)) ||
                Number(price) < 0
            ) {
                return res.status(400).json({
                    message: 'Please provide a valid product price'
                });
            }

            product.price = Number(price);
        }

        if (Object.prototype.hasOwnProperty.call(req.body, 'stock')) {
            const stock = req.body.stock;

            if (
                stock === null ||
                typeof stock === 'boolean' ||
                (typeof stock === 'string' && !stock.trim()) ||
                !Number.isInteger(Number(stock)) ||
                Number(stock) < 0
            ) {
                return res.status(400).json({
                    message: 'Stock must be a non-negative whole number'
                });
            }

            product.stock = Number(stock);
        }

        if (Object.prototype.hasOwnProperty.call(req.body, 'category')) {
            const category = req.body.category;

            if (
                typeof category !== 'string' ||
                !mongoose.Types.ObjectId.isValid(category)
            ) {
                return res.status(400).json({
                    message: 'Invalid category ID'
                });
            }

            const existingCategory = await Category.findById(category);

            if (!existingCategory) {
                return res.status(404).json({
                    message: 'Category not found'
                });
            }

            product.category = category;
        }

        let currentImages = Array.isArray(product.images)
            ? [...product.images]
            : [];

        if (currentImages.length === 0 && product.image) {
            currentImages = [product.image];
        }

        const storedPublicIds = Array.isArray(product.imagePublicIds)
            ? [...product.imagePublicIds]
            : [];

        const currentPublicIds = currentImages.map(
            (_, index) => storedPublicIds[index] || ''
        );

        let updatedImages = [...currentImages];
        let updatedPublicIds = [...currentPublicIds];

        if (
            Object.prototype.hasOwnProperty.call(
                req.body,
                'existingImages'
            )
        ) {
            let existingImages = req.body.existingImages;

            if (typeof existingImages === 'string') {
                try {
                    existingImages = JSON.parse(existingImages);
                } catch (error) {
                    return res.status(400).json({
                        message: 'Invalid existingImages format'
                    });
                }
            }

            if (
                !Array.isArray(existingImages) ||
                existingImages.some(
                    image => typeof image !== 'string' || !image.trim()
                )
            ) {
                return res.status(400).json({
                    message: 'Existing images must be a valid array of image URLs'
                });
            }

            if (
                new Set(existingImages).size !== existingImages.length
            ) {
                return res.status(400).json({
                    message: 'Duplicate images are not allowed'
                });
            }

            const invalidImages = existingImages.some(
                image => !currentImages.includes(image)
            );

            if (invalidImages) {
                return res.status(400).json({
                    message: 'One or more images do not belong to this product'
                });
            }

            updatedPublicIds = existingImages.map(image => {
                const originalIndex = currentImages.indexOf(image);

                return currentPublicIds[originalIndex] || '';
            });

            updatedImages = [...existingImages];
        }

        if (updatedImages.length + files.length > 5) {
            return res.status(400).json({
                message: 'Maximum 5 product images are allowed'
            });
        }

        if (files.length > 0) {
            uploadedImages = await uploadImagesToCloudinary(files);

            const newImageUrls = uploadedImages.map(
                image => image.url
            );

            const newPublicIds = uploadedImages.map(
                image => image.publicId
            );

            updatedImages = [
                ...updatedImages,
                ...newImageUrls
            ];

            updatedPublicIds = [
                ...updatedPublicIds,
                ...newPublicIds
            ];
        }

        if (updatedImages.length === 0) {
            return res.status(400).json({
                message: 'A product must have at least one image'
            });
        }

        product.images = updatedImages;
        product.image = updatedImages[0];
        product.imagePublicIds = updatedPublicIds;

        await product.save();

        return res.status(200).json({
            message: 'Product updated successfully',
            product
        });

    } catch (error) {
        console.error('UPDATE PRODUCT ERROR:', error.message);

        await deleteCloudinaryImages(
            uploadedImages.map(image => image.publicId)
        );

        if (
            error.name === 'ValidationError' ||
            error.name === 'CastError'
        ) {
            return res.status(400).json({
                message: error.message
            });
        }

        return res.status(500).json({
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

        const productInOrder = await Order.exists({
            'items.product': product._id
        });

        if (productInOrder) {
            return res.status(409).json({
                message: 'Cannot delete this product because it is associated with existing orders'
            });
        }

        const productInCart = await Cart.exists({
            items: {
                $elemMatch: {
                    product: product._id
                }
            }
        });

        if (productInCart) {
            return res.status(409).json({
                message: 'Cannot delete this product because it is present in customer carts'
            });
        }

        await Product.findByIdAndDelete(id);

        return res.status(200).json({
            message: 'Product deleted successfully'
        });

    } catch (error) {
        console.error('DELETE PRODUCT ERROR:', error.message);

        return res.status(500).json({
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
