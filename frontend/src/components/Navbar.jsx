
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import '../styles/Navbar.css';

function Navbar() {
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState([]);
  const [categoryLoading, setCategoryLoading] = useState(true);

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // CHECK LOGIN STATUS
  const token =
    localStorage.getItem('rapidshop_token') ||
    sessionStorage.getItem('rapidshop_token');

  const isLoggedIn = Boolean(token);

  // GET LOGGED-IN USER DETAILS
  const storedUser =
    localStorage.getItem('rapidshop_user') ||
    sessionStorage.getItem('rapidshop_user');

  let user = null;

  try {
    user = storedUser ? JSON.parse(storedUser) : null;
  } catch (error) {
    console.error('Unable to read user details:', error);
  }

  const isAdmin =
    user?.role?.toLowerCase() === 'admin' ||
    user?.user?.role?.toLowerCase() === 'admin';

  // SYNC NAVBAR SEARCH WITH URL
  useEffect(() => {
    setSearch(searchParams.get('search') || '');
  }, [searchParams]);

  // FETCH CATEGORIES FROM DATABASE
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch(
          'http://localhost:3000/api/categories'
        );

        if (!response.ok) {
          throw new Error('Failed to fetch categories');
        }

        const data = await response.json();

        const categoryList = Array.isArray(data)
          ? data
          : data.categories || [];

        setCategories(categoryList);
      } catch (error) {
        console.error('Category fetching error:', error);
      } finally {
        setCategoryLoading(false);
      }
    };

    fetchCategories();
  }, []);

  // LOGOUT FUNCTION
  const handleLogout = () => {
    localStorage.removeItem('rapidshop_token');
    sessionStorage.removeItem('rapidshop_token');

    localStorage.removeItem('rapidshop_user');
    sessionStorage.removeItem('rapidshop_user');

    navigate('/login', { replace: true });
  };

  // SEARCH FUNCTION
  const handleSearch = (e) => {
    e.preventDefault();

    const query = search.trim();

    if (query) {
      navigate(`/products?search=${encodeURIComponent(query)}`);
    } else {
      navigate('/products');
    }
  };

  // CLEAR SEARCH FUNCTION
  const handleClearSearch = () => {
    setSearch('');

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('search');

    setSearchParams(nextParams);
  };

  // CATEGORY NAVIGATION
  const handleCategory = (category) => {
    navigate(
      `/products?category=${encodeURIComponent(category.name)}`
    );
  };

  return (
    <header className="market-header">

      {/* MAIN HEADER */}
      <div className="market-main">
        <div className="market-main-inner">

          {/* LOGO */}
          <Link to="/" className="market-logo">
            <span className="market-logo-icon">R</span>

            <span className="market-logo-text">
              Rapid<span>Shop</span>
              <small>SHOP SMART. LIVE BETTER.</small>
            </span>
          </Link>

          {/* SEARCH BAR */}
          <form className="market-search" onSubmit={handleSearch}>
            <span className="market-search-icon">⌕</span>

            <input
              type="search"
              placeholder="Search for products, brands and more"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {search && (
              <button
                type="button"
                className="market-search-clear"
                onClick={handleClearSearch}
                aria-label="Clear search"
                title="Clear search"
              >
                ×
              </button>
            )}

            <button type="submit">
              Search
            </button>
          </form>

          {/* NAVIGATION ACTIONS */}
          <div className="market-actions">

            {isLoggedIn ? (
              <>
                {/* ADMIN DASHBOARD - ADMIN ONLY */}
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="market-login"
                  >
                    <span>⚙</span>
                    Admin Dashboard
                  </Link>
                )}

                <Link
                  to="/profile"
                  className="market-login"
                >
                  <span>♙</span>
                  My Account
                </Link>

                <button
                  type="button"
                  className="market-login"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="market-login"
              >
                <span>♙</span>
                Login
              </Link>
            )}

            <Link
              to="/cart"
              className="market-cart"
            >
              <span>🛒</span>
              Cart
            </Link>

          </div>
        </div>
      </div>

      {/* DYNAMIC CATEGORY SHORTCUTS */}
      <div className="market-category-section">
        <div className="market-category-inner">

          {/* ALL PRODUCTS */}
          <button
            type="button"
            className="market-category"
            onClick={() => navigate('/products')}
          >
            <span className="market-category-icon">
              ▦
            </span>

            <span className="market-category-name">
              All
            </span>
          </button>

          {/* DATABASE CATEGORIES */}
          {!categoryLoading &&
            categories.map((category) => (
              <button
                type="button"
                key={category._id || category.name}
                className="market-category"
                onClick={() => handleCategory(category)}
              >
                <span className="market-category-icon">
                  {category.image ? (
                    <img
                      src={category.image}
                      alt={category.name}
                      className="market-category-image"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    '◇'
                  )}
                </span>

                <span className="market-category-name">
                  {category.name}
                </span>
              </button>
            ))}

          {categoryLoading && (
            <span className="market-category-name">
              Loading categories...
            </span>
          )}

        </div>
      </div>

      {/* TRUST STRIP */}
      <div className="market-trust-strip">
        <span>✦ Great deals. Every day.</span>
        <span>✓ Secure shopping</span>
        <span>↗ Discover more for less</span>
      </div>

    </header>
  );
}

export default Navbar;
