import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { useAuth, useCart } from './context';
import AuthPage from './pages/AuthPage';
import CanteenList from './pages/CanteenList';
import CanteenMenu from './pages/CanteenMenu';
import Cart from './pages/Cart';
import MyOrders from './pages/MyOrders';
import VendorDashboard from './pages/VendorDashboard';

function Protected({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  return (
    <>
      <header className="nav">
        <Link to="/" className="brand">🍽️ Canteen Portal</Link>
        <nav>
          {user?.role === 'vendor' ? (
            <NavLink to="/vendor">Dashboard</NavLink>
          ) : (
            <>
              <NavLink to="/" end>Canteens</NavLink>
              {user && <NavLink to="/orders">My orders</NavLink>}
              <NavLink to="/cart">Cart{count ? ` (${count})` : ''}</NavLink>
            </>
          )}
          {user ? (
            <button className="link" onClick={logout}>Log out ({user.name})</button>
          ) : (
            <NavLink to="/login">Log in</NavLink>
          )}
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={user?.role === 'vendor' ? <Navigate to="/vendor" /> : <CanteenList />} />
          <Route path="/canteens/:id" element={<CanteenMenu />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/orders" element={<Protected role="consumer"><MyOrders /></Protected>} />
          <Route path="/vendor" element={<Protected role="vendor"><VendorDashboard /></Protected>} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
    </>
  );
}
