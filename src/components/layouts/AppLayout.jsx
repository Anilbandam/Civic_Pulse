import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../features/notifications/NotificationContext';
import { fetchComplaints } from '../../store/complaintsSlice';
import { usePolling } from '../../hooks/dataHooks';
import { useOnlineStatus, useOutsideClick } from '../../hooks/uiHooks';
import { HOME_BY_ROLE } from '../../constants';
import CommandPalette from '../common/CommandPalette';
import { ErrorBoundary } from '../common/ui';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const { unread } = useNotifications();
  const online = useOnlineStatus();
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  const header = useRef(null);
  const palette = useRef(null);

  // Live updates: poll the API, and refresh at once when another tab changes data
  const refresh = useCallback(() => { dispatch(fetchComplaints()); }, [dispatch]);
  usePolling(refresh, 10000);
  useEffect(() => {
    if (!window.BroadcastChannel) return undefined;
    const channel = new BroadcastChannel('civicpulse');
    channel.onmessage = refresh;
    window.addEventListener('cp-changed', send);
    function send() { channel.postMessage('changed'); }
    return () => { window.removeEventListener('cp-changed', send); channel.close(); };
  }, [refresh]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette.current.toggle(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => setMenu(false), [pathname]);
  useOutsideClick(header, useCallback(() => setMenu(false), []));

  const links = [
    [HOME_BY_ROLE[user.role], 'Dashboard'],
    ...(user.role === 'citizen' ? [['/report', 'Report issue']] : []),
    ['/complaints', 'Explore'],
    ['/map', 'City map'],
    ...(user.role === 'admin' ? [['/analytics', 'Analytics']] : []),
    ['/notifications', 'Notifications'],
    ['/settings', 'Settings'],
  ];

  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <header ref={header}>
        <Link to={HOME_BY_ROLE[user.role]} className="brand">CivicPulse</Link>
        <button className="menu-btn" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>Menu</button>
        <nav className={menu ? 'open' : ''}>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to}>{label}{to === '/notifications' && unread > 0 && <span className="count">{unread}</span>}</NavLink>
          ))}
          <button onClick={toggle}>{theme === 'light' ? 'Dark' : 'Light'} mode</button>
          <button onClick={logout}>Logout</button>
        </nav>
      </header>
      {!online && <div className="offline" role="alert">You are offline. Report drafts stay saved on this device.</div>}
      <main id="main">
        <ErrorBoundary key={pathname}><Outlet /></ErrorBoundary>
      </main>
      <footer>Student project with a simulated API. Not a live civic service. Press Ctrl+K to jump between pages.</footer>
      <CommandPalette ref={palette} links={links} />
    </>
  );
}
