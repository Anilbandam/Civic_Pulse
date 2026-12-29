import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useFetch } from '../../hooks/dataHooks';
import { selectComplaints } from '../../store/complaintsSlice';
import { Card, ComplaintsGate, Empty, StatCard } from '../../components/common/ui';
import { Donut, GroupedBars } from '../../components/charts/Charts';
import { analytics, downloadFile, inDateRange, toCSV } from '../../utils';

export default function Analytics() {
  const all = useSelector(selectComplaints);
  const officers = useFetch('/officers');
  const [range, setRange] = useState({ from: '', to: '' });
  const rows = useMemo(() => all.filter((c) => inDateRange(c, range.from, range.to)), [all, range]);
  const stats = useMemo(() => analytics(rows, officers.data || []), [rows, officers.data]);

  const exportCSV = () => downloadFile('civicpulse-report.csv', toCSV(rows.map(
    ({ id, title, category, priority, status, votes, assignedTo, createdAt, resolvedAt }) =>
      ({ id, title, category, priority, status, votes, assignedTo, createdAt, resolvedAt }),
  )));

  return (
    <>
      <h1>Analytics</h1>
      <div className="row">
        <label>From<input type="date" value={range.from} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} /></label>
        <label>To<input type="date" value={range.to} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} /></label>
        <button onClick={exportCSV} disabled={!rows.length}>Export CSV</button>
      </div>
      {officers.error && <p className="error">Officer data failed to load. <button onClick={officers.refetch}>Retry</button></p>}
      <ComplaintsGate>{() => (rows.length === 0 ? <Empty>No reports in this date range.</Empty> : (
        <>
          <div className="grid stats">
            <StatCard label="Reports" value={stats.total} />
            <StatCard label="Resolved" value={stats.resolved} />
            <StatCard label="Resolution rate" value={`${stats.rate}%`} />
          </div>
          <Card title="Monthly reported and resolved"><GroupedBars data={stats.monthly} xKey="month" series={['reported', 'resolved']} /></Card>
          <Card title="Categories"><Donut data={stats.categories} /></Card>
          <Card title="Officer performance"><GroupedBars data={stats.officers} xKey="name" series={['assigned', 'resolved']} /></Card>
        </>
      ))}</ComplaintsGate>
    </>
  );
}
