
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/Login.css';

const API_URL = 'http://localhost:3000/api/auth/login';

function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setErrorMessage('');

    const email = formData.email.trim().toLowerCase();
    const password = formData.password;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password.');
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
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed.');
      }

      if (!data.token || !data.user) {
        throw new Error('Invalid login response from server.');
      }

      // Clear previous login data
      localStorage.removeItem('rapidshop_token');
      localStorage.removeItem('rapidshop_user');

      sessionStorage.removeItem('rapidshop_token');
      sessionStorage.removeItem('rapidshop_user');

      // Save login data based on Remember Me
      const storage = rememberMe ? localStorage : sessionStorage;

      storage.setItem('rapidshop_token', data.token);
      storage.setItem(
        'rapidshop_user',
        JSON.stringify(data.user)
      );

      // Redirect according to user role
      if (data.user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/', {
          replace: true,
          state: {
            welcomeMessage: `Welcome back, ${data.user.name}!`,
          },
        });
      }
    } catch (error) {
      setErrorMessage(
        error.message || 'Unable to connect to the server. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">

        {/* LEFT VISUAL SECTION */}
        <div className="login-visual">
          <div className="login-visual-content">

            <span className="login-eyebrow">
              WELCOME BACK TO RAPIDSHOP
            </span>

            <h1>
              Your next favourite
              <span> is waiting.</span>
            </h1>

            <p>
              Sign in to discover exciting collections, exclusive offers
              and a seamless shopping experience.
            </p>

            <div className="login-benefits">
              <div>✓ Discover trending products</div>
              <div>✓ Access your shopping cart</div>
              <div>✓ Track your orders easily</div>
            </div>

            <div className="login-decoration">R</div>
          </div>
        </div>

        {/* RIGHT LOGIN SECTION */}
        <div className="login-form-section">
          <div className="login-form-wrapper">

            <span className="login-form-tag">
              YOUR SHOPPING JOURNEY
            </span>

            <h2>Welcome Back!</h2>

            <p className="login-subtitle">
              Sign in to continue shopping with RapidShop.
            </p>

            <form onSubmit={handleSubmit} className="login-form">

              {/* EMAIL */}
              <div className="login-field">
                <label>Email Address</label>

                <input
                  type="email"
                  name="email"
                  placeholder="Enter your email address"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />
              </div>

              {/* PASSWORD */}
              <div className="login-field">
                <label>Password</label>

                <div className="login-password-wrapper">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              {/* REMEMBER ME */}
              <div className="login-options">
                <label className="login-remember">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) =>
                      setRememberMe(e.target.checked)
                    }
                  />

                  <span>Remember me</span>
                </label>

                <Link
                  to="/forgot-password"
                  className="login-forgot"
                >
                  Forgot Password?
                </Link>
              </div>

              {/* ERROR MESSAGE */}
              {errorMessage && (
                <div
                  className="login-error-message"
                  role="alert"
                >
                  {errorMessage}
                </div>
              )}

              {/* LOGIN BUTTON */}
              <button
                type="submit"
                className="login-submit"
                disabled={loading}
              >
                {loading ? 'Signing In...' : 'Sign In'}

                {!loading && <span>→</span>}
              </button>

            </form>

            {/* REGISTER LINK */}
            <div className="login-register-link">
              Don't have an account?

              <Link to="/register">
                {' '}Create Account
              </Link>
            </div>

            <div className="login-secure-note">
              <span>◆</span> Secure access to your RapidShop account.
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}

export default Login;
