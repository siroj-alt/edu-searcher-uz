'use client';
import { useState } from 'react';
import { visitorId } from '../lib/track';

const PHONE_RE = /^\+?[0-9][0-9 ()-]{6,19}$/;

// "Sinov darsiga yozilish" arizasi: /api/lead orqali bazaga yoziladi
export default function LeadForm({ centerId, centerName, options = [] }) {
  const [f, setF] = useState({ name: '', phone: '+998 ', course: options[0] || '', note: '', hp: '' });
  const [st, setSt] = useState({ busy: false, ok: false, err: '' });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function send(e) {
    e.preventDefault();
    const name = f.name.trim(), phone = f.phone.trim();
    if (name.length < 2) return setSt({ busy: false, ok: false, err: 'Ismingizni kiriting.' });
    if (!PHONE_RE.test(phone) || phone.replace(/\D/g, '').length < 9) return setSt({ busy: false, ok: false, err: "Telefon raqamini to'liq kiriting, masalan: +998 90 123 45 67" });
    setSt({ busy: true, ok: false, err: '' });
    try {
      const r = await fetch('/api/lead', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ center: centerId, name, phone, course: f.course || null, note: f.note.trim() || null, visitor: visitorId(), hp: f.hp })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || "Ariza yuborilmadi. Birozdan so'ng qayta urinib ko'ring.");
      setSt({ busy: false, ok: true, err: '' });
    } catch (err) {
      setSt({ busy: false, ok: false, err: err.message });
    }
  }

  if (st.ok) {
    return (
      <div className="formmsg ok" role="status">
        Rahmat, {f.name.trim()}! Arizangiz qabul qilindi. Tez orada {f.phone.trim()} raqamiga qo'ng'iroq qilib, {centerName} bilan sinov darsini kelishamiz.
      </div>
    );
  }

  return (
    <form className="lf" onSubmit={send} noValidate>
      <p className="muted" style={{ marginBottom: 12 }}>Ma'lumotlaringizni qoldiring, siz bilan bog'lanib, qulay vaqtga sinov darsini belgilaymiz. Bu bepul va hech qanday majburiyat yuklamaydi.</p>
      <div className="fgrid2">
        <label>Ismingiz<input value={f.name} onChange={set('name')} maxLength={80} autoComplete="name" placeholder="Ism" required /></label>
        <label>Telefon raqam<input value={f.phone} onChange={set('phone')} maxLength={20} inputMode="tel" autoComplete="tel" placeholder="+998 90 123 45 67" required /></label>
        {options.length ? (
          <label className="full">Qaysi kurs qiziqtiradi
            <select value={f.course} onChange={set('course')}>
              {options.map((o) => <option key={o} value={o}>{o}</option>)}
              <option value="">Hali aniq emas</option>
            </select>
          </label>
        ) : null}
        <label className="full">Izoh (ixtiyoriy)<textarea value={f.note} onChange={set('note')} maxLength={500} placeholder="Masalan: farzandim uchun, kechki guruh kerak" /></label>
      </div>
      <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.hp} onChange={set('hp')} name="website_url" />
      <button className="btn" disabled={st.busy}>{st.busy ? 'Yuborilmoqda...' : 'Ariza yuborish'}</button>
      {st.err ? <div className="formmsg err" role="alert">{st.err}</div> : null}
      <p className="hint">Telefon raqamingiz faqat shu ariza bo'yicha bog'lanish uchun ishlatiladi.</p>
    </form>
  );
}
