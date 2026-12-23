import { useEffect, useState } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../services/api';
import '../styles/Checkout.css';
const API_URL = API_BASE_URL;
const ORDER_API_URL = `${API_URL}/orders/checkout`;
const ADDRESSES_API_URL = `${API_URL}/auth/addresses`;
const COUPON_API_URL = `${API_URL}/coupons/validate`;
const PAYMENT_CREATE_URL = `${API_URL}/payments/create-order`;
const PAYMENT_VERIFY_URL = `${API_URL}/payments/verify`;
const PAYMENT_FAILURE_URL = `${API_URL}/payments/failure`;
const emptyAddress = {
  fullName: '',
  phone: '',
  email: '',
  addressLine: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
};
function Checkout() {
  const location = useLocation();
  const navigate = useNavigate();
  const checkoutItems = location.state?.checkoutItems || [];
  const checkoutProductIds = location.state?.productIds || [];
  const couponCode = location.state?.couponCode || '';
  const initialCouponDetails = location.state?.couponDetails || null;
  const [couponDetails, setCouponDetails] = useState(initialCouponDetails);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [address, setAddress] = useState(emptyAddress);
  const [errors, setErrors] = useState({});
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [addressMode, setAddressMode] = useState('new');
  const [addressLoading, setAddressLoading] = useState(true);
  const [addressLoadError, setAddressLoadError] = useState('');
  const [showAddressOptions, setShowAddressOptions] = useState(false);
  const [addressConfirmed, setAddressConfirmed] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('CASH_ON_DELIVERY');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);
  const [paymentMessage, setPaymentMessage] = useState('');
  const [paymentState, setPaymentState] = useState('');
  const token =
    localStorage.getItem('rapidshop_token') ||
    sessionStorage.getItem('rapidshop_token');
  useEffect(() => {
    const controller = new AbortController();
    const fetchSavedAddresses = async () => {
      try {
        setAddressLoading(true);
        setAddressLoadError('');
        if (!token) {
          setSavedAddresses([]);
          setAddressMode('new');
          setShowAddressOptions(false);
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
        const addresses = Array.isArray(data.addresses)
          ? data.addresses
          : [];
        setSavedAddresses(addresses);
        if (addresses.length > 0) {
          const defaultAddress =
            addresses.find((item) => item.isDefault) || addresses[0];
          setSelectedAddressId(defaultAddress._id);
          setAddressMode('saved');
          setShowAddressOptions(false);
          setAddress({
            ...emptyAddress,
            fullName: defaultAddress.fullName || '',
            phone: defaultAddress.phone || '',
            addressLine: defaultAddress.addressLine || '',
            city: defaultAddress.city || '',
            state: defaultAddress.state || '',
            postalCode: defaultAddress.postalCode || '',
            country: defaultAddress.country || 'India',
          });
        } else {
          setAddressMode('new');
        }
      } catch (error) {
        if (error.name !== 'AbortError') {
          setAddressLoadError(
            error.message || 'Unable to load saved addresses.'
          );
          setAddressMode('new');
        }
      } finally {
        if (!controller.signal.aborted) {
          setAddressLoading(false);
        }
      }
    };
    fetchSavedAddresses();
    return () => controller.abort();
  }, []);
  const subtotal = checkoutItems.reduce(
    (total, item) =>
      total + Number(item.price) * Number(item.quantity),
    0
  );
  const totalQuantity = checkoutItems.reduce(
    (total, item) => total + Number(item.quantity),
    0
  );
  const deliveryCharge = 0;
  const couponDiscount = couponDetails
    ? Math.max(0, Number(couponDetails.discount) || 0)
    : 0;
  const couponFinalAmount = Number(couponDetails?.finalAmount);
  const discountedSubtotal = couponDetails
    ? Number.isFinite(couponFinalAmount)
      ? Math.max(0, couponFinalAmount)
      : Math.max(0, subtotal - couponDiscount)
    : subtotal;
  const grandTotal = discountedSubtotal + deliveryCharge;
  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  const validateCouponBeforeOrder = async () => {
    if (!couponCode) return null;
    const response = await fetch(COUPON_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        code: couponCode,
        productIds: checkoutProductIds,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(
        data.message || 'Your coupon is no longer valid.'
      );
    }
    setCouponDetails(data);
    setCouponError('');
    return data;
  };
  const fillAddress = (savedAddress) => {
    setAddress({
      ...emptyAddress,
      fullName: savedAddress.fullName || '',
      phone: savedAddress.phone || '',
      addressLine: savedAddress.addressLine || '',
      city: savedAddress.city || '',
      state: savedAddress.state || '',
      postalCode: savedAddress.postalCode || '',
      country: savedAddress.country || 'India',
    });
  };
  const handleSelectSavedAddress = (savedAddress) => {
    setSelectedAddressId(savedAddress._id);
    setAddressMode('saved');
    setShowAddressOptions(false);
    fillAddress(savedAddress);
    setErrors({});
    setAddressConfirmed(true);
    setOrderError('');
  };
  const handleChangeAddress = () => {
    setShowAddressOptions(true);
    setOrderError('');
  };
  const handleChooseNewAddress = () => {
    setAddressMode('new');
    setSelectedAddressId('');
    setShowAddressOptions(false);
    setAddress(emptyAddress);
    setErrors({});
    setAddressConfirmed(false);
    setOrderError('');
  };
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
    setAddressConfirmed(false);
    setOrderError('');
  };
  const validateAddress = () => {
    const newErrors = {};
    if (!address.fullName.trim()) {
      newErrors.fullName = 'Please enter your full name.';
    }
    if (!/^[0-9]{10}$/.test(address.phone)) {
      newErrors.phone = 'Enter a valid 10-digit mobile number.';
    }
    if (
      addressMode === 'new' &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email)
    ) {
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

  const handleUseNewAddress = (e) => {
    e.preventDefault();

    if (!validateAddress()) {
      setAddressConfirmed(false);
      return;
    }

    setAddressConfirmed(true);
    setOrderError('');
  };
  const getShippingAddress = () => ({
    fullName: address.fullName.trim(),
    phone: address.phone,
    addressLine: address.addressLine.trim(),
    city: address.city.trim(),
    state: address.state.trim(),
    postalCode: address.postalCode,
    country: address.country.trim(),
  });
  const getProductIds = () =>
    checkoutItems
      .map((item) => item.id || item._id || item.productId)
      .filter(Boolean);
  const showOrderConfirmation = (order, method, status) => {
    setPlacedOrder({
      ...order,
      paymentMethod: method,
      paymentStatus: status,
    });

    setPaymentState(status);
    setOrderError('');
    setPaymentMessage('');
  };
  const placeCashOnDeliveryOrder = async (
    shippingAddress,
    productIds
  ) => {
    const response = await fetch(ORDER_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        shippingAddress,
        paymentMethod: 'CASH_ON_DELIVERY',
        productIds,
        couponCode: couponCode || undefined,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Unable to place your order.');
    }

    if (!data.order) {
      throw new Error('The server did not return the order details.');
    }

    showOrderConfirmation(
      data.order,
      'CASH_ON_DELIVERY',
      data.order.paymentStatus || 'PENDING'
    );
  };
  const recordPaymentFailure = async (orderId, paymentId) => {
    if (!paymentId) {
      setPaymentState('NOT_COMPLETED');
      setPaymentMessage(
        'Payment was not completed. No payment failure reference was received. Please check your order history before trying again.'
      );
      return false;
    }

    try {
      const response = await fetch(PAYMENT_FAILURE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderId,
          razorpay_payment_id: paymentId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to record payment failure.'
        );
      }

      setPaymentState('FAILED');
      setPaymentMessage(
        'Payment failed. Your order is still unpaid. You can check your order history or contact support.'
      );

      return true;
    } catch (error) {
      setPaymentState('NOT_COMPLETED');
      setPaymentMessage(
        error.message ||
          'Payment was not completed. Please check your order history.'
      );

      return false;
    }
  };
  const startOnlinePayment = async (
    shippingAddress,
    productIds
  ) => {
    if (!window.Razorpay) {
      throw new Error(
        'Razorpay Checkout could not be loaded. Please refresh the page and try again.'
      );
    }
    const response = await fetch(PAYMENT_CREATE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        shippingAddress,
        productIds,
        couponCode: couponCode || undefined,
      }),
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || 'Unable to initialize online payment.'
      );
    }

    if (
      !data.orderId ||
      !data.razorpayOrderId ||
      !data.key ||
      !Number.isInteger(Number(data.amount)) ||
      Number(data.amount) <= 0
    ) {
      throw new Error(
        'The payment server returned incomplete Razorpay order details.'
      );
    }
    const options = {
      key: data.key,
      amount: Number(data.amount),
      currency: data.currency || 'INR',
      name: 'RapidShop',
      description: 'Payment for your RapidShop order',
      order_id: data.razorpayOrderId,

      handler: async (paymentResponse) => {
        setIsPlacingOrder(true);
        setPaymentMessage('Verifying your payment...');
        setPaymentState('VERIFYING');

        try {
          const verifyResponse = await fetch(PAYMENT_VERIFY_URL, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              razorpay_order_id: paymentResponse.razorpay_order_id,
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
              razorpay_signature: paymentResponse.razorpay_signature,
              orderId: data.orderId,
            }),
          });

          const verifyData = await verifyResponse.json();

          if (!verifyResponse.ok) {
            if (
              verifyResponse.status === 409 &&
              verifyData.paymentStatus ===
                'CAPTURED_REQUIRES_RECONCILIATION'
            ) {
              setPaymentState('RECONCILIATION_REQUIRED');
              setPaymentMessage(
                'Your payment was captured, but the order needs manual reconciliation. Please do not pay again. Contact RapidShop support with your order ID: ' +
                  data.orderId
              );
              return;
            }

            throw new Error(
              verifyData.message || 'Payment verification failed.'
            );
          }

          const verifiedOrder =
            verifyData.order || {
              _id: verifyData.orderId || data.orderId,
              totalAmount: grandTotal,
              orderStatus: 'PLACED',
              couponCode,
            };

          showOrderConfirmation(
            verifiedOrder,
            'ONLINE',
            verifyData.paymentStatus || 'PAID'
          );
        } catch (error) {
          setPaymentState('VERIFY_ERROR');
          setPaymentMessage(
            error.message ||
              'We could not verify your payment. Please do not pay again until you check your order status.'
          );
        } finally {
          setIsPlacingOrder(false);
        }
      },

      modal: {
        ondismiss: () => {
          setPaymentState('NOT_COMPLETED');
          setPaymentMessage(
            'Payment window closed. Your payment has not been confirmed. Check your order history before attempting another payment.'
          );
        },
      },

      theme: {
        color: '#8A2541',
      },
    };

    const razorpay = new window.Razorpay(options);

    razorpay.on('payment.failed', async (paymentResponse) => {
      setIsPlacingOrder(true);

      const paymentId =
        paymentResponse?.error?.metadata?.payment_id;

      await recordPaymentFailure(data.orderId, paymentId);

      setIsPlacingOrder(false);
    });

    razorpay.open();
  };
  const handlePlaceOrder = async () => {
    setOrderError('');
    setCouponError('');
    setPaymentMessage('');
    setPaymentState('');
    if (checkoutItems.length === 0) {
      setOrderError('Your checkout has no products.');
      return;
    }

    if (!token) {
      setOrderError('Please login before placing your order.');
      return;
    }

    if (addressMode === 'saved') {
      const selectedAddress = savedAddresses.find(
        (item) => item._id === selectedAddressId
      );

      if (!selectedAddress) {
        setOrderError('Please select a valid delivery address.');
        return;
      }
    }

    if (!validateAddress()) {
      setAddressConfirmed(false);
      setOrderError('Please correct your delivery address.');
      return;
    }

    const productIds = getProductIds();

    if (productIds.length !== checkoutItems.length) {
      setOrderError(
        'Some product IDs are missing. Please return to your cart and try again.'
      );
      return;
    }

    try {
      setIsPlacingOrder(true);

      if (couponCode) {
        setCouponLoading(true);
        await validateCouponBeforeOrder();
      }

      const shippingAddress = getShippingAddress();

      if (paymentMethod === 'CASH_ON_DELIVERY') {
        await placeCashOnDeliveryOrder(
          shippingAddress,
          productIds
        );
      } else if (paymentMethod === 'ONLINE') {
        await startOnlinePayment(
          shippingAddress,
          productIds
        );
      } else {
        throw new Error('Please select a valid payment method.');
      }
    } catch (error) {
      setOrderError(
        error.message ||
          'Something went wrong while processing your order.'
      );
    } finally {
      setIsPlacingOrder(false);
      setCouponLoading(false);
    }
  };

  const FieldError = ({ name }) =>
    errors[name] ? (
      <small className="checkout-field-error">
        {errors[name]}
      </small>
    ) : null;
  if (placedOrder) {
    const isOnline = placedOrder.paymentMethod === 'ONLINE';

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
              <strong>Payment Method:</strong>{' '}
              {isOnline ? 'Online Payment' : 'Cash on Delivery'}
            </p>

            <p>
              <strong>Payment Status:</strong>{' '}
              {placedOrder.paymentStatus || 'PENDING'}
            </p>

            <p>
              <strong>Order Status:</strong>{' '}
              {placedOrder.orderStatus || 'Placed'}
            </p>

            <p>
              <strong>Total Amount:</strong>{' '}
              {formatPrice(placedOrder.totalAmount ?? grandTotal)}
            </p>

            {placedOrder.couponCode && (
              <p>
                <strong>Coupon Applied:</strong>{' '}
                {placedOrder.couponCode}
              </p>
            )}
          </div>

          <Link to="/orders">View My Orders →</Link>
          <br />
          <br />
          <Link to="/">Continue Shopping →</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page">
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

      {checkoutItems.length === 0 ? (
        <div className="checkout-empty">
          <h2>No products selected</h2>

          <p>
            Please return to your cart and select products to purchase.
          </p>

          <Link to="/cart">Return to Shopping Cart →</Link>
        </div>
      ) : (
        <div className="checkout-layout">

          <div className="checkout-main">
            <section className="checkout-card">

              <div className="checkout-section-heading">
                <span>01</span>

                <div>
                  <h2>Delivery Information</h2>
                  <p>Where should we deliver your order?</p>
                </div>
              </div>

              {addressLoading ? (
                <p className="checkout-address-loading">
                  Loading your saved addresses...
                </p>
              ) : (
                <>
                  {addressLoadError && (
                    <p className="checkout-address-error">
                      {addressLoadError}
                    </p>
                  )}

                  {addressMode === 'saved' &&
                    selectedAddressId &&
                    !showAddressOptions && (
                      <div className="checkout-delivery-address">

                        <div className="checkout-delivery-top">
                          <strong>Deliver to:</strong>

                          <button
                            type="button"
                            className="checkout-change-address"
                            onClick={handleChangeAddress}
                          >
                            Change
                          </button>
                        </div>

                        <div className="checkout-delivery-details">
                          <div className="checkout-delivery-name">
                            {address.fullName}

                            {savedAddresses.find(
                              (item) => item._id === selectedAddressId
                            )?.isDefault && (
                              <span className="checkout-default-badge">
                                DEFAULT
                              </span>
                            )}
                          </div>

                          <p>{address.addressLine}</p>

                          <p>
                            {address.city}, {address.state} - {address.postalCode}
                          </p>

                          <p>{address.country}</p>

                          <p className="checkout-delivery-phone">
                            Phone: {address.phone}
                          </p>
                        </div>

                      </div>
                    )}

                  {showAddressOptions && savedAddresses.length > 0 && (
                    <div className="checkout-address-options">

                      <div className="checkout-address-options-heading">
                        <h3>Select Delivery Address</h3>

                        <button
                          type="button"
                          onClick={() => setShowAddressOptions(false)}
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="checkout-saved-address-list">
                        {savedAddresses.map((item) => (
                          <label
                            className={`checkout-saved-address-card ${
                              selectedAddressId === item._id
                                ? 'selected'
                                : ''
                            }`}
                            key={item._id}
                          >
                            <input
                              type="radio"
                              name="savedDeliveryAddress"
                              checked={selectedAddressId === item._id}
                              onChange={() =>
                                handleSelectSavedAddress(item)
                              }
                            />

                            <div className="checkout-saved-address-content">

                              <div className="checkout-saved-address-top">
                                <strong>{item.fullName}</strong>

                                {item.isDefault && (
                                  <span className="checkout-default-badge">
                                    DEFAULT
                                  </span>
                                )}
                              </div>

                              <p>{item.addressLine}</p>

                              <p>
                                {item.city}, {item.state} - {item.postalCode}
                              </p>

                              <p>{item.country}</p>

                              <span className="checkout-saved-address-phone">
                                Phone: {item.phone}
                              </span>

                            </div>
                          </label>
                        ))}
                      </div>

                      <button
                        type="button"
                        className="checkout-new-address-button"
                        onClick={handleChooseNewAddress}
                      >
                        + Add a New Delivery Address
                      </button>

                    </div>
                  )}

                  {addressMode === 'new' && savedAddresses.length > 0 && (
                    <button
                      type="button"
                      className="checkout-back-to-saved"
                      onClick={() => {
                        setAddressMode('saved');
                        setShowAddressOptions(true);
                        setAddressConfirmed(false);
                        setErrors({});
                      }}
                    >
                      ← Choose a Saved Address
                    </button>
                  )}

                  {addressMode === 'new' && (
                    <form
                      onSubmit={handleUseNewAddress}
                      className="checkout-address-form"
                      noValidate
                    >
                      <h3 className="checkout-new-address-title">
                        Enter Delivery Details
                      </h3>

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
                          />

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
                        Use This Delivery Address
                      </button>

                      {addressConfirmed && (
                        <div className="checkout-address-success">
                          ✓ Delivery address selected successfully!
                        </div>
                      )}
                    </form>
                  )}
                </>
              )}

            </section>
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
                    onChange={(e) => setPaymentMethod(e.target.value)}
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

                  <span className="checkout-payment-icon">💵</span>
                </label>

                <label
                  className={`checkout-payment-option ${
                    paymentMethod === 'ONLINE' ? 'selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="ONLINE"
                    checked={paymentMethod === 'ONLINE'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />

                  <div className="checkout-payment-content">
                    <div className="checkout-payment-title">
                      <strong>Online Payment</strong>

                      <span className="checkout-payment-badge">
                        AVAILABLE
                      </span>
                    </div>

                    <p>
                      Pay using UPI, Credit Card, Debit Card or Net Banking.
                    </p>
                  </div>

                  <span className="checkout-payment-icon">💳</span>
                </label>

              </div>

              <div className="checkout-payment-security">
                🔒 Your payment information is handled securely.
              </div>

            </section>

          </div>
          <aside className="checkout-summary">

            <span className="checkout-summary-eyebrow">
              YOUR PURCHASE
            </span>

            <h2>Order Summary</h2>

            <div className="checkout-summary-products">
              {checkoutItems.map((item, index) => (
                <div
                  className="checkout-summary-product"
                  key={item.id || item._id || index}
                >
                  <img
                    src={
                      item.images?.[0] ||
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
                        Number(item.price) * Number(item.quantity)
                      )}
                    </b>
                  </div>
                </div>
              ))}
            </div>

            <div className="checkout-summary-divider"></div>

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

            {couponDetails && (
              <div className="checkout-summary-row checkout-discount-row">
                <span>
                  Coupon Discount ({couponDetails.couponCode})
                </span>

                <strong>
                  - {formatPrice(couponDiscount)}
                </strong>
              </div>
            )}

            {couponError && (
              <p className="checkout-coupon-error" role="alert">
                {couponError}
              </p>
            )}

            <div className="checkout-summary-divider"></div>

            <div className="checkout-total">
              <span>Total Payable</span>
              <strong>{formatPrice(grandTotal)}</strong>
            </div>

            <button
              type="button"
              className="checkout-place-order"
              onClick={handlePlaceOrder}
              disabled={
                isPlacingOrder ||
                couponLoading ||
                checkoutItems.length === 0
              }
            >
              {isPlacingOrder
                ? paymentMethod === 'ONLINE'
                  ? 'Processing Payment...'
                  : 'Placing Your Order...'
                : paymentMethod === 'ONLINE'
                  ? 'Pay Now →'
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

            {paymentMessage && (
              <p
                className="checkout-coupon-error"
                role="alert"
                style={{ marginTop: '12px' }}
              >
                {paymentMessage}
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
