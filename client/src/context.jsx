import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api';

const AuthContext = createContext(null);
const CartContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [canteen, setCanteen] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('token')));

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api('/auth/me')
      .then((d) => {
        setUser(d.user);
        setCanteen(d.canteen);
      })
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  const login = (data) => {
    localStorage.setItem('token', data.token);
    setUser(data.user);
    setCanteen(data.canteen || null);
    if (data.user.role === 'vendor' && !data.canteen) api('/auth/me').then((d) => setCanteen(d.canteen));
  };
  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setCanteen(null);
  };
  return (
    <AuthContext.Provider value={{ user, canteen, setCanteen, loading, login, logout }}>{children}</AuthContext.Provider>
  );
}

// The cart holds items from one canteen at a time.
export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cart')) || { canteen: null, lines: {} };
    } catch {
      return { canteen: null, lines: {} };
    }
  });
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  const add = (canteen, item) =>
    setCart((c) => {
      const base = c.canteen && c.canteen._id === canteen._id ? c : { canteen, lines: {} };
      const qty = (base.lines[item._id]?.quantity || 0) + 1;
      return { canteen, lines: { ...base.lines, [item._id]: { item, quantity: Math.min(qty, 20) } } };
    });
  const remove = (itemId) =>
    setCart((c) => {
      const line = c.lines[itemId];
      if (!line) return c;
      const lines = { ...c.lines };
      if (line.quantity > 1) lines[itemId] = { ...line, quantity: line.quantity - 1 };
      else delete lines[itemId];
      return Object.keys(lines).length ? { ...c, lines } : { canteen: null, lines: {} };
    });
  const clear = () => setCart({ canteen: null, lines: {} });
  const lines = Object.values(cart.lines);
  const total = lines.reduce((s, l) => s + l.item.price * l.quantity, 0);
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  return <CartContext.Provider value={{ cart, lines, total, count, add, remove, clear }}>{children}</CartContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
export const useCart = () => useContext(CartContext);
