import { useState } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE_URL } from '../services/api';
import '../styles/Register.css';
const API_URL = `${API_BASE_URL}/auth/register`;
function Register() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    countryCode: '+91',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'phone' && !/^\d{0,10}$/.test(value)) {
      return;
    }
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setErrors((prev) => ({
      ...prev,
      [name]: '',
    }));
    setServerError('');
    setSuccessMessage('');
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Please enter your full name.';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Please enter your email address.';
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())
    ) {
      newErrors.email = 'Please enter a valid email address.';
    }

    if (!/^\d{10}$/.test(formData.phone)) {
      newErrors.phone = 'Phone number must contain exactly 10 digits.';
    }

    if (formData.password.length < 8) {
      newErrors.password = 'Password must contain at least 8 characters.';
    } else if (!/[0-9]/.test(formData.password)) {
      newErrors.password = 'Password must contain at least one number.';
    } else if (!/[^A-Za-z0-9]/.test(formData.password)) {
      newErrors.password =
        'Password must contain at least one special character.';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(newErrors);
    setServerError('');
    setSuccessMessage('');

    if (Object.keys(newErrors).length > 0) {
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.fullName.trim(),
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Registration failed.'
        );
      }

      setSuccessMessage(
        'Your account has been created successfully! Please sign in.'
      );

      setFormData({
        fullName: '',
        email: '',
        countryCode: '+91',
        phone: '',
        password: '',
        confirmPassword: '',
      });

      setErrors({});
    } catch (error) {
      setServerError(
        error.message || 'Unable to register. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-container">

        <div className="register-visual">
          <div className="register-visual-content">
            <span className="register-eyebrow">WELCOME TO RAPIDSHOP</span>
            <h1>Shopping made <span>beautiful.</span></h1>
            <p>
              Discover your favourites, explore exciting collections
              and enjoy a smarter shopping experience.
            </p>

            <div className="register-benefits">
              <div>✓ Exclusive shopping offers</div>
              <div>✓ Discover trending collections</div>
              <div>✓ Easy and secure checkout</div>
            </div>

            <div className="register-decoration">R</div>
          </div>
        </div>

        <div className="register-form-section">
          <div className="register-form-wrapper">
            <span className="register-form-tag">CREATE YOUR ACCOUNT</span>
            <h2>Join RapidShop</h2>
            <p className="register-subtitle">
              Create your account and start exploring.
            </p>

            <form onSubmit={handleSubmit} className="register-form">

              {serverError && (
                <div className="register-error" role="alert">
                  {serverError}
                </div>
              )}

              {successMessage && (
                <div className="register-success" role="status">
                  {successMessage}
                  <div>
                    <Link to="/login">Go to Sign In →</Link>
                  </div>
                </div>
              )}

              <div className="register-field">
                <label>Full Name</label>
                <input
                  type="text"
                  name="fullName"
                  placeholder="Enter your full name"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                  aria-invalid={!!errors.fullName}
                />
                {errors.fullName && (
                  <small className="register-error">{errors.fullName}</small>
                )}
              </div>

              <div className="register-field">
                <label>Email Address</label>
                <input
                  type="email"
                  name="email"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  aria-invalid={!!errors.email}
                />
                {errors.email && (
                  <small className="register-error">{errors.email}</small>
                )}
              </div>

              <div className="register-field">
                <label>Phone Number</label>

                <div className="register-phone-wrapper">
                  <select
                    name="countryCode"
                    value={formData.countryCode}
                    onChange={handleChange}
                  >
                    <option value="+91">🇮🇳 +91</option>
                    <option value="+1">🇺🇸 +1</option>
                    <option value="+44">🇬🇧 +44</option>
                    <option value="+971">🇦🇪 +971</option>
                    <option value="+61">🇦🇺 +61</option>
                    <option value="+65">🇸🇬 +65</option>
                  </select>

                  <input
                    type="tel"
                    name="phone"
                    placeholder="Enter phone number"
                    value={formData.phone}
                    onChange={handleChange}
                    maxLength="10"
                    required
                    aria-invalid={!!errors.phone}
                  />
                </div>

                {errors.phone && (
                  <small className="register-error">{errors.phone}</small>
                )}
              </div>

              <div className="register-field">
                <label>Password</label>

                <div className="register-password-wrapper">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Create a password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    aria-invalid={!!errors.password}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>

                <small className="register-password-hint">
                  Minimum 8 characters, one number and one special character.
                </small>

                {errors.password && (
                  <small className="register-error">{errors.password}</small>
                )}
              </div>

              <div className="register-field">
                <label>Confirm Password</label>

                <div className="register-password-wrapper">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                    aria-invalid={!!errors.confirmPassword}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                  >
                    {showConfirmPassword ? 'Hide' : 'Show'}
                  </button>
                </div>

                {errors.confirmPassword && (
                  <small className="register-error">
                    {errors.confirmPassword}
                  </small>
                )}
              </div>

              <label className="register-terms">
                <input type="checkbox" required />
                <span>
                  I agree to the Terms & Conditions and Privacy Policy.
                </span>
              </label>

              <button
                type="submit"
                className="register-submit"
                disabled={loading}
              >
                {loading ? 'Creating Account...' : 'Create My Account'}
                {!loading && <span>→</span>}
              </button>

            </form>

            <div className="register-login-link">
              Already have an account?
              <Link to="/login"> Sign In</Link>
            </div>

            <div className="register-secure-note">
              <span>◆</span> Your information is protected and secure.
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
export default Register;
