import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/common/ui';

export default function Settings() {
  const { user, updateProfile } = useAuth();
  const { theme, toggle } = useTheme();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [prefs, setPrefs] = useState({ status: true, comments: true, ...user.prefs });

  const save = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return toast('Enter your name', 'error');
    try { await updateProfile({ name: name.trim(), prefs }); toast('Settings saved', 'success'); }
    catch (err) { toast(err.message, 'error'); }
  };
  const check = (key, label) => (
    <label className="check"><input type="checkbox" checked={prefs[key]} onChange={(e) => setPrefs((p) => ({ ...p, [key]: e.target.checked }))} /> {label}</label>
  );

  return (
    <>
      <h1>Settings</h1>
      <Card title="Profile and notifications">
        <form className="stack" onSubmit={save}>
          <label>Name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label>Email<input value={user.email} disabled /></label>
          {check('status', 'Status and assignment updates')}
          {check('comments', 'New comments on my reports')}
          <button className="primary">Save</button>
        </form>
      </Card>
      <Card title="Appearance">
        <button onClick={toggle}>Switch to {theme === 'light' ? 'dark' : 'light'} mode</button>
      </Card>
    </>
  );
}
