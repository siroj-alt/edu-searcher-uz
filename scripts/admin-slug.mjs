// Build oldidan ishlaydi. Admin panelning yashirin manzili ochiq repoda saqlanmaydi:
// ADMIN_SLUG muhit o'zgaruvchisi berilsa, `app/__admin__` papkasi `app/boshqaruv-<ADMIN_SLUG>`
// deb qayta nomlanadi va fayllardagi `__ADMIN_SLUG__` belgisi shu qiymatga almashtiriladi.
// Berilmasa — admin panel yo'naltirilmaydi (`__admin__` papkasi Next.js uchun yopiq).
import { existsSync, renameSync, readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const slug = (process.env.ADMIN_SLUG || '').trim();
if (!slug) { console.log('admin-slug: ADMIN_SLUG berilmagan, admin panel o\'chiq'); process.exit(0); }
if (!/^[a-z0-9]{6,40}$/i.test(slug)) { console.error('admin-slug: ADMIN_SLUG faqat harf/raqam (6-40 belgi) bo\'lishi kerak'); process.exit(1); }

const from = 'app/__admin__', to = `app/boshqaruv-${slug}`;
if (existsSync(from)) renameSync(from, to);

let n = 0;
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next' || name === '.git') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    if (!/\.(js|mjs|jsx|css|json)$/.test(name)) continue;
    const t = readFileSync(p, 'utf8');
    if (t.includes('__ADMIN_SLUG__')) { writeFileSync(p, t.split('__ADMIN_SLUG__').join(slug)); n++; }
  }
})('.');
console.log(`admin-slug: /boshqaruv-${slug.slice(0, 2)}… ${n} ta fayl yangilandi`);
