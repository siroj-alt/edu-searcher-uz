// O'zbekiston viloyatlari: id lar Supabase'dagi regions jadvali bilan bir xil.
export const REGIONS = [
  { id: 1, slug: 'toshkent', name: 'Toshkent shahri', short: 'Toshkent', lat: 41.3111, lng: 69.2797 },
  { id: 2, slug: 'toshkent-viloyati', name: 'Toshkent viloyati', short: 'Toshkent vil.', lat: 41.045, lng: 69.357 },
  { id: 3, slug: 'samarqand', name: 'Samarqand viloyati', short: 'Samarqand', lat: 39.6542, lng: 66.9597 },
  { id: 4, slug: 'buxoro', name: 'Buxoro viloyati', short: 'Buxoro', lat: 39.7747, lng: 64.4286 },
  { id: 5, slug: 'fargona', name: "Farg'ona viloyati", short: "Farg'ona", lat: 40.3864, lng: 71.7864 },
  { id: 6, slug: 'andijon', name: 'Andijon viloyati', short: 'Andijon', lat: 40.7821, lng: 72.3442 },
  { id: 7, slug: 'namangan', name: 'Namangan viloyati', short: 'Namangan', lat: 40.9983, lng: 71.6726 },
  { id: 8, slug: 'xorazm', name: 'Xorazm viloyati', short: 'Xorazm', lat: 41.55, lng: 60.6333 },
  { id: 9, slug: 'qashqadaryo', name: 'Qashqadaryo viloyati', short: 'Qashqadaryo', lat: 38.8606, lng: 65.7891 },
  { id: 10, slug: 'surxondaryo', name: 'Surxondaryo viloyati', short: 'Surxondaryo', lat: 37.2242, lng: 67.2783 },
  { id: 11, slug: 'navoiy', name: 'Navoiy viloyati', short: 'Navoiy', lat: 40.1039, lng: 65.3739 },
  { id: 12, slug: 'jizzax', name: 'Jizzax viloyati', short: 'Jizzax', lat: 40.1158, lng: 67.8422 },
  { id: 13, slug: 'sirdaryo', name: 'Sirdaryo viloyati', short: 'Sirdaryo', lat: 40.4897, lng: 68.7842 },
  { id: 14, slug: 'qoraqalpogiston', name: "Qoraqalpog'iston Respublikasi", short: "Qoraqalpog'iston", lat: 42.46, lng: 59.61 }
];

export const regionBySlug = (s) => REGIONS.find((r) => r.slug === s) || null;
export const regionById = (id) => REGIONS.find((r) => r.id === Number(id)) || null;

// Ikki nuqta orasidagi masofa (km)
export function distKm(a, b) {
  const R = 6371, toR = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toR, dLng = (b.lng - a.lng) * toR;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Joylashuvga eng yaqin viloyat markazi
export function nearestRegion(pos) {
  let best = null, bd = Infinity;
  for (const r of REGIONS) { const d = distKm(pos, r); if (d < bd) { bd = d; best = r; } }
  return best;
}
