export const CAT_COLORS = { english: '#FF6B6B', ielts: '#7950F2', it: '#12B886', math: '#F59F00', russian: '#228BE6', chinese: '#E64980', korean: '#1098AD', german: '#495057', arabic: '#2B8A3E', sat: '#D6336C' };
export const CAT_GLYPH = { english: 'Aa', ielts: '7.5', it: '</>', math: '∑', russian: 'Яя', chinese: '中', korean: '한', german: 'De', arabic: 'ع', sat: 'SAT' };
export const colorFor = (s) => CAT_COLORS[s] || '#0F2A1F';
export const initials = (n) => (n || '').replace(/[^\p{L}\p{N} ]/gu, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'E';
export const tel = (p) => 'tel:' + p.replace(/[^\d+]/g, '');
export const url = (u) => (/^https?:\/\//i.test(u) ? u : 'https://' + u);
export const host = (u) => u.replace(/^https?:\/\//i, '').replace(/\/$/, '');
export const fmtKm = (k) => (k < 1 ? Math.round(k * 1000) + ' m' : k.toFixed(1) + ' km');
