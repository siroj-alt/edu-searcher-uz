import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabase';

export const dynamic = 'force-dynamic';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : null);
const bad = (error, status = 400) => NextResponse.json({ ok: false, error }, { status });

// Telegram'ga xabar: TELEGRAM_BOT_TOKEN va TELEGRAM_CHAT_ID Vercel'da kiritilgan bo'lsa
async function notify(lead, centerName) {
  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return;
  const text = [
    '🆕 Yangi ariza (sinov darsi)',
    `Markaz: ${centerName}`,
    `Ism: ${lead.name}`,
    `Telefon: ${lead.phone}`,
    lead.course ? `Kurs: ${lead.course}` : null,
    lead.note ? `Izoh: ${lead.note}` : null
  ].filter(Boolean).join('\n');
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 4000);
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
      cache: 'no-store', signal: ctl.signal
    });
  } catch { /* xabar yuborilmasa ham ariza bazada saqlangan */ } finally { clearTimeout(t); }
}

export async function POST(req) {
  let b;
  try { b = await req.json(); } catch { return bad("Noto'g'ri so'rov"); }
  if (!b || typeof b !== 'object') return bad("Noto'g'ri so'rov");
  if (b.hp) return NextResponse.json({ ok: true }); // bot to'ldirgan yashirin maydon

  const center = clip(b.center, 36);
  const lead = { name: clip(b.name, 80), phone: clip(b.phone, 20), course: clip(b.course, 80) || null, note: clip(b.note, 500) || null };
  if (!center || !UUID_RE.test(center)) return bad('Markaz topilmadi');
  if (!lead.name || lead.name.length < 2) return bad('Ismingizni kiriting');
  if (!lead.phone || !/^\+?[0-9][0-9 ()-]{6,19}$/.test(lead.phone)) return bad("Telefon raqam noto'g'ri");

  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  const visitor = clip(b.visitor, 64) || (ip ? 'ip:' + ip : null);

  const { error } = await supabase.rpc('submit_lead', {
    p_center: center, p_name: lead.name, p_phone: lead.phone, p_course: lead.course, p_note: lead.note, p_visitor: visitor
  });
  if (error) {
    const msg = error.code === 'P0001' && error.message ? error.message : "Ariza yuborilmadi. Birozdan so'ng qayta urinib ko'ring.";
    return bad(msg, error.code === 'P0001' ? 400 : 500);
  }

  const { data: c } = await supabase.from('centers').select('name').eq('id', center).maybeSingle();
  await notify(lead, c?.name || center);
  return NextResponse.json({ ok: true });
}
