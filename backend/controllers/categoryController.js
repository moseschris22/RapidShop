const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');
const cloudinary = require('../config/cloudinary');
const uploadImageToCloudinary = (fileBuffer) => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: 'rapidshop/categories',
                resource_type: 'image'
            },
            (error, result) => {
                if (error) {
                    return reject(error);
                }

                if (!result || !result.secure_url) {
                    return reject(
                        new Error('Cloudinary image upload failed')
                    );
                }

                resolve(result);
            }
        );

        stream.end(fileBuffer);
    });
};
const isValidCategoryName = (name) => {
    return (
        typeof name === 'string' &&
        name.trim().length >= 3 &&
        name.trim().length <= 100
    );
};
const findDuplicateCategory = async (name, excludeId = null) => {
    const filter = {
        name: {
            $regex: `^${name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
            $options: 'i'
        }
    };

    if (excludeId) {
        filter._id = { $ne: excludeId };
    }

    return Category.findOne(filter);
};

const createCategory = async (req, res) => {
    try {
        const { name, description } = req.body;

        if (!isValidCategoryName(name)) {
            return res.status(400).json({
                message: 'Category name must be between 3 and 100 characters'
            });
        }

        if (
            description !== undefined &&
            (
                typeof description !== 'string' ||
                description.trim().length > 1000
            )
        ) {
            return res.status(400).json({
                message: 'Description must be a string with a maximum of 1000 characters'
            });
        }

        const cleanName = name.trim().toLowerCase();

        const existingCategory = await findDuplicateCategory(cleanName);

        if (existingCategory) {
            return res.status(409).json({
                message: 'Category already exists'
            });
        }

        if (!req.file) {
            return res.status(400).json({
                message: 'Please upload a category image'
            });
        }

        const uploadResult = await uploadImageToCloudinary(
            req.file.buffer
        );

        try {
            const category = await Category.create({
                name: cleanName,
                description: description?.trim() || '',
                image: uploadResult.secure_url
            });

            return res.status(201).json({
                message: 'Category created successfully',
                category
            });

        } catch (databaseError) {

            await cloudinary.uploader.destroy(
                uploadResult.public_id
            ).catch(cleanupError => {
                console.error(
                    'Cloudinary Cleanup Error:',
                    cleanupError.message
                );
            });

            throw databaseError;
        }

    } catch (error) {
        console.error('Create Category Error:', error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Category already exists'
            });
        }

        return res.status(500).json({
            message: 'Failed to create category'
        });
    }
};
const getAllCategories = async (req, res) => {
    try {
        const categories = await Category.find()
            .sort({ name: 1 });

        return res.status(200).json({
            message: 'Categories retrieved successfully',
            count: categories.length,
            categories
        });

    } catch (error) {
        console.error('Get Categories Error:', error);

        return res.status(500).json({
            message: 'Failed to retrieve categories'
        });
    }
};
const getCategoryById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid category ID'
            });
        }

        const category = await Category.findById(id);

        if (!category) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }

        return res.status(200).json({
            message: 'Category retrieved successfully',
            category
        });

    } catch (error) {
        console.error('Get Category Error:', error);

        return res.status(500).json({
            message: 'Failed to retrieve category'
        });
    }
};

const updateCategory = async (req, res) => {
    let uploadedImage = null;

    try {
        const { id } = req.params;
        const { name, description } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid category ID'
            });
        }

        const category = await Category.findById(id);

        if (!category) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }

        const allowedFields = ['name', 'description'];

        const invalidFields = Object.keys(req.body).filter(
            field =>
                !allowedFields.includes(field) &&
                field !== 'existingImage'
        );

        if (invalidFields.length > 0) {
            return res.status(400).json({
                message: 'Invalid category update fields'
            });
        }

        if (
            name === undefined &&
            description === undefined &&
            !req.file
        ) {
            return res.status(400).json({
                message: 'Please provide category details or an image to update'
            });
        }

        if (name !== undefined) {
            if (!isValidCategoryName(name)) {
                return res.status(400).json({
                    message: 'Category name must be between 3 and 100 characters'
                });
            }

            const cleanName = name.trim().toLowerCase();

            const existingCategory = await findDuplicateCategory(
                cleanName,
                id
            );

            if (existingCategory) {
                return res.status(409).json({
                    message: 'Another category already uses this name'
                });
            }

            category.name = cleanName;
        }

        if (description !== undefined) {
            if (
                typeof description !== 'string' ||
                description.trim().length > 1000
            ) {
                return res.status(400).json({
                    message: 'Description must be a string with a maximum of 1000 characters'
                });
            }

            category.description = description.trim();
        }

        if (req.file) {
            uploadedImage = await uploadImageToCloudinary(
                req.file.buffer
            );

            category.image = uploadedImage.secure_url;
        }

        await category.save();

        if (uploadedImage && category.image) {
        }

        return res.status(200).json({
            message: 'Category updated successfully',
            category
        });

    } catch (error) {
        console.error('Update Category Error:', error);

        if (uploadedImage && uploadedImage.public_id) {
            await cloudinary.uploader.destroy(
                uploadedImage.public_id
            ).catch(cleanupError => {
                console.error(
                    'Cloudinary Cleanup Error:',
                    cleanupError.message
                );
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Another category already uses this name'
            });
        }

        return res.status(500).json({
            message: 'Failed to update category'
        });
    }
};
const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid category ID'
            });
        }

        const category = await Category.findById(id);

        if (!category) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }

        const productsUsingCategory = await Product.exists({
            category: category._id
        });

        if (productsUsingCategory) {
            return res.status(409).json({
                message: 'Cannot delete category because products are using it'
            });
        }

        await Category.findByIdAndDelete(id);

        return res.status(200).json({
            message: 'Category deleted successfully'
        });

    } catch (error) {
        console.error('Delete Category Error:', error);

        return res.status(500).json({
            message: 'Failed to delete category'
        });
    }
};
module.exports = {
    createCategory,
    getAllCategories,
    getCategoryById,
    updateCategory,
    deleteCategory
};
