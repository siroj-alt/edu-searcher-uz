import Link from 'next/link';
import SavedCount from './SavedCount';
import LogoMark from './LogoMark';
import AccountLink from './AccountLink';
import ThemeToggle from './ThemeToggle';
import LangSwitch from './LangSwitch';

export default function Nav() {
  return (
    <header className="top glass-head">
      <div className="topin">
        <Link className="logo" href="/" aria-label="EduSearcher bosh sahifa">
          <LogoMark size={38} id="lm-head" />
          <span>Edu<b>Searcher</b></span>
        </Link>
        <nav className="tnav" aria-label="Asosiy bo'limlar">
          <Link href="/search">Markazlar</Link>
          <Link href="/xarita">Xarita</Link>
          <Link href="/markazlar">Viloyatlar</Link>
          <Link href="/kurs-tanlash">Kurs tanlash</Link>
          <Link href="/ai">AI<span className="tn-long"> maslahatchi</span><i className="beta" aria-label="beta versiya">beta</i></Link>
          <Link href="/saqlangan" className="sv">Saqlanganlar<SavedCount /></Link>
        </nav>
        <div className="tacts">
          <LangSwitch />
          <ThemeToggle />
          <AccountLink />
        </div>
      </div>
    </header>
  );
}
