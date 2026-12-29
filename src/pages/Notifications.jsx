import { Link } from 'react-router-dom';
import { useNotifications } from '../features/notifications/NotificationContext';
import { Card, Empty } from '../components/common/ui';
import { formatDate } from '../utils';

export default function Notifications() {
  const { items, unread, error, markRead } = useNotifications();
  return (
    <>
      <div className="row between">
        <h1>Notifications ({unread} unread)</h1>
        <button disabled={!unread} onClick={() => markRead(items.filter((n) => !n.read).map((n) => n.id))}>Mark all as read</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!items.length && <Empty>No notifications yet.</Empty>}
      {items.map((n) => (
        <Card key={n.id} className={n.read ? '' : 'unread'}>
          <Link to={`/complaints/${n.complaintId}`} onClick={() => !n.read && markRead([n.id])}>{n.message}</Link>
          <p className="muted">{formatDate(n.createdAt)}</p>
          {!n.read && <button onClick={() => markRead([n.id])}>Mark as read</button>}
        </Card>
      ))}
    </>
  );
}
