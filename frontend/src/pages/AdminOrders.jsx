import { useEffect, useState } from 'react';
import '../styles/AdminOrders.css';
import { API_BASE_URL } from '../services/api';
const API_URL = `${API_BASE_URL}/orders/admin/all`;
const STATUS_API = `${API_BASE_URL}/orders/admin`;
const STATUSES = [
  'PLACED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
];
function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusChanges, setStatusChanges] = useState({});
  const getToken = () =>
    localStorage.getItem('rapidshop_token') ||
    sessionStorage.getItem('rapidshop_token');
  const getHeaders = () => {
    const token = getToken();
    if (!token) {
      throw new Error('Please login with your admin account.');
    }

    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  };

  const fetchOrders = async () => {
    const response = await fetch(API_URL, {
      headers: getHeaders(),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Unable to retrieve orders.');
    }

    const fetchedOrders = data.orders || [];
    setOrders(fetchedOrders);

    const initialStatuses = {};

    fetchedOrders.forEach((order) => {
      initialStatuses[order._id] = order.orderStatus || 'PLACED';
    });

    setStatusChanges(initialStatuses);
  };

  useEffect(() => {
    const loadOrders = async () => {
      try {
        await fetchOrders();
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, []);

  const handleStatusChange = (orderId, status) => {
    setStatusChanges((previous) => ({
      ...previous,
      [orderId]: status,
    }));
  };

  const updateStatus = async (orderId) => {
    const newStatus = statusChanges[orderId];

    try {
      setError('');
      setMessage('');
      setUpdatingId(orderId);

      const response = await fetch(
        `${STATUS_API}/${orderId}/status`,
        {
          method: 'PUT',
          headers: getHeaders(),
          body: JSON.stringify({
            orderStatus: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update order status.');
      }

      const updatedStatus = data.order?.orderStatus || newStatus;

      setOrders((previous) =>
        previous.map((order) =>
          order._id === orderId
            ? {
                ...order,
                orderStatus: updatedStatus,
              }
            : order
        )
      );

      setMessage('Order status updated successfully!');
    } catch (err) {
      setError(err.message || 'Unable to update order status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString('en-IN')}`;

  const formatDate = (date) => {
    if (!date) return 'N/A';

    return new Date(date).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatStatus = (status) =>
    String(status || 'PLACED').replaceAll('_', ' ');

  const formatPaymentMethod = (method) => {
    if (!method) return 'N/A';

    const paymentMethods = {
      CASH_ON_DELIVERY: 'Cash on Delivery',
      COD: 'Cash on Delivery',
      ONLINE: 'Online Payment',
    };

    return paymentMethods[method.toUpperCase()] || method.replaceAll('_', ' ');
  };

  if (loading) {
    return (
      <div className="admin-orders-message">
        Loading orders...
      </div>
    );
  }

  return (
    <div className="admin-orders-page">

      <div className="admin-orders-header">
        <div>
          <h1>Manage Orders</h1>
          <p>View customer orders and update delivery status.</p>
        </div>

        <span className="admin-orders-count">
          {orders.length} Orders
        </span>
      </div>

      {error && (
        <div className="admin-orders-alert error">
          {error}
        </div>
      )}

      {message && (
        <div className="admin-orders-alert success">
          {message}
        </div>
      )}

      <section className="admin-orders-card">
        <h2>All Customer Orders</h2>

        {orders.length === 0 ? (
          <p className="admin-orders-empty">
            No customer orders found.
          </p>
        ) : (
          <div className="admin-orders-table-wrapper">

            <table className="admin-orders-table">

              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Products</th>
                  <th>Total</th>
                  <th>Payment Method</th>
                  <th>Status</th>
                  <th>Update Status</th>
                  <th>Details</th>
                </tr>
              </thead>

              <tbody>
                {orders.map((order) => (
                  <tr key={order._id}>

                    <td className="admin-order-id">
                      {order._id.slice(-8).toUpperCase()}
                    </td>

                    <td>
                      <strong>{order.user?.name || 'N/A'}</strong>
                      <small>{order.user?.email || 'N/A'}</small>
                    </td>

                    <td>{formatDate(order.createdAt)}</td>

                    <td>{order.items?.length || 0} items</td>

                    <td>{formatPrice(order.totalAmount)}</td>

                    <td>
                      <span className="admin-order-payment">
                        {formatPaymentMethod(order.paymentMethod)}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`admin-order-badge ${String(
                          order.orderStatus || 'PLACED'
                        ).toLowerCase()}`}
                      >
                        {formatStatus(order.orderStatus)}
                      </span>
                    </td>

                    <td>
                      <div className="admin-order-status-control">

                        <select
                          value={statusChanges[order._id] || 'PLACED'}
                          onChange={(event) =>
                            handleStatusChange(
                              order._id,
                              event.target.value
                            )
                          }
                        >
                          {STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {formatStatus(status)}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          disabled={
                            updatingId === order._id ||
                            statusChanges[order._id] === order.orderStatus
                          }
                          onClick={() => updateStatus(order._id)}
                        >
                          {updatingId === order._id ? 'Saving...' : 'Save'}
                        </button>

                      </div>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="admin-order-view-button"
                        onClick={() => setSelectedOrder(order)}
                      >
                        View
                      </button>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}
      </section>

      {selectedOrder && (
        <div
          className="admin-order-modal-overlay"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="admin-order-modal"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="admin-order-modal-header">
              <h2>Order Details</h2>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
              >
                ×
              </button>
            </div>

            <p>
              <strong>Order ID:</strong> {selectedOrder._id}
            </p>

            <p>
              <strong>Customer:</strong> {selectedOrder.user?.name || 'N/A'}
            </p>

            <p>
              <strong>Email:</strong> {selectedOrder.user?.email || 'N/A'}
            </p>

            <p>
              <strong>Order Date:</strong> {formatDate(selectedOrder.createdAt)}
            </p>

            <p>
              <strong>Payment Method:</strong>{' '}
              {formatPaymentMethod(selectedOrder.paymentMethod)}
            </p>

            <p>
              <strong>Order Status:</strong>{' '}
              {formatStatus(selectedOrder.orderStatus)}
            </p>

            <h3>Shipping Address</h3>

            <p>{selectedOrder.shippingAddress?.fullName}</p>
            <p>{selectedOrder.shippingAddress?.phone}</p>
            <p>{selectedOrder.shippingAddress?.addressLine}</p>

            <p>
              {[
                selectedOrder.shippingAddress?.city,
                selectedOrder.shippingAddress?.state,
                selectedOrder.shippingAddress?.postalCode,
              ].filter(Boolean).join(', ')}
            </p>

            <p>{selectedOrder.shippingAddress?.country}</p>

            <h3>Ordered Products</h3>

            <div className="admin-order-modal-products">

              {selectedOrder.items?.map((item, index) => (
                <div
                  className="admin-order-modal-product"
                  key={index}
                >

                  {item.product?.image && (
                    <img
                      src={item.product.image}
                      alt={item.product.name || 'Product'}
                    />
                  )}

                  <div>
                    <strong>
                      {item.product?.name || 'Product unavailable'}
                    </strong>

                    <p>Quantity: {item.quantity}</p>
                    <p>Price: {formatPrice(item.price)}</p>
                  </div>

                </div>
              ))}

            </div>

            <h3 className="admin-order-modal-total">
              Total: {formatPrice(selectedOrder.totalAmount)}
            </h3>

          </div>
        </div>
      )}

    </div>
  );
}
export default AdminOrders;
