import Link from 'next/link';
import Recommend from '../../components/pro/Recommend';

export const metadata = {
  title: "Kurs tanlashda yordam — sizga mos o'quv markazi | EduSearcher",
  description: "Yo'nalish, daraja va byudjetingizni tanlang — EduSearcher sizga mos kurslarni moslik foizi va sabablari bilan tanlab beradi.",
  alternates: { canonical: '/kurs-tanlash' }
};

export default function KursTanlash() {
  return (
    <div className="wrap page">
      <h1 className="h1s">Kurs tanlashda yordam</h1>
      <p className="muted" style={{ maxWidth: 640, marginBottom: 16 }}>Uchta savolga javob bering. Narx, masofa, reyting, chegirma va bo'sh joylarni hisobga olib, sizga eng mos kurslarni moslik foizi bilan ko'rsatamiz.</p>
      <Link href="/ai" className="tbanner ai" style={{ marginBottom: 16 }}>
        <i aria-hidden="true">AI</i>
        <span><b>Savolingiz bormi? AI maslahatchidan so'rang</b><small>Yozib so'rang: mos kurslarni tanlab beradi va kurs tanlash bo'yicha maslahat beradi.</small></span>
        <em aria-hidden="true">›</em>
      </Link>
      <Recommend />
    </div>
  );
}
