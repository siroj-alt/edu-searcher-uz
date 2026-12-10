'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMe, refreshMe, signIn, signUp, signOut, homeFor, normLogin, LOGIN_RE, validPhone } from '../lib/auth';
import OAuthButtons from './OAuthButtons';
import { AccountTypePicker } from './cabinet/Extras';
import { FIRST_KEY } from './FirstVisit';

const I = {
  user: <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" /></svg>,
  phone: <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6.6 3.5h2.6l1.5 4-2 1.3a11 11 0 0 0 6.5 6.5l1.3-2 4 1.5v2.6a2 2 0 0 1-2.1 2A16.5 16.5 0 0 1 4.6 5.6a2 2 0 0 1 2-2.1Z" /></svg>,
  at: <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3.6" /><path d="M15.6 12v1.4a2.6 2.6 0 0 0 5.2 0V12a8.8 8.8 0 1 0-3.4 7" /></svg>,
  lock: <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /><circle cx="12" cy="15.5" r="1.2" fill="currentColor" /></svg>,
  gift: <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="8" width="17" height="12" rx="2" /><path d="M12 8v12M3.5 12h17M12 8c-1.5-3-5-4-5-1.5S12 8 12 8Zm0 0c1.5-3 5-4 5-1.5S12 8 12 8Z" /></svg>,
  eye: <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></svg>,
  eyeOff: <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /><path d="M4 20 20 4" /></svg>,
  arrow: <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>,
  pin: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></svg>,
  cmp: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M8 4v16M16 4v16M3 9h5M16 15h5" /></svg>,
  bars: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>
};

function Logo({ size = 92 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 940 940" role="img" aria-label="EduSearcher">
      <defs><linearGradient id="au-lg" x1="0" y1="0" x2="940" y2="940" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#3BE2A6" /><stop offset="1" stopColor="#0E9169" /></linearGradient></defs>
      <rect width="940" height="940" rx="216" fill="url(#au-lg)" />
      <circle cx="407" cy="540" r="183.5" fill="none" stroke="#fff" strokeWidth="65" />
      <path d="M560 686L709 828" stroke="#fff" strokeWidth="86" strokeLinecap="round" />
      <path d="M287 329L407 374L527 329V388Q407 460 287 388Z" fill="#fff" />
      <path d="M407 149L680 253L407 355L134 253Z" fill="#fff" />
      <path d="M682.5 250V395" stroke="#fff" strokeWidth="17" strokeLinecap="round" />
      <circle cx="682.5" cy="417" r="28.5" fill="#fff" />
    </svg>
  );
}

function Fld({ icon, children, right }) {
  return (
    <label className={'au-f' + (right ? ' has-r' : '')}>
      <span className="au-fi">{icon}</span>
      {children}
      {right}
    </label>
  );
}

// Kirish va ro'yxatdan o'tish (login + parol) — yangi "bo'rtma" dizayn
export default function AuthBox({ next = '', defaultMode = 'login', title = '', subtitle = '' }) {
  const router = useRouter();
  const me = useMe();
  const [mode, setMode] = useState(defaultMode);
  const [f, setF] = useState({ login: '', password: '', full_name: '', phone: '+998 ', ref: '' });
  const [acct, setAcct] = useState('student');
  // Taklif havolasi: /kirish?ref=KOD; ro'yxatdan o'tish: /kirish?r=1
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      const r = q.get('ref');
      if (r) { setF((x) => ({ ...x, ref: r.slice(0, 12).toUpperCase() })); setMode('register'); }
      else if (q.get('r') === '1') setMode('register');
      // Kirish sahifasini bir marta ko'rdi — birinchi tashrif yo'naltirishi qaytib chiqmaydi
      localStorage.setItem(FIRST_KEY, '1');
    } catch { /* jim */ }
  }, []);
  const [show, setShow] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [st, setSt] = useState({ busy: false, err: '' });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const fail = (err) => setSt({ busy: false, err });
  const safeNext = next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/kirish') ? next : '';
  const dest = (m) => safeNext || homeFor(m);
  const switchTo = (m) => { setMode(m); setSt({ busy: false, err: '' }); setForgot(false); };

  async function submit(e) {
    e.preventDefault();
    const reg = mode === 'register';
    const login = (f.login.trim() || (reg ? f.phone : '')).trim();
    if (reg && f.full_name.trim().length < 2) return fail('Ism familiyangizni kiriting.');
    if (reg && !validPhone(f.phone)) return fail("Telefon raqamini to'liq kiriting, masalan: +998 90 123 45 67");
    if (!login) return fail('Login yoki telefon raqamini kiriting.');
    if (reg && !LOGIN_RE.test(normLogin(login))) return fail("Login 3–30 ta lotin harfi yoki raqamdan iborat bo'lsin. Bo'sh qoldirsangiz, telefon raqamingiz login bo'ladi.");
    if (f.password.length < 6) return fail("Parol kamida 6 belgidan iborat bo'lsin.");
    setSt({ busy: true, err: '' });
    const err = reg
      ? await signUp({ login, password: f.password, full_name: f.full_name.trim(), phone: f.phone.trim(), accountType: acct, ref: f.ref })
      : await signIn(login, f.password);
    if (err) return fail(err);
    const m = await refreshMe();
    router.replace(dest(m));
  }

  const reg = mode === 'register';

  const brand = (
    <section className="au-brand">
      <div className="au-logo"><Logo /></div>
      <h1>O'zbekistondagi o'quv markazlari — bitta joyda</h1>
      <p>Saqlangan markazlar, arizalar, kurslar va to'lovlar sayt va ilovada bir xil — bitta hisob bilan.</p>
      <div className="au-feats">
        <span>{I.pin}Xaritada qidirish</span>
        <span>{I.cmp}Solishtirish</span>
        <span>{I.bars}Daraja testi</span>
      </div>
      <p className="au-moto">IZLANG • SOLISHTIRING • O'QING</p>
    </section>
  );

  if (me) {
    return (
      <div className="au">
        {brand}
        <section className="au-card au-done">
          <h2>Siz kabinetga kirgansiz{me.full_name ? `, ${me.full_name}` : ''}.</h2>
          <Link className="au-go" href={dest(me)}>Kabinetga o'tish<i>{I.arrow}</i></Link>
          <button type="button" className="au-ghost" onClick={() => signOut()}>Chiqish</button>
        </section>
      </div>
    );
  }

  return (
    <div className="au">
      {brand}
      <section className="au-card" aria-label={reg ? "Ro'yxatdan o'tish" : 'Kirish'}>
        <div className="au-seg" role="tablist" aria-label="Kirish yoki ro'yxatdan o'tish">
          <button type="button" role="tab" aria-selected={!reg} className={!reg ? 'on' : ''} onClick={() => switchTo('login')}>Kirish</button>
          <button type="button" role="tab" aria-selected={reg} className={reg ? 'on' : ''} onClick={() => switchTo('register')}>Ro'yxatdan o'tish</button>
        </div>

        <h2>{title || (reg ? 'Hisob yarating' : 'Xush kelibsiz')}</h2>
        <p className="au-sub">{subtitle || (reg ? "Bir daqiqada ro'yxatdan o'ting: markazlarni saqlang, ariza bering va to'lovlarni kuzating." : 'Davom etish uchun hisobingizga kiring.')}</p>

        <form className="au-form" onSubmit={submit} noValidate>
          {reg ? (
            <>
              <div className="au-who">
                <b>Hisob kim uchun?</b>
                <AccountTypePicker value={acct} onChange={setAcct} />
              </div>
              <Fld icon={I.user}><input value={f.full_name} onChange={set('full_name')} maxLength={80} autoComplete="name" aria-label="Ism familiya" placeholder={acct === 'parent' ? 'Ism familiyangiz (ota-ona)' : 'Ism familiya'} /></Fld>
              <Fld icon={I.phone}><input value={f.phone} onChange={set('phone')} maxLength={20} inputMode="tel" autoComplete="tel" aria-label="Telefon raqam" placeholder="+998 90 123 45 67" /></Fld>
            </>
          ) : null}
          <Fld icon={reg ? I.at : I.user}>
            <input value={f.login} onChange={set('login')} maxLength={60} autoCapitalize="none" autoCorrect="off" autoComplete="username"
              aria-label={reg ? 'Login (ixtiyoriy)' : 'Login yoki telefon raqam'} placeholder={reg ? "Login (ixtiyoriy) — bo'sh qolsa, telefon raqam" : 'Login yoki telefon raqam'} />
          </Fld>
          <Fld icon={I.lock} right={
            <button type="button" className="au-eye" onClick={() => setShow(!show)} aria-label={show ? 'Parolni yashirish' : "Parolni ko'rsatish"} aria-pressed={show}>{show ? I.eye : I.eyeOff}</button>
          }>
            <input value={f.password} onChange={set('password')} type={show ? 'text' : 'password'} maxLength={72} autoComplete={reg ? 'new-password' : 'current-password'}
              aria-label={reg ? 'Parol (kamida 6 belgi)' : 'Parol'} placeholder={reg ? 'Parol (kamida 6 belgi)' : 'Parol'} />
          </Fld>
          {reg ? (
            <Fld icon={I.gift}><input value={f.ref} onChange={(e) => setF((x) => ({ ...x, ref: e.target.value.toUpperCase() }))} maxLength={12} autoCapitalize="characters" aria-label="Taklif kodi (ixtiyoriy)" placeholder="Taklif kodi (ixtiyoriy)" /></Fld>
          ) : (
            <div className="au-row">
              <Link href="/markaz-royxat">O'quv markazimisiz?</Link>
              <button type="button" className="au-link" onClick={() => setForgot(!forgot)} aria-expanded={forgot}>Parolni unutdingizmi?</button>
            </div>
          )}
          {forgot && !reg ? <div className="formmsg" role="note">Parolni unutgan bo'lsangiz, sayt ma'muriyatiga murojaat qiling (Telegram: <a href="https://t.me/edusearcherbot">@edusearcherbot</a>) — parolingiz yangilab beriladi.</div> : null}
          {reg ? <p className="au-terms">Davom etib, <Link href="/foydalanish-shartlari">foydalanish shartlari</Link>ga rozilik bildirasiz. Bu forma o'quvchilar va ota-onalar uchun — markazlar <Link href="/markaz-royxat">bu yerda</Link> ro'yxatdan o'tadi.</p> : null}
          {st.err ? <div className="formmsg err" role="alert">{st.err}</div> : null}
          <button className="au-go" disabled={st.busy}>{st.busy ? 'Kutib turing...' : reg ? "Ro'yxatdan o'tish" : 'Kirish'}<i>{I.arrow}</i></button>
        </form>

        <OAuthButtons next={next} label={reg ? "ro'yxatdan o'tish" : 'kirish'} after />
        <Link className="au-skip" href={safeNext || '/'}>Mehmon sifatida davom etish</Link>
      </section>
    </div>
  );
}
