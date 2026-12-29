import { useState } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../hooks/dataHooks';
import { Empty, ErrorState, Skeleton } from '../../components/common/ui';
import { notify } from '../notifications/notify';
import { formatDate, uid } from '../../utils';

function CommentForm({ initial = '', label, onSubmit, onCancel }) {
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    const ok = await onSubmit(text.trim());
    setBusy(false);
    if (ok) setText('');
  };
  return (
    <form onSubmit={submit} className="row">
      <input aria-label={label} placeholder={label} value={text} onChange={(e) => setText(e.target.value)} />
      <button className="primary" disabled={busy}>Post</button>
      {onCancel && <button type="button" onClick={onCancel}>Cancel</button>}
    </form>
  );
}

// Recursive component: each comment renders its own replies
function Comment({ comment, all, actions }) {
  const { user } = useAuth();
  const [mode, setMode] = useState(null);
  const replies = all.filter((c) => c.parentId === comment.id);
  return (
    <li>
      <p><strong>{comment.userName}</strong> <span className="muted">{formatDate(comment.createdAt)}</span></p>
      {mode === 'edit' ? (
        <CommentForm label="Edit comment" initial={comment.text} onCancel={() => setMode(null)}
          onSubmit={async (text) => { const ok = await actions.edit(comment.id, text); if (ok) setMode(null); return ok; }} />
      ) : <p>{comment.deleted ? <em>Comment deleted</em> : comment.text}</p>}
      {!comment.deleted && (
        <div className="row">
          <button onClick={() => setMode('reply')}>Reply</button>
          {comment.userId === user.id && <>
            <button onClick={() => setMode('edit')}>Edit</button>
            <button onClick={() => actions.remove(comment.id)}>Delete</button>
          </>}
        </div>
      )}
      {mode === 'reply' && (
        <CommentForm label="Write a reply" onCancel={() => setMode(null)}
          onSubmit={async (text) => { const ok = await actions.add(text, comment.id); if (ok) setMode(null); return ok; }} />
      )}
      {replies.length > 0 && <ul>{replies.map((r) => <Comment key={r.id} comment={r} all={all} actions={actions} />)}</ul>}
    </li>
  );
}

export default function Comments({ complaint }) {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, refetch } = useFetch(`/comments?complaintId=${complaint.id}`);

  const run = async (request) => {
    try { await request(); refetch(); return true; } catch (e) { toast(e.message, 'error'); return false; }
  };
  const actions = {
    add: (text, parentId = null) => run(async () => {
      await api.post('/comments', {
        id: uid(), complaintId: complaint.id, parentId, userId: user.id, userName: user.name, text,
        createdAt: new Date().toISOString(),
      });
      if (complaint.userId !== user.id) await notify(complaint.userId, complaint.id, `New comment on "${complaint.title}"`, 'comments');
    }),
    edit: (id, text) => run(() => api.patch(`/comments/${id}`, { text })),
    remove: (id) => run(() => api.patch(`/comments/${id}`, { deleted: true, text: '' })), // keeps the reply tree
  };

  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (loading && !data) return <Skeleton count={2} />;
  const roots = data.filter((c) => !c.parentId);
  return (
    <>
      <CommentForm label="Add a comment" onSubmit={(t) => actions.add(t)} />
      {roots.length ? <ul className="comments">{roots.map((c) => <Comment key={c.id} comment={c} all={data} actions={actions} />)}</ul> : <Empty>No comments yet.</Empty>}
    </>
  );
}
