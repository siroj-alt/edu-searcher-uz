import Link from 'next/link';
import { REGIONS } from '../lib/regions';

// Sayt pastki qismi: loyiha egasi, ishlab chiquvchi banneri, asosiy havolalar, huquqiy havolalar.
// Telefonda va kompyuterda joylashuv alohida (app/v11.css).
const TOP_REGIONS = REGIONS.slice(0, 6);

const COL_A = [
  ['/search', 'Markazlar'],
  ['/xarita', 'Xarita'],
  ['/kurs-tanlash', 'Kurs tanlash'],
  ['/ai', 'AI maslahatchi', true],
  ['/narxlar', 'Kurs narxlari'],
  ['/saqlangan', 'Saqlanganlar']
];
const COL_B = [
  ['/markaz-royxat', "Markaz qo'shish"],
  ['/markaz-kabineti', 'Markaz kabineti'],
  ['/hamkorlik', 'Hamkorlik shartlari'],
  ['/ilova', 'Telefon ilovasi'],
  ['/kabinet', 'Shaxsiy kabinet'],
  ['/markazlar', 'Viloyatlar']
];
const DIRS = [
  ['/markazlar/toshkent/ingliz-tili', 'Ingliz tili'],
  ['/markazlar/toshkent/ielts', 'IELTS'],
  ['/markazlar/toshkent/it', 'IT va dasturlash'],
  ['/markazlar/toshkent/matematika', 'Matematika']
];

function Col({ items }) {
  return (
    <ul>
      {items.map(([href, label, beta]) => (
        <li key={href}>
          <Link href={href}>{label}{beta ? <i className="beta" aria-label="beta versiya">beta</i> : null}</Link>
        </li>
      ))}
    </ul>
  );
}

export default function SiteFooter() {
  return (
    <footer className="sfoot">
      <div className="wrap sf-in">
        <div className="sf-own">
          <p className="sf-name">
            <b>Smart Combinator MChJ</b>
            <span className="l-uz">tasarrufidagi loyiha</span>
            <span className="l-ru" lang="ru" data-notr>— владелец проекта</span>
          </p>
          <img
            className="sf-dev"
            src="/sanjars-it-teams.webp"
            alt="Developed by Sanjar's IT Teams"
            width="800"
            height="222"
            loading="lazy"
            decoding="async"
          />
        </div>

        <nav className="sf-links" aria-label="Sayt havolalari">
          <Col items={COL_A} />
          <Col items={COL_B} />
        </nav>

        <div className="sf-seo" aria-label="Viloyatlar va yo'nalishlar">
          {TOP_REGIONS.map((r) => <Link key={r.slug} href={`/markazlar/${r.slug}`}>{r.short}</Link>)}
          {DIRS.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
        </div>

        <div className="sf-bottom">
          <p><span>© {new Date().getFullYear()} EduSearcher.</span> <span>Matn va ma'lumotlarni ruxsatsiz ko'chirmang.</span> <span>Xarita: © Yandex Xaritalar</span></p>
          <div className="sf-legal">
            <Link href="/maxfiylik">Maxfiylik siyosati</Link>
            <Link href="/foydalanish-shartlari">Foydalanish shartlari</Link>
            <Link href="/hisobni-ochirish">Hisobni o'chirish</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
