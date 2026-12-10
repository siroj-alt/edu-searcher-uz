import Link from 'next/link';

// Sahifalash: 1 2 3 ... (server komponent)
export default function Pager({ page, pages, href }) {
  if (pages <= 1) return null;
  const nums = [];
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 2) nums.push(i);
  const out = [];
  nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) out.push('gap' + n); out.push(n); });
  return (
    <nav className="pager" aria-label="Sahifalar">
      {page > 1 ? <Link href={href(page - 1)} rel="prev">← Oldingi</Link> : null}
      {out.map((n) => (typeof n === 'string' ? <span key={n} className="gap">…</span>
        : n === page ? <span key={n} className="cur" aria-current="page">{n}</span>
        : <Link key={n} href={href(n)}>{n}</Link>))}
      {page < pages ? <Link href={href(page + 1)} rel="next">Keyingi →</Link> : null}
    </nav>
  );
}

export const PER_PAGE = 48;
export const pageOf = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : 1; };
