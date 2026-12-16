
import { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import '../styles/Checkout.css';

const ORDER_API_URL = 'http://localhost:3000/api/orders/checkout';

function Checkout() {
  const location = useLocation();

  const checkoutItems = location.state?.checkoutItems || [];

  // DELIVERY ADDRESS
  const [address, setAddress] = useState({
    fullName: '',
    phone: '',
    email: '',
    addressLine: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });

  const [errors, setErrors] = useState({});
  const [savedAddress, setSavedAddress] = useState(false);

  // PAYMENT METHOD
  const [paymentMethod, setPaymentMethod] = useState(
    'CASH_ON_DELIVERY'
  );

  // ORDER STATES
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  // ORDER SUMMARY CALCULATIONS
  const subtotal = checkoutItems.reduce(
    (total, item) =>
      total + Number(item.price) * Number(item.quantity),
    0
  );

  const totalQuantity = checkoutItems.reduce(
    (total, item) =>
      total + Number(item.quantity),
    0
  );

  const deliveryCharge = 0;
  const grandTotal = subtotal + deliveryCharge;

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString('en-IN')}`;

  // HANDLE ADDRESS INPUT CHANGES
  const handleChange = (e) => {
    const { name, value } = e.target;

    setAddress((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: '',
    }));

    setSavedAddress(false);
    setOrderError('');
  };

  // VALIDATE DELIVERY ADDRESS
  const validateAddress = () => {
    const newErrors = {};

    if (!address.fullName.trim()) {
      newErrors.fullName = 'Please enter your full name.';
    }

    if (!/^[0-9]{10}$/.test(address.phone)) {
      newErrors.phone = 'Enter a valid 10-digit mobile number.';
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email)) {
      newErrors.email = 'Enter a valid email address.';
    }

    if (!address.addressLine.trim()) {
      newErrors.addressLine = 'Please enter your delivery address.';
    }

    if (!address.city.trim()) {
      newErrors.city = 'Please enter your city.';
    }

    if (!address.state.trim()) {
      newErrors.state = 'Please enter your state.';
    }

    if (!/^[0-9]{6}$/.test(address.postalCode)) {
      newErrors.postalCode = 'Enter a valid 6-digit PIN code.';
    }

    if (!address.country.trim()) {
      newErrors.country = 'Please enter your country.';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // SAVE ADDRESS
  const handleSaveAddress = (e) => {
    e.preventDefault();

    if (!validateAddress()) {
      setSavedAddress(false);
      return;
    }

    setSavedAddress(true);
    setOrderError('');
  };

  // PLACE ORDER - BACKEND API
  const handlePlaceOrder = async () => {
    setOrderError('');

    if (checkoutItems.length === 0) {
      setOrderError('Your checkout has no products.');
      return;
    }

    if (!validateAddress()) {
      setSavedAddress(false);
      setOrderError('Please correct your delivery address.');
      return;
    }

    setSavedAddress(true);

    if (paymentMethod !== 'CASH_ON_DELIVERY') {
      setOrderError('Currently, only Cash on Delivery is available.');
      return;
    }

    const token =
      localStorage.getItem('rapidshop_token') ||
      sessionStorage.getItem('rapidshop_token');

    if (!token) {
      setOrderError('Please login before placing your order.');
      return;
    }

    // Get MongoDB product IDs from selected checkout items.
    const productIds = checkoutItems
      .map((item) => item.id || item._id || item.productId)
      .filter(Boolean);

    if (productIds.length !== checkoutItems.length) {
      setOrderError(
        'Some product IDs are missing. Please return to your cart and try again.'
      );
      return;
    }

    try {
      setIsPlacingOrder(true);

      const response = await fetch(ORDER_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          shippingAddress: {
            fullName: address.fullName.trim(),
            phone: address.phone,
            addressLine: address.addressLine.trim(),
            city: address.city.trim(),
            state: address.state.trim(),
            postalCode: address.postalCode,
            country: address.country.trim(),
          },
          paymentMethod,
          productIds,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to place your order.'
        );
      }

      if (!data.order) {
        throw new Error(
          'The server did not return the order details.'
        );
      }

      // Save the successful order in component state.
      // The backend has already created the order and
      // removed the purchased products from the cart.
      setPlacedOrder(data.order);

      setOrderError('');

    } catch (error) {
      setOrderError(
        error.message || 'Something went wrong while placing your order.'
      );
    } finally {
      setIsPlacingOrder(false);
    }
  };

  // REUSABLE FIELD ERROR
  const FieldError = ({ name }) => (
    errors[name] ? (
      <small className="checkout-field-error">
        {errors[name]}
      </small>
    ) : null
  );

  // ==========================================
  // ORDER SUCCESS / CONFIRMATION
  // ==========================================

  if (placedOrder) {
    return (
      <div className="checkout-page">
        <div className="checkout-empty">
          <div style={{ fontSize: '55px', marginBottom: '15px' }}>
            ✓
          </div>

          <span className="checkout-eyebrow">
            RAPIDSHOP ORDER CONFIRMATION
          </span>

          <h1>Order Placed Successfully!</h1>

          <p>
            Thank you for shopping with RapidShop.
            Your order has been saved successfully.
          </p>

          <div style={{ margin: '25px 0', lineHeight: '2' }}>
            <p>
              <strong>Order ID:</strong>{' '}
              {placedOrder._id || 'Confirmed'}
            </p>

            <p>
              <strong>Payment Method:</strong> Cash on Delivery
            </p>

            <p>
              <strong>Order Status:</strong>{' '}
              {placedOrder.orderStatus || 'Placed'}
            </p>

            <p>
              <strong>Total Amount:</strong>{' '}
              {formatPrice(placedOrder.totalAmount)}
            </p>
          </div>

          <Link to="/">
            Continue Shopping →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page">

      {/* CHECKOUT HEADER */}

      <div className="checkout-header">
        <div>
          <span className="checkout-eyebrow">
            RAPIDSHOP SECURE CHECKOUT
          </span>

          <h1>Complete Your Order</h1>

          <p>
            Just a few more steps before your products arrive.
          </p>
        </div>

        <div className="checkout-lock">🔒</div>
      </div>

      {/* CHECKOUT PROGRESS */}

      <div className="checkout-progress">

        <div className="checkout-progress-step active">
          <span>1</span>
          <p>Shopping Cart</p>
        </div>

        <div className="checkout-progress-line active"></div>

        <div className="checkout-progress-step active">
          <span>2</span>
          <p>Checkout</p>
        </div>

        <div className="checkout-progress-line"></div>

        <div className="checkout-progress-step">
          <span>3</span>
          <p>Confirmation</p>
        </div>

      </div>

      {/* EMPTY CHECKOUT */}

      {checkoutItems.length === 0 ? (

        <div className="checkout-empty">
          <h2>No products selected</h2>

          <p>
            Please return to your cart and select products to purchase.
          </p>

          <Link to="/cart">
            Return to Shopping Cart →
          </Link>
        </div>

      ) : (

        <div className="checkout-layout">

          {/* LEFT SECTION */}

          <div className="checkout-main">

            {/* DELIVERY ADDRESS */}

            <section className="checkout-card">

              <div className="checkout-section-heading">
                <span>01</span>

                <div>
                  <h2>Delivery Information</h2>
                  <p>Where should we deliver your order?</p>
                </div>
              </div>

              <form
                onSubmit={handleSaveAddress}
                className="checkout-address-form"
                noValidate
              >

                <div className="checkout-form-grid">

                  <div className="checkout-field">
                    <label>Full Name *</label>

                    <input
                      type="text"
                      name="fullName"
                      value={address.fullName}
                      onChange={handleChange}
                      placeholder="Enter your full name"
                    />

                    <FieldError name="fullName" />
                  </div>

                  <div className="checkout-field">
                    <label>Mobile Number *</label>

                    <input
                      type="tel"
                      name="phone"
                      value={address.phone}
                      onChange={(e) => {
                        const value = e.target.value
                          .replace(/\D/g, '')
                          .slice(0, 10);

                        handleChange({
                          target: {
                            name: 'phone',
                            value,
                          },
                        });
                      }}
                      placeholder="10-digit mobile number"
                    />

                    <FieldError name="phone" />
                  </div>

                  <div className="checkout-field full-width">
                    <label>Email Address *</label>

                    <input
                      type="email"
                      name="email"
                      value={address.email}
                      onChange={handleChange}
                      placeholder="Enter your email address"
                    />

                    <FieldError name="email" />
                  </div>

                  <div className="checkout-field full-width">
                    <label>House / Street Address *</label>

                    <textarea
                      rows="3"
                      name="addressLine"
                      value={address.addressLine}
                      onChange={handleChange}
                      placeholder="House number, street, area..."
                    ></textarea>

                    <FieldError name="addressLine" />
                  </div>

                  <div className="checkout-field">
                    <label>City *</label>

                    <input
                      type="text"
                      name="city"
                      value={address.city}
                      onChange={handleChange}
                      placeholder="Enter city"
                    />

                    <FieldError name="city" />
                  </div>

                  <div className="checkout-field">
                    <label>State *</label>

                    <input
                      type="text"
                      name="state"
                      value={address.state}
                      onChange={handleChange}
                      placeholder="Enter state"
                    />

                    <FieldError name="state" />
                  </div>

                  <div className="checkout-field">
                    <label>Postal Code *</label>

                    <input
                      type="text"
                      name="postalCode"
                      value={address.postalCode}
                      onChange={(e) => {
                        const value = e.target.value
                          .replace(/\D/g, '')
                          .slice(0, 6);

                        handleChange({
                          target: {
                            name: 'postalCode',
                            value,
                          },
                        });
                      }}
                      placeholder="6-digit PIN code"
                    />

                    <FieldError name="postalCode" />
                  </div>

                  <div className="checkout-field">
                    <label>Country *</label>

                    <input
                      type="text"
                      name="country"
                      value={address.country}
                      onChange={handleChange}
                    />

                    <FieldError name="country" />
                  </div>

                </div>

                <button
                  type="submit"
                  className="checkout-save-address"
                >
                  Save Delivery Address
                </button>

                {savedAddress && (
                  <div className="checkout-address-success">
                    ✓ Delivery address saved successfully!
                  </div>
                )}

              </form>

            </section>

            {/* PAYMENT METHOD */}

            <section className="checkout-card">

              <div className="checkout-section-heading">
                <span>02</span>

                <div>
                  <h2>Payment Method</h2>
                  <p>Choose your preferred payment method.</p>
                </div>
              </div>

              <div className="checkout-payment-methods">

                <label
                  className={`checkout-payment-option ${
                    paymentMethod === 'CASH_ON_DELIVERY'
                      ? 'selected'
                      : ''
                  }`}
                >

                  <input
                    type="radio"
                    name="payment"
                    value="CASH_ON_DELIVERY"
                    checked={paymentMethod === 'CASH_ON_DELIVERY'}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value)
                    }
                  />

                  <div className="checkout-payment-content">

                    <div className="checkout-payment-title">
                      <strong>Cash on Delivery</strong>

                      <span className="checkout-payment-badge">
                        AVAILABLE
                      </span>
                    </div>

                    <p>
                      Pay securely when your order arrives at your doorstep.
                    </p>

                  </div>

                  <span className="checkout-payment-icon">
                    💵
                  </span>

                </label>

                <div className="checkout-payment-option disabled">

                  <input
                    type="radio"
                    name="payment"
                    disabled
                  />

                  <div className="checkout-payment-content">

                    <div className="checkout-payment-title">
                      <strong>Online Payment</strong>

                      <span className="checkout-coming-soon">
                        COMING SOON
                      </span>
                    </div>

                    <p>
                      UPI, Credit Card, Debit Card and Net Banking.
                    </p>

                  </div>

                  <span className="checkout-payment-icon">
                    💳
                  </span>

                </div>

              </div>

              <div className="checkout-payment-security">
                🔒 Your payment information is handled securely.
              </div>

            </section>

          </div>

          {/* ORDER SUMMARY */}

          <aside className="checkout-summary">

            <span className="checkout-summary-eyebrow">
              YOUR PURCHASE
            </span>

            <h2>Order Summary</h2>

            {/* SELECTED PRODUCTS */}

            <div className="checkout-summary-products">

              {checkoutItems.map((item, index) => (

                <div
                  className="checkout-summary-product"
                  key={item.id || item._id || index}
                >

                  <img
                    src={
                      item.image ||
                      'https://placehold.co/200x200?text=Product'
                    }
                    alt={item.name}
                    onError={(event) => {
                      event.currentTarget.src =
                        'https://placehold.co/200x200?text=Image+Unavailable';
                    }}
                  />

                  <div>
                    <strong>{item.name}</strong>

                    <span>
                      Quantity: {item.quantity}
                    </span>

                    <b>
                      {formatPrice(
                        Number(item.price) *
                        Number(item.quantity)
                      )}
                    </b>
                  </div>

                </div>

              ))}

            </div>

            <div className="checkout-summary-divider"></div>

            {/* PRICE BREAKDOWN */}

            <div className="checkout-summary-row">
              <span>Items ({totalQuantity})</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>

            <div className="checkout-summary-row">
              <span>Subtotal</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>

            <div className="checkout-summary-row">
              <span>Delivery Charges</span>

              <strong className="checkout-free">
                {deliveryCharge === 0
                  ? 'FREE'
                  : formatPrice(deliveryCharge)}
              </strong>
            </div>

            <div className="checkout-summary-divider"></div>

            {/* GRAND TOTAL */}

            <div className="checkout-total">
              <span>Total Payable</span>
              <strong>{formatPrice(grandTotal)}</strong>
            </div>

            {/* PLACE ORDER */}

            <button
              type="button"
              className="checkout-place-order"
              onClick={handlePlaceOrder}
              disabled={isPlacingOrder || checkoutItems.length === 0}
            >
              {isPlacingOrder
                ? 'Placing Your Order...'
                : 'Place Order →'}
            </button>

            {orderError && (
              <p
                className="checkout-field-error"
                role="alert"
                style={{ marginTop: '12px' }}
              >
                {orderError}
              </p>
            )}

            <div className="checkout-secure-note">
              🔒 Your information is protected.
            </div>

          </aside>

        </div>

      )}

    </div>
  );
}

export default Checkout;
