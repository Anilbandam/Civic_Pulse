import { Component, createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSelector } from 'react-redux';
import { STATUS_LABEL, PRIORITY_COLOR } from '../../constants';

export const Card = ({ title, children, className = '' }) => (
  <section className={`card ${className}`}>
    {title && <h2>{title}</h2>}
    {children}
  </section>
);

export const StatCard = ({ label, value }) => (
  <div className="card stat"><span>{label}</span><strong>{value}</strong></div>
);

export const Badge = ({ status, priority }) =>
  status
    ? <span className={`badge ${status}`}>{STATUS_LABEL[status]}</span>
    : <span className="badge" style={{ background: PRIORITY_COLOR[priority], color: '#fff' }}>{priority}</span>;

export const Skeleton = ({ count = 3 }) => (
  <div className="grid" aria-busy="true" aria-label="Loading">
    {Array.from({ length: count }, (_, i) => <div key={i} className="skeleton" />)}
  </div>
);
export const Empty = ({ children = 'Nothing here yet.' }) => <p className="empty">{children}</p>;
export const ErrorState = ({ message, onRetry }) => (
  <div className="card" role="alert">
    <p className="error">{message}</p>
    {onRetry && <button onClick={onRetry}>Try again</button>}
  </div>
);

// Render-props component: handles loading / error for the complaints store
export function ComplaintsGate({ children }) {
  const { status, error } = useSelector((s) => s.complaints);
  if (status === 'failed') return <ErrorState message={`${error}. Is the API running on port 3001?`} />;
  if (status !== 'ready') return <Skeleton count={6} />;
  return children();
}

// Accessible modal: portal, focus trap, Escape, focus restore
export function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  const titleId = useId();
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement;
    const focusable = () => ref.current.querySelectorAll('button, input, select, textarea, a[href]');
    focusable()[0]?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab') return;
      const list = focusable();
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); previous?.focus(); };
  }, []);
  return createPortal(
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={ref}>
        <h2 id={titleId}>{title}</h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}

// Compound components
const TabsContext = createContext(null);
export function Tabs({ initial, children }) {
  const [active, setActive] = useState(initial);
  return <TabsContext.Provider value={{ active, setActive }}>{children}</TabsContext.Provider>;
}
Tabs.List = ({ children }) => <div className="row" role="tablist">{children}</div>;
Tabs.Tab = function Tab({ id, children }) {
  const { active, setActive } = useContext(TabsContext);
  return <button role="tab" aria-selected={active === id} className={active === id ? 'primary' : ''} onClick={() => setActive(id)}>{children}</button>;
};
Tabs.Panel = function Panel({ id, children }) {
  return useContext(TabsContext).active === id ? <div role="tabpanel">{children}</div> : null;
};

export class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error(error, info); }
  render() {
    return this.state.error
      ? <ErrorState message="Something went wrong on this screen." onRetry={() => this.setState({ error: null })} />
      : this.props.children;
  }
}
