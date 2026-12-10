'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { rpcMsg } from '../../lib/auth';
import { useBranches } from '../shared/useBranches';
import { WD, WD_SHORT, isoDow, nextDateFor, dm } from '../pro/util';

const EMPTY = { id: null, course: '', group: '', branch: '', weekdays: [], starts: '16:00', ends: '17:30', room: '', teacher: '' };

// Dars jadvali: guruhlar haftasi, xona va o'qituvchi; darsni bekor qilish; kurslardagi bo'sh joylar
export default function Schedule({ centerId }) {
  const [d, setD] = useState(null);
  const [courses, setCourses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [f, setF] = useState(EMPTY);
  const [msg, setMsg] = useState({ ok: '', err: '' });
  const [busy, setBusy] = useState(false);
  const branches = useBranches(centerId);

  const load = useCallback(async () => {
    const [s, c, t] = await Promise.all([
      supabase.rpc('center_schedule_list', { p_center: centerId }),
      supabase.from('courses').select('id,name,level,open_seats').eq('center_id', centerId).order('name'),
      supabase.from('center_teachers').select('id,full_name').eq('center_id', centerId).order('sort')
    ]);
    if (s.error) setMsg({ ok: '', err: rpcMsg(s.error) }); else setD(s.data);
    setCourses(c.data || []); setTeachers(t.data || []);
  }, [centerId]);
  useEffect(() => { load(); }, [load]);

  async function save(e) {
    e.preventDefault();
    const days = f.id ? [f.weekdays[0] || 1] : f.weekdays;
    if (!f.group.trim()) return setMsg({ ok: '', err: 'Guruh nomini yozing.' });
    if (!days.length) return setMsg({ ok: '', err: 'Kamida bitta kunni belgilang.' });
    setBusy(true); setMsg({ ok: '', err: '' });
    for (const w of days) {
      const { error } = await supabase.rpc('center_save_lesson', { p_center: centerId, p_id: f.id, p_course: f.course || null, p_group: f.group.trim(), p_branch: f.branch || null,
        p_weekday: w, p_starts: f.starts, p_ends: f.ends, p_room: f.room, p_teacher: f.teacher || null });
      if (error) { setBusy(false); return setMsg({ ok: '', err: rpcMsg(error) }); }
    }
    setBusy(false); setMsg({ ok: f.id ? 'Dars yangilandi.' : `${days.length} ta dars qo'shildi.`, err: '' }); setF({ ...EMPTY, group: f.group, course: f.course }); load();
  }
  async function del(id) {
    if (!window.confirm("Bu darsni jadvaldan o'chirasizmi?")) return;
    const { error } = await supabase.rpc('center_delete_lesson', { p_id: id });
    if (error) return setMsg({ ok: '', err: rpcMsg(error) });
    load();
  }
  async function cancel(l) {
    const date = nextDateFor(l.weekday);
    const note = window.prompt(`${dm(date)} ${l.starts} dagi ${l.group} darsini bekor qilasiz. O'quvchilar va ota-onalarga xabar boradi. Sababi (ixtiyoriy):`, '');
    if (note === null) return;
    const { error } = await supabase.rpc('center_cancel_lesson', { p_schedule: l.id, p_date: date, p_note: note });
    if (error) return setMsg({ ok: '', err: rpcMsg(error) });
    setMsg({ ok: 'Dars bekor qilindi, xabar yuborildi.', err: '' }); load();
  }
  async function seats(c, v) {
    const n = v === '' ? null : Math.max(0, Math.min(500, Number(v) || 0));
    const { error } = await supabase.rpc('center_set_seats', { p_course: c.id, p_n: n });
    if (error) return setMsg({ ok: '', err: rpcMsg(error) });
    setCourses((cs) => cs.map((x) => (x.id === c.id ? { ...x, open_seats: n } : x)));
    if (n > 0 && !(c.open_seats > 0)) setMsg({ ok: `«${c.name}» uchun ${n} ta bo'sh joy e'lon qilindi. Kutib turganlarga xabar ketdi.`, err: '' });
  }

  const rows = d?.rows || [];
  const today = isoDow();
  const cancelled = (l) => (d?.changes || []).find((x) => x.schedule_id === l.id && String(x.date).slice(0, 10) === nextDateFor(l.weekday));
  return (
    <>
      <div className="cx-week" role="table" aria-label="Haftalik jadval">
        {[1, 2, 3, 4, 5, 6, 7].map((w) => (
          <section key={w} className={'cx-day' + (w === today ? ' on' : '')} role="rowgroup">
            <header>{WD_SHORT[w]}<small>{WD[w]}</small></header>
            {rows.filter((l) => l.weekday === w).map((l) => {
              const cx = cancelled(l);
              return (
                <article key={l.id} className={'cx-lesson' + (cx ? ' off' : '')}>
                  <time>{l.starts}–{l.ends}</time>
                  <b>{l.group}</b>
                  <span>{[l.course, l.room, l.teacher].filter(Boolean).join(' · ')}</span>
                  <span className="muted">{l.students} o'quvchi{cx ? ' · bekor qilingan' : ''}</span>
                  <div className="cx-lesson-acts">
                    <button type="button" className="lnk" onClick={() => setF({ id: l.id, course: l.course_id || '', group: l.group, branch: l.branch_id || '', weekdays: [l.weekday], starts: l.starts, ends: l.ends, room: l.room || '', teacher: l.teacher_id || '' })}>Tahrirlash</button>
                    {!cx ? <button type="button" className="lnk" onClick={() => cancel(l)}>Bekor qilish</button> : null}
                    <button type="button" className="lnk bad" onClick={() => del(l.id)}>O'chirish</button>
                  </div>
                </article>
              );
            })}
          </section>
        ))}
      </div>
      {d && !rows.length ? <p className="muted" style={{ margin: '10px 0' }}>Jadval hali bo'sh. Pastdagi formada guruh darslarini qo'shing — o'quvchilar ilovada ko'radi va darsdan 1 soat oldin eslatma oladi, ID karta bilan kelganlar kechikishi o'zi hisoblanadi.</p> : null}

      <div className="grid2" style={{ marginTop: 16 }}>
        <form className="card stack" onSubmit={save} style={{ marginBottom: 0 }}>
          <b>{f.id ? 'Darsni tahrirlash' : "Dars qo'shish"}</b>
          <label>Guruh<input value={f.group} onChange={(e) => setF({ ...f, group: e.target.value })} list="cx-groups" maxLength={60} placeholder="Masalan: B2-14" required /></label>
          <datalist id="cx-groups">{(d?.groups || []).map((g) => <option key={g} value={g} />)}</datalist>
          <label>Kurs<select value={f.course} onChange={(e) => setF({ ...f, course: e.target.value })}><option value="">— tanlanmagan —</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <fieldset className="cx-days"><legend>Kunlar</legend>
            {[1, 2, 3, 4, 5, 6, 7].map((w) => (
              <label key={w} className={f.weekdays.includes(w) ? 'on' : ''}><input type="checkbox" checked={f.weekdays.includes(w)} onChange={() => setF({ ...f, weekdays: f.id ? [w] : f.weekdays.includes(w) ? f.weekdays.filter((x) => x !== w) : [...f.weekdays, w] })} />{WD_SHORT[w]}</label>
            ))}
          </fieldset>
          <div className="row2">
            <label>Boshlanishi<input type="time" value={f.starts} onChange={(e) => setF({ ...f, starts: e.target.value })} required /></label>
            <label>Tugashi<input type="time" value={f.ends} onChange={(e) => setF({ ...f, ends: e.target.value })} required /></label>
          </div>
          <div className="row2">
            <label>Xona<input value={f.room} onChange={(e) => setF({ ...f, room: e.target.value })} maxLength={40} placeholder="3-xona" /></label>
            <label>O'qituvchi<select value={f.teacher} onChange={(e) => setF({ ...f, teacher: e.target.value })}><option value="">—</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select></label>
          </div>
          {branches && branches.length > 1 ? <label>Filial<select value={f.branch} onChange={(e) => setF({ ...f, branch: e.target.value })}><option value="">—</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}</select></label> : null}
          <div className="row-btns">
            <button className="btn sm" disabled={busy}>{f.id ? 'Saqlash' : "Qo'shish"}</button>
            {f.id ? <button type="button" className="btn ghost sm" onClick={() => setF(EMPTY)}>Bekor qilish</button> : null}
          </div>
          {msg.ok ? <div className="formmsg ok">{msg.ok}</div> : null}
          {msg.err ? <div className="formmsg err">{msg.err}</div> : null}
        </form>

        <div className="card stack" style={{ marginBottom: 0 }}>
          <b>Bo'sh joylar</b>
          <p className="muted">Guruhda joy bo'shasa, sonini yozing — shu kursni kuzatayotganlarga darhol xabar boradi. «0» — joy yo'q (foydalanuvchilar kutish ro'yxatiga yozila oladi), bo'sh qoldirsangiz — ko'rsatilmaydi.</p>
          {courses.length ? courses.map((c) => (
            <label key={c.id} className="cx-seat">
              <span>{c.name}</span>
              <input type="number" min="0" max="500" defaultValue={c.open_seats ?? ''} onBlur={(e) => { if (String(e.target.value) !== String(c.open_seats ?? '')) seats(c, e.target.value); }} aria-label={`${c.name}: bo'sh joylar`} />
            </label>
          )) : <p className="muted">Avval «Ma'lumotlar» bo'limida kurs qo'shing.</p>}
        </div>
      </div>
    </>
  );
}
