import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://xmdxmfvrzbfjursksfhv.supabase.co';
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_BVrfkdIa6RfE2vCD761KUg_YG4Rn51u';

// Serverda (sahifalarni tayyorlashda) ochiq o'qish so'rovlari qisqa muddat keshlanadi: har tashrif va har bot
// so'rovi bazadan ~1 MB qayta yuklamasligi uchun. Brauzerda va yozish so'rovlarida kesh yo'q.
const REVALIDATE = Number(process.env.SB_CACHE_SECONDS) || 300;
const isServer = typeof window === 'undefined';

// Baza javob bermay qolsa sahifa 5 daqiqa osilib qolmasin: serverda har bir so'rovga vaqt chegarasi qo'yamiz.
// O'qish so'rovi tarmoq uzilishi yoki vaqt tugashi bilan muvaffaqiyatsiz bo'lsa, bir marta qayta urinamiz.
const READ_TIMEOUT = Number(process.env.SB_TIMEOUT_MS) || 8000;
const WRITE_TIMEOUT = 15000;

const withTimeout = (signal, ms) => {
  const t = AbortSignal.timeout(ms);
  return signal && typeof AbortSignal.any === 'function' ? AbortSignal.any([signal, t]) : (signal || t);
};

const smartFetch = async (input, init) => {
  const opts = init || {};
  if (!isServer) return fetch(input, { ...opts, cache: 'no-store' });
  const href = typeof input === 'string' ? input : input?.url || String(input);
  const method = String(opts.method || 'GET').toUpperCase();
  const readOnly = href.includes('/rest/v1/') && !href.includes('track_event') && (method === 'GET' || method === 'HEAD' || (method === 'POST' && href.includes('/rpc/')));
  if (!readOnly) {
    // Fayl yuklash (storage) uzoq davom etishi mumkin, unga chegara qo'ymaymiz
    const signal = href.includes('/storage/v1/') ? opts.signal : withTimeout(opts.signal, WRITE_TIMEOUT);
    return fetch(input, { ...opts, cache: 'no-store', signal });
  }
  const go = () => fetch(input, { ...opts, cache: undefined, next: { revalidate: REVALIDATE }, signal: withTimeout(opts.signal, READ_TIMEOUT) });
  try {
    return await go();
  } catch (e) {
    if (opts.signal?.aborted) throw e;
    console.warn('supabase: retry after', e?.name || '', e?.cause?.code || e?.message || '');
    return go();
  }
};

export const supabase = createClient(url, key, { global: { fetch: smartFetch }, auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true } });
