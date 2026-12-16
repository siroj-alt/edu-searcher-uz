'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import SavedCount from './SavedCount';
import { useMe, homeFor } from '../lib/auth';

// Telefonda pastdagi suzuvchi shisha menyu: Markazlar, Xarita, Saqlangan, Profil
const I = {
  centers: <><path d="M3 21h18M5 21V8l7-4 7 4v13" /><path d="M9 21v-5h6v5M9 11h.01M15 11h.01" /></>,
  map: <><path d="M9 4l6 2 5-2v14l-5 2-6-2-5 2V6z" /><path d="M9 4v14M15 6v14" /></>,
  ai: <><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" /></>,
  saved: <path d="M6 3.5h12v17l-6-4-6 4z" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></>
};

const ITEMS = [
  ['/', 'Markazlar', 'centers', (p) => p === '/' || p.startsWith('/search') || p.startsWith('/centers') || p.startsWith('/markazlar')],
  ['/xarita', 'Xarita', 'map', (p) => p.startsWith('/xarita')],
  ['/ai', 'AI', 'ai', (p) => p.startsWith('/ai')],
  ['/saqlangan', 'Saqlangan', 'saved', (p) => p.startsWith('/saqlangan')],
  ['/kabinet', 'Profil', 'user', (p) => p.startsWith('/kabinet') || p.startsWith('/kirish') || p.startsWith('/markaz-kabineti')]
];

export default function BottomNav() {
  const path = usePathname() || '/';
  const me = useMe();
  if (path.startsWith('/boshqaruv')) return null;
  const idx = ITEMS.findIndex((it) => it[3](path));
  return (
    <nav className="bnav" aria-label="Asosiy menyu">
      <span className={'bn-ind' + (idx < 0 ? ' off' : '')} style={{ '--x': Math.max(idx, 0) }} aria-hidden="true" />
      {ITEMS.map(([href, label, ic, act]) => {
        const on = act(path);
        return (
          <Link key={href} href={ic === 'user' ? (me ? homeFor(me) : '/kirish') : href} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}>
            <i className="ic" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={on ? 2.3 : 2} strokeLinecap="round" strokeLinejoin="round">{I[ic]}</svg>
            </i>
            {label}
            {ic === 'saved' ? <SavedCount /> : null}
            {ic === 'ai' ? <em className="bn-beta" aria-label="beta versiya">beta</em> : null}
          </Link>
        );
      })}
    </nav>
  );
}
