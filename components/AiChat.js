'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { fmtSum } from '../lib/auth';

const STARTERS = [
  "Ingliz tilini noldan o'rganmoqchiman, Toshkentda oyiga 500 ming so'mgacha",
  'IELTS 7 ball olish uchun qaysi markaz yaxshi?',
  "Dasturlashni qayerdan boshlasam bo'ladi?",
  "9 yoshli bolam uchun matematika kursi kerak",
  'Kurs tanlashda nimalarga e\'tibor berish kerak?'
];
const REASON = { budget: 'Byudjetingizga mos', near: 'Sizga yaqin', rating: 'Yuqori reyting', verified: 'Tasdiqlangan markaz', discount: 'Ilova orqali chegirma', seats: "Bo'sh joy bor" };
const KEY = 'es-ai-chat';

// **qalin** va "- " ro'yxatini xavfsiz (HTML qo'ymasdan) ko'rsatadi
function Inline({ text }) {
  return text.split(/\*\*(.+?)\*\*/g).map((p, i) => (i % 2 ? <b key={i}>{p}</b> : p));
}
function Rich({ text }) {
  const blocks = [];
  let list = null;
  for (const raw of String(text).split('\n')) {
    const line = raw.trim();
    const li = line.match(/^[-•*]\s+(.*)$/);
    if (li) { if (!list) { list = []; blocks.push({ ul: list }); } list.push(li[1]); continue; }
    list = null;
    if (line) blocks.push({ p: line });
  }
  return blocks.map((b, i) => (b.ul
    ? <ul key={i}>{b.ul.map((t, j) => <li key={j}><Inline text={t} /></li>)}</ul>
    : <p key={i}><Inline text={b.p} /></p>));
}

const Spark = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" />
  </svg>
);

function Cards({ list }) {
  if (!list?.length) return null;
  return (
    <div className="aic-cards">
      {list.map((x) => (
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
    </div>
  );
}

export default function AiChat() {
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [pos, setPos] = useState(null); // null | {lat,lng} | false (ruxsat berilmadi)
  const log = useRef(null);
  const ta = useRef(null);

  useEffect(() => { try { const s = JSON.parse(sessionStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) setMsgs(s); } catch {} }, []);
  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-20))); } catch {} }, [msgs]);
  useEffect(() => { const el = log.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); }, [msgs, busy]);
  useEffect(() => { const el = ta.current; if (el) { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 140) + 'px'; } }, [input]);

  const send = useCallback(async (text) => {
    const t = String(text ?? input).trim();
    if (!t || busy) return;
    const next = [...msgs, { role: 'user', content: t }];
    setMsgs(next); setInput(''); setBusy(true); setErr('');
    try {
      const r = await fetch('/api/ai', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.map(({ role, content }) => ({ role, content })), pos: pos || undefined })
      });
      if (r.status === 429) throw new Error('rate');
      const d = await r.json().catch(() => null);
      if (!r.ok || !d?.reply) throw new Error('fail');
      setMsgs([...next, { role: 'assistant', content: d.reply, centers: d.centers || [], mode: d.mode }]);
    } catch (e) {
      setErr(e.message === 'rate' ? "So'rovlar juda ko'p. Birozdan so'ng qayta urinib ko'ring." : "Javob olib bo'lmadi. Internetni tekshirib, qayta yuboring.");
    }
    setBusy(false);
  }, [input, busy, msgs, pos]);

  function locate() {
    if (!navigator.geolocation) return setPos(false);
    navigator.geolocation.getCurrentPosition((p) => setPos({ lat: p.coords.latitude, lng: p.coords.longitude }), () => setPos(false), { timeout: 8000 });
  }
  const reset = () => { setMsgs([]); setErr(''); try { sessionStorage.removeItem(KEY); } catch {} };
  const onKey = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };

  return (
    <div className="aic">
      <section className="card aic-box" aria-label="AI maslahatchi suhbati">
        <div className="aic-log" ref={log} role="log" aria-live="polite">
          <div className="aic-m a">
            <span className="aic-av">{Spark}</span>
            <div className="aic-b">
              <p>Salom! Men EduSearcher AI maslahatchisiman. Nimani o'rganmoqchisiz, darajangiz, oylik byudjetingiz va viloyatingizni yozing, mos kurslarni tanlab beraman. Kurs tanlash bo'yicha savollarga ham javob beraman.</p>
            </div>
          </div>
          {msgs.map((m, i) => (m.role === 'user' ? (
            <div key={i} className="aic-m u"><div className="aic-b"><p>{m.content}</p></div></div>
          ) : (
            <div key={i} className="aic-m a">
              <span className="aic-av">{Spark}</span>
              <div className="aic-body">
                <div className="aic-b"><Rich text={m.content} /></div>
                <Cards list={m.centers} />
                {m.mode === 'search' ? <span className="aic-mode">Hozir tezkor qidiruv rejimi: savolingizdagi yo'nalish, daraja, byudjet va viloyat bo'yicha qidirildi.</span> : null}
              </div>
            </div>
          )))}
          {busy ? (
            <div className="aic-m a"><span className="aic-av">{Spark}</span><div className="aic-b"><span className="aic-dots" aria-label="Javob yozilmoqda"><i /><i /><i /></span></div></div>
          ) : null}
          {err ? <div className="formmsg err" role="alert">{err}</div> : null}
        </div>

        {!msgs.length ? (
          <div className="aic-start">
            <b>Masalan, so'rang:</b>
            <div className="chips">{STARTERS.map((s) => <button key={s} type="button" onClick={() => send(s)} disabled={busy}>{s}</button>)}</div>
          </div>
        ) : null}

        <div className="aic-tools">
          <button type="button" className="btn ghost sm" onClick={locate}>{pos ? 'Joylashuv ulandi ✓' : pos === false ? 'Joylashuvga ruxsat berilmadi' : 'Joylashuvimni ulashish'}</button>
          {msgs.length ? <button type="button" className="btn ghost sm" onClick={reset}>Yangi suhbat</button> : null}
        </div>
        <form className="aic-form" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <textarea ref={ta} rows={1} value={input} maxLength={600} onChange={(e) => setInput(e.target.value)} onKeyDown={onKey} placeholder="Savolingizni yozing..." aria-label="Savolingiz" />
          <button className="aic-send" disabled={busy || !input.trim()} aria-label="Yuborish">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
        </form>
      </section>
      <p className="aic-note">Beta versiya: AI adashishi mumkin. Narx, jadval va bo'sh o'rinlarni qabul qilishdan oldin markazdan tekshiring. Suhbat ma'lumotlari hisobingizga bog'lanmaydi.</p>
    </div>
  );
}
