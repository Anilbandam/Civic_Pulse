import { createAsyncThunk, createEntityAdapter, createSlice } from '@reduxjs/toolkit';
import { api } from '../services/api';
import { uid } from '../utils';
import { notify, notifyOfficer } from '../features/notifications/notify';
import { STATUS_LABEL } from '../constants';

// Normalized state: { ids: [], entities: {} }
const adapter = createEntityAdapter();

export const fetchComplaints = createAsyncThunk('complaints/fetch', (_, { signal }) => api.get('/complaints', signal));

export const createComplaint = createAsyncThunk('complaints/create', async ({ data, userId }) => {
  const created = await api.post('/complaints', {
    ...data,
    latitude: Number(data.latitude),
    longitude: Number(data.longitude),
    id: uid(), userId, status: 'reported', assignedTo: null, votes: 0, voters: [],
    resolutionNote: '', createdAt: new Date().toISOString(), resolvedAt: null,
  });
  await logActivity(created.id, userId, 'Report submitted');
  return created;
});

export const logActivity = (complaintId, userId, text) =>
  api.post('/activityLogs', { id: uid(), complaintId, userId, text, createdAt: new Date().toISOString() }).catch(() => {});

// Optimistic update with rollback on failure
export const updateComplaint = createAsyncThunk(
  'complaints/update',
  async ({ id, changes, actor }, { dispatch, getState, rejectWithValue }) => {
    const before = getState().complaints.entities[id];
    if (!before) return rejectWithValue('Report not found');
    const full = { ...changes };
    if (changes.status && changes.status !== before.status) {
      full.resolvedAt = changes.status === 'resolved' ? new Date().toISOString() : null;
    }
    dispatch(patched({ id, changes: full }));
    let saved;
    try {
      saved = await api.patch(`/complaints/${id}`, full);
    } catch (e) {
      // restore only the fields this action changed
      dispatch(patched({ id, changes: Object.fromEntries(Object.keys(full).map((k) => [k, before[k]])) }));
      return rejectWithValue(e.message);
    }
    const jobs = [];
    const say = (text) => jobs.push(logActivity(id, actor.id, `${actor.name}: ${text}`));
    if (full.status && full.status !== before.status) {
      say(`status changed to ${STATUS_LABEL[full.status]}`);
      jobs.push(notify(before.userId, id, `"${before.title}" is now ${STATUS_LABEL[full.status]}`));
    }
    if ('assignedTo' in full && full.assignedTo !== before.assignedTo) {
      say(full.assignedTo ? 'officer assigned' : 'officer unassigned');
      if (full.assignedTo) {
        jobs.push(notifyOfficer(full.assignedTo, id, `New assignment: ${before.title}`));
        jobs.push(notify(before.userId, id, `An officer was assigned to "${before.title}"`));
      }
    }
    if (full.priority && full.priority !== before.priority) say(`priority set to ${full.priority}`);
    if (full.resolutionNote !== undefined && full.resolutionNote !== before.resolutionNote) say('note added');
    await Promise.all(jobs);
    return saved;
  },
);

export const toggleVote = createAsyncThunk('complaints/vote', async ({ id, userId }, { dispatch, getState, rejectWithValue }) => {
  const c = getState().complaints.entities[id];
  const voters = c.voters || [];
  const has = voters.includes(userId);
  const changes = { voters: has ? voters.filter((v) => v !== userId) : [...voters, userId], votes: c.votes + (has ? -1 : 1) };
  dispatch(patched({ id, changes }));
  try {
    return await api.patch(`/complaints/${id}`, changes);
  } catch (e) {
    dispatch(patched({ id, changes: { voters, votes: c.votes } }));
    return rejectWithValue(e.message);
  }
});

export const deleteComplaint = createAsyncThunk('complaints/delete', async (id) => {
  await api.del(`/complaints/${id}`);
  return id;
});

const slice = createSlice({
  name: 'complaints',
  initialState: adapter.getInitialState({ status: 'idle', error: null }),
  reducers: {
    patched: (state, { payload }) => { adapter.updateOne(state, payload); },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchComplaints.pending, (s) => { if (s.status !== 'ready') s.status = 'loading'; })
      .addCase(fetchComplaints.fulfilled, (s, a) => { adapter.setAll(s, a.payload); s.status = 'ready'; s.error = null; })
      .addCase(fetchComplaints.rejected, (s, a) => {
        if (a.meta.aborted) return;
        s.error = a.error.message;
        if (s.status !== 'ready') s.status = 'failed';
      })
      .addCase(createComplaint.fulfilled, adapter.addOne)
      .addCase(deleteComplaint.fulfilled, adapter.removeOne);
  },
});

export const { patched } = slice.actions;
export default slice.reducer;
export const { selectAll: selectComplaints, selectById: selectComplaintById } = adapter.getSelectors((s) => s.complaints);
