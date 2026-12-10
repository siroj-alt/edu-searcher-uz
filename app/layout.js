import './globals.css';
import './extra.css';
import './motion.css';
import './v2.css';
import './v3.css';
import './v4.css';
import './v5.css';
import './v6.css';
import './v7.css';
import './v8.css';
import './v9.css';
import './v10.css';
import Link from 'next/link';
import { Manrope } from 'next/font/google';
import { THEME_SCRIPT } from '../lib/theme';
import { LANG_SCRIPT } from '../lib/i18n';
import Nav from '../components/Nav';
import BottomNav from '../components/BottomNav';
import Tracker from '../components/Tracker';
import Motion from '../components/Motion';
import PwaSetup from '../components/PwaSetup';
import CompareBar from '../components/CompareBar';
import Toast from '../components/Toast';
import Translator from '../components/Translator';
import UpdateCheck from '../components/UpdateCheck';
import SourceCapture from '../components/SourceCapture';
import FirstVisit from '../components/FirstVisit';
import SiteMeta from '../components/SiteMeta';
import ProjectCredit from '../components/ProjectCredit';
import LogoMark from '../components/LogoMark';
import { SITE, jsonLd } from '../lib/seo';
import { REGIONS } from '../lib/regions';

const inter = Manrope({ subsets: ['latin', 'cyrillic'], variable: '--font', display: 'swap' });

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
  appleWebApp: { capable: true, title: 'EduSearcher', statusBarStyle: 'default' },
  keywords: ["o'quv markazi", 'ingliz tili kurslari', 'IELTS', 'IT kurslari', 'Toshkent', "O'zbekiston", 'учебный центр', 'курсы'],
  openGraph: { type: 'website', siteName: 'EduSearcher', locale: 'uz_UZ', title: TITLE, description: DESC },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESC },
  formatDetection: { telephone: false },
  ...(Object.keys(verification).length ? { verification } : {})
};

export const viewport = { themeColor: '#F5FAF7', colorScheme: 'light', viewportFit: 'cover' };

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
    <html lang="uz" className={inter.variable} data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: LANG_SCRIPT }} />
        <SiteMeta />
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
                  <li><Link href="/markaz-royxat">Markazlar uchun ro'yxatdan o'tish</Link></li>
                  <li><Link href="/markaz-kabineti">Markazlar uchun kabinet</Link></li>
                  <li><Link href="/hamkorlik">Hamkorlik shartlari</Link></li>
                  <li><Link href="/narxlar">Kurs narxlari indeksi</Link></li>
                  <li><Link href="/maxfiylik">Maxfiylik siyosati</Link></li>
                  <li><Link href="/foydalanish-shartlari">Foydalanish shartlari</Link></li>
                  <li><Link href="/saqlangan">Saqlanganlar</Link></li>
                  <li><Link href="/kabinet">Shaxsiy kabinet</Link></li>
                  <li><Link href="/ilova">Telefon ilovasi</Link></li>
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
        <ProjectCredit />
        </footer>
        <BottomNav />
        <Tracker />
        <Motion />
        <PwaSetup />
        <CompareBar />
        <Toast />
        <Translator />
        <UpdateCheck />
        <SourceCapture />
        <FirstVisit />
      </body>
    </html>
  );
}
