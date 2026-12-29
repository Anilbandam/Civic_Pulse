// Regenerates db.json with simulated sample data: npm run seed
import { writeFileSync } from 'node:fs';

const officers = [
  { id: 'o1', name: 'Ravi Kumar', department: 'Roads' },
  { id: 'o2', name: 'Lakshmi Devi', department: 'Sanitation' },
  { id: 'o3', name: 'Imran Ali', department: 'Electrical' },
];
const user = (id, name, email, role, extra = {}) => ({
  id, name, email, password: 'password123', role, prefs: { status: true, comments: true }, ...extra,
});
const users = [
  user('1', 'Student', 'student@example.com', 'citizen'),
  user('2', 'City Admin', 'admin@example.com', 'admin'),
  user('3', 'Ravi Kumar', 'officer@example.com', 'officer', { officerId: 'o1' }),
  user('4', 'Lakshmi Devi', 'officer2@example.com', 'officer', { officerId: 'o2' }),
  user('5', 'Imran Ali', 'officer3@example.com', 'officer', { officerId: 'o3' }),
];

const titles = {
  Road: ['Pothole near college', 'Damaged footpath', 'Broken road divider'],
  Garbage: ['Garbage overflow', 'Missed waste pickup', 'Illegal dumping'],
  Water: ['Water leakage', 'Drainage blockage', 'Low water pressure'],
  Streetlight: ['Broken streetlight', 'Light stays on all day', 'Dark street corner'],
  Other: ['Fallen tree', 'Stray cattle on road', 'Damaged bus shelter'],
};
const categories = Object.keys(titles);
const priorities = ['low', 'medium', 'high', 'critical'];
const day = 86400000;
const now = Date.now();

const complaints = Array.from({ length: 60 }, (_, i) => {
  const category = categories[i % 5];
  const status = ['resolved', 'resolved', 'in-progress', 'reported'][(i * 7) % 4];
  const created = now - ((i * 3) % 180) * day - day;
  return {
    id: String(101 + i),
    title: titles[category][i % 3],
    description: `${titles[category][i % 3]} reported by residents. Needs inspection.`,
    category,
    priority: priorities[(i * 3) % 4],
    status,
    userId: i % 3 === 0 ? '1' : '99',
    assignedTo: status === 'reported' ? null : officers[i % 3].id,
    votes: (i * 13) % 40,
    voters: [],
    latitude: 17.385 + ((i % 10) - 5) * 0.008,
    longitude: 78.4867 + ((i % 7) - 3) * 0.009,
    address: 'Hyderabad (sample location)',
    image: null,
    resolutionNote: status === 'resolved' ? 'Work completed.' : '',
    createdAt: new Date(created).toISOString(),
    resolvedAt: status === 'resolved' ? new Date(Math.min(now, created + (2 + (i % 9)) * day)).toISOString() : null,
  };
});

writeFileSync(
  new URL('../db.json', import.meta.url),
  JSON.stringify({ users, officers, complaints, comments: [], notifications: [], bookmarks: [], activityLogs: [] }, null, 1),
);
console.log('db.json written');
