import { useCallback, useEffect, useState } from 'react';

export function useGeolocation() {
  const [state, setState] = useState({ position: null, error: null, loading: false });
  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setState({ position: null, error: 'Geolocation is not supported', loading: false });
      return;
    }
    setState((s) => ({ ...s, loading: true, error: null }));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setState({ position: [coords.latitude, coords.longitude], error: null, loading: false }),
      () => setState({ position: null, error: 'Location unavailable. Pick it on the map instead.', loading: false }),
      { timeout: 10000 },
    );
  }, []);
  return { ...state, locate };
}

export function useOnlineStatus() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}

export function useOutsideClick(ref, handler) {
  useEffect(() => {
    const listener = (e) => { if (ref.current && !ref.current.contains(e.target)) handler(); };
    document.addEventListener('pointerdown', listener);
    return () => document.removeEventListener('pointerdown', listener);
  }, [ref, handler]);
}
