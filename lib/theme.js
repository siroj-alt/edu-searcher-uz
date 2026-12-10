// Mavzu (yorug'/qorong'u) sozlamasi: server va mijoz uchun umumiy
export const THEME_KEY = 'es-theme';
export const PALETTE_KEY = 'es-palette';
// Rang mavzulari: [id, uz nomi, ru nomi, namuna ranglar, yorug' fon, qorong'u fon]
export const PALETTES = [
  ['yalpiz', 'Yalpiz', 'Мята', ['#0F7B55', '#3BE2A6', '#F5FAF7'], '#F5FAF7', '#07130E'],
  ['samarqand', 'Samarqand', 'Самарканд', ['#1F3FAE', '#1FB5B0', '#E7B84A'], '#F3F6FB', '#0A1022'],
  ['atlas', 'Atlas', 'Атлас', ['#A3195B', '#F2B705', '#FBF6F9'], '#FBF6F9', '#160A12'],
  ['okean', 'Okean', 'Океан', ['#0E7490', '#38BDF8', '#5EEAD4'], '#F2F8FA', '#071418'],
  ['orik', "O'rik", 'Абрикос', ['#C2410C', '#F59E0B', '#FFF8F2'], '#FFF8F2', '#150D07']
];
const BG = JSON.stringify(Object.fromEntries(PALETTES.map((p) => [p[0], [p[4], p[5]]])));

// Sahifa chizilishidan oldin ishlaydigan skript: birinchi ochilishda doim yorug' rejim, foydalanuvchi tanlasa o'sha saqlanadi
export const THEME_SCRIPT = `(function(){try{var k='${THEME_KEY}',s=localStorage.getItem(k),t=s==='dark'?'dark':'light';document.documentElement.dataset.theme=t;var B=${BG},p=localStorage.getItem('${PALETTE_KEY}');if(!B[p])p='yalpiz';if(p!=='yalpiz')document.documentElement.dataset.palette=p;var c=B[p][t==='dark'?1:0];var f=function(){document.querySelectorAll('meta[name="theme-color"]').forEach(function(x){x.setAttribute('content',c)})};f();document.addEventListener('DOMContentLoaded',f);}catch(e){document.documentElement.dataset.theme='light';}})();`;
