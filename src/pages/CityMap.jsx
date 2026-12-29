import { useState } from 'react';
import { useSelector } from 'react-redux';
import { selectComplaints } from '../store/complaintsSlice';
import { useGeolocation } from '../hooks/uiHooks';
import MapView from '../features/complaints/MapView';
import { ComplaintsGate } from '../components/common/ui';
import { CATEGORIES, PRIORITIES, PRIORITY_COLOR } from '../constants';
import { distanceKm } from '../utils';

export default function CityMap() {
  const all = useSelector(selectComplaints);
  const geo = useGeolocation();
  const [category, setCategory] = useState('');
  const [radius, setRadius] = useState(0);
  const shown = all.filter((c) =>
    (!category || c.category === category) &&
    (!radius || !geo.position || distanceKm(...geo.position, c.latitude, c.longitude) <= radius));

  return (
    <>
      <h1>City map</h1>
      <div className="row">
        <label>Category
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <button onClick={geo.locate} disabled={geo.loading}>{geo.loading ? 'Locating…' : 'Use my location'}</button>
        <label>Nearby
          <select value={radius} disabled={!geo.position} onChange={(e) => setRadius(Number(e.target.value))}>
            <option value={0}>Any distance</option>{[1, 3, 5, 10].map((r) => <option key={r} value={r}>{r} km</option>)}
          </select>
        </label>
      </div>
      {geo.error && <p className="error">{geo.error}</p>}
      <p className="row">{PRIORITIES.map((p) => <span key={p}><i className="dot" style={{ background: PRIORITY_COLOR[p] }} /> {p}</span>)} <span className="muted">{shown.length} shown</span></p>
      <ComplaintsGate>{() => <MapView complaints={shown} center={geo.position} selected={geo.position} />}</ComplaintsGate>
    </>
  );
}
