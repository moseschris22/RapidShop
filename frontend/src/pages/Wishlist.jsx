import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../services/api';
import '../styles/Wishlist.css';
function Wishlist() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [removingId, setRemovingId] = useState('');
    const token =
        localStorage.getItem('rapidshop_token') ||
        sessionStorage.getItem('rapidshop_token');
    const fetchWishlist = async () => {
        try {
            setLoading(true);
            setError('');
            const response = await API.get('/wishlist', {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            setProducts(response.data.products || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Failed to load wishlist.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWishlist();
    }, []);
    const handleRemove = async (productId) => {
        try {
            setRemovingId(productId);
            setError('');

            await API.delete(`/wishlist/remove/${productId}`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setProducts(prev =>
                prev.filter(product => product._id !== productId)
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Failed to remove product.'
            );
        } finally {
            setRemovingId('');
        }
    };

    if (loading) {
        return (
            <div className="wishlist-message">
                Loading your wishlist...
            </div>
        );
    }

    return (
        <div className="wishlist-page">
            <div className="wishlist-header">
                <div>
                    <p className="wishlist-eyebrow">YOUR COLLECTION</p>
                    <h1>My Wishlist</h1>
                    <p>
                        Your favourite products, all in one place.
                    </p>
                </div>

                <span className="wishlist-count">
                    {products.length} Items
                </span>
            </div>

            {error && (
                <div className="wishlist-error" role="alert">
                    {error}
                </div>
            )}

            {products.length === 0 ? (
                <div className="wishlist-empty">
                    <h2>Your wishlist is empty</h2>
                    <p>
                        You haven't saved any favourite products yet.
                    </p>
                    <Link to="/products" className="wishlist-shop-btn">
                        Explore Products
                    </Link>
                </div>
            ) : (
                <div className="wishlist-grid">
                    {products.map(product => (
                        <div
                            className="wishlist-card"
                            key={product._id}
                        >
                            <Link to={`/products/${product._id}`}>
                                <div className="wishlist-image">
                                    <img
                                        src={
                                            product.images?.[0] ||
                                            product.image ||
                                            '/placeholder.png'
                                        }
                                        alt={product.name}
                                    />
                                </div>
                            </Link>

                            <div className="wishlist-info">
                                <Link
                                    to={`/products/${product._id}`}
                                    className="wishlist-product-name"
                                >
                                    {product.name}
                                </Link>

                                <p className="wishlist-price">
                                    ₹{Number(product.price).toLocaleString('en-IN')}
                                </p>

                                <p className={
                                    product.stock > 0
                                        ? 'wishlist-in-stock'
                                        : 'wishlist-out-stock'
                                }>
                                    {product.stock > 0
                                        ? 'In Stock'
                                        : 'Out of Stock'}
                                </p>

                                <div className="wishlist-actions">
                                    <Link
                                        to={`/products/${product._id}`}
                                        className="wishlist-view-btn"
                                    >
                                        View Product
                                    </Link>

                                    <button
                                        type="button"
                                        className="wishlist-remove-btn"
                                        onClick={() =>
                                            handleRemove(product._id)
                                        }
                                        disabled={
                                            removingId === product._id
                                        }
                                    >
                                        {removingId === product._id
                                            ? 'Removing...'
                                            : 'Remove'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
export default Wishlist;
