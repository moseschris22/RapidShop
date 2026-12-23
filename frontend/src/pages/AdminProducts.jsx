import { useEffect, useState } from 'react';
import '../styles/AdminProducts.css';
import { API_BASE_URL } from '../services/api';
const PRODUCTS_API = `${API_BASE_URL}/products`;
const CATEGORIES_API = `${API_BASE_URL}/categories`;
const LOW_STOCK_THRESHOLD = 5;
const emptyForm = {
  name: '',
  description: '',
  price: '',
  category: '',
  stock: '',
  images: [],
};
function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [existingImages, setExistingImages] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const getToken = () =>
    localStorage.getItem('rapidshop_token') ||
    sessionStorage.getItem('rapidshop_token');
  const getHeaders = () => {
    const token = getToken();
    if (!token) {
      throw new Error('Please log in with your admin account.');
    }
    return { Authorization: `Bearer ${token}` };
  };
  const fetchProducts = async () => {
    const response = await fetch(PRODUCTS_API);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Unable to load products.');
    }
    setProducts(Array.isArray(data) ? data : data.products || []);
  };
  const fetchCategories = async () => {
    const response = await fetch(CATEGORIES_API, {
      headers: getHeaders(),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Unable to load categories.');
    }

    setCategories(
      Array.isArray(data) ? data : data.categories || []
    );
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        setError('');

        await Promise.all([
          fetchProducts(),
          fetchCategories(),
        ]);
      } catch (err) {
        setError(err.message || 'Unable to load admin products.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);
  useEffect(() => {
    const urls = form.images.map((image) =>
      URL.createObjectURL(image)
    );

    setPreviewUrls(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [form.images]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleImageChange = (event) => {
    const selectedFiles = Array.from(
      event.target.files || []
    );

    if (
      existingImages.length +
      form.images.length +
      selectedFiles.length > 5
    ) {
      setError(
        'You can upload a maximum of 5 images per product.'
      );

      event.target.value = '';
      return;
    }

    const validFiles = selectedFiles.filter((file) =>
      file.type.startsWith('image/')
    );

    if (validFiles.length !== selectedFiles.length) {
      setError('Please select only image files.');
      event.target.value = '';
      return;
    }

    if (
      validFiles.some(
        (file) => file.size > 5 * 1024 * 1024
      )
    ) {
      setError('Each image must be smaller than 5 MB.');
      event.target.value = '';
      return;
    }

    setError('');

    setForm((previous) => ({
      ...previous,
      images: [...previous.images, ...validFiles],
    }));

    event.target.value = '';
  };

  const removeNewImage = (index) => {
    setForm((previous) => ({
      ...previous,
      images: previous.images.filter(
        (_, i) => i !== index
      ),
    }));
  };

  const removeExistingImage = (index) => {
    setExistingImages((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  const resetForm = () => {
    setForm({ ...emptyForm, images: [] });
    setEditingId(null);
    setExistingImages([]);
    setError('');

    const fileInput = document.getElementById(
      'admin-product-images'
    );

    if (fileInput) {
      fileInput.value = '';
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError('');
    setMessage('');

    if (
      !form.name.trim() ||
      !form.description.trim()
    ) {
      setError(
        'Please enter the product name and description.'
      );
      return;
    }

    if (
      form.name.trim().length < 2 ||
      form.name.trim().length > 100
    ) {
      setError(
        'Product name must be between 2 and 100 characters.'
      );
      return;
    }

    if (form.description.trim().length > 2000) {
      setError(
        'Product description cannot exceed 2000 characters.'
      );
      return;
    }

    if (!form.category) {
      setError('Please select a category.');
      return;
    }

    if (!editingId && form.images.length === 0) {
      setError(
        'Please select at least one product image.'
      );
      return;
    }

    const productPrice = Number(form.price);

    if (
      form.price === '' ||
      !Number.isFinite(productPrice) ||
      productPrice <= 0
    ) {
      setError('Please enter a valid product price.');
      return;
    }

    if (
      form.stock === '' ||
      !Number.isInteger(Number(form.stock)) ||
      Number(form.stock) < 0
    ) {
      setError(
        'Stock must be a whole number greater than or equal to zero.'
      );
      return;
    }

    if (
      existingImages.length + form.images.length > 5
    ) {
      setError(
        'A product can have a maximum of 5 images.'
      );
      return;
    }

    if (
      editingId &&
      existingImages.length + form.images.length === 0
    ) {
      setError(
        'A product must have at least one image.'
      );
      return;
    }

    try {
      setSaving(true);

      const productData = new FormData();

      productData.append('name', form.name.trim());
      productData.append(
        'description',
        form.description.trim()
      );
      productData.append('price', form.price);
      productData.append('category', form.category);
      productData.append('stock', form.stock);

      if (editingId) {
        productData.append(
          'existingImages',
          JSON.stringify(existingImages)
        );
      }

      form.images.forEach((image) => {
        productData.append('images', image);
      });

      const url = editingId
        ? `${PRODUCTS_API}/${editingId}`
        : PRODUCTS_API;

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: getHeaders(),
        body: productData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to save product.'
        );
      }

      setMessage(
        editingId
          ? 'Product updated successfully!'
          : 'Product added successfully!'
      );

      resetForm();

      await fetchProducts();

    } catch (err) {
      setError(
        err.message || 'Something went wrong.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (product) => {
    setError('');
    setMessage('');

    const images =
      product.images?.length > 0
        ? [...product.images]
        : product.image
          ? [product.image]
          : [];

    setEditingId(product._id);
    setExistingImages(images);

    setForm({
      name: product.name || '',
      description: product.description || '',
      price: product.price ?? '',
      category:
        typeof product.category === 'object'
          ? product.category?._id || ''
          : product.category || '',
      stock: product.stock ?? '',
      images: [],
    });

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const handleDelete = async (productId) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this product?'
    );

    if (!confirmed) return;

    try {
      setError('');
      setMessage('');

      const response = await fetch(
        `${PRODUCTS_API}/${productId}`,
        {
          method: 'DELETE',
          headers: getHeaders(),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to delete product.'
        );
      }

      setMessage('Product deleted successfully!');

      setProducts((previous) =>
        previous.filter(
          (product) => product._id !== productId
        )
      );

      if (editingId === productId) {
        resetForm();
      }

    } catch (err) {
      setError(
        err.message || 'Unable to delete product.'
      );
    }
  };

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString('en-IN')}`;

  const getStockStatus = (stock) => {
    const quantity = Number(stock || 0);

    if (quantity === 0) {
      return {
        label: 'Out of Stock',
        className: 'out-of-stock',
      };
    }

    if (quantity <= LOW_STOCK_THRESHOLD) {
      return {
        label: 'Low Stock',
        className: 'low-stock',
      };
    }

    return {
      label: 'In Stock',
      className: 'in-stock',
    };
  };

  if (loading) {
    return (
      <div className="admin-products-message">
        Loading products...
      </div>
    );
  }

  return (
    <div className="admin-products-page">

      <div className="admin-products-header">
        <div>
          <h1>Manage Products</h1>
          <p>
            Add, edit and delete products in your store.
          </p>
        </div>

        <span className="admin-product-count">
          {products.length} Products
        </span>
      </div>

      {error && (
        <div className="admin-product-alert error">
          {error}
        </div>
      )}

      {message && (
        <div className="admin-product-alert success">
          {message}
        </div>
      )}

      <section className="admin-product-form-card">

        <h2>
          {editingId ? 'Edit Product' : 'Add New Product'}
        </h2>

        <form
          onSubmit={handleSubmit}
          className="admin-product-form"
        >

          <div className="admin-form-field">
            <label htmlFor="admin-product-name">
              Product Name
            </label>

            <input
              id="admin-product-name"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter product name"
              required
            />
          </div>

          <div className="admin-form-field">
            <label htmlFor="admin-product-category">
              Category
            </label>

            <select
              id="admin-product-category"
              name="category"
              value={form.category}
              onChange={handleChange}
              required
            >
              <option value="">
                Select category
              </option>

              {categories.map((category) => (
                <option
                  key={category._id}
                  value={category._id}
                >
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="admin-form-field">
            <label htmlFor="admin-product-price">
              Price (₹)
            </label>

            <input
              id="admin-product-price"
              type="number"
              name="price"
              min="0.01"
              step="0.01"
              value={form.price}
              onChange={handleChange}
              placeholder="Enter price"
              required
            />
          </div>

          <div className="admin-form-field">
            <label htmlFor="admin-product-stock">
              Stock Quantity
            </label>

            <input
              id="admin-product-stock"
              type="number"
              name="stock"
              min="0"
              step="1"
              value={form.stock}
              onChange={handleChange}
              placeholder="Enter stock"
              required
            />
          </div>

          <div className="admin-form-field admin-form-full">
            <label htmlFor="admin-product-description">
              Description
            </label>

            <textarea
              id="admin-product-description"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Enter product description"
              rows="4"
              required
            />
          </div>

          <div className="admin-form-field admin-form-full">

            <label htmlFor="admin-product-images">
              Product Images (Maximum 5)
            </label>

            <input
              id="admin-product-images"
              type="file"
              name="images"
              accept="image/*"
              multiple
              onChange={handleImageChange}
              required={
                !editingId && form.images.length === 0
              }
            />

            <small>
              Select up to 5 images. Each image must be
              below 5 MB.
              {editingId &&
                ' New images will be added to the existing images.'}
            </small>

            {existingImages.length > 0 && (
              <div className="admin-image-preview-section">

                <p>Existing Images</p>

                <div className="admin-image-preview-list">

                  {existingImages.map((image, index) => (
                    <div
                      className="admin-image-preview"
                      key={`${image}-${index}`}
                    >

                      <img
                        src={image}
                        alt={`Existing product ${index + 1}`}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          removeExistingImage(index)
                        }
                        aria-label="Remove existing image"
                      >
                        ×
                      </button>

                    </div>
                  ))}

                </div>
              </div>
            )}

            {form.images.length > 0 && (
              <div className="admin-image-preview-section">

                <p>New Images</p>

                <div className="admin-image-preview-list">

                  {form.images.map((image, index) => (
                    <div
                      className="admin-image-preview"
                      key={`${image.name}-${index}`}
                    >

                      <img
                        src={previewUrls[index]}
                        alt={`New product ${index + 1}`}
                      />

                      <button
                        type="button"
                        onClick={() => removeNewImage(index)}
                        aria-label="Remove selected image"
                      >
                        ×
                      </button>

                    </div>
                  ))}

                </div>
              </div>
            )}

            <small>
              Selected: {existingImages.length + form.images.length}/5 images
            </small>

          </div>

          <div className="admin-product-form-actions admin-form-full">

            <button
              type="submit"
              disabled={saving}
            >
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Product'
                  : 'Add Product'}
            </button>

            {editingId && (
              <button
                type="button"
                className="admin-cancel-button"
                onClick={resetForm}
              >
                Cancel Edit
              </button>
            )}

          </div>

        </form>
      </section>

      <section className="admin-product-list-card">

        <h2>All Products</h2>

        {products.length === 0 ? (
          <p className="admin-products-empty">
            No products found.
          </p>
        ) : (

          <div className="admin-product-table-wrapper">

            <table className="admin-product-table">

              <thead>
                <tr>
                  <th>Image</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {products.map((product) => {
                  const stockStatus = getStockStatus(product.stock);

                  return (
                    <tr key={product._id}>

                      <td>
                        <img
                          className="admin-product-thumbnail"
                          src={
                            product.images?.[0] ||
                            product.image ||
                            'https://placehold.co/70x70?text=No+Image'
                          }
                          alt={product.name}
                        />
                      </td>

                      <td>{product.name}</td>

                      <td>
                        {typeof product.category === 'object'
                          ? product.category?.name || 'N/A'
                          : categories.find(
                              (category) =>
                                category._id === product.category
                            )?.name || 'N/A'}
                      </td>

                      <td>
                        {formatPrice(product.price)}
                      </td>

                      <td>
                        <div className="admin-stock-info">
                          <strong>
                            {Number(product.stock || 0)}
                          </strong>

                          <span
                            className={`admin-stock-badge ${stockStatus.className}`}
                          >
                            {stockStatus.label}
                          </span>
                        </div>
                      </td>

                      <td>
                        <div className="admin-product-actions">

                          <button
                            type="button"
                            className="admin-edit-button"
                            onClick={() => handleEdit(product)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="admin-delete-button"
                            onClick={() =>
                              handleDelete(product._id)
                            }
                          >
                            Delete
                          </button>

                        </div>
                      </td>

                    </tr>
                  );
                })}

              </tbody>
            </table>

          </div>
        )}

      </section>

    </div>
  );
}
export default AdminProducts;
