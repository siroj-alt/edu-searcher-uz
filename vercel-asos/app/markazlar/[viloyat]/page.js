import { notFound } from 'next/navigation';
import { supabase } from '../../../lib/supabase';
import { loadCenters, inRegion, byFeatured } from '../../../lib/points';
import { regionBySlug } from '../../../lib/regions';
import { inPlace, OG_IMAGES } from '../../../lib/seo';
import { pageOf } from '../../../components/Pager';
import Landing, { summarize, catCounts } from '../../../components/Landing';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const region = regionBySlug(params.viloyat);
  if (!region) return { title: 'Sahifa topilmadi | EduSearcher', robots: { index: false } };
  const n = inRegion(await loadCenters(), region.id).length;
  const title = `${inPlace(region)} o'quv markazlari${n ? ` — ${n} ta markaz` : ''} | EduSearcher`;
  const description = `${inPlace(region)} o'quv markazlari: ingliz tili, IELTS, IT, matematika va boshqa kurslar. Manzil, telefon, reyting va xaritada eng yaqin filial.`;
  return {
    title, description,
    alternates: { canonical: `/markazlar/${region.slug}` },
    openGraph: { type: 'website', url: `/markazlar/${region.slug}`, title, description, siteName: 'EduSearcher', locale: 'uz_UZ', images: OG_IMAGES }
  };
}

export default async function RegionPage({ params, searchParams }) {
  const region = regionBySlug(params.viloyat);
  if (!region) notFound();
  const [all, catRes] = await Promise.all([loadCenters(), supabase.from('categories').select('id,name,slug').order('id')]);
  const centers = inRegion(all, region.id).sort(byFeatured);
  const cats = catRes.data || [];
  const s = summarize(centers);
  const place = inPlace(region);
  const intro = centers.length
    ? `${place} ${centers.length} ta o'quv markazi va ularning ${s.branches} ta filiali. ${s.topCats.length ? `Eng ko'p uchraydigan yo'nalishlar: ${s.topCats.join(', ')}.` : ''} Xaritada eng yaqin filialni toping, telefon qiling yoki sinov darsiga yoziling.`
    : `${place} o'quv markazlari tez orada qo'shiladi. Hozircha qo'shni viloyatlardagi markazlarni ko'rishingiz mumkin.`;
  const faq = centers.length ? [
    [`${place} nechta o'quv markazi bor?`, `EduSearcher katalogida ${place} ${centers.length} ta o'quv markazi va ${s.branches} ta filial bor. Ro'yxat muntazam yangilanadi.`],
    ...(s.topCats.length ? [[`${place} qaysi yo'nalishdagi kurslar ko'p?`, `Eng ko'p markazlar quyidagi yo'nalishlarda ishlaydi: ${s.topCats.join(', ')}.`]] : []),
    ...(s.topRated.length ? [[`${place} reytingi yuqori markazlar qaysilar?`, `Foydalanuvchilar bahosi bo'yicha yuqori reytingli markazlar: ${s.topRated.join(', ')}.`]] : []),
    ["Sinov darsiga qanday yozilaman?", "Markaz sahifasini oching va «Sinov darsiga yozilish» formasini to'ldiring: ismingiz va telefon raqamingizni qoldirsangiz, siz bilan bog'lanamiz."]
  ] : [];
  return (
    <Landing
      region={region} centers={centers} cats={cats} catCount={catCounts(centers)}
      title={`${place} o'quv markazlari`} intro={intro} faq={faq}
      crumbs={[['Bosh sahifa', '/'], ['Viloyatlar', '/markazlar'], [region.name, `/markazlar/${region.slug}`]]}
      page={pageOf(searchParams?.sahifa)}
      path={`/markazlar/${region.slug}`}
    />
  );
}
