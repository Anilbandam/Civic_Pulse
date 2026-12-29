import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { usePolling } from '../../hooks/dataHooks';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [error, setError] = useState(null);
  const seen = useRef(null);

  const load = useCallback(async () => {
    try {
      const data = await api.get(`/notifications?userId=${user.id}&_sort=createdAt&_order=desc`);
      if (seen.current) data.filter((n) => !seen.current.has(n.id)).slice(0, 3).forEach((n) => toast(n.message));
      seen.current = new Set(data.map((n) => n.id));
      setItems(data);
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [user.id, toast]);

  usePolling(load, 8000);

  const markRead = async (ids) => {
    setItems((list) => list.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n)));
    try {
      await Promise.all(ids.map((id) => api.patch(`/notifications/${id}`, { read: true })));
    } catch {
      toast('Could not mark as read', 'error');
      load();
    }
  };

  const unread = items.filter((n) => !n.read).length;
  return <NotificationContext.Provider value={{ items, unread, error, markRead }}>{children}</NotificationContext.Provider>;
}

export const useNotifications = () => useContext(NotificationContext);
