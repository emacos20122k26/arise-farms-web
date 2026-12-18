import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    try {
      const result = await apiRequest('/api/auth/me');
      setUser(result.user);
    } catch (error) {
      if (error.message !== 'Authentication required') throw error;
      setUser(null);
    } finally {
      setIsAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (window.Pi) {
        window.Pi.init({
          version: '2.0',
          sandbox: import.meta.env.VITE_PI_SANDBOX !== 'false',
        });
      }
      void refreshAuth();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshAuth]);

  const signInWithPi = useCallback(async () => {
    if (!window.Pi) throw new Error('Open this sign-in flow in Pi Browser or a browser with the Pi SDK loaded.');
    window.Pi.init({
      version: '2.0',
      sandbox: import.meta.env.VITE_PI_SANDBOX !== 'false',
    });
    const auth = await window.Pi.authenticate(
      ['username'],
      () => {},
    );
    const result = await apiRequest('/api/auth/pi/authenticate', {
      method: 'POST',
      body: { accessToken: auth.accessToken },
      csrf: true,
    });
    setUser(result.user);
    setIsAuthLoading(false);
    return result.user;
  }, []);

  const completePiSignIn = useCallback(async (accessToken) => {
    const result = await apiRequest('/api/auth/pi/oauth', {
      method: 'POST',
      body: { accessToken },
      csrf: true,
    });
    setUser(result.user);
    setIsAuthLoading(false);
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    await apiRequest('/api/auth/logout', { method: 'POST', csrf: true });
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      isAuthLoading,
      refreshAuth,
      signInWithPi,
      completePiSignIn,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
