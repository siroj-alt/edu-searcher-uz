'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { rpcMsg } from '../../lib/auth';
import { Ico, IC, dm } from '../pro/util';

export const STAGES = [['new', 'Yangi', 'Hali bog\'lanilmagan'], ['called', "Qo'ng'iroq qilindi", 'Gaplashildi'], ['no_answer', 'Javob bermadi', 'Qayta qo\'ng\'iroq'], ['trial', 'Sinov darsi', 'Darsga yozildi'], ['thinking', "O'ylab ko'radi", 'Keyinroq bog\'lanish']];

// Arizalar oqimi: har bir mijoz qaysi bosqichda, keyingi qadam qachon
export default function Crm({ centerId, onAccept, onChange }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [edit, setEdit] = useState(null);
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('center_crm', { p_center: centerId });
    if (error) setErr(rpcMsg(error)); else { setD(data); setErr(''); }
  }, [centerId]);
  useEffect(() => { load(); }, [load]);

  async function move(r, stage, note, next) {
    const { error } = await supabase.rpc('center_set_stage', { p_id: r.id, p_stage: stage, p_note: note || null, p_next: next || null });
    if (error) return setErr(rpcMsg(error));
    setEdit(null); load(); onChange?.();
  }

  if (!d) return <div className="card muted">{err || 'Yuklanmoqda...'}</div>;
  const conv = d.new30 ? Math.round((d.won30 / d.new30) * 100) : 0;
  return (
    <>
      <div className="cx-mini">
        <div><b>{d.new30}</b><span>30 kunda ariza</span></div>
        <div><b>{d.won30}</b><span>o'qishga qabul qilindi</span></div>
        <div><b>{conv}%</b><span>konversiya</span></div>
        <div><b>{d.lost30}</b><span>rad etildi</span></div>
      </div>
      {err ? <div className="formmsg err">{err}</div> : null}
      <div className="cx-board">
        {STAGES.map(([k, title, sub]) => {
          const list = d.rows.filter((r) => r.stage === k);
          return (
            <section key={k} className={'cx-col s-' + k} aria-label={title}>
              <header><b>{title}</b><span>{list.length}</span></header>
              <p className="muted">{sub}</p>
              {list.map((r) => (
                <article key={r.id} className="cx-lead">
                  <b>{r.name}</b>
                  <span className="muted">{r.course || 'Kurs ko\'rsatilmagan'} · {dm(r.created_at)}</span>
                  {r.next_at ? <span className={'cx-due' + (new Date(r.next_at) < new Date() ? ' late' : '')}>Keyingi qadam: {dm(r.next_at)} {String(r.next_at).slice(11, 16)}</span> : null}
                  {r.crm_note ? <span className="cx-note">{r.crm_note}</span> : null}
                  <div className="cx-lead-acts">
                    <a className="btn sm ghost" href={`tel:${String(r.phone).replace(/[^\d+]/g, '')}`} aria-label={`${r.name}ga qo'ng'iroq`}><Ico d={IC.phone} size={15} /></a>
                    <button type="button" className="btn sm ghost" onClick={() => setEdit({ r, stage: k, note: '', next: '' })}>Bosqich</button>
                    <button type="button" className="btn sm" onClick={() => onAccept(r)}>Qabul qilish</button>
                  </div>
                </article>
              ))}
            </section>
          );
        })}
      </div>
      {edit ? (
        <div className="lask" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) setEdit(null); }}>
          <div className="lask-box cx-dlg" role="dialog" aria-modal="true" aria-label="Bosqichni o'zgartirish">
            <h2>{edit.r.name}</h2>
            <div className="cx-stagepick" role="radiogroup" aria-label="Bosqich">
              {[...STAGES, ['lost', 'Rad etish', '']].map(([k, t]) => (
                <button key={k} type="button" role="radio" aria-checked={edit.stage === k} className={edit.stage === k ? 'on' : ''} onClick={() => setEdit({ ...edit, stage: k })}>{t}</button>
              ))}
            </div>
            <label>Izoh<input value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} maxLength={500} placeholder="Masalan: dushanba kuni qayta qo'ng'iroq" /></label>
            <label>Keyingi qadam vaqti<input type="datetime-local" value={edit.next} onChange={(e) => setEdit({ ...edit, next: e.target.value })} /></label>
            <div className="row-btns">
              <button type="button" className="btn" onClick={() => move(edit.r, edit.stage, edit.note, edit.next ? new Date(edit.next).toISOString() : null)}>Saqlash</button>
              <button type="button" className="btn ghost" onClick={() => setEdit(null)}>Bekor qilish</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
