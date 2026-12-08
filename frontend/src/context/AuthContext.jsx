import { createContext, useContext, useState, useCallback } from 'react';

const AuthContext = createContext(null);

const STORAGE_TOKEN_KEY = 'swiftparcel_token';
const STORAGE_CUSTOMER_KEY = 'swiftparcel_customer';

function readStoredCustomer() {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOMER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_TOKEN_KEY));
  const [customer, setCustomer] = useState(() => readStoredCustomer());

  const role = customer?.role || null;

  const login = useCallback((customerData, jwtToken) => {
    localStorage.setItem(STORAGE_TOKEN_KEY, jwtToken);
    localStorage.setItem(STORAGE_CUSTOMER_KEY, JSON.stringify(customerData));
    setToken(jwtToken);
    setCustomer(customerData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_CUSTOMER_KEY);
    setToken(null);
    setCustomer(null);
  }, []);

  return (
    <AuthContext.Provider value={{ customer, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

