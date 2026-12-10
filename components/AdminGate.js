'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../lib/supabase';

export const ADMIN = '/boshqaruv-__ADMIN_SLUG__';

// Faqat admin rolidagi foydalanuvchiga ichki sahifani ko'rsatadi
export default function AdminGate({ children }) {
  const [st, setSt] = useState('loading');
  useEffect(() => {
    let live = true;
    const check = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { if (live) setSt('out'); return; }
      const { data } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
      if (live) setSt(data?.role === 'admin' ? 'ok' : 'denied');
    };
    check();
    const { data: sub } = supabase.auth.onAuthStateChange(() => check());
    return () => { live = false; sub?.subscription?.unsubscribe(); };
  }, []);
  if (st === 'loading') return <div className="wrap page"><div className="card muted">Tekshirilmoqda...</div></div>;
  if (st !== 'ok') {
    return (
      <div className="wrap page">
        <div className="card">
          <b>{st === 'denied' ? "Bu bo'lim faqat administrator uchun." : 'Avval tizimga kiring.'}</b>
          <p className="muted" style={{ marginTop: 6 }}><Link className="ok" href={ADMIN}>Boshqaruv paneliga o'tish</Link></p>
        </div>
      </div>
    );
  }
  return children;
}

export const fmtDT = (d) => {
  const t = new Date(d);
  if (isNaN(t)) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${p(t.getDate())}.${p(t.getMonth() + 1)}.${t.getFullYear()} ${p(t.getHours())}:${p(t.getMinutes())}`;
};
