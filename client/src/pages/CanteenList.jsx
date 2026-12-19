import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function CanteenList() {
  const [canteens, setCanteens] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      api(`/canteens${search ? `?search=${encodeURIComponent(search)}` : ''}`)
        .then(setCanteens)
        .catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <>
      <h1>Campus canteens</h1>
      <input placeholder="Search canteens…" value={search} onChange={(e) => setSearch(e.target.value)} />
      {error && <p className="error">{error}</p>}
      {!canteens ? (
        <p className="muted">Loading…</p>
      ) : canteens.length === 0 ? (
        <p className="muted">No canteens found.</p>
      ) : (
        <div className="grid">
          {canteens.map((c) => (
            <Link key={c._id} to={`/canteens/${c._id}`} className="card canteen">
              <h3>{c.name}</h3>
              <p className="muted">{c.location || 'On campus'} · {c.openingHours}</p>
              <span className={`badge ${c.isOpen ? 'open' : 'closed'}`}>{c.isOpen ? 'Open' : 'Closed'}</span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
