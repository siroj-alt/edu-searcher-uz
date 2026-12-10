'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../lib/supabase';
import { getSaved, onSavedChange, removeSaved } from '../lib/saved';
import { regionById } from '../lib/regions';
import { tel } from '../lib/cats';
import { catNamesOf, regionIdsOf, priceRange } from '../lib/points';
import CenterTile from './CenterTile';
import { Heart } from './Glyphs';

const FIELDS = 'id,name,rating,phone,website,is_verified,is_featured,cover_url,branches(id,address,lat,lng,region_id),courses(level,price_monthly,categories(slug,name))';
const sum = (n) => n.toLocaleString('ru-RU') + " so'm";

export default function SavedList() {
  const [ids, setIds] = useState(null);
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    setIds(getSaved());
    return onSavedChange(setIds);
  }, []);

  useEffect(() => {
    if (!ids) return;
    if (!ids.length) { setRows([]); return; }
    let live = true;
    supabase.from('centers').select(FIELDS).in('id', ids).then(({ data, error }) => {
      if (!live) return;
      if (error) { setErr("Ma'lumotlarni yuklab bo'lmadi. Internetni tekshirib, sahifani yangilang."); return; }
      const list = (data || []).map((c) => ({ ...c, branches: c.branches || [], courses: c.courses || [] }));
      // o'chirilgan markazlar ro'yxatdan tozalanadi
      const found = new Set(list.map((c) => c.id));
      ids.filter((x) => !found.has(x)).forEach(removeSaved);
      list.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
      setErr(''); setRows(list);
    });
    return () => { live = false; };
  }, [ids]);

  if (ids === null) return <div className="card muted">Yuklanmoqda...</div>;
  if (err) return <div className="card"><b>{err}</b></div>;
  if (!ids.length) {
    return (
      <div className="card empty-state">
        <Heart />
        <h2 className="h2">Hali hech narsa saqlanmagan</h2>
        <p className="muted">Markaz kartochkasidagi yurakcha belgisini bosing, u shu yerda paydo bo'ladi.</p>
        <p style={{ marginTop: 14 }}><Link className="btn" href="/search">Markazlarni ko'rish</Link></p>
      </div>
    );
  }

  return (
    <>
      {rows.length >= 2 ? (
        <>
          <div className="sec"><h2>Taqqoslash</h2><i /></div>
          <div className="cmpwrap">
            <table className="cmp">
              <thead>
                <tr><th />{rows.map((c) => (
                  <th key={c.id}>
                    <div className="hd">
                      <Link className="nm" href={`/centers/${c.id}`}>{c.name}</Link>
                      <div className="row"><button type="button" className="btn ghost sm" onClick={() => removeSaved(c.id)}>Olib tashlash</button></div>
                    </div>
                  </th>
                ))}</tr>
              </thead>
              <tbody>
                <tr><th>Reyting</th>{rows.map((c) => <td key={c.id}>{c.rating && Number(c.rating) > 0 ? '★ ' + Number(c.rating).toFixed(1) : '—'}</td>)}</tr>
                <tr><th>Narx (oyiga)</th>{rows.map((c) => { const p = priceRange(c); return <td key={c.id}>{p ? (p[0] === p[1] ? sum(p[0]) : `${sum(p[0])} – ${sum(p[1])}`) : 'Kelishiladi'}</td>; })}</tr>
                <tr><th>Yo'nalishlar</th>{rows.map((c) => <td key={c.id}>{catNamesOf(c).map((n) => <span key={n} className="bd">{n}</span>)}</td>)}</tr>
                <tr><th>Filiallar</th>{rows.map((c) => <td key={c.id}>{c.branches.length} ta</td>)}</tr>
                <tr><th>Viloyat</th>{rows.map((c) => <td key={c.id}>{regionIdsOf(c).map((r) => regionById(r)?.short).filter(Boolean).join(', ') || '—'}</td>)}</tr>
                <tr><th>Telefon</th>{rows.map((c) => <td key={c.id}>{c.phone ? <a className="ok" href={tel(c.phone)}>{c.phone}</a> : '—'}</td>)}</tr>
                <tr><th>Holat</th>{rows.map((c) => <td key={c.id}>{[c.is_verified && 'Tasdiqlangan', c.is_featured && 'Tavsiya etilgan'].filter(Boolean).join(', ') || '—'}</td>)}</tr>
              </tbody>
            </table>
          </div>
        </>
      ) : null}
      <div className="sec"><h2>Ro'yxat ({rows.length})</h2><i /></div>
      <div className="ccards">{rows.map((c, i) => <CenterTile key={c.id} c={c} i={i} />)}</div>
    </>
  );
}
