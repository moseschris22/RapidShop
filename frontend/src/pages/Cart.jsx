
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/Cart.css';

const API_URL = 'http://localhost:3000/api';

function Cart() {
  const navigate = useNavigate();

  const [cartItems, setCartItems] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  // Get the logged-in customer's token
  const getToken = () =>
    localStorage.getItem('rapidshop_token') ||
    sessionStorage.getItem('rapidshop_token');

  // Common API request function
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

  // Load cart from MongoDB
  const fetchCart = async () => {
    try {
      setLoading(true);
      setMessage('');

      const data = await apiRequest('/cart');

      const items = (data.items || []).map((item) => {
        const product = item.product;

        return {
          id: product._id,
          name: product.name,
          description: product.description,
          price: Number(product.price),
          image: product.image,
          stock: Number(product.stock),
          category: product.category?.name || 'General',
          quantity: Number(item.quantity),
        };
      });

      setCartItems(items);
    } catch (error) {
      setMessage(error.message);
      setCartItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  // Select or deselect a product
  const toggleSelection = (id) => {
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((selectedId) => selectedId !== id)
        : [...previous, id]
    );
  };

  // Select or deselect all products
  const toggleSelectAll = () => {
    if (selectedIds.length === cartItems.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(cartItems.map((item) => item.id));
    }
  };

  const selectedItems = cartItems.filter((item) =>
    selectedIds.includes(item.id)
  );

  // Update quantity in MongoDB
  const updateQuantity = async (id, change) => {
    const item = cartItems.find((product) => product.id === id);

    if (!item) return;

    const newQuantity = item.quantity + change;

    if (newQuantity < 1) return;

    if (newQuantity > item.stock) {
      setMessage(`Only ${item.stock} units are available for ${item.name}.`);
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
    } catch (error) {
      setMessage(error.message);
    } finally {
      setUpdating(false);
    }
  };

  // Remove product from MongoDB
  const removeItem = async (id) => {
    try {
      setUpdating(true);
      setMessage('');

      await apiRequest('/cart/remove', {
        method: 'DELETE',
        body: JSON.stringify({ productId: id }),
      });

      setCartItems((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setSelectedIds((previous) =>
        previous.filter((selectedId) => selectedId !== id)
      );

      setMessage('Product removed from your cart.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setUpdating(false);
    }
  };

  // Clear all products from MongoDB cart
  const clearCart = async () => {
    if (cartItems.length === 0) return;

    try {
      setUpdating(true);
      setMessage('');

      await Promise.all(
        cartItems.map((item) =>
          apiRequest('/cart/remove', {
            method: 'DELETE',
            body: JSON.stringify({ productId: item.id }),
          })
        )
      );

      setCartItems([]);
      setSelectedIds([]);
      setMessage('Your cart has been cleared.');
    } catch (error) {
      setMessage(error.message);
      await fetchCart();
    } finally {
      setUpdating(false);
    }
  };

  // Price calculations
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

  const formatPrice = (price) =>
    `₹${Number(price).toLocaleString('en-IN')}`;

  // Prepare selected products for checkout
  const goToCheckout = (items, mode) => {
    if (items.length === 0) {
      setMessage('Please select at least one product.');
      return;
    }

    navigate('/checkout', {
      state: {
        checkoutMode: mode,
        checkoutItems: items,
        productIds: items.map((item) => item.id),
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

  // Loading screen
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
          <span className="cart-eyebrow">YOUR RAPIDSHOP BAG</span>
          <h1>My Shopping Cart</h1>
          <p>Review your selected products before checkout.</p>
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
                <p>{totalItems} total units in your cart</p>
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
                <article className="cart-product-card" key={item.id}>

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
                      src={item.image}
                      alt={item.name}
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
                          disabled={updating || item.quantity <= 1}
                        >
                          −
                        </button>

                        <span>{item.quantity}</span>

                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, 1)}
                          disabled={updating || item.quantity >= item.stock}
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

            <Link to="/products" className="cart-continue-link">
              ← Continue Shopping
            </Link>

          </section>

          <aside className="cart-summary">

            <span className="cart-summary-eyebrow">
              YOUR ORDER
            </span>

            <h2>Price Details</h2>

            <div className="cart-summary-row">
              <span>Products in Cart</span>
              <strong>{formatPrice(fullSubtotal)}</strong>
            </div>

            <div className="cart-summary-row">
              <span>Selected Products ({selectedQuantity} units)</span>
              <strong>{formatPrice(selectedSubtotal)}</strong>
            </div>

            <div className="cart-summary-row">
              <span>Delivery Charges</span>
              <strong className="cart-free-delivery">FREE</strong>
            </div>

            <div className="cart-summary-divider"></div>

            <div className="cart-summary-total">
              <span>Selected Total</span>
              <strong>{formatPrice(selectedSubtotal)}</strong>
            </div>

            <div className="cart-savings">
              ✦ Enjoy free delivery on your order!
            </div>

            <button
              type="button"
              className="cart-checkout-btn"
              onClick={handleBuySelected}
              disabled={selectedItems.length === 0 || updating}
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
