import { describe, expect, it } from 'vitest';
import { analytics, filterComplaints, toCSV, validateStep } from '../utils';
import { initialForm, reportReducer } from '../features/complaints/reportReducer';

const list = [
  { id: '1', title: 'Pothole', description: 'big', category: 'Road', priority: 'high', status: 'resolved', votes: 1, assignedTo: 'o1', createdAt: '2026-01-05T00:00:00Z', resolvedAt: '2026-02-01T00:00:00Z' },
  { id: '2', title: 'Leak', description: 'pipe', category: 'Water', priority: 'low', status: 'reported', votes: 9, assignedTo: null, createdAt: '2026-02-05T00:00:00Z', resolvedAt: null },
];

describe('business logic', () => {
  it('filters and sorts', () => {
    expect(filterComplaints(list, { q: 'pot' }).map((c) => c.id)).toEqual(['1']);
    expect(filterComplaints(list, { sort: 'votes' })[0].id).toBe('2');
  });
  it('calculates analytics', () => {
    const a = analytics(list, [{ id: 'o1', name: 'Ravi' }]);
    expect(a.rate).toBe(50);
    expect(a.officers[0]).toMatchObject({ assigned: 1, resolved: 1 });
  });
  it('escapes CSV and blocks formulas', () => {
    expect(toCSV([{ a: 'say "hi"', b: '=1+1' }])).toBe('a,b\n"say ""hi""","\'=1+1"');
  });
  it('validates steps', () => {
    expect(validateStep(0, { category: '' }).category).toBeTruthy();
    expect(validateStep(2, { latitude: '', longitude: '' }).location).toBeTruthy();
  });
  it('supports undo and redo', () => {
    let s = reportReducer(initialForm, { type: 'change', values: { title: 'A' } });
    s = reportReducer(s, { type: 'undo' });
    expect(s.data.title).toBe('');
    expect(reportReducer(s, { type: 'redo' }).data.title).toBe('A');
  });
});
