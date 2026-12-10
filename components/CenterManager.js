'use client';
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { LEVELS } from '../lib/levels';

export default function CenterManager({ centerId, onMsg }) {
  const [d, setD] = useState(null);
  const [cats, setCats] = useState([]);
  const [ll, setLl] = useState({ lat: '', lng: '' });

  const load = useCallback(async () => {
    const { data } = await supabase.from('centers')
      .select('id,name,branches(id,address,phone),courses(id,name,level,price_monthly,schedule,categories(name))')
      .eq('id', centerId).single();
    const { data: bp } = await supabase.from('branch_contacts').select('branch_id,phone').eq('center_id', centerId);
    const ph = Object.fromEntries((bp || []).map((x) => [x.branch_id, x.phone]));
    if (data) data.branches = (data.branches || []).map((b) => ({ ...b, phone: ph[b.id] ?? b.phone }));
    setD(data);
  }, [centerId]);

  useEffect(() => {
    load();
    supabase.from('categories').select('id,name').order('name').then(({ data }) => setCats(data || []));
  }, [load]);

  const run = async (p, t) => { const { error } = await p; onMsg(error ? error.message : t); if (!error) load(); return !error; };
  const read = (e) => Object.fromEntries(new FormData(e.currentTarget));
  const del = (t, id) => { if (confirm("O'chirishni tasdiqlaysizmi?")) run(supabase.from(t).delete().eq('id', id), "O'chirildi"); };

  function here() {
    navigator.geolocation?.getCurrentPosition(
      (p) => setLl({ lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6) }),
      () => onMsg('Joylashuvga ruxsat berilmadi.')
    );
  }

  async function addBranch(e) {
    e.preventDefault();
    const f = read(e); const lat = parseFloat(f.lat), lng = parseFloat(f.lng);
    if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return onMsg("Koordinatalar noto'g'ri.");
    const form = e.currentTarget;
    if (await run(supabase.from('branches').insert({ center_id: centerId, address: f.address, phone: f.phone || null, location: `SRID=4326;POINT(${lng} ${lat})` }), "Filial qo'shildi")) { form.reset(); setLl({ lat: '', lng: '' }); }
  }

  async function addCourse(e) {
    e.preventDefault();
    const f = read(e); const form = e.currentTarget;
    if (await run(supabase.from('courses').insert({
      center_id: centerId, category_id: +f.category_id, name: f.name, level: f.level,
      price_monthly: f.price ? +f.price : null, duration_months: f.months ? +f.months : null, schedule: f.schedule || null
    }), "Kurs qo'shildi")) form.reset();
  }

  if (!d) return <p className="muted">Yuklanmoqda...</p>;
  return (
    <>
      <div className="grid2">
        <form className="card stack" onSubmit={addBranch}>
          <b>Filial qo'shish</b>
          <input name="address" placeholder="Manzil" required />
          <input name="phone" placeholder="Telefon" />
          <div className="two">
            <input name="lat" placeholder="Kenglik 41.3111" value={ll.lat} onChange={(e) => setLl({ ...ll, lat: e.target.value })} required />
            <input name="lng" placeholder="Uzunlik 69.2797" value={ll.lng} onChange={(e) => setLl({ ...ll, lng: e.target.value })} required />
          </div>
          <button type="button" className="btn ghost sm" onClick={here}>Hozirgi joylashuvni qo'yish</button>
          <button className="btn sm">Filial qo'shish</button>
        </form>
        <form className="card stack" onSubmit={addCourse}>
          <b>Kurs qo'shish</b>
          <select name="category_id" required>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <input name="name" placeholder="Kurs nomi" required />
          <select name="level">{Object.entries(LEVELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <div className="two">
            <input name="price" type="number" min="0" placeholder="Oylik narx (so'm)" />
            <input name="months" type="number" min="1" placeholder="Davomiyligi (oy)" />
          </div>
          <input name="schedule" placeholder="Jadval (Du-Chor-Ju 18:00)" />
          <button className="btn sm">Kurs qo'shish</button>
        </form>
      </div>
      <div className="sec"><h2>Filiallar ({d.branches.length})</h2><i /></div>
      {d.branches.map((b) => (
        <div className="card row" key={b.id}><span>{b.address}{b.phone && <span className="muted"> · {b.phone}</span>}</span>
          <button className="btn ghost sm" onClick={() => del('branches', b.id)}>O'chirish</button></div>
      ))}
      <div className="sec"><h2>Kurslar ({d.courses.length})</h2><i /></div>
      {d.courses.map((k) => (
        <div className="card row" key={k.id}>
          <span><span className="tag">{k.categories?.name}</span><span className="tag">{LEVELS[k.level]}</span> {k.name}{k.price_monthly ? <span className="muted"> · {k.price_monthly.toLocaleString('ru-RU')} so'm</span> : null}</span>
          <button className="btn ghost sm" onClick={() => del('courses', k.id)}>O'chirish</button>
        </div>
      ))}
    </>
  );
}
