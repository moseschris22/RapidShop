
import { useEffect, useState } from 'react';
import '../styles/AdminCategories.css';

const API_URL = 'http://localhost:3000/api/categories';

const emptyForm = {
  name: '',
  description: '',
};

function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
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

    if (!token) {
      throw new Error('Please login with your admin account.');
    }

    return {
      Authorization: `Bearer ${token}`,
    };
  };

  const fetchCategories = async () => {
    const response = await fetch(API_URL);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Unable to retrieve categories.');
    }

    setCategories(data.categories || []);
  };

  useEffect(() => {
    const loadCategories = async () => {
      try {
        await fetchCategories();
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadCategories();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // SELECT CATEGORY IMAGE
  const handleImageChange = (event) => {
    const selectedImage = event.target.files?.[0];

    if (!selectedImage) return;

    if (!selectedImage.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      event.target.value = '';
      return;
    }

    if (selectedImage.size > 5 * 1024 * 1024) {
      setError('Image size must not exceed 5 MB.');
      event.target.value = '';
      return;
    }

    setError('');
    setImage(selectedImage);
    setImagePreview(URL.createObjectURL(selectedImage));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setImage(null);
    setImagePreview('');
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (form.name.trim().length < 2 || form.name.trim().length > 50) {
      setError('Category name must be between 2 and 50 characters.');
      return;
    }

    if (form.description.trim().length > 500) {
      setError('Description cannot exceed 500 characters.');
      return;
    }

    if (!editingId && !image) {
      setError('Please select a category image.');
      return;
    }

    try {
      setSaving(true);

      // SEND FORM DATA AS MULTIPART FORM DATA
      const formData = new FormData();

      formData.append('name', form.name.trim());
      formData.append('description', form.description.trim());

      if (image) {
        formData.append('image', image);
      }

      const response = await fetch(
        editingId ? `${API_URL}/${editingId}` : API_URL,
        {
          method: editingId ? 'PUT' : 'POST',
          headers: getHeaders(),
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save category.');
      }

      setMessage(
        editingId
          ? 'Category updated successfully!'
          : 'Category created successfully!'
      );

      resetForm();
      await fetchCategories();

    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (category) => {
    setError('');
    setMessage('');
    setEditingId(category._id);

    setForm({
      name: category.name || '',
      description: category.description || '',
    });

    setImage(null);
    setImagePreview(category.image || '');

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this category?'
    );

    if (!confirmed) return;

    try {
      setError('');
      setMessage('');

      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete category.');
      }

      setMessage('Category deleted successfully!');

      setCategories((previous) =>
        previous.filter((category) => category._id !== id)
      );

      if (editingId === id) {
        resetForm();
      }

    } catch (err) {
      setError(err.message || 'Unable to delete category.');
    }
  };

  if (loading) {
    return (
      <div className="admin-categories-message">
        Loading categories...
      </div>
    );
  }

  return (
    <div className="admin-categories-page">

      <div className="admin-categories-header">
        <div>
          <h1>Manage Categories</h1>
          <p>Create and organize your store categories.</p>
        </div>

        <span className="admin-category-count">
          {categories.length} Categories
        </span>
      </div>

      {error && (
        <div className="admin-category-alert error">
          {error}
        </div>
      )}

      {message && (
        <div className="admin-category-alert success">
          {message}
        </div>
      )}

      {/* CATEGORY FORM */}
      <section className="admin-category-form-card">

        <h2>{editingId ? 'Edit Category' : 'Add New Category'}</h2>

        <form onSubmit={handleSubmit} className="admin-category-form">

          <div className="admin-category-field">
            <label htmlFor="category-name">
              Category Name
            </label>

            <input
              id="category-name"
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Example: Electronics"
              minLength="2"
              maxLength="50"
              required
            />
          </div>

          <div className="admin-category-field">
            <label htmlFor="category-description">
              Description
            </label>

            <textarea
              id="category-description"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Enter category description"
              rows="4"
              maxLength="500"
            />
          </div>

          {/* CATEGORY IMAGE */}
          <div className="admin-category-field">
            <label htmlFor="category-image">
              Category Image
            </label>

            <input
              id="category-image"
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              required={!editingId}
            />

            <small>
              Maximum image size: 5 MB.
              {editingId && ' Select a new image only if you want to replace the current one.'}
            </small>

            {imagePreview && (
              <div className="admin-category-image-preview">
                <img
                  src={imagePreview}
                  alt="Category preview"
                />
              </div>
            )}
          </div>

          <div className="admin-category-actions">

            <button type="submit" disabled={saving}>
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Category'
                  : 'Add Category'}
            </button>

            {editingId && (
              <button
                type="button"
                className="admin-category-cancel"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}

          </div>

        </form>
      </section>

      {/* CATEGORY LIST */}
      <section className="admin-category-list-card">

        <h2>All Categories</h2>

        {categories.length === 0 ? (
          <p className="admin-categories-empty">
            No categories found.
          </p>
        ) : (
          <div className="admin-category-table-wrapper">

            <table className="admin-category-table">

              <thead>
                <tr>
                  <th>Image</th>
                  <th>Category Name</th>
                  <th>Description</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {categories.map((category) => (
                  <tr key={category._id}>

                    <td>
                      {category.image ? (
                        <img
                          src={category.image}
                          alt={category.name}
                          className="admin-category-table-image"
                        />
                      ) : (
                        <span>No image</span>
                      )}
                    </td>

                    <td>{category.name}</td>

                    <td>
                      {category.description || 'No description'}
                    </td>

                    <td>
                      {category.createdAt
                        ? new Date(category.createdAt).toLocaleDateString('en-IN')
                        : 'N/A'}
                    </td>

                    <td>
                      <div className="admin-category-row-actions">

                        <button
                          type="button"
                          className="admin-category-edit"
                          onClick={() => handleEdit(category)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="admin-category-delete"
                          onClick={() => handleDelete(category._id)}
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

export default AdminCategories;
