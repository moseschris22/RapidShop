
import { useEffect, useState } from 'react';
import '../styles/OrderHistory.css';

const API_URL = 'http://localhost:3000/api/orders/my-orders';

function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true);
        setError('');

        const token =
          localStorage.getItem('rapidshop_token') ||
          sessionStorage.getItem('rapidshop_token');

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
    };

    fetchOrders();
  }, []);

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
          {orders.map((order) => (
            <div className="order-history-card" key={order._id}>
              <div className="order-history-card-header">
                <div>
                  <h3>Order #{order._id?.slice(-8).toUpperCase()}</h3>
                  <p>
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleDateString()
                      : 'Date unavailable'}
                  </p>
                </div>

                <span className={`order-status ${String(order.orderStatus || 'PLACED').toLowerCase()}`}>
                  {order.orderStatus || 'PLACED'}
                </span>
              </div>

              <div className="order-history-products">
                {(order.items || []).map((item, index) => (
                  <div className="order-history-product" key={item._id || index}>
                    <img
                      src={item.product?.image || '/placeholder.png'}
                      alt={item.product?.name || 'Product'}
                    />

                    <div>
                      <h4>{item.product?.name || 'Product unavailable'}</h4>
                      <p>Quantity: {item.quantity}</p>
                      <p>
                        Price: ₹{Number(item.price || 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="order-history-card-footer">
                <span>
                  Payment: {order.paymentMethod || 'N/A'}
                </span>

                <strong>
                  Total: ₹{Number(order.totalAmount || 0).toLocaleString('en-IN')}
                </strong>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default OrderHistory;
