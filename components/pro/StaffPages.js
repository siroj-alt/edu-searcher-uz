'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { useMe, rpcMsg } from '../../lib/auth';
import Scanner from './Scanner';
import HomeworkReview from './HomeworkReview';
import { WD_SHORT, dm, nextDateFor, todayIso } from './util';

function Gate({ me, next, children }) {
  if (me === undefined) return <div className="wrap page"><div className="card muted">Yuklanmoqda...</div></div>;
  if (!me) return <div className="wrap page"><div className="card empty-state"><h1 className="h2">Avval kiring</h1><p className="muted">Bu sahifa o'quv markazi xodimlari uchun.</p><p style={{ marginTop: 12 }}><Link className="btn" href={`/kirish?next=${next}`}>Kirish</Link></p></div></div>;
  return children;
}

// Qabulxona xodimi uchun: kirishni skanerlash sahifasi
export function EntryPage() {
  const me = useMe();
  const [work, setWork] = useState(null);
  const [cid, setCid] = useState('');
  useEffect(() => {
    if (!me) return;
    supabase.rpc('my_work').then(({ data }) => {
      const w = Object.values(Object.fromEntries((Array.isArray(data) ? data : []).map((x) => [x.center_id, x])));
      setWork(w); setCid((c) => c || w[0]?.center_id || '');
    });
  }, [me]);
  return (
    <Gate me={me} next="/kirish-nazorati">
      <div className="wrap page cx">
        <div className="cx-ph"><h1 className="h1s" style={{ margin: 0 }}>Kirish nazorati</h1>
          {work && work.length > 1 ? <select value={cid} onChange={(e) => setCid(e.target.value)} aria-label="Markaz">{work.map((w) => <option key={w.center_id} value={w.center_id}>{w.center_name}</option>)}</select> : work?.[0] ? <b>{work[0].center_name}</b> : null}
        </div>
        {work === null ? <div className="card muted">Yuklanmoqda...</div> : !work.length ? <div className="card muted">Sizga hech bir markazda kirish nazorati berilmagan. Markaz egasi sizni «Xodimlar» bo'limida qo'shishi kerak.</div> : <Scanner key={cid} centerId={cid} />}
      </div>
    </Gate>
  );
}

const ATT = [['present', 'Keldi'], ['late', 'Kechikdi'], ['absent', "Yo'q"], ['excused', 'Sababli']];
// O'qituvchi kabineti (sayt)
export function TeacherPage() {
  const me = useMe();
  const [d, setD] = useState(null);
  const [sel, setSel] = useState(0);
  const [tab, setTab] = useState('davomat');
  const [err, setErr] = useState('');
  const load = useCallback(() => { supabase.rpc('teacher_home').then(({ data, error }) => (error ? setErr(rpcMsg(error)) : setD(data || []))); }, []);
  useEffect(() => { if (me) load(); }, [me, load]);
  const g = d?.[sel];

  async function mark(s, status, grade) {
    const { error } = await supabase.rpc('teacher_mark', { p_enrollment: s.enrollment_id, p_date: null, p_status: status, p_grade: grade ?? null, p_note: null });
    if (error) return setErr(rpcMsg(error));
    load();
  }
  return (
    <Gate me={me} next="/oqituvchi">
      <div className="wrap page cx">
        <h1 className="h1s">O'qituvchi kabineti</h1>
        {err ? <div className="formmsg err">{err}</div> : null}
        {!d ? <div className="card muted">Yuklanmoqda...</div> : !d.length ? <div className="card muted">Sizga guruh biriktirilmagan. Markaz egasi «Xodimlar» bo'limida sizni o'qituvchi qilib qo'shib, guruhlarni belgilashi kerak.</div> : (
          <>
            <div className="tabs">{d.map((x, i) => <button key={x.center_id + x.group} type="button" className={'tab' + (i === sel ? ' on' : '')} onClick={() => setSel(i)}>{x.group} · {x.center}</button>)}</div>
            {g.lessons?.length ? <p className="muted">{g.lessons.map((l) => `${WD_SHORT[l.weekday]} ${l.starts}${l.room ? ` (${l.room})` : ''}`).join(' · ')}</p> : null}
            <div className="tabs">
              {[['davomat', 'Bugungi davomat'], ['vazifa', 'Uy vazifalari'], ['dars', 'Darslar']].map(([k, v]) => <button key={k} type="button" className={'tab' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{v}</button>)}
            </div>
            {tab === 'davomat' ? (
              <div className="card">
                <p className="muted" style={{ marginBottom: 8 }}>{dm(todayIso())} · ID karta bilan kirganlar o'zi belgilanadi.</p>
                {(g.students || []).length ? (
                  <div className="cx-tablewrap"><table className="cx-table">
                    <thead><tr><th>O'quvchi</th><th>Holat</th><th>Baho</th></tr></thead>
                    <tbody>{g.students.map((s) => (
                      <tr key={s.enrollment_id}>
                        <td><b>{s.name}</b></td>
                        <td><div className="cx-grade-btns" role="group" aria-label={`${s.name} holati`}>{ATT.map(([k, v]) => <button key={k} type="button" style={{ width: 'auto', padding: '0 10px' }} className={s.today === k ? 'on' : ''} aria-pressed={s.today === k} onClick={() => mark(s, k, s.grade)}>{v}</button>)}</div></td>
                        <td>{s.today && s.today !== 'absent' ? <div className="cx-grade-btns" role="group" aria-label={`${s.name} bahosi`}>{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" className={s.grade === n ? 'on' : ''} aria-pressed={s.grade === n} onClick={() => mark(s, s.today, n)}>{n}</button>)}</div> : <span className="muted">—</span>}</td>
                      </tr>
                    ))}</tbody>
                  </table></div>
                ) : <p className="muted">Guruhda faol o'quvchi yo'q.</p>}
              </div>
            ) : tab === 'vazifa' ? (
              <>
                <NewHomework g={g} onDone={() => setTab('vazifa')} />
                <HomeworkReview key={g.group} centerId={g.center_id} group={g.group} />
              </>
            ) : (
              <div className="card">
                {(g.lessons || []).length ? g.lessons.map((l) => (
                  <div key={l.id} className="crow">
                    <span><b>{WD_SHORT[l.weekday]}</b> {l.starts}–{l.ends}{l.room ? ` · ${l.room}` : ''}</span>
                    <button type="button" className="btn sm ghost" onClick={async () => {
                      const date = nextDateFor(l.weekday);
                      const note = window.prompt(`${dm(date)} ${l.starts} darsini bekor qilasizmi? Sababi (ixtiyoriy):`, '');
                      if (note === null) return;
                      const { error } = await supabase.rpc('center_cancel_lesson', { p_schedule: l.id, p_date: date, p_note: note });
                      setErr(error ? rpcMsg(error) : '');
                      if (!error) window.alert("Dars bekor qilindi, o'quvchilar va ota-onalarga xabar ketdi.");
                    }}>Bekor qilish</button>
                  </div>
                )) : <p className="muted">Jadval kiritilmagan.</p>}
              </div>
            )}
          </>
        )}
      </div>
    </Gate>
  );
}

function NewHomework({ g }) {
  const [f, setF] = useState({ title: '', details: '', due: '' });
  const [msg, setMsg] = useState({ ok: '', err: '' });
  async function add(e) {
    e.preventDefault();
    const { error } = await supabase.rpc('teacher_add_homework', { p_center: g.center_id, p_group: g.group, p_title: f.title, p_details: f.details, p_due: f.due || null });
    if (error) return setMsg({ ok: '', err: rpcMsg(error) });
    setMsg({ ok: "Vazifa berildi, o'quvchilarga xabar ketdi. Ro'yxat sahifa yangilanganda chiqadi.", err: '' }); setF({ title: '', details: '', due: '' });
  }
  return (
    <form className="card stack" onSubmit={add}>
      <b>Yangi vazifa · {g.group}</b>
      <label>Nomi<input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={120} required /></label>
      <label>Tafsilot<textarea value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} maxLength={1500} rows={3} /></label>
      <label>Muddat<input type="date" value={f.due} min={todayIso()} onChange={(e) => setF({ ...f, due: e.target.value })} /></label>
      <button className="btn sm">Vazifa berish</button>
      {msg.ok ? <div className="formmsg ok">{msg.ok}</div> : null}
      {msg.err ? <div className="formmsg err">{msg.err}</div> : null}
    </form>
  );
}
