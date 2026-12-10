// Anonim statistika: shaxsiy ma'lumot yig'ilmaydi, faqat tasodifiy brauzer identifikatori.
import { supabase } from './supabase';

let vid = null;
export function visitorId() {
  if (vid) return vid;
  const make = () => (window.crypto?.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
  try {
    vid = localStorage.getItem('es_vid');
    if (!vid) { vid = make(); localStorage.setItem('es_vid', vid); }
  } catch { vid = make(); }
  return vid;
}

export function track(kind, centerId = null) {
  if (typeof window === 'undefined') return;
  try {
    supabase.rpc('track_event', {
      p_kind: kind, p_center: centerId, p_visitor: visitorId(), p_path: location.pathname + location.search
    }).then(() => {}, () => {});
  } catch { /* statistika hech qachon saytni buzmasin */ }
}

// Havola turini aniqlash: qo'ng'iroq, sayt, telegram, instagram, yo'l
export function contactKind(href) {
  if (!href) return null;
  if (href.startsWith('tel:')) return 'call';
  if (/(^|\/\/)(www\.)?t\.me\//i.test(href)) return 'telegram';
  if (/instagram\.com/i.test(href)) return 'instagram';
  if (/yandex\.[a-z.]+\/maps\/\?rtext=/i.test(href)) return 'route';
  if (/^https?:\/\//i.test(href) && !href.startsWith(location.origin)) return 'website';
  return null;
}
