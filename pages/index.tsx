import { useEffect, useMemo, useState } from 'react';
import type { Material, Health } from '../lib/types';
import { fetchJson } from '../utils/http';

type Group = { subject: string; topic: string; year: string; items: Material[] };

export default function Home() {
  const [health, setHealth] = useState<Health | null>(null);
  const [catalog, setCatalog] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [year, setYear] = useState('');
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function loadAll() {
    setLoading(true); setError(null);
    try {
      const h = await fetchJson('/api/print-proxy?action=health', { timeoutMs: 8000 });
      setHealth(h);
    } catch { setHealth(null); setError('Health check failed. Is the print service reachable?'); }
    try {
      const c = await fetchJson('/api/print-proxy?action=catalog', { timeoutMs: 12000 });
      const items: Material[] = Array.isArray(c) ? c : (c?.items || []);
      setCatalog(items);
    } catch { setCatalog([]); setError('Failed to load catalog.'); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadAll(); }, []);

  const subjects = useMemo(() => Array.from(new Set(catalog.map(x => x.subject))).sort(), [catalog]);
  const topics = useMemo(() => Array.from(new Set(catalog.filter(x => !subject || x.subject === subject).map(x => x.topic))).sort(), [catalog, subject]);
  const years = useMemo(() => Array.from(new Set(catalog.filter(x => (!subject || x.subject === subject) && (!topic || x.topic === topic)).map(x => x.year))).sort(), [catalog, subject, topic]);

  const groups: Group[] = useMemo(() => {
    const map = new Map<string, Group>();
    for (const m of catalog) {
      if (subject && m.subject !== subject) continue;
      if (topic && m.topic !== topic) continue;
      if (year && m.year !== year) continue;
      const key = `${m.subject}||${m.topic}||${m.year}`;
      const g = map.get(key) || { subject: m.subject, topic: m.topic, year: m.year, items: [] };
      g.items.push(m);
      map.set(key, g);
    }
    return Array.from(map.values()).sort((a, b) => (a.subject + a.topic + a.year).localeCompare(b.subject + b.topic + b.year));
  }, [catalog, subject, topic, year]);

  async function printMaterial(id: number) {
    setBusy(true); setMessage(null);
    try {
      const r = await fetchJson('/api/print-proxy?action=print', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ material_id: id, qty }),
        timeoutMs: 15000
      });
      setMessage(r?.ok ? 'Sent to printer.' : `Error: ${r?.error || 'Unknown'}`);
    } catch { setMessage('Failed to print item.'); }
    finally { setBusy(false); }
  }

  async function printSelectedTopic(g: Group) {
    setBusy(true); setMessage(null);
    try {
      const r = await fetchJson('/api/print-proxy?action=print-topic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject: g.subject, topic: g.topic, year: g.year, qty }),
        timeoutMs: 30000
      });
      setMessage(r?.ok ? 'Topic sent to printer.' : `Error: ${r?.error || 'Unknown'}`);
    } catch { setMessage('Failed to print topic.'); }
    finally { setBusy(false); }
  }

  return (
    <div className="container">
      <div className="header">
        <h1 className="title">Success Tutoring <span className="orange">Print Portal</span></h1>
        <div>{health?.ok ? <span className="badge ok">Connected {health?.printer ? `· ${health.printer}` : ''}</span> : <span className="badge warn">Not Connected</span>}</div>
      </div>

      <div className="card">
        <div className="grid">
          <div>
            <h3>Status</h3>
            <p className="small">
              {health?.ok ? <>Printer <b>{health?.printer || 'Unknown'}</b>{typeof health?.materials === 'number' ? <> · Catalog: <b>{health.materials}</b> items</> : null}</>
              : <>Service is not reachable. Ensure the local Mac service and tunnel are running.</>}
            </p>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="btn secondary" onClick={loadAll} disabled={loading}>Refresh</button>
            </div>
          </div>
          <div>
            <h3>Quantity</h3>
            <input className="input" type="number" min={1} max={50} value={qty} onChange={e => setQty(Math.min(50, Math.max(1, parseInt(e.target.value || '1', 10))))} />
            <p className="small">1–50 copies per request.</p>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Filters</h3>
        <div className="filters" style={{ marginTop: 8 }}>
          <select className="select" value={subject} onChange={e => { setSubject(e.target.value); setTopic(''); setYear(''); }}>
            <option value="">All subjects</option>
            {subjects.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="select" value={topic} onChange={e => { setTopic(e.target.value); setYear(''); }}>
            <option value="">All topics</option>
            {topics.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className="select" value={year} onChange={e => setYear(e.target.value)}>
            <option value="">All years</option>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button className="btn secondary" onClick={() => { setSubject(''); setTopic(''); setYear(''); }}>Clear</button>
        </div>
      </div>

      {message && <div className="card"><b>Result:</b> {message}</div>}

      <div className="card">
        <h3>Catalog</h3>
        {loading ? <p>Loading...</p> : null}
        {error ? <p className="small">{error}</p> : null}
        {!loading && !groups.length ? <p className="small">No items found.</p> : null}
        {groups.map((g, i) => (
          <div key={`${g.subject}-${g.topic}-${g.year}-${i}`} style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div><b>{g.subject}</b> · <b>{g.topic}</b> · <b>{g.year}</b></div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn" onClick={() => printSelectedTopic(g)} disabled={busy || !health?.ok}>Print Topic (L+R+H)</button>
              </div>
            </div>
            <table className="table" style={{ marginTop: 8 }}>
              <thead><tr><th style={{ width: 140 }}>Type</th><th>Path</th><th style={{ width: 140 }}>Action</th></tr></thead>
              <tbody>
                {g.items.sort((a, b) => a.type.localeCompare(b.type)).map(item => (
                  <tr key={item.id}>
                    <td>{item.type}</td>
                    <td className="small">{item.path || '—'}</td>
                    <td><button className="btn" onClick={() => printMaterial(item.id)} disabled={busy || !health?.ok}>Print</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <hr className="sep" />
          </div>
        ))}
      </div>

      <div className="footer">© Success Tutoring Print Portal · Built for Toshiba e‑STUDIO6525AC · Theme: dark/orange</div>
    </div>
  );
}
