'use client';
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import CenterManager from './CenterManager';
import CenterAccess from './admin/CenterAccess';
import UsersAdmin from './admin/UsersAdmin';
import CenterPhotos from './shared/CenterPhotos';

const CS = { none: 'Shartnomasiz', pending: 'Kutilmoqda', active: 'Faol', expired: 'Tugagan' };
const cnt = async (t) => (await supabase.from(t).select('*', { count: 'exact', head: true })).count || 0;
const nz = (v) => (v && v.trim() ? v.trim() : null);
const fetchAllCenters = async () => {
  const all = [];
  let error = null;
  for (let from = 0; from < 50000; from += 1000) {
    const r = await supabase.from('centers').select('*').order('created_at', { ascending: false }).order('id').range(from, from + 999);
    if (r.error) { error = r.error; break; }
    const rows = r.data || [];
    all.push(...rows);
    if (rows.length < 1000) break;
  }
  return { data: all, error };
};

export default function AdminPanel({ me, onLogout }) {
  const [tab, setTab] = useState('stats');
  const [stats, setStats] = useState({});
  const [centers, setCenters] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [open, setOpen] = useState('');
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    const [c, a] = await Promise.all([
      fetchAllCenters(),
      supabase.from('profiles').select('id,email,role').eq('role', 'admin').order('created_at')
    ]);
    const cs = c.data || [];
    setCenters(cs); setAdmins(a.data || []);
    setStats({
      Markazlar: cs.length,
      'Faol shartnoma': cs.filter((x) => x.contract_status === 'active').length,
      Tasdiqlangan: cs.filter((x) => x.is_verified).length,
      Filiallar: await cnt('branches'),
      Kurslar: await cnt('courses'),
      Adminlar: (a.data || []).length
    });
  }, []);

  useEffect(() => { load(); }, [load]);

  const done = (error, t) => { setMsg(error ? error.message : t); if (!error) load(); return !error; };

  async function create(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)); const form = e.currentTarget;
    const { data, error } = await supabase.from('centers').insert({
      name: f.name, description: nz(f.description), phone: nz(f.phone), website: nz(f.website),
      telegram: nz(f.telegram), instagram: nz(f.instagram)
    }).select('id').single();
    if (done(error, "Markaz qo'shildi")) { form.reset(); setOpen(data.id); }
  }

  async function save(e, id) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const { error } = await supabase.from('centers').update({
      name: f.name, description: nz(f.description),
      rating: f.rating === '' ? 0 : +f.rating, is_verified: f.is_verified === 'on',
      contract_status: f.contract_status, contract_number: nz(f.contract_number),
      contract_start: f.contract_start || null, contract_end: f.contract_end || null
    }).eq('id', id);
    done(error, 'Saqlandi');
  }

  async function remove(id, name) {
    if (!confirm(`"${name}" markazini o'chirishni tasdiqlaysizmi? Filial va kurslari ham o'chadi.`)) return;
    const { error } = await supabase.from('centers').delete().eq('id', id);
    if (done(error, "Markaz o'chirildi")) setOpen('');
  }

  async function addAdmin(e) {
    e.preventDefault();
    const form = e.currentTarget; const f = Object.fromEntries(new FormData(form));
    if (f.password !== f.password2) return setMsg('Parollar bir xil emas');
    const { data, error } = await supabase.rpc('create_admin', { p_email: f.email, p_password: f.password });
    if (done(error, `${data} admin qilindi`)) form.reset();
  }

  async function demote(id, email) {
    if (!confirm(`${email} dan admin huquqini olib tashlaysizmi?`)) return;
    const { error } = await supabase.from('profiles').update({ role: 'user' }).eq('id', id);
    done(error, 'Admin huquqi olib tashlandi');
  }

  const shown = centers.filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="wrap page">
      <div className="row">
        <div className="adm-head" style={{ flex: 1 }}><h1>Asosiy panel</h1><p>Umumiy ko'rsatkichlar, markazlarni qo'shish va tahrirlash, sayt foydalanuvchilari va adminlar shu yerda.</p></div>
        <button className="btn ghost sm" onClick={onLogout}>Chiqish</button>
      </div>
      <div className="tabs">
        {[['stats', 'Umumiy'], ['centers', 'Markazlar'], ['users', 'Foydalanuvchilar'], ['admins', 'Adminlar']].map(([k, v]) => (
          <button key={k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => { setTab(k); setMsg(''); }}>{v}</button>
        ))}
      </div>
      {msg && <p className="ok" style={{ marginBottom: 12 }}>{msg}</p>}

      {tab === 'stats' && (
        <div className="stats">
          {Object.entries(stats).map(([k, v], i) => <div className="card stat" key={k} style={{ '--i': i }}><b>{v}</b><span className="muted">{k}</span></div>)}
        </div>
      )}

      {tab === 'centers' && (
        <>
          <form className="card stack" onSubmit={create}>
            <b>Yangi markaz</b>
            <input name="name" placeholder="Markaz nomi" required />
            <textarea name="description" placeholder="Qisqacha ma'lumot" rows={3} />
            <div className="two"><input name="phone" placeholder="Asosiy telefon" /><input name="website" placeholder="Veb-sayt (https://...)" /></div>
            <div className="two"><input name="telegram" placeholder="Telegram havolasi" /><input name="instagram" placeholder="Instagram havolasi" /></div>
            <button className="btn sm">Markaz qo'shish</button>
          </form>
          <input placeholder={`Markaz qidirish (${centers.length} ta)`} value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 14 }} />
          {shown.map((c) => (
            <div className="card" key={c.id}>
              <div className="row">
                <div><b>{c.name}</b><div>{c.is_verified && <span className="tag on">Tasdiqlangan</span>}<span className={`tag ${c.contract_status === 'active' ? 'on' : ''}`}>{CS[c.contract_status]}</span></div></div>
                <div className="row">
                  <a className="btn ghost sm" href={`/centers/${c.id}`} target="_blank" rel="noopener noreferrer">Saytda ko'rish</a>
                  <button className="btn ghost sm" onClick={() => setOpen(open === c.id ? '' : c.id)}>{open === c.id ? 'Yopish' : 'Tahrirlash'}</button>
                </div>
              </div>
              {open === c.id && (
                <div style={{ marginTop: 16 }}>
                  <form className="stack" onSubmit={(e) => save(e, c.id)}>
                    <label>Markaz nomi<input name="name" defaultValue={c.name} required /></label>
                    <label>Qisqacha ma'lumot<textarea name="description" defaultValue={c.description || ''} rows={4} /></label>
                    <div className="two">
                      <label>Reyting (0-5)<input name="rating" type="number" step="0.1" min="0" max="5" defaultValue={c.rating ?? 0} /></label>
                      <label className="chk" style={{ alignSelf: 'end', paddingBottom: 12 }}><input name="is_verified" type="checkbox" defaultChecked={c.is_verified} /> Tasdiqlangan</label>
                    </div>
                    <div className="two">
                      <label>Shartnoma holati<select name="contract_status" defaultValue={c.contract_status}>{Object.entries(CS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                      <label>Shartnoma raqami<input name="contract_number" defaultValue={c.contract_number || ''} /></label>
                    </div>
                    <div className="two">
                      <label>Boshlanishi<input name="contract_start" type="date" defaultValue={c.contract_start || ''} /></label>
                      <label>Tugashi<input name="contract_end" type="date" defaultValue={c.contract_end || ''} /></label>
                    </div>
                    <div className="row">
                      <button className="btn sm">Saqlash</button>
                      <button type="button" className="btn danger sm" onClick={() => remove(c.id, c.name)}>Markazni o'chirish</button>
                    </div>
                  </form>
                  <CenterPhotos centerId={c.id} onMsg={setMsg} />
                  <CenterAccess center={c} onMsg={setMsg} onChange={load} />
                  <div style={{ marginTop: 20 }}><CenterManager centerId={c.id} onMsg={setMsg} /></div>
                </div>
              )}
            </div>
          ))}
          {centers.length === 0 && <div className="card">Hozircha markaz yo'q. Yuqoridagi forma orqali qo'shing.</div>}
        </>
      )}

      {tab === 'users' && <UsersAdmin onMsg={setMsg} />}

      {tab === 'admins' && (
        <>
          <form className="card stack" onSubmit={addAdmin}>
            <b>Yangi admin yaratish</b>
            <input name="email" type="email" placeholder="Email" required />
            <div className="two">
              <input name="password" type="password" minLength={8} placeholder="Parol (kamida 8)" required />
              <input name="password2" type="password" minLength={8} placeholder="Parolni takrorlang" required />
            </div>
            <button className="btn sm">Admin yaratish</button>
          </form>
          {admins.map((a) => (
            <div className="card row" key={a.id}>
              <span>{a.email || a.id}{a.id === me && <span className="tag" style={{ marginLeft: 8 }}>Siz</span>}</span>
              {a.id !== me && <button className="btn ghost sm" onClick={() => demote(a.id, a.email)}>Huquqni olish</button>}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
