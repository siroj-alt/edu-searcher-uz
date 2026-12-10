'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../../lib/supabase';
import './stats.css';

const ADMIN = '/boshqaruv-__ADMIN_SLUG__';
const PERIODS = [[7, '7 kun'], [30, '30 kun'], [90, '90 kun'], [0, 'Hammasi']];
const KINDS = [['calls', "Qo'ng'iroq"], ['website', 'Sayt'], ['telegram', 'Telegram'], ['instagram', 'Instagram'], ['route', "Yo'l ko'rsatish"]];
const C_VISITS = '#0B7A5A', C_CONTACTS = '#228BE6';
const fmt = (n) => Number(n || 0).toLocaleString('ru-RU');
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 1000) / 10 : 0);
const dayKey = (d) => d.toISOString().slice(0, 10);

function useCount(target, ms = 900) {
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = performance.now(), a = from.current, b = Number(target) || 0;
    let raf;
    const step = (t) => {
      const k = Math.min(1, (t - start) / ms), e = 1 - Math.pow(1 - k, 3);
      setV(Math.round(a + (b - a) * e));
      if (k < 1) raf = requestAnimationFrame(step); else from.current = b;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

function Kpi({ label, value, hint, suffix = '' }) {
  const v = useCount(value);
  return (
    <div className="kpi">
      <small>{label}</small>
      <b>{fmt(v)}{suffix}</b>
      {hint ? <span>{hint}</span> : null}
    </div>
  );
}

function niceMax(m) {
  if (m <= 5) return 5;
  const p = Math.pow(10, Math.floor(Math.log10(m))), n = m / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

function TrendChart({ series }) {
  const [hi, setHi] = useState(null);
  const W = 900, H = 260, P = { l: 44, r: 112, t: 18, b: 30 };
  const n = series.length;
  const top = niceMax(Math.max(1, ...series.map((d) => Math.max(d.visits, d.contacts))));
  const x = (i) => P.l + (n <= 1 ? (W - P.l - P.r) / 2 : (i * (W - P.l - P.r)) / (n - 1));
  const y = (v) => P.t + (H - P.t - P.b) * (1 - v / top);
  const line = (k) => series.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[k]).toFixed(1)}`).join('');
  const area = n ? `${line('visits')}L${x(n - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z` : '';
  const ticks = [0, top / 2, top];
  const every = Math.max(1, Math.ceil(n / 7));
  const svgRef = useRef(null);
  const onMove = (e) => {
    const r = svgRef.current.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - P.l) / (W - P.l - P.r)) * (n - 1));
    setHi(Math.max(0, Math.min(n - 1, i)));
  };
  const last = series[n - 1];
  const d = hi != null ? series[hi] : null;
  return (
    <div className="trend">
      <div className="legend2">
        <span><i style={{ background: C_VISITS }} />Tashriflar</span>
        <span><i style={{ background: C_CONTACTS }} />Bog'lanishlar</span>
      </div>
      <div className="trend-box">
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Kunlik tashriflar va bog'lanishlar"
          onMouseMove={onMove} onMouseLeave={() => setHi(null)}>
          <defs>
            <linearGradient id="ga" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={C_VISITS} stopOpacity=".18" />
              <stop offset="1" stopColor={C_VISITS} stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} className="grid" />
              <text x={P.l - 8} y={y(t) + 4} textAnchor="end" className="ax">{fmt(t)}</text>
            </g>
          ))}
          {series.map((s, i) => (i % every === 0 || i === n - 1) && (
            <text key={s.day} x={x(i)} y={H - 8} textAnchor="middle" className="ax">{s.day.slice(8, 10)}.{s.day.slice(5, 7)}</text>
          ))}
          <path d={area} fill="url(#ga)" />
          <path d={line('visits')} fill="none" stroke={C_VISITS} strokeWidth="2" strokeLinejoin="round" className="draw" />
          <path d={line('contacts')} fill="none" stroke={C_CONTACTS} strokeWidth="2" strokeLinejoin="round" className="draw d2" />
          {last && (
            <>
              <text x={x(n - 1) + 10} y={y(last.visits) + 4} className="dl">Tashriflar</text>
              <text x={x(n - 1) + 10} y={y(last.contacts) + (Math.abs(y(last.contacts) - y(last.visits)) < 14 ? 18 : 4)} className="dl">Bog'lanishlar</text>
            </>
          )}
          {d && (
            <g>
              <line x1={x(hi)} x2={x(hi)} y1={P.t} y2={H - P.b} className="cross" />
              <circle cx={x(hi)} cy={y(d.visits)} r="5" fill={C_VISITS} stroke="#fff" strokeWidth="2" />
              <circle cx={x(hi)} cy={y(d.contacts)} r="5" fill={C_CONTACTS} stroke="#fff" strokeWidth="2" />
            </g>
          )}
          <rect x={P.l} y={P.t} width={W - P.l - P.r} height={H - P.t - P.b} fill="transparent" />
        </svg>
        {d && (
          <div className="tip" style={{ left: `${(x(hi) / W) * 100}%` }}>
            <b>{d.day.slice(8, 10)}.{d.day.slice(5, 7)}.{d.day.slice(0, 4)}</b>
            <span><i style={{ background: C_VISITS }} />Tashriflar: <b>{fmt(d.visits)}</b></span>
            <span><i style={{ background: C_CONTACTS }} />Bog'lanishlar: <b>{fmt(d.contacts)}</b></span>
            <span className="muted">Markaz sahifalari: {fmt(d.views)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

const COLS = [
  ['name', 'Markaz'], ['views', "Ko'rishlar"], ['viewers', 'Noyob'], ['calls', "Qo'ng'iroq"], ['website', 'Sayt'],
  ['telegram', 'Telegram'], ['instagram', 'Instagram'], ['route', "Yo'l"], ['contacts', "Jami bog'lanish"], ['conv', 'Konversiya']
];

export default function Statistika() {
  const [state, setState] = useState('loading');
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState(['views', -1]);
  const [all, setAll] = useState(false);
  const [updated, setUpdated] = useState(null);

  async function load(d) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return setState('out');
    const { data: res, error } = await supabase.rpc('admin_overview', { p_days: d });
    if (error) { setErr(error.message); return setState(error.code === '42501' ? 'out' : 'error'); }
    setData(res); setState('ready'); setUpdated(new Date());
  }
  useEffect(() => { load(days); const t = setInterval(() => load(days), 60000); return () => clearInterval(t); }, [days]);

  const series = useMemo(() => {
    if (!data) return [];
    const map = Object.fromEntries((data.daily || []).map((r) => [r.day, r]));
    const span = days > 0 ? days : Math.min(90, Math.max(7, (data.daily || []).length ? Math.ceil((Date.now() - new Date(data.daily[0].day)) / 864e5) + 1 : 7));
    const out = [];
    for (let i = span - 1; i >= 0; i--) {
      const dt = new Date(Date.now() + 5 * 3600e3 - i * 864e5);   // Toshkent vaqti
      const k = dayKey(dt);
      const r = map[k] || {};
      out.push({ day: k, visits: r.visits || 0, views: r.views || 0, contacts: r.contacts || 0 });
    }
    return out;
  }, [data, days]);

  const rows = useMemo(() => {
    if (!data) return [];
    const s = q.trim().toLowerCase();
    const list = (data.centers || [])
      .map((c) => ({ ...c, conv: pct(c.contacts, c.views) }))
      .filter((c) => !s || c.name.toLowerCase().includes(s) || (c.region || '').toLowerCase().includes(s));
    const [k, dir] = sort;
    list.sort((a, b) => (k === 'name' ? a.name.localeCompare(b.name) * dir : ((a[k] || 0) - (b[k] || 0)) * dir || a.name.localeCompare(b.name)));
    return list;
  }, [data, q, sort]);

  function csv() {
    const head = ['Markaz', 'Viloyat', ...COLS.slice(1).map((c) => c[1])];
    const lines = [head, ...rows.map((r) => [r.name, r.region || '', r.views, r.viewers, r.calls, r.website, r.telegram, r.instagram, r.route, r.contacts, r.conv + '%'])]
      .map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
    const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `edusearcher-statistika-${days || 'hammasi'}kun.csv`; a.click(); URL.revokeObjectURL(a.href);
  }

  if (state === 'loading') return <div className="wrap page"><div className="st-skel" /><div className="st-skel" /></div>;
  if (state === 'out') return (
    <div className="wrap page"><div className="card auth" style={{ textAlign: 'center' }}>
      <h1 className="h2">Statistika faqat admin uchun</h1>
      <p className="muted" style={{ margin: '8px 0 16px' }}>Avval boshqaruv paneliga admin sifatida kiring.</p>
      <Link className="btn" href={ADMIN}>Kirish sahifasiga o'tish</Link>
    </div></div>
  );
  if (state === 'error') return <div className="wrap page"><div className="card"><b className="err">Xatolik:</b> {err}</div></div>;

  const t = data.totals || {};
  const maxKind = Math.max(1, ...KINDS.map(([k]) => t[k] || 0));
  const maxViews = Math.max(1, ...rows.map((r) => r.views));
  const shown = all ? rows : rows.slice(0, 25);
  const empty = !t.sessions && !t.views && !t.contacts;

  return (
    <div className="wrap page stpage">
      <div className="st-head">
        <div>
          <h1 className="h1s">Statistika</h1>
          <p className="muted">Saytga tashriflar, markaz sahifalarini ko'rishlar va markazlar bilan bog'lanishlar{updated ? ` · yangilandi ${updated.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}` : ''}</p>
        </div>
        <div className="tabs" role="tablist">
          {PERIODS.map(([d, l]) => <button key={d} className={'tab' + (days === d ? ' on' : '')} onClick={() => setDays(d)}>{l}</button>)}
        </div>
      </div>

      {empty && (
        <div className="card st-empty">
          <b>Hozircha ma'lumot yo'q.</b>
          <p className="muted">Statistika foydalanuvchilar saytga kira boshlagan paytdan yig'iladi: tashriflar, markaz sahifalari va har bir "Qo'ng'iroq", "Sayt", "Telegram", "Instagram", "Yo'l ko'rsatish" bosilishi.</p>
        </div>
      )}

      <div className="kpis">
        <Kpi label="Tashriflar" value={t.sessions} hint="30 daqiqalik seanslar" />
        <Kpi label="Noyob foydalanuvchilar" value={t.visitors} hint="alohida brauzerlar" />
        <Kpi label="Markaz sahifasi ko'rishlar" value={t.views} hint={`${fmt(t.viewers)} ta noyob`} />
        <Kpi label="Markazlar bilan bog'lanish" value={t.contacts} hint="qo'ng'iroq, sayt, telegram..." />
        <Kpi label="Konversiya" value={Math.round(pct(t.contacts, t.views))} suffix="%" hint="ko'rishdan bog'lanishgacha" />
      </div>

      <div className="st-grid">
        <section className="card">
          <h2 className="h2">Kunlik dinamika</h2>
          <TrendChart series={series} />
        </section>
        <section className="card">
          <h2 className="h2">Bog'lanish turlari</h2>
          <div className="kinds">
            {KINDS.map(([k, l]) => (
              <div key={k} className="kind">
                <div className="kind-top"><span>{l}</span><b>{fmt(t[k])}</b></div>
                <div className="kbar"><i style={{ width: `${((t[k] || 0) / maxKind) * 100}%` }} /></div>
                <small className="muted">{pct(t[k] || 0, t.contacts)}% bog'lanishlardan</small>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card">
        <div className="tbl-head">
          <h2 className="h2">Markazlar bo'yicha</h2>
          <div className="tbl-tools">
            <input placeholder="Markaz yoki viloyat bo'yicha qidirish..." value={q} onChange={(e) => setQ(e.target.value)} />
            <button className="btn ghost sm" onClick={csv}>CSV yuklab olish</button>
          </div>
        </div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>#</th>
                {COLS.map(([k, l]) => (
                  <th key={k} className={sort[0] === k ? 'on' : ''} onClick={() => setSort([k, sort[0] === k ? -sort[1] : k === 'name' ? 1 : -1])}>
                    {l}{sort[0] === k ? (sort[1] > 0 ? ' ↑' : ' ↓') : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((r, i) => (
                <tr key={r.id}>
                  <td className="muted">{i + 1}</td>
                  <td className="nm"><Link href={`/centers/${r.id}`} target="_blank">{r.name}</Link><small>{r.region || ''}</small></td>
                  <td><div className="vbar"><i style={{ width: `${(r.views / maxViews) * 100}%` }} /><b>{fmt(r.views)}</b></div></td>
                  <td>{fmt(r.viewers)}</td>
                  <td>{fmt(r.calls)}</td>
                  <td>{fmt(r.website)}</td>
                  <td>{fmt(r.telegram)}</td>
                  <td>{fmt(r.instagram)}</td>
                  <td>{fmt(r.route)}</td>
                  <td><b>{fmt(r.contacts)}</b></td>
                  <td>{r.views ? r.conv + '%' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length > 25 && (
          <button className="btn ghost sm" style={{ marginTop: 12 }} onClick={() => setAll(!all)}>
            {all ? "Kamroq ko'rsatish" : `Hammasini ko'rsatish (${rows.length})`}
          </button>
        )}
      </section>
      <p className="muted small">Statistika anonim: foydalanuvchining ismi, telefoni yoki joylashuvi saqlanmaydi. Bir foydalanuvchining bir markazni qayta-qayta ochishi 30 daqiqada bir marta sanaladi.</p>
    </div>
  );
}
