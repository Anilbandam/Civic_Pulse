import { useId, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { HOME_BY_ROLE } from '../../constants';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { user, login, register } = useAuth();
  const id = useId();
  const [form, setForm] = useState({ name: '', email: '', password: '', remember: true });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={HOME_BY_ROLE[user.role]} replace />;

  const set = (e) => {
    const { name, type, value, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (isRegister && form.name.trim().length < 2) found.name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) found.email = 'Enter a valid email';
    if (form.password.length < 8) found.password = 'Password needs at least 8 characters';
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      if (isRegister) await register(form);
      else await login(form.email, form.password, form.remember);
    } catch (err) {
      setErrors({ form: err.message === 'Failed to fetch' ? 'Cannot reach the API. Run: npm run dev' : err.message });
      setBusy(false);
    }
  };

  const field = (name, label, type, autoComplete) => (
    <div>
      <label htmlFor={id + name}>{label}</label>
      <input id={id + name} name={name} type={type} autoComplete={autoComplete} value={form[name]} onChange={set} aria-invalid={!!errors[name]} />
      {errors[name] && <p className="error">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="auth card">
      <h1>CivicPulse</h1>
      <p className="muted">{isRegister ? 'Create a citizen account' : 'Log in to report and track city issues'}</p>
      <form onSubmit={submit} noValidate className="stack">
        {isRegister && field('name', 'Name', 'text', 'name')}
        {field('email', 'Email', 'email', 'email')}
        {field('password', 'Password', show ? 'text' : 'password', isRegister ? 'new-password' : 'current-password')}
        <button type="button" onClick={() => setShow((s) => !s)}>{show ? 'Hide' : 'Show'} password</button>
        {!isRegister && <label className="check"><input type="checkbox" name="remember" checked={form.remember} onChange={set} /> Remember me</label>}
        {errors.form && <p className="error" role="alert">{errors.form}</p>}
        <button className="primary" disabled={busy}>{isRegister ? 'Register' : 'Log in'}</button>
      </form>
      <p>{isRegister ? <Link to="/login">I already have an account</Link> : <Link to="/register">Create an account</Link>}</p>
      {!isRegister && <p className="muted">Demo: student@ / admin@ / officer@example.com, password123</p>}
    </div>
  );
}
