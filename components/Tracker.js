'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { track, contactKind } from '../lib/track';

const CENTER_RE = /^\/centers\/([0-9a-f-]{36})/i;
const isAdmin = (p) => p.startsWith('/boshqaruv');

export default function Tracker() {
  const path = usePathname() || '/';

  // sahifaga tashrif va markaz sahifasini ko'rish
  useEffect(() => {
    if (isAdmin(path)) return;
    track('site_visit');
    const m = path.match(CENTER_RE);
    if (m) track('view', m[1]);
  }, [path]);

  // markaz bilan bog'lanish: telefon, sayt, telegram, instagram, yo'l ko'rsatish
  useEffect(() => {
    const onClick = (e) => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || isAdmin(location.pathname)) return;
      const kind = contactKind(a.getAttribute('href'));
      if (!kind) return;
      const holder = a.closest('[data-center]');
      const m = location.pathname.match(CENTER_RE);
      const cid = holder ? holder.getAttribute('data-center') : m ? m[1] : null;
      if (cid) track(kind, cid);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return null;
}
