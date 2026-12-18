import { Link } from 'react-router-dom';
import './Footer.css';

function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-main">
          <div className="footer-brand">
            <div className="footer-logo">
              <span className="logo-icon">🌾</span>
              <span className="logo-text">Arise Farms and Estate Management</span>
            </div>
            <p className="footer-description">
              Your trusted source for fresh, organic farm products. 
              Committed to sustainable agriculture and delivering the 
              finest quality produce directly from our farm to your table.
            </p>
            <div className="footer-social">
              <a href="#" className="social-link" aria-label="Facebook">📘</a>
              <a href="#" className="social-link" aria-label="Twitter">🐦</a>
              <a href="#" className="social-link" aria-label="Instagram">📷</a>
              <a href="#" className="social-link" aria-label="YouTube">📹</a>
            </div>
          </div>

          <div className="footer-links">
            <div className="footer-column">
              <h4>Quick Links</h4>
              <ul>
                <li><Link to="/#home">Home</Link></li>
                <li><Link to="/#about">About Us</Link></li>
                <li><Link to="/#products">Products</Link></li>
                <li><Link to="/#services">Services</Link></li>
                <li><Link to="/#contact">Contact</Link></li>
              </ul>
            </div>

            <div className="footer-column">
              <h4>Our Products</h4>
              <ul>
                <li><Link to="/#products">Fresh Vegetables</Link></li>
                <li><Link to="/#products">Organic Fruits</Link></li>
                <li><Link to="/#products">Farm Eggs</Link></li>
                <li><Link to="/#products">Raw Honey</Link></li>
                <li><Link to="/#products">Dairy Products</Link></li>
              </ul>
            </div>

            <div className="footer-column">
              <h4>Services</h4>
              <ul>
                <li><Link to="/#services">Farm Management</Link></li>
                <li><Link to="/#services">Irrigation Systems</Link></li>
                <li><Link to="/#services">Soil Analysis</Link></li>
                <li><Link to="/#services">Organic Consulting</Link></li>
                <li><Link to="/#services">Training Programs</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="footer-copyright">
            <p>&copy; {currentYear} Arise Farms and Estate Management. All rights reserved.</p>
          </div>
          <div className="footer-payments">
            <span className="payment-label">Accepted Payments:</span>
            <span className="payment-icon">🔵 Pi Network</span>
          </div>
          <div className="footer-legal">
            <Link to="/privacy-policy">Privacy Policy</Link>
            <Link to="/terms-and-conditions">Terms &amp; Conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;

