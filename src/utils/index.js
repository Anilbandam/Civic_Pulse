export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

export const greeting = (hour = new Date().getHours()) =>
  hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

export function validateStep(step, data) {
  const errors = {};
  if (step === 0 && !data.category) errors.category = 'Choose a category';
  if (step === 1) {
    if (data.title.trim().length < 5) errors.title = 'Title needs at least 5 characters';
    if (data.description.trim().length < 15) errors.description = 'Describe the issue in at least 15 characters';
  }
  if (step === 2) {
    const valid = (v, max) => v !== '' && v !== null && Number.isFinite(Number(v)) && Math.abs(Number(v)) <= max;
    if (!valid(data.latitude, 90) || !valid(data.longitude, 180)) errors.location = 'Pick a point on the map or enter valid coordinates';
  }
  return errors;
}

export function filterComplaints(list, { q = '', categories = [], priority = '', status = '', sort = 'date' }) {
  const term = q.trim().toLowerCase();
  return list
    .filter((c) =>
      (!term || `${c.title} ${c.description} ${c.id}`.toLowerCase().includes(term)) &&
      (!categories.length || categories.includes(c.category)) &&
      (!priority || c.priority === priority) &&
      (!status || c.status === status))
    .sort((a, b) => (sort === 'votes' ? b.votes - a.votes : b.createdAt.localeCompare(a.createdAt)));
}

// Haversine distance in kilometres
export function distanceKm(lat1, lon1, lat2, lon2) {
  const rad = (d) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

export const inDateRange = (c, from, to) => {
  const d = c.createdAt.slice(0, 10);
  return (!from || d >= from) && (!to || d <= to);
};

export function analytics(list, officers) {
  const months = {};
  const bucket = (iso) => (months[iso.slice(0, 7)] ??= { month: iso.slice(0, 7), reported: 0, resolved: 0 });
  const cats = {};
  list.forEach((c) => {
    bucket(c.createdAt).reported += 1;
    if (c.resolvedAt) bucket(c.resolvedAt).resolved += 1;
    cats[c.category] = (cats[c.category] || 0) + 1;
  });
  const resolved = list.filter((c) => c.status === 'resolved').length;
  return {
    total: list.length,
    resolved,
    rate: list.length ? Math.round((resolved / list.length) * 100) : 0,
    monthly: Object.values(months).sort((a, b) => a.month.localeCompare(b.month)),
    categories: Object.entries(cats).map(([name, value]) => ({ name, value })),
    officers: officers.map((o) => {
      const mine = list.filter((c) => c.assignedTo === o.id);
      return { name: o.name, assigned: mine.length, resolved: mine.filter((c) => c.status === 'resolved').length };
    }),
  };
}

export function toCSV(rows) {
  if (!rows.length) return '';
  const keys = Object.keys(rows[0]);
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s) && Number.isNaN(Number(s))) s = `'${s}`; // block spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  return [keys.join(','), ...rows.map((r) => keys.map((k) => cell(r[k])).join(','))].join('\n');
}

export function downloadFile(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

// Resize an image in the browser so the data URL stays small
export function compressImage(file, max = 640) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that image')); };
    img.src = url;
  });
}
