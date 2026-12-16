
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/Profile.css';

const API_URL = 'http://localhost:3000/api/auth/profile';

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

  const getToken = () =>
    localStorage.getItem('rapidshop_token') ||
    sessionStorage.getItem('rapidshop_token');

  // GET CUSTOMER PROFILE
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = getToken();

        if (!token) {
          setError('Please log in to view your profile.');
          setLoading(false);
          return;
        }

        const response = await fetch(API_URL, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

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
    };

    fetchProfile();
  }, []);

  const handleChange = (e) => {
    setEditedProfile({
      ...editedProfile,
      [e.target.name]: e.target.value,
    });
  };

  // UPDATE CUSTOMER PROFILE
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
