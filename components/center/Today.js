'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { fmtSum } from '../../lib/auth';
import { Ico, IC, isoDow, WD, dm } from '../pro/util';

// "Bugun" — markaz egasi kirganda birinchi ko'radigan sahifa: bugungi kirishlar, darslar, qo'ng'iroqlar, pul
export default function Today({ center, ov, onTab }) {
  const [d, setD] = useState(null);
  useEffect(() => {
    let alive = true;
    Promise.all([
      supabase.rpc('center_entries', { p_center: center.id, p_date: null }),
      supabase.rpc('center_schedule_list', { p_center: center.id }),
      supabase.rpc('center_crm', { p_center: center.id }),
      supabase.rpc('center_finance', { p_center: center.id, p_month: null })
    ]).then(([e, s, c, f]) => { if (alive) setD({ e: e.data, s: s.data, c: c.data, f: f.data }); });
    return () => { alive = false; };
  }, [center.id]);

  const now = new Date();
  const hh = now.getHours();
  const hello = hh < 11 ? 'Xayrli tong' : hh < 18 ? 'Xayrli kun' : 'Xayrli kech';
  const dow = isoDow();
  const lessons = (d?.s?.rows || []).filter((l) => l.weekday === dow).sort((a, b) => a.starts.localeCompare(b.starts));
  const cancelled = new Set((d?.s?.changes || []).filter((x) => String(x.date).slice(0, 10) === now.toISOString().slice(0, 10)).map((x) => x.schedule_id));
  const due = (d?.c?.rows || []).filter((r) => r.next_at && new Date(r.next_at) <= new Date(now.getTime() + 864e5)).slice(0, 6);
  const fresh = (d?.c?.rows || []).filter((r) => r.stage === 'new').slice(0, 6 - due.length);
  const st = d?.e?.stats || {};
  const f = d?.f;
  const pct = f && f.expected ? Math.min(100, Math.round((f.collected / f.expected) * 100)) : 0;
  const nowHM = `${String(hh).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  return (
    <div className="cx-today">
      <section className="cx-hero">
        <div>
          <p className="cx-date">{WD[dow]}, {dm(now.toISOString())}</p>
          <h2>{hello}! Bugun markazda nimalar bo'lyapti</h2>
        </div>
        <div className="cx-hero-acts">
          <button type="button" className="btn" onClick={() => onTab('kirish')}><Ico d={IC.scan} size={18} />Kirishni skanerlash</button>
          <button type="button" className="btn ghost" onClick={() => onTab('arizalar')}><Ico d={IC.crm} size={18} />Arizalar</button>
        </div>
      </section>

      <div className="cx-kpis">
        <button type="button" className="cx-kpi" onClick={() => onTab('kirish')}>
          <span className="k">Bugun keldi</span><b>{(st.in || 0) + (st.late || 0)}</b>
          <small>{st.late ? `${st.late} nafari kechikdi` : 'ID karta orqali'}</small>
        </button>
        <button type="button" className={'cx-kpi' + (ov?.applications?.new ? ' hot' : '')} onClick={() => onTab('arizalar')}>
          <span className="k">Yangi arizalar</span><b>{ov?.applications?.new || 0}</b>
          <small>{due.length ? `${due.length} ta qo'ng'iroq rejada` : "javob kutmoqda"}</small>
        </button>
        <button type="button" className={'cx-kpi' + (ov?.payments_pending ? ' hot' : '')} onClick={() => onTab('tolovlar')}>
          <span className="k">To'lov tekshirilmoqda</span><b>{ov?.payments_pending || 0}</b>
          <small>o'quvchilar «to'ladim» degan</small>
        </button>
        <button type="button" className={'cx-kpi' + ((f?.debtors || []).length ? ' warn' : '')} onClick={() => onTab('moliya')}>
          <span className="k">Qarzdorlar</span><b>{(f?.debtors || []).length}</b>
          <small>{f ? fmtSum((f.debtors || []).reduce((a, x) => a + (x.debt || 0), 0)) : '…'}</small>
        </button>
      </div>

      <div className="cx-cols">
        <section className="card cx-panel">
          <div className="cx-ph"><h3>Bugungi darslar</h3><button type="button" className="lnk" onClick={() => onTab('jadval')}>Jadval</button></div>
          {!d ? <p className="muted">Yuklanmoqda...</p> : !lessons.length ? (
            <p className="muted">Bugun dars yo'q yoki jadval kiritilmagan. <button type="button" className="lnk" onClick={() => onTab('jadval')}>Jadval tuzish</button></p>
          ) : (
            <ol className="cx-tl">
              {lessons.map((l) => {
                const live = l.starts <= nowHM && nowHM < l.ends;
                const past = l.ends <= nowHM;
                return (
                  <li key={l.id} className={(live ? 'live ' : '') + (past ? 'past ' : '') + (cancelled.has(l.id) ? 'off' : '')}>
                    <time>{l.starts}</time>
                    <div>
                      <b>{l.group}{l.course ? ` · ${l.course}` : ''}</b>
                      <span className="muted">{[l.room, l.teacher, `${l.students} o'quvchi`].filter(Boolean).join(' · ')}</span>
                    </div>
                    {cancelled.has(l.id) ? <em className="cx-pill bad">Bekor</em> : live ? <em className="cx-pill ok">Hozir</em> : null}
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <section className="card cx-panel">
          <div className="cx-ph"><h3>Bog'lanish kerak</h3><button type="button" className="lnk" onClick={() => onTab('arizalar')}>Hammasi</button></div>
          {!d ? <p className="muted">Yuklanmoqda...</p> : !(due.length + fresh.length) ? <p className="muted">Hozircha hammasiga javob berilgan.</p> : (
            <ul className="cx-calls">
              {[...due, ...fresh].map((r) => (
                <li key={r.id}>
                  <div><b>{r.name}</b><span className="muted">{r.course || 'Kurs ko\'rsatilmagan'}{r.next_at ? ` · ${dm(r.next_at)} ${String(r.next_at).slice(11, 16)}` : ' · yangi'}</span></div>
                  <a className="btn sm ghost" href={`tel:${String(r.phone).replace(/[^\d+]/g, '')}`}><Ico d={IC.phone} size={16} />Qo'ng'iroq</a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {f ? (
        <section className="card cx-panel">
          <div className="cx-ph"><h3>Shu oy tushumi</h3><button type="button" className="lnk" onClick={() => onTab('moliya')}>Moliya hisoboti</button></div>
          <div className="cx-money">
            <div><b>{fmtSum(f.collected)}</b><span className="muted">yig'ildi, kutilgan {fmtSum(f.expected)}</span></div>
            <div className="cx-bar" role="img" aria-label={`${pct}% yig'ildi`}><i style={{ width: pct + '%' }} /></div>
            <span className="cx-pct">{pct}%</span>
          </div>
        </section>
      ) : null}
    </div>
  );
}
