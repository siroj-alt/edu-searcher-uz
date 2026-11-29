'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { rpcMsg, fmtSum } from '../../lib/auth';
import { cardCode, cardPayload } from '../../lib/sha256';
import QR from '../pro/QR';
import { cardNoFmt, dmy, isoDow, payLabel, payTone, WD } from '../pro/util';

// ===== ID karta (saytda ham ochiladi: kompyuter yoki telefon brauzerida) =====
export function IdCardTab() {
  const [d, setD] = useState(undefined);
  const [sel, setSel] = useState(null);
  const [mode, setMode] = useState('qr');
  const [now, setNow] = useState(Date.now());
  const [hist, setHist] = useState([]);
  const [msg, setMsg] = useState('');
  const load = useCallback(() => {
    supabase.rpc('my_card').then(({ data, error }) => { if (error) { setMsg(rpcMsg(error)); setD(null); } else { setD(data); setSel((s) => s || data?.items?.[0]?.enrollment_id || null); } });
    supabase.rpc('my_card_entries', { p_limit: 20 }).then(({ data }) => setHist(Array.isArray(data) ? data : []));
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  async function act(action, on) {
    const { data, error } = await supabase.rpc('card_action', { p_action: action, p_on: on ?? null });
    if (error) return setMsg(rpcMsg(error));
    setD(data); setMsg(action === 'block' ? 'Karta bloklandi.' : action === 'reissue' ? 'Karta qayta chiqarildi — eski kodlar endi ishlamaydi.' : 'Saqlandi.');
  }

  if (d === undefined) return <div className="card muted">Yuklanmoqda...</div>;
  if (!d?.card) {
    return (
      <div className="card empty-state">
        <h2 className="h2">ID kartangiz hali yo'q</h2>
        <p className="muted">{d?.pending ? "Markaz birinchi to'lovingizni tasdiqlagach, karta shu yerda va ilovada paydo bo'ladi." : "Kursga yozilib, birinchi oy to'lovini qilganingizdan so'ng EduSearcher ID karta beriladi. U bilan o'quv markaziga kirasiz va davomat o'zi belgilanadi."}</p>
        {msg ? <div className="formmsg err">{msg}</div> : null}
      </div>
    );
  }
  const k = d.card;
  const item = d.items.find((x) => x.enrollment_id === sel) || d.items[0];
  const closed = item?.pay?.state === 'debt' && item.block_debt;
  const sec = 30 - Math.floor((now / 1000) % 30);
  const code = cardCode(k.secret, now);
  return (
    <div className="idc-wrap">
      <section className="idc" aria-label="EduSearcher ID karta">
        <div className="idc-top">
          <b>EduSearcher ID</b>
          <span className={'idc-pill ' + (k.blocked ? 'bad' : payTone(item?.pay))}><i aria-hidden="true" />{k.blocked ? 'Bloklangan' : payLabel(item?.pay, item?.block_debt)}</span>
        </div>
        <div className="idc-who">
          <span className="idc-av" aria-hidden="true">{String(k.name || 'U').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}</span>
          <div><b>{k.name}</b><span>{cardNoFmt(k.no)}</span></div>
        </div>
        {d.items.length > 1 ? (
          <div className="idc-centers" role="radiogroup" aria-label="Qaysi markazga kiryapsiz">
            {d.items.map((x) => (
              <button key={x.enrollment_id} type="button" role="radio" aria-checked={x.enrollment_id === item.enrollment_id} onClick={() => setSel(x.enrollment_id)}>
                <b>{x.center_name}</b><span>{x.course}{x.group ? ` · ${x.group}` : ''}</span>
              </button>
            ))}
          </div>
        ) : null}
        <div className="idc-code">
          {k.blocked ? (
            <div className="idc-msg"><b>Karta bloklangan</b><p>Qayta chiqaring — yangi kod bilan ishlaydi.</p><button type="button" className="btn sm" onClick={() => act('reissue')}>Qayta chiqarish</button></div>
          ) : closed ? (
            <div className="idc-msg bad"><b>Kirish yopiq</b><p>To'lov qilinmagan: {fmtSum(item.pay.debt)}. «To'lovlar» bo'limida to'lovni belgilang.</p></div>
          ) : mode === 'qr' ? (
            <QR value={cardPayload(k.no, k.secret, now)} size={232} quiet={3} label="Kirish uchun QR kod" />
          ) : (
            <div className="idc-off"><span>Internet bo'lmasa, administratorga ayting</span><b>{code.slice(0, 3)} {code.slice(3)}</b></div>
          )}
          {!k.blocked && !closed ? <p className="idc-timer" aria-live="off">Yangi kod <b>{mode === 'qr' ? sec : 60 - Math.floor((now / 1000) % 60)}</b> soniyadan keyin</p> : null}
        </div>
        {!k.blocked && !closed ? (
          <div className="idc-seg" role="group" aria-label="Kirish usuli">
            <button type="button" aria-pressed={mode === 'qr'} onClick={() => setMode('qr')}>QR kod</button>
            <button type="button" aria-pressed={mode === 'code'} onClick={() => setMode('code')}>Oflayn kod</button>
          </div>
        ) : null}
        {item ? (
          <div className="idc-info">
            <div><span>Guruh</span><b>{item.group || '—'}</b></div>
            <div><span>Bugungi dars</span><b>{item.lesson ? `${item.lesson.starts}${item.lesson.room ? ', ' + item.lesson.room : ''}` : '—'}</b></div>
            <div><span>To'lov</span><b>{item.pay?.paid_until ? dmy(item.pay.paid_until) + ' gacha' : payLabel(item.pay, item.block_debt)}</b></div>
          </div>
        ) : null}
      </section>

      <div className="stack">
        <div className="card stack" style={{ marginBottom: 0 }}>
          <b>Karta sozlamalari</b>
          <label className="chk"><input type="checkbox" checked={k.notify} onChange={(e) => act('notify', e.target.checked)} /> Har kirishda menga xabar yuborilsin</label>
          <label className="chk"><input type="checkbox" checked={k.parent_notify} onChange={(e) => act('parent_notify', e.target.checked)} /> Kirish va kechikish haqida ota-onamga xabar borsin</label>
          <div className="row-btns">
            <button type="button" className="btn ghost sm" onClick={() => { if (window.confirm("Kartani qayta chiqarasizmi? Eski QR va kodlar ishlamay qoladi.")) act('reissue'); }}>Qayta chiqarish</button>
            {!k.blocked ? <button type="button" className="btn danger sm" onClick={() => { if (window.confirm("Kartani bloklaysizmi? Karta bilan hech qayerga kirib bo'lmaydi.")) act('block'); }}>Telefon yo'qoldi — bloklash</button> : null}
          </div>
          {msg ? <div className="formmsg ok">{msg}</div> : null}
        </div>
        <div className="card stack" style={{ marginBottom: 0 }}>
          <b>Kirish tarixi</b>
          {!hist.length ? <p className="muted">Hali kirishlar yo'q.</p> : (
            <ul className="cx-certs">
              {hist.map((h, i) => (
                <li key={i}><div><b>{h.center}</b><span className="muted">{h.status === 'in' ? 'Keldi' : h.status === 'late' ? `Kechikdi ${h.late_min || ''} daq.` : `Rad etildi${h.reason ? ': ' + h.reason : ''}`}</span></div><span className="muted">{dmy(h.at)} {new Date(h.at).toTimeString().slice(0, 5)}</span></li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

// ===== Dars jadvali =====
export function ScheduleTab() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { supabase.rpc('my_schedule').then(({ data, error }) => (error ? setErr(rpcMsg(error)) : setD(data))); }, []);
  if (err) return <div className="formmsg err">{err}</div>;
  if (!d) return <div className="card muted">Yuklanmoqda...</div>;
  if (!d.lessons.length) return <div className="card empty-state"><h2 className="h2">Jadval hali yo'q</h2><p className="muted">Markaz guruhingiz jadvalini kiritgach, shu yerda va ilovada chiqadi. Ilovada darsdan 1 soat oldin eslatma ham keladi.</p></div>;
  const today = isoDow();
  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => ((today - 1 + i) % 7) + 1);
  return (
    <div className="stack">
      {days.map((w) => {
        const list = d.lessons.filter((l) => l.weekday === w);
        if (!list.length) return null;
        return (
          <div key={w}>
            <div className="sec" style={{ margin: '10px 0 8px' }}><h2 style={{ fontSize: 18 }}>{WD[w]}{w === today ? ' · bugun' : ''}</h2><i /></div>
            <div className="grid2">
              {list.map((l) => {
                const off = (w - today + 7) % 7;
                const date = new Date(Date.now() + off * 864e5).toISOString().slice(0, 10);
                const cx = d.changes.find((x) => x.schedule_id === l.id && x.date === date && x.kind === 'cancel');
                return (
                  <div key={l.id + (l.child || '')} className="card crow" style={{ marginBottom: 0, opacity: cx ? 0.7 : 1 }}>
                    <div><b style={{ fontSize: 18, textDecoration: cx ? 'line-through' : 'none' }}>{l.starts}</b><div className="muted">{l.ends}</div></div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <b>{l.course || l.group}{l.child ? ` · ${l.child}` : ''}</b>
                      <div className="muted">{[l.center, l.room, l.teacher].filter(Boolean).join(' · ')}</div>
                      {cx ? <div className="formmsg err" style={{ margin: '4px 0 0' }}>Dars bekor qilindi{cx.note ? `: ${cx.note}` : ''}</div> : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ===== Sertifikatlar =====
export function CertificatesTab() {
  const [list, setList] = useState(null);
  useEffect(() => { supabase.rpc('my_certificates').then(({ data }) => setList(data || [])); }, []);
  if (!list) return <div className="card muted">Yuklanmoqda...</div>;
  if (!list.length) return <div className="card empty-state"><h2 className="h2">Sertifikat hali yo'q</h2><p className="muted">Kursni tugatganingizda markaz raqamli sertifikat beradi. U shu yerda saqlanadi va QR orqali tekshiriladi.</p></div>;
  return (
    <div className="grid2">
      {list.map((x) => {
        const url = `https://edusearcher.uz/sertifikat/${x.code}`;
        return (
          <article key={x.code} className="certc" style={x.revoked ? { opacity: 0.6 } : null}>
            <div className="certc-top"><span>SERTIFIKAT</span><span>{x.code}</span></div>
            <b className="certc-nm">{x.name}</b>
            <span>{x.course}{x.level ? ` · ${x.level}` : ''}{x.score ? ` · ${x.score}` : ''}</span>
            <span className="certc-m">{x.center} · {dmy(x.issued_on)}{x.revoked ? ' · bekor qilingan' : ''}</span>
            <div className="certc-b">
              <span className="certc-qr"><QR value={url} size={96} quiet={1} label="Sertifikatni tekshirish QR kodi" /></span>
              <Link className="btn sm" href={`/sertifikat/${x.code}`}>Ochish va ulashish</Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}

// ===== Kurs kartasi ostida: uy vazifalari va rivojlanish =====
export function EnrollMore({ e }) {
  const [open, setOpen] = useState('');
  return (
    <div style={{ marginTop: 10 }}>
      <div className="row-btns">
        <button type="button" className={'btn sm' + (open === 'hw' ? '' : ' ghost')} onClick={() => setOpen(open === 'hw' ? '' : 'hw')}>Uy vazifalari</button>
        <button type="button" className={'btn sm' + (open === 'pr' ? '' : ' ghost')} onClick={() => setOpen(open === 'pr' ? '' : 'pr')}>Rivojlanish</button>
      </div>
      {open === 'hw' ? <HomeworkInline e={e} /> : open === 'pr' ? <ProgressInline e={e} /> : null}
    </div>
  );
}

function HomeworkInline({ e }) {
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { supabase.rpc('my_homework', { p_enrollment: e.id }).then(({ data, error }) => (error ? setErr(rpcMsg(error)) : setList(data || []))); }, [e.id]);
  if (err) return <div className="formmsg err">{err}</div>;
  if (!list) return <p className="muted">Yuklanmoqda...</p>;
  if (!list.length) return <p className="muted" style={{ marginTop: 8 }}>Hozircha uy vazifasi yo'q.</p>;
  return <div className="stack" style={{ marginTop: 10 }}>{list.map((h) => <HwItem key={h.id} h={h} e={e} onDone={setList} />)}</div>;
}

function HwItem({ h, e, onDone }) {
  const [body, setBody] = useState(h.sub?.body || '');
  const [file, setFile] = useState(null);
  const [st, setSt] = useState({ busy: false, err: '' });
  const [open, setOpen] = useState(false);
  async function send(ev) {
    ev.preventDefault();
    if (!body.trim() && !file) return setSt({ busy: false, err: 'Javob yozing yoki rasm biriktiring.' });
    setSt({ busy: true, err: '' });
    let url = null;
    if (file) {
      if (file.size > 10 * 1024 * 1024) return setSt({ busy: false, err: "Fayl 10 MB dan oshmasin." });
      const { data: u } = await supabase.auth.getUser();
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
      const path = `${u?.user?.id}/${h.id}-${Date.now()}.${ext}`;
      const up = await supabase.storage.from('homework').upload(path, file, { contentType: file.type, upsert: false });
      if (up.error) return setSt({ busy: false, err: "Faylni yuklab bo'lmadi. Rasm yoki PDF tanlang." });
      url = supabase.storage.from('homework').getPublicUrl(path).data.publicUrl;
    }
    const { data, error } = await supabase.rpc('submit_homework', { p_homework: h.id, p_enrollment: e.id, p_body: body, p_file: url });
    if (error) return setSt({ busy: false, err: rpcMsg(error) });
    setSt({ busy: false, err: '' }); setOpen(false); onDone(data || []);
  }
  const late = h.due && new Date(h.due + 'T23:59:59') < new Date() && !h.sub;
  return (
    <div className="hwi">
      <div className="hwi-h">
        <b>{h.title}</b>
        {h.sub?.grade ? <span className="cx-pill ok">Baho: {h.sub.grade}</span> : h.sub ? <span className="cx-pill warn">Topshirildi</span> : late ? <span className="cx-pill bad">Muddati o'tdi</span> : null}
      </div>
      {h.due ? <span className="muted" style={{ fontSize: 13 }}>Muddat: {dmy(h.due)}</span> : null}
      {h.details ? <p style={{ fontSize: 14 }}>{h.details}</p> : null}
      {h.sub?.feedback ? <div className="formmsg ok">O'qituvchi: {h.sub.feedback}</div> : null}
      {h.sub?.file ? <a href={h.sub.file} target="_blank" rel="noopener noreferrer" className="lnk">Biriktirilgan fayl</a> : null}
      {!h.sub?.grade ? (open ? (
        <form className="stack" onSubmit={send}>
          <label>Javobingiz<textarea value={body} onChange={(ev) => setBody(ev.target.value)} maxLength={2000} rows={4} /></label>
          <label>Rasm yoki PDF (ixtiyoriy)<input type="file" accept="image/*,application/pdf" onChange={(ev) => setFile(ev.target.files?.[0] || null)} /></label>
          <div className="row-btns"><button className="btn sm" disabled={st.busy}>{st.busy ? 'Yuborilmoqda...' : h.sub ? 'Yangilash' : 'Topshirish'}</button><button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Bekor qilish</button></div>
          {st.err ? <div className="formmsg err">{st.err}</div> : null}
        </form>
      ) : <button type="button" className="btn ghost sm" onClick={() => setOpen(true)} style={{ alignSelf: 'flex-start' }}>{h.sub ? "Javobni o'zgartirish" : 'Javob topshirish'}</button>) : null}
    </div>
  );
}

const MON = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
function ProgressInline({ e }) {
  const [d, setD] = useState(null);
  useEffect(() => { supabase.rpc('my_progress', { p_enrollment: e.id }).then(({ data }) => setD(data)); }, [e.id]);
  if (!d) return <p className="muted">Yuklanmoqda...</p>;
  const tot = d.months.reduce((a, m) => a + m.lessons, 0), pr = d.months.reduce((a, m) => a + m.present, 0);
  const gs = d.months.filter((m) => m.grade != null);
  return (
    <div style={{ marginTop: 10 }}>
      <div className="cx-mini">
        <div><b>{tot ? Math.round((pr / tot) * 100) + '%' : '—'}</b><span>davomat (6 oy)</span></div>
        <div><b>{gs.length ? (gs.reduce((a, m) => a + Number(m.grade), 0) / gs.length).toFixed(1) : '—'}</b><span>o'rtacha baho</span></div>
        <div><b>{d.entries}</b><span>karta bilan kirish</span></div>
      </div>
      <div className="cx-chart" style={{ height: 150 }} role="img" aria-label="Oylar bo'yicha davomat">
        {d.months.map((m) => {
          const p = m.lessons ? Math.round((m.present / m.lessons) * 100) : 0;
          return (
            <div key={m.month} className="cx-cbar" title={`${p}% davomat${m.grade ? `, baho ${m.grade}` : ''}`}>
              <span className="v">{m.lessons ? p + '%' : ''}{m.grade ? ` · ${Number(m.grade).toFixed(1)}` : ''}</span>
              <i style={{ height: `${Math.max(2, p)}%`, background: p && p < 70 ? 'var(--warn)' : 'var(--accent)' }} />
              <span className="m">{MON[Number(String(m.month).slice(5, 7)) - 1]}</span>
            </div>
          );
        })}
      </div>
      {d.certificate ? <p style={{ marginTop: 8 }}>Sertifikat: <Link href={`/sertifikat/${d.certificate.code}`}>{d.certificate.code}</Link></p> : null}
    </div>
  );
}

// ===== Xodim bo'lsa: o'qituvchi va kirish nazorati sahifalariga havola =====
export function WorkLinks() {
  const [w, setW] = useState([]);
  useEffect(() => { supabase.rpc('my_work').then(({ data }) => setW((Array.isArray(data) ? data : []).filter((x) => x.role !== 'owner'))); }, []);
  if (!w.length) return null;
  const teach = w.some((x) => x.role === 'teacher');
  return (
    <div className="card note-card row" style={{ marginBottom: 12, justifyContent: 'space-between', flexWrap: 'wrap' }}>
      <div><b>Siz markaz xodimisiz</b><p className="muted" style={{ margin: 0 }}>{[...new Set(w.map((x) => x.center_name))].join(', ')}</p></div>
      <div className="row-btns">
        {teach ? <Link className="btn sm" href="/oqituvchi">O'qituvchi kabineti</Link> : null}
        <Link className="btn sm ghost" href="/kirish-nazorati">Kirish nazorati</Link>
      </div>
    </div>
  );
}
