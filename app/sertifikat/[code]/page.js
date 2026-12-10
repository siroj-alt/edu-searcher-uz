import Link from 'next/link';
import { supabase } from '../../../lib/supabase';
import QR from '../../../components/pro/QR';
import PrintButton from '../../../components/pro/PrintButton';

export const revalidate = 60;
const dmy = (s) => (s ? `${String(s).slice(8, 10)}.${String(s).slice(5, 7)}.${String(s).slice(0, 4)}` : '');

export async function generateMetadata({ params }) {
  const code = String(params?.code || '').toUpperCase().slice(0, 20);
  return { title: `Sertifikat ${code} | EduSearcher`, robots: { index: false, follow: false } };
}

// Sertifikatni ochiq tekshirish sahifasi (QR shu manzilga olib keladi)
export default async function CertPage({ params }) {
  const code = String(params?.code || '').toUpperCase().slice(0, 20);
  const { data: c } = await supabase.rpc('verify_certificate', { p_code: code });
  const url = `https://edusearcher.uz/sertifikat/${code}`;
  return (
    <div className="wrap page cert-page">
      {!c ? (
        <div className="card empty-state">
          <h1 className="h2">Sertifikat topilmadi</h1>
          <p className="muted">«{code}» kodli sertifikat EduSearcher bazasida yo'q. Kodni qayta tekshiring.</p>
        </div>
      ) : (
        <article className="cert-doc">
          <span className={'cert-ok' + (c.revoked ? ' bad' : '')}>{c.revoked ? 'Bu sertifikat markaz tomonidan bekor qilingan' : 'Haqiqiy sertifikat · EduSearcher tasdiqlaydi'}</span>
          <p className="muted">Ushbu sertifikat egasi</p>
          <h1>{c.name}</h1>
          <p style={{ fontSize: 18 }}>«{c.course}» kursini tamomlagan</p>
          <div className="cert-grid">
            <div><span>O'quv markazi</span><b><Link href={`/centers/${c.center_id}`}>{c.center}</Link>{c.center_verified ? ' ✓' : ''}</b></div>
            <div><span>Berilgan sana</span><b>{dmy(c.issued_on)}</b></div>
            {c.level ? <div><span>Daraja</span><b>{c.level}</b></div> : null}
            {c.score ? <div><span>Natija</span><b>{c.score}</b></div> : null}
          </div>
          <div className="row" style={{ alignItems: 'center', gap: 16, marginTop: 8 }}>
            <QR value={url} size={110} quiet={1} label="Sertifikatni tekshirish QR kodi" />
            <div><span className="muted">Sertifikat raqami</span><div style={{ fontSize: 20, fontWeight: 800, letterSpacing: '.06em' }}>{c.code}</div></div>
          </div>
          <div className="row-btns no-print"><PrintButton /></div>
        </article>
      )}
    </div>
  );
}
