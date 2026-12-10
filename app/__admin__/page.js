'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import AdminPanel from '../../components/AdminPanel';

export default function Boshqaruv() {
  const [state, setState] = useState('loading');
  const [me, setMe] = useState(null);
  const [mode, setMode] = useState('login');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function check() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return setState('out');
    const { data: p } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
    if (p?.role !== 'admin') { await supabase.auth.signOut(); setMsg("Bu hisob admin emas."); return setState('out'); }
    setMe(session.user.id); setState('admin');
  }

  useEffect(() => { check(); }, []);

  async function login(e) {
    e.preventDefault(); setMsg(''); setBusy(true);
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
    setBusy(false);
    if (error) return setMsg("Email yoki parol noto'g'ri");
    check();
  }

  async function createFirst(e) {
    e.preventDefault(); setMsg('');
    const f = Object.fromEntries(new FormData(e.currentTarget));
    if (f.password !== f.password2) return setMsg('Parollar bir xil emas');
    setBusy(true);
    const { error } = await supabase.rpc('create_admin', { p_email: f.email, p_password: f.password, p_code: f.code.trim() });
    if (error) { setBusy(false); return setMsg(error.message); }
    const r = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
    setBusy(false);
    if (r.error) return setMsg('Admin yaratildi. Endi Kirish bo\'limidan kiring.');
    check();
  }

  async function logout() { await supabase.auth.signOut(); setMe(null); setState('out'); }

  if (state === 'loading') return <div className="wrap page"><p className="muted" style={{ textAlign: 'center' }}>Yuklanmoqda...</p></div>;
  if (state === 'admin') return <AdminPanel me={me} onLogout={logout} />;

  return (
    <div className="wrap page">
      <div className="auth">
        <div className="lock" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg></div>
        <h2 style={{ textAlign: 'center', marginBottom: 18 }}>Boshqaruv paneli</h2>
        <div className="tabs" style={{ justifyContent: 'center' }}>
          <button className={`tab ${mode === 'login' ? 'on' : ''}`} onClick={() => { setMode('login'); setMsg(''); }}>Kirish</button>
          <button className={`tab ${mode === 'create' ? 'on' : ''}`} onClick={() => { setMode('create'); setMsg(''); }}>Admin yaratish</button>
        </div>
        {mode === 'login' ? (
          <form className="card stack" onSubmit={login}>
            <label>Email<input name="email" type="email" autoComplete="username" required /></label>
            <label>Parol<input name="password" type="password" autoComplete="current-password" required /></label>
            <button className="btn" disabled={busy}>{busy ? 'Kirilmoqda...' : 'Kirish'}</button>
            {msg && <p className="err">{msg}</p>}
          </form>
        ) : (
          <form className="card stack" onSubmit={createFirst}>
            <p className="muted">Admin yaratish uchun maxfiy kod kerak.</p>
            <label>Email<input name="email" type="email" autoComplete="username" required /></label>
            <label>Parol (kamida 8 belgi)<input name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
            <label>Parolni takrorlang<input name="password2" type="password" minLength={8} autoComplete="new-password" required /></label>
            <label>Maxfiy kod<input name="code" autoComplete="off" required /></label>
            <button className="btn" disabled={busy}>{busy ? 'Yaratilmoqda...' : 'Admin yaratish'}</button>
            {msg && <p className="err">{msg}</p>}
          </form>
        )}
      </div>
    </div>
  );
}
