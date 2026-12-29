import { useSelector } from 'react-redux';
import { useAuth } from '../../context/AuthContext';
import { selectComplaints } from '../../store/complaintsSlice';
import { ComplaintsGate, Empty, StatCard, Tabs } from '../../components/common/ui';
import ComplaintCard from '../../features/complaints/ComplaintCard';
import { STATUSES, STATUS_LABEL } from '../../constants';

export default function Assignments() {
  const { user } = useAuth();
  const mine = useSelector(selectComplaints).filter((c) => c.assignedTo === user.officerId);
  return (
    <>
      <h1>My assignments</h1>
      <p className="muted">Open a report to change its status or record progress.</p>
      <ComplaintsGate>{() => (
        <>
          <div className="grid stats">{STATUSES.map((s) => <StatCard key={s} label={STATUS_LABEL[s]} value={mine.filter((c) => c.status === s).length} />)}</div>
          <Tabs initial="in-progress">
            <Tabs.List>{STATUSES.map((s) => <Tabs.Tab key={s} id={s}>{STATUS_LABEL[s]}</Tabs.Tab>)}</Tabs.List>
            {STATUSES.map((s) => {
              const items = mine.filter((c) => c.status === s);
              return (
                <Tabs.Panel key={s} id={s}>
                  {items.length ? <div className="grid">{items.map((c) => <ComplaintCard key={c.id} complaint={c} />)}</div> : <Empty>No reports here.</Empty>}
                </Tabs.Panel>
              );
            })}
          </Tabs>
        </>
      )}</ComplaintsGate>
    </>
  );
}
