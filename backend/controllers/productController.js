
const Product = require('../models/Product');
const mongoose = require('mongoose');
const Category = require('../models/Category');
const createProduct = async (req, res) => {
    try {
        const {
            name,
            description,
            price,
            image,
            category,
            stock
        } = req.body;
        if (
    typeof name !== 'string' ||
    typeof description !== 'string' ||
    typeof image !== 'string' ||
    typeof category !== 'string' ||
    price === undefined ||
    stock === undefined
) {
    return res.status(400).json({
        message: 'Please provide valid product details'
    });
}
if (
    !name.trim() ||
    !description.trim() ||
    !image.trim() ||
    name.trim().length < 2 ||
    name.trim().length > 100 ||
    description.trim().length > 2000
) {
    return res.status(400).json({
        message: 'Invalid product name, description or image'
    });
}
if (
    typeof price !== 'number' ||
    !Number.isFinite(price) ||
    price < 0
) {
    return res.status(400).json({
        message: 'Price must be a valid non-negative number'
    });
}

if (!Number.isInteger(stock) || stock < 0) {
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
        const product = await Product.create({
    name: name.trim(),
    description: description.trim(),
    price,
    image: image.trim(),
    category,
    stock
});
        res.status(201).json({
            message: 'Product created successfully',
            product
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Failed to create product'
        });
    }
};
const getAllProducts = async (req, res) => {
    try {
const { search, minPrice, maxPrice, category, sort } = req.query;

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
        typeof minPrice !== 'string' ||
        minPrice.trim() === '' ||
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
        maxPrice.trim() === '' ||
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
        console.error(error);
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
        console.error(error);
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
        }
        const allowedFields = [
            'name',
            'description',
            'price',
            'image',
            'category',
            'stock'
        ];
        const updates = allowedFields.filter(
            field => req.body[field] !== undefined
        );
        if (updates.length === 0) {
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
}

if (req.body.image !== undefined) {
    if (
    typeof req.body.category !== 'string' ||
    !mongoose.Types.ObjectId.isValid(req.body.category)
) {
        return res.status(400).json({
            message: 'Please provide a valid image URL'
        });
    }
}

if (req.body.price !== undefined) {
    if (
        typeof req.body.price !== 'number' ||
        !Number.isFinite(req.body.price) ||
        req.body.price < 0
    ) {
        return res.status(400).json({
            message: 'Price must be a valid non-negative number'
        });
    }
}

if (req.body.stock !== undefined) {
    if (
        !Number.isInteger(req.body.stock) ||
        req.body.stock < 0
    ) {
        return res.status(400).json({
            message: 'Stock must be a non-negative integer'
        });
    }
}
updates.forEach(field => {
    const value = req.body[field];
    product[field] = ['name', 'description', 'image'].includes(field)
        ? value.trim()
        : value;
});
        await product.save();
        res.status(200).json({
            message: 'Product updated successfully',
            product
        });
    } catch (error) {
        console.error(error);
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
        console.error(error);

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
