'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { tel } from '../../lib/cats';
import { fmtDT } from '../AdminGate';

const TABS = [['new', 'Yangi'], ['contacted', "Bog'lanildi"], ['done', 'Yakunlandi'], ['spam', 'Spam'], ['', 'Barchasi']];
const LABEL = { new: 'Yangi', contacted: "Bog'lanildi", done: 'Yakunlandi', spam: 'Spam' };
const csvCell = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';

export default function LeadsAdmin() {
  const [tab, setTab] = useState('new');
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setRows(null); setErr('');
    const { data, error } = await supabase.rpc('admin_leads', { p_status: tab || null, p_limit: 500 });
    if (error) { setErr(error.message); setRows([]); return; }
    setRows(data || []);
  }, [tab]);
  useEffect(() => { load(); }, [load]);

  async function setStatus(id, status) {
    const { error } = await supabase.rpc('admin_set_lead_status', { p_id: id, p_status: status });
    if (error) return alertMsg(error.message);
    setRows((r) => (tab ? r.filter((x) => x.id !== id) : r.map((x) => (x.id === id ? { ...x, status } : x))));
    window.dispatchEvent(new Event('es-admin-counts'));
  }
  const alertMsg = (m) => setErr(m);

  function exportCsv() {
    const head = ['Sana', 'Markaz', 'Ism', 'Telefon', 'Kurs', 'Izoh', 'Holat'];
    const lines = [head.map(csvCell).join(','), ...(rows || []).map((r) => [fmtDT(r.created_at), r.center_name, r.name, r.phone, r.course, r.note, LABEL[r.status]].map(csvCell).join(','))];
    const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `arizalar-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  return (
    <div className="wrap page">
      <div className="st-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
        <div><h1 className="h1s">Arizalar</h1><p className="muted">«Sinov darsiga yozilish» formasi orqali kelgan arizalar.</p></div>
        <button type="button" className="btn ghost sm" onClick={exportCsv} disabled={!rows || !rows.length}>CSV yuklab olish</button>
      </div>
      <div className="tabs">{TABS.map(([k, v]) => <button key={k || 'all'} type="button" className={'tab' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{v}</button>)}</div>
      {err ? <div className="formmsg err">{err}</div> : null}
      {rows === null ? <div className="card muted">Yuklanmoqda...</div> : !rows.length ? (
        <div className="card muted">Bu bo'limda ariza yo'q.</div>
      ) : (
        <div className="card ascroll" style={{ padding: 0 }}>
          <table className="atable">
            <thead><tr><th>Sana</th><th>Markaz</th><th>Ism</th><th>Telefon</th><th>Kurs / izoh</th><th>Holat</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className={r.status === 'new' ? 'new' : ''}>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtDT(r.created_at)}</td>
                  <td><Link className="ok" href={`/centers/${r.center_id}`} target="_blank">{r.center_name}</Link></td>
                  <td>{r.name}</td>
                  <td style={{ whiteSpace: 'nowrap' }}><a className="ok" href={tel(r.phone)}>{r.phone}</a></td>
                  <td>{r.course ? <b>{r.course}</b> : null}{r.note ? <div className="muted" style={{ marginTop: 2 }}>{r.note}</div> : null}</td>
                  <td><span className={'pillst ' + r.status}>{LABEL[r.status]}</span></td>
                  <td>
                    <div className="acts">
                      {r.status !== 'contacted' ? <button type="button" className="btn sm" onClick={() => setStatus(r.id, 'contacted')}>Bog'lanildi</button> : null}
                      {r.status !== 'done' ? <button type="button" className="btn ghost sm" onClick={() => setStatus(r.id, 'done')}>Yakunlash</button> : null}
                      {r.status !== 'spam' ? <button type="button" className="btn ghost sm" onClick={() => setStatus(r.id, 'spam')}>Spam</button> : null}
                      {r.status !== 'new' ? <button type="button" className="btn ghost sm" onClick={() => setStatus(r.id, 'new')}>Qaytarish</button> : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
