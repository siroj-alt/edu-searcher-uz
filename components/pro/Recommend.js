'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { rpcMsg, fmtSum } from '../../lib/auth';

const BUDGETS = [[300000, "300 ming so'mgacha"], [500000, "500 ming so'mgacha"], [800000, "800 ming so'mgacha"], [1200000, "1,2 mln so'mgacha"], [null, "Farqi yo'q"]];
const LV = [['', 'Bilmayman'], ['beginner', "Boshlang'ich"], ['intermediate', "O'rta"], ['advanced', 'Yuqori']];
const REASON = { budget: 'Byudjetingizga mos', near: 'Sizga yaqin', rating: 'Yuqori reyting', verified: 'Tasdiqlangan markaz', discount: 'Ilova orqali chegirma', seats: "Bo'sh joy bor" };

// Aqlli tavsiya: yo'nalish, daraja, byudjet va joylashuv bo'yicha mos kurslar, moslik foizi va sabablari bilan
export default function Recommend() {
  const [cats, setCats] = useState([]);
  const [f, setF] = useState({ cat: null, lvl: '', budget: 800000 });
  const [pos, setPos] = useState(null);
  const [res, setRes] = useState(null);
  const [st, setSt] = useState({ busy: false, err: '' });
  useEffect(() => { supabase.from('categories').select('id,name').order('name').then(({ data }) => setCats(data || [])); }, []);
  function locate() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((p) => setPos({ lat: p.coords.latitude, lng: p.coords.longitude }), () => setPos(false), { timeout: 8000 });
  }
  async function find(e) {
    e.preventDefault();
    if (!f.cat) return setSt({ busy: false, err: "Yo'nalishni tanlang." });
    setSt({ busy: true, err: '' });
    const { data, error } = await supabase.rpc('smart_recommend', { p_category: f.cat, p_level: f.lvl || null, p_max_price: f.budget, p_lat: pos?.lat ?? null, p_lng: pos?.lng ?? null, p_region: null, p_limit: 12 });
    if (error) return setSt({ busy: false, err: rpcMsg(error) });
    setRes(data || []); setSt({ busy: false, err: '' });
    setTimeout(() => document.getElementById('tavsiya-natija')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }
  return (
    <>
      <form className="card stack rec-form" onSubmit={find}>
        <fieldset><legend>1. Nimani o'rganmoqchisiz?</legend>
          <div className="chips">{cats.map((c) => <button key={c.id} type="button" className={f.cat === c.id ? 'on' : ''} aria-pressed={f.cat === c.id} onClick={() => setF({ ...f, cat: c.id })}>{c.name}</button>)}</div>
        </fieldset>
        <fieldset><legend>2. Darajangiz</legend>
          <div className="chips">{LV.map(([k, v]) => <button key={k || 'x'} type="button" className={f.lvl === k ? 'on' : ''} aria-pressed={f.lvl === k} onClick={() => setF({ ...f, lvl: k })}>{v}</button>)}</div>
          <Link href="/daraja-testi" className="lnk">Darajani bilish uchun bepul test</Link>
        </fieldset>
        <fieldset><legend>3. Oyiga qancha ajrata olasiz?</legend>
          <div className="chips">{BUDGETS.map(([k, v]) => <button key={String(k)} type="button" className={f.budget === k ? 'on' : ''} aria-pressed={f.budget === k} onClick={() => setF({ ...f, budget: k })}>{v}</button>)}</div>
        </fieldset>
        <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
          <button type="button" className="btn ghost sm" onClick={locate}>{pos ? 'Joylashuv olindi ✓' : pos === false ? "Joylashuvga ruxsat berilmadi" : 'Menga yaqinlarini topish'}</button>
          <button className="btn" disabled={st.busy}>{st.busy ? 'Qidirilmoqda...' : 'Mos kurslarni topish'}</button>
        </div>
        {st.err ? <div className="formmsg err">{st.err}</div> : null}
      </form>
      {res ? (
        <section id="tavsiya-natija" className="stack" style={{ marginTop: 16 }}>
          <div className="sec"><h2>Sizga mos kurslar</h2><i /></div>
          {!res.length ? <div className="card muted">Bu shartlarga mos kurs topilmadi. Byudjet yoki darajani o'zgartirib ko'ring.</div> : res.map((x) => (
            <Link key={x.course_id} href={`/centers/${x.center_id}`} className="card rec-item">
              <span className={'rec-m' + (x.match >= 75 ? ' hi' : x.match >= 60 ? ' mid' : '')}><b>{x.match}%</b><small>moslik</small></span>
              <span className="rec-b">
                <b>{x.center}</b>
                <span>{x.course}{x.price ? ` · ${fmtSum(x.price)}/oy` : ''}</span>
                <span className="muted">{[x.rating ? `★ ${Number(x.rating).toFixed(1)}` : null, x.distance_km != null ? `${x.distance_km} km` : null, x.address].filter(Boolean).join(' · ')}</span>
                {x.reasons?.length ? <span className="rec-r">{x.reasons.map((r) => <em key={r}>{REASON[r] || r}{r === 'discount' && x.discount ? ` ${x.discount}%` : ''}</em>)}</span> : null}
              </span>
            </Link>
          ))}
        </section>
      ) : null}
    </>
  );
}
