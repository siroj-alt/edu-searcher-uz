import './globals.css';
import './extra.css';
import './motion.css';
import './v2.css';
import Link from 'next/link';
import { Inter } from 'next/font/google';
import Nav from '../components/Nav';
import BottomNav from '../components/BottomNav';
import Tracker from '../components/Tracker';
import Motion from '../components/Motion';
import LogoMark from '../components/LogoMark';
import { SITE, jsonLd } from '../lib/seo';
import { REGIONS } from '../lib/regions';

const inter = Inter({ subsets: ['latin', 'cyrillic'], variable: '--font' });

const TITLE = "EduSearcher | O'zbekiston bo'ylab o'quv markazlari xaritada";
const DESC = "O'zbekistonning barcha viloyatlaridagi o'quv markazlari: kurs, daraja va manzilingizga qarab eng yaqin va eng mos markazni toping.";

const verification = {};
if (process.env.GOOGLE_SITE_VERIFICATION) verification.google = process.env.GOOGLE_SITE_VERIFICATION;
if (process.env.YANDEX_VERIFICATION) verification.yandex = process.env.YANDEX_VERIFICATION;

export const metadata = {
  metadataBase: new URL(SITE),
  title: TITLE,
  description: DESC,
  applicationName: 'EduSearcher',
  keywords: ["o'quv markazi", 'ingliz tili kurslari', 'IELTS', 'IT kurslari', 'Toshkent', "O'zbekiston", 'учебный центр', 'курсы'],
  openGraph: { type: 'website', siteName: 'EduSearcher', locale: 'uz_UZ', title: TITLE, description: DESC },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESC },
  formatDetection: { telephone: false },
  ...(Object.keys(verification).length ? { verification } : {})
};

export const viewport = { themeColor: '#12B886' };

const ORG = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': SITE + '/#org', name: 'EduSearcher', url: SITE, logo: SITE + '/apple-icon' },
    {
      '@type': 'WebSite', '@id': SITE + '/#site', name: 'EduSearcher', url: SITE, inLanguage: 'uz', publisher: { '@id': SITE + '/#org' },
      potentialAction: { '@type': 'SearchAction', target: SITE + '/search?q={search_term_string}', 'query-input': 'required name=search_term_string' }
    }
  ]
};

const TOP_REGIONS = REGIONS.slice(0, 6);

export default function RootLayout({ children }) {
  return (
    <html lang="uz" className={inter.variable}>
      <head>
        <link rel="preconnect" href="https://api-maps.yandex.ru" />
        <link rel="dns-prefetch" href="https://core-renderer-tiles.maps.yandex.net" />
        <link rel="dns-prefetch" href="https://yastatic.net" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ORG) }} />
      </head>
      <body>
        <Nav />
        <main>{children}</main>
        <footer className="foot2">
          <div className="wrap">
            <div className="fgrid">
              <div className="fabout">
                <Link href="/" className="flogo"><LogoMark size={36} id="lm-foot" /><span>Edu<b>Searcher</b></span></Link>
                <p>O'zbekiston bo'ylab o'quv markazlari katalogi: kurs, daraja va manzilingizga qarab eng mos markazni toping.</p>
              </div>
              <div>
                <h4>Bo'limlar</h4>
                <ul>
                  <li><Link href="/search">Barcha markazlar</Link></li>
                  <li><Link href="/xarita">Xarita</Link></li>
                  <li><Link href="/markazlar">Viloyatlar bo'yicha</Link></li>
                  <li><Link href="/saqlangan">Saqlanganlar</Link></li>
                </ul>
              </div>
              <div>
                <h4>Viloyatlar</h4>
                <ul>{TOP_REGIONS.map((r) => <li key={r.slug}><Link href={`/markazlar/${r.slug}`}>{r.short}</Link></li>)}</ul>
              </div>
              <div>
                <h4>Yo'nalishlar</h4>
                <ul>
                  <li><Link href="/markazlar/toshkent/ingliz-tili">Ingliz tili</Link></li>
                  <li><Link href="/markazlar/toshkent/ielts">IELTS</Link></li>
                  <li><Link href="/markazlar/toshkent/it">IT va dasturlash</Link></li>
                  <li><Link href="/markazlar/toshkent/matematika">Matematika</Link></li>
                </ul>
              </div>
            </div>
            <div className="fcopy">
              <span>© {new Date().getFullYear()} EduSearcher · O'zbekiston o'quv markazlari katalogi</span>
              <span>Xarita: © Yandex Xaritalar</span>
            </div>
          </div>
        </footer>
        <BottomNav />
        <Tracker />
        <Motion />
      </body>
    </html>
  );
}
