import { useEffect } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Link } from 'react-router-dom';
import { DEFAULT_CENTER, PRIORITY_COLOR, STATUS_LABEL } from '../../constants';

function Recenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, 14);
    return () => { map.stop(); };
  }, [center?.[0], center?.[1], map]);
  return null;
}

function ClickPicker({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

export default function MapView({ complaints = [], center, selected, onPick }) {
  return (
    <MapContainer center={center || DEFAULT_CENTER} zoom={13} className="map">
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
      <Recenter center={center} />
      {onPick && <ClickPicker onPick={onPick} />}
      {selected && <CircleMarker center={selected} radius={11} pathOptions={{ color: '#1d4ed8' }} />}
      {complaints.map((c) => (
        <CircleMarker key={c.id} center={[c.latitude, c.longitude]} radius={8} pathOptions={{ color: PRIORITY_COLOR[c.priority], fillOpacity: 0.7 }}>
          <Popup>
            <strong>{c.title}</strong><br />{c.category}, {c.priority}, {STATUS_LABEL[c.status]}<br />
            <Link to={`/complaints/${c.id}`}>View details</Link>
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
