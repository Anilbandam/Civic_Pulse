import { useCallback, useDeferredValue, useEffect, useMemo, useState, useTransition } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { selectComplaints } from '../store/complaintsSlice';
import { useDebounce, useLocalStorage, usePagination } from '../hooks/dataHooks';
import { useBookmarks } from '../features/complaints/useBookmarks';
import ComplaintCard from '../features/complaints/ComplaintCard';
import { ComplaintsGate, Empty } from '../components/common/ui';
import { CATEGORIES, PAGE_SIZE, PRIORITIES, STATUSES, STATUS_LABEL } from '../constants';
import { filterComplaints } from '../utils';

export default function Explorer() {
  const all = useSelector(selectComplaints);
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get('q') || '');
  const query = useDebounce(text);
  const [view, setView] = useLocalStorage('cp-view', 'grid');
  const [savedOnly, setSavedOnly] = useState(false);
  const [pending, startTransition] = useTransition();
  const bookmarks = useBookmarks();

  const update = useCallback((changes, keepPage = false) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
      if (!keepPage) next.delete('page');
      return next;
    }, { replace: true });
  }, [setParams]);

  useEffect(() => { if (query !== (params.get('q') || '')) update({ q: query }); }, [query]);

  const filters = useMemo(() => ({
    q: params.get('q') || '',
    categories: params.get('cat')?.split(',') || [],
    priority: params.get('priority') || '',
    status: params.get('status') || '',
    sort: params.get('sort') || 'date',
  }), [params]);
  const deferred = useDeferredValue(filters);
  const results = useMemo(
    () => filterComplaints(all, deferred).filter((c) => !savedOnly || bookmarks.has(c.id)),
    [all, deferred, savedOnly, bookmarks.has],
  );
  const paged = usePagination(results, PAGE_SIZE, Number(params.get('page')) || 1, (p) => update({ page: String(p) }, true));

  const toggleCategory = (c) => {
    const set = filters.categories.includes(c) ? filters.categories.filter((x) => x !== c) : [...filters.categories, c];
    startTransition(() => update({ cat: set.join(',') }));
  };
  const select = (key, label, options) => (
    <label>{label}
      <select value={filters[key]} onChange={(e) => update({ [key]: e.target.value })}>
        <option value="">All</option>
        {options.map((o) => <option key={o} value={o}>{STATUS_LABEL[o] || o}</option>)}
      </select>
    </label>
  );

  return (
    <>
      <h1>Explore reports</h1>
      <div className="card stack">
        <input type="search" aria-label="Search reports" placeholder="Search by title, description or ID" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="row">
          {CATEGORIES.map((c) => (
            <button key={c} aria-pressed={filters.categories.includes(c)} className={filters.categories.includes(c) ? 'primary' : ''} onClick={() => toggleCategory(c)}>{c}</button>
          ))}
        </div>
        <div className="row">
          {select('priority', 'Priority', PRIORITIES)}
          {select('status', 'Status', STATUSES)}
          <label>Sort by
            <select value={filters.sort} onChange={(e) => update({ sort: e.target.value })}>
              <option value="date">Newest</option><option value="votes">Most popular</option>
            </select>
          </label>
          <label className="check"><input type="checkbox" checked={savedOnly} onChange={(e) => setSavedOnly(e.target.checked)} /> Bookmarked only</label>
          <button onClick={() => setView(view === 'grid' ? 'list' : 'grid')}>{view === 'grid' ? 'List' : 'Grid'} view</button>
        </div>
      </div>
      <ComplaintsGate>{() => (
        <>
          <p className="muted" role="status">{results.length} reports{pending ? ' (updating…)' : ''}</p>
          {results.length === 0 && <Empty>No reports match these filters.</Empty>}
          <div className={view === 'grid' ? 'grid' : 'stack'}>
            {paged.items.map((c) => <ComplaintCard key={c.id} complaint={c} bookmarked={bookmarks.has(c.id)} onBookmark={bookmarks.toggle} />)}
          </div>
          <div className="row center">
            <button onClick={paged.prev} disabled={paged.page === 1}>Previous</button>
            <span>Page {paged.page} of {paged.pages}</span>
            <button onClick={paged.next} disabled={paged.page === paged.pages}>Next</button>
          </div>
        </>
      )}</ComplaintsGate>
    </>
  );
}
