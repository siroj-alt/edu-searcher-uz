import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { loadCenters, regionIdsOf, slugsOf } from '../../lib/points';
import { REGIONS } from '../../lib/regions';
import { CAT_COLORS } from '../../lib/cats';
import { CAT_URL } from '../../lib/seo';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: "Viloyatlar bo'yicha o'quv markazlari | EduSearcher",
  description: "O'zbekistonning 14 ta hududidagi o'quv markazlari: ingliz tili, IELTS, IT, matematika, koreys, rus va boshqa tillar kurslari. Viloyatingizni tanlang.",
  alternates: { canonical: '/markazlar' }
};

export default async function Markazlar() {
  const [centers, catRes] = await Promise.all([loadCenters(), supabase.from('categories').select('id,name,slug').order('id')]);
  const cats = catRes.data || [];
  const reg = {}, regCat = {};
  for (const c of centers) {
    for (const r of regionIdsOf(c)) {
      reg[r] = (reg[r] || 0) + 1;
      for (const s of slugsOf(c)) { const k = r + ':' + s; regCat[k] = (regCat[k] || 0) + 1; }
    }
  }
  return (
    <div className="wrap page">
      <nav className="crumbs" aria-label="Sahifa yo'li"><Link href="/">Bosh sahifa</Link><span aria-hidden="true">/</span><span>Viloyatlar</span></nav>
      <h1 className="h1s">Viloyatlar bo'yicha o'quv markazlari</h1>
      <p className="lp-intro">O'zbekistonning barcha 14 ta hududidagi {centers.length} ta o'quv markazi. Viloyatni tanlang va u yerdagi ingliz tili, IELTS, IT, matematika va boshqa yo'nalishlardagi markazlarni xaritada ko'ring.</p>
      <div className="rgn2">
        {REGIONS.map((r, i) => (
          <div key={r.slug} className={'rgn' + (reg[r.id] ? '' : ' empty')} style={{ '--i': i }}>
            <Link href={`/markazlar/${r.slug}`} style={{ display: 'grid', gap: 2 }}>
              <span className="n">{reg[r.id] || 0}</span>
              <b>{r.name}</b>
              <small>o'quv markazi</small>
            </Link>
            <div className="catlinks" style={{ margin: '10px 0 0', gap: 6 }}>
              {cats.filter((k) => regCat[r.id + ':' + k.slug]).slice(0, 5).map((k) => (
                <Link key={k.slug} href={`/markazlar/${r.slug}/${CAT_URL[k.slug]}`} style={{ padding: '4px 10px', fontSize: 12.5 }}>
                  <i style={{ background: CAT_COLORS[k.slug] }} />{k.name}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
