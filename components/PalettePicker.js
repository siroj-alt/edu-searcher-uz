'use client';
import { useEffect, useState } from 'react';
import { PALETTES, PALETTE_KEY, THEME_KEY } from '../lib/theme';
import { applyTheme } from './ThemeToggle';

// Ko'rinish sozlamasi: yorug'/qorong'u rejim va rang mavzusi. Tanlov brauzerda saqlanadi.
export default function PalettePicker({ ru = false }) {
  const [pal, setPal] = useState('yalpiz');
  const [mode, setMode] = useState('light');
  useEffect(() => {
    setPal(document.documentElement.dataset.palette || 'yalpiz');
    setMode(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  }, []);

  function pickPal(id) {
    const root = document.documentElement;
    root.classList.add('theme-anim');
    if (id === 'yalpiz') delete root.dataset.palette; else root.dataset.palette = id;
    try { localStorage.setItem(PALETTE_KEY, id); } catch {}
    setPal(id);
    applyTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
    setTimeout(() => root.classList.remove('theme-anim'), 400);
  }
  function pickMode(m) {
    const root = document.documentElement;
    root.classList.add('theme-anim');
    applyTheme(m);
    try { localStorage.setItem(THEME_KEY, m); } catch {}
    setMode(m);
    setTimeout(() => root.classList.remove('theme-anim'), 400);
  }

  return (
    <div className="stack">
      <div className="thmrow" role="group" aria-label={ru ? 'Режим' : 'Rejim'}>
        <button type="button" aria-pressed={mode === 'light'} onClick={() => pickMode('light')}>{ru ? 'Светлый' : "Yorug'"}</button>
        <button type="button" aria-pressed={mode === 'dark'} onClick={() => pickMode('dark')}>{ru ? 'Тёмный' : "Qorong'u"}</button>
      </div>
      <div className="palpick" role="radiogroup" aria-label={ru ? 'Цветовая тема' : 'Rang mavzusi'}>
        {PALETTES.map(([id, uz, rus, sw]) => (
          <button key={id} type="button" role="radio" aria-checked={pal === id} onClick={() => pickPal(id)}>
            <span className="dots" aria-hidden="true">{sw.map((c) => <i key={c} style={{ background: c }} />)}</span>
            {ru ? rus : uz}
          </button>
        ))}
      </div>
    </div>
  );
}
