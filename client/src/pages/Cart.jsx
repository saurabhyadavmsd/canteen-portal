import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, rupees } from '../api';
import { useAuth, useCart } from '../context';

export default function Cart() {
  const { cart, lines, total, add, remove, clear } = useCart();
  const { user } = useAuth();
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  if (!lines.length) return <p>Your cart is empty. <Link to="/">Browse canteens</Link></p>;

  async function placeOrder() {
    setError('');
    try {
      await api('/orders', {
        method: 'POST',
        body: {
          canteenId: cart.canteen._id,
          note,
          items: lines.map((l) => ({ menuItemId: l.item._id, quantity: l.quantity })),
        },
      });
      clear();
      navigate('/orders');
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="card narrow">
      <h2>Your order from {cart.canteen.name}</h2>
      {lines.map(({ item, quantity }) => (
        <div key={item._id} className="row">
          <span>{item.name}</span>
          <span className="right">
            <button className="small" onClick={() => remove(item._id)}>−</button> {quantity}{' '}
            <button className="small" onClick={() => add(cart.canteen, item)}>+</button> {rupees(item.price * quantity)}
          </span>
        </div>
      ))}
      <div className="row total"><span>Total</span><span>{rupees(total)}</span></div>
      <label>Note for the canteen<input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Less spicy, please" /></label>
      {error && <p className="error">{error}</p>}
      {user ? (
        <button onClick={placeOrder}>Place order (pay at pickup)</button>
      ) : (
        <p><Link to="/login">Log in</Link> to place your order.</p>
      )}
    </div>
  );
}
