import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { API_BASE_URL } from '../services/api';
import '../styles/OrderTracking.css';
const API_URL = `${API_BASE_URL}/orders/my-orders`;
const trackingSteps = [
  'PLACED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
];
function OrderTracking() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        setError('');
        const token =
          localStorage.getItem('rapidshop_token') ||
          sessionStorage.getItem('rapidshop_token');
        if (!token) {
          throw new Error('Please login to track your order.');
        }
        const response = await fetch(API_URL, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Unable to load order.');
        }
        const customerOrders = Array.isArray(data.orders)
          ? data.orders
          : [];
        const selectedOrder = customerOrders.find(
          (item) => String(item._id) === String(orderId)
        );
        if (!selectedOrder) {
          throw new Error('Order not found.');
        }
        setOrder(selectedOrder);
      } catch (err) {
        setError(err.message || 'Something went wrong.');
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [orderId]);
  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString('en-IN')}`;
  const formatDate = (date) => {
    if (!date) return 'Date unavailable';
    return new Date(date).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };
  if (loading) {
    return (
      <div className="order-tracking-page">
        <p>Loading order tracking details...</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="order-tracking-page">
        <div className="order-tracking-message">
          <h2>Unable to track order</h2>
          <p>{error}</p>
          <Link to="/orders">Back to My Orders</Link>
        </div>
      </div>
    );
  }
  const currentStatus = String(
    order.orderStatus || 'PLACED'
  ).toUpperCase();
  const isCancelled = currentStatus === 'CANCELLED';
  const isPendingPayment =
    currentStatus === 'PENDING_PAYMENT' ||
    String(order.paymentStatus || '').toUpperCase() !== 'PAID' &&
    String(order.paymentMethod || '').toUpperCase() === 'ONLINE';
  const currentStepIndex = trackingSteps.indexOf(currentStatus);
  return (
    <div className="order-tracking-page">
      <div className="order-tracking-header">
        <h1>Track Your Order</h1>
        <p>Follow your RapidShop order delivery progress.</p>
      </div>

      <div className="order-tracking-card">

        <div className="order-tracking-order-info">
          <div>
            <h2>
              Order #{order._id?.slice(-8).toUpperCase()}
            </h2>

            <p>Placed on: {formatDate(order.createdAt)}</p>
          </div>

          <span
            className={`tracking-status ${
              isCancelled
                ? 'cancelled'
                : isPendingPayment
                ? 'pending'
                : 'active'
            }`}
          >
            {currentStatus.replaceAll('_', ' ')}
          </span>
        </div>

        {isCancelled ? (
          <div className="tracking-special-message cancelled">
            <h3>Order Cancelled</h3>
            <p>
              This order has been cancelled. Please contact support
              if you need further assistance.
            </p>
          </div>
        ) : isPendingPayment ? (
          <div className="tracking-special-message pending">
            <h3>Payment Pending</h3>
            <p>
              Your online payment has not been confirmed yet.
              Delivery tracking will become available after payment
              confirmation.
            </p>
          </div>
        ) : (
          <div className="tracking-timeline">

            {trackingSteps.map((step, index) => {
              const isCompleted = currentStepIndex >= index;
              const isCurrent = currentStepIndex === index;

              return (
                <div
                  className={`tracking-step ${
                    isCompleted ? 'completed' : ''
                  } ${isCurrent ? 'current' : ''}`}
                  key={step}
                >
                  <div className="tracking-step-indicator">
                    {isCompleted ? '✓' : index + 1}
                  </div>

                  <div className="tracking-step-content">
                    <h3>
                      {step.charAt(0) + step.slice(1).toLowerCase()}
                    </h3>

                    <p>
                      {isCurrent
                        ? 'Your order is currently at this stage.'
                        : isCompleted
                        ? 'This stage has been completed.'
                        : 'Waiting for this stage.'}
                    </p>
                  </div>
                </div>
              );
            })}

          </div>
        )}

        <div className="tracking-order-summary">
          <h3>Order Summary</h3>

          {(order.items || []).map((item, index) => (
            <div
              className="tracking-product"
              key={item._id || index}
            >
              <img
                src={item.product?.image || '/placeholder.png'}
                alt={item.product?.name || 'Product'}
              />

              <div>
                <h4>
                  {item.product?.name || 'Product unavailable'}
                </h4>

                <p>Quantity: {item.quantity}</p>

                <p>{formatPrice(item.price)}</p>
              </div>
            </div>
          ))}

          <div className="tracking-total">
            <span>Total Amount</span>
            <strong>{formatPrice(order.totalAmount)}</strong>
          </div>

          <p className="tracking-payment-info">
            Payment Method: {order.paymentMethod || 'N/A'}
          </p>

          <p className="tracking-payment-info">
            Payment Status: {order.paymentStatus || 'N/A'}
          </p>
        </div>

        <div className="tracking-actions">
          <Link to="/orders">
            Back to My Orders
          </Link>
        </div>

      </div>
    </div>
  );
}
export default OrderTracking;
