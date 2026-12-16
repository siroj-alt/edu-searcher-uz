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
import './v11.css';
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
import SiteFooter from '../components/SiteFooter';
import { SITE, jsonLd } from '../lib/seo';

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
        <SiteFooter />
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
