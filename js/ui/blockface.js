// 블록 인물 도트 초상: 힉스필드 SD 일러스트 대신 코드로 그린 블록 인물 (전신 15×28칸)
// 위쪽 15×15칸만 잘라 보면 얼굴 아바타, 전체를 보면 전신 카드예요.
const W = 15, H = 28, S = 6; // 칸 크기 6px → 90×168 이미지
const cache = new Map();
const shade = (hex, k = 0.14) => { const n = parseInt(String(hex || '#e8b48a').replace('#', ''), 16); const f = (v) => Math.max(0, Math.round(v * (1 - k))); return `#${((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0')}`; };

export function hash(s) {
  let h = 2166136261;
  for (const ch of String(s || 'x')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}
const pickH = (arr, h, salt = 0) => arr[((h >>> salt) ^ (h >>> (salt + 7))) % arr.length];

// 얼굴 9×9 (블록 인물 시안과 같은 규칙)
function face(px, ox, oy, s) {
  const p = (x, y, c, w = 1, h = 1) => px(ox + x, oy + y, c, w, h);
  p(0, 0, s.skin, 9, 9);
  if (!s.cap) { p(0, 0, s.hair, 9, 2); if (s.bang) p(0, 2, s.hair, s.bang, 1); }
  const dk = '#1b1b2e', br = s.brow || s.hair, sh = shade(s.skin), ex = s.expr || null;
  // 표정이 있으면 눈썹·눈·입을 덮어써요: happy(웃는 눈) / sad(처진 눈썹) / angry(찌푸린 눈썹) / hurt(처진 눈썹+반창고)
  const browK = ex === 'sad' || ex === 'hurt' ? 'sad' : ex === 'angry' ? 'angry' : s.browK;
  if (browK === 'thick') { p(1, 3, br, 3, 1); p(5, 3, br, 3, 1); }
  else if (browK === 'up') { p(1, 3, br); p(2, 2, br); p(6, 2, br); p(7, 3, br); }
  else if (browK === 'sad') { p(1, 2, br); p(2, 3, br, 2, 1); p(5, 3, br, 2, 1); p(7, 2, br); }
  else if (browK === 'angry') { p(1, 3, br); p(2, 4 - 1, br, 2, 1); p(5, 3, br, 2, 1); p(7, 3, br); p(3, 4, br); p(5, 4, br); }
  else { p(1, 3, br, 2, 1); p(6, 3, br, 2, 1); }
  const eyeK = ex === 'happy' ? 'arc' : s.eyeK;
  if (eyeK === 'arc') { p(1, 5, dk); p(2, 4, dk, 2, 1); p(4 + 2, 4, dk, 2, 1); p(7, 5, dk); }
  else if (eyeK === 'dot') { p(2, 5, dk); p(6, 5, dk); }
  else if (eyeK === 'wide') { p(1, 5, dk, 2, 1); p(6, 5, dk, 2, 1); }
  else { p(2, 4, dk, 1, 2); p(6, 4, dk, 1, 2); p(2, 4, '#ffffff'); p(6, 4, '#ffffff'); }
  if (ex === 'sad' || ex === 'hurt') { p(2, 6, '#7ec8ff'); } // 눈물 한 방울
  if (s.glasses) { p(1, 3, s.glasses, 3, 1); p(5, 3, s.glasses, 3, 1); p(4, 3, s.glasses); p(0, 3, s.glasses); p(8, 3, s.glasses); }
  if (s.blush !== false) { p(0, 6, '#f29b8a'); p(8, 6, '#f29b8a'); }
  // 코 · 턱 그림자 · 주름 · 주근깨 · 점 · 흉터
  if (s.noseK === 'dot') p(4, 5, sh); else if (s.noseK === 'tall') { p(4, 4, sh); p(4, 5, sh); } else if (s.noseK === 'wide') p(3, 5, sh, 3, 1);
  p(0, 8, sh); p(8, 8, sh);
  if (s.wrinkle) { p(2, 6, sh); p(6, 6, sh); p(1, 5, sh); p(7, 5, sh); }
  if (s.freckle) { p(1, 6, sh); p(3, 6, sh); p(5, 6, sh); p(7, 6, sh); }
  if (s.mole) p(s.mole === 'l' ? 1 : 7, 7, '#3a2a1c');
  if (s.scar) { p(7, 1, '#d98a7a'); p(7, 2, '#d98a7a'); }
  if (ex === 'hurt') { p(1, 1, '#fbf8ee', 3, 2); p(2, 1, '#e0525a'); }
  if (s.mustache) p(2, 6, s.mustache, 5, 1);
  if (s.beard) { p(0, 7, s.beard, 1, 2); p(8, 7, s.beard, 1, 2); p(1, 8, s.beard, 7, 1); }
  const my = s.mustache ? 7 : 6, mo = '#7a2e2a';
  if (ex === 'happy') { p(2, my, mo); p(3, Math.min(8, my + 1), '#e0525a', 3, 1); p(6, my, mo); }
  else if (ex === 'sad' || ex === 'hurt') { p(2, Math.min(8, my + 1), mo); p(3, my, mo, 3, 1); p(6, Math.min(8, my + 1), mo); }
  else if (ex === 'angry') p(3, my, mo, 3, 1);
  else if (s.smile === 'open') { p(3, my, dk, 3, 1); p(4, Math.min(8, my + 1), '#e0525a'); }
  else if (s.smile === 'flat') p(3, my, mo, 3, 1);
  else if (s.smile === 'grin') { p(2, my, mo); p(3, Math.min(8, my + 1), mo, 3, 1); p(6, my, mo); }
  else { p(3, my, mo); p(4, Math.min(8, my + 1), mo); p(5, my, mo); }
}

export function drawFigure(s) {
  const key = JSON.stringify(s);
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = W * S; c.height = H * S;
  const g = c.getContext('2d');
  const px = (x, y, col, w = 1, h = 1) => { if (!col) return; g.fillStyle = col; g.fillRect(x * S, y * S, w * S, h * S); };
  // 뒷머리 (긴 머리는 어깨까지) · 후드
  if (!s.cap && s.hairStyle === 'long') px(2, 3, s.hair, 11, 8);
  if (s.hood) px(2, 2, s.hood, 11, 11);
  // 팔 (소매 → 손)
  const sl = s.sleeve === 'short' ? 3 : 6;
  for (const x of [0, 13]) { px(x, 13, s.sleeveColor || s.top, 2, sl); px(x, 13 + sl, s.skin, 2, 7 - sl); }
  // 몸통
  px(2, 12, s.top, 11, 8);
  if (s.shirt) px(6, 12, s.shirt, 3, 4);
  if (s.tie) px(7, 13, s.tie, 1, 5);
  if (s.zip) px(7, 12, s.zip, 1, 8);
  if (s.trim) { px(6, 12, s.trim, 3, 1); px(7, 13, s.trim, 1, 7); }
  if (s.chest) px(4, 14, s.chest, 2, 2);
  if (s.badge) px(9, 14, s.badge, 2, 1);
  // 허리 · 다리
  px(2, 20, s.belt || s.pants, 11, 1);
  px(3, 21, s.pants, 4, 5); px(8, 21, s.pants, 4, 5);
  if (s.socks) { px(3, 24, s.socks, 4, 2); px(8, 24, s.socks, 4, 2); }
  px(2, 26, s.shoes, 5, 2); px(8, 26, s.shoes, 5, 2);
  // 목 · 머리 · 귀
  px(6, 11, s.skin, 3, 1);
  px(2, 6, s.skin, 1, 2); px(12, 6, s.skin, 1, 2);
  face(px, 3, 3, s);
  if (!s.cap) {
    px(3, 2, s.hair, 9, 1);
    if (s.hairStyle === 'curly') { px(3, 1, s.hair, 2, 1); px(6, 1, s.hair, 3, 1); px(10, 1, s.hair, 2, 1); }
    if (s.hairStyle === 'long' || s.hairStyle === 'side') { px(3, 3, s.hair, 1, 4); px(11, 3, s.hair, 1, s.hairStyle === 'long' ? 6 : 3); }
  } else {
    px(3, 4, s.sideburn || s.hair, 1, 2); px(11, 4, s.sideburn || s.hair, 1, 2); // 모자 아래 구레나룻 (나이 들면 희끗)
    px(4, 1, s.cap, 7, 1); px(3, 2, s.cap, 9, 2);
    px(2, 4, s.bill || s.cap, 11, 1);
    if (s.capLogo) px(7, 2, s.capLogo, 1, 2);
  }
  if (s.headset) { px(2, 2, '#22252e', 11, 1); px(2, 3, '#22252e', 1, 5); px(12, 3, '#22252e', 1, 5); px(2, 8, '#e8452c', 2, 1); }
  // 손에 든 것
  if (s.item === 'glove') px(13, 18, '#8b5a2b', 2, 3);
  if (s.item === 'bat') { px(1, 6, '#d8b27a', 1, 10); px(1, 16, '#3b2a1a', 1, 3); }
  if (s.item === 'clip') { px(11, 16, '#b98b55', 3, 4); px(12, 17, '#fbf8ee', 1, 2); }
  if (s.item === 'mic') { px(13, 15, '#2a2a33', 2, 3); px(13, 14, '#9aa3b5', 2, 1); }
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
}

// ───────── 생김새 규칙 ─────────
const SKIN = {
  k: ['#f2c49b', '#e8b48a', '#f5cfaa', '#eab98f'], jp: ['#f3c8a0', '#ecbc92', '#f6d2ae'],
  lat: ['#d9a273', '#c98d5f', '#b97c52'], w: ['#f6d3b5', '#f1c6a2', '#f8dcc4'], blk: ['#8d5a3b', '#6e4429', '#7b4c31'],
};
const HAIR = {
  k: ['#15121a', '#2a1d16', '#1d1a22', '#3a2a1c'], jp: ['#15121a', '#2a1d16', '#3a2a1c'],
  lat: ['#15121a', '#2a1d16', '#3a2a1c'], w: ['#6b4a2b', '#c9a15a', '#3a2a1c', '#a0522d', '#d8b878'], blk: ['#0f0d12', '#1d1a22'],
};
const GRAY = ['#9a9aa3', '#b8b8c0', '#7d7d88'];
export const lighten = (hex, k = 0.5) => {
  const n = parseInt(String(hex || '#888888').replace('#', ''), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
  const f = (v) => Math.round(v + (255 - v) * k);
  return `#${((f(r) << 16) | (f(gg) << 8) | f(b)).toString(16).padStart(6, '0')}`;
};

// 사람 기본(피부·머리·수염) — grp: k/jp/lat/w/blk
export function looks(id, grp = 'k', age = 27, opts = {}) {
  const h = hash(id);
  const g = SKIN[grp] ? grp : 'k';
  const old = age >= 36 || (age >= 33 && h % 3 === 0);
  const hair = old && h % 2 === 0 ? pickH(GRAY, h, 3) : pickH(HAIR[g], h, 5);
  const beardOk = age >= 24 && !opts.noBeard;
  return {
    skin: pickH(SKIN[g], h, 1), hair,
    hairStyle: opts.hairStyle || pickH(['short', 'short', 'side', 'buzz', 'curly'], h, 9),
    bang: h % 4 === 0 ? 3 : h % 4 === 1 ? 5 : 0,
    beard: beardOk && (h >>> 11) % 7 === 0 ? hair : null,
    mustache: beardOk && age >= 30 && (h >>> 13) % 5 === 0 ? hair : null,
    blush: age <= 23,
    eyeK: pickH(['tall', 'tall', 'dot', 'wide'], h, 15),
    browK: pickH(['n', 'n', 'thick', 'up'], h, 17),
    smile: pickH(['smile', 'smile', 'flat', 'grin', 'open'], h, 19),
    noseK: pickH(['none', 'dot', 'dot', 'tall', 'wide'], h, 21),
    wrinkle: age >= 34,
    sideburn: age >= 35 && h % 2 === 0 ? pickH(GRAY, h, 4) : null,
    freckle: age <= 27 && (h >>> 3) % 5 === 0,
    mole: (h >>> 6) % 9 === 0 ? ((h >>> 8) % 2 ? 'l' : 'r') : null,
    scar: age >= 24 && (h >>> 10) % 14 === 0,
  };
}
