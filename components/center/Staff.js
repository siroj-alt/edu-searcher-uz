'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { rpcMsg } from '../../lib/auth';

const ROLE = { teacher: "O'qituvchi", scanner: 'Kirish nazorati' };

// Xodimlar: o'qituvchilar (o'z guruhlari davomati, baho, vazifa) va qabulxona (faqat kirishni skanerlaydi)
export default function Staff({ centerId }) {
  const [list, setList] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [f, setF] = useState({ login: '', role: 'teacher', teacher: '', groups: [] });
  const [msg, setMsg] = useState({ ok: '', err: '' });
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const [s, t, g] = await Promise.all([
      supabase.rpc('center_staff_list', { p_center: centerId }),
      supabase.from('center_teachers').select('id,full_name').eq('center_id', centerId).order('sort'),
      supabase.rpc('center_schedule_list', { p_center: centerId })
    ]);
    if (s.error) setMsg({ ok: '', err: rpcMsg(s.error) }); else setList(s.data || []);
    setTeachers(t.data || []); setGroups(g.data?.groups || []);
  }, [centerId]);
  useEffect(() => { load(); }, [load]);

  async function save(e) {
    e.preventDefault();
    if (!f.login.trim()) return setMsg({ ok: '', err: 'Xodimning loginini yozing.' });
    setBusy(true);
    const { error } = await supabase.rpc('center_save_staff', { p_center: centerId, p_login: f.login.trim(), p_role: f.role, p_teacher: f.teacher || null, p_groups: f.role === 'teacher' ? f.groups : [] });
    setBusy(false);
    if (error) return setMsg({ ok: '', err: rpcMsg(error) });
    setMsg({ ok: "Xodim qo'shildi. U ilovada yoki saytdagi kabinetida yangi bo'limni ko'radi.", err: '' });
    setF({ login: '', role: 'teacher', teacher: '', groups: [] }); load();
  }
  async function remove(x) {
    if (!window.confirm(`${x.name} ni xodimlar ro'yxatidan olib tashlaysizmi?`)) return;
    const { error } = await supabase.rpc('center_remove_staff', { p_id: x.id });
    if (error) return setMsg({ ok: '', err: rpcMsg(error) });
    load();
  }

  return (
    <div className="grid2">
      <form className="card stack" onSubmit={save} style={{ marginBottom: 0 }}>
        <b>Xodim qo'shish</b>
        <p className="muted">Xodim avval edusearcher.uz yoki ilovada oddiy hisob ochadi, keyin uning loginini shu yerga yozasiz. Parolini so'ramaysiz.</p>
        <label>Xodimning logini<input value={f.login} onChange={(e) => setF({ ...f, login: e.target.value })} autoComplete="off" placeholder="masalan: madina_admin" /></label>
        <fieldset className="cx-seg"><legend>Vazifasi</legend>
          {Object.entries(ROLE).map(([k, v]) => <label key={k} className={f.role === k ? 'on' : ''}><input type="radio" name="role" checked={f.role === k} onChange={() => setF({ ...f, role: k })} />{v}</label>)}
        </fieldset>
        {f.role === 'teacher' ? (
          <>
            <label>Saytdagi o'qituvchi kartochkasi<select value={f.teacher} onChange={(e) => setF({ ...f, teacher: e.target.value })}><option value="">— bog'lanmagan —</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select></label>
            <fieldset className="cx-days"><legend>Guruhlari</legend>
              {groups.length ? groups.map((g) => (
                <label key={g} className={f.groups.includes(g) ? 'on' : ''}><input type="checkbox" checked={f.groups.includes(g)} onChange={() => setF({ ...f, groups: f.groups.includes(g) ? f.groups.filter((x) => x !== g) : [...f.groups, g] })} />{g}</label>
              )) : <span className="muted">Guruhlar hali yo'q.</span>}
            </fieldset>
            <p className="muted" style={{ fontSize: 13 }}>Guruh tanlanmasa, jadvalda shu o'qituvchiga biriktirilgan guruhlar olinadi.</p>
          </>
        ) : <p className="muted" style={{ fontSize: 13 }}>Bu xodim faqat kirishni skanerlaydi va kunlik jurnalni ko'radi. Pul va arizalarni ko'rmaydi.</p>}
        <button className="btn sm" disabled={busy}>Qo'shish</button>
        {msg.ok ? <div className="formmsg ok">{msg.ok}</div> : null}
        {msg.err ? <div className="formmsg err">{msg.err}</div> : null}
      </form>
      <div className="card stack" style={{ marginBottom: 0 }}>
        <b>Xodimlar</b>
        {list === null ? <p className="muted">Yuklanmoqda...</p> : !list.length ? <p className="muted">Hali xodim qo'shilmagan.</p> : (
          <ul className="cx-certs">
            {list.map((x) => (
              <li key={x.id}>
                <div><b>{x.name}</b><span className="muted">{ROLE[x.role]}{x.teacher ? ` · ${x.teacher}` : ''}{x.groups?.length ? ` · ${x.groups.join(', ')}` : ''} · login: {x.login || '—'}</span></div>
                <button type="button" className="lnk bad" onClick={() => remove(x)}>Olib tashlash</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
