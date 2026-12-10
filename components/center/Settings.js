'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { rpcMsg } from '../../lib/auth';
import PalettePicker from '../PalettePicker';

const SW = [
  ['idcard_on', 'ID karta orqali kirish', "O'quvchilar eshikda ilovadagi QR kodni ko'rsatadi"],
  ['idcard_attendance', 'Kirishni davomatga yozish', "Skanerlangan o'quvchi o'sha kungi darsga «keldi» deb belgilanadi"],
  ['idcard_parent_notify', 'Ota-onaga xabar', 'Farzandi kirganda yoki kechikkanda ilova va Telegram orqali'],
  ['idcard_offline', 'Oflayn kodga ruxsat', "O'quvchida internet bo'lmasa, 6 xonali kod bilan kiradi"],
  ['idcard_block_debt', 'Qarzdorlarga kirishni yopish', "Imtiyoz kunlari tugagach, to'lamagan o'quvchi QR o'rniga to'lov eslatmasini ko'radi"],
  ['split_payments', "Oylik to'lovni bo'lib to'lash", "O'quvchi oylik to'lovni ikki-uch qismda to'lashi mumkin"]
];

// Markaz sozlamalari: ID karta, kechikish, imtiyoz kunlari, oilaviy chegirma, bo'lib to'lash va ko'rinish
export default function Settings({ centerId }) {
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState({ ok: '', err: '' });
  useEffect(() => { supabase.rpc('center_get_settings', { p_center: centerId }).then(({ data, error }) => (error ? setMsg({ ok: '', err: rpcMsg(error) }) : setS(data))); }, [centerId]);
  async function patch(p) {
    const prev = s; setS({ ...s, ...p });
    const { data, error } = await supabase.rpc('center_set_settings', { p_center: centerId, p });
    if (error) { setS(prev); return setMsg({ ok: '', err: rpcMsg(error) }); }
    setS(data); setMsg({ ok: 'Saqlandi.', err: '' });
  }
  if (!s) return <div className="card muted">{msg.err || 'Yuklanmoqda...'}</div>;
  return (
    <div className="grid2">
      <section className="card stack" style={{ marginBottom: 0 }}>
        <b>ID karta va kirish</b>
        {SW.slice(0, 5).map(([k, t, sub]) => (
          <div key={k} className="cx-switch">
            <span><b>{t}</b><small className="muted">{sub}</small></span>
            <button type="button" role="switch" aria-checked={!!s[k]} aria-label={t} className={'cx-sw' + (s[k] ? ' on' : '')} onClick={() => patch({ [k]: !s[k] })} />
          </div>
        ))}
        <div className="row2">
          <label>Kechikish chegarasi, daqiqa<input type="number" min="0" max="120" defaultValue={s.idcard_late_min} onBlur={(e) => patch({ idcard_late_min: Number(e.target.value) || 0 })} /></label>
          <label>Imtiyoz kunlari<input type="number" min="0" max="31" defaultValue={s.idcard_grace_days} onBlur={(e) => patch({ idcard_grace_days: Number(e.target.value) || 0 })} /></label>
        </div>
        {msg.ok ? <div className="formmsg ok">{msg.ok}</div> : null}
        {msg.err ? <div className="formmsg err">{msg.err}</div> : null}
      </section>
      <section className="card stack" style={{ marginBottom: 0 }}>
        <b>To'lovlar</b>
        <div className="cx-switch">
          <span><b>{SW[5][1]}</b><small className="muted">{SW[5][2]}</small></span>
          <button type="button" role="switch" aria-checked={!!s.split_payments} aria-label={SW[5][1]} className={'cx-sw' + (s.split_payments ? ' on' : '')} onClick={() => patch({ split_payments: !s.split_payments })} />
        </div>
        <label>Oilaviy chegirma (standart), %<input type="number" min="0" max="90" defaultValue={s.family_discount} onBlur={(e) => patch({ family_discount: Number(e.target.value) || 0 })} /></label>
        <p className="muted" style={{ fontSize: 13 }}>Bir oiladan bir nechta farzand o'qisa, «Moliya» bo'limida shu foiz bilan chegirmani bir tugmada qo'llaysiz.</p>
        <b style={{ marginTop: 8 }}>Kabinet ko'rinishi</b>
        <PalettePicker />
      </section>
    </div>
  );
}
