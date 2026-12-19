import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, rupees } from '../api';
import { useAuth, useCart } from '../context';

export default function CanteenMenu() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [vegOnly, setVegOnly] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const { add, cart, count } = useCart();

  useEffect(() => {
    api(`/canteens/${id}/menu${vegOnly ? '?veg=true' : ''}`).then(setData).catch((e) => setError(e.message));
  }, [id, vegOnly]);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;
  const { canteen, items } = data;
  const byCategory = items.reduce((acc, it) => ({ ...acc, [it.category]: [...(acc[it.category] || []), it] }), {});
  const otherCanteenInCart = cart.canteen && cart.canteen._id !== canteen._id;

  return (
    <>
      <h1>{canteen.name}</h1>
      <p className="muted">{canteen.location} · {canteen.openingHours} {canteen.isOpen ? '' : '· Closed now'}</p>
      <label className="inline"><input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} /> Veg only</label>
      {otherCanteenInCart && <p className="warn">Adding an item here will empty your cart from {cart.canteen.name}.</p>}
      {Object.entries(byCategory).map(([cat, list]) => (
        <section key={cat}>
          <h3>{cat}</h3>
          {list.map((it) => (
            <div key={it._id} className="row">
              <div>
                <span className={`dot ${it.isVeg ? 'veg' : 'nonveg'}`} /> <strong>{it.name}</strong>
                {it.description && <div className="muted small">{it.description}</div>}
              </div>
              <div className="right">
                {rupees(it.price)}{' '}
                <button disabled={!it.available || !canteen.isOpen || user?.role === 'vendor'} onClick={() => add(canteen, it)}>
                  {it.available ? 'Add' : 'Sold out'}
                </button>
              </div>
            </div>
          ))}
        </section>
      ))}
      {items.length === 0 && <p className="muted">No items on the menu yet.</p>}
      {count > 0 && <Link className="floating" to="/cart">View cart ({count})</Link>}
    </>
  );
}
