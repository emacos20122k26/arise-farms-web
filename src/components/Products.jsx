import { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { apiRequest } from '../api';
import './Products.css';

function Products() {
  const { addToCart } = useCart();
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/api/products')
      .then(({ products: loadedProducts }) => {
        if (active) setProducts(loadedProducts.map((product) => ({
          ...product,
          categoryName: product.category.name,
          image: product.images[0]?.url ?? '',
        })));
      })
      .catch((error) => {
        if (active) setLoadError(error.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (selectedProduct) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [selectedProduct]);

  const categories = ['All', ...new Set(products.map((product) => product.categoryName))];

  const filteredProducts = activeCategory === 'All' 
    ? products 
    : products.filter((product) => product.categoryName === activeCategory);

  const openQuickView = (product) => {
    setSelectedProduct(product);
  };

  const closeQuickView = () => {
    setSelectedProduct(null);
  };

  return (
    <section id="products" className="products">
      <div className="products-container">
        <div className="section-header">
          <span className="section-label">Our Products</span>
          <h2 className="section-title">Fresh From Our Farm</h2>
          <p className="section-description">
            Discover our wide range of fresh, organic farm products delivered directly to you
          </p>
        </div>

        {!isLoading && !loadError && products.length > 0 && <div className="category-filter">
          {categories.map((category) => (
            <button
              key={category}
              className={`filter-btn ${activeCategory === category ? 'active' : ''}`}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>}
        
        {isLoading && <p className="products-state" role="status">Loading products...</p>}
        {loadError && <p className="products-state products-error" role="alert">{loadError}</p>}
        {!isLoading && !loadError && products.length === 0 && (
          <p className="products-state">There are no products available right now. Please check back soon.</p>
        )}
        {!isLoading && !loadError && filteredProducts.length === 0 && products.length > 0 && (
          <p className="products-state">No products in this category yet.</p>
        )}
        {!isLoading && !loadError && <div className="products-grid">
          {filteredProducts.map((product) => (
            <div key={product.id} className="product-card">
              <div className="product-image" onClick={() => openQuickView(product)}>
                {product.image && <img src={product.image} alt={product.name} className="product-img" />}
                <span className="product-category">{product.categoryName}</span>
                <div className="quick-view-overlay">
                  <span>Quick View</span>
                </div>
              </div>
              <div className="product-info">
                <h3 className="product-name">{product.name}</h3>
                <p className="product-description">{product.description.slice(0, 60)}{product.description.length > 60 ? '...' : ''}</p>
                <div className="product-footer">
                  <div className="product-price">
                    <span className="price-value">π {product.price}</span>
                    <span className="price-unit">/ {product.unit}</span>
                  </div>
                  <button className="btn-add-cart" onClick={() => addToCart(product)}>
                    Add to Cart
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>}

        {/* Quick View Modal */}
        {selectedProduct && (
          <div className="modal-overlay" onClick={closeQuickView}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <button className="modal-close" onClick={closeQuickView}>✕</button>
              <div className="modal-body">
                <div className="modal-image">
                  <img src={selectedProduct.image} alt={selectedProduct.name} />
                </div>
                <div className="modal-details">
                  <span className="modal-category">{selectedProduct.categoryName}</span>
                  <h3>{selectedProduct.name}</h3>
                  <p className="modal-description">{selectedProduct.description}</p>
                  <ul className="modal-features">
                    {selectedProduct.features.map((feature, index) => (
                      <li key={index}>✓ {feature}</li>
                    ))}
                  </ul>
                  <div className="modal-price">
                    <span className="price-value">π {selectedProduct.price}</span>
                    <span className="price-unit">/ {selectedProduct.unit}</span>
                  </div>
                  <button className="btn-add-cart" onClick={() => { addToCart(selectedProduct); closeQuickView(); }}>
                    Add to Cart
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default Products;
