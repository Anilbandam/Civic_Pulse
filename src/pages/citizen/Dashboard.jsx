import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/dataHooks';
import { selectComplaints } from '../../store/complaintsSlice';
import { Card, ComplaintsGate, Empty, ErrorState, Skeleton, StatCard } from '../../components/common/ui';
import ComplaintCard from '../../features/complaints/ComplaintCard';
import { formatDate, greeting } from '../../utils';

export default function CitizenDashboard() {
  const { user } = useAuth();
  const mine = useSelector(selectComplaints).filter((c) => c.userId === user.id);
  const activity = useFetch('/activityLogs?_sort=createdAt&_order=desc&_limit=100');
  const myIds = new Set(mine.map((c) => c.id));
  const recent = (activity.data || []).filter((a) => myIds.has(a.complaintId)).slice(0, 6);

  return (
    <>
      <div className="row between">
        <h1>{greeting()}, {user.name}</h1>
        <Link className="button primary" to="/report">Report an issue</Link>
      </div>
      <ComplaintsGate>{() => (
        <>
          <div className="grid stats">
            <StatCard label="Total" value={mine.length} />
            <StatCard label="Pending" value={mine.filter((c) => c.status !== 'resolved').length} />
            <StatCard label="Resolved" value={mine.filter((c) => c.status === 'resolved').length} />
            <StatCard label="Critical" value={mine.filter((c) => c.priority === 'critical').length} />
          </div>
          <Card title="Recent activity">
            {activity.error ? <ErrorState message={activity.error} onRetry={activity.refetch} />
              : activity.loading ? <Skeleton count={1} />
              : recent.length ? <ul>{recent.map((a) => <li key={a.id}><Link to={`/complaints/${a.complaintId}`}>{a.text}</Link> <span className="muted">{formatDate(a.createdAt)}</span></li>)}</ul>
              : <Empty>No activity yet.</Empty>}
          </Card>
          <h2>My reports</h2>
          {mine.length ? (
            <div className="grid">
              {[...mine].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map((c) => <ComplaintCard key={c.id} complaint={c} />)}
            </div>
          ) : <Empty>You have not reported anything yet.</Empty>}
        </>
      )}</ComplaintsGate>
    </>
  );
}
