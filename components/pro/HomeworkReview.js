'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { rpcMsg } from '../../lib/auth';
import { dmy } from './util';

// Uy vazifalari va o'quvchilar javoblari (markaz egasi va o'qituvchi uchun): ko'rish va baholash
export default function HomeworkReview({ centerId, group = null }) {
  const [list, setList] = useState(null);
  const [open, setOpen] = useState(null);
  const [rows, setRows] = useState(null);
  const [fb, setFb] = useState({});
  const [err, setErr] = useState('');
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('center_homework_list', { p_center: centerId });
    if (error) setErr(rpcMsg(error)); else setList((data || []).filter((h) => !group || h.group === group));
  }, [centerId, group]);
  useEffect(() => { load(); }, [load]);
  async function openHw(h) {
    setOpen(h); setRows(null);
    const { data, error } = await supabase.rpc('homework_submissions_for', { p_homework: h.id });
    if (error) setErr(rpcMsg(error)); else setRows(data || []);
  }
  async function grade(r, n) {
    const { error } = await supabase.rpc('grade_submission', { p_id: r.sub.id, p_grade: n, p_feedback: fb[r.sub.id] ?? r.sub.feedback ?? null });
    if (error) return setErr(rpcMsg(error));
    setRows((rs) => rs.map((x) => (x.sub?.id === r.sub.id ? { ...x, sub: { ...x.sub, grade: n, feedback: fb[r.sub.id] ?? x.sub.feedback } } : x)));
    load();
  }
  return (
    <div className="cx-hw">
      {err ? <div className="formmsg err">{err}</div> : null}
      <div className="cx-hw-list">
        {list === null ? <p className="muted">Yuklanmoqda...</p> : !list.length ? <p className="muted">Hali uy vazifasi berilmagan. Vazifani «Kundalik» bo'limida yoki ilovadagi o'qituvchi kabinetida bering.</p> : list.map((h) => (
          <button key={h.id} type="button" className={'cx-hw-item' + (open?.id === h.id ? ' on' : '')} onClick={() => openHw(h)}>
            <b>{h.title}</b>
            <span className="muted">{h.group || 'Barcha guruhlar'}{h.due ? ` · muddat ${dmy(h.due)}` : ''}</span>
            <span className="cx-hw-cnt">{h.submitted} topshirdi · {h.graded} baholandi</span>
          </button>
        ))}
      </div>
      <div className="card cx-hw-subs">
        {!open ? <p className="muted">Javoblarni ko'rish uchun chapdan vazifani tanlang.</p> : rows === null ? <p className="muted">Yuklanmoqda...</p> : (
          <>
            <h3>{open.title}</h3>
            {rows.map((r) => (
              <div key={r.enrollment_id} className="cx-sub">
                <div className="cx-sub-h"><b>{r.name}</b>{r.sub?.grade ? <span className="cx-pill ok">Baho: {r.sub.grade}</span> : r.sub ? <span className="cx-pill warn">Topshirdi</span> : <span className="cx-pill">Topshirmagan</span>}</div>
                {r.sub?.body ? <p className="cx-sub-body">{r.sub.body}</p> : null}
                {r.sub?.file ? <a href={r.sub.file} target="_blank" rel="noopener noreferrer"><img src={r.sub.file} alt={`${r.name} javobi`} className="cx-sub-img" loading="lazy" /></a> : null}
                {r.sub ? (
                  <div className="cx-grade">
                    <input value={fb[r.sub.id] ?? r.sub.feedback ?? ''} onChange={(e) => setFb({ ...fb, [r.sub.id]: e.target.value })} placeholder="Izoh (ixtiyoriy)" maxLength={500} aria-label="Izoh" />
                    <div className="cx-grade-btns" role="group" aria-label="Baho">
                      {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" className={r.sub.grade === n ? 'on' : ''} aria-pressed={r.sub.grade === n} onClick={() => grade(r, n)}>{n}</button>)}
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
