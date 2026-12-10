// Minimal QR kod generatori (bayt rejimi, xatoni tuzatish darajasi M, 1–10 versiyalar). Tashqi kutubxonasiz.
// qrMatrix(text) -> { size, rows: boolean[][] };  qrPath(rows) -> SVG path (1x1 katakchalar)
const ECM = [null, [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0], [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]];
const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const EXP = new Array(512); const LOG = new Array(256);
(() => { let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function rsGen(n) { let g = [1]; for (let i = 0; i < n; i++) { const ng = new Array(g.length + 1).fill(0); for (let j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= mul(g[j], EXP[i]); } g = ng; } return g; }
function rsEc(data, n) {
  const g = rsGen(n); const r = new Array(n).fill(0);
  for (const d of data) { const f = d ^ r[0]; r.shift(); r.push(0); for (let i = 0; i < n; i++) r[i] ^= mul(g[i + 1], f); }
  return r;
}
function utf8(str) {
  const out = []; const s = String(str);
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c >= 0xd800 && c < 0xdc00 && i + 1 < s.length) c = 0x10000 + ((c - 0xd800) << 10) + (s.charCodeAt(++i) - 0xdc00);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return out;
}
function bch(v, poly, deg) { let x = v << deg; const top = Math.floor(Math.log2(poly)); while (x && Math.floor(Math.log2(x)) >= top) x ^= poly << (Math.floor(Math.log2(x)) - top); return (v << deg) | x; }

export function qrMatrix(text) {
  const bytes = utf8(text);
  let ver = 1;
  for (; ver <= 10; ver++) { const e = ECM[ver]; const cap = e[1] * e[2] + e[3] * e[4]; const cc = ver < 10 ? 8 : 16; if (4 + cc + bytes.length * 8 <= cap * 8) break; }
  if (ver > 10) throw new Error('QR: matn juda uzun');
  const [ecn, b1, d1, b2, d2] = ECM[ver];
  const total = b1 * d1 + b2 * d2;
  const bits = [];
  const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); for (const b of bytes) put(b, 8);
  put(0, Math.min(4, total * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0; data.length < total; p++) data.push(p % 2 ? 0x11 : 0xec);
  const blocks = []; let o = 0;
  for (let i = 0; i < b1 + b2; i++) { const n = i < b1 ? d1 : d2; const d = data.slice(o, o + n); o += n; blocks.push({ d, e: rsEc(d, ecn) }); }
  const cw = [];
  for (let i = 0; i < Math.max(d1, d2); i++) for (const b of blocks) if (i < b.d.length) cw.push(b.d[i]);
  for (let i = 0; i < ecn; i++) for (const b of blocks) cw.push(b.e[i]);

  const size = ver * 4 + 17;
  const M = Array.from({ length: size }, () => new Array(size).fill(null));
  const fin = (r, c) => { for (let i = -1; i <= 7; i++) for (let j = -1; j <= 7; j++) { const y = r + i, x = c + j; if (y < 0 || x < 0 || y >= size || x >= size) continue; M[y][x] = i >= 0 && i <= 6 && j >= 0 && j <= 6 && (i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4)); } };
  fin(0, 0); fin(0, size - 7); fin(size - 7, 0);
  for (let i = 8; i < size - 8; i++) { M[6][i] = i % 2 === 0; M[i][6] = i % 2 === 0; }
  const al = ALIGN[ver];
  for (const r of al) for (const c of al) {
    if (M[r][c] !== null) continue;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) M[r + i][c + j] = Math.max(Math.abs(i), Math.abs(j)) !== 1;
  }
  M[size - 8][8] = true; // qora modul
  // format va versiya joylarini band qilish
  const reserve = [];
  for (let i = 0; i < 9; i++) { if (M[8][i] === null) { M[8][i] = false; reserve.push([8, i]); } if (M[i][8] === null) { M[i][8] = false; reserve.push([i, 8]); } }
  for (let i = 0; i < 8; i++) { if (M[8][size - 1 - i] === null) M[8][size - 1 - i] = false; if (M[size - 1 - i][8] === null) M[size - 1 - i][8] = false; }
  if (ver >= 7) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { M[i][size - 11 + j] = false; M[size - 11 + j][i] = false; }
  const fixed = M.map((row) => row.map((v) => v !== null));

  // ma'lumot bitlarini zigzag joylash
  const dbits = []; for (const c of cw) for (let i = 7; i >= 0; i--) dbits.push((c >>> i) & 1);
  let k = 0; let up = true;
  for (let c = size - 1; c > 0; c -= 2) {
    if (c === 6) c--;
    for (let n = 0; n < size; n++) {
      const r = up ? size - 1 - n : n;
      for (let d = 0; d < 2; d++) { const x = c - d; if (!fixed[r][x]) { M[r][x] = k < dbits.length ? dbits[k] === 1 : false; k++; } }
    }
    up = !up;
  }

  const MASKS = [(r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0, (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0];
  const build = (m) => {
    const A = M.map((row, r) => row.map((v, c) => (fixed[r][c] ? v : v !== MASKS[m](r, c))));
    const f = bch((0 << 3) | m, 0x537, 10) ^ 0x5412; // M = 00
    const fb = (i) => ((f >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) A[8][i] = fb(14 - i);
    A[8][7] = fb(8); A[8][8] = fb(7); A[7][8] = fb(6);
    for (let i = 9; i <= 14; i++) A[14 - i][8] = fb(14 - i);
    for (let i = 0; i <= 7; i++) A[size - 1 - i][8] = fb(14 - i);
    for (let i = 8; i <= 14; i++) A[8][size - 15 + i] = fb(14 - i);
    A[size - 8][8] = true;
    if (ver >= 7) {
      const v = bch(ver, 0x1f25, 12);
      for (let i = 0; i < 18; i++) { const b = ((v >>> i) & 1) === 1; const a = Math.floor(i / 3), cc = (i % 3) + size - 11; A[a][cc] = b; A[cc][a] = b; }
    }
    return A;
  };
  const penalty = (A) => {
    let p = 0; const n = A.length;
    for (let r = 0; r < n; r++) for (const line of [A[r], A.map((row) => row[r])]) {
      let run = 1; for (let i = 1; i < n; i++) { if (line[i] === line[i - 1]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; }
      const s = line.map((v) => (v ? 1 : 0)).join('');
      p += 40 * ((s.match(/(?=10111010000|00001011101)/g) || []).length);
    }
    for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) { const v = A[r][c]; if (v === A[r][c + 1] && v === A[r + 1][c] && v === A[r + 1][c + 1]) p += 3; }
    const dark = A.flat().filter(Boolean).length; p += Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
    return p;
  };
  let best = null, bp = Infinity;
  for (let m = 0; m < 8; m++) { const A = build(m); const pp = penalty(A); if (pp < bp) { bp = pp; best = A; } }
  return { size, rows: best };
}

// SVG uchun bitta path: har bir qora qator bo'lagi to'rtburchak
export function qrPath(rows) {
  let d = '';
  rows.forEach((row, r) => { let c = 0; while (c < row.length) { if (row[c]) { const s = c; while (c < row.length && row[c]) c++; d += `M${s} ${r}h${c - s}v1h-${c - s}z`; } else c++; } });
  return d;
}
