import { useEffect, useState } from 'react';
import { api, rupees } from '../api';
import { useAuth } from '../context';

const NEXT = { placed: ['accepted', 'rejected'], accepted: ['preparing', 'ready'], preparing: ['ready'], ready: ['completed'] };
const EMPTY = { name: '', price: '', category: 'General', description: '', isVeg: true };

export default function VendorDashboard() {
  const { canteen, setCanteen } = useAuth();
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');

  const loadOrders = () => api('/orders/mine').then(setOrders).catch((e) => setError(e.message));
  const loadMenu = () => canteen && api(`/canteens/${canteen._id}/menu`).then((d) => setItems(d.items));

  useEffect(() => {
    loadOrders();
    const t = setInterval(loadOrders, 10000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { loadMenu(); }, [canteen?._id]);

  const run = (fn) => async (...args) => {
    setError('');
    try { await fn(...args); } catch (e) { setError(e.message); }
  };
  const setStatus = run(async (id, status) => { await api(`/orders/${id}/status`, { method: 'PATCH', body: { status } }); loadOrders(); });
  const toggleOpen = run(async () => setCanteen(await api('/canteens/mine', { method: 'PATCH', body: { isOpen: !canteen.isOpen } })));
  const addItem = run(async (e) => {
    e.preventDefault();
    await api('/canteens/mine/menu', { method: 'POST', body: { ...form, price: Number(form.price) } });
    setForm(EMPTY);
    loadMenu();
  });
  const toggleItem = run(async (it) => { await api(`/canteens/mine/menu/${it._id}`, { method: 'PATCH', body: { available: !it.available } }); loadMenu(); });
  const deleteItem = run(async (it) => { await api(`/canteens/mine/menu/${it._id}`, { method: 'DELETE' }); loadMenu(); });

  if (!canteen) return <p className="muted">Loading your canteen…</p>;
  const active = orders.filter((o) => NEXT[o.status]);
  const revenue = orders.filter((o) => o.status === 'completed').reduce((s, o) => s + o.total, 0);

  return (
    <>
      <div className="row">
        <h1>{canteen.name}</h1>
        <button onClick={toggleOpen} className={canteen.isOpen ? 'danger' : ''}>{canteen.isOpen ? 'Close canteen' : 'Open canteen'}</button>
      </div>
      <p className="muted">{active.length} active order{active.length === 1 ? '' : 's'} · {rupees(revenue)} from completed orders</p>
      <div className="tabs">
        <button className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>Orders</button>
        <button className={tab === 'menu' ? 'active' : ''} onClick={() => setTab('menu')}>Menu</button>
      </div>
      {error && <p className="error">{error}</p>}

      {tab === 'orders' && (
        <>
          {orders.length === 0 && <p className="muted">No orders yet.</p>}
          {orders.map((o) => (
            <div key={o._id} className="card">
              <div className="row"><strong>{o.consumer?.name}</strong><span className={`badge status-${o.status}`}>{o.status}</span></div>
              <div className="muted small">{new Date(o.createdAt).toLocaleTimeString()} {o.note && `· “${o.note}”`}</div>
              <ul>{o.items.map((i) => <li key={i.menuItem}>{i.quantity} × {i.name}</li>)}</ul>
              <div className="row"><span>{rupees(o.total)}</span>
                <span className="actions">{(NEXT[o.status] || []).map((s) => (
                  <button key={s} className={`small ${s === 'rejected' ? 'danger' : ''}`} onClick={() => setStatus(o._id, s)}>Mark {s}</button>
                ))}</span>
              </div>
            </div>
          ))}
        </>
      )}

      {tab === 'menu' && (
        <>
          <form className="card" onSubmit={addItem}>
            <h3>Add a menu item</h3>
            <div className="form-row">
              <input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <input placeholder="Price" type="number" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
              <input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              <label className="inline"><input type="checkbox" checked={form.isVeg} onChange={(e) => setForm({ ...form, isVeg: e.target.checked })} /> Veg</label>
              <button type="submit">Add</button>
            </div>
          </form>
          {items.map((it) => (
            <div key={it._id} className="row card">
              <span><span className={`dot ${it.isVeg ? 'veg' : 'nonveg'}`} /> {it.name} <span className="muted">· {it.category}</span></span>
              <span>{rupees(it.price)}{' '}
                <button className="small" onClick={() => toggleItem(it)}>{it.available ? 'Mark sold out' : 'Mark available'}</button>{' '}
                <button className="small danger" onClick={() => deleteItem(it)}>Delete</button>
              </span>
            </div>
          ))}
        </>
      )}
    </>
  );
}
