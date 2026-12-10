'use client';

// Yorug' / qorong'u rejim tugmasi. Tanlov localStorage'da saqlanadi; tanlanmagan bo'lsa telefon/kompyuter sozlamasiga mos tushadi.
import { useEffect, useRef, useState } from 'react';
import { PALETTES } from '../lib/theme';
import PalettePicker from './PalettePicker';

export function applyTheme(t) {
  const root = document.documentElement;
  root.dataset.theme = t;
  const p = PALETTES.find((x) => x[0] === (root.dataset.palette || 'yalpiz')) || PALETTES[0];
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', t === 'dark' ? p[5] : p[4]));
  try { window.dispatchEvent(new CustomEvent('es-theme', { detail: t })); } catch {}
}

// Sarlavhadagi "Ko'rinish" tugmasi: yorug'/qorong'u rejim va rang mavzusi oynasi.
export default function ThemeToggle() {
  const [open, setOpen] = useState(false);
  const [ru, setRu] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    setRu(document.documentElement.lang === 'ru');
    const out = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', out);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="thmwrap" ref={box}>
      <button type="button" className="thm" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="dialog" aria-label="Ko'rinish: rejim va rang mavzusi" title="Ko'rinish">
        <svg className="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>
        <svg className="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      </button>
      {open ? (
        <div className="thmpop glass" role="dialog" aria-label="Ko'rinish">
          <b>{ru ? 'Внешний вид' : "Ko'rinish"}</b>
          <PalettePicker ru={ru} />
        </div>
      ) : null}
    </div>
  );
}
