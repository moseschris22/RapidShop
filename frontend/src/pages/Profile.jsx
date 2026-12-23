import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE_URL } from '../services/api';
import '../styles/Profile.css';
const API_URL = `${API_BASE_URL}/auth/profile`;
const ADDRESS_API_URL = `${API_BASE_URL}/auth/addresses`;
const emptyAddress = {
  fullName: '',
  phone: '',
  addressLine: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  isDefault: false,
};
function Profile() {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [profile, setProfile] = useState({
    fullName: '',
    email: '',
    phone: '',
    countryCode: '+91',
  });
  const [editedProfile, setEditedProfile] = useState(profile);
  const [addresses, setAddresses] = useState([]);
  const [addressLoading, setAddressLoading] = useState(true);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressDeleting, setAddressDeleting] = useState('');
  const [addressError, setAddressError] = useState('');
  const [addressSuccess, setAddressSuccess] = useState('');
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressForm, setAddressForm] = useState(emptyAddress);
  const getToken = () =>
    localStorage.getItem('rapidshop_token') ||
    sessionStorage.getItem('rapidshop_token');
  useEffect(() => {
    const fetchData = async () => {
      const token = getToken();
      if (!token) {
        setError('Please log in to view your profile.');
        setLoading(false);
        setAddressLoading(false);
        return;
      }
      const headers = {
        Authorization: `Bearer ${token}`,
      };
      try {
        const response = await fetch(API_URL, { headers });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Unable to retrieve profile.');
        }

        const userProfile = {
          fullName: data.user.name || '',
          email: data.user.email || '',
          phone: data.user.phone || '',
          countryCode: data.user.countryCode || '+91',
        };
        setProfile(userProfile);
        setEditedProfile(userProfile);
      } catch (err) {
        setError(err.message || 'Something went wrong.');
      } finally {
        setLoading(false);
      }
      try {
        const response = await fetch(ADDRESS_API_URL, { headers });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load saved addresses.');
        }

        setAddresses(Array.isArray(data.addresses) ? data.addresses : []);
      } catch (err) {
        setAddressError(err.message || 'Unable to load saved addresses.');
      } finally {
        setAddressLoading(false);
      }
    };

    fetchData();
  }, []);
  const handleChange = (e) => {
    setEditedProfile({
      ...editedProfile,
      [e.target.name]: e.target.value,
    });
  };
  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (
      !editedProfile.fullName.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editedProfile.email) ||
      !/^\d{10}$/.test(editedProfile.phone) ||
      !/^\+\d{1,4}$/.test(editedProfile.countryCode)
    ) {
      setError('Please enter valid profile information.');
      return;
    }
    try {
      setSaving(true);
      const token = getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }
      const response = await fetch(API_URL, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editedProfile.fullName.trim(),
          email: editedProfile.email.trim().toLowerCase(),
          phone: editedProfile.phone.trim(),
          countryCode: editedProfile.countryCode,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Profile update failed.');
      }
      const updatedProfile = {
        fullName: data.user.name,
        email: data.user.email,
        phone: data.user.phone || '',
        countryCode: data.user.countryCode || '+91',
      };
      setProfile(updatedProfile);
      setEditedProfile(updatedProfile);
      setIsEditing(false);
      setSuccess('Profile updated successfully!');
    } catch (err) {
      setError(err.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };
  const handleCancel = () => {
    setEditedProfile(profile);
    setIsEditing(false);
    setError('');
    setSuccess('');
  };
  const handleAddressChange = (e) => {
    const { name, value, type, checked } = e.target;
    setAddressForm((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };
  const resetAddressForm = () => {
    setAddressForm(emptyAddress);
    setEditingAddressId(null);
    setShowAddressForm(false);
  };
  const handleAddAddress = () => {
    setAddressForm({
      ...emptyAddress,
      fullName: profile.fullName,
      phone: profile.phone,
      isDefault: addresses.length === 0,
    });
    setEditingAddressId(null);
    setAddressError('');
    setAddressSuccess('');
    setShowAddressForm(true);
  };
  const handleEditAddress = (address) => {
    setAddressForm({
      fullName: address.fullName || '',
      phone: address.phone || '',
      addressLine: address.addressLine || '',
      city: address.city || '',
      state: address.state || '',
      postalCode: address.postalCode || '',
      country: address.country || 'India',
      isDefault: Boolean(address.isDefault),
    });

    setEditingAddressId(address._id);
    setAddressError('');
    setAddressSuccess('');
    setShowAddressForm(true);

    document.getElementById('saved-addresses')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setAddressError('');
    setAddressSuccess('');

    if (
      !addressForm.fullName.trim() ||
      !/^\d{10}$/.test(addressForm.phone.trim()) ||
      !addressForm.addressLine.trim() ||
      !addressForm.city.trim() ||
      !addressForm.state.trim() ||
      !/^\d{6}$/.test(addressForm.postalCode.trim()) ||
      !addressForm.country.trim()
    ) {
      setAddressError(
        'Please complete all fields. Enter a valid 10-digit phone number and 6-digit PIN code.'
      );
      return;
    }

    try {
      setAddressSaving(true);

      const token = getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }

      const isEditingAddress = Boolean(editingAddressId);

      const response = await fetch(
        isEditingAddress
          ? `${ADDRESS_API_URL}/${editingAddressId}`
          : ADDRESS_API_URL,
        {
          method: isEditingAddress ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...addressForm,
            fullName: addressForm.fullName.trim(),
            phone: addressForm.phone.trim(),
            addressLine: addressForm.addressLine.trim(),
            city: addressForm.city.trim(),
            state: addressForm.state.trim(),
            postalCode: addressForm.postalCode.trim(),
            country: addressForm.country.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save address.');
      }

      if (Array.isArray(data.addresses)) {
        setAddresses(data.addresses);
      } else {
        const refreshResponse = await fetch(ADDRESS_API_URL, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const refreshData = await refreshResponse.json();

        if (!refreshResponse.ok) {
          throw new Error(
            refreshData.message || 'Address saved, but the list could not refresh.'
          );
        }

        setAddresses(
          Array.isArray(refreshData.addresses) ? refreshData.addresses : []
        );
      }

      setAddressSuccess(
        isEditingAddress
          ? 'Address updated successfully!'
          : 'Address saved successfully!'
      );

      resetAddressForm();
    } catch (err) {
      setAddressError(err.message || 'Unable to save address.');
    } finally {
      setAddressSaving(false);
    }
  };
  const handleDeleteAddress = async (addressId) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this address?'
    );

    if (!confirmed) return;

    setAddressError('');
    setAddressSuccess('');

    try {
      setAddressDeleting(addressId);

      const token = getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }

      const response = await fetch(`${ADDRESS_API_URL}/${addressId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete address.');
      }

      if (Array.isArray(data.addresses)) {
        setAddresses(data.addresses);
      } else {
        setAddresses((previous) =>
          previous.filter((address) => address._id !== addressId)
        );
      }

      if (editingAddressId === addressId) {
        resetAddressForm();
      }

      setAddressSuccess('Address deleted successfully!');
    } catch (err) {
      setAddressError(err.message || 'Unable to delete address.');
    } finally {
      setAddressDeleting('');
    }
  };
  const handleSetDefault = async (address) => {
    setAddressError('');
    setAddressSuccess('');

    try {
      const token = getToken();

      if (!token) {
        throw new Error('Please log in again.');
      }

      const response = await fetch(`${ADDRESS_API_URL}/${address._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          isDefault: true,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to set default address.');
      }

      if (Array.isArray(data.addresses)) {
        setAddresses(data.addresses);
      } else {
        const refreshResponse = await fetch(ADDRESS_API_URL, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const refreshData = await refreshResponse.json();

        if (!refreshResponse.ok) {
          throw new Error(refreshData.message || 'Unable to refresh addresses.');
        }

        setAddresses(
          Array.isArray(refreshData.addresses) ? refreshData.addresses : []
        );
      }

      setAddressSuccess('Default address updated successfully!');
    } catch (err) {
      setAddressError(err.message || 'Unable to set default address.');
    }
  };

  if (loading) {
    return (
      <div className="profile-page">
        <p>Loading your profile...</p>
      </div>
    );
  }

  if (error && !profile.fullName) {
    return (
      <div className="profile-page">
        <p className="profile-error">{error}</p>
        <Link to="/login">Go to Login</Link>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div>
          <span className="profile-eyebrow">RAPIDSHOP ACCOUNT</span>
          <h1>My Account</h1>
          <p>Manage your personal information and shopping activities.</p>
        </div>

        <div className="profile-header-icon">R</div>
      </div>

      <div className="profile-layout">
        <aside className="profile-sidebar">
          <div className="profile-user-card">
            <div className="profile-avatar">
              {profile.fullName.charAt(0).toUpperCase()}
            </div>

            <h3>{profile.fullName}</h3>
            <p>{profile.email}</p>
            <span className="profile-member-badge">RapidShop Member</span>
          </div>

          <nav className="profile-navigation">
            <a href="#personal-information" className="active">
              <span>👤</span> Personal Information
            </a>

            <a href="#saved-addresses">
              <span>📍</span> My Addresses
            </a>

            <Link to="/orders">
              <span>📦</span> My Orders
            </Link>

            <Link to="/cart">
              <span>🛒</span> My Cart
            </Link>

            <a href="#security">
              <span>🔒</span> Account Security
            </a>
          </nav>

          <div className="profile-sidebar-note">
            <span>✦</span>
            <p>
              Enjoy a smarter and more personalized shopping experience
              with RapidShop.
            </p>
          </div>
        </aside>

        <main className="profile-main">
          <section className="profile-welcome-card">
            <div>
              <span>YOUR PERSONAL SPACE</span>
              <h2>Welcome, {profile.fullName.split(' ')[0]}!</h2>
              <p>Everything about your RapidShop account, all in one place.</p>
            </div>

            <div className="profile-welcome-decoration">R</div>
          </section>

          <section className="profile-section" id="personal-information">
            <div className="profile-section-heading">
              <div>
                <span>ACCOUNT DETAILS</span>
                <h2>Personal Information</h2>
                <p>View and update your personal details.</p>
              </div>

              {!isEditing && (
                <button
                  type="button"
                  className="profile-edit-btn"
                  onClick={() => {
                    setEditedProfile(profile);
                    setError('');
                    setSuccess('');
                    setIsEditing(true);
                  }}
                >
                  ✎ Edit Profile
                </button>
              )}
            </div>

            {error && <p className="profile-error">{error}</p>}
            {success && <p className="profile-success">{success}</p>}

            <form onSubmit={handleSave} className="profile-details-form">
              <div className="profile-input-group">
                <label>Full Name</label>
                <input
                  type="text"
                  name="fullName"
                  value={editedProfile.fullName}
                  onChange={handleChange}
                  disabled={!isEditing || saving}
                  minLength="3"
                  maxLength="100"
                  required
                />
              </div>

              <div className="profile-input-group">
                <label>Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={editedProfile.email}
                  onChange={handleChange}
                  disabled={!isEditing || saving}
                  required
                />
              </div>

              <div className="profile-input-group">
                <label>Country Code</label>
                <select
                  name="countryCode"
                  value={editedProfile.countryCode}
                  onChange={handleChange}
                  disabled={!isEditing || saving}
                >
                  <option value="+91">🇮🇳 +91</option>
                  <option value="+1">🇺🇸 +1</option>
                  <option value="+44">🇬🇧 +44</option>
                  <option value="+971">🇦🇪 +971</option>
                  <option value="+61">🇦🇺 +61</option>
                  <option value="+65">🇸🇬 +65</option>
                </select>
              </div>

              <div className="profile-input-group">
                <label>Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={editedProfile.phone}
                  onChange={handleChange}
                  disabled={!isEditing || saving}
                  maxLength="10"
                  inputMode="numeric"
                  required
                />
              </div>

              {isEditing && (
                <div className="profile-form-actions">
                  <button
                    type="submit"
                    className="profile-save-btn"
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>

                  <button
                    type="button"
                    className="profile-cancel-btn"
                    onClick={handleCancel}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </form>
          </section>

          <section className="profile-section" id="saved-addresses">
            <div className="profile-section-heading">
              <div>
                <span>DELIVERY DETAILS</span>
                <h2>My Saved Addresses</h2>
                <p>
                  Save your delivery addresses and select them during checkout.
                </p>
              </div>

              {!showAddressForm && (
                <button
                  type="button"
                  className="profile-edit-btn"
                  onClick={handleAddAddress}
                >
                  + Add Address
                </button>
              )}
            </div>

            {addressError && (
              <p className="profile-error">{addressError}</p>
            )}

            {addressSuccess && (
              <p className="profile-success">{addressSuccess}</p>
            )}

            {showAddressForm && (
              <form
                className="profile-address-form"
                onSubmit={handleSaveAddress}
              >
                <h3>
                  {editingAddressId ? 'Edit Address' : 'Add New Address'}
                </h3>

                <div className="profile-details-form">
                  <div className="profile-input-group">
                    <label>Full Name</label>
                    <input
                      type="text"
                      name="fullName"
                      value={addressForm.fullName}
                      onChange={handleAddressChange}
                      maxLength="100"
                      required
                    />
                  </div>

                  <div className="profile-input-group">
                    <label>Phone Number</label>
                    <input
                      type="tel"
                      name="phone"
                      value={addressForm.phone}
                      onChange={handleAddressChange}
                      maxLength="10"
                      inputMode="numeric"
                      placeholder="10-digit mobile number"
                      required
                    />
                  </div>

                  <div className="profile-input-group profile-address-full">
                    <label>House No. / Street Address</label>
                    <input
                      type="text"
                      name="addressLine"
                      value={addressForm.addressLine}
                      onChange={handleAddressChange}
                      maxLength="250"
                      placeholder="House number, street, area"
                      required
                    />
                  </div>

                  <div className="profile-input-group">
                    <label>City</label>
                    <input
                      type="text"
                      name="city"
                      value={addressForm.city}
                      onChange={handleAddressChange}
                      required
                    />
                  </div>

                  <div className="profile-input-group">
                    <label>State</label>
                    <input
                      type="text"
                      name="state"
                      value={addressForm.state}
                      onChange={handleAddressChange}
                      required
                    />
                  </div>

                  <div className="profile-input-group">
                    <label>PIN Code</label>
                    <input
                      type="text"
                      name="postalCode"
                      value={addressForm.postalCode}
                      onChange={handleAddressChange}
                      maxLength="6"
                      inputMode="numeric"
                      placeholder="6-digit PIN code"
                      required
                    />
                  </div>

                  <div className="profile-input-group">
                    <label>Country</label>
                    <input
                      type="text"
                      name="country"
                      value={addressForm.country}
                      onChange={handleAddressChange}
                      required
                    />
                  </div>

                  <div className="profile-address-default-option">
                    <label>
                      <input
                        type="checkbox"
                        name="isDefault"
                        checked={addressForm.isDefault}
                        onChange={handleAddressChange}
                      />
                      Set as my default address
                    </label>
                  </div>

                  <div className="profile-form-actions">
                    <button
                      type="submit"
                      className="profile-save-btn"
                      disabled={addressSaving}
                    >
                      {addressSaving
                        ? 'Saving...'
                        : editingAddressId
                        ? 'Update Address'
                        : 'Save Address'}
                    </button>

                    <button
                      type="button"
                      className="profile-cancel-btn"
                      onClick={resetAddressForm}
                      disabled={addressSaving}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </form>
            )}

            {addressLoading ? (
              <p className="profile-address-message">
                Loading your saved addresses...
              </p>
            ) : addresses.length === 0 && !showAddressForm ? (
              <div className="profile-address-empty">
                <div>📍</div>
                <h3>No saved addresses yet</h3>
                <p>
                  Add your home or other delivery address. You can use it
                  again during your next checkout.
                </p>
                <button
                  type="button"
                  className="profile-save-btn"
                  onClick={handleAddAddress}
                >
                  + Add Your First Address
                </button>
              </div>
            ) : (
              <div className="profile-address-list">
                {addresses.map((address) => (
                  <article
                    className="profile-address-card"
                    key={address._id}
                  >
                    <div className="profile-address-card-top">
                      <div className="profile-address-title">
                        <span className="profile-address-icon">📍</span>
                        <div>
                          <h3>{address.fullName}</h3>
                          <p>{address.phone}</p>
                        </div>
                      </div>

                      {address.isDefault && (
                        <span className="profile-default-badge">
                          Default Address
                        </span>
                      )}
                    </div>

                    <p className="profile-address-text">
                      {address.addressLine}, {address.city}, {address.state}
                      {' - '}
                      {address.postalCode}, {address.country}
                    </p>

                    <div className="profile-address-actions">
                      {!address.isDefault && (
                        <button
                          type="button"
                          className="profile-address-link"
                          onClick={() => handleSetDefault(address)}
                        >
                          Set as Default
                        </button>
                      )}

                      <button
                        type="button"
                        className="profile-address-link"
                        onClick={() => handleEditAddress(address)}
                      >
                        ✎ Edit
                      </button>

                      <button
                        type="button"
                        className="profile-address-delete"
                        onClick={() => handleDeleteAddress(address._id)}
                        disabled={addressDeleting === address._id}
                      >
                        {addressDeleting === address._id
                          ? 'Deleting...'
                          : 'Delete'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="profile-security-section" id="security">
            <div>
              <span>ACCOUNT PROTECTION</span>
              <h2>Account Security</h2>
              <p>Keep your RapidShop account safe and secure.</p>
            </div>

            <div className="profile-security-item">
              <div className="profile-security-icon">🔐</div>
              <div>
                <h4>Password</h4>
                <p>Your password is securely managed.</p>
              </div>
              <span className="profile-security-status">Protected</span>
            </div>

            <p className="profile-security-note">
              Your password is securely stored using password hashing.
            </p>
          </section>

          <section className="profile-order-banner">
            <div>
              <span>YOUR SHOPPING JOURNEY</span>
              <h2>Looking for your orders?</h2>
              <p>Track your purchases and view your order history.</p>
            </div>

            <Link to="/orders" className="profile-orders-btn">
              View My Orders →
            </Link>
          </section>
        </main>
      </div>
    </div>
  );
}
export default Profile;
