
import { useEffect, useState } from 'react';
import '../styles/AdminProducts.css';

const PRODUCTS_API = 'http://localhost:3000/api/products';
const CATEGORIES_API = 'http://localhost:3000/api/categories';

const emptyForm = {
  name: '',
  description: '',
  price: '',
  category: '',
  stock: '',
  image: null,
};

function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const getToken = () =>
    localStorage.getItem('rapidshop_token') ||
    sessionStorage.getItem('rapidshop_token');

  const getHeaders = () => {
    const token = getToken();
    if (!token) throw new Error('Please log in with your admin account.');
    return { Authorization: `Bearer ${token}` };
  };

  const fetchProducts = async () => {
    const response = await fetch(PRODUCTS_API);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Unable to load products.');
    }

    setProducts(
      Array.isArray(data) ? data : data.products || []
    );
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
        await Promise.all([fetchProducts(), fetchCategories()]);
      } catch (err) {
        setError(err.message || 'Unable to load admin products.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const handleChange = (event) => {
    const { name, value, files } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: name === 'image' ? files[0] || null : value,
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);

    const fileInput = document.getElementById('admin-product-image');
    if (fileInput) fileInput.value = '';
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!form.name.trim() || !form.description.trim()) {
      setError('Please enter the product name and description.');
      return;
    }

    if (!form.category) {
      setError('Please select a category.');
      return;
    }

    if (!editingId && !form.image) {
      setError('Please select a product image.');
      return;
    }

    if (Number(form.price) <= 0 || form.price === '') {
      setError('Please enter a valid product price.');
      return;
    }

    if (
      form.stock === '' ||
      !Number.isInteger(Number(form.stock)) ||
      Number(form.stock) < 0
    ) {
      setError('Stock must be a whole number greater than or equal to zero.');
      return;
    }

    try {
      setSaving(true);

      const productData = new FormData();
      productData.append('name', form.name.trim());
      productData.append('description', form.description.trim());
      productData.append('price', form.price);
      productData.append('category', form.category);
      productData.append('stock', form.stock);

      if (form.image) {
        productData.append('image', form.image);
      }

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
        throw new Error(data.message || 'Unable to save product.');
      }

      setMessage(
        editingId
          ? 'Product updated successfully!'
          : 'Product added successfully!'
      );

      resetForm();
      await fetchProducts();
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (product) => {
    setError('');
    setMessage('');
    setEditingId(product._id);

    setForm({
      name: product.name || '',
      description: product.description || '',
      price: product.price ?? '',
      category:
        typeof product.category === 'object'
          ? product.category?._id || ''
          : product.category || '',
      stock: product.stock ?? '',
      image: null,
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (productId) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this product?'
    );

    if (!confirmed) return;

    try {
      setError('');
      setMessage('');

      const response = await fetch(`${PRODUCTS_API}/${productId}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete product.');
      }

      setMessage('Product deleted successfully!');
      setProducts((previous) =>
        previous.filter((product) => product._id !== productId)
      );

      if (editingId === productId) resetForm();
    } catch (err) {
      setError(err.message || 'Unable to delete product.');
    }
  };

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString('en-IN')}`;

  if (loading) {
    return <div className="admin-products-message">Loading products...</div>;
  }

  return (
    <div className="admin-products-page">
      <div className="admin-products-header">
        <div>
          <h1>Manage Products</h1>
          <p>Add, edit and delete products in your store.</p>
        </div>
        <span className="admin-product-count">
          {products.length} Products
        </span>
      </div>

      {error && <div className="admin-product-alert error">{error}</div>}
      {message && <div className="admin-product-alert success">{message}</div>}

      <section className="admin-product-form-card">
        <h2>{editingId ? 'Edit Product' : 'Add New Product'}</h2>

        <form onSubmit={handleSubmit} className="admin-product-form">
          <div className="admin-form-field">
            <label htmlFor="admin-product-name">Product Name</label>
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
            <label htmlFor="admin-product-category">Category</label>
            <select
              id="admin-product-category"
              name="category"
              value={form.category}
              onChange={handleChange}
              required
            >
              <option value="">Select category</option>
              {categories.map((category) => (
                <option key={category._id} value={category._id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="admin-form-field">
            <label htmlFor="admin-product-price">Price (₹)</label>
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
            <label htmlFor="admin-product-stock">Stock Quantity</label>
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
            <label htmlFor="admin-product-description">Description</label>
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
            <label htmlFor="admin-product-image">
              Product Image {editingId && '(Choose a new image only if you want to replace the current one)'}
            </label>
            <input
              id="admin-product-image"
              type="file"
              name="image"
              accept="image/*"
              onChange={handleChange}
              required={!editingId}
            />
          </div>

          <div className="admin-product-form-actions admin-form-full">
            <button type="submit" disabled={saving}>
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
          <p className="admin-products-empty">No products found.</p>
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
                {products.map((product) => (
                  <tr key={product._id}>
                    <td>
                      <img
                        className="admin-product-thumbnail"
                        src={product.image || 'https://placehold.co/70x70?text=No+Image'}
                        alt={product.name}
                      />
                    </td>
                    <td>{product.name}</td>
                    <td>
                      {typeof product.category === 'object'
                        ? product.category?.name || 'N/A'
                        : categories.find(
                            (category) => category._id === product.category
                          )?.name || 'N/A'}
                    </td>
                    <td>{formatPrice(product.price)}</td>
                    <td>{product.stock}</td>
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
                          onClick={() => handleDelete(product._id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default AdminProducts;
