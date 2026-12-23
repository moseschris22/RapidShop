import { useEffect, useState, useRef } from 'react';
import {
    Link,
    useNavigate,
    useSearchParams
} from 'react-router-dom';
import { API_BASE_URL } from '../services/api';
import { useCart } from '../context/CartContext';
import '../styles/Navbar.css';
function Navbar() {
    const [search, setSearch] = useState('');
    const [categories, setCategories] = useState([]);
    const [categoryLoading, setCategoryLoading] = useState(true);
    const [recentSearches, setRecentSearches] = useState([]);
    const [showRecentSearches, setShowRecentSearches] = useState(false);
    const [showAccountMenu, setShowAccountMenu] = useState(false);
    const [showMoreMenu, setShowMoreMenu] = useState(false);
    const dropdownRef = useRef(null);
    const searchRef = useRef(null);
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { cartCount } = useCart();
    const token =
        localStorage.getItem('rapidshop_token') ||
        sessionStorage.getItem('rapidshop_token');
    const isLoggedIn = Boolean(token);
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
    const userName =
        user?.name ||
        user?.user?.name ||
        'My Account';
    const userId =
        user?._id ||
        user?.id ||
        user?.user?._id ||
        user?.user?.id;
    const recentSearchKey = userId
        ? `rapidshop_recent_searches_${userId}`
        : 'rapidshop_recent_searches_guest';
    const modernButtonStyle = {
        appearance: 'none',
        WebkitAppearance: 'none',
        minHeight: '43px',
        padding: '10px 17px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '10px',
        background: 'linear-gradient(135deg, #78132f, #a52a4a)',
        color: '#ffffff',
        border: '1px solid #78132f',
        borderRadius: '10px',
        fontFamily: 'Arial, sans-serif',
        fontSize: '13px',
        fontWeight: 700,
        letterSpacing: '0.3px',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        boxShadow: '0 4px 10px rgba(120, 19, 47, 0.20)',
        transition: 'background 0.25s ease, box-shadow 0.25s ease'
    };
    const dropdownPanelStyle = {
        position: 'absolute',
        top: 'calc(100% + 8px)',
        left: 0,
        right: 'auto',
        display: 'flex',
        flexDirection: 'column',
        flexWrap: 'nowrap',
        alignItems: 'stretch',
        justifyContent: 'flex-start',
        width: '230px',
        minWidth: '230px',
        height: 'auto',
        padding: '8px 0',
        margin: 0,
        background: '#78132f',
        color: '#ffffff',
        border: '1px solid #641027',
        borderRadius: '8px',
        boxShadow: '0 6px 20px rgba(0, 0, 0, 0.25)',
        zIndex: 99999
    };
    const dropdownContentStyle = {
        display: 'flex',
        flexDirection: 'column',
        flexWrap: 'nowrap',
        alignItems: 'stretch',
        width: '100%',
        padding: 0,
        margin: 0
    };
    const dropdownItemStyle = {
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: '10px',
        flex: '0 0 auto',
        width: '100%',
        minHeight: '42px',
        padding: '11px 16px',
        margin: 0,
        boxSizing: 'border-box',
        whiteSpace: 'normal',
        background: 'transparent',
        color: '#ffffff',
        border: 'none',
        textAlign: 'left',
        textDecoration: 'none',
        fontFamily: 'inherit',
        fontSize: '13px',
        fontWeight: 500,
        cursor: 'pointer'
    };
    const dropdownHeadingStyle = {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        justifyContent: 'center',
        gap: '5px',
        width: '100%',
        padding: '12px 16px',
        color: '#ffffff',
        borderBottom: '1px solid rgba(255,255,255,0.2)'
    };
    useEffect(() => {
        try {
            const savedSearches = localStorage.getItem(recentSearchKey);

            setRecentSearches(
                savedSearches ? JSON.parse(savedSearches) : []
            );
        } catch (error) {
            console.error('Unable to load recent searches:', error);
            setRecentSearches([]);
        }
    }, [recentSearchKey]);
    useEffect(() => {
        setSearch(searchParams.get('search') || '');
    }, [searchParams]);
    useEffect(() => {
        const controller = new AbortController();

        const fetchCategories = async () => {
            try {
                const response = await fetch(
                    `${API_BASE_URL}/categories`,
                    { signal: controller.signal }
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
                if (error.name !== 'AbortError') {
                    console.error('Category fetching error:', error);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setCategoryLoading(false);
                }
            }
        };

        fetchCategories();

        return () => controller.abort();
    }, []);
    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target)
            ) {
                setShowAccountMenu(false);
                setShowMoreMenu(false);
            }

            if (
                searchRef.current &&
                !searchRef.current.contains(event.target)
            ) {
                setShowRecentSearches(false);
            }
        };

        document.addEventListener('mousedown', handleOutsideClick);

        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
        };
    }, []);
    const saveRecentSearch = (query) => {
        const trimmedQuery = query.trim();

        if (!trimmedQuery) return;

        const updatedSearches = [
            trimmedQuery,
            ...recentSearches.filter(
                (item) =>
                    item.toLowerCase() !== trimmedQuery.toLowerCase()
            )
        ].slice(0, 5);

        setRecentSearches(updatedSearches);

        localStorage.setItem(
            recentSearchKey,
            JSON.stringify(updatedSearches)
        );
    };
    const removeRecentSearch = (itemToRemove) => {
        const updatedSearches = recentSearches.filter(
            (item) => item !== itemToRemove
        );

        setRecentSearches(updatedSearches);

        localStorage.setItem(
            recentSearchKey,
            JSON.stringify(updatedSearches)
        );
    };
    const clearAllRecentSearches = () => {
        setRecentSearches([]);
        localStorage.removeItem(recentSearchKey);
    };
    const closeMenus = () => {
        setShowAccountMenu(false);
        setShowMoreMenu(false);
        setShowRecentSearches(false);
    };
    const handleLogout = () => {
        localStorage.removeItem('rapidshop_token');
        sessionStorage.removeItem('rapidshop_token');
        localStorage.removeItem('rapidshop_user');
        sessionStorage.removeItem('rapidshop_user');
        closeMenus();
        navigate('/login', { replace: true });
        window.location.reload();
    };
    const handleSearch = (event) => {
        event.preventDefault();
        const query = search.trim();
        if (query) {
            saveRecentSearch(query);
            navigate(
                `/products?search=${encodeURIComponent(query)}`
            );
        } else {
            navigate('/products');
        }
        setShowRecentSearches(false);
    };
    const handleRecentSearchClick = (query) => {
        setSearch(query);
        saveRecentSearch(query);

        navigate(
            `/products?search=${encodeURIComponent(query)}`
        );

        setShowRecentSearches(false);
    };
    const handleClearSearch = () => {
        setSearch('');

        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete('search');

        setSearchParams(nextParams);
    };
    const handleCategory = (category) => {
        navigate(
            `/products?category=${encodeURIComponent(category.name)}`
        );
    };

    return (
        <header className="market-header">
            <div className="market-main">
                <div className="market-main-inner">
                    <Link
                        to="/"
                        className="market-logo"
                        onClick={closeMenus}
                    >
                        <span className="market-logo-icon">R</span>

                        <span className="market-logo-text">
                            Rapid<span>Shop</span>
                            <small>SHOP SMART. LIVE BETTER.</small>
                        </span>
                    </Link>
                    <form
                        className="market-search"
                        onSubmit={handleSearch}
                        ref={searchRef}
                    >
                        <span className="market-search-icon">⌕</span>

                        <input
                            type="search"
                            placeholder="Search for products, brands and more"
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            onFocus={() =>
                                setShowRecentSearches(true)
                            }
                            autoComplete="off"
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
                        {showRecentSearches &&
                            recentSearches.length > 0 && (
                                <div className="market-recent-searches">

                                    <div className="market-recent-header">
                                        <span>Recent Searches</span>

                                        <button
                                            type="button"
                                            onClick={clearAllRecentSearches}
                                        >
                                            Clear all
                                        </button>
                                    </div>

                                    {recentSearches.map((item, index) => (
                                        <div
                                            className="market-recent-item"
                                            key={`${item}-${index}`}
                                        >
                                            <button
                                                type="button"
                                                className="market-recent-query"
                                                onClick={() =>
                                                    handleRecentSearchClick(item)
                                                }
                                            >
                                                <span>◷</span>
                                                {item}
                                            </button>

                                            <button
                                                type="button"
                                                className="market-recent-remove"
                                                onClick={() =>
                                                    removeRecentSearch(item)
                                                }
                                                aria-label={`Remove ${item}`}
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                    </form>
                    <div className="market-actions" ref={dropdownRef}>
                        {isLoggedIn ? (
                            <div
                                className="market-dropdown"
                                style={{ position: 'relative' }}
                            >
                                <button
                                    type="button"
                                    className="market-dropdown-trigger"
                                    style={modernButtonStyle}
                                    onClick={() => {
                                        setShowAccountMenu((previous) => !previous);
                                        setShowMoreMenu(false);
                                    }}
                                    aria-expanded={showAccountMenu}
                                >
                                    <span className="market-account-icon">
                                        ♙
                                    </span>

                                    <span className="market-account-name">
                                        {userName}
                                    </span>

                                    <span className="market-dropdown-arrow">
                                        {showAccountMenu ? '▲' : '▼'}
                                    </span>
                                </button>

                                {showAccountMenu && (
                                    <div
                                        className="market-dropdown-menu market-account-menu"
                                        style={dropdownPanelStyle}
                                    >
                                        <div style={dropdownContentStyle}>

                                            <div
                                                className="market-dropdown-heading"
                                                style={dropdownHeadingStyle}
                                            >
                                                <strong>
                                                    Hello, {userName}!
                                                </strong>

                                                <small
                                                    style={{
                                                        color: '#f5dce4',
                                                        fontSize: '11px',
                                                        fontWeight: 400
                                                    }}
                                                >
                                                    Welcome to RapidShop
                                                </small>
                                            </div>

                                            {isAdmin ? (
                                                <Link
                                                    to="/admin"
                                                    onClick={closeMenus}
                                                    style={dropdownItemStyle}
                                                >
                                                    <span>⚙</span>
                                                    Admin Dashboard
                                                </Link>
                                            ) : (
                                                <>
                                                    <Link
                                                        to="/profile"
                                                        onClick={closeMenus}
                                                        style={dropdownItemStyle}
                                                    >
                                                        <span>♙</span>
                                                        My Profile
                                                    </Link>

                                                    <Link
                                                        to="/orders"
                                                        onClick={closeMenus}
                                                        style={dropdownItemStyle}
                                                    >
                                                        <span>▤</span>
                                                        My Orders
                                                    </Link>

                                                    <Link
                                                        to="/profile#saved-addresses"
                                                        onClick={closeMenus}
                                                        style={dropdownItemStyle}
                                                    >
                                                        <span>📍</span>
                                                        Saved Addresses
                                                    </Link>

                                                    <Link
                                                        to="/wishlist"
                                                        onClick={closeMenus}
                                                        style={dropdownItemStyle}
                                                    >
                                                        <span>♡</span>
                                                        My Wishlist
                                                    </Link>
                                                </>
                                            )}

                                            <button
                                                type="button"
                                                className="market-dropdown-logout"
                                                onClick={handleLogout}
                                                style={dropdownItemStyle}
                                            >
                                                <span>⇥</span>
                                                Logout
                                            </button>

                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <Link
                                to="/login"
                                className="market-login"
                            >
                                <span>♙</span>
                                Login
                            </Link>
                        )}
                        <div
                            className="market-dropdown"
                            style={{ position: 'relative' }}
                        >
                            <button
                                type="button"
                                className="market-more-trigger"
                                style={modernButtonStyle}
                                onClick={() => {
                                    setShowMoreMenu((previous) => !previous);
                                    setShowAccountMenu(false);
                                }}
                                aria-expanded={showMoreMenu}
                            >
                                <span>More</span>

                                <span className="market-dropdown-arrow">
                                    {showMoreMenu ? '▲' : '▼'}
                                </span>
                            </button>

                            {showMoreMenu && (
                                <div
                                    className="market-dropdown-menu market-more-menu"
                                    style={{
                                        ...dropdownPanelStyle,
                                        width: '220px',
                                        minWidth: '220px'
                                    }}
                                >
                                    <div style={dropdownContentStyle}>

                                        <Link
                                            to="/products"
                                            onClick={closeMenus}
                                            style={dropdownItemStyle}
                                        >
                                            <span>▦</span>
                                            Explore Products
                                        </Link>

                                        <div
                                            className="market-dropdown-info"
                                            style={{
                                                ...dropdownItemStyle,
                                                cursor: 'default'
                                            }}
                                        >
                                            <span>✓</span>
                                            Secure Shopping
                                        </div>

                                        <div
                                            className="market-dropdown-info"
                                            style={{
                                                ...dropdownItemStyle,
                                                cursor: 'default'
                                            }}
                                        >
                                            <span>✦</span>
                                            Great Deals Every Day
                                        </div>

                                    </div>
                                </div>
                            )}
                        </div>
                        <Link
                            to="/cart"
                            className="market-cart"
                            aria-label={`Cart, ${cartCount} different products`}
                        >
                            <span className="market-cart-icon">
                                🛒

                                {cartCount > 0 && (
                                    <span className="market-cart-badge">
                                        {cartCount > 99 ? '99+' : cartCount}
                                    </span>
                                )}
                            </span>

                            <span>Cart</span>
                        </Link>

                    </div>
                </div>
            </div>
            <div className="market-category-section">
                <div className="market-category-inner">

                    <button
                        type="button"
                        className="market-category"
                        onClick={() => navigate('/products')}
                    >
                        <span className="market-category-icon">▦</span>
                        <span className="market-category-name">All</span>
                    </button>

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
            <div className="market-trust-strip">
                <span>✦ Great deals. Every day.</span>
                <span>✓ Secure shopping</span>
                <span>↗ Discover more for less</span>
            </div>

        </header>
    );
}
export default Navbar;
