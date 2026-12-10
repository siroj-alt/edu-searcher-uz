'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../lib/supabase';
import { LEVELS } from '../lib/levels';
import { REGIONS, nearestRegion } from '../lib/regions';
import { Icon } from '../lib/icons';

export default function SearchForm({ cats: initial, defCat = '', defLevel = 'beginner', defRegion = '' }) {
  const router = useRouter();
  const [cats, setCats] = useState(initial || []);
  const [cat, setCat] = useState(defCat ? String(defCat) : '');
  const [level, setLevel] = useState(defLevel);
  const [region, setRegion] = useState(defRegion);
  const [pos, setPos] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!initial) supabase.from('categories').select('id,name,slug').order('id').then(({ data }) => setCats(data || []));
  }, [initial]);

  function locate() {
    if (!navigator.geolocation) return setMsg("Brauzeringiz joylashuvni qo'llamaydi.");
    setBusy(true); setMsg('');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const here = { lat: p.coords.latitude, lng: p.coords.longitude };
        setBusy(false); setPos(here);
        const r = nearestRegion(here);
        if (r) setRegion(r.slug);
      },
      () => { setBusy(false); setMsg("Joylashuvga ruxsat berilmadi. Viloyatni tanlang, masofa viloyat markazidan hisoblanadi."); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function go(e) {
    e.preventDefault();
    if (!cat) return setMsg("Avval yo'nalishni tanlang.");
    const q = new URLSearchParams({ cat, level });
    if (region) q.set('region', region);
    if (pos) { q.set('lat', pos.lat.toFixed(5)); q.set('lng', pos.lng.toFixed(5)); }
    router.push('/search?' + q.toString());
  }

  return (
    <form id="finder" className="search" onSubmit={go}>
      <label className="field">
        <small>Yo'nalish</small>
        <select value={cat} onChange={(e) => { setCat(e.target.value); setMsg(''); }}>
          <option value="">Tanlang</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label className="field">
        <small>Daraja</small>
        <select value={level} onChange={(e) => setLevel(e.target.value)}>
          {Object.entries(LEVELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className="field full">
        <small>Viloyat / shahar</small>
        <select value={region} onChange={(e) => setRegion(e.target.value)}>
          <option value="">Butun O'zbekiston</option>
          {REGIONS.map((r) => <option key={r.slug} value={r.slug}>{r.name}</option>)}
        </select>
      </label>
      <button type="button" className="field locbtn" onClick={locate} disabled={busy}>
        <small>Joylashuv</small>
        <span>
          <Icon name={pos ? 'check' : 'locate'} />
          {busy ? 'Aniqlanmoqda...' : pos ? 'Joylashuvingiz aniqlandi' : 'Joylashuvimni aniqlash'}
        </span>
      </button>
      {msg && <p className="smsg">{msg}</p>}
      <button className="go"><Icon name="search" />Markazlarni topish</button>
    </form>
  );
}
