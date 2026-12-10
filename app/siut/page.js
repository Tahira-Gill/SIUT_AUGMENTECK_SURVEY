'use client';

import { useMemo, useState } from 'react';
import { DEPARTMENTS, ROLES, AREAS, SCALE, TABLES } from '../../lib/survey';
import { supabase } from '../../lib/supabase';

const MAX = 5;
const emptyList = () => Array.from({ length: MAX }, () => ({ text: '', area: '' }));

function PointList({ tone, title, rows, onChange }) {
  return (
    <div className={`list ${tone}`}>
      <div className="list-head">
        <span className="dot" />
        <h3>{title}</h3>
        <span className="hint">at least 1</span>
      </div>
      {rows.map((r, i) => (
        <div className="point" key={i}>
          <span className="num">{i + 1}</span>
          <input
            type="text"
            value={r.text}
            maxLength={300}
            aria-label={`${title}, point ${i + 1}`}
            placeholder={i === 0 ? (tone === 'good' ? 'e.g. Quick response to bug reports' : 'e.g. Lab results not flowing into HIMS') : ''}
            onChange={(e) => onChange(i, { ...r, text: e.target.value })}
          />
          <select
            value={r.area}
            aria-label={`Area for point ${i + 1} (optional)`}
            className={r.area ? '' : 'muted'}
            onChange={(e) => onChange(i, { ...r, area: e.target.value })}
          >
            <option value="">Area (optional)</option>
            {AREAS.map((a) => <option key={a}>{a}</option>)}
          </select>
        </div>
      ))}
    </div>
  );
}

export default function SiutForm() {
  const [department, setDepartment] = useState('');
  const [departmentOther, setDepartmentOther] = useState('');
  const [role, setRole] = useState('');
  const [name, setName] = useState('');
  const [good, setGood] = useState(emptyList);
  const [bad, setBad] = useState(emptyList);
  const [rating, setRating] = useState(null);
  const [fixFirst, setFixFirst] = useState('');
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const filled = (l) => l.filter((r) => r.text.trim());
  const progress = useMemo(() => {
    const checks = [department, role, filled(good).length, filled(bad).length, rating, fixFirst.trim()];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [department, role, good, bad, rating, fixFirst]);

  const update = (setter) => (i, v) => setter((prev) => prev.map((r, j) => (j === i ? v : r)));

  function reset() {
    setGood(emptyList()); setBad(emptyList()); setRating(null); setFixFirst(''); setStatus('idle');
  }

  async function submit(e) {
    e.preventDefault();
    let msg = '';
    if (!department) msg = 'Please choose your committee or department.';
    else if (department === 'Other' && !departmentOther.trim()) msg = 'Please type your department name.';
    else if (!role) msg = 'Please choose your role.';
    else if (!filled(good).length) msg = 'Q2: please add at least 1 point under “What is working well”.';
    else if (!filled(bad).length) msg = 'Q2: please add at least 1 point under “What is not working”.';
    if (msg) { setError(msg); return; }
    setError(''); setStatus('sending');

    const clean = (l) => filled(l).map((r, i) => ({ rank: i + 1, text: r.text.trim(), area: r.area || null }));
    try {
      const { error: err } = await supabase().from(TABLES.siut).insert({
        department,
        department_other: department === 'Other' ? departmentOther.trim() : null,
        role,
        respondent_name: name.trim() || null,
        working_well: clean(good),
        not_working: clean(bad),
        overall_rating: rating,
        fix_first: fixFirst.trim() || null,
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
          <p className="help">Your feedback is in. DAIS will combine every department’s answers and share a summary with the committee.</p>
          <button className="btn ghost" onClick={reset}>Submit for another department</button>
        </div>
      </main>
    );
  }

  return (
    <main className="wrap">
      <div className="progress"><span style={{ width: `${progress}%` }} /></div>

      <header className="hero">
        <div className="brand">SIUT · DAIS</div>
        <h1>Working with Augmenteck</h1>
        <p className="sub">SIUT feedback survey: committees and departments</p>
        <p className="intro">We want an honest picture of how the Augmenteck partnership is going from SIUT’s side. It takes about 5 minutes. Short phrases are fine. Responses go only to the DAIS team, and results are reported by department, never by name.</p>
      </header>

      <form onSubmit={submit} noValidate>
        <section className="card">
          <h2>About you</h2>
          <div className="grid2">
            <label>
              <span>Committee / department <b>*</b></span>
              <select value={department} onChange={(e) => setDepartment(e.target.value)}>
                <option value="">Choose…</option>
                {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
              </select>
            </label>
            {department === 'Other' && (
              <label>
                <span>Department name <b>*</b></span>
                <input type="text" value={departmentOther} onChange={(e) => setDepartmentOther(e.target.value)} />
              </label>
            )}
            <label>
              <span>Your role <b>*</b></span>
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="">Choose…</option>
                {ROLES.map((r) => <option key={r}>{r}</option>)}
              </select>
            </label>
            <label>
              <span>Name <span className="opt">(optional)</span></span>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
          </div>
        </section>

        <section className="card">
          <h2><span className="qnum">Q2</span> Working with Augmenteck</h2>
          <p className="help">From your committee’s or department’s point of view, list up to five things that are working well and up to five that are not. Put the most important first.</p>
          <div className="pair">
            <PointList tone="good" title="What is working well" rows={good} onChange={update(setGood)} />
            <PointList tone="bad" title="What is not working" rows={bad} onChange={update(setBad)} />
          </div>
        </section>

        <section className="card">
          <h2 className="small">Overall, how satisfied is your department with working with Augmenteck so far? <span className="opt">(optional)</span></h2>
          <div className="rating">
            {SCALE.map((label, i) => (
              <button type="button" key={label} className={rating === i + 1 ? 'on' : ''}
                onClick={() => setRating(rating === i + 1 ? null : i + 1)}>
                <span className="n">{i + 1}</span>
                <span className="l">{label}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="card">
          <h2 className="small">If Augmenteck could fix only one thing next month, what should it be? <span className="opt">(optional)</span></h2>
          <textarea rows={3} maxLength={1000} value={fixFirst} onChange={(e) => setFixFirst(e.target.value)} />
        </section>

        {error && <div className="error">{error}</div>}
        <button className="btn primary" disabled={status === 'sending'}>
          {status === 'sending' ? 'Submitting…' : 'Submit feedback'}
        </button>
        <p className="foot">Data Analytics & Improvement Sciences · Division of Cardiothoracic Sciences · SIUT</p>
      </form>
    </main>
  );
}
