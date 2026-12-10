'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { fmtDT } from '../AdminGate';
import { Stars } from '../Glyphs';

const TABS = [['pending', 'Kutilmoqda'], ['approved', 'Tasdiqlangan'], ['rejected', 'Rad etilgan']];

export default function ReviewsAdmin() {
  const [tab, setTab] = useState('pending');
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setRows(null); setErr('');
    const { data, error } = await supabase.rpc('admin_reviews', { p_status: tab, p_limit: 500 });
    if (error) { setErr(error.message); setRows([]); return; }
    setRows(data || []);
  }, [tab]);
  useEffect(() => { load(); }, [load]);

  async function setStatus(id, status) {
    const { error } = await supabase.rpc('admin_set_review_status', { p_id: id, p_status: status });
    if (error) return setErr(error.message);
    setRows((r) => r.filter((x) => x.id !== id));
    window.dispatchEvent(new Event('es-admin-counts'));
  }

  return (
    <div className="wrap page">
      <h1 className="h1s">Sharhlar</h1>
      <p className="muted" style={{ marginBottom: 14 }}>Tasdiqlangan sharhlar markaz sahifasida ko'rinadi va Google uchun reyting sifatida belgilanadi.</p>
      <div className="tabs">{TABS.map(([k, v]) => <button key={k} type="button" className={'tab' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{v}</button>)}</div>
      {err ? <div className="formmsg err">{err}</div> : null}
      {rows === null ? <div className="card muted">Yuklanmoqda...</div> : !rows.length ? (
        <div className="card muted">Bu bo'limda sharh yo'q.</div>
      ) : rows.map((r) => (
        <div key={r.id} className="card">
          <div className="rev" style={{ padding: 0 }}>
            <div className="rh2">
              <span><b>{r.name}</b> · <Link className="ok" href={`/centers/${r.center_id}`} target="_blank">{r.center_name}</Link></span>
              <small>{fmtDT(r.created_at)}</small>
            </div>
            <Stars value={r.stars} />
            {r.comment ? <p style={{ marginTop: 6 }}>{r.comment}</p> : <p className="muted" style={{ marginTop: 6 }}>Izohsiz baho</p>}
          </div>
          <div className="acts" style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            {r.status !== 'approved' ? <button type="button" className="btn sm" onClick={() => setStatus(r.id, 'approved')}>Tasdiqlash</button> : null}
            {r.status !== 'rejected' ? <button type="button" className="btn ghost sm" onClick={() => setStatus(r.id, 'rejected')}>Rad etish</button> : null}
            {r.status !== 'pending' ? <button type="button" className="btn ghost sm" onClick={() => setStatus(r.id, 'pending')}>Kutilmoqdaga qaytarish</button> : null}
          </div>
        </div>
      ))}
    </div>
  );
}
