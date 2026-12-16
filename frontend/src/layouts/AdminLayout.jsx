
import { NavLink, Outlet } from 'react-router-dom';
import '../styles/AdminLayout.css';

function AdminLayout() {
  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">

        <div className="admin-sidebar-brand">
          <h2>RapidShop</h2>
          <span>ADMIN PANEL</span>
        </div>

        <nav className="admin-sidebar-nav">

          {/* DASHBOARD */}
          <NavLink
            to="/admin"
            end
            className={({ isActive }) =>
              isActive ? 'admin-nav-link active' : 'admin-nav-link'
            }
          >
            <span>▦</span>
            Dashboard
          </NavLink>

          {/* PRODUCTS */}
          <NavLink
            to="/admin/products"
            className={({ isActive }) =>
              isActive ? 'admin-nav-link active' : 'admin-nav-link'
            }
          >
            <span>📦</span>
            Products
          </NavLink>

          {/* CATEGORIES */}
          <NavLink
            to="/admin/categories"
            className={({ isActive }) =>
              isActive ? 'admin-nav-link active' : 'admin-nav-link'
            }
          >
            <span>▤</span>
            Categories
          </NavLink>

          {/* ORDERS */}
          <NavLink
            to="/admin/orders"
            className={({ isActive }) =>
              isActive ? 'admin-nav-link active' : 'admin-nav-link'
            }
          >
            <span>🛒</span>
            Orders
          </NavLink>

        </nav>

        <div className="admin-sidebar-footer">
          <NavLink to="/" className="admin-back-link">
            ← Back to Store
          </NavLink>
        </div>

      </aside>

      <main className="admin-main-content">
        <Outlet />
      </main>

    </div>
  );
}

export default AdminLayout;
