import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../services/api';
import { useCart } from '../context/CartContext';
import '../styles/Cart.css';
const API_URL = API_BASE_URL;
function Cart() {
  const navigate = useNavigate();
  const { refreshCart } = useCart();
  const [cartItems, setCartItems] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponMessage, setCouponMessage] = useState('');
  const getToken = () =>
    localStorage.getItem('rapidshop_token') ||
    sessionStorage.getItem('rapidshop_token');
  const apiRequest = async (endpoint, options = {}) => {
    const token = getToken();
    if (!token) {
      throw new Error('Please login to access your shopping cart.');
    }
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong.');
    }

    return data;
  };
  const fetchCart = async () => {
    try {
      setLoading(true);
      setMessage('');

      const data = await apiRequest('/cart');

      const items = (data.items || [])
        .filter((item) => item.product)
        .map((item) => {
          const product = item.product;

          return {
            id: product._id,
            name: product.name,
            description: product.description,
            price: Number(product.price),
            image: product.image,
            images: product.images || [],
            stock: Number(product.stock),
            category: product.category?.name || 'General',
            quantity: Number(item.quantity),
          };
        });

      setCartItems(items);
      await refreshCart();
    } catch (error) {
      setMessage(error.message);
      setCartItems([]);

      await refreshCart();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);
  const toggleSelection = (id) => {
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((selectedId) => selectedId !== id)
        : [...previous, id]
    );

    setAppliedCoupon(null);
    setCouponMessage('');
  };
  const toggleSelectAll = () => {
    if (selectedIds.length === cartItems.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(cartItems.map((item) => item.id));
    }

    setAppliedCoupon(null);
    setCouponMessage('');
  };
  const selectedItems = cartItems.filter((item) =>
    selectedIds.includes(item.id)
  );
  const handleApplyCoupon = async () => {
    const code = couponCode.trim().toUpperCase();

    if (!code) {
      setCouponMessage('Please enter a coupon code.');
      return;
    }

    if (selectedItems.length === 0) {
      setCouponMessage(
        'Please select products before applying a coupon.'
      );
      return;
    }

    try {
      setCouponLoading(true);
      setCouponMessage('');
      setAppliedCoupon(null);

      const data = await apiRequest('/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({
          code,
          productIds: selectedItems.map((item) => item.id),
        }),
      });

      setAppliedCoupon(data);
      setCouponCode(data.couponCode || code);

      setCouponMessage(
        data.message || 'Coupon applied successfully!'
      );
    } catch (error) {
      setAppliedCoupon(null);

      setCouponMessage(
        error.message || 'Invalid coupon code.'
      );
    } finally {
      setCouponLoading(false);
    }
  };
  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponMessage('Coupon removed.');
  };
  const updateQuantity = async (id, change) => {
    const item = cartItems.find((product) => product.id === id);

    if (!item) return;

    const newQuantity = item.quantity + change;

    if (newQuantity < 1) return;

    if (newQuantity > item.stock) {
      setMessage(
        `Only ${item.stock} units are available for ${item.name}.`
      );
      return;
    }

    try {
      setUpdating(true);
      setMessage('');

      await apiRequest('/cart/update', {
        method: 'PUT',
        body: JSON.stringify({
          productId: id,
          quantity: newQuantity,
        }),
      });

      setCartItems((previous) =>
        previous.map((product) =>
          product.id === id
            ? { ...product, quantity: newQuantity }
            : product
        )
      );
      await refreshCart();

      setAppliedCoupon(null);
      setCouponMessage(
        'Cart quantity changed. Please apply your coupon again.'
      );
    } catch (error) {
      setMessage(error.message);
    } finally {
      setUpdating(false);
    }
  };
  const removeItem = async (id) => {
    try {
      setUpdating(true);
      setMessage('');

      await apiRequest('/cart/remove', {
        method: 'DELETE',
        body: JSON.stringify({
          productId: id,
        }),
      });

      setCartItems((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setSelectedIds((previous) =>
        previous.filter((selectedId) => selectedId !== id)
      );
      await refreshCart();

      setAppliedCoupon(null);
      setCouponMessage('');

      setMessage('Product removed from your cart.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setUpdating(false);
    }
  };
  const clearCart = async () => {
    if (cartItems.length === 0) return;

    try {
      setUpdating(true);
      setMessage('');

      await Promise.all(
        cartItems.map((item) =>
          apiRequest('/cart/remove', {
            method: 'DELETE',
            body: JSON.stringify({
              productId: item.id,
            }),
          })
        )
      );

      setCartItems([]);
      setSelectedIds([]);
      setAppliedCoupon(null);
      setCouponCode('');
      setCouponMessage('');
      await refreshCart();

      setMessage('Your cart has been cleared.');
    } catch (error) {
      setMessage(error.message);
      await fetchCart();
    } finally {
      setUpdating(false);
    }
  };
  const totalItems = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const selectedQuantity = selectedItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const selectedSubtotal = selectedItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const fullSubtotal = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );
  const discountAmount = appliedCoupon
    ? Math.max(0, Number(appliedCoupon.discount) || 0)
    : 0;

  const couponFinalAmount = Number(appliedCoupon?.finalAmount);

  const finalTotal = appliedCoupon
    ? (
        Number.isFinite(couponFinalAmount)
          ? Math.max(0, couponFinalAmount)
          : Math.max(0, selectedSubtotal - discountAmount)
      )
    : selectedSubtotal;

  const formatPrice = (price) =>
    `₹${Number(price).toLocaleString('en-IN')}`;

  const goToCheckout = (items, mode) => {
    if (items.length === 0) {
      setMessage('Please select at least one product.');
      return;
    }

    const selectedProductIds = items.map((item) => item.id);
    const couponMatchesSelection =
      appliedCoupon &&
      selectedProductIds.length === selectedIds.length &&
      selectedProductIds.every((id) => selectedIds.includes(id));
    navigate('/checkout', {
      state: {
        checkoutMode: mode,
        checkoutItems: items,
        productIds: selectedProductIds,

        couponCode: couponMatchesSelection
          ? appliedCoupon.couponCode
          : '',

        couponDetails: couponMatchesSelection
          ? appliedCoupon
          : null,
      },
    });
  };
  const handleBuySelected = () => {
    goToCheckout(selectedItems, 'selected');
  };

  const handleBuyAll = () => {
    goToCheckout(cartItems, 'all');
  };
  const allSelected =
    cartItems.length > 0 &&
    selectedIds.length === cartItems.length;

  if (loading) {
    return (
      <div className="cart-page">
        <div className="cart-empty">
          <h2>Loading your shopping cart...</h2>
          <p>Please wait while we retrieve your products.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">

      <div className="cart-header">
        <div>
          <span className="cart-eyebrow">
            YOUR RAPIDSHOP BAG
          </span>

          <h1>My Shopping Cart</h1>

          <p>
            Review your selected products before checkout.
          </p>
        </div>

        <div className="cart-header-icon">🛍</div>
      </div>

      {message && (
        <div className="cart-message" role="status">
          {message}
        </div>
      )}

      {cartItems.length === 0 ? (
        <div className="cart-empty">

          <div className="cart-empty-icon">🛒</div>

          <span>YOUR CART IS WAITING</span>

          <h2>Your shopping bag is empty</h2>

          <p>
            Looks like you haven't added anything to your cart yet.
            Explore our collections and find something you love.
          </p>

          <Link to="/products" className="cart-shop-btn">
            Explore Products →
          </Link>

        </div>
      ) : (

        <div className="cart-layout">

          <section className="cart-products-section">

            <div className="cart-products-heading">

              <div>
                <h2>Shopping Bag</h2>

                <p>
                  {totalItems} total units in your cart
                </p>
              </div>

              <button
                type="button"
                onClick={clearCart}
                className="cart-clear-btn"
                disabled={updating}
              >
                Clear Cart
              </button>

            </div>

            <div className="cart-select-all">

              <label>
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                />

                <span>Select All Products</span>
              </label>

              <span>
                {selectedItems.length} of {cartItems.length} products selected
              </span>

            </div>

            <div className="cart-products-list">

              {cartItems.map((item) => (

                <article
                  className="cart-product-card"
                  key={item.id}
                >

                  <div className="cart-select-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(item.id)}
                      onChange={() => toggleSelection(item.id)}
                      aria-label={`Select ${item.name}`}
                    />
                  </div>

                  <div className="cart-product-image">

                    <img
                      src={
                        item.images?.[0] ||
                        item.image ||
                        'https://placehold.co/300x300?text=No+Image'
                      }
                      alt={item.name}
                      onError={(event) => {
                        event.currentTarget.src =
                          'https://placehold.co/300x300?text=Image+Unavailable';
                      }}
                    />

                  </div>

                  <div className="cart-product-details">

                    <span className="cart-product-category">
                      {item.category}
                    </span>

                    <h3>{item.name}</h3>

                    <strong className="cart-product-price">
                      {formatPrice(item.price)}
                    </strong>

                    <div className="cart-product-actions">

                      <div className="cart-quantity-control">

                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, -1)}
                          disabled={
                            updating || item.quantity <= 1
                          }
                        >
                          −
                        </button>

                        <span>{item.quantity}</span>

                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, 1)}
                          disabled={
                            updating || item.quantity >= item.stock
                          }
                        >
                          +
                        </button>

                      </div>

                      <button
                        type="button"
                        className="cart-remove-btn"
                        onClick={() => removeItem(item.id)}
                        disabled={updating}
                      >
                        Remove
                      </button>

                    </div>

                  </div>

                  <div className="cart-item-total">

                    <span>Item Total</span>

                    <strong>
                      {formatPrice(item.price * item.quantity)}
                    </strong>

                  </div>

                </article>

              ))}

            </div>

            <Link
              to="/products"
              className="cart-continue-link"
            >
              ← Continue Shopping
            </Link>

          </section>

          <aside className="cart-summary">

            <span className="cart-summary-eyebrow">
              YOUR ORDER
            </span>

            <h2>Price Details</h2>

            <div className="cart-coupon-section">

              <h3>Have a Coupon?</h3>

              <div className="cart-coupon-input">

                <input
                  type="text"
                  placeholder="Enter coupon code"
                  value={couponCode}
                  onChange={(event) => {
                    setCouponCode(
                      event.target.value.toUpperCase()
                    );

                    setAppliedCoupon(null);
                    setCouponMessage('');
                  }}
                  disabled={couponLoading}
                  maxLength={30}
                />

                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={
                    couponLoading ||
                    appliedCoupon !== null
                  }
                >
                  {couponLoading ? 'Applying...' : 'Apply'}
                </button>

              </div>

              {appliedCoupon && (
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  className="cart-remove-coupon"
                >
                  Remove Coupon
                </button>
              )}

              {couponMessage && (
                <p
                  className="cart-coupon-message"
                  role="status"
                >
                  {couponMessage}
                </p>
              )}

            </div>

            <div className="cart-summary-row">

              <span>Products in Cart</span>

              <strong>
                {formatPrice(fullSubtotal)}
              </strong>

            </div>

            <div className="cart-summary-row">

              <span>
                Selected Products ({selectedQuantity} units)
              </span>

              <strong>
                {formatPrice(selectedSubtotal)}
              </strong>

            </div>

            <div className="cart-summary-row">

              <span>Delivery Charges</span>

              <strong className="cart-free-delivery">
                FREE
              </strong>

            </div>

            {appliedCoupon && (
              <div className="cart-summary-row cart-discount-row">

                <span>
                  Coupon Discount ({appliedCoupon.couponCode})
                </span>

                <strong>
                  - {formatPrice(discountAmount)}
                </strong>

              </div>
            )}

            <div className="cart-summary-divider"></div>

            <div className="cart-summary-total">

              <span>Final Amount</span>

              <strong>
                {formatPrice(finalTotal)}
              </strong>

            </div>

            <div className="cart-savings">
              ✦ Enjoy free delivery on your order!
            </div>

            <button
              type="button"
              className="cart-checkout-btn"
              onClick={handleBuySelected}
              disabled={
                selectedItems.length === 0 || updating
              }
            >
              Buy Selected ({selectedItems.length}) →
            </button>

            <button
              type="button"
              className="cart-buy-all-btn"
              onClick={handleBuyAll}
              disabled={updating}
            >
              Proceed to Checkout – All Products
            </button>

            <div className="cart-security-note">

              <span>🔒</span>

              Secure checkout experience

            </div>

          </aside>

        </div>
      )}

    </div>
  );
}
export default Cart;
