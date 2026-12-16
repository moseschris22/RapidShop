
const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');
const cloudinary = require('../config/cloudinary');

// UPLOAD CATEGORY IMAGE TO CLOUDINARY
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

                resolve(result);
            }
        );

        stream.end(fileBuffer);
    });
};

// CREATE CATEGORY
const createCategory = async (req, res) => {
    try {
        const { name, description } = req.body;

        if (
            typeof name !== 'string' ||
            !name.trim()
        ) {
            return res.status(400).json({
                message: 'Please provide a valid category name'
            });
        }

        const cleanName = name.trim();

        if (
            cleanName.length < 2 ||
            cleanName.length > 50
        ) {
            return res.status(400).json({
                message: 'Category name must be between 2 and 50 characters'
            });
        }

        if (
            description !== undefined &&
            (
                typeof description !== 'string' ||
                description.trim().length > 500
            )
        ) {
            return res.status(400).json({
                message: 'Description must be a string with a maximum of 500 characters'
            });
        }

        const existingCategory = await Category.findOne({
            name: {
                $regex: `^${cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
                $options: 'i'
            }
        });

        if (existingCategory) {
            return res.status(409).json({
                message: 'Category already exists'
            });
        }

        // IMAGE IS REQUIRED WHEN CREATING A CATEGORY
        if (!req.file) {
            return res.status(400).json({
                message: 'Please upload a category image'
            });
        }

        // UPLOAD IMAGE TO CLOUDINARY
        const uploadResult = await uploadImageToCloudinary(
            req.file.buffer
        );

        // SAVE CATEGORY DETAILS AND IMAGE URL
        const category = await Category.create({
            name: cleanName,
            description: description?.trim() || '',
            image: uploadResult.secure_url
        });

        res.status(201).json({
            message: 'Category created successfully',
            category
        });

    } catch (error) {
        console.error('Create Category Error:', error);

        res.status(500).json({
            message: 'Failed to create category'
        });
    }
};

// GET ALL CATEGORIES
const getAllCategories = async (req, res) => {
    try {
        const categories = await Category.find();

        res.status(200).json({
            message: 'Categories retrieved successfully',
            count: categories.length,
            categories
        });

    } catch (error) {
        console.error('Get Categories Error:', error);

        res.status(500).json({
            message: 'Failed to retrieve categories'
        });
    }
};

// GET CATEGORY BY ID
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

        res.status(200).json({
            message: 'Category retrieved successfully',
            category
        });

    } catch (error) {
        console.error('Get Category Error:', error);

        res.status(500).json({
            message: 'Failed to retrieve category'
        });
    }
};

// UPDATE CATEGORY
const updateCategory = async (req, res) => {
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

        if (
            name === undefined &&
            description === undefined &&
            !req.file
        ) {
            return res.status(400).json({
                message: 'Please provide category details or an image to update'
            });
        }

        // UPDATE NAME
        if (name !== undefined) {
            if (
                typeof name !== 'string' ||
                name.trim().length < 2 ||
                name.trim().length > 50
            ) {
                return res.status(400).json({
                    message: 'Category name must be between 2 and 50 characters'
                });
            }

            const cleanName = name.trim();

            const existingCategory = await Category.findOne({
                name: {
                    $regex: `^${cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
                    $options: 'i'
                },
                _id: { $ne: id }
            });

            if (existingCategory) {
                return res.status(409).json({
                    message: 'Another category already uses this name'
                });
            }

            category.name = cleanName;
        }

        // UPDATE DESCRIPTION
        if (description !== undefined) {
            if (
                typeof description !== 'string' ||
                description.trim().length > 500
            ) {
                return res.status(400).json({
                    message: 'Description must be a string with a maximum of 500 characters'
                });
            }

            category.description = description.trim();
        }

        // UPDATE IMAGE ONLY WHEN A NEW IMAGE IS UPLOADED
        if (req.file) {
            const uploadResult = await uploadImageToCloudinary(
                req.file.buffer
            );

            category.image = uploadResult.secure_url;
        }

        await category.save();

        res.status(200).json({
            message: 'Category updated successfully',
            category
        });

    } catch (error) {
        console.error('Update Category Error:', error);

        res.status(500).json({
            message: 'Failed to update category'
        });
    }
};

// DELETE CATEGORY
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
            category: id
        });

        if (productsUsingCategory) {
            return res.status(409).json({
                message: 'Cannot delete category because products are using it'
            });
        }

        await Category.findByIdAndDelete(id);

        res.status(200).json({
            message: 'Category deleted successfully'
        });

    } catch (error) {
        console.error('Delete Category Error:', error);

        res.status(500).json({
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
