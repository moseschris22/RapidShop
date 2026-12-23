import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE_URL } from '../services/api';
import '../styles/OrderHistory.css';
const API_URL = `${API_BASE_URL}/orders/my-orders`;
const PAYMENT_API_URL = `${API_BASE_URL}/payments`;
function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryingOrderId, setRetryingOrderId] = useState('');
  const getToken = () => {
    return (
      localStorage.getItem('rapidshop_token') ||
      sessionStorage.getItem('rapidshop_token')
    );
  };
  const fetchOrders = useCallback(async () => {
    try {
      setError('');
      const token = getToken();
      if (!token) {
        setError('Please login to view your orders.');
        return;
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
        throw new Error(data.message || 'Failed to load orders.');
      }
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);
  const handleRetryPayment = async (order) => {
    try {
      const token = getToken();
      if (!token) {
        alert('Please login again to retry payment.');
        return;
      }
      if (!window.Razorpay) {
        alert('Razorpay Checkout could not be loaded. Please refresh the page.');
        return;
      }
      setRetryingOrderId(order._id);
      const response = await fetch(
        `${PAYMENT_API_URL}/retry/${order._id}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Unable to retry payment.');
      }
      if (!data.key || !data.razorpayOrderId || !data.amount) {
        throw new Error('Invalid payment details received from server.');
      }
      const options = {
        key: data.key,
        amount: data.amount,
        currency: data.currency || 'INR',
        name: 'RapidShop',
        description: 'Retry Order Payment',
        order_id: data.razorpayOrderId,
        handler: async function (paymentResponse) {
          try {
            const verifyResponse = await fetch(
              `${PAYMENT_API_URL}/verify`,
              {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  razorpay_order_id: paymentResponse.razorpay_order_id,
                  razorpay_payment_id: paymentResponse.razorpay_payment_id,
                  razorpay_signature: paymentResponse.razorpay_signature,
                  orderId: order._id,
                }),
              }
            );
            const verifyData = await verifyResponse.json();
            if (!verifyResponse.ok) {
              if (
                verifyResponse.status === 409 &&
                verifyData.paymentStatus ===
                  'CAPTURED_REQUIRES_RECONCILIATION'
              ) {
                alert(
                  'Your payment was captured, but the order needs reconciliation. Please contact support. Do not pay again.'
                );
              } else {
                alert(
                  verifyData.message ||
                    'Payment verification failed. Please contact support.'
                );
              }
              await fetchOrders();
              return;
            }
            alert('Payment successful! Your order is confirmed.');
            await fetchOrders();
          } catch (err) {
            alert(
              err.message ||
                'Payment verification could not be completed. Please check your order history.'
            );
            await fetchOrders();
          } finally {
            setRetryingOrderId('');
          }
        },
        modal: {
          ondismiss: function () {
            setRetryingOrderId('');
            alert(
              'Payment was not completed. You can check your order history.'
            );
          },
        },
        theme: {
          color: '#650D25',
        },
      };
      const razorpay = new window.Razorpay(options);
      razorpay.on('payment.failed', async function (paymentResponse) {
        try {
          const paymentId =
            paymentResponse.error?.metadata?.payment_id;
          if (paymentId) {
            await fetch(`${PAYMENT_API_URL}/failure`, {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                orderId: order._id,
                razorpay_payment_id: paymentId,
              }),
            });
          }
          alert(
            'Payment failed. You can retry after the failed attempt has been recorded.'
          );
          await fetchOrders();
        } catch (err) {
          console.error('Payment failure recording error:', err);
        } finally {
          setRetryingOrderId('');
        }
      });
      razorpay.open();
    } catch (err) {
      alert(err.message || 'Unable to retry payment.');
      setRetryingOrderId('');
    }
  };
  if (loading) {
    return (
      <div className="order-history-page">
        <p>Loading your orders...</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="order-history-page">
        <h2>My Orders</h2>
        <p className="order-history-error">{error}</p>
      </div>
    );
  }
  return (
    <div className="order-history-page">
      <div className="order-history-header">
        <h1>My Orders</h1>
        <p>Track and view your previous purchases.</p>
      </div>
      {orders.length === 0 ? (
        <div className="order-history-empty">
          <h2>No orders yet</h2>
          <p>Your placed orders will appear here.</p>
        </div>
      ) : (
        <div className="order-history-list">
          {orders.map((order) => {
            const isOnlinePayment =
              String(order.paymentMethod || '').toUpperCase() === 'ONLINE';
            const isPaymentUnpaid =
              String(order.paymentStatus || '').toUpperCase() !== 'PAID';
            const hasFailedAttempt =
              Number(order.paymentAttempts || 0) > 0;
            const canRetry =
              isOnlinePayment &&
              isPaymentUnpaid &&
              hasFailedAttempt;

            return (
              <div className="order-history-card" key={order._id}>
                <div className="order-history-card-header">
                  <div>
                    <h3>
                      Order #{order._id?.slice(-8).toUpperCase()}
                    </h3>

                    <p>
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleDateString()
                        : 'Date unavailable'}
                    </p>
                  </div>

                  <span
                    className={`order-status ${String(
                      order.orderStatus || 'PLACED'
                    ).toLowerCase()}`}
                  >
                    {order.orderStatus || 'PLACED'}
                  </span>
                </div>

                <div className="order-history-products">
                  {(order.items || []).map((item, index) => (
                    <div
                      className="order-history-product"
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

                        <p>
                          Price: ₹
                          {Number(item.price || 0).toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="order-history-card-footer">
                  <div>
                    <span>
                      Payment: {order.paymentMethod || 'N/A'}
                    </span>

                    <p>
                      Payment Status: {order.paymentStatus || 'N/A'}
                    </p>

                    {canRetry && (
                      <p className="order-payment-failed">
                        Previous payment failed. Please retry.
                      </p>
                    )}
                  </div>

                  <strong>
                    Total: ₹
                    {Number(order.totalAmount || 0).toLocaleString('en-IN')}
                  </strong>

                  <Link
                    to={`/orders/${order._id}`}
                    className="order-track-btn"
                  >
                    Track Order
                  </Link>

                  {canRetry && (
                    <button
                      type="button"
                      className="order-retry-payment-btn"
                      onClick={() => handleRetryPayment(order)}
                      disabled={retryingOrderId === order._id}
                    >
                      {retryingOrderId === order._id
                        ? 'Processing...'
                        : 'Retry Payment'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
export default OrderHistory;
