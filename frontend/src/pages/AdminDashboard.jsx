import { useEffect, useState } from 'react';
import '../styles/AdminDashboard.css';
import { API_BASE_URL } from '../services/api';
const PRODUCTS_API = `${API_BASE_URL}/products`;
const ORDERS_API = `${API_BASE_URL}/orders/admin/all`;
function AdminDashboard() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const token =
          localStorage.getItem('rapidshop_token') ||
          sessionStorage.getItem('rapidshop_token');

        if (!token) {
          throw new Error('Please login with your admin account.');
        }

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [productsResponse, ordersResponse] = await Promise.all([
          fetch(PRODUCTS_API, { headers }),
          fetch(ORDERS_API, { headers }),
        ]);

        const productsData = await productsResponse.json();
        const ordersData = await ordersResponse.json();

        if (!productsResponse.ok) {
          throw new Error(
            productsData.message || 'Unable to retrieve products.'
          );
        }

        if (!ordersResponse.ok) {
          throw new Error(
            ordersData.message || 'Unable to retrieve orders.'
          );
        }

        setProducts(
          Array.isArray(productsData)
            ? productsData
            : productsData.products || []
        );

        setOrders(
          Array.isArray(ordersData)
            ? ordersData
            : ordersData.orders || []
        );
      } catch (err) {
        setError(err.message || 'Unable to load dashboard.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const getStatus = (order) =>
    String(order.orderStatus || order.status || 'Placed').toUpperCase();

  const pendingOrders = orders.filter((order) =>
    ['PLACED', 'PENDING', 'PROCESSING'].includes(getStatus(order))
  ).length;

  const deliveredOrders = orders.filter(
    (order) => getStatus(order) === 'DELIVERED'
  ).length;

  const recentOrders = [...orders]
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    )
    .slice(0, 5);

  const formatDate = (date) => {
    if (!date) return 'N/A';

    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString('en-IN')}`;

  if (loading) {
    return (
      <div className="admin-dashboard-message">
        Loading admin dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-dashboard-message admin-error">
        <h2>Dashboard unavailable</h2>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <div className="admin-dashboard-header">
        <div>
          <h1>RapidShop Admin Dashboard</h1>
          <p>Manage products, categories and customer orders.</p>
        </div>
      </div>

      <div className="admin-stat-grid">
        <div className="admin-stat-card">
          <span className="admin-stat-icon">📦</span>
          <p>Total Products</p>
          <h2>{products.length}</h2>
        </div>

        <div className="admin-stat-card">
          <span className="admin-stat-icon">🛒</span>
          <p>Total Orders</p>
          <h2>{orders.length}</h2>
        </div>

        <div className="admin-stat-card">
          <span className="admin-stat-icon">⏳</span>
          <p>Pending Orders</p>
          <h2>{pendingOrders}</h2>
        </div>

        <div className="admin-stat-card">
          <span className="admin-stat-icon">✅</span>
          <p>Delivered Orders</p>
          <h2>{deliveredOrders}</h2>
        </div>
      </div>

      <div className="admin-recent-orders">
        <h2>Recent Orders</h2>

        {recentOrders.length === 0 ? (
          <p className="admin-no-orders">No customer orders yet.</p>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-orders-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td>{order._id}</td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td>{formatPrice(order.totalAmount)}</td>
                    <td>
                      <span className="admin-order-status">
                        {getStatus(order)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
export default AdminDashboard;
