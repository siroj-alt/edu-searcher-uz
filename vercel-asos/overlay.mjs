// Build oldidan ishlaydi: GitHub'dagi yangi fayllarni (site/) loyihaga qo'shadi,
// keraksiz fayllarni o'chiradi va mavjud fayllarga tuzatishlarni qo'llaydi (site.config.mjs).
import { execSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync, rmSync, readdirSync, statSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const REPO = 'siroj-alt/edu-searcher-uz';
const BRANCH = 'v3-kabinetlar';
const ADMIN_DIR = process.env.ADMIN_DIR || '__admin__'; // haqiqiy nomi Vercel'dagi nusxada
const TMP = '.overlay-src';
const real = (p) => p.replace(/^app\/__admin__(\/|$)/, `app/${ADMIN_DIR}$1`);

rmSync(TMP, { recursive: true, force: true });
try {
  execSync(`git clone --quiet --depth 1 --branch ${BRANCH} https://github.com/${REPO}.git ${TMP}`, { stdio: 'inherit' });
} catch {
  console.log('overlay: git clone ishlamadi, arxiv yuklanmoqda');
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true });
  execSync(`curl -fsSL https://codeload.github.com/${REPO}/tar.gz/refs/heads/${BRANCH} | tar xz --strip-components=1 -C ${TMP}`, { stdio: 'inherit', shell: '/bin/bash' });
}
let sha = '';
try { sha = execSync(`git -C ${TMP} rev-parse --short HEAD`).toString().trim(); } catch { sha = 'arxiv'; }

let copied = 0;
(function walk(dir, rel) {
  for (const name of readdirSync(dir)) {
    const from = join(dir, name);
    const relPath = rel ? `${rel}/${name}` : name;
    if (statSync(from).isDirectory()) { walk(from, relPath); continue; }
    const to = real(relPath);
    mkdirSync(dirname(resolve(to)), { recursive: true });
    cpSync(from, to);
    copied++;
  }
})(join(TMP, 'site'), '');

const cfg = (await import(pathToFileURL(resolve(TMP, 'site.config.mjs')).href)).default;
for (const f of cfg.delete || []) rmSync(real(f), { recursive: true, force: true });

const errors = [];
for (const p of cfg.patches || []) {
  const file = real(p.file);
  if (!existsSync(file)) { errors.push(`${file}: fayl topilmadi`); continue; }
  const text = readFileSync(file, 'utf8');
  const want = p.count || 1;
  let n, out;
  if (p.re) {
    const re = new RegExp(p.re.source, p.re.flags.includes('g') ? p.re.flags : p.re.flags + 'g');
    n = (text.match(re) || []).length;
    out = text.replace(re, p.replace);
  } else {
    const parts = text.split(p.find);
    n = parts.length - 1;
    out = parts.join(p.replace);
  }
  if (n !== want) { errors.push(`${file}: ${n} marta topildi (kutilgan ${want}): ${String(p.find || p.re).slice(0, 90)}`); continue; }
  writeFileSync(file, out);
}
rmSync(TMP, { recursive: true, force: true });
if (errors.length) { console.error('overlay XATO:\n' + errors.join('\n')); process.exit(1); }
console.log(`overlay: ${sha}: ${copied} ta fayl, ${(cfg.delete || []).length} ta o'chirildi, ${(cfg.patches || []).length} ta tuzatish`);
