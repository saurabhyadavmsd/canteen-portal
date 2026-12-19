import { useEffect, useState } from 'react';
import { api, rupees } from '../api';

export default function MyOrders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const load = () => api('/orders/mine').then(setOrders).catch((e) => setError(e.message));

  useEffect(() => {
    load();
    const t = setInterval(load, 10000); // refresh statuses every 10 s
    return () => clearInterval(t);
  }, []);

  async function cancel(id) {
    try {
      await api(`/orders/${id}/cancel`, { method: 'POST' });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  if (!orders) return <p className="muted">Loading…</p>;
  return (
    <>
      <h1>My orders</h1>
      {error && <p className="error">{error}</p>}
      {orders.length === 0 && <p className="muted">No orders yet.</p>}
      {orders.map((o) => (
        <div key={o._id} className="card">
          <div className="row">
            <strong>{o.canteen?.name}</strong>
            <span className={`badge status-${o.status}`}>{o.status}</span>
          </div>
          <div className="muted small">{new Date(o.createdAt).toLocaleString()}</div>
          <ul>{o.items.map((i) => <li key={i.menuItem}>{i.quantity} × {i.name}</li>)}</ul>
          <div className="row"><span>Total {rupees(o.total)}</span>
            {o.status === 'placed' && <button className="small" onClick={() => cancel(o._id)}>Cancel</button>}
          </div>
        </div>
      ))}
    </>
  );
}
