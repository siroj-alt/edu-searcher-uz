import { ImageResponse } from 'next/og';
import { markDataUri } from '../lib/brand';

export const alt = "EduSearcher — O'zbekiston bo'ylab o'quv markazlari xaritada";
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Inter shriftini Google Fonts'dan olish; olinmasa standart shrift ishlatiladi
async function font(weight) {
  try {
    const css = await fetch(`https://fonts.googleapis.com/css2?family=Inter:wght@${weight}&display=swap`).then((r) => r.text());
    const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/);
    if (!src) return null;
    const data = await fetch(src[1]).then((r) => r.arrayBuffer());
    return { name: 'Inter', data, weight, style: 'normal' };
  } catch { return null; }
}

export default async function OgImage() {
  const fonts = (await Promise.all([font(500), font(800)])).filter(Boolean);
  const dark = '#10201a', green = '#0e9f74', muted = '#5a6b64';
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', padding: '0 72px', fontFamily: 'Inter', background: 'linear-gradient(135deg, #ffffff 0%, #ffffff 45%, #d9f6ea 100%)' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 430 }}>
        <img src={markDataUri()} width={300} height={300} alt="" />
        <div style={{ display: 'flex', marginTop: 26, fontSize: 64, fontWeight: 800, letterSpacing: -2 }}>
          <span style={{ color: dark }}>Edu</span><span style={{ color: green }}>Searcher</span>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', marginLeft: 56, flex: 1 }}>
        <div style={{ fontSize: 54, fontWeight: 800, color: dark, lineHeight: 1.15, letterSpacing: -1.5 }}>O'zbekiston bo'ylab</div>
        <div style={{ fontSize: 54, fontWeight: 800, color: dark, lineHeight: 1.15, letterSpacing: -1.5 }}>o'quv markazlari</div>
        <div style={{ fontSize: 54, fontWeight: 800, color: green, lineHeight: 1.15, letterSpacing: -1.5 }}>xaritada</div>
        <div style={{ fontSize: 28, fontWeight: 500, color: muted, marginTop: 22, lineHeight: 1.4 }}>Kurs, daraja va manzil bo'yicha eng yaqin markazni toping</div>
        <div style={{ display: 'flex', marginTop: 30 }}>
          <div style={{ display: 'flex', background: '#12b886', color: '#fff', fontSize: 28, fontWeight: 800, padding: '12px 30px', borderRadius: 999 }}>edusearcher.uz</div>
        </div>
      </div>
    </div>,
    { ...size, ...(fonts.length ? { fonts } : {}) }
  );
}
