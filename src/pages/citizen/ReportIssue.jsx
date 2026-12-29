import { useEffect, useReducer, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useGeolocation } from '../../hooks/uiHooks';
import { createComplaint } from '../../store/complaintsSlice';
import { initialForm, reportReducer } from '../../features/complaints/reportReducer';
import MapView from '../../features/complaints/MapView';
import ImageDropzone from '../../components/forms/ImageDropzone';
import { Card, Modal } from '../../components/common/ui';
import { CATEGORIES, PRIORITIES } from '../../constants';
import { reverseGeocode } from '../../services/api';
import { validateStep } from '../../utils';

const STEPS = ['Category', 'Details', 'Location', 'Review'];
const EXTRA = {
  Road: 'Approximate damage size', Garbage: 'How many days uncollected?', Water: 'Is water still flowing?',
  Streetlight: 'Pole number', Other: 'Anything else we should know?',
};

export default function ReportIssue() {
  const { user } = useAuth();
  const toast = useToast();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const draftKey = `cp-draft-${user.id}`;

  const [state, send] = useReducer(reportReducer, initialForm, (init) => {
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey));
      return saved ? { ...init, step: saved.step, data: { ...init.data, ...saved.data } } : init;
    } catch { return init; }
  });
  const { step, data } = state;
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const heading = useRef(null);
  const geocode = useRef(null);
  const submitted = useRef(false);
  const geo = useGeolocation();

  // auto-save the draft
  useEffect(() => {
    if (submitted.current) return;
    try { localStorage.setItem(draftKey, JSON.stringify({ step, data })); } catch { /* storage full */ }
  }, [draftKey, step, data]);
  useEffect(() => { heading.current?.focus(); }, [step]);
  useEffect(() => () => geocode.current?.abort(), []);

  const change = (values) => { send({ type: 'change', values }); setErrors({}); };

  const pick = async (lat, lng) => {
    geocode.current?.abort();
    const controller = new AbortController();
    geocode.current = controller;
    const point = { latitude: lat.toFixed(6), longitude: lng.toFixed(6) };
    change({ ...point, address: '' });
    try {
      change({ ...point, address: await reverseGeocode(lat, lng, controller.signal) });
    } catch (e) {
      if (e.name !== 'AbortError') change({ ...point, address: '' });
    }
  };
  useEffect(() => { if (geo.position) pick(...geo.position); }, [geo.position]);

  const next = () => {
    const found = validateStep(step, data);
    setErrors(found);
    if (!Object.keys(found).length) send({ type: 'step', step: step + 1 });
  };

  const submit = async () => {
    setBusy(true);
    try {
      const created = await dispatch(createComplaint({ data, userId: user.id })).unwrap();
      submitted.current = true;
      localStorage.removeItem(draftKey);
      window.dispatchEvent(new Event('cp-changed'));
      toast('Report submitted', 'success');
      navigate(`/complaints/${created.id}`);
    } catch (e) {
      toast(`Could not submit: ${e.message}. Your draft is safe.`, 'error');
      setBusy(false);
      setConfirm(false);
    }
  };

  const err = (key) => errors[key] && <p className="error" role="alert">{errors[key]}</p>;
  const selected = data.latitude !== '' && data.longitude !== '' ? [Number(data.latitude), Number(data.longitude)] : null;

  return (
    <>
      <h1>Report an issue</h1>
      <ol className="progress">
        {STEPS.map((s, i) => <li key={s} className={i <= step ? 'done' : ''} aria-current={i === step ? 'step' : undefined}>{i + 1}. {s}</li>)}
      </ol>
      <Card>
        <h2 ref={heading} tabIndex={-1}>{STEPS[step]}</h2>

        {step === 0 && (
          <fieldset className="row">
            <legend>Select issue type</legend>
            {CATEGORIES.map((c) => (
              <label key={c} className="check"><input type="radio" name="category" checked={data.category === c} onChange={() => change({ category: c, extra: '' })} /> {c}</label>
            ))}
            {err('category')}
          </fieldset>
        )}

        {step === 1 && (
          <div className="stack">
            <label>Title<input value={data.title} onChange={(e) => change({ title: e.target.value })} /></label>{err('title')}
            <label>Description<textarea rows={4} value={data.description} onChange={(e) => change({ description: e.target.value })} /></label>{err('description')}
            <label>Priority
              <select value={data.priority} onChange={(e) => change({ priority: e.target.value })}>
                {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
            <label>{EXTRA[data.category]}<input value={data.extra} onChange={(e) => change({ extra: e.target.value })} /></label>
            <ImageDropzone value={data.image} onChange={(image) => change({ image })} />
          </div>
        )}

        {step === 2 && (
          <div className="stack">
            <button type="button" onClick={geo.locate} disabled={geo.loading}>{geo.loading ? 'Locating…' : 'Use my location'}</button>
            {geo.error && <p className="error">{geo.error}</p>}
            <MapView selected={selected} center={geo.position} onPick={pick} />
            <div className="row">
              <label>Latitude<input inputMode="decimal" value={data.latitude} onChange={(e) => change({ latitude: e.target.value })} /></label>
              <label>Longitude<input inputMode="decimal" value={data.longitude} onChange={(e) => change({ longitude: e.target.value })} /></label>
            </div>
            <label>Address or landmark<input value={data.address} onChange={(e) => change({ address: e.target.value })} /></label>
            {err('location')}
          </div>
        )}

        {step === 3 && (
          <dl>
            <dt>Category</dt><dd>{data.category}</dd>
            <dt>Title</dt><dd>{data.title}</dd>
            <dt>Description</dt><dd>{data.description}</dd>
            <dt>Priority</dt><dd>{data.priority}</dd>
            {data.extra && <><dt>{EXTRA[data.category]}</dt><dd>{data.extra}</dd></>}
            <dt>Location</dt><dd>{data.address || `${data.latitude}, ${data.longitude}`}</dd>
            {data.image && <><dt>Photo</dt><dd><img src={data.image} alt="Evidence" className="preview" /></dd></>}
          </dl>
        )}

        <div className="row between">
          <div className="row">
            <button disabled={step === 0} onClick={() => { setErrors({}); send({ type: 'step', step: step - 1 }); }}>Previous</button>
            <button disabled={!state.past.length} onClick={() => send({ type: 'undo' })}>Undo</button>
            <button disabled={!state.future.length} onClick={() => send({ type: 'redo' })}>Redo</button>
            <button onClick={() => { send({ type: 'reset' }); setErrors({}); }}>Clear draft</button>
          </div>
          {step < 3 ? <button className="primary" onClick={next}>Next</button>
            : <button className="primary" onClick={() => setConfirm(true)}>Submit</button>}
        </div>
      </Card>
      {confirm && (
        <Modal title="Submit this report?" onClose={() => !busy && setConfirm(false)}>
          <div className="row">
            <button className="primary" onClick={submit} disabled={busy}>{busy ? 'Submitting…' : 'Yes, submit'}</button>
            <button onClick={() => setConfirm(false)} disabled={busy}>Go back</button>
          </div>
        </Modal>
      )}
    </>
  );
}
