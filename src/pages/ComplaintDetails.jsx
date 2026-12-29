import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useFetch } from '../hooks/dataHooks';
import { deleteComplaint, selectComplaintById, selectComplaints, toggleVote, updateComplaint } from '../store/complaintsSlice';
import { useBookmarks } from '../features/complaints/useBookmarks';
import Comments from '../features/complaints/Comments';
import ComplaintCard from '../features/complaints/ComplaintCard';
import { Badge, Card, ComplaintsGate, Empty, Modal, Tabs } from '../components/common/ui';
import { getWeather } from '../services/api';
import { STATUSES, STATUS_LABEL } from '../constants';
import { formatDate } from '../utils';

function Weather({ lat, lon }) {
  const [text, setText] = useState('Loading weather…');
  useEffect(() => {
    const controller = new AbortController();
    getWeather(lat, lon, controller.signal)
      .then((w) => setText(`${w.temperature_2m}°C, ${w.precipitation} mm precipitation`))
      .catch((e) => e.name !== 'AbortError' && setText('Weather unavailable right now'));
    return () => controller.abort();
  }, [lat, lon]);
  return <p className="muted">Weather at location: {text}</p>;
}

function Details({ id }) {
  const c = useSelector((s) => selectComplaintById(s, id));
  const all = useSelector(selectComplaints);
  const { user } = useAuth();
  const toast = useToast();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const bookmarks = useBookmarks();
  const history = useFetch(`/activityLogs?complaintId=${id}&_sort=createdAt&_order=desc`);
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(false);

  if (!c) return <Empty>Report not found. <Link to="/complaints">Back to all reports</Link></Empty>;

  const isOwner = c.userId === user.id;
  const canWork = user.role === 'admin' || (user.role === 'officer' && c.assignedTo === user.officerId);
  const related = all.filter((x) => x.category === c.category && x.id !== c.id).slice(0, 3);

  const save = async (changes) => {
    try {
      await dispatch(updateComplaint({ id, changes, actor: user })).unwrap();
      history.refetch();
      window.dispatchEvent(new Event('cp-changed'));
      return true;
    } catch (e) {
      toast(`Update failed: ${e.message || e}`, 'error');
      return false;
    }
  };
  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); toast('Link copied', 'success'); }
    catch { toast(`Copy this link: ${window.location.href}`); }
  };
  const remove = async () => {
    try { await dispatch(deleteComplaint(id)).unwrap(); toast('Report deleted'); navigate('/complaints'); }
    catch (e) { toast(e.message, 'error'); }
  };

  return (
    <>
      <div className="row"><Badge status={c.status} /><Badge priority={c.priority} /></div>
      <h1>{c.title}</h1>
      <p className="muted">#{c.id} · {c.category} · {formatDate(c.createdAt)}</p>
      <Card>
        <p>{c.description}</p>
        {c.image && <img src={c.image} alt="Evidence" className="preview" />}
        <p>{c.address || `${c.latitude}, ${c.longitude}`}</p>
        <Weather lat={c.latitude} lon={c.longitude} />
        {c.resolutionNote && <p><strong>Resolution note:</strong> {c.resolutionNote}</p>}
        <div className="row">
          <button aria-pressed={c.voters?.includes(user.id)} onClick={() => dispatch(toggleVote({ id, userId: user.id })).unwrap().catch(() => toast('Vote failed', 'error'))}>▲ {c.votes}</button>
          <button aria-pressed={bookmarks.has(id)} onClick={() => bookmarks.toggle(id)}>{bookmarks.has(id) ? '★ Saved' : '☆ Save'}</button>
          <button onClick={share}>Share</button>
          {isOwner && c.status === 'reported' && <button onClick={() => setEditing({ title: c.title, description: c.description })}>Edit</button>}
          {((isOwner && c.status === 'reported') || user.role === 'admin') && <button onClick={() => setDeleting(true)}>Delete</button>}
        </div>
      </Card>

      {canWork && (
        <Card title="Update progress">
          <label>Status
            <select value={c.status} onChange={(e) => save({ status: e.target.value })}>
              {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </label>
          <form className="row" onSubmit={async (e) => { e.preventDefault(); if (note.trim() && await save({ resolutionNote: note.trim() })) setNote(''); }}>
            <input aria-label="Progress or resolution note" placeholder="Progress or resolution note" value={note} onChange={(e) => setNote(e.target.value)} />
            <button className="primary">Save note</button>
          </form>
        </Card>
      )}

      <Tabs initial="comments">
        <Tabs.List><Tabs.Tab id="comments">Comments</Tabs.Tab><Tabs.Tab id="history">History</Tabs.Tab></Tabs.List>
        <Tabs.Panel id="comments"><Card><Comments complaint={c} /></Card></Tabs.Panel>
        <Tabs.Panel id="history">
          <Card>
            {history.error ? <p className="error">{history.error}</p>
              : history.data?.length ? <ul>{history.data.map((h) => <li key={h.id}>{h.text} <span className="muted">{formatDate(h.createdAt)}</span></li>)}</ul>
              : <Empty>No history yet.</Empty>}
          </Card>
        </Tabs.Panel>
      </Tabs>

      {related.length > 0 && <><h2>Related reports</h2><div className="grid">{related.map((r) => <ComplaintCard key={r.id} complaint={r} />)}</div></>}

      {editing && (
        <Modal title="Edit report" onClose={() => setEditing(null)}>
          <form className="stack" onSubmit={async (e) => {
            e.preventDefault();
            if (editing.title.trim().length < 5 || editing.description.trim().length < 15) return toast('Title needs 5 and description 15 characters', 'error');
            if (await save(editing)) setEditing(null);
          }}>
            <label>Title<input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></label>
            <label>Description<textarea value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></label>
            <button className="primary">Save</button>
          </form>
        </Modal>
      )}
      {deleting && (
        <Modal title="Delete this report?" onClose={() => setDeleting(false)}>
          <div className="row"><button className="primary" onClick={remove}>Delete</button><button onClick={() => setDeleting(false)}>Cancel</button></div>
        </Modal>
      )}
    </>
  );
}

export default function ComplaintDetails() {
  const { id } = useParams();
  return <ComplaintsGate>{() => <Details key={id} id={id} />}</ComplaintsGate>;
}
