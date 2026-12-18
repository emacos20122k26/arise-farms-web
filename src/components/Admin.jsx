import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api';
import './Admin.css';

const emptyProduct = {
  name: '',
  slug: '',
  description: '',
  price: '',
  unit: '',
  stock: '0',
  categoryId: '',
  imageUrl: '',
};

function Admin() {
  const [user, setUser] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [login, setLogin] = useState({ email: '', password: '' });
  const [productForm, setProductForm] = useState(emptyProduct);
  const [categoryForm, setCategoryForm] = useState({ name: '', slug: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadAdminData = useCallback(async () => {
    const [overview, productData, categoryData, orderData, paymentData] = await Promise.all([
      apiRequest('/api/admin/dashboard'),
      apiRequest('/api/admin/products'),
      apiRequest('/api/products/categories'),
      apiRequest('/api/orders'),
      apiRequest('/api/payments'),
    ]);
    setDashboard(overview);
    setProducts(productData.products);
    setCategories(categoryData.categories);
    setOrders(orderData.orders);
    setPayments(paymentData.payments);
    setProductForm((current) => ({
      ...current,
      categoryId: current.categoryId || categoryData.categories[0]?.id || '',
    }));
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest('/api/auth/me')
      .then(async ({ user: currentUser }) => {
        if (!active) return;
        setUser(currentUser);
        await loadAdminData();
      })
      .catch((requestError) => {
        if (requestError.message !== 'Authentication required') setError(requestError.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadAdminData]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const { user: authenticatedUser } = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: login,
        csrf: true,
      });
      setUser(authenticatedUser);
      await loadAdminData();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST', csrf: true });
      setUser(null);
      setDashboard(null);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleProductSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/products', {
        method: 'POST',
        csrf: true,
        body: {
          name: productForm.name,
          slug: productForm.slug,
          description: productForm.description,
          price: productForm.price,
          unit: productForm.unit,
          stock: Number(productForm.stock),
          categoryId: productForm.categoryId,
          images: productForm.imageUrl ? [{ url: productForm.imageUrl, altText: productForm.name }] : [],
        },
      });
      setProductForm({ ...emptyProduct, categoryId: categories[0]?.id ?? '' });
      setNotice('Product created.');
      await loadAdminData();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const updateProductStock = async (product, stock) => {
    setError('');
    try {
      await apiRequest(`/api/products/${product.id}`, {
        method: 'PATCH',
        csrf: true,
        body: { stock },
      });
      await loadAdminData();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const deactivateProduct = async (productId) => {
    setError('');
    try {
      await apiRequest(`/api/products/${productId}`, { method: 'DELETE', csrf: true });
      await loadAdminData();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const updateOrderStatus = async (reference, status) => {
    setError('');
    try {
      await apiRequest(`/api/orders/${reference}/status`, {
        method: 'PATCH',
        csrf: true,
        body: { status },
      });
      await loadAdminData();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const reconcilePayment = async (paymentId) => {
    setError('');
    try {
      await apiRequest('/api/payments/pi/reconcile', {
        method: 'POST',
        csrf: true,
        body: { paymentId },
      });
      await loadAdminData();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleCategorySubmit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await apiRequest('/api/products/categories', {
        method: 'POST',
        csrf: true,
        body: categoryForm,
      });
      setCategoryForm({ name: '', slug: '' });
      await loadAdminData();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  if (isLoading) return <main className="admin-page"><p>Loading admin console...</p></main>;
  if (!user) {
    return (
      <main className="admin-page">
        <form className="admin-login" onSubmit={handleLogin}>
          <a href="/" className="admin-home-link">← Back to storefront</a>
          <h1>Administrator sign in</h1>
          <label>Email<input type="email" required autoComplete="username" value={login.email} onChange={(event) => setLogin({ ...login, email: event.target.value })} /></label>
          <label>Password<input type="password" required autoComplete="current-password" value={login.password} onChange={(event) => setLogin({ ...login, password: event.target.value })} /></label>
          {error && <p className="admin-error" role="alert">{error}</p>}
          <button type="submit">Sign in</button>
        </form>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <header className="admin-header">
        <div><a href="/">Arise Farms</a><h1>Management dashboard</h1><p>Signed in as {user.email}</p></div>
        {user.role === 'ADMIN' && <Link className="admin-network-link" to="/network-access">Network Access</Link>}
        <button type="button" onClick={handleLogout}>Sign out</button>
      </header>
      {error && <p className="admin-error" role="alert">{error}</p>}
      {notice && <p className="admin-notice" role="status">{notice}</p>}

      {dashboard && <section className="admin-metrics" aria-label="Business overview">
        {Object.entries(dashboard.metrics).map(([label, value]) => (
          <article key={label}><span>{label.replace(/[A-Z]/g, (letter) => ` ${letter}`).toUpperCase()}</span><strong>{label === 'revenue' ? `π ${value}` : value}</strong></article>
        ))}
      </section>}

      <section className="admin-section">
        <h2>Products and inventory</h2>
        <div className="admin-product-layout">
          <form className="admin-form" onSubmit={handleProductSubmit}>
            <h3>Add product</h3>
            <label>Name<input required maxLength="160" value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value })} /></label>
            <label>Slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={productForm.slug} onChange={(event) => setProductForm({ ...productForm, slug: event.target.value })} /></label>
            <label>Description<textarea maxLength="5000" value={productForm.description} onChange={(event) => setProductForm({ ...productForm, description: event.target.value })} /></label>
            <label>Price (Pi)<input required inputMode="decimal" pattern="[0-9]+(?:\.[0-9]{1,7})?" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} /></label>
            <label>Unit<input required maxLength="40" value={productForm.unit} onChange={(event) => setProductForm({ ...productForm, unit: event.target.value })} /></label>
            <label>Stock<input required type="number" min="0" max="1000000" step="1" value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: event.target.value })} /></label>
            <label>Category<select required value={productForm.categoryId} onChange={(event) => setProductForm({ ...productForm, categoryId: event.target.value })}>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
            <label>Image URL<input type="url" maxLength="2048" value={productForm.imageUrl} onChange={(event) => setProductForm({ ...productForm, imageUrl: event.target.value })} /></label>
            <button type="submit" disabled={!categories.length}>Create product</button>
          </form>
          <div className="admin-list">
            {products.map((product) => (
              <article key={product.id}>
                <div><strong>{product.name}</strong><span>{product.category.name} · π {product.price.toString()} / {product.unit} · {product.isActive ? 'Active' : 'Inactive'}</span></div>
                <label>Stock<input type="number" min="0" max="1000000" step="1" defaultValue={product.stock} onBlur={(event) => {
                  const stock = Number(event.target.value);
                  if (Number.isInteger(stock) && stock >= 0 && stock !== product.stock) updateProductStock(product, stock);
                }} /></label>
                {product.isActive && <button type="button" onClick={() => deactivateProduct(product.id)}>Deactivate</button>}
              </article>
            ))}
            {!products.length && <p>No products have been created.</p>}
          </div>
        </div>
        <form className="admin-category-form" onSubmit={handleCategorySubmit}>
          <h3>Add category</h3>
          <label>Name<input required value={categoryForm.name} onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value })} /></label>
          <label>Slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={categoryForm.slug} onChange={(event) => setCategoryForm({ ...categoryForm, slug: event.target.value })} /></label>
          <button type="submit">Add category</button>
        </form>
      </section>

      <section className="admin-section">
        <h2>Orders and fulfillment</h2>
        <div className="admin-list">
          {orders.map((order) => {
            const nextStatus = {
              PAID: 'PROCESSING',
              PROCESSING: 'SHIPPED',
              SHIPPED: 'DELIVERED',
            }[order.status];
            return (
              <article key={order.id}>
                <div>
                  <strong>{order.reference} · {order.customerName}</strong>
                  <span>{order.customerEmail} · {order.status} · π {order.total.toString()}</span>
                  <span>{order.items.map((item) => `${item.productName} × ${item.quantity}`).join(', ')}</span>
                </div>
                {nextStatus && <button type="button" onClick={() => updateOrderStatus(order.reference, nextStatus)}>Mark {nextStatus.toLowerCase()}</button>}
              </article>
            );
          })}
          {!orders.length && <p>No orders yet.</p>}
        </div>
      </section>

      <section className="admin-section">
        <h2>Pi payments</h2>
        <div className="admin-list">
          {payments.map((payment) => (
            <article key={payment.id}>
              <div>
                <strong>{payment.order.reference} · {payment.status}</strong>
                <span>π {payment.amount.toString()} · transaction {payment.transactionId ?? 'pending'}</span>
              </div>
              {payment.status !== 'COMPLETED' && (
                <button type="button" onClick={() => reconcilePayment(payment.providerPaymentId)}>Reconcile</button>
              )}
            </article>
          ))}
          {!payments.length && <p>No Pi payments recorded.</p>}
        </div>
      </section>
    </main>
  );
}

export default Admin;
