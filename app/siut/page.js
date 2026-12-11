'use client';

import { useState } from 'react';
import Header from '../../components/Header';
import { READINESS, LIGHTS, TABLES } from '../../lib/survey';
import { supabase } from '../../lib/supabase';

const MAX = 5;
const blank = () => Array(MAX).fill('');

function TopFive({ title, values, setValues, showMissing }) {
  return (
    <>
      <p className="q">{title} <span className="req">*</span></p>
      {values.map((v, i) => (
        <div className="line" key={i}>
          <span className="n">{i + 1}.</span>
          <input type="text" value={v} maxLength={300} aria-label={`${title} ${i + 1}`} required
            className={showMissing && !v.trim() ? 'missing' : ''}
            onChange={(e) => setValues(values.map((x, j) => (j === i ? e.target.value : x)))} />
        </div>
      ))}
    </>
  );
}

export default function SiutForm() {
  const [name, setName] = useState('');
  const [dept, setDept] = useState('');
  const [ready, setReady] = useState({});
  const [good, setGood] = useState(blank);
  const [bad, setBad] = useState(blank);
  const [tab, setTab] = useState(1);
  const [tried, setTried] = useState(false);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const filled = (l) => l.map((t) => t.trim()).filter(Boolean);

  async function submit(e) {
    e.preventDefault();
    let msg = '', goTo = null;
    if (!name.trim()) msg = 'Please enter your name.';
    else if (!dept.trim()) msg = 'Please enter your department or section.';
    else if (READINESS.some((r) => !ready[r.key])) { msg = 'Question 1: please choose a colour for each row.'; goTo = 1; }
    else if (filled(good).length < MAX) { msg = `Question 2 A: please fill in all ${MAX} things that are working well (${MAX - filled(good).length} left).`; goTo = 2; }
    else if (filled(bad).length < MAX) { msg = `Question 2 B: please fill in all ${MAX} things that are not working well (${MAX - filled(bad).length} left).`; goTo = 2; }
    if (msg) { setError(msg); setTried(true); if (goTo) setTab(goTo); return; }
    setError(''); setStatus('sending');

    const toItems = (l) => filled(l).map((text, i) => ({ rank: i + 1, text, area: null }));
    try {
      const row = {
        respondent_name: name.trim(),
        department: dept.trim(),
        working_well: toItems(good),
        not_working: toItems(bad),
      };
      READINESS.forEach((r) => { row[r.key] = ready[r.key]; });
      const { error: err } = await supabase().from(TABLES.siut).insert(row);
      if (err) throw err;
      setStatus('done');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setStatus('error');
      setError(err.message || 'Could not submit. Please check your connection and try again.');
    }
  }

  function reset() {
    setName(''); setDept(''); setReady({}); setGood(blank()); setBad(blank()); setTab(1); setTried(false); setStatus('idle');
  }

  if (status === 'done') {
    return (
      <main className="wrap">
        <Header title="SIUT HIMS Project: Committee Feedback Survey" />
        <div className="thanks">
          <div className="tick">✓</div>
          <h1>Thank you</h1>
          <p className="help">Your feedback has been submitted.</p>
          <button className="btn ghost" onClick={reset}>Submit another response</button>
        </div>
      </main>
    );
  }

  return (
    <main className="wrap">
      <Header title="SIUT HIMS Project: Committee Feedback Survey" />

      <form onSubmit={submit} noValidate>
        <div className="section">
          <div className="grid2">
            <label>
              <span>Participant Name <span className="req">*</span></span>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label>
              <span>Department/Section <span className="req">*</span></span>
              <input type="text" value={dept} onChange={(e) => setDept(e.target.value)} />
            </label>
          </div>
        </div>

        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 1} className={`tab ${tab === 1 ? 'on' : ''}`} onClick={() => setTab(1)}>
            1. Department Readiness{READINESS.every((r) => ready[r.key]) && <span className="done">✓</span>}
          </button>
          <button type="button" role="tab" aria-selected={tab === 2} className={`tab ${tab === 2 ? 'on' : ''}`} onClick={() => setTab(2)}>
            2. Working with Augmenteck{filled(good).length === MAX && filled(bad).length === MAX && <span className="done">✓</span>}
          </button>
        </div>

        <div className="section" hidden={tab !== 1}>
          <h2>1. Department Readiness</h2>
          <table className="rtable">
            <thead>
              <tr>
                <th aria-label="Item" />
                {LIGHTS.map((l) => (
                  <th className="c" key={l.value}><span className={`light ${l.color}`} title={l.value} aria-label={l.value} /></th>
                ))}
              </tr>
            </thead>
            <tbody>
              {READINESS.map((r) => (
                <tr key={r.key}>
                  <td>{r.label}</td>
                  {LIGHTS.map((l) => (
                    <td className="c" key={l.value}>
                      <button type="button" className={`pick ${ready[r.key] === l.value ? 'on' : ''}`}
                        aria-label={`${r.label}: ${l.value}`} aria-pressed={ready[r.key] === l.value}
                        onClick={() => setReady({ ...ready, [r.key]: l.value })}>
                        <span className={`light ${l.color}`} />
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="legend">
            (<span className="light sm green" />Good, <span className="light sm amber" />Partial, <span className="light sm red" />Limited)
          </p>
        </div>

        <div className="section" hidden={tab !== 2}>
          <h2>2. Working with Augmenteck</h2>
          <TopFive title="A. What are the top five things that are working well with Augmenteck?" id="good" values={good} setValues={setGood} showMissing={tried} />
          <TopFive title="B. What are the top five things that are not working well with Augmenteck?" id="bad" values={bad} setValues={setBad} showMissing={tried} />
        </div>

        {error && <div className="error">{error}</div>}
        {tab === 1 ? (
          <button type="button" className="btn primary" onClick={() => { setTab(2); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            Next: Question 2 →
          </button>
        ) : (
          <div className="navrow">
            <button type="button" className="btn ghost" onClick={() => setTab(1)}>← Back</button>
            <button className="btn primary" disabled={status === 'sending'}>
              {status === 'sending' ? 'Submitting…' : 'Submit'}
            </button>
          </div>
        )}
      </form>
    </main>
  );
}
