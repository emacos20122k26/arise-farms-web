import Cart from './Cart';
import Footer from './Footer';
import Navbar from './Navbar';
import Toast from './Toast';
import { CartProvider } from '../context/CartContext';
import './LegalPage.css';

function LegalPageLayout({ title, description, children }) {
  return (
    <CartProvider>
      <div className="app">
        <Navbar />
        <Cart />
        <Toast />
        <main className="legal-page">
          <div className="legal-page-container">
            <header className="legal-page-header">
              <span className="legal-page-label">Legal information</span>
              <h1>{title}</h1>
              <p>{description}</p>
              <div className="legal-page-meta">
                <span>Draft for review</span>
                <span>Last updated: 18 December 2026</span>
              </div>
            </header>
            <article className="legal-document">{children}</article>
          </div>
        </main>
        <Footer />
      </div>
    </CartProvider>
  );
}

export default LegalPageLayout;
