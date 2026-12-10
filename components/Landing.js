import Link from 'next/link';
import MapView from './MapView';
import CenterTile from './CenterTile';
import { toPoints, slugsOf, catNamesOf } from '../lib/points';
import { CAT_COLORS } from '../lib/cats';
import { SITE, CAT_URL, jsonLd, catPhrase } from '../lib/seo';
import { Icon } from '../lib/icons';
import Pager, { PER_PAGE } from './Pager';

// Viloyat yoki viloyat + yo'nalish bo'yicha SEO sahifasi
export default function Landing({ region, cat = null, centers, cats, catCount, title, intro, faq = [], crumbs, path, page = 1 }) {
  const pages = Math.max(1, Math.ceil(centers.length / PER_PAGE));
  const cur = Math.min(page, pages);
  const shown = centers.slice((cur - 1) * PER_PAGE, cur * PER_PAGE);
  const points = toPoints(centers, cat?.slug || null);
  const center = region ? [region.lat, region.lng] : null;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage', name: title, url: SITE + path,
        mainEntity: {
          '@type': 'ItemList', numberOfItems: centers.length,
          itemListElement: centers.slice(0, 50).map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/centers/${c.id}`, name: c.name }))
        }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + href }))
      },
      ...(faq.length ? [{
        '@type': 'FAQPage',
        mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
      }] : [])
    ]
  };
  return (
    <div className="wrap page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <nav className="crumbs" aria-label="Sahifa yo'li">
        {crumbs.map(([name, href], i) => (
          i < crumbs.length - 1
            ? <span key={href} style={{ display: 'contents' }}><Link href={href}>{name}</Link><span aria-hidden="true">/</span></span>
            : <span key={href}>{name}</span>
        ))}
      </nav>
      <h1 className="h1s">{title}</h1>
      <p className="lp-intro">{intro}</p>

      <div className="catlinks">
        {region ? <Link href={`/markazlar/${region.slug}`} className={!cat ? 'on' : ''}>Barcha yo'nalishlar <small>{catCount._all || 0}</small></Link> : null}
        {cats.filter((k) => catCount[k.slug]).map((k) => (
          <Link key={k.slug} href={`/markazlar/${region.slug}/${CAT_URL[k.slug]}`} className={cat?.slug === k.slug ? 'on' : ''}>
            <i style={{ background: CAT_COLORS[k.slug] }} />{k.name} <small>{catCount[k.slug]}</small>
          </Link>
        ))}
      </div>

      {points.length ? <div className="lp-map"><MapView points={points} center={center} zoom={11} /></div> : null}

      <div className="sec">
        <h2>{centers.length} ta markaz</h2><i />
        <Link href={`/search?${new URLSearchParams({ region: region.slug, ...(cat ? { cat: String(cat.id) } : {}) }).toString()}`}>Masofa bo'yicha qidirish <Icon name="arrow" /></Link>
      </div>
      {centers.length ? (
        <>
          <div className="ccards">{shown.map((c, i) => <CenterTile key={c.id} c={c} i={Math.min(i, 12)} slug={cat?.slug || null} />)}</div>
          <Pager page={cur} pages={pages} href={(n) => path + (n > 1 ? '?sahifa=' + n : '')} />
        </>
      ) : (
        <div className="card">
          <b>Bu yerda hozircha {cat ? catPhrase(cat) + ' bo\'yicha ' : ''}markaz qo'shilmagan.</b>
          <p className="muted" style={{ marginTop: 6 }}>
            {cat ? <><Link className="ok" href={`/markazlar/${region.slug}`}>{region.name}dagi barcha markazlarni</Link> ko'ring yoki </> : null}
            <Link className="ok" href="/markazlar">boshqa viloyatni tanlang</Link>.
          </p>
        </div>
      )}

      {faq.length ? (
        <>
          <div className="sec"><h2>Ko'p beriladigan savollar</h2><i /></div>
          <div className="faq">
            {faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
        </>
      ) : null}
    </div>
  );
}

// Sahifa matnlari uchun yordamchi: eng ko'p uchraydigan yo'nalishlar va reyting yuqorilar
export function summarize(centers) {
  const cnt = {};
  for (const c of centers) for (const n of catNamesOf(c)) cnt[n] = (cnt[n] || 0) + 1;
  const topCats = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n]) => n);
  const topRated = [...centers].filter((c) => Number(c.rating) >= 4.5).sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0)).slice(0, 3).map((c) => c.name);
  const branches = centers.reduce((s, c) => s + c.branches.length, 0);
  return { topCats, topRated, branches };
}

export function catCounts(centers) {
  const out = { _all: centers.length };
  for (const c of centers) for (const s of slugsOf(c)) out[s] = (out[s] || 0) + 1;
  return out;
}
