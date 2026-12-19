import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'consumer', canteenName: '', location: '' });
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      const data =
        mode === 'login'
          ? await api('/auth/login', { method: 'POST', body: { email: form.email, password: form.password } })
          : await api('/auth/register', { method: 'POST', body: form });
      login(data);
      navigate(data.user.role === 'vendor' ? '/vendor' : '/');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="card narrow" onSubmit={submit}>
      <h2>{mode === 'login' ? 'Log in' : 'Create an account'}</h2>
      {mode === 'register' && (
        <>
          <label>Name<input value={form.name} onChange={set('name')} required /></label>
          <label>
            I am a
            <select value={form.role} onChange={set('role')}>
              <option value="consumer">Student / staff (order food)</option>
              <option value="vendor">Canteen vendor (sell food)</option>
            </select>
          </label>
          {form.role === 'vendor' && (
            <>
              <label>Canteen name<input value={form.canteenName} onChange={set('canteenName')} required /></label>
              <label>Location<input value={form.location} onChange={set('location')} /></label>
            </>
          )}
        </>
      )}
      <label>Email<input type="email" value={form.email} onChange={set('email')} required /></label>
      <label>Password<input type="password" minLength={6} value={form.password} onChange={set('password')} required /></label>
      {error && <p className="error">{error}</p>}
      <button type="submit">{mode === 'login' ? 'Log in' : 'Sign up'}</button>
      <button type="button" className="link" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
        {mode === 'login' ? 'New here? Create an account' : 'Already registered? Log in'}
      </button>
    </form>
  );
}
