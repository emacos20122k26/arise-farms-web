import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { ArrowUpRight, Menu, ShoppingBag, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { cartCount, setIsCartOpen } = useCart();
  const { user, isAuthLoading, signInWithPi, logout } = useAuth();
  const [piAuthError, setPiAuthError] = useState('');
  const location = useLocation();

  useEffect(() => {
    if (location.pathname !== '/' || !location.hash) return;
    const sectionId = location.hash.slice(1);
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.pathname, location.hash]);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handlePiSignIn = async () => {
    setPiAuthError('');
    try {
      await signInWithPi();
    } catch (error) {
      setPiAuthError(error.message);
    }
  };

  const handleLogout = async () => {
    setPiAuthError('');
    try {
      await logout();
    } catch (error) {
      setPiAuthError(error.message);
    }
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link className="navbar-logo" to="/" aria-label="Arise Farms home">
          <img src="/farmsarise.png" alt="Arise Farms Logo" className="logo-image" />
          <span className="logo-text">Arise <em>Farms</em></span>
        </Link>
        
        <button className="menu-toggle" onClick={toggleMenu} aria-label="Toggle menu">
          {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <ul className={`nav-links ${isMenuOpen ? 'active' : ''}`}>
          <li><Link to="/#home" onClick={() => setIsMenuOpen(false)}>Overview</Link></li>
          <li><Link to="/#about" onClick={() => setIsMenuOpen(false)}>About</Link></li>
          <li><Link to="/#products" onClick={() => setIsMenuOpen(false)}>Products</Link></li>
          <li><Link to="/#services" onClick={() => setIsMenuOpen(false)}>Services</Link></li>
          <li><Link to="/#contact" onClick={() => setIsMenuOpen(false)}>Contact</Link></li>
        </ul>

        <button className="cart-icon-btn" onClick={() => setIsCartOpen(true)} aria-label="Open cart">
          <ShoppingBag size={19} />
          <span className="cart-label">Bag</span>
          {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
        </button>
        {user ? (
          <div className="nav-pi-auth">
            <span className="nav-pi-user" title={user.piUid ? 'Pi account' : 'Arise Farms account'}>
              {user.piUid ? `Pi: ${user.name}` : user.name}
            </span>
            <button type="button" className="nav-pi-link" onClick={handleLogout}>Sign out</button>
          </div>
        ) : (
          <button type="button" className="nav-pi-link" onClick={handlePiSignIn} disabled={isAuthLoading}>
            {isAuthLoading ? 'Checking...' : 'Sign in with Pi'} <ArrowUpRight size={15} />
          </button>
        )}
        {piAuthError && <span className="nav-pi-error" role="alert">{piAuthError}</span>}
      </div>
    </nav>
  );
}

export default Navbar;

