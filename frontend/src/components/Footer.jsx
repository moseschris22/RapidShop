
import { Link } from 'react-router-dom';

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">

        <div className="footer-section">
          <h2>RapidShop</h2>
          <p>Your one-stop online shopping destination.</p>
        </div>

        <div className="footer-section">
          <h3>Quick Links</h3>
          <Link to="/">Home</Link>
          <Link to="/products">Products</Link>
          <Link to="/cart">My Cart</Link>
        </div>

        <div className="footer-section">
          <h3>My Account</h3>
          <Link to="/login">Login</Link>
          <Link to="/register">Register</Link>
          <Link to="/orders">My Orders</Link>
        </div>

        <div className="footer-section">
          <h3>Contact Us</h3>
          <p>Email: support@rapidshop.com</p>
          <p>Customer Support</p>
        </div>

      </div>

      <div className="footer-bottom">
        <p>© 2026 RapidShop. All rights reserved.</p>
      </div>
    </footer>
  );
}

export default Footer;
