import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import './Cart.css';

function Cart() {
  const { cart, removeFromCart, updateQuantity, clearCart, cartTotal, isCartOpen, setIsCartOpen, showToast } = useCart();
  const { user } = useAuth();
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const isPiBrowser = typeof navigator !== 'undefined'
    && /PiBrowser/i.test(navigator.userAgent);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [orderConfirmation, setOrderConfirmation] = useState('');
  const [customer, setCustomer] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    deliveryAddress: '',
    deliveryInstructions: '',
  });

  const handleCheckout = async (event) => {
    event.preventDefault();
    setIsCheckingOut(true);
    setCheckoutError('');
    setPaymentReference('');
    setPaymentAmount('');
    setPaymentStatus('Creating authoritative Pi order details...');
    try {
      if (!user) throw new Error('Sign in with Pi or your Arise Farms account before checkout.');
      if (!window.Pi) throw new Error('Pi Browser is required to complete Pi checkout.');
      const { sandbox, enabled, network } = await apiRequest('/api/payments/pi/config');
      if (!enabled) throw new Error('Pi checkout is not configured on the server yet.');
      setPaymentStatus(`Waiting for Pi approval (${network})...`);
      await window.Pi.init({ version: '2.0', sandbox });
      const auth = await window.Pi.authenticate(['username', 'payments'], (payment) => {
        if (!payment.identifier) return;
        apiRequest('/api/payments/pi/incomplete', {
          method: 'POST',
          body: { paymentId: payment.identifier },
          csrf: true,
        }).catch((error) => {
          console.error('Unable to reconcile an incomplete Pi payment.', error);
        });
      });

      const { order } = await apiRequest('/api/orders', {
        method: 'POST',
        body: { ...customer, items: cart.map(({ id, quantity }) => ({ productId: String(id), quantity })) },
        csrf: true,
      });
      const paymentDetails = await apiRequest('/api/payments/pi/initialize', {
        method: 'POST',
        body: { orderReference: order.reference, accessToken: auth.accessToken },
        csrf: true,
      });
      setPaymentReference(order.reference);
      setPaymentAmount(paymentDetails.amount);

      await new Promise((resolve, reject) => {
        let settled = false;
        const fail = (error) => {
          if (settled) return;
          settled = true;
          reject(error instanceof Error ? error : new Error('Pi payment did not complete.'));
        };
        const succeed = () => {
          if (settled) return;
          settled = true;
          resolve();
        };

        try {
          window.Pi.createPayment({
            amount: Number(paymentDetails.amount),
            memo: paymentDetails.memo,
            metadata: paymentDetails.metadata,
          }, {
            onReadyForServerApproval: async (paymentId) => {
              setPaymentStatus('Approving payment with the Arise Farms server...');
              await apiRequest('/api/payments/pi/approve', {
                method: 'POST',
                body: { paymentId, orderReference: order.reference, accessToken: auth.accessToken },
                csrf: true,
              });
            },
            onReadyForServerCompletion: async (paymentId, txid) => {
              try {
                setPaymentStatus('Verifying the blockchain transaction...');
                const result = await apiRequest('/api/payments/pi/complete', {
                  method: 'POST',
                  body: { paymentId, txid },
                  csrf: true,
                });
                if (!result.paid) throw new Error('Payment could not be verified.');
                clearCart();
                setPaymentStatus(`Verified. Transaction: ${txid}`);
                setOrderConfirmation(result.orderReference);
                setCheckoutOpen(false);
                setIsCartOpen(false);
                showToast(`Order ${result.orderReference} paid successfully.`, 'success');
                succeed();
              } catch (error) {
                fail(error);
              }
            },
            onCancel: async (paymentId) => {
              try {
                setPaymentStatus('Payment cancelled.');
                await apiRequest('/api/payments/pi/cancel', {
                  method: 'POST',
                  body: {
                    paymentId,
                    orderReference: order.reference,
                    accessToken: auth.accessToken,
                  },
                  csrf: true,
                });
                fail(new Error('Payment was cancelled. The order reservation was released.'));
              } catch (error) {
                fail(new Error(`Payment was cancelled, but the order could not be released: ${error.message}`));
              }
            },
            onError: (error) => {
              setPaymentStatus('Payment failed.');
              apiRequest('/api/payments/pi/failure', {
                method: 'POST',
                body: { orderReference: order.reference },
                csrf: true,
              }).catch(() => {});
              fail(error);
            },
          });
        } catch (error) {
          fail(error);
        }
      });
    } catch (error) {
      setCheckoutError(error.message);
      if (!paymentStatus.startsWith('Verified')) setPaymentStatus('');
    } finally {
      setIsCheckingOut(false);
    }
  };

  if (!isCartOpen) return null;

  return (
    <div className="cart-overlay" onClick={() => setIsCartOpen(false)}>
      <div className="cart-sidebar" onClick={(e) => e.stopPropagation()}>
        <div className="cart-header">
          <h3>🛒 Your Cart</h3>
          <button className="cart-close" onClick={() => setIsCartOpen(false)}>✕</button>
        </div>

        {orderConfirmation && (
          <div className="cart-order-confirmation" role="status">
            Payment verified for order {orderConfirmation}.
            <button type="button" onClick={() => setOrderConfirmation('')}>Dismiss</button>
          </div>
        )}

        {cart.length === 0 ? (
          <div className="cart-empty">
            <div className="empty-icon">🛒</div>
            <p>Your cart is empty</p>
            <button className="btn-shop" onClick={() => setIsCartOpen(false)}>
              Continue Shopping
            </button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {cart.map((item) => (
                <div key={item.id} className="cart-item">
                  <img src={item.image} alt={item.name} className="cart-item-image" />
                  <div className="cart-item-details">
                    <h4>{item.name}</h4>
                    <p className="cart-item-price">π {item.price} / {item.unit}</p>
                    <div className="cart-item-quantity">
                      <button 
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="qty-btn"
                      >
                        -
                      </button>
                      <span>{item.quantity}</span>
                      <button 
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="qty-btn"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <button 
                    className="cart-item-remove" 
                    onClick={() => removeFromCart(item.id)}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            <div className="cart-footer">
              <div className="cart-total">
                <span>Total:</span>
                <span className="total-price">π {cartTotal}</span>
              </div>
              {!checkoutOpen ? (
                <button className="btn-checkout" onClick={() => setCheckoutOpen(true)}>
                  Proceed to Checkout
                </button>
              ) : (
                <form className="checkout-form" onSubmit={handleCheckout}>
                  <h4>Delivery details</h4>
                  <label>
                    Full name
                    <input required maxLength="100" value={customer.customerName} onChange={(event) => setCustomer({ ...customer, customerName: event.target.value })} />
                  </label>
                  <label>
                    Email
                    <input required type="email" maxLength="254" value={customer.customerEmail} onChange={(event) => setCustomer({ ...customer, customerEmail: event.target.value })} />
                  </label>
                  <label>
                    Phone
                    <input required type="tel" maxLength="40" value={customer.customerPhone} onChange={(event) => setCustomer({ ...customer, customerPhone: event.target.value })} />
                  </label>
                  <label>
                    Delivery address
                    <textarea required maxLength="500" value={customer.deliveryAddress} onChange={(event) => setCustomer({ ...customer, deliveryAddress: event.target.value })} />
                  </label>
                  <label>
                    Delivery instructions (optional)
                    <textarea maxLength="1000" value={customer.deliveryInstructions} onChange={(event) => setCustomer({ ...customer, deliveryInstructions: event.target.value })} />
                  </label>
                  {!isPiBrowser && (
                    <p className="checkout-pi-browser-note">
                      Pi payments require Pi Browser for the official payment authorization flow.
                    </p>
                  )}
                  {paymentReference && (
                    <div className="checkout-pi-summary" role="status">
                      <strong>Pay with Pi (π)</strong>
                      <span>Order: {paymentReference}</span>
                      <span>Total: π {paymentAmount}</span>
                      <span>Payment method: Pi Testnet/Sandbox</span>
                    </div>
                  )}
                  {checkoutError && <p className="checkout-error" role="alert">{checkoutError}</p>}
                  {paymentStatus && <p className="checkout-payment-status" role="status">{paymentStatus}</p>}
                  <button className="btn-checkout" type="submit" disabled={isCheckingOut}>
                    {isCheckingOut ? 'Waiting for Pi...' : 'Pay with Pi (π)'}
                  </button>
                  <button className="btn-clear" type="button" onClick={() => setCheckoutOpen(false)} disabled={isCheckingOut}>
                    Back to cart
                  </button>
                </form>
              )}
              <button className="btn-clear" onClick={clearCart}>
                Clear Cart
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Cart;
