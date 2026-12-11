'use client';

import { useEffect, useMemo, useState } from 'react';
import { TABLES, AUG_REVIEW, READINESS, LIGHTS } from '../../lib/survey';
import Header from '../../components/Header';
import { supabase } from '../../lib/supabase';

const deptOf = (r) => (r.department === 'Other' && r.department_other ? r.department_other : r.department);

function Bars({ data, tone }) {
  const max = Math.max(1, ...data.map((d) => d.n));
  if (!data.length) return <p className="empty">Nothing yet.</p>;
  return (
    <div className="bars">
      {data.map((d) => (
        <div className="bar-row" key={d.label}>
          <span className="bar-label" title={d.label}>{d.label}</span>
          <span className="bar-track"><span className="bar-fill" style={{ width: `${(d.n / max) * 100}%` }} /></span>
          <span className="bar-n">{d.n}</span>
        </div>
      ))}
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function go(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    const { error } = await supabase().auth.signInWithPassword({ email, password: pw });
    setBusy(false);
    if (error) setErr(error.message);
  }
  return (
    <main className="wrap narrow">
      <Header title="Results dashboard" />
      <form onSubmit={go}>
        <p className="help">Sign in with your dashboard account.</p>
        <label><span>Email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label><span>Password</span><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
        {err && <div className="error">{err}</div>}
        <button className="btn primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  );
}

function download(name, lines) {
  const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const stamp = () => new Date().toLocaleDateString('en-CA');

/* ───────── SIUT feedback view ───────── */
function Readiness({ rows }) {
  return (
    <div>
      {READINESS.map((r) => {
        const c = { Limited: 0, Partial: 0, Good: 0 };
        rows.forEach((x) => { if (c[x[r.key]] !== undefined) c[x[r.key]]++; });
        const n = c.Limited + c.Partial + c.Good;
        const w = (k) => (n ? `${(c[k] / n) * 100}%` : '0');
        return (
          <div className="rrow" key={r.key}>
            <span>{r.label}</span>
            <span className="stack" aria-label={`Limited ${c.Limited}, Partial ${c.Partial}, Good ${c.Good}`}>
              {c.Limited > 0 && <span className="r" style={{ width: w('Limited') }}>{c.Limited}</span>}
              {c.Partial > 0 && <span className="a" style={{ width: w('Partial') }}>{c.Partial}</span>}
              {c.Good > 0 && <span className="g" style={{ width: w('Good') }}>{c.Good}</span>}
            </span>
            <span className="nums">n={n}</span>
          </div>
        );
      })}
      <p className="legend">(<span className="light sm green" />Good, <span className="light sm amber" />Partial, <span className="light sm red" />Limited)</p>
    </div>
  );
}

function SiutView({ rows }) {
  const [dept, setDept] = useState('All');
  const [q, setQ] = useState(1);
  const departments = useMemo(() => {
    const m = {};
    rows.forEach((r) => { const d = deptOf(r); m[d] = (m[d] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [rows]);
  const F = dept === 'All' ? rows : rows.filter((r) => deptOf(r) === dept);

  const G = [], B = [];
  F.forEach((r) => {
    (r.working_well || []).forEach((p) => G.push({ ...p, dept: deptOf(r), who: r.respondent_name }));
    (r.not_working || []).forEach((p) => B.push({ ...p, dept: deptOf(r), who: r.respondent_name }));
  });

  function exportCsv() {
    const L = [['submitted_at', 'participant', 'department', ...READINESS.map((r) => r.label), 'type', 'rank', 'point'].join(',')];
    rows.forEach((r) => {
      const base = [r.created_at, r.respondent_name, deptOf(r), ...READINESS.map((x) => r[x.key])];
      (r.working_well || []).forEach((p) => L.push([...base, 'Working well', p.rank, p.text].map(esc).join(',')));
      (r.not_working || []).forEach((p) => L.push([...base, 'Not working well', p.rank, p.text].map(esc).join(',')));
    });
    download(`siut_feedback_${stamp()}.csv`, L);
  }

  const list = (items, tone) => (
    <ul className="points">
      {[...items].sort((a, b) => a.rank - b.rank).map((p, i) => (
        <li key={i}>
          <span className={`rank ${tone}`}>{p.rank}.</span>
          <div><div>{p.text}</div><div className="meta">{p.who ? `${p.who} · ` : ''}{p.dept}</div></div>
        </li>
      ))}
      {!items.length && <p className="empty">Nothing yet.</p>}
    </ul>
  );

  const short = (l) => l.replace(' of the HIMS project', '').replace(' in the HIMS project', '');

  return (
    <>
      <div className="toolbar">
        <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Filter by department">
          <option>All</option>
          {departments.map(([d]) => <option key={d}>{d}</option>)}
        </select>
        <button className="btn ghost" onClick={exportCsv}>Export CSV</button>
      </div>

      <div className="tiles">
        <div className="tile"><span className="big">{F.length}</span><span>responses</span></div>
        <div className="tile"><span className="big">{dept === 'All' ? departments.length : 1}</span><span>departments</span></div>
        <div className="tile good"><span className="big">{G.length}</span><span>things working well</span></div>
        <div className="tile bad"><span className="big">{B.length}</span><span>things not working well</span></div>
      </div>

      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={q === 1} className={`tab ${q === 1 ? 'on' : ''}`} onClick={() => setQ(1)}>1. Department Readiness</button>
        <button type="button" role="tab" aria-selected={q === 2} className={`tab ${q === 2 ? 'on' : ''}`} onClick={() => setQ(2)}>2. Working with Augmenteck</button>
      </div>

      <section className="section" hidden={q !== 1}>
        <h2>1. Department Readiness</h2>
        <Readiness rows={F} />
      </section>

      <section className="section" hidden={q !== 2}>
        <h2>2. Working with Augmenteck</h2>
        <div className="pair">
          <div><h3 className="tone-good">A. Working well ({G.length})</h3>{list(G, 'good')}</div>
          <div><h3 className="tone-bad">B. Not working well ({B.length})</h3>{list(B, 'bad')}</div>
        </div>
      </section>

      <section className="section">
        <h2 className="small">Responses by department</h2>
        <Bars data={departments.map(([label, n]) => ({ label, n }))} />
      </section>

      <section className="section" hidden={q !== 1}>
        <h2 className="small">All responses</h2>
        <div className="scroll">
          <table className="itab">
            <thead><tr><th>Date</th><th>Participant</th><th>Department</th>{READINESS.map((r) => <th key={r.key}>{short(r.label)}</th>)}</tr></thead>
            <tbody>
              {F.map((r) => (
                <tr key={r.id}>
                  <td>{new Date(r.created_at).toLocaleDateString('en-GB')}</td>
                  <td>{r.respondent_name}</td>
                  <td>{deptOf(r)}</td>
                  {READINESS.map((x) => {
                    const l = LIGHTS.find((y) => y.value === r[x.key]);
                    return <td key={x.key}>{l ? <><span className={`light sm ${l.color}`} style={{ marginLeft: 0 }} />{l.value}</> : ''}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/* ───────── Q1: Augmenteck answers view ───────── */
function AugView({ rows }) {
  const [idx, setIdx] = useState(0);
  const a = rows[idx];

  function exportCsv() {
    const L = [['submitted_at', 'respondent', 'designation', 'system', 'scope', 'standard', 'flow', 'timing', 'target_go_live', 'notes'].join(',')];
    rows.forEach((r) => (r.integrations || []).forEach((i) =>
      L.push([r.created_at, r.respondent_name, r.designation, i.system, i.scope, i.standard, i.flow, i.timing, i.go_live, i.notes].map(esc).join(','))));
    L.push('');
    L.push(['submitted_at', 'respondent', 'question', 'answer'].join(','));
    rows.forEach((r) => {
      L.push([r.created_at, r.respondent_name, 'B4 Cutover', r.b4_cutover].map(esc).join(','));
      AUG_REVIEW.forEach(([n, l, k]) => L.push([r.created_at, r.respondent_name, `${n} ${l}`, r[k]].map(esc).join(',')));
    });
    download(`augmentec_response_${stamp()}.csv`, L);
  }

  if (!a) return <section className="section"><p className="empty">No answer from Augmenteck yet.</p></section>;

  const integ = a.integrations || [];
  const pill = (v) => (v === 'In base scope' ? 'ok' : v === 'Not planned' ? 'x' : v ? 'm' : '');
  const noDate = (r) => !r.go_live && r.scope && r.scope !== 'Not planned';
  const gaps = AUG_REVIEW.filter(([, , k]) => !a[k]).length + integ.filter(noDate).length;

  return (
    <>
      <div className="toolbar">
        {rows.length > 1 && (
          <select value={idx} onChange={(e) => setIdx(+e.target.value)} aria-label="Choose response">
            {rows.map((r, i) => (
              <option key={r.id} value={i}>
                {r.respondent_name}, {new Date(r.created_at).toLocaleDateString('en-GB')}{i === 0 ? ' (latest)' : ''}
              </option>
            ))}
          </select>
        )}
        <button className="btn ghost" onClick={exportCsv}>Export CSV</button>
      </div>
      <p className="help">
        Answered by <b>{a.respondent_name}</b>, {a.designation}
        {a.email ? ` · ${a.email}` : ''} · {new Date(a.created_at).toLocaleDateString('en-GB')}
      </p>

      <div className="tiles">
        <div className="tile"><span className="big">{integ.length}</span><span>systems listed</span></div>
        <div className="tile good"><span className="big">{integ.filter((r) => r.scope === 'In base scope').length}</span><span>in base scope</span></div>
        <div className="tile bad"><span className="big">{integ.filter((r) => r.scope === 'Extra cost').length}</span><span>at extra cost</span></div>
        <div className="tile"><span className="big text">{a.b4_cutover || '–'}</span><span>cutover</span></div>
        <div className="tile bad"><span className="big">{gaps}</span><span>gaps to follow up</span></div>
      </div>

      <section className="section">
        <h2>A. Planned integrations</h2>
        <div className="scroll">
          <table className="itab">
            <thead><tr><th>System</th><th>Scope</th><th>Standard</th><th>Flow</th><th>Timing</th><th>Go-live</th><th>Notes</th></tr></thead>
            <tbody>
              {integ.map((r, i) => (
                <tr key={i}>
                  <td><b>{r.system}</b></td>
                  <td>{r.scope && <span className={`pill ${pill(r.scope)}`}>{r.scope}</span>}</td>
                  <td>{r.standard}</td><td>{r.flow}</td><td>{r.timing}</td>
                  <td>{r.go_live || (noDate(r) && <span className="pill x">No date</span>)}</td>
                  <td>{r.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>B. Written answers</h2>
        {AUG_REVIEW.map(([n, l, k]) => (
          <div className="ans" key={k}>
            <b>{n} · {l}{k === 'b4_rollback_plan' && a.b4_cutover ? ` (${a.b4_cutover})` : ''}</b>
            {a[k] ? <div className="pre">{a[k]}</div> : <div className="missing">Not answered: follow up</div>}
          </div>
        ))}
      </section>
    </>
  );
}

/* ───────── Page ───────── */
export default function Admin() {
  const [session, setSession] = useState(undefined);
  const [siut, setSiut] = useState([]);
  const [aug, setAug] = useState([]);
  const [tab, setTab] = useState('siut');
  const [err, setErr] = useState('');

  useEffect(() => {
    let sb;
    try { sb = supabase(); } catch (e) { setErr(e.message); setSession(null); return; }
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  async function load() {
    const sb = supabase();
    const [s, a] = await Promise.all([
      sb.from(TABLES.siut).select('*').order('created_at', { ascending: false }),
      sb.from(TABLES.augmentec).select('*').order('created_at', { ascending: false }),
    ]);
    const e = s.error || a.error;
    if (e) setErr(e.message);
    else setErr('');
    setSiut(s.data || []);
    setAug(a.data || []);
  }
  useEffect(() => { if (session) load(); }, [session]);

  if (session === undefined) return <main className="wrap"><p className="help">Loading…</p></main>;
  if (!session) return err ? <main className="wrap"><div className="error">{err}</div></main> : <Login />;

  const isEmptyForUser = !siut.length && !aug.length;

  return (
    <main className="wrap wide">
      <Header title="SIUT HIMS Project: Feedback Results" />
      <div className="dash-head">
        <div />
        <div className="actions">
          <button className="btn ghost" onClick={load}>Refresh</button>
          <button className="btn ghost" onClick={() => supabase().auth.signOut()}>Sign out</button>
        </div>
      </div>

      <div className="seg" role="tablist">
        <button className={tab === 'siut' ? 'on' : ''} onClick={() => setTab('siut')}>SIUT committee feedback ({siut.length})</button>
        <button className={tab === 'aug' ? 'on' : ''} onClick={() => setTab('aug')}>Augmenteck: integrations and migration ({aug.length})</button>
      </div>

      {err && <div className="error">{err}</div>}
      {isEmptyForUser && !err && (
        <p className="help">No responses yet. If you expected some, check that <b>{session.user.email}</b> is the email in the <code>survey_admins</code> table.</p>
      )}

      {tab === 'siut' ? <SiutView rows={siut} /> : <AugView rows={aug} />}
    </main>
  );
}
