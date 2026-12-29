import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { api } from '../services/api';
import { uid } from '../utils';

const AuthContext = createContext(null);
const KEY = 'cp-user';

const readUser = () => {
  try { return JSON.parse(localStorage.getItem(KEY) || sessionStorage.getItem(KEY)); } catch { return null; }
};
// MOCK authentication for learning only. Never store or compare passwords like this in production.
const strip = ({ password, ...safe }) => safe;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);

  const save = useCallback((u, remember) => {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
    if (u) (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(u));
    setUser(u);
  }, []);

  const login = useCallback(async (email, password, remember) => {
    const [found] = await api.get(`/users?email=${encodeURIComponent(email.trim().toLowerCase())}`);
    if (!found || found.password !== password) throw new Error('Incorrect email or password');
    save(strip(found), remember);
  }, [save]);

  const register = useCallback(async ({ name, email, password }) => {
    const mail = email.trim().toLowerCase();
    const existing = await api.get(`/users?email=${encodeURIComponent(mail)}`);
    if (existing.length) throw new Error('That email is already registered');
    const created = await api.post('/users', {
      id: uid(), name: name.trim(), email: mail, password, role: 'citizen', prefs: { status: true, comments: true },
    });
    save(strip(created), true);
  }, [save]);

  const updateProfile = useCallback(async (changes) => {
    const full = await api.get(`/users/${user.id}`);
    const updated = await api.put(`/users/${user.id}`, { ...full, ...changes });
    save(strip(updated), Boolean(localStorage.getItem(KEY)));
  }, [user, save]);

  const logout = useCallback(() => save(null), [save]);
  const value = useMemo(() => ({ user, login, register, logout, updateProfile }), [user, login, register, logout, updateProfile]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
