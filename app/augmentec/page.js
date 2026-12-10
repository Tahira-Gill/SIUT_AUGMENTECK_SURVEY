'use client';

import { useMemo, useState } from 'react';
import {
  SYSTEMS, INTEG_OPTIONS, CUTOVER, TABLES,
  AUG_QUESTIONS_A, AUG_QUESTIONS_B, AUG_QUESTIONS_B_AFTER,
} from '../../lib/survey';
import { supabase } from '../../lib/supabase';

const COLS = [
  ['scope', 'Scope'],
  ['standard', 'Standard'],
  ['flow', 'Data flow'],
  ['timing', 'Timing'],
];
const blankRow = () => ({ name: '', scope: '', standard: '', flow: '', timing: '', go_live: '', notes: '' });
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const REQUIRED = [...AUG_QUESTIONS_A, ...AUG_QUESTIONS_B, ...AUG_QUESTIONS_B_AFTER].filter((q) => q[2]).map((q) => q[1]);

function TextQ({ q, value, onChange }) {
  const [label, key, required, rows, hint] = q;
  return (
    <div className="qa">
      <label>
        <span>{label} {hint && <span className="opt">{hint}</span>} {required && <b>*</b>}</span>
        <textarea rows={rows} value={value || ''} onChange={(e) => onChange(key, e.target.value)} />
      </label>
    </div>
  );
}

export default function AugmentecForm() {
  const [who, setWho] = useState({ name: '', designation: '', email: '', date: today() });
  const [rows, setRows] = useState(() => SYSTEMS.map(blankRow));
  const [text, setText] = useState({});
  const [cutover, setCutover] = useState('');
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const setT = (k, v) => setText((p) => ({ ...p, [k]: v }));
  const setRow = (i, k, v) => setRows((p) => p.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  const integrations = () =>
    rows
      .map((r, i) => ({
        system: SYSTEMS[i] === 'Other' && r.name.trim() ? `Other: ${r.name.trim()}` : SYSTEMS[i],
        scope: r.scope, standard: r.standard, flow: r.flow, timing: r.timing,
        go_live: r.go_live, notes: r.notes.trim(),
      }))
      .filter((r) => r.scope || r.standard || r.flow || r.timing || r.go_live || r.notes);

  const progress = useMemo(() => {
    const checks = [who.name.trim(), who.designation.trim(), integrations().length, cutover, ...REQUIRED.map((k) => (text[k] || '').trim())];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [who, rows, text, cutover]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(e) {
    e.preventDefault();
    const integ = integrations();
    let msg = '';
    if (!who.name.trim() || !who.designation.trim()) msg = 'Please give your name and designation.';
    else if (!integ.length) msg = 'Section A: please fill in at least one integration row.';
    else if (!cutover) msg = 'B4: please choose a cutover approach.';
    else if (REQUIRED.some((k) => !(text[k] || '').trim())) msg = 'Please answer all questions marked *.';
    if (msg) { setError(msg); return; }
    setError(''); setStatus('sending');

    const answers = {};
    for (const q of [...AUG_QUESTIONS_A, ...AUG_QUESTIONS_B, ...AUG_QUESTIONS_B_AFTER]) answers[q[1]] = (text[q[1]] || '').trim() || null;

    try {
      const { error: err } = await supabase().from(TABLES.augmentec).insert({
        respondent_name: who.name.trim(),
        designation: who.designation.trim(),
        email: who.email.trim() || null,
        response_date: who.date || null,
        integrations: integ,
        b4_cutover: cutover,
        b4_rollback_plan: (text.b4_rollback_plan || '').trim() || null,
        ...answers,
      });
      if (err) throw err;
      setStatus('done');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setStatus('error');
      setError(err.message || 'Could not submit. Please check your connection and try again.');
    }
  }

  if (status === 'done') {
    return (
      <main className="wrap">
        <div className="card thanks">
          <div className="tick">✓</div>
          <h1>Thank you</h1>
          <p className="help">SIUT has your response. The HIMS committee will review it and follow up on any open points.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="wrap aug">
      <div className="progress"><span style={{ width: `${progress}%` }} /></div>

      <header className="hero">
        <div className="brand">SIUT · HIMS Committee</div>
        <h1>Integrations and data migration</h1>
        <p className="sub">For the Augmenteck team</p>
        <p className="intro">Please set out the planned integrations (FIMS, lab instruments, radiology/PACS and others) and your approach to migrating and validating legacy data. SIUT will review your answers alongside feedback from its own departments.</p>
      </header>

      <form onSubmit={submit} noValidate>
        <section className="card">
          <h2>Who is answering</h2>
          <div className="grid2">
            <label><span>Name <b>*</b></span><input type="text" value={who.name} onChange={(e) => setWho({ ...who, name: e.target.value })} /></label>
            <label><span>Designation <b>*</b></span><input type="text" placeholder="e.g. Project Manager" value={who.designation} onChange={(e) => setWho({ ...who, designation: e.target.value })} /></label>
            <label><span>Email <span className="opt">(optional)</span></span><input type="email" value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} /></label>
            <label><span>Date</span><input type="date" value={who.date} onChange={(e) => setWho({ ...who, date: e.target.value })} /></label>
          </div>
        </section>

        <section className="card">
          <h2><span className="qnum">Q1</span> Integrations and data migration</h2>

          <h3 className="sub-h"><span className="lettered">A</span>Planned integrations</h3>
          <p className="help">One row per system. Leave a row blank if it doesn’t apply.</p>
          <div className="ihead"><span>System</span>{COLS.map(([, l]) => <span key={l}>{l}</span>)}<span>Target go-live</span></div>
          {rows.map((r, i) => (
            <div className="irow" key={SYSTEMS[i]}>
              <div className="sys">
                {SYSTEMS[i]}
                {SYSTEMS[i] === 'Other' && <input type="text" placeholder="Which system?" value={r.name} onChange={(e) => setRow(i, 'name', e.target.value)} />}
              </div>
              {COLS.map(([k, l]) => (
                <select key={k} data-l={l} aria-label={`${SYSTEMS[i]}: ${l}`} value={r[k]} onChange={(e) => setRow(i, k, e.target.value)}>
                  <option value="">{l}…</option>
                  {INTEG_OPTIONS[k].map((o) => <option key={o}>{o}</option>)}
                </select>
              ))}
              <input type="month" data-l="Target go-live" aria-label={`${SYSTEMS[i]}: target go-live`} value={r.go_live} onChange={(e) => setRow(i, 'go_live', e.target.value)} />
              <input className="notes" type="text" placeholder="Notes (optional)" value={r.notes} onChange={(e) => setRow(i, 'notes', e.target.value)} />
            </div>
          ))}

          <div style={{ marginTop: 18 }}>
            {AUG_QUESTIONS_A.map((q) => <TextQ key={q[1]} q={q} value={text[q[1]]} onChange={setT} />)}
          </div>

          <h3 className="sub-h"><span className="lettered">B</span>Data migration and validation</h3>
          {AUG_QUESTIONS_B.map((q) => <TextQ key={q[1]} q={q} value={text[q[1]]} onChange={setT} />)}

          <div className="qa">
            <span className="qa-label">B4. Cutover approach <b>*</b></span>
            <div className="radios">
              {CUTOVER.map((c) => (
                <label key={c}>
                  <input type="radio" name="cutover" value={c} checked={cutover === c} onChange={() => setCutover(c)} />
                  {c}
                </label>
              ))}
            </div>
            <label style={{ marginTop: 10 }}>
              <span>Parallel run length, and rollback plan</span>
              <textarea rows={2} value={text.b4_rollback_plan || ''} onChange={(e) => setT('b4_rollback_plan', e.target.value)} />
            </label>
          </div>

          {AUG_QUESTIONS_B_AFTER.map((q) => <TextQ key={q[1]} q={q} value={text[q[1]]} onChange={setT} />)}
        </section>

        {error && <div className="error">{error}</div>}
        <button className="btn primary" disabled={status === 'sending'}>
          {status === 'sending' ? 'Submitting…' : 'Submit to SIUT'}
        </button>
        <p className="foot">Sindh Institute of Urology and Transplantation · HIMS Committee</p>
      </form>
    </main>
  );
}
