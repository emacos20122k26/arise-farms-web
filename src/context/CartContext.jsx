import { createContext, useContext, useState, useEffect, useRef } from 'react';

const CartContext = createContext();
const CART_STORAGE_KEY = 'ariseFarmsCart-v2';
const PRICE_SCALE = 10_000_000n;

function priceToScaledInteger(price) {
  const match = String(price).match(/^(\d+)(?:\.(\d{1,7}))?$/);
  if (!match) return 0n;
  return BigInt(match[1]) * PRICE_SCALE
    + BigInt((match[2] ?? '').padEnd(7, '0') || '0');
}

function formatScaledPrice(amount) {
  const whole = amount / PRICE_SCALE;
  const fraction = (amount % PRICE_SCALE).toString().padStart(7, '0').replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : whole.toString();
}

function readStoredCart() {
  try {
    const savedCart = localStorage.getItem(CART_STORAGE_KEY);
    if (!savedCart) return [];
    const parsedCart = JSON.parse(savedCart);
    if (!Array.isArray(parsedCart)) throw new TypeError('Stored cart is not an array');
    return parsedCart.filter((item) => item
      && typeof item.id === 'string'
      && typeof item.name === 'string'
      && /^\d+(?:\.\d{1,7})?$/.test(String(item.price))
      && Number.isInteger(item.quantity)
      && item.quantity > 0
      && item.quantity <= 1000);
  } catch (error) {
    console.error('Unable to restore the saved cart; starting with an empty cart.', error);
    try {
      localStorage.removeItem(CART_STORAGE_KEY);
    } catch (storageError) {
      console.error('Unable to remove the invalid saved cart.', storageError);
    }
    return [];
  }
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(readStoredCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  const toastTimer = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (error) {
      console.error('Unable to save the cart in browser storage.', error);
    }
  }, [cart]);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const addToCart = (product) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.id === product.id);
      if (existingItem) {
        return prevCart.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prevCart, { ...product, quantity: 1 }];
    });
    showToast(`${product.name} added to cart!`, 'success');
  };

  const removeFromCart = (productId) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== productId));
    showToast('Item removed from cart', 'error');
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
    showToast('Cart cleared', 'success');
  };

  const cartTotal = formatScaledPrice(cart.reduce(
    (total, item) => total + priceToScaledInteger(item.price) * BigInt(item.quantity),
    0n,
  ));
  const cartCount = cart.reduce((count, item) => count + item.quantity, 0);

  const showToast = (message, type = 'success') => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => {
      setToast({ show: false, message: '', type: 'success' });
      toastTimer.current = null;
    }, 3000);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        showToast,
        cartTotal,
        cartCount,
        isCartOpen,
        setIsCartOpen,
        toast,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
