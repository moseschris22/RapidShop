const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');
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
if (cleanName.length < 2 || cleanName.length > 50) {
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
        const category = await Category.create({
    name: cleanName,
    description: description?.trim() || ''
});
        res.status(201).json({
            message: 'Category created successfully',
            category
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to create category'
        });
    }
};
const getAllCategories = async (req, res) => {
    try {
        const categories = await Category.find();
        res.status(200).json({
            message: 'Categories retrieved successfully',
            count: categories.length,
            categories
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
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
        res.status(200).json({
            message: 'Category retrieved successfully',
            category
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to retrieve category'
        });
    }
};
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
if (name === undefined && description === undefined) {
    return res.status(400).json({
        message: 'Please provide category details to update'
    });
}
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
    const existingCategory = await Category.findOne({
        name: {
            $regex: `^${name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
            $options: 'i'
        },
        _id: { $ne: id }
    });
    if (existingCategory) {
        return res.status(409).json({
            message: 'Another category already uses this name'
        });
    }

    category.name = name.trim();
}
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
        await category.save();
        res.status(200).json({
            message: 'Category updated successfully',
            category
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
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
        console.error(error);
        res.status(500).json({
            message: 'Failed to delete category'
        });
    }
};
module.exports = {createCategory,getAllCategories,getCategoryById,updateCategory,deleteCategory
};
