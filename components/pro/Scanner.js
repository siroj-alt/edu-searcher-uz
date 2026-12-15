'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { rpcMsg, fmtSum } from '../../lib/auth';
import { cardNoFmt, todayIso } from './util';

// Kirish nazorati: kamera orqali QR (BarcodeDetector yoki jsQR — iPhone Safari'da ham ishlaydi) yoki 6 xonali kod, bugungi kirishlar jurnali
export default function Scanner({ centerId }) {
  const [res, setRes] = useState(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [cam, setCam] = useState('off'); // off | on | unsupported | denied | nocam
  const [log, setLog] = useState(null);
  const [date, setDate] = useState(todayIso());
  const video = useRef(null);
  const stream = useRef(null);
  const lock = useRef(false);

  const loadLog = useCallback(async () => {
    const { data } = await supabase.rpc('center_entries', { p_center: centerId, p_date: date });
    setLog(data || null);
  }, [centerId, date]);
  useEffect(() => { loadLog(); }, [loadLog]);

  const scan = useCallback(async (payload, manual) => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    const { data, error } = await supabase.rpc('center_scan', { p_center: centerId, p_payload: manual ? null : payload, p_code: manual ? payload : null });
    setBusy(false);
    setRes(error ? { status: 'error', reason: rpcMsg(error) } : data);
    try { navigator.vibrate?.(data?.ok ? 60 : [80, 60, 80]); } catch {}
    loadLog();
  }, [centerId, loadLog]);

  const loop = useRef(0);
  const fileIn = useRef(null);
  const stop = () => { loop.current++; stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setCam('off'); };
  useEffect(() => () => stop(), []);

  // QR dekoder: brauzerda BarcodeDetector bo'lsa shuni, bo'lmasa (iPhone Safari) jsQR ni ishlatadi
  const getDecoder = useCallback(async () => {
    if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
      try { const det = new window.BarcodeDetector({ formats: ['qr_code'] }); return async (src) => { const r = await det.detect(src); return r[0]?.rawValue || null; }; } catch {}
    }
    const mod = await import('jsqr');
    const jsQR = mod.default || mod;
    const cv = document.createElement('canvas');
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    return async (src) => {
      const w0 = src.videoWidth || src.naturalWidth || src.width, h0 = src.videoHeight || src.naturalHeight || src.height;
      if (!w0 || !h0) return null;
      const k = Math.min(1, 720 / Math.max(w0, h0));
      cv.width = Math.round(w0 * k); cv.height = Math.round(h0 * k);
      ctx.drawImage(src, 0, 0, cv.width, cv.height);
      const img = ctx.getImageData(0, 0, cv.width, cv.height);
      const r = jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' });
      return r?.data || null;
    };
  }, []);

  async function start() {
    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) { setCam('unsupported'); return; }
    let s;
    try {
      s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    } catch (e) { setCam(e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'denied' : 'nocam'); return; }
    let decode;
    try { decode = await getDecoder(); } catch { s.getTracks().forEach((t) => t.stop()); setCam('unsupported'); return; }
    stream.current = s; setCam('on');
    const id = ++loop.current;
    const tick = async () => {
      if (loop.current !== id || !stream.current) return;
      const v = video.current;
      if (v && v.readyState >= 2 && !lock.current) {
        try { const raw = await decode(v); if (raw && loop.current === id) await scan(raw, false); } catch {}
      }
      setTimeout(() => requestAnimationFrame(tick), 200);
    };
    requestAnimationFrame(tick);
  }
  // video elementi natija kartasi almashganda qayta yaratiladi — oqimni qayta ulaymiz
  useEffect(() => { if (cam === 'on' && !res && video.current && stream.current) { video.current.srcObject = stream.current; video.current.play().catch(() => {}); } }, [cam, res]);

  // Zaxira: kamera ochilmasa, QR rasmini suratga olib o'qish
  async function readPhoto(e) {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    try {
      const url = URL.createObjectURL(f);
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
      const decode = await getDecoder();
      const raw = await decode(img);
      URL.revokeObjectURL(url);
      if (raw) await scan(raw, false); else setRes({ status: 'error', reason: "QR kod topilmadi. Kodni aniqroq va yaqinroq suratga oling." });
    } catch { setRes({ status: 'error', reason: "Rasmni o'qib bo'lmadi. Qayta urinib ko'ring yoki kodni qo'lda kiriting." }); }
  }

  const next = () => { setRes(null); setCode(''); setTimeout(() => { lock.current = false; }, 300); };
  const tone = !res ? '' : ['in', 'repeat'].includes(res.status) ? 'ok' : res.status === 'late' ? 'warn' : 'bad';
  const head = !res ? '' : res.status === 'in' ? 'Kirish ruxsat etildi' : res.status === 'late' ? `Kechikdi: ${res.late_min} daqiqa` : res.status === 'repeat' ? 'Bugun allaqachon kirgan' : 'Kirish rad etildi';
  const st = log?.stats || {};

  return (
    <div className="cx-scan">
      <div className="cx-scan-main">
        {res ? (
          <div className={'card cx-res ' + tone} role="status" aria-live="assertive">
            <div className="cx-res-h"><b>{head}</b>{res.reason ? <span>{res.reason}</span> : res.at ? <span>Davomatga yozildi · {res.at}</span> : null}</div>
            {res.student ? (
              <div className="cx-res-b">
                <b className="nm">{res.student.name}</b>
                <span className="muted">{cardNoFmt(res.student.card_no)}</span>
                <span>{[res.student.course, res.student.group, res.student.lesson].filter(Boolean).join(' · ')}</span>
                {res.pay?.debt ? <span className={res.pay.state === 'debt' ? 'bad' : 'warn'}>To'lanmagan: {fmtSum(res.pay.debt)}</span> : null}
              </div>
            ) : null}
            <button type="button" className="btn" onClick={next} autoFocus>Keyingisi</button>
          </div>
        ) : (
          <div className="card cx-cam">
            {cam === 'on' ? <video ref={video} playsInline muted aria-label="Kamera" /> : (
              <div className="cx-cam-ph">
                <p>{cam === 'unsupported' ? "Bu brauzerda kameradan foydalanib bo'lmaydi. Saytni Safari yoki Chrome'da oching (Telegram/Instagram ichidagi brauzerda ishlamaydi) yoki rasm orqali o'qing, yoxud kodni qo'lda kiriting."
                  : cam === 'denied' ? "Kameraga ruxsat berilmadi. iPhone: manzil qatoridagi «aA» → «Veb-sayt sozlamalari» → Kamera → Ruxsat. Android: qulf belgisi → Ruxsatlar → Kamera. Keyin qayta urinib ko'ring."
                  : cam === 'nocam' ? "Kamera topilmadi yoki boshqa ilova band qilgan. Boshqa ilovalarni yoping va qayta urinib ko'ring."
                  : "O'quvchi ilovadagi ID kartasini ochib, QR kodni kameraga ko'rsatadi."}</p>
                {cam !== 'unsupported' ? <button type="button" className="btn" onClick={start}>{cam === 'off' ? 'Kamerani yoqish' : 'Qayta urinish'}</button> : null}
                {cam !== 'off' ? <button type="button" className="btn ghost" onClick={() => fileIn.current?.click()}>Rasm orqali o'qish</button> : null}
                <input ref={fileIn} type="file" accept="image/*" capture="environment" hidden onChange={readPhoto} />
              </div>
            )}
            {cam === 'on' ? <button type="button" className="btn ghost sm cx-cam-off" onClick={stop}>Kamerani o'chirish</button> : null}
          </div>
        )}
        {!res ? (
          <form className="card stack" onSubmit={(e) => { e.preventDefault(); if (code.length === 6) scan(code, true); }}>
            <b>Kod bilan kiritish</b>
            <p className="muted">Internet bo'lmasa, o'quvchi kartadagi «Oflayn kod»ni aytadi (kod har daqiqada yangilanadi).</p>
            <div className="row">
              <input inputMode="numeric" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" aria-label="6 xonali kod" style={{ fontSize: 22, letterSpacing: 4, maxWidth: 180 }} />
              <button className="btn" disabled={code.length !== 6 || busy}>Tekshirish</button>
            </div>
          </form>
        ) : null}
      </div>

      <section className="card cx-log">
        <div className="cx-ph">
          <h3>Kirishlar jurnali</h3>
          <input type="date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} aria-label="Sana" />
        </div>
        <div className="cx-mini"><div><b>{st.in || 0}</b><span>vaqtida</span></div><div><b>{st.late || 0}</b><span>kechikdi</span></div><div><b>{st.denied || 0}</b><span>rad etildi</span></div></div>
        {!log ? <p className="muted">Yuklanmoqda...</p> : !log.rows.length ? <p className="muted">Bu kunda kirish bo'lmagan.</p> : (
          <div className="cx-tablewrap">
            <table className="cx-table">
              <thead><tr><th>Vaqt</th><th>O'quvchi</th><th>Guruh</th><th>Holat</th></tr></thead>
              <tbody>
                {log.rows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.at}</td><td>{r.name}</td><td>{r.group || '—'}</td>
                    <td><span className={'cx-pill ' + (r.status === 'in' ? 'ok' : r.status === 'late' ? 'warn' : 'bad')}>{r.status === 'in' ? 'Keldi' : r.status === 'late' ? `Kechikdi ${r.late_min || ''} daq.` : 'Rad etildi'}</span>{r.method === 'code' ? <small className="muted"> · kod</small> : null}{r.reason ? <small className="muted"> · {r.reason}</small> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
