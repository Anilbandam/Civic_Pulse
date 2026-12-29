import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/dataHooks';
import { selectComplaints, updateComplaint } from '../../store/complaintsSlice';
import { Badge, ComplaintsGate, Empty, StatCard } from '../../components/common/ui';
import { CATEGORIES, PRIORITIES, STATUSES, STATUS_LABEL } from '../../constants';

const LIMIT = 15;

export default function KanbanBoard() {
  const all = useSelector(selectComplaints);
  const { user } = useAuth();
  const toast = useToast();
  const dispatch = useDispatch();
  const officers = useFetch('/officers');
  const [picked, setPicked] = useState([]);
  const [category, setCategory] = useState('');
  const [shown, setShown] = useState({});

  const apply = async (ids, changes) => {
    const results = await Promise.allSettled(ids.map((id) => dispatch(updateComplaint({ id, changes, actor: user })).unwrap()));
    const failed = results.filter((r) => r.status === 'rejected').length;
    if (failed) toast(`${failed} update(s) failed and were rolled back`, 'error');
    window.dispatchEvent(new Event('cp-changed'));
  };

  const drop = (e, status) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain');
    const item = all.find((c) => c.id === id);
    if (item && item.status !== status) apply([id], { status });
  };

  const bulk = (key, value) => {
    if (!value) return;
    apply(picked, { [key]: value === 'none' ? null : value });
    setPicked([]);
  };

  const officerOptions = officers.data?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>);
  const list = all.filter((c) => !category || c.category === category).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      <h1>Manage reports</h1>
      <ComplaintsGate>{() => (
        <>
          <div className="grid stats">
            <StatCard label="Total" value={all.length} />
            <StatCard label="Resolved" value={all.filter((c) => c.status === 'resolved').length} />
            <StatCard label="In progress" value={all.filter((c) => c.status === 'in-progress').length} />
            <StatCard label="Critical" value={all.filter((c) => c.priority === 'critical').length} />
          </div>
          {officers.error && <p className="error">Officers failed to load. <button onClick={officers.refetch}>Retry</button></p>}
          <div className="row">
            <label>Category
              <select value={category} onChange={(e) => { setCategory(e.target.value); setPicked([]); }}>
                <option value="">All</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          </div>
          {picked.length > 0 && (
            <div className="card row" role="region" aria-label="Bulk actions">
              <strong>{picked.length} selected</strong>
              <select aria-label="Set status" value="" onChange={(e) => bulk('status', e.target.value)}>
                <option value="">Set status…</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
              <select aria-label="Set priority" value="" onChange={(e) => bulk('priority', e.target.value)}>
                <option value="">Set priority…</option>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}
              </select>
              <select aria-label="Assign officer" value="" onChange={(e) => bulk('assignedTo', e.target.value)}>
                <option value="">Assign…</option><option value="none">Unassign</option>{officerOptions}
              </select>
              <button onClick={() => setPicked([])}>Clear</button>
            </div>
          )}
          <div className="board">
            {STATUSES.map((status) => {
              const column = list.filter((c) => c.status === status);
              const limit = shown[status] || LIMIT;
              return (
                <section key={status} className="column" onDragOver={(e) => e.preventDefault()} onDrop={(e) => drop(e, status)}>
                  <h2>{STATUS_LABEL[status]} ({column.length})</h2>
                  {!column.length && <Empty>Drop reports here</Empty>}
                  {column.slice(0, limit).map((c) => (
                    <article key={c.id} className="card" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)}>
                      <div className="row between">
                        <label className="check"><input type="checkbox" checked={picked.includes(c.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, c.id] : p.filter((x) => x !== c.id)))} /> #{c.id}</label>
                        <Badge priority={c.priority} />
                      </div>
                      <Link to={`/complaints/${c.id}`}>{c.title}</Link>
                      <select aria-label={`Status of ${c.title}`} value={c.status} onChange={(e) => apply([c.id], { status: e.target.value })}>
                        {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                      </select>
                      <select aria-label={`Priority of ${c.title}`} value={c.priority} onChange={(e) => apply([c.id], { priority: e.target.value })}>
                        {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
                      </select>
                      <select aria-label={`Officer for ${c.title}`} value={c.assignedTo || ''} onChange={(e) => apply([c.id], { assignedTo: e.target.value || null })}>
                        <option value="">Unassigned</option>{officerOptions}
                      </select>
                    </article>
                  ))}
                  {column.length > limit && <button onClick={() => setShown((s) => ({ ...s, [status]: limit + LIMIT }))}>Show more</button>}
                </section>
              );
            })}
          </div>
        </>
      )}</ComplaintsGate>
    </>
  );
}
