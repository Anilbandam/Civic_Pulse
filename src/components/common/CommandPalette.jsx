import { forwardRef, useImperativeHandle, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from './ui';

// Ctrl+K palette. The parent opens it through a ref (useImperativeHandle).
const CommandPalette = forwardRef(function CommandPalette({ links }, ref) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  useImperativeHandle(ref, () => ({ toggle: () => { setQ(''); setOpen((o) => !o); } }), []);
  if (!open) return null;
  const matches = links.filter(([, label]) => label.toLowerCase().includes(q.toLowerCase()));
  const go = (to) => { setOpen(false); navigate(to); };
  return (
    <Modal title="Go to page" onClose={() => setOpen(false)}>
      <form onSubmit={(e) => { e.preventDefault(); if (matches[0]) go(matches[0][0]); }}>
        <input aria-label="Search pages" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a page name" />
      </form>
      <div className="stack">
        {matches.map(([to, label]) => <button key={to} onClick={() => go(to)}>{label}</button>)}
      </div>
    </Modal>
  );
});

export default CommandPalette;
