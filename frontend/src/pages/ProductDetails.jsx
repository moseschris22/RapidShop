import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../services/api';
import { useCart } from '../context/CartContext';
import '../styles/ProductDetails.css';
const API_URL = `${API_BASE_URL}/products`;
const CART_API_URL = `${API_BASE_URL}/cart`;
const ADDRESSES_API_URL = `${API_BASE_URL}/auth/addresses`;
const WISHLIST_API_URL = `${API_BASE_URL}/wishlist`;
const getSavedReviews = (productId) => {
    try {
        const storedReviews = localStorage.getItem(
            `rapidshop_reviews_${productId}`
        );
        return storedReviews ? JSON.parse(storedReviews) : [];
    } catch {
        return [];
    }
};
function ProductDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { refreshCart } = useCart();
    const similarSliderRef = useRef(null);
    const [product, setProduct] = useState(null);
    const [allProducts, setAllProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [quantity, setQuantity] = useState(1);
    const [message, setMessage] = useState('');
    const [addingToCart, setAddingToCart] = useState(false);
    const [isWishlisted, setIsWishlisted] = useState(false);
    const [updatingWishlist, setUpdatingWishlist] = useState(false);
    const [wishlistMessage, setWishlistMessage] = useState('');
    const [selectedImageIndex, setSelectedImageIndex] = useState(0);
    const [addresses, setAddresses] = useState([]);
    const [selectedAddressId, setSelectedAddressId] = useState('');
    const [addressLoading, setAddressLoading] = useState(true);
    const [addressError, setAddressError] = useState('');
    const [showReviewForm, setShowReviewForm] = useState(false);
    const [reviewName, setReviewName] = useState('');
    const [reviewRating, setReviewRating] = useState(5);
    const [reviewTitle, setReviewTitle] = useState('');
    const [reviewComment, setReviewComment] = useState('');
    const [savedReviews, setSavedReviews] = useState([]);
    const [isZoomed, setIsZoomed] = useState(false);
    const [zoomPosition, setZoomPosition] = useState({
        x: 50,
        y: 50,
    });
    const getToken = () =>
        localStorage.getItem('rapidshop_token') ||
        sessionStorage.getItem('rapidshop_token');
    useEffect(() => {
        const controller = new AbortController();
        const fetchProduct = async () => {
            try {
                setLoading(true);
                setError('');
                setProduct(null);
                const [productResponse, productsResponse] = await Promise.all([
                    fetch(`${API_URL}/${id}`, {
                        signal: controller.signal,
                    }),
                    fetch(API_URL, {
                        signal: controller.signal,
                    }),
                ]);
                const productData = await productResponse.json();
                const productsData = await productsResponse.json();
                if (!productResponse.ok) {
                    throw new Error(
                        productData.message || 'Unable to retrieve this product.'
                    );
                }
                if (!productsResponse.ok) {
                    throw new Error(
                        productsData.message || 'Unable to retrieve similar products.'
                    );
                }
                setProduct(productData.product);
                setAllProducts(
                    Array.isArray(productsData.products)
                        ? productsData.products
                        : []
                );
                setSavedReviews(getSavedReviews(id));
                setQuantity(1);
                setMessage('');
                setWishlistMessage('');
                setShowReviewForm(false);
                setIsZoomed(false);
                setSelectedImageIndex(0);
            } catch (err) {
                if (err.name !== 'AbortError') {
                    setError(err.message || 'Something went wrong.');
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };
        fetchProduct();

        return () => controller.abort();
    }, [id]);
    useEffect(() => {
        const controller = new AbortController();
        const fetchAddresses = async () => {
            try {
                setAddressLoading(true);
                setAddressError('');
                const token = getToken();
                if (!token) {
                    setAddresses([]);
                    setSelectedAddressId('');
                    return;
                }
                const response = await fetch(ADDRESSES_API_URL, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    signal: controller.signal,
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || 'Unable to retrieve saved addresses.'
                    );
                }

                const savedAddresses = Array.isArray(data.addresses)
                    ? data.addresses
                    : [];

                setAddresses(savedAddresses);

                const defaultAddress = savedAddresses.find(
                    (address) => address.isDefault
                );

                if (defaultAddress) {
                    setSelectedAddressId(defaultAddress._id);
                } else if (savedAddresses.length > 0) {
                    setSelectedAddressId(savedAddresses[0]._id);
                } else {
                    setSelectedAddressId('');
                }
            } catch (err) {
                if (err.name !== 'AbortError') {
                    setAddressError(
                        err.message || 'Unable to load saved addresses.'
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setAddressLoading(false);
                }
            }
        };

        fetchAddresses();

        return () => controller.abort();
    }, []);
    useEffect(() => {
        const controller = new AbortController();

        const checkWishlist = async () => {
            const token = getToken();

            if (!token) {
                setIsWishlisted(false);
                return;
            }

            try {
                const response = await fetch(WISHLIST_API_URL, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    signal: controller.signal,
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || 'Unable to check wishlist.'
                    );
                }

                const wishlistProducts = Array.isArray(data.products)
                    ? data.products
                    : [];

                setIsWishlisted(
                    wishlistProducts.some(
                        (item) => item._id === id
                    )
                );
            } catch (err) {
                if (err.name !== 'AbortError') {
                    console.error('Wishlist check error:', err);
                }
            }
        };

        checkWishlist();

        return () => controller.abort();
    }, [id]);
    const productImages = product
        ? (
            product.images?.length > 0
                ? product.images
                : product.image
                    ? [product.image]
                    : []
        )
        : [];

    const selectedImage =
        productImages[selectedImageIndex] || productImages[0] || '';
    const handleImageMouseMove = (event) => {
        const imageContainer = event.currentTarget;
        const rect = imageContainer.getBoundingClientRect();

        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;

        setZoomPosition({
            x: Math.max(0, Math.min(100, x)),
            y: Math.max(0, Math.min(100, y)),
        });
    };
    const handleImageSelect = (index) => {
        setSelectedImageIndex(index);
        setIsZoomed(false);
    };
    const slideSimilarProducts = (direction) => {
        if (!similarSliderRef.current) return;

        const slider = similarSliderRef.current;

        slider.scrollBy({
            left: direction * slider.clientWidth * 0.8,
            behavior: 'smooth',
        });
    };

    if (loading) {
        return (
            <div className="detail-not-found">
                <h2>Loading Product...</h2>
                <p>Please wait while we retrieve the product.</p>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className="detail-not-found">
                <h2>Product Not Found</h2>
                <p>{error || 'Sorry, this product is not available.'}</p>
                <Link to="/products">Explore Products</Link>
            </div>
        );
    }

    const categoryName = product.category?.name || 'General';
    const price = Number(product.price) || 0;
    const stock = Number(product.stock) || 0;
    const oldPrice = Number(product.oldPrice) || 0;

    const discount =
        oldPrice > price && oldPrice > 0
            ? Math.round(((oldPrice - price) / oldPrice) * 100)
            : 0;

    const selectedAddress = addresses.find(
        (address) => address._id === selectedAddressId
    );
    const reviewCount = savedReviews.length;

    const averageRating =
        reviewCount > 0
            ? savedReviews.reduce(
                (total, review) => total + Number(review.rating || 0),
                0
            ) / reviewCount
            : 0;

    const rating =
        averageRating > 0
            ? averageRating
            : Number(product.rating) || 0;

    const ratingDistribution = [5, 4, 3, 2, 1].map((star) => {
        const count = savedReviews.filter(
            (review) => Number(review.rating) === star
        ).length;

        return {
            star,
            count,
            percentage:
                reviewCount > 0
                    ? Math.round((count / reviewCount) * 100)
                    : 0,
        };
    });
    const similarProducts = allProducts.filter(
        (item) =>
            item.category?._id === product.category?._id &&
            item._id !== product._id
    );
    const handleAddToCart = async () => {
        if (stock <= 0) {
            setMessage('Sorry, this product is out of stock.');
            return false;
        }

        if (quantity < 1 || quantity > stock) {
            setMessage('Requested quantity exceeds available stock.');
            return false;
        }

        const token = getToken();

        if (!token) {
            setMessage('Please login before adding products to your cart.');
            return false;
        }

        try {
            setAddingToCart(true);
            setMessage('');

            const response = await fetch(`${CART_API_URL}/add`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    productId: product._id,
                    quantity: quantity,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to add product to cart.'
                );
            }
            await refreshCart();

            setMessage('Product added to cart successfully!');
            return true;
        } catch (err) {
            setMessage(err.message || 'Something went wrong.');
            return false;
        } finally {
            setAddingToCart(false);
        }
    };
    const handleWishlist = async () => {
        const token = getToken();

        if (!token) {
            navigate('/login');
            return;
        }

        try {
            setUpdatingWishlist(true);
            setWishlistMessage('');

            let response;

            if (isWishlisted) {
                response = await fetch(
                    `${WISHLIST_API_URL}/remove/${product._id}`,
                    {
                        method: 'DELETE',
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );
            } else {
                response = await fetch(
                    `${WISHLIST_API_URL}/add`,
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({
                            productId: product._id,
                        }),
                    }
                );
            }

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to update wishlist.'
                );
            }

            setIsWishlisted(!isWishlisted);

            setWishlistMessage(
                isWishlisted
                    ? 'Product removed from wishlist.'
                    : 'Product added to wishlist successfully!'
            );
        } catch (err) {
            setWishlistMessage(
                err.message || 'Something went wrong.'
            );
        } finally {
            setUpdatingWishlist(false);
        }
    };
    const handleBuyNow = async () => {
        const addedSuccessfully = await handleAddToCart();

        if (addedSuccessfully) {
            navigate('/cart');
        }
    };
    const handleReviewSubmit = (event) => {
        event.preventDefault();

        const newReview = {
            name: reviewName.trim(),
            title: reviewTitle.trim(),
            rating: Number(reviewRating),
            comment: reviewComment.trim(),
            date: new Date().toLocaleDateString('en-IN'),
        };

        if (
            !newReview.name ||
            !newReview.title ||
            !newReview.comment
        ) {
            return;
        }

        const updatedReviews = [newReview, ...savedReviews];

        localStorage.setItem(
            `rapidshop_reviews_${product._id}`,
            JSON.stringify(updatedReviews)
        );

        setSavedReviews(updatedReviews);

        setReviewName('');
        setReviewTitle('');
        setReviewComment('');
        setReviewRating(5);
        setShowReviewForm(false);

        setMessage('Your review has been submitted successfully!');
    };

    return (
        <div className="product-detail-page">

            <div className="detail-breadcrumb">
                <Link to="/">Home</Link>
                <span>/</span>
                <Link to="/products">Products</Link>
                <span>/</span>
                <span>{product.name}</span>
            </div>

            <section className="detail-container">

                <div className="detail-image-section">

                    {product.badge && (
                        <span className="detail-badge">
                            {product.badge}
                        </span>
                    )}

                    <div
                        className="detail-image"
                        onMouseEnter={() => setIsZoomed(true)}
                        onMouseMove={handleImageMouseMove}
                        onMouseLeave={() => setIsZoomed(false)}
                    >
                        <img
                            src={
                                selectedImage ||
                                'https://placehold.co/600x400?text=No+Image'
                            }
                            alt={product.name}
                            onError={(event) => {
                                event.currentTarget.src =
                                    'https://placehold.co/600x400?text=Image+Unavailable';
                            }}
                        />

                        <span className="zoom-hint">
                            Move your mouse to zoom
                        </span>
                    </div>

                    {isZoomed && selectedImage && (
                        <div
                            className="detail-image-zoom"
                            style={{
                                backgroundImage: `url("${selectedImage}")`,
                                backgroundPosition: `${zoomPosition.x}% ${zoomPosition.y}%`,
                            }}
                            aria-label="Magnified product image"
                        />
                    )}

                    {productImages.length > 1 && (
                        <div className="detail-image-thumbnails">
                            {productImages.map((image, index) => (
                                <button
                                    type="button"
                                    key={`${image}-${index}`}
                                    className={`detail-image-thumbnail ${
                                        selectedImageIndex === index ? 'active' : ''
                                    }`}
                                    onClick={() => handleImageSelect(index)}
                                    aria-label={`View product image ${index + 1}`}
                                    aria-pressed={selectedImageIndex === index}
                                >
                                    <img
                                        src={image}
                                        alt={`${product.name} view ${index + 1}`}
                                        onError={(event) => {
                                            event.currentTarget.src =
                                                'https://placehold.co/100x100?text=Image';
                                        }}
                                    />
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="detail-image-caption">
                        <span>RAPIDSHOP EXCLUSIVE</span>
                        <strong>Quality you can trust.</strong>
                    </div>

                </div>

                <div className="detail-info">

                    <span className="detail-category">
                        {categoryName}
                    </span>

                    <h1>{product.name}</h1>

                    <div className="detail-rating">
                        <strong>
                            ★ {rating > 0 ? rating.toFixed(1) : 'New'}
                        </strong>

                        <span>
                            {reviewCount} customer reviews
                        </span>
                    </div>

                    <div className="detail-price">
                        <strong>
                            ₹{price.toLocaleString('en-IN')}
                        </strong>

                        {oldPrice > price && (
                            <>
                                <del>
                                    ₹{oldPrice.toLocaleString('en-IN')}
                                </del>

                                <span>{discount}% OFF</span>
                            </>
                        )}
                    </div>

                    <p className="detail-description">
                        {product.description}
                    </p>

                    <div className="detail-stock">
                        <span className="stock-dot"></span>

                        {stock > 0
                            ? `${stock} units available`
                            : 'Currently out of stock'}
                    </div>

                    <div className="detail-divider"></div>

                    <div className="detail-address-section">

                        <div className="detail-address-heading">
                            <div>
                                <span className="detail-address-label">
                                    DELIVER TO
                                </span>

                                <h3>Select Delivery Address</h3>
                            </div>

                            <span className="detail-address-icon">⌖</span>
                        </div>

                        {addressLoading ? (
                            <p className="detail-address-status">
                                Loading your saved addresses...
                            </p>
                        ) : !getToken() ? (
                            <div className="detail-address-empty">
                                <p>Please log in to select your delivery address.</p>
                                <Link to="/login">Login</Link>
                            </div>
                        ) : addressError ? (
                            <div className="detail-address-empty">
                                <p>{addressError}</p>
                                <Link to="/profile#saved-addresses">
                                    Manage Addresses
                                </Link>
                            </div>
                        ) : addresses.length === 0 ? (
                            <div className="detail-address-empty">
                                <p>You haven't added any delivery addresses yet.</p>
                                <Link to="/profile#saved-addresses">
                                    + Add Delivery Address
                                </Link>
                            </div>
                        ) : (
                            <>
                                <select
                                    className="detail-address-select"
                                    value={selectedAddressId}
                                    onChange={(event) =>
                                        setSelectedAddressId(event.target.value)
                                    }
                                >
                                    {addresses.map((address) => (
                                        <option
                                            key={address._id}
                                            value={address._id}
                                        >
                                            {address.fullName}
                                            {address.isDefault ? ' (Default)' : ''}
                                            {' - '}
                                            {address.city}
                                        </option>
                                    ))}
                                </select>

                                {selectedAddress && (
                                    <div className="detail-selected-address">
                                        <div className="detail-selected-address-top">
                                            <strong>{selectedAddress.fullName}</strong>

                                            {selectedAddress.isDefault && (
                                                <span>DEFAULT</span>
                                            )}
                                        </div>

                                        <p>
                                            {selectedAddress.addressLine}
                                        </p>

                                        <p>
                                            {selectedAddress.city},{' '}
                                            {selectedAddress.state} -{' '}
                                            {selectedAddress.postalCode}
                                        </p>

                                        <p>{selectedAddress.country}</p>

                                        <p className="detail-address-phone">
                                            Phone: {selectedAddress.phone}
                                        </p>
                                    </div>
                                )}

                                <Link
                                    to="/profile#saved-addresses"
                                    className="detail-manage-address"
                                >
                                    + Manage / Add Addresses
                                </Link>
                            </>
                        )}

                    </div>

                    <div className="detail-divider"></div>

                    <div className="detail-quantity">
                        <span>Quantity</span>

                        <div className="quantity-control">

                            <button
                                type="button"
                                disabled={quantity <= 1}
                                onClick={() =>
                                    setQuantity((current) => current - 1)
                                }
                                aria-label="Decrease quantity"
                            >
                                −
                            </button>

                            <strong>{quantity}</strong>

                            <button
                                type="button"
                                disabled={quantity >= stock}
                                onClick={() =>
                                    setQuantity((current) => current + 1)
                                }
                                aria-label="Increase quantity"
                            >
                                +
                            </button>

                        </div>
                    </div>

                    <button
                        type="button"
                        className="detail-wishlist-btn"
                        onClick={handleWishlist}
                        disabled={updatingWishlist}
                    >
                        {updatingWishlist
                            ? 'Please Wait...'
                            : isWishlisted
                                ? '♥ Remove from Wishlist'
                                : '♡ Add to Wishlist'}
                    </button>

                    {wishlistMessage && (
                        <p className="detail-message" role="status">
                            {wishlistMessage}
                        </p>
                    )}

                    <div className="detail-actions">

                        <button
                            type="button"
                            className="detail-add-cart"
                            onClick={handleAddToCart}
                            disabled={stock <= 0 || addingToCart}
                        >
                            {stock <= 0
                                ? 'Out of Stock'
                                : addingToCart
                                    ? 'Adding...'
                                    : 'Add to Cart'}
                        </button>

                        <button
                            type="button"
                            className="detail-buy-now"
                            onClick={handleBuyNow}
                            disabled={stock <= 0 || addingToCart}
                        >
                            {addingToCart ? 'Please Wait...' : 'Buy Now'}
                        </button>

                    </div>

                    {message && (
                        <p className="detail-message" role="status">
                            {message}
                        </p>
                    )}

                    <div className="detail-delivery">

                        <div>
                            <span>✓</span>
                            <p>
                                <strong>Secure Shopping</strong>
                                Safe and reliable shopping experience.
                            </p>
                        </div>

                        <div>
                            <span>↗</span>
                            <p>
                                <strong>Delivery Information</strong>
                                Delivery options available at checkout.
                            </p>
                        </div>

                        <div>
                            <span>₹</span>
                            <p>
                                <strong>Cash on Delivery</strong>
                                Pay when your order arrives.
                            </p>
                        </div>

                    </div>

                </div>

            </section>

            <section className="similar-products">

                <div className="similar-heading">

                    <div>
                        <span>MORE TO EXPLORE</span>
                        <h2>You May Also Like</h2>
                        <p>
                            Discover more products selected for you.
                        </p>
                    </div>

                    <div className="similar-heading-actions">

                        <Link to="/products">
                            View All Products →
                        </Link>

                        {similarProducts.length > 0 && (
                            <div className="similar-slider-buttons">

                                <button
                                    type="button"
                                    onClick={() => slideSimilarProducts(-1)}
                                    aria-label="Slide products left"
                                >
                                    ‹
                                </button>

                                <button
                                    type="button"
                                    onClick={() => slideSimilarProducts(1)}
                                    aria-label="Slide products right"
                                >
                                    ›
                                </button>

                            </div>
                        )}

                    </div>

                </div>

                <div
                    className="similar-product-grid"
                    ref={similarSliderRef}
                >

                    {similarProducts.length > 0 ? (
                        similarProducts.map((item) => (

                            <article
                                className="similar-product-card"
                                key={item._id}
                            >

                                <Link
                                    to={`/products/${item._id}`}
                                    className="similar-product-image"
                                >
                                    {item.badge && <span>{item.badge}</span>}

                                    <img
                                        src={
                                            item.images?.[0] ||
                                            item.image ||
                                            'https://placehold.co/500x400?text=No+Image'
                                        }
                                        alt={item.name}
                                        onError={(event) => {
                                            event.currentTarget.src =
                                                'https://placehold.co/500x400?text=Image+Unavailable';
                                        }}
                                    />
                                </Link>

                                <div className="similar-product-info">

                                    <small>
                                        {item.category?.name || 'General'}
                                    </small>

                                    <Link
                                        to={`/products/${item._id}`}
                                        className="similar-product-name"
                                    >
                                        {item.name}
                                    </Link>

                                    <div className="similar-product-rating">
                                        ★ {item.rating || 'New'}
                                    </div>

                                    <div className="similar-product-price">
                                        <strong>
                                            ₹{Number(item.price).toLocaleString('en-IN')}
                                        </strong>

                                        {Number(item.oldPrice) > Number(item.price) && (
                                            <del>
                                                ₹{Number(item.oldPrice).toLocaleString('en-IN')}
                                            </del>
                                        )}
                                    </div>

                                </div>

                            </article>

                        ))
                    ) : (
                        <p className="no-similar-products">
                            There are no similar products available right now.
                        </p>
                    )}

                </div>

            </section>

            <section className="customer-reviews">

                <div className="reviews-heading">

                    <div>
                        <span>WHAT CUSTOMERS SAY</span>
                        <h2>Customer Reviews</h2>
                        <p>
                            Feedback from customers who reviewed this product.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() =>
                            setShowReviewForm((visible) => !visible)
                        }
                    >
                        {showReviewForm
                            ? 'Close Review Form'
                            : 'Write a Review'}
                    </button>

                </div>

                <div className="reviews-summary">

                    <div className="reviews-overall">

                        <strong>
                            {reviewCount > 0 ? averageRating.toFixed(1) : 'New'}
                        </strong>

                        <div className="review-stars">
                            {reviewCount > 0
                                ? '★'.repeat(Math.round(averageRating))
                                : '☆☆☆☆☆'}
                        </div>

                        <p>
                            Based on {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
                        </p>

                    </div>

                    <div className="rating-breakdown">

                        {ratingDistribution.map((item) => (

                            <div className="rating-row" key={item.star}>

                                <span>{item.star} ★</span>

                                <div className="rating-track">
                                    <div
                                        style={{
                                            width: `${item.percentage}%`,
                                        }}
                                    ></div>
                                </div>

                                <span>{item.percentage}%</span>

                            </div>

                        ))}

                    </div>

                </div>

                {showReviewForm && (

                    <form
                        className="review-form"
                        onSubmit={handleReviewSubmit}
                    >

                        <h3>Share Your Experience</h3>

                        <label htmlFor="review-name">Your Name</label>

                        <input
                            id="review-name"
                            type="text"
                            value={reviewName}
                            onChange={(event) =>
                                setReviewName(event.target.value)
                            }
                            placeholder="Enter your name"
                            maxLength={60}
                            required
                        />

                        <label htmlFor="review-rating">Your Rating</label>

                        <select
                            id="review-rating"
                            value={reviewRating}
                            onChange={(event) =>
                                setReviewRating(Number(event.target.value))
                            }
                        >
                            <option value={5}>★★★★★ - Excellent</option>
                            <option value={4}>★★★★ - Very Good</option>
                            <option value={3}>★★★ - Good</option>
                            <option value={2}>★★ - Average</option>
                            <option value={1}>★ - Poor</option>
                        </select>

                        <label htmlFor="review-title">Review Title</label>

                        <input
                            id="review-title"
                            type="text"
                            value={reviewTitle}
                            onChange={(event) =>
                                setReviewTitle(event.target.value)
                            }
                            placeholder="Give your review a title"
                            maxLength={100}
                            required
                        />

                        <label htmlFor="review-comment">Your Review</label>

                        <textarea
                            id="review-comment"
                            value={reviewComment}
                            onChange={(event) =>
                                setReviewComment(event.target.value)
                            }
                            placeholder="Tell others about your experience..."
                            rows={4}
                            maxLength={1000}
                            required
                        />

                        <button type="submit">
                            Submit Review
                        </button>

                    </form>

                )}

                <div className="review-list">

                    {savedReviews.length > 0 ? (

                        savedReviews.map((review, index) => (

                            <article
                                className="customer-review-card"
                                key={`${review.name}-${review.date}-${index}`}
                            >

                                <div className="review-customer">

                                    <div className="review-avatar">
                                        {review.name.charAt(0).toUpperCase()}
                                    </div>

                                    <div>
                                        <strong>{review.name}</strong>
                                        <span>{review.date}</span>
                                    </div>

                                </div>

                                <div
                                    className="review-stars"
                                    aria-label={`${review.rating} out of 5 stars`}
                                >
                                    {'★'.repeat(Number(review.rating))}
                                    <span>
                                        {'★'.repeat(5 - Number(review.rating))}
                                    </span>
                                </div>

                                {review.title && <h4>{review.title}</h4>}

                                <p>{review.comment}</p>

                                <small>✓ Customer Review</small>

                            </article>

                        ))

                    ) : (

                        <div className="no-reviews">
                            <div className="no-reviews-icon">✦</div>
                            <h3>No Reviews Yet</h3>
                            <p>
                                This product has not received any reviews yet.
                                Be the first to share your experience!
                            </p>
                            <button
                                type="button"
                                onClick={() => setShowReviewForm(true)}
                            >
                                Write the First Review
                            </button>
                        </div>

                    )}

                </div>

            </section>

        </div>
    );
}
export default ProductDetails;
