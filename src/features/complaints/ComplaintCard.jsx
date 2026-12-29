import { memo } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/common/ui';
import { formatDate } from '../../utils';

function ComplaintCard({ complaint: c, bookmarked, onBookmark }) {
  return (
    <article className="card complaint">
      <div className="row"><Badge status={c.status} /><Badge priority={c.priority} /></div>
      <h3><Link to={`/complaints/${c.id}`}>{c.title}</Link></h3>
      <p className="muted">{c.category} · {formatDate(c.createdAt)} · {c.votes} votes</p>
      {onBookmark && (
        <button aria-pressed={bookmarked} onClick={() => onBookmark(c.id)}>{bookmarked ? '★ Saved' : '☆ Save'}</button>
      )}
    </article>
  );
}

export default memo(ComplaintCard);
