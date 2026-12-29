import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { uid } from '../../utils';

export function useBookmarks() {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const ref = useRef(items);
  const busy = useRef(new Set());
  ref.current = items;

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/bookmarks?userId=${user.id}`, controller.signal).then(setItems).catch(() => {});
    return () => controller.abort();
  }, [user.id]);

  const toggle = useCallback(async (complaintId) => {
    if (busy.current.has(complaintId)) return;
    busy.current.add(complaintId);
    const existing = ref.current.find((b) => b.complaintId === complaintId);
    const added = { id: uid(), userId: user.id, complaintId };
    setItems((l) => (existing ? l.filter((b) => b.id !== existing.id) : [...l, added])); // optimistic
    try {
      if (existing) await api.del(`/bookmarks/${existing.id}`);
      else await api.post('/bookmarks', added);
    } catch {
      setItems((l) => (existing ? [...l, existing] : l.filter((b) => b.id !== added.id)));
      toast('Could not update bookmark', 'error');
    } finally {
      busy.current.delete(complaintId);
    }
  }, [user.id, toast]);

  const has = useCallback((id) => items.some((b) => b.complaintId === id), [items]);
  return { has, toggle };
}
