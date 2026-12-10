import { notFound } from 'next/navigation';
import { supabase } from '../../../../lib/supabase';
import { loadCenters, inRegion, byFeatured, slugsOf } from '../../../../lib/points';
import { regionBySlug } from '../../../../lib/regions';
import { CAT_FROM_URL, inPlace, catPhrase, OG_IMAGES } from '../../../../lib/seo';
import { pageOf } from '../../../../components/Pager';
import Landing, { summarize, catCounts } from '../../../../components/Landing';

export const dynamic = 'force-dynamic';

async function resolve(params) {
  const region = regionBySlug(params.viloyat);
  const slug = CAT_FROM_URL[params.yonalish];
  if (!region || !slug) return null;
  const { data: cats } = await supabase.from('categories').select('id,name,slug').order('id');
  const cat = (cats || []).find((c) => c.slug === slug);
  if (!cat) return null;
  return { region, cat, cats: cats || [] };
}

export async function generateMetadata({ params }) {
  const r = await resolve(params);
  if (!r) return { title: 'Sahifa topilmadi | EduSearcher', robots: { index: false } };
  const n = inRegion(await loadCenters(), r.region.id).filter((c) => slugsOf(c).includes(r.cat.slug)).length;
  const path = `/markazlar/${r.region.slug}/${params.yonalish}`;
  const title = `${inPlace(r.region)} ${catPhrase(r.cat)} kurslari${n ? ` — ${n} ta markaz` : ''} | EduSearcher`;
  const description = `${inPlace(r.region)} ${catPhrase(r.cat)} kurslari: o'quv markazlari manzili, telefoni, reytingi va narxlari. Xaritada eng yaqinini tanlang va sayt orqali o'qishga ariza bering.`;
  return {
    title, description,
    alternates: { canonical: path },
    openGraph: { type: 'website', url: path, title, description, siteName: 'EduSearcher', locale: 'uz_UZ', images: OG_IMAGES },
    ...(n ? {} : { robots: { index: false, follow: true } })
  };
}

export default async function RegionCatPage({ params, searchParams }) {
  const r = await resolve(params);
  if (!r) notFound();
  const { region, cat, cats } = r;
  const inReg = inRegion(await loadCenters(), region.id);
  const centers = inReg.filter((c) => slugsOf(c).includes(cat.slug)).sort(byFeatured);
  const s = summarize(centers);
  const place = inPlace(region);
  const phrase = catPhrase(cat);
  const intro = centers.length
    ? `${place} ${phrase} bo'yicha ${centers.length} ta o'quv markazi (${s.branches} ta filial). Har bir markazning manzili, telefoni, reytingi va xaritadagi joyi ko'rsatilgan: o'zingizga eng yaqinini tanlang va sayt orqali o'qishga ariza bering.`
    : `${place} ${phrase} bo'yicha markazlar hozircha katalogga qo'shilmagan.`;
  const faq = centers.length ? [
    [`${place} ${phrase} kurslarini qayerdan topsam bo'ladi?`, `EduSearcher katalogida ${place} ${phrase} bo'yicha ${centers.length} ta markaz bor. Ular ro'yxati va xaritasi shu sahifada.`],
    ...(s.topRated.length ? [[`Qaysi markazlarning reytingi yuqori?`, `Yuqori reytingli markazlar: ${s.topRated.join(', ')}.`]] : []),
    [`${phrase.charAt(0).toUpperCase() + phrase.slice(1)} kurslari narxi qancha?`, "Narxlar markaz, daraja va guruh turiga qarab farq qiladi. Aniq narxni markaz sahifasida ko'rishingiz yoki o'qishga ariza qoldirib bilib olishingiz mumkin."]
  ] : [];
  const path = `/markazlar/${region.slug}/${params.yonalish}`;
  return (
    <Landing
      region={region} cat={cat} centers={centers} cats={cats} catCount={catCounts(inReg)}
      title={`${place} ${phrase} kurslari`} intro={intro} faq={faq}
      crumbs={[['Bosh sahifa', '/'], ['Viloyatlar', '/markazlar'], [region.name, `/markazlar/${region.slug}`], [cat.name, path]]}
      page={pageOf(searchParams?.sahifa)}
      path={path}
    />
  );
}
