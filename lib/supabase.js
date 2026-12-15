import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://xmdxmfvrzbfjursksfhv.supabase.co';
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_BVrfkdIa6RfE2vCD761KUg_YG4Rn51u';

// Serverda (sahifalarni tayyorlashda) ochiq o'qish so'rovlari qisqa muddat keshlanadi: har tashrif va har bot
// so'rovi bazadan ~1 MB qayta yuklamasligi uchun. Brauzerda va yozish so'rovlarida kesh yo'q.
const REVALIDATE = Number(process.env.SB_CACHE_SECONDS) || 300;
const isServer = typeof window === 'undefined';

const smartFetch = (input, init) => {
  const opts = init || {};
  if (isServer) {
    const href = typeof input === 'string' ? input : input?.url || String(input);
    const method = String(opts.method || 'GET').toUpperCase();
    const readOnly = href.includes('/rest/v1/') && !href.includes('track_event') && (method === 'GET' || method === 'HEAD' || (method === 'POST' && href.includes('/rpc/')));
    if (readOnly) return fetch(input, { ...opts, cache: undefined, next: { revalidate: REVALIDATE } });
  }
  return fetch(input, { ...opts, cache: 'no-store' });
};

export const supabase = createClient(url, key, { global: { fetch: smartFetch }, auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true } });
