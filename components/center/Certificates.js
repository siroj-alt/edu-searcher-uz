'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { rpcMsg } from '../../lib/auth';
import { dmy } from '../pro/util';

// Sertifikatlar: kursni tugatgan o'quvchiga QR bilan tekshiriladigan raqamli sertifikat berish
export default function Certificates({ centerId }) {
  const [list, setList] = useState(null);
  const [studs, setStuds] = useState([]);
  const [f, setF] = useState({ enrollment: '', level: '', score: '', note: '', finish: true });
  const [msg, setMsg] = useState({ ok: '', err: '' });
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const [c, e] = await Promise.all([
      supabase.rpc('center_certificates', { p_center: centerId }),
      supabase.from('enrollments').select('id,full_name,course_name,group_name,status').eq('center_id', centerId).in('status', ['active', 'finished']).order('full_name').limit(2000)
    ]);
    setList(c.data || []); setStuds(e.data || []);
  }, [centerId]);
  useEffect(() => { load(); }, [load]);

  async function issue(e) {
    e.preventDefault();
    if (!f.enrollment) return setMsg({ ok: '', err: "O'quvchini tanlang." });
    setBusy(true);
    const { data, error } = await supabase.rpc('center_issue_certificate', { p_enrollment: Number(f.enrollment), p_level: f.level, p_score: f.score, p_note: f.note, p_finish: f.finish });
    setBusy(false);
    if (error) return setMsg({ ok: '', err: rpcMsg(error) });
    setMsg({ ok: `Sertifikat berildi: ${data.code}. O'quvchiga xabar ketdi.`, err: '' });
    setF({ enrollment: '', level: '', score: '', note: '', finish: true }); load();
  }
  async function revoke(code) {
    if (!window.confirm(`${code} sertifikatini bekor qilasizmi? Tekshiruv sahifasida «bekor qilingan» deb ko'rinadi.`)) return;
    const { error } = await supabase.rpc('center_revoke_certificate', { p_code: code });
    if (error) return setMsg({ ok: '', err: rpcMsg(error) });
    load();
  }

  const have = new Set((list || []).filter((x) => !x.revoked).map((x) => x.name + '|' + x.course));
  return (
    <div className="grid2">
      <form className="card stack" onSubmit={issue} style={{ marginBottom: 0 }}>
        <b>Sertifikat berish</b>
        <p className="muted">Sertifikat o'quvchining ilovasi va kabinetida saqlanadi. Undagi QR kodni skanerlab, istalgan kishi uning haqiqiyligini edusearcher.uz saytida tekshiradi.</p>
        <label>O'quvchi<select value={f.enrollment} onChange={(e) => setF({ ...f, enrollment: e.target.value })} required>
          <option value="">— tanlang —</option>
          {studs.filter((s) => !have.has(s.full_name + '|' + s.course_name)).map((s) => <option key={s.id} value={s.id}>{s.full_name} · {s.course_name}{s.group_name ? ` (${s.group_name})` : ''}</option>)}
        </select></label>
        <div className="row2">
          <label>Daraja<input value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} maxLength={60} placeholder="B2, Intermediate" /></label>
          <label>Ball / natija<input value={f.score} onChange={(e) => setF({ ...f, score: e.target.value })} maxLength={60} placeholder="IELTS 7.0" /></label>
        </div>
        <label>Izoh (ixtiyoriy)<input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} maxLength={300} /></label>
        <label className="chk"><input type="checkbox" checked={f.finish} onChange={(e) => setF({ ...f, finish: e.target.checked })} /> O'quvchini «kursni tugatdi» deb belgilash</label>
        <button className="btn sm" disabled={busy}>Sertifikat berish</button>
        {msg.ok ? <div className="formmsg ok">{msg.ok}</div> : null}
        {msg.err ? <div className="formmsg err">{msg.err}</div> : null}
      </form>
      <div className="card stack" style={{ marginBottom: 0 }}>
        <b>Berilgan sertifikatlar</b>
        {list === null ? <p className="muted">Yuklanmoqda...</p> : !list.length ? <p className="muted">Hali sertifikat berilmagan.</p> : (
          <ul className="cx-certs">
            {list.map((x) => (
              <li key={x.code} className={x.revoked ? 'off' : ''}>
                <div><b>{x.name}</b><span className="muted">{x.course}{x.level ? ` · ${x.level}` : ''}{x.score ? ` · ${x.score}` : ''} · {dmy(x.issued_on)}</span></div>
                <div className="row">
                  <Link className="btn sm ghost" href={`/sertifikat/${x.code}`} target="_blank">{x.code}</Link>
                  {!x.revoked ? <button type="button" className="lnk bad" onClick={() => revoke(x.code)}>Bekor qilish</button> : <span className="cx-pill bad">Bekor</span>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
