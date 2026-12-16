
import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import '../styles/ProductDetails.css';

const API_URL = 'http://localhost:3000/api/products';
const CART_API_URL = 'http://localhost:3000/api/cart';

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

  const [product, setProduct] = useState(null);
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const [addingToCart, setAddingToCart] = useState(false);

  // Review states
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');

  const [savedReviews, setSavedReviews] = useState([]);

  // ==========================================
  // FETCH PRODUCT FROM MONGODB
  // ==========================================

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
        setShowReviewForm(false);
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

  // ==========================================
  // LOADING AND ERROR STATES
  // ==========================================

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

  // ==========================================
  // PRODUCT INFORMATION
  // ==========================================

  const categoryName = product.category?.name || 'General';

  const price = Number(product.price) || 0;
  const stock = Number(product.stock) || 0;

  const rating = Number(product.rating) || 0;
  const reviewCount = Number(product.reviews) || 0;

  const oldPrice = Number(product.oldPrice) || 0;

  const discount =
    oldPrice > price && oldPrice > 0
      ? Math.round(((oldPrice - price) / oldPrice) * 100)
      : 0;

  const similarProducts = allProducts
    .filter(
      (item) =>
        item.category?._id === product.category?._id &&
        item._id !== product._id
    )
    .slice(0, 4);

  // ==========================================
  // ADD TO CART - BACKEND API
  // ==========================================

  const handleAddToCart = async () => {
    if (stock <= 0) {
      setMessage('Sorry, this product is out of stock.');
      return false;
    }

    if (quantity < 1 || quantity > stock) {
      setMessage('Requested quantity exceeds available stock.');
      return false;
    }

    const token =
      localStorage.getItem('rapidshop_token') ||
      sessionStorage.getItem('rapidshop_token');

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

      setMessage('Product added to cart successfully!');
      return true;

    } catch (err) {
      setMessage(err.message || 'Something went wrong.');
      return false;

    } finally {
      setAddingToCart(false);
    }
  };

  // ==========================================
  // BUY NOW
  // ==========================================

  const handleBuyNow = async () => {
    const addedSuccessfully = await handleAddToCart();

    if (addedSuccessfully) {
      navigate('/cart');
    }
  };

  // ==========================================
  // SUBMIT CUSTOMER REVIEW
  // ==========================================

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

  // ==========================================
  // SAMPLE CUSTOMER REVIEWS
  // ==========================================

  const sampleReviews = [
    {
      name: 'Arun Kumar',
      date: 'December 10, 2026',
      rating: 5,
      comment:
        'Excellent product! The quality is impressive and the overall shopping experience was smooth.',
    },
    {
      name: 'Priya S',
      date: 'December 5, 2026',
      rating: 4,
      comment:
        'Really good quality for the price. The product looks exactly as expected.',
    },
    {
      name: 'Rahul M',
      date: 'November 28, 2026',
      rating: 5,
      comment:
        'Very happy with this purchase. Good value for money. Would definitely recommend it.',
    },
  ];

  const allReviews = [...savedReviews, ...sampleReviews];

  // ==========================================
  // PAGE DESIGN
  // ==========================================

  return (
    <div className="product-detail-page">

      {/* BREADCRUMB */}

      <div className="detail-breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/products">Products</Link>
        <span>/</span>
        <span>{product.name}</span>
      </div>

      {/* PRODUCT INFORMATION */}

      <section className="detail-container">

        <div className="detail-image-section">

          {product.badge && (
            <span className="detail-badge">
              {product.badge}
            </span>
          )}

          <div className="detail-image">
            <img
              src={product.image}
              alt={product.name}
              onError={(event) => {
                event.currentTarget.src =
                  'https://placehold.co/600x400?text=Image+Unavailable';
              }}
            />
          </div>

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

          {/* QUANTITY SELECTOR */}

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

          {/* PRODUCT ACTIONS */}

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

          {/* DELIVERY INFORMATION */}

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

      {/* SIMILAR PRODUCTS */}

      <section className="similar-products">

        <div className="similar-heading">

          <div>
            <span>MORE TO EXPLORE</span>
            <h2>You May Also Like</h2>
            <p>
              Discover more products selected for you.
            </p>
          </div>

          <Link to="/products">
            View All Products →
          </Link>

        </div>

        <div className="similar-product-grid">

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
                    src={item.image}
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

                    {item.oldPrice > item.price && (
                      <del>
                        ₹{Number(item.oldPrice).toLocaleString('en-IN')}
                      </del>
                    )}
                  </div>

                  <Link
                    to={`/products/${item._id}`}
                    className="similar-view-button"
                  >
                    View Product
                  </Link>

                </div>

              </article>

            ))
          ) : (
            <p>
              There are no similar products available right now.
            </p>
          )}

        </div>

      </section>

      {/* CUSTOMER REVIEWS */}

      <section className="customer-reviews">

        <div className="reviews-heading">

          <div>
            <span>WHAT CUSTOMERS SAY</span>
            <h2>Customer Reviews</h2>
            <p>
              Feedback from our shopping community.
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

        {/* REVIEW SUMMARY */}

        <div className="reviews-summary">

          <div className="reviews-overall">

            <strong>
              {rating > 0 ? rating.toFixed(1) : 'New'}
            </strong>

            <div className="review-stars">
              ★★★★★
            </div>

            <p>
              Based on {reviewCount} reviews
            </p>

          </div>

          <div className="rating-breakdown">

            {[5, 4, 3, 2, 1].map((star, index) => {
              const percentages = [75, 15, 6, 3, 1];

              return (
                <div className="rating-row" key={star}>
                  <span>{star} ★</span>

                  <div className="rating-track">
                    <div
                      style={{
                        width: `${percentages[index]}%`,
                      }}
                    ></div>
                  </div>

                  <span>{percentages[index]}%</span>
                </div>
              );
            })}

          </div>

        </div>

        {/* WRITE REVIEW FORM */}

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

        {/* DISPLAY CUSTOMER REVIEWS */}

        <div className="review-list">

          {allReviews.map((review, index) => (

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
                {'★'.repeat(review.rating)}
                <span>
                  {'★'.repeat(5 - review.rating)}
                </span>
              </div>

              {review.title && <h4>{review.title}</h4>}

              <p>{review.comment}</p>

              <small>✓ Customer Review</small>

            </article>

          ))}

        </div>

      </section>

    </div>
  );
}

export default ProductDetails;
