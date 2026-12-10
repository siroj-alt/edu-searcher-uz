'use client';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useMe } from '../lib/auth';

export const FIRST_KEY = 'es-first-auth-v1';

// Birinchi tashrifda (hisobga kirilmagan bo'lsa) kirish / ro'yxatdan o'tish sahifasi ochiladi.
// Bir marta: keyin "Mehmon sifatida davom etish" bilan istalgan sahifani ko'rish mumkin.
// Qidiruv tizimlari robotlari yo'naltirilmaydi — sahifalar Google'da avvalgidek ko'rinadi.
const SKIP = /^\/(kirish|kabinet|auth|api|markaz-kabineti|markaz-royxat|oqituvchi|boshqaruv|hisobni-ochirish|maxfiylik|foydalanish-shartlari|kirish-nazorati|sertifikat|offline)(\/|$)/;
const BOT = /bot|crawl|spider|slurp|lighthouse|headless|facebookexternalhit|mediapartners|pagespeed|whatsapp/i;

export default function FirstVisit() {
  const me = useMe();
  const path = usePathname() || '/';
  const router = useRouter();
  useEffect(() => {
    if (me !== null) return; // undefined — tekshirilmoqda; obyekt — kirgan
    try {
      if (localStorage.getItem(FIRST_KEY)) return;
      if (SKIP.test(path) || BOT.test(navigator.userAgent || '') || navigator.webdriver) return;
      const q = new URLSearchParams(window.location.search);
      if (q.has('ref') || q.has('noauth')) return; // taklif havolasi kirish sahifasining o'zida ishlaydi
      localStorage.setItem(FIRST_KEY, '1');
      const next = path + (window.location.search || '');
      router.replace('/kirish' + (next !== '/' ? '?next=' + encodeURIComponent(next) : ''));
    } catch { /* localStorage yo'q (maxfiy rejim) — jim */ }
  }, [me, path, router]);
  return null;
}
