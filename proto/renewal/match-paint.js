// 경기 장면 시안: 그림 부위를 이어 움직이는 중계 화면 (투구·스윙·투수 뒤·클로즈업·외야·관중·1루·중계석)
(() => {
const R = '../../assets/ui/rig/', V = 11;
// 왼손 타자 (?lh=1): 1루 쪽 타석에 섬. 투수 뒤·관중석 화면은 타자만 거울처럼 반대 타석으로, 덕아웃 화면은 3루 쪽에서 본 화면(세상을 뒤집지 않음 → 투수·포수 손은 그대로)
const LEFTY = /[?&]lh=1/.test(location.search);
// 장면 선택지: 본 게임(embed)은 목록의 o, 시험은 ?o= — 'ibb' 고의사구(포수가 옆으로 비켜 서서 받음), 'bunt' 번트 자세,
// 번트 결과 'out'(희생번트·번트 아웃: 1루 아웃) · 'safe'(번트 안타) · 'fail2'/'fail3'(선행 주자가 2루/3루에서 아웃)
const TESTO = (location.search.match(/[?&]o=([a-z0-9]+)/) || [])[1] || null;
let SHOTO = TESTO;
// 담장 광고판: 본 게임이 넘겨 준 목록(?ads=) — 홈이면 계약한 스폰서, 원정이면 상대 구단 광고판, 계약이 없으면 '광고 모집 중'
// 시험 화면(목록 없음)은 배경 그림 그대로. [x, y, 폭, 높이, 기울기°] 배경 그림 좌표
const ADS = (() => { try { const a = JSON.parse(new URLSearchParams(location.search).get('ads') || 'null'); return Array.isArray(a) && a.length ? a.slice(0, 8) : null; } catch (e) { return null; } })();
const ADIMG = {};
if (ADS) for (const a of ADS) if (a.logo && /^https?:|^\.\.?\//.test(a.logo) && !ADIMG[a.logo]) { const im = new Image(); im.src = a.logo; ADIMG[a.logo] = im; }
const ADR = {
  cf: [[266, 269, 132, 16], [410, 269, 132, 16], [558, 269, 132, 16], [702, 269, 132, 16]],          // 투수 뒤: 홈 뒤 그물 아래 벽
  side: [[18, 252, 150, 17], [184, 252, 150, 17], [350, 252, 150, 17], [516, 252, 150, 17]],        // 옆·덕아웃: 외야 쪽 벽
  stand: [[205, 189, 120, 10, 3.2], [338, 182, 124, 10, 1.2], [632, 182, 124, 10, -1.2], [770, 189, 120, 10, -3.2]],   // 관중석: 외야 담장 (가운데 검은 벽은 비움)
  of: [[100, 284, 150, 28], [268, 286, 136, 28], [696, 286, 136, 28], [858, 284, 150, 28]],        // 외야: 담장 판
};
function drawAds(bg) {
  const R0 = ADS && ADR[bg]; if (!R0) return;
  R0.forEach(([x, y, w, h, rot], i) => {
    const a = ADS[i % ADS.length], cx = x + w / 2, cy = y + h / 2;
    ctx.save(); ctx.translate(cx, cy); if (rot) ctx.rotate(rot * D); if (CAM && CAM.mirror) ctx.scale(-1, 1);   // 거울 화면에서도 글자는 바로 읽히게
    ctx.fillStyle = a.bg || '#f3ecdc'; ctx.strokeStyle = 'rgba(30,22,10,.45)'; ctx.lineWidth = Math.max(0.8, h * 0.06);
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.18) : ctx.rect(-w / 2, -h / 2, w, h); ctx.fill(); ctx.stroke();
    let tx = 0, tw = w * 0.9; const li = a.logo && ADIMG[a.logo];
    if (li && li.complete && li.naturalWidth) { const ls = Math.min(h * 0.86, w * 0.3); ctx.drawImage(li, -w / 2 + h * 0.12, -ls / 2, ls, ls); tx = (ls + h * 0.12) / 2; tw = w - ls - h * 0.4; }
    let px = h * 0.62; const txt = String(a.t || '').slice(0, 14);
    ctx.font = `${px}px Cafe24Ssurround, sans-serif`; while (ctx.measureText(txt).width > tw && px > 4) { px -= 0.5; ctx.font = `${px}px Cafe24Ssurround, sans-serif`; }
    ctx.fillStyle = a.fg || '#3a2a18'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, tx, h * 0.04);
    ctx.fillStyle = 'rgba(70,40,10,.16)'; ctx.fillRect(-w / 2, -h / 2, w, h);   // 저녁 빛에 맞게 살짝 눌러 배경에 묻히게
    ctx.restore();
  });
}
let FORCECUR = null;
const CUR = () => FORCECUR || (PROG[prog] || [])[si];   // 지금 장면 이름 (buntCF 번트 자세, ibbCF 고의사구)
const NAMES = 'bat batL bf0 bf1 bf2 bf3 bfh bfs bft bg_1b bg_blur bg_booth bg_cf bg_crowd bg_of bg_side bg_stand bh0 bh1 bh2 bh3 bh4 bh5 bh6 bh7 bhL0 bhL1 bhL3 bhL4 bhL7 bhd bhdL bsh bshL bt0 bt1 btL caA0 caA1 caA2 caA3 caB0 caB1 caB2 caB3 cahand catA catB cball cf0 cf1 cfm cfs cft ch0 ch1 ch2 ch3 chand cmitt csh ct dug_rail f1a f1b f2a f2b f3a f3b ub0 ub1 cbh cbt ubh ubt bg_cub bg_cup cbH0 cbH1 cbH2 cbT cbF0 cbF1 cbS cpH0 cpH1 cpH2 cpT cpG cpB0 cpB1 cpB2 cpS cpGB dh0 dh1 dh2 dh3 dh4 dh5 dbt0 dbt1 dbt2 pkt5 pkt8 pkt9 pkt24 pkt33 pkt6 pkt11 fans_back fb0 fb1 fb2 fb3 fb4 fb5 fh0 fh1 fh2 fh3 fh4 fh5 fhd ftw pball pfist pgL pglove pglove2 ph0 ph1 ph2 ph3 ph4 ph5 ph6 ph7 phL0 phL1 phL3 phL4 phL7 phand pk0 pk1 pk2 pkb pkg pkh pks pkt psh pt0 pt1 ptL uf0 uf1 uff ufist ufs uft uh0 uh1 uh2 uh3 uopen upoint ush ut0 ut1'.split(' ');
const IMG = {};
// 2.5D: 같은 그림 배경·같은 장면·같은 움직임에 사람만 3D 선수(둥근 머리·알 몸통·떠 있는 손발)를 저녁 빛으로 구운 그림으로 바꿔 끼움
const R3 = '../../assets/ui/rig3d/', NAMES3 = 'bf0 bf2 bfh bfs bft bh0 bh1 bh2 bh3 bh4 bh5 bh6 bh7 bhd bhdL bsh bt0 bt1 caA0 caA1 caA2 caA3 caB0 caB1 caB2 caB3 cahand catA catB cbF0 cbF1 cbH0 cbH1 cbH2 cbS cbT cbh cbt cf0 cf1 cfm cfs cft ch0 ch1 ch2 ch3 chand cmitt cpG cpGB cpH0 cpH1 cpH2 cpS cpT csh ct dbt0 dbt1 dbt2 dh0 dh1 dh2 dh3 dh4 dh5 f1a f1b f2a f2b f3a f3b fhd pball pfist pgL pglove pglove2 ph0 ph1 ph2 ph3 ph4 ph5 ph7 phand pk0 pk2 pkb pkg pkh pks pkt pkt11 pkt24 pkt33 pkt5 pkt6 pkt8 pkt9 psh pt0 pt1 ub0 ub1 ubh ubt uf0 uf1 uff ufist ufs uft uh0 uh1 uh2 uh3 uopen upoint ush ut0 ut1'.split(' ');
const IMGP = {}, IMG3 = {};
let MODE3 = /[?&]m=3/.test(location.search);
function setMode(m) { MODE3 = !!m; for (const n of NAMES3) IMG[n] = MODE3 ? IMG3[n] : IMGP[n]; const b = document.getElementById('bCmp'); if (b) { b.textContent = MODE3 ? '그림으로 보기' : '2.5D로 보기'; b.classList.toggle('on', MODE3); } }
const BGS = { side: [1100, 471], cf: [1100, 471], of: [1100, 471], '1b': [1100, 471], booth: [1100, 471], stand: [1100, 471], crowd: [1100, 619], blur: [1100, 471], cub: [1100, 468], cubF: [1100, 468], cup: [1100, 468], cupF: [1100, 468] };
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
let VW = 0, VH = 0, DPR = 1;
function sizeCheck() {   // 앱 안 브라우저에서 화면 높이가 바뀌어도 늘 꽉 차게 (매 장면 확인)
  const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight, d = Math.min(devicePixelRatio || 1, 2);
  if (w !== VW || h !== VH || d !== DPR) { VW = w; VH = h; DPR = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
}

/* ---------- 이음 ---------- */
function track(keys) {
  const n = keys.length, dim = keys[0].length - 1, T = keys.map(k => k[0]), M = [];
  for (let i = 0; i < n; i++) {
    const m = [];
    for (let d = 1; d <= dim; d++) {
      if (i === 0 || i === n - 1) { m.push(0); continue; }
      const s0 = (keys[i][d] - keys[i-1][d]) / (T[i] - T[i-1]), s1 = (keys[i+1][d] - keys[i][d]) / (T[i+1] - T[i]);
      if (s0 * s1 <= 0) { m.push(0); continue; }
      let v = (keys[i+1][d] - keys[i-1][d]) / (T[i+1] - T[i-1]);
      const lim = 3 * Math.min(Math.abs(s0), Math.abs(s1)); if (Math.abs(v) > lim) v = Math.sign(v) * lim;
      m.push(v);
    }
    M.push(m);
  }
  return t => {
    if (t <= T[0]) return keys[0].slice(1);
    if (t >= T[n-1]) return keys[n-1].slice(1);
    let i = 0; while (t > T[i+1]) i++;
    const h = T[i+1] - T[i], u = (t - T[i]) / h, u2 = u*u, u3 = u2*u;
    const h00 = 2*u3 - 3*u2 + 1, h10 = u3 - 2*u2 + u, h01 = -2*u3 + 3*u2, h11 = u3 - u2, out = [];
    for (let d = 0; d < dim; d++) out.push(h00*keys[i][d+1] + h10*h*M[i][d] + h01*keys[i+1][d+1] + h11*h*M[i+1][d]);
    return out;
  };
}
const D = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const inW = (t, ws) => ws.some(w => t >= w[0] && t < w[1]);
const pick = (t, list, dflt) => { for (const [a, b, v] of list) if (t >= a && t < b) return v; return dflt; };
const env = (t, a, b) => (t <= a || t >= b) ? 0 : Math.sin(Math.PI * (t - a) / (b - a));
const sm = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
/* 몸통 줄이기: 큰 머리·떠 있는 손발은 그대로, 몸통만 짧게. 몸통 아래(pv)보다 위에 있는 것은 모두 SQ만큼 아래로 당김 */
const SQ = 0.74, HQ = 0.88;
const Yq = (y, pv) => y < pv ? pv + (y - pv) * SQ : y;
function sqTrack(f, pv, torso) { return t => { const v = f(t).slice(); v[1] = Yq(v[1], pv); if (torso && v.length > 4) v[4] *= SQ; return v; }; }
function squash(o) {
  if (!o || o._sq) return o; o._sq = 1;
  o.pTorso = sqTrack(o.pTorso, -15, 1); o.pHand = sqTrack(o.pHand, -15); o.pGlove = sqTrack(o.pGlove, -15);
  o.bTorso = sqTrack(o.bTorso, -14, 1); o.bHand = sqTrack(o.bHand, -14);
  o.cTorso = sqTrack(o.cTorso, -4); o.cMitt = sqTrack(o.cMitt, -4); o.cHand = sqTrack(o.cHand, -4);
  o.uTorso = sqTrack(o.uTorso, -18); o.uHandA = sqTrack(o.uHandA, -18); o.uHandB = sqTrack(o.uHandB, -18);
  return o;
}

/* ---------- 그리기 도구 ---------- */
function part(img, x, y, w, h, rot, sx, sy, a) {
  if (!img || !img.width) return;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot * D); ctx.scale(sx || 1, sy || 1);
  if (a != null) ctx.globalAlpha *= a;
  ctx.drawImage(img, -w/2, -h/2, w, h); ctx.restore();
}
// ── 손가락이 보이는 손 (머리 위로 번쩍 든 손·심판 신호용). 동그란 손만 높이 뜨면 공처럼 보여서, 손가락·엄지·주먹 마디를 그려 손으로 읽히게 함
const HANDK = {};
function handSprite(kind) {   // 'open' 편 손바닥 | 'fist' 주먹 | 'point' 검지 세운 손. 200×200, 손목이 아래
  if (HANDK[kind]) return HANDK[kind];
  const c = document.createElement('canvas'); c.width = c.height = 200; const g = c.getContext('2d');
  const OUT = '#8c4a2e', cap = (x1, y1, x2, y2, w) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
  const shapes = [];   // [모양 그리기, 두께]
  if (kind === 'open') {
    shapes.push(() => { g.beginPath(); g.ellipse(100, 128, 44, 42, 0, 0, 7); }, null);
    for (const [ox, a, L] of [[-30, -20, 50], [-10, -6, 60], [10, 6, 58], [29, 19, 47]]) { const r = a * Math.PI / 180; shapes.push(['cap', 100 + ox, 112, 100 + ox + Math.sin(r) * L, 112 - Math.cos(r) * L, 24]); }
    shapes.push(['cap', 64, 136, 40, 104, 26]);
  } else {
    shapes.push(() => { g.beginPath(); g.ellipse(100, 118, 50, 44, 0, 0, 7); }, null);
    for (const x of [66, 89, 112, 135]) shapes.push(() => { g.beginPath(); g.arc(x, 86, 17, 0, 7); }, null);
    if (kind === 'point') shapes.push(['cap', 72, 84, 66, 22, 25]);
  }
  const drawAll = (stroke) => { for (const s of shapes) { if (!s) continue; if (Array.isArray(s)) { if (stroke) { g.strokeStyle = OUT; cap(s[1], s[2], s[3], s[4], s[5] + 9); } else { g.strokeStyle = g.fillStyle; cap(s[1], s[2], s[3], s[4], s[5]); } } else { s(); if (stroke) { g.lineWidth = 9; g.strokeStyle = OUT; g.stroke(); } else g.fill(); } } };
  drawAll(true);
  const gr = g.createRadialGradient(82, 92, 10, 100, 115, 95); gr.addColorStop(0, '#fbd6bc'); gr.addColorStop(0.6, '#f1b08e'); gr.addColorStop(1, '#df9472'); g.fillStyle = gr; drawAll(false);
  g.strokeStyle = 'rgba(140,74,46,.55)'; g.lineWidth = 3; g.lineCap = 'round';
  if (kind === 'open') { for (const x of [80, 100, 120]) { g.beginPath(); g.moveTo(x, 108); g.lineTo(x + (x - 100) * 0.08, 96); g.stroke(); } g.beginPath(); g.arc(98, 142, 22, 3.6, 5.6); g.stroke(); }
  else { for (const x of [77, 100, 123]) { g.beginPath(); g.moveTo(x, 92); g.lineTo(x, 112); g.stroke(); }
    g.strokeStyle = OUT; g.lineWidth = 31; g.lineCap = 'round'; g.beginPath(); g.moveTo(58, 132); g.quadraticCurveTo(84, 140, 112, 122); g.stroke();   // 앞으로 감은 엄지
    g.strokeStyle = '#f3b796'; g.lineWidth = 22; g.stroke(); }
  return (HANDK[kind] = c);
}
function towel(x1, y1, x2, y2, t, ph, col) {   // 두 손 사이에 펼쳐 흔드는 응원 수건 (팀 색 + 흰 줄)
  const w = Math.hypot(x2 - x1, y2 - y1), sag = w * (0.14 + 0.07 * Math.sin(t * 9 + ph)), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, h = w * 0.26;
  ctx.save(); ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my - sag * 0.5, x2, y2); ctx.lineTo(x2 + w * 0.04, y2 + h); ctx.quadraticCurveTo(mx, my + h + sag * (0.6 + 0.3 * Math.sin(t * 11 + ph)), x1 - w * 0.04, y1 + h); ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = Math.max(1.5, w * 0.03); ctx.strokeStyle = 'rgba(60,20,10,.75)'; ctx.stroke();
  ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = h * 0.16;
  ctx.beginPath(); ctx.moveTo(x1 - w * 0.1, y1 + h * 0.55); ctx.quadraticCurveTo(mx, my + h * 0.55 + sag * 0.1, x2 + w * 0.1, y2 + h * 0.55); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(mx - w, my + h * 0.8, w * 2, h);
  ctx.restore();
}
const rotv = (x, y, deg) => { const c = Math.cos(deg*D), s = Math.sin(deg*D); return [x*c - y*s, x*s + y*c]; };
function shadow(x, y, w, a) {
  ctx.save(); ctx.translate(x + w * 0.32, y); ctx.scale(1.45, 0.26);   // 저녁 해가 왼쪽 위에 있어 그림자가 오른쪽으로 길게 누움
  const g = ctx.createRadialGradient(-w * 0.2, 0, 0, 0, 0, w); g.addColorStop(0, `rgba(48,22,12,${0.44*a})`); g.addColorStop(0.55, `rgba(48,22,12,${0.22*a})`); g.addColorStop(1, 'rgba(48,22,12,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w, 0, 7); ctx.fill(); ctx.restore();
}
function mixAt(t, w) { if (!w) return 0; const [a0, a1, b0, b1] = w; if (t < a0) return 0; if (t < a1) return (t - a0) / (a1 - a0); if (t < b0) return 1; if (t < b1) return 1 - (t - b0) / (b1 - b0); return 0; }
function drawTorso(i0, i1, mix, x, y, w0, h0, w1, h1, tilt, sx, sy) {
  const squeeze = 1 - 0.14 * Math.sin(Math.PI * clamp(mix, 0, 1));
  const a0 = Math.min(1, 2 * (1 - mix)), a1 = Math.min(1, 2 * mix);
  if (a0 > 0) part(i0, x, y, w0, h0, tilt, sx * squeeze, sy, a0);
  if (a1 > 0) part(i1, x, y, w1, h1, tilt, sx * squeeze, sy, a1);
}
const breathe = (t, on, ph) => on ? Math.sin(t * 3.1 + ph) * 0.012 : 0;
function ballDot(x, y, r, a) {
  ctx.save(); if (a != null) ctx.globalAlpha *= a;
  const g = ctx.createRadialGradient(x - r * .35, y - r * .35, r * .2, x, y, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d9d2c2');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(70,45,20,.75)'; ctx.lineWidth = Math.max(0.6, r * 0.2); ctx.stroke();
  if (r > 3) { ctx.strokeStyle = '#d0453a'; ctx.lineWidth = r * 0.18; ctx.beginPath(); ctx.arc(x - r * 1.1, y, r * 0.8, -0.7, 0.7); ctx.stroke(); ctx.beginPath(); ctx.arc(x + r * 1.1, y, r * 0.8, Math.PI - 0.7, Math.PI + 0.7); ctx.stroke(); }
  ctx.restore();
}
function burst(x, y, s, dur, big) {
  if (s < 0 || s > dur) return; const u = s / dur;
  ctx.save(); ctx.globalAlpha = 1 - u; ctx.strokeStyle = '#fff6d6'; ctx.lineWidth = (big ? 3 : 2) * (1 - u) + 1; ctx.lineCap = 'round';
  const n = big ? 9 : 6, R0 = big ? 8 : 6, R1 = big ? 16 : 11, G = big ? 34 : 16;
  for (let k = 0; k < n; k++) { const a = k * (360 / n) * D + 0.3, r0 = R0 + G * 0.5 * u, r1 = R1 + G * u; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.stroke(); }
  if (big) { ctx.beginPath(); ctx.arc(x, y, 6 + 30 * u, 0, 7); ctx.stroke(); }
  ctx.restore();
}
function dust(x, y, s, k = 1) {
  if (s < 0 || s > 0.45) return; const u = s / 0.45;
  ctx.save(); ctx.globalAlpha = 0.45 * (1 - u); ctx.fillStyle = '#d8b98a';
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(x + i * (6 + 14 * u) * k, y - (3 + 6 * u * Math.abs(Math.cos(i))) * k, (3 + 4 * u) * k, 0, 7); ctx.fill(); }
  ctx.restore();
}
/* 카메라: 배경 bg, 꼭 보여야 할 상자(cx, cy, fw, fh). 화면이 아무리 길어도 이 상자는 보이고, 배경 밖은 안 보이게 */
let CAM = { s: 1, vx: 0, vy: 0 };
/* 위 버튼 줄과 아래 자막 자리를 비워 두고, 꼭 보여야 할 상자는 그 사이에 들어가게 */
const PAD_T = 46, PAD_B = 44;
function camera(bg, cx, cy, fw, fh, shake, mirror) {   // mirror: 반대편(1루 쪽)에서 보는 화면 — 세상 좌우가 바뀜 (배경에 글자 없음)
  const [BW, BH] = BGS[bg];
  if (mirror) cx = BW - cx;
  const aH = Math.max(VH * 0.6, VH - PAD_T - PAD_B), midY = aH < VH - PAD_T - PAD_B + 0.5 ? PAD_T + aH / 2 : VH / 2;
  const cover = Math.max(VW / BW, VH / BH), s = Math.max(cover, Math.min(VW / fw, aH / fh));
  const vx = clamp(cx - VW / s / 2, 0, BW - VW / s), vy = clamp(cy - midY / s, 0, BH - VH / s);
  const jx = shake ? shake * Math.sin(performance.now() * 0.19) : 0, jy = shake ? shake * Math.cos(performance.now() * 0.23) : 0;
  CAM = { s, vx, vy, mirror: !!mirror, BW };
  if (mirror) ctx.setTransform(-DPR * s, 0, 0, DPR * s, DPR * ((BW - vx) * s + jx), DPR * (-vy * s + jy));
  else ctx.setTransform(DPR * s, 0, 0, DPR * s, DPR * (-vx * s + jx), DPR * (-vy * s + jy));
  if (IMG['bg_' + bg]) ctx.drawImage(IMG['bg_' + bg], 0, 0, BW, BH);
  drawAds(bg);
}

/* =========================================================
   1) 옆에서 본 투구·스윙 (스트라이크 / 삼진 / 안타)
   ========================================================= */
const K = 1.3, KC = 1.3, KU = 1.25;
const P = { x: 262, y: 312 }, B = { x: 698, y: 372 }, C = { x: 826, y: 388 }, U = { x: 946, y: 378 };   // 머리가 서로 닿지 않게 간격을 벌림
const T_REL = 1.40, T_HIT = 1.81, T_ARR = 1.86, T_THROW = 3.18, T_BACK = 3.78;
// 투구 단계: 0~0.5 두 손을 가슴 앞에 모으기 → 0.5~1.0 앞무릎 들며 몸을 옆으로 → 1.05~1.27 두 손이 갈라져 던지는 손은 뒤로·글러브는 앞으로 → 1.28 앞발 내딛기 → 1.40 머리 옆 앞쪽에서 공 놓기 → 1.5~1.7 던진 손은 앞무릎 쪽, 글러브는 가슴으로
const PT = [[0,0,-40,0,1,1],[0.5,0,-40,0,1,1],[0.8,-2,-43,-4,0.86,1.02],[1.0,-3,-44,-5,0.82,1.03],[1.15,-4,-41,-3,0.84,1],[1.28,6,-38,6,0.9,0.97],[1.38,14,-36,14,0.98,0.95],[1.5,20,-33,20,1,0.96],[1.7,16,-36,12,1,1],[1.95,10,-38,6,1,1]];
const PH = [[0,15,-33],[0.5,15,-33],[0.8,13,-39],[1.0,13,-39],[1.08,-14,-40],[1.18,-46,-56],[1.27,-56,-72],[1.33,-34,-104],[1.37,30,-118],[1.40,80,-80],[1.46,70,-40],[1.56,56,-20],[1.66,42,-10],[1.95,30,-22]];
const PG = [[0,18,-32],[0.5,18,-32],[0.8,16,-39],[1.0,16,-39],[1.1,32,-50],[1.22,44,-56],[1.32,40,-44],[1.40,30,-28],[1.5,14,-24],[1.7,14,-24],[1.95,20,-29]];
const PFB = [[0,-16,0,0],[1.36,-16,0,0],[1.44,-14,-5,-25],[1.56,0,-14,-10],[1.7,16,-4,0],[1.78,18,0,0]];
const PFF = [[0,14,0,0],[0.5,14,0,0],[0.72,32,-18,25],[0.95,50,-32,30],[1.05,52,-30,20],[1.18,52,-10,0],[1.28,52,0,0]];
const pFaceBase = t => pick(t, [[1.12,1.34,1],[1.34,1.62,2]], 0);
const pRecvGlove = [[3.3,18,-48],[3.6,36,-58],[3.78,36,-58],[3.86,31,-55],[4.2,20,-50],[4.6,17,-46]];
const SC = {};
SC.hit = {
  end: 3.7, cam: [600, 290, 860, 310],
  pTorso: track(PT.concat([[2.5,4,-40,2,1,1],[3.7,0,-40,0,1,1]])),
  pHand: track(PH.concat([[2.5,12,-42],[3.7,12,-44]])),
  pGlove: track(PG.concat([[2.5,18,-46],[3.7,17,-46]])),
  pFootB: track(PFB.concat([[2.5,10,3,0],[3.7,-16,0,0]])),
  pFootF: track(PFF.concat([[2.5,34,4,0],[3.7,14,0,0]])),
  pHeadX: t => -16 * clamp((t - 1.95) / 0.35, 0, 1) * (t < 3.1 ? 1 : Math.max(0, 1 - (t - 3.1) / 0.6)),
  pFace: t => pick(t, [[1.98,3.3,3]], inW(t, [[0.3,0.42]]) ? 7 : pFaceBase(t)),
  pHandImg: t => t < T_REL ? 'pball' : 'phand', pGloveImg: () => 'pglove',
  bTorso: track([[0,0,-38,0,1,1],[1.2,0,-38,0,1,1],[1.45,-10,-40,-12,0.96,1.03],[1.62,-6,-35,-7,1.03,0.96],[1.72,3,-34,5,0.88,1],[1.81,11,-35,15,1.07,0.97],[1.95,14,-37,20,1.04,1],[2.2,9,-38,11,1,1],[3.0,2,-38,2,1,1],[3.7,0,-38,0,1,1]]),   // 뒤로 꼬았다가 → 내딛고 → 몸통이 확 돌며(좁아졌다 넓어짐) → 앞으로 쏠림
  // 타격: 두 손은 뒤 어깨 옆에서 배트를 위아래로 쥠 → 앞발 내딛기 → 몸통이 먼저 돌고 배트가 따라옴 → 몸 앞에서 맞힘 → 두 손이 함께 앞 어깨 너머로
  bHand: track([[0,-46,-58],[1.2,-46,-58],[1.45,-56,-63],[1.62,-50,-60],[1.68,-38,-48],[1.74,-14,-38],[1.81,12,-34],[1.86,32,-36],[1.93,56,-48],[2.02,66,-64],[2.12,64,-80],[2.45,62,-82],[3.0,-16,-56],[3.7,-46,-58]]),
  bBat: track([[0,200,80],[1.2,200,80],[1.45,206,70],[1.62,205,55],[1.68,190,22],[1.74,120,8],[1.78,50,4],[1.81,6,3],[1.86,-38,10],[1.94,-120,30],[2.05,-160,58],[2.15,-176,84],[2.45,-180,84],[3.0,-200,60],[3.7,-160,80]]),   // 마무리: 배트를 머리 옆에 세움
  bBehind: [1.84, 2.06], bHandsBehind: null, smear: [1.64, 2.0],
  bFootB: track([[0,-20,0,0],[1.76,-20,0,0],[1.85,-17,-6,-32],[2.3,-14,-4,-26],[3.0,-20,0,0],[3.7,-20,0,0]]),   // 뒷발은 뒤꿈치를 들고 비틂
  bFootF: track([[0,18,0,0],[1.32,18,0,0],[1.45,8,-17,12],[1.56,22,-12,4],[1.64,34,1,0],[3.0,32,1,0],[3.7,18,0,0]]),   // 앞발을 들었다가 크게 내딛음
  bHeadX: t => -13 * clamp((t - 1.92) / 0.33, 0, 1) * (t < 3.1 ? 1 : Math.max(0, 1 - (t - 3.1) / 0.5)),
  bFace: t => pick(t, [[1.6,1.92,1],[1.92,2.04,2],[2.04,3.35,3]], inW(t, [[0.5,0.62]]) ? 7 : 0),
  cTorso: track([[0,0,-28,0],[1.5,0,-28,0],[1.85,1,-28,0],[2.1,-2,-46,-6],[3.0,-2,-46,-6],[3.7,0,-28,0]]),
  cMitt: track([[0,48,-32],[1.2,48,-34],[1.6,50,-32],[1.85,50,-33],[2.1,40,-40],[3.0,40,-40],[3.7,48,-32]]),
  cHand: track([[0,8,-38],[3.7,8,-38]]),
  cFootB: track([[0,-20,0,0],[1.9,-20,0,0],[2.1,-14,0,0],[3.0,-14,0,0],[3.7,-20,0,0]]),
  cFootF: track([[0,22,0,0],[1.9,22,0,0],[2.1,16,0,0],[3.0,16,0,0],[3.7,22,0,0]]),
  cHeadX: t => -18 * env(t, 1.9, 3.3) ** 0.4,
  cFace: t => pick(t, [[1.9,3.2,2]], 0), cHandImg: () => 'chand',
  uTorso: track([[0,0,-42,0],[0.9,0,-42,0],[1.2,6,-36,8],[1.9,6,-36,8],[2.15,0,-46,-6],[3.0,0,-46,-6],[3.6,0,-42,0],[3.7,0,-42,0]]),
  uMix: [1.0, 1.15, 1.95, 2.1],
  uHandA: track([[0,12,-34],[1.2,18,-30],[1.9,18,-30],[2.2,48,-152],[2.9,48,-152],[3.4,12,-34],[3.7,12,-34]]),   // 페어 신호: 팔을 앞으로 높이 (포수 머리·자기 마스크 안 가림)
  uHandAImg: t => t > 2.05 && t < 3.0 ? 'upoint' : 'uopen',
  uHandB: track([[0,-6,-32],[1.2,0,-28],[1.9,0,-28],[2.2,-6,-34],[3.7,-6,-32]]),
  uFootB: track([[0,-16,0,0],[3.7,-16,0,0]]), uFootF: track([[0,16,0,0],[3.7,16,0,0]]),
  uHeadX: t => -14 * env(t, 1.95, 3.3) ** 0.4,
  uFace: t => pick(t, [[1.2,1.95,2],[1.95,3.0,3]], 0),
  dust: [[1.64, 34], [1.85, -18]],
  sfx: [[T_HIT,'bat',0.8],[T_HIT + 0.3,'cheer',0.35]],
};
function catchScene(end, k, myIn) {
  const my = myIn != null ? myIn : (k ? -20 : -32);
  return {
    end, cam: [600, 290, 860, 310], catchPitch: true,
    pTorso: track(PT.concat(k ? [[2.05,8,-46,-6,1.02,1.03],[2.25,8,-44,-3,1,1],[2.45,8,-46,-6,1.02,1.03],[2.7,6,-42,-2,1,1],[3.4,4,-40,0,1,1],[3.78,4,-39,-3,1,1],[3.9,3,-38,-1,1.03,0.97],[4.6,0,-40,0,1,1]]
                                : [[2.4,6,-40,2,1,1],[3.4,4,-40,0,1,1],[3.78,4,-39,-3,1,1],[3.9,3,-38,-1,1.03,0.97],[4.6,0,-40,0,1,1]])),
    pHand: track(PH.concat(k ? [[2.14,50,-112],[2.26,46,-98],[2.4,54,-120],[2.54,48,-102],[2.85,10,-42],[3.4,10,-40],[3.78,8,-44],[4.6,12,-44]]
                             : [[2.4,10,-40],[3.4,10,-40],[3.78,8,-44],[4.6,12,-44]])),
    pGlove: track(PG.concat([[2.4,14,-42]], pRecvGlove)),
    pFootB: track(PFB.concat([[2.4,10,3,0],[3.3,10,3,0],[4.6,-16,0,0]])),
    pFootF: track(PFF.concat([[2.4,34,4,0],[3.3,34,4,0],[4.6,14,0,0]])),
    pHeadX: k ? (t => -10 * env(t, 1.98, 2.7)) : (t => 4 * env(t, 2.0, 2.6)),
    pFace: k ? (t => pick(t, [[1.98,2.9,4],[2.9,3.6,5]], inW(t, [[0.3,0.42],[4.2,4.32]]) ? 7 : pFaceBase(t)))
             : (t => pick(t, [[1.95,2.9,5]], inW(t, [[0.3,0.42],[4.2,4.32]]) ? 7 : pFaceBase(t))),
    pHandImg: t => t < T_REL ? 'pball' : (k && t > 2.0 && t < 2.8 ? 'pfist' : 'phand'),
    pGloveImg: t => t > 3.45 && t < 3.95 ? 'pglove2' : 'pglove',
    cTorso: track([[0,0,-28,0],[1.5,0,-28,0],[1.8,1,-28,0],[1.86,-2,-27,-3],[1.95,0,-28,0],[2.5,0,-29,0],[2.85,-2,-44,-4],[3.05,-4,-44,-8],[3.18,4,-42,10],[3.4,2,-44,2],[3.9,0,-42,0],[4.4,0,-28,0],[end,0,-28,0]]),
    cMitt: track([[0,48,-32],[1.2,48,-34],[1.6,50,-32],[1.80,52,my],[1.86,52,my],[1.92,46,my + 2],[2.6,48,-33],[2.75,14,-54],[2.9,20,-58],[3.1,32,-60],[3.3,22,-50],[3.9,30,-40],[4.4,48,-32],[end,48,-32]]),
    cHand: track([[0,8,-38],[1.86,8,-38],[2.55,10,-44],[2.75,14,-54],[2.9,-8,-70],[3.04,-20,-92],[3.12,4,-102],[3.18,30,-88],[3.32,36,-56],[3.8,8,-38],[end,8,-38]]),
    cHandImg: t => t > 2.76 && t < T_THROW ? 'cball' : 'chand',
    cFootB: track([[0,-20,0,0],[2.6,-20,0,0],[2.85,-14,0,0],[3.6,-14,0,0],[4.4,-20,0,0],[end,-20,0,0]]),
    cFootF: track([[0,22,0,0],[2.6,22,0,0],[2.85,16,0,0],[3.05,14,-8,0],[3.18,26,0,0],[3.6,24,0,0],[4.4,22,0,0],[end,22,0,0]]),
    cHeadX: () => 0,
    cFace: k ? (t => pick(t, [[2.0,2.6,3],[2.6,3.4,1]], 0)) : (t => pick(t, [[2.0,3.0,1]], 0)),
    uTorso: track(k ? [[0,0,-42,0],[0.9,0,-42,0],[1.2,6,-36,8],[2.0,6,-36,8],[2.12,0,-44,-4],[2.25,-8,-42,-14],[2.42,-2,-44,-4],[2.56,-10,-42,-16],[2.9,-6,-44,-8],[3.2,0,-42,0],[end,0,-42,0]]
                    : [[0,0,-42,0],[0.9,0,-42,0],[1.2,6,-36,8],[2.0,6,-36,8],[2.15,-2,-44,-4],[2.35,-6,-44,-8],[2.75,-4,-44,-6],[3.1,0,-42,0],[end,0,-42,0]]),
    uMix: [1.0, 1.15, 2.0, 2.12],
    uHandA: track(k ? [[0,12,-34],[1.2,18,-30],[2.0,18,-30],[2.12,6,-58],[2.25,-50,-64],[2.42,-6,-60],[2.56,-54,-60],[2.9,-50,-62],[3.2,12,-34],[end,12,-34]]
                    : [[0,12,-34],[1.2,18,-30],[2.0,18,-30],[2.12,8,-66],[2.25,-8,-104],[2.38,-30,-88],[2.75,-30,-86],[3.1,12,-34],[end,12,-34]]),
    uHandAImg: t => t > 2.05 && t < (k ? 3.0 : 2.9) ? 'ufist' : 'uopen',
    uHandB: track([[0,-6,-32],[1.2,0,-28],[2.0,0,-28],[2.2,-10,-36],[3.0,-8,-34],[end,-6,-32]]),
    uFootB: track(k ? [[0,-16,0,0],[2.12,-16,0,0],[2.22,-24,-8,0],[2.3,-26,0,0],[2.48,-27,0,0],[2.54,-28,-6,0],[2.62,-28,0,0],[3.2,-16,0,0],[end,-16,0,0]]
                    : [[0,-16,0,0],[2.15,-16,0,0],[2.28,-26,-6,0],[2.36,-26,0,0],[3.1,-16,0,0],[end,-16,0,0]]),
    uFootF: track(k ? [[0,16,0,0],[2.12,16,0,0],[2.22,16,-8,0],[2.3,16,0,0],[2.48,15,0,0],[2.54,14,-6,0],[2.62,14,0,0],[end,16,0,0]] : [[0,16,0,0],[end,16,0,0]]),
    uHeadX: () => 0,
    uFace: k ? (t => pick(t, [[1.2,2.08,2],[2.08,2.95,1]], 0)) : (t => pick(t, [[1.2,2.1,2],[2.12,2.75,1]], 0)),
    sfx: k ? [[T_ARR,'mitt',0.7],[2.18,'ump_sanjin',0.9],[2.45,'cheer',0.3],[T_BACK,'mitt',0.25]]
           : [[T_ARR,'mitt',0.7],[2.14,'ump_strike',0.9],[T_BACK,'mitt',0.25]],
  };
}
const mkK = my => Object.assign(catchScene(4.6, true, my), {
  bTorso: track([[0,0,-38,0,1,1],[1.2,0,-38,0,1,1],[1.5,-6,-39,-7,1,1],[1.62,-3,-36,-4,1.04,0.96],[1.72,4,-35,6,1,1],[1.84,8,-36,11,1.02,0.98],[2.05,4,-38,5,1,1],[2.2,5,-37,6,1,1],[2.32,6,-35,4,1.04,0.95],[2.6,3,-38,3,1,1],[2.95,2,-35,8,1,0.96],[4.1,2,-35,8,1,0.96],[4.6,0,-38,0,1,1]]),
  bHand: track([[0,-46,-58],[1.2,-46,-58],[1.45,-52,-62],[1.62,-48,-60],[1.68,-38,-48],[1.74,-14,-38],[1.81,12,-34],[1.86,30,-36],[1.93,52,-46],[2.02,68,-56],[2.5,66,-56],[2.72,24,-44],[3.0,4,-40],[4.1,4,-40],[4.6,-46,-58]]),
  bBat: track([[0,200,80],[1.2,200,80],[1.45,212,62],[1.62,205,55],[1.68,190,22],[1.74,120,8],[1.78,50,4],[1.81,6,3],[1.86,-38,10],[1.94,-120,30],[2.05,-150,58],[2.5,-156,60],[2.72,-182,10],[3.0,-185,-55],[4.1,-185,-55],[4.6,-160,80]]),
  bBehind: [1.84, 2.72], bHandsBehind: null, smear: [1.64, 2.0],
  bFootB: track([[0,-20,0,0],[1.78,-20,0,0],[1.87,-18,-3,-22],[2.1,-18,-2,-16],[2.6,-20,0,0],[4.6,-20,0,0]]),
  bFootF: track([[0,18,0,0],[1.35,18,0,0],[1.48,10,-11,8],[1.58,16,-8,0],[1.64,28,1,0],[2.15,28,1,0],[2.25,26,-12,10],[2.33,28,1,0],[4.1,26,1,0],[4.6,18,0,0]]),
  bHeadX: t => 9 * Math.sin((t - 2.05) * 30) * env(t, 2.05, 2.62) + 10 * env(t, 2.8, 4.3) ** 0.3,
  bFace: t => pick(t, [[1.6,1.9,1],[1.9,2.02,2],[2.02,2.6,4],[2.6,9,'cry']], inW(t, [[0.5,0.62]]) ? 7 : 0),   // 삼진: 소리친 뒤 끝까지 울상 (그림은 5번, 2.5D는 눈물 6번)
  dust: [[2.33, 28]],
});
const mkStrike = my => Object.assign(catchScene(4.6, false, my), {
  bTorso: track([[0,0,-38,0,1,1],[1.2,0,-38,0,1,1],[1.5,-6,-39,-7,1,1],[1.72,-4,-38,-5,1,1],[1.86,-5,-37,-3,1.02,0.98],[2.3,-1,-38,0,1,1],[4.6,0,-38,0,1,1]]),
  bHand: track([[0,-46,-58],[1.2,-46,-58],[1.5,-52,-62],[1.75,-50,-61],[2.2,-46,-59],[2.9,-40,-54],[3.6,-46,-58],[4.6,-46,-58]]),
  bBat: track([[0,200,80],[1.2,200,80],[1.5,212,62],[1.75,210,60],[1.86,212,64],[2.2,214,66],[2.9,220,48],[3.6,200,80],[4.6,200,80]]),
  bBehind: null, bHandsBehind: null, smear: null,
  bFootB: track([[0,-20,0,0],[4.6,-20,0,0]]),
  bFootF: track([[0,18,0,0],[1.35,18,0,0],[1.48,12,-9,6],[1.6,18,-6,0],[1.68,26,1,0],[3.4,26,1,0],[4.6,18,0,0]]),
  bHeadX: t => 5 * Math.sin((t - 2.1) * 26) * env(t, 2.1, 2.55) + 6 * env(t, 2.6, 3.4),
  bFace: t => pick(t, [[1.86,1.98,2],[2.05,9,5]], inW(t, [[0.5,0.62],[4.4,4.52]]) ? 7 : 0),   // 스트라이크 뒤엔 끝까지 아쉬운 얼굴
});

SC.k = squash(mkK()); SC.strike = squash(mkStrike());
/* 구종: 속도(공이 날아가는 시간)와 휘는 길, 포수가 미트를 대는 자리 */
// 구종표 (오른손 투수 기준). 모든 공은 처음엔 포심 길로 오다가 구종마다 다른 때에 자기 자리로 꺾임.
// n = 위아래 꺾임이 늦은 정도, m = 옆 꺾임이 늦은 정도(클수록 늦게), R·Rc = 옆 화면·투수 뒤 화면의 떠오름.
// my = 옆 화면 미트 높이, cf = 투수 뒤 화면 미트 자리 [옆(+오른쪽=투수 팔 쪽, -왼쪽=글러브 쪽), 높이]
const PITCH = {
  fast:   { name: '포심', kmh: 149, dur: 0.42, my: -36, cf: [0, -48],   col: '255,252,240', n: 2,   m: 2,   R: 6,  Rc: 14 },
  two:    { name: '투심', kmh: 145, dur: 0.45, my: -31, cf: [13, -40],  col: '190,250,205', n: 2.2, m: 2.2, R: 4,  Rc: 10 },
  sinker: { name: '싱커', kmh: 143, dur: 0.46, my: -24, cf: [15, -31],  col: '120,215,150', n: 2,   m: 2,   R: 2,  Rc: 8 },
  cutter: { name: '커터', kmh: 141, dur: 0.47, my: -33, cf: [-11, -44], col: '255,205,120', n: 4,   m: 4.5, R: 5,  Rc: 12 },
  slider: { name: '슬라이더', kmh: 134, dur: 0.53, my: -22, cf: [-19, -30], col: '255,236,140', n: 3, m: 3, R: 3, Rc: 10 },
  sweep:  { name: '스위퍼', kmh: 128, dur: 0.59, my: -28, cf: [-34, -38], col: '255,160,80',  n: 2,   m: 1.7, R: 4,  Rc: 12 },
  curve:  { name: '커브', kmh: 117, dur: 0.76, my: -14, cf: [4, -22],   col: '170,215,255', para: 150, n: 2, m: 2 },
  kcurve: { name: '너클커브', kmh: 123, dur: 0.66, my: -13, cf: [-5, -20], col: '110,150,255', n: 3.2, m: 3, R: 14, Rc: 22 },
  change: { name: '체인지업', kmh: 126, dur: 0.64, my: -18, cf: [11, -26], col: '255,190,205', n: 2.6, m: 2.6, R: 4, Rc: 10, slow: 1 },
  split:  { name: '스플리터', kmh: 136, dur: 0.52, my: -18, cf: [3, -24],  col: '255,120,160', n: 4,   m: 4,   R: 6,  Rc: 14 },
  fork:   { name: '포크', kmh: 127, dur: 0.61, my: -11, cf: [0, -16],   col: '205,160,255', n: 4.5, m: 4,   R: 6,  Rc: 14, slow: 1 },
};
// 휘는 길: [옆(+팔 쪽=투수 뒤에서 오른쪽, -글러브 쪽=왼쪽), 아래로 떨어짐, 꺾이는 때(클수록 늦게)]. 포심은 곧게 쭉.
const BRK = { fast: [0, 0, 1], two: [12, 9, 2.2], sinker: [13, 18, 2.3], cutter: [-13, 4, 4.2], slider: [-24, 20, 3.4], sweep: [-60, 5, 2.4],
  curve: [6, 0, 2], kcurve: [-6, 40, 3.2], change: [12, 21, 2.6], split: [2, 27, 5.5], fork: [0, 37, 4.5] };
let PTYPE = 'fast';
const SCN = {};
function getSC(v) {   // 구종마다 포수 미트 자리가 달라서 장면을 따로 만들어 둠
  if (v === 'hit') return squash(SC.hit);
  const key = v + '|' + PTYPE;
  if (!SCN[key]) SCN[key] = squash(v === 'k' ? mkK(PITCH[PTYPE].my + 2) : mkStrike(PITCH[PTYPE].my));
  return SCN[key];
}
const BASE_C = T_ARR - T_REL, BASE_H = T_HIT - T_REL;
function pDur(base) { return PITCH[PTYPE].dur * base / BASE_C; }
function warpT(t, base) { const d = pDur(base); if (t <= T_REL) return t; if (t < T_REL + d) return T_REL + (t - T_REL) * base / d; return t - (d - base); }   // 실제 시간 → 동작 시간
function unwarpT(ta, base) { const d = pDur(base); if (ta <= T_REL) return ta; if (ta < T_REL + base) return T_REL + (ta - T_REL) * d / base; return ta + (d - base); }
function pFrac(u) { return PITCH[PTYPE].slow ? 1 - Math.pow(1 - u, 1.35) : u; }   // 체인지업은 오다가 느려짐
let sc = SC.strike;
const pW = (t, tr, ox = 0, oy = 0) => { const h = tr(t); return [P.x + (h[0] + ox) * K, P.y + (h[1] + oy) * K]; };
const mW = (root, k, t, tr, ox = 0, oy = 0) => { const h = tr(t); return [root.x - (h[0] + ox) * k, root.y + (h[1] + oy) * k]; };
function drawPitcher(t) {
  const [tx, ty, tl, sx, sy] = sc.pTorso(t), lag = sc.pTorso(t - 0.04);
  const fb = sc.pFootB(t), ff = sc.pFootF(t), hb = sc.pHand(t), gl = sc.pGlove(t);
  ctx.save(); ctx.translate(P.x, P.y); ctx.scale(K, K);
  shadow(4 + tx * 0.5, 2, 52, 1);
  const br = breathe(t, t < 0.5 || t > 2.6, 0);
  part(IMG.psh, fb[0], fb[1] - 9, 30, 18, fb[2]);
  const mix = mixAt(t, [1.27, 1.34, 2.15, 2.32]);
  const hi = sc.pHandImg(t), hand = IMG[hi], hw = hi === 'pfist' ? 23 : 21, hh = hi === 'pball' ? 23 : 21;
  const layer = t < 1.05 ? 'glove' : (t < 1.385 ? 'back' : 'front');   // 손 그리는 순서: 처음엔 글러브 속, 뒤로 젖힐 땐 몸 뒤, 공 놓을 땐 얼굴 앞
  const hrot = layer === 'back' ? -20 : (t < T_REL + 0.06 && layer === 'front' ? 15 : 0);
  if (layer === 'back') part(hand, hb[0], hb[1], hw, hh, hrot);
  drawTorso(IMG.pt0, IMG.pt1, mix, tx, ty, 41, 49, 43, 48, tl, sx, sy + br);
  part(IMG.psh, ff[0], ff[1] - 9, 30, 18, ff[2]);
  const hv = rotv(2, -51 * HQ, lag[2]);
  part(IMG['ph' + sc.pFace(t)], lag[0] + hv[0], lag[1] + hv[1] - br * 40, 83, 79, lag[2] * 0.55 + sc.pHeadX(t));
  if (layer === 'glove') part(hand, hb[0], hb[1], hw, hh, 0);
  if (sc.pGloveImg(t) === 'pglove2') part(IMG.pglove2, gl[0], gl[1], 31, 30, -6); else part(IMG.pglove, gl[0], gl[1], 29, 30, -8);
  if (layer === 'front') part(hand, hb[0], hb[1], hw, hh, hrot);
  ctx.restore();
}
function batGeom(t) {
  const [a, e] = sc.bBat(t), wave = t < 1.25 ? Math.sin(t * 5.2) * 5 : 0;
  const ee = (e + wave) * D, aa = a * D;
  const dx = Math.cos(ee) * Math.cos(aa), dz = Math.cos(ee) * Math.sin(aa), dy = -Math.sin(ee);
  let front = dz > -0.15;
  if (sc.bBehind && t >= sc.bBehind[0] && t < sc.bBehind[1]) front = false;
  return { ang: Math.atan2(dy, dx), L: Math.max(0.2, Math.hypot(dx, dy)), front, dx, dy };
}
function batTip(t, f) { const h = sc.bHand(t), g = batGeom(t), len = 112 * 0.86 * f; return [B.x - (h[0] + g.dx * len) * K, B.y + (h[1] + g.dy * len) * K]; }
function drawBat(g, hx, hy, a, img = IMG.bat, w = 114, hgt = 22) {
  if (!img) return;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(g.ang); ctx.scale(g.L, 1); ctx.scale(-1, 1);
  if (a != null) ctx.globalAlpha *= a;
  ctx.drawImage(img, -w * 0.86, -hgt / 2, w, hgt); ctx.restore();
}
function drawBatter(t) {
  const [tx, ty, tl, sx, sy] = sc.bTorso(t), lag = sc.bTorso(t - 0.035);
  const fb = sc.bFootB(t), ff = sc.bFootF(t), h = sc.bHand(t), g = batGeom(t);
  ctx.save(); ctx.translate(B.x, B.y); ctx.scale(-K, K);
  shadow(2 + tx * 0.4, 2, 50, 1);
  const br = breathe(t, t < 1.2 || t > sc.end - 0.6, 1);
  const smear = sc.smear && t > sc.smear[0] && t < sc.smear[1];
  const drawBats = () => {
    if (smear) for (let k = 3; k >= 1; k--) { const tt = t - k * 0.011, hh = sc.bHand(tt), gg = batGeom(tt); if (gg.front === g.front) drawBat(gg, hh[0], hh[1], 0.32 - k * 0.08); }
    drawBat(g, h[0], h[1]);
  };
  const handsBehind = sc.bHandsBehind && t > sc.bHandsBehind[0] && t < sc.bHandsBehind[1];
  const drawHands = () => { part(IMG.bhd, h[0], h[1], 18, 18, 0); part(IMG.bhd, h[0] + g.dx * 9, h[1] + g.dy * 9, 18, 18, 0); };
  part(IMG.bsh, fb[0], fb[1] - 9, 29, 18, fb[2]);
  if (!g.front) drawBats();
  if (handsBehind) drawHands();
  const mix = sc.smear ? mixAt(t, [1.70, 1.77, sc.end - 0.75, sc.end - 0.58]) : 0;
  drawTorso(IMG.bt0, IMG.bt1, mix, tx, ty, 39, 48, 40, 47, tl, sx, sy + br);
  part(IMG.bsh, ff[0], ff[1] - 9, 29, 18, ff[2]);
  const hv = rotv(3, -51 * HQ, lag[2]);
  part(IMG['bh' + (REPLAY && t > 1.6 && t < 3.0 ? 1 : (f => f === 'cry' ? (MODE3 ? 6 : 5) : f)(sc.bFace(t)))], lag[0] + hv[0], lag[1] + hv[1] - br * 40, 92, 79, lag[2] * 0.5 + sc.bHeadX(t));
  if (g.front) drawBats();
  if (!handsBehind) drawHands();
  ctx.restore();
}
function drawCatcher(t) {
  const [tx, ty, tl] = sc.cTorso(t), lag = sc.cTorso(t - 0.04), fb = sc.cFootB(t), ff = sc.cFootF(t), m = sc.cMitt(t), h = sc.cHand(t);
  ctx.save(); ctx.translate(C.x, C.y); ctx.scale(-KC, KC);
  shadow(0, 2, 46, 1);
  const br = breathe(t, true, 2);
  part(IMG.csh, fb[0], fb[1] - 9, 30, 19, fb[2]);
  const hi = sc.cHandImg(t), behind = hi === 'chand' && (t < 2.6 || t > 3.6);
  if (behind) part(IMG.chand, h[0], h[1], 21, 19, 0);
  part(IMG.ct, tx, ty, 40, 48 * SQ, tl, 1, (1 + br));
  part(IMG.csh, ff[0], ff[1] - 9, 30, 19, ff[2]);
  const hv = rotv(3, -48 * HQ, lag[2]);
  part(IMG['ch' + sc.cFace(t)], lag[0] + hv[0], lag[1] + hv[1] - br * 30, 81, 78, lag[2] * 0.5 + sc.cHeadX(t));
  part(IMG.cmitt, m[0], m[1], 33, 29, -10);
  if (!behind) part(IMG[hi], h[0], h[1], 21, hi === 'cball' ? 21 : 19, 0);
  ctx.restore();
}
function drawUmpire(t) {
  const [tx, ty, tl] = sc.uTorso(t), lag = sc.uTorso(t - 0.045), fb = sc.uFootB(t), ff = sc.uFootF(t), b = sc.uHandB(t);
  ctx.save(); ctx.translate(U.x, U.y); ctx.scale(-KU, KU);
  shadow(0, 2, 44, 1);
  const br = breathe(t, true, 3);
  part(IMG.ush, fb[0], fb[1] - 8, 29, 17, fb[2]);
  part(IMG.uopen, b[0], b[1], 22, 20, 0);
  drawTorso(IMG.ut0, IMG.ut1, mixAt(t, sc.uMix), tx, ty, 40, 49, 44, 48, tl, 1, (1 + br) * SQ);
  part(IMG.ush, ff[0], ff[1] - 8, 29, 17, ff[2]);
  const hv = rotv(2, -52 * HQ, lag[2]);
  part(IMG['uh' + sc.uFace(t)], lag[0] + hv[0], lag[1] + hv[1] - br * 30, 80, 83, lag[2] * 0.5 + sc.uHeadX(t));
  ctx.restore();
}
function drawUmpireHand(t) {
  const a = sc.uHandA(t), ai = sc.uHandAImg(t), fs = ai === 'ufist' ? 1.3 : 1;
  ctx.save(); ctx.translate(U.x, U.y); ctx.scale(-KU, KU);
  if (a[1] < -60 && !MODE3) part(handSprite(ai === 'upoint' ? 'point' : 'fist'), a[0], a[1], 26 * fs, 26 * fs, ai === 'upoint' ? 30 : 0);   // 머리 위로 든 손은 손가락이 보이게 (동그란 손은 공처럼 보임)
  else part(IMG[ai], a[0], a[1], (ai === 'uopen' ? 22 : 21) * fs, 20 * fs, ai === 'upoint' ? 30 : 0);
  ctx.restore();
}
let PTS = null;
function pts() {
  if (PTS && PTS.sc === sc) return PTS;
  PTS = { sc, rel: pW(T_REL, sc.pHand, 3, -2) };
  if (sc.catchPitch) { PTS.arr = mW(C, KC, T_ARR, sc.cMitt, -3, 1); PTS.thr = mW(C, KC, T_THROW, sc.cHand); PTS.back = pW(T_BACK, sc.pGlove); }
  else PTS.arr = batTip(T_HIT, 0.82);
  return PTS;
}
function ballAt(t) {   // t = 실제 시간
  const base = sc.catchPitch ? BASE_C : BASE_H, d = pDur(base);
  if (t < T_REL || t > sc.end + (d - base)) return null;
  const q = pts();
  if (t <= T_REL + d) {
    const x = pFrac((t - T_REL) / d), dy0 = q.arr[1] - q.rel[1];
    const pt = PITCH[PTYPE]; let y;
    if (pt.para) { const A = pt.para; y = q.rel[1] - A * x + (dy0 + A) * x * x; }               // 커브: 위로 뜨듯 나갔다가 포물선으로 크게 떨어짐
    else { const [, by, n] = BRK[PTYPE], fy = q.arr[1] - by * KC * 1.15;                       // 처음 향하던 높이 (포심은 미트로 곧장)
      y = q.rel[1] + (fy - q.rel[1]) * x + (q.arr[1] - fy) * Math.pow(x, n); }   // 곧게 오다가 구종마다 다른 때에 떨어짐
    return [q.rel[0] + (q.arr[0] - q.rel[0]) * x, y, 1];
  }
  const ta = warpT(t, base);
  if (!sc.catchPitch) { const s2 = ta - T_HIT; return [q.arr[0] - 560 * s2, q.arr[1] - 430 * s2 + 260 * s2 * s2, 1 + s2 * 0.15]; }
  if (ta < T_THROW || ta > T_BACK) return null;
  const u = (ta - T_THROW) / (T_BACK - T_THROW);
  return [q.thr[0] + (q.back[0] - q.thr[0]) * u, q.thr[1] + (q.back[1] - q.thr[1]) * u - 165 * 4 * u * (1 - u), 1];   // 포수가 투수에게 높게 던져 줌 (타자 머리 위로 비켜 감)
}
function groundY(x) { if (x > B.x) return B.y; return P.y + (B.y - P.y) * clamp((x - P.x) / (B.x - P.x), 0, 1); }
function drawSideBall(t) {
  const b = ballAt(t); if (!b) return;
  const gy = groundY(b[0]), hgt = Math.max(0, gy - b[1]);
  shadow(b[0], gy, 9, Math.max(0.15, 1 - hgt / 260));
  const col = PITCH[PTYPE].col, base = sc.catchPitch ? BASE_C : BASE_H, inFlight = t <= T_REL + pDur(base);
  if (inFlight) { ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); let first = true;   // 공이 지나간 자국 (밝은 땅에서도 보이게 어두운 테두리)
    for (let tt = T_REL; tt <= t + 1e-6; tt += 0.006) { const p = ballAt(tt); if (!p) continue; if (first) { ctx.moveTo(p[0], p[1]); first = false; } else ctx.lineTo(p[0], p[1]); }
    ctx.strokeStyle = 'rgba(40,28,16,0.35)'; ctx.lineWidth = 6.5; ctx.stroke(); ctx.strokeStyle = `rgba(${col},0.95)`; ctx.lineWidth = 4.2; ctx.stroke(); ctx.restore(); }
  else for (let k = 5; k >= 1; k--) { const p = ballAt(t - k * 0.012); if (!p) continue; ctx.fillStyle = `rgba(255,252,240,${0.09 * (6 - k)})`; ctx.beginPath(); ctx.arc(p[0], p[1], 4.2 * p[2], 0, 7); ctx.fill(); }
  ballDot(b[0], b[1], 5 * b[2]);
}
function drawSide(variant, t, camOv, mirror) {   // t = 실제 시간, 사람 동작은 공이 도착하는 때에 맞춰 늘이고 줄임
  const nsc = getSC(variant); if (sc !== nsc) { sc = nsc; PTS = null; }
  let ta = warpT(t, sc.catchPitch ? BASE_C : BASE_H);
  if (!sc.catchPitch && ta > T_HIT) ta = Math.max(T_HIT, ta - 0.05);   // 맞는 순간 아주 잠깐 멈칫 (힘이 실린 느낌)
  const c = camOv || sc.cam, shk = !sc.catchPitch && ta > T_HIT && ta < T_HIT + 0.25 ? (1 - (ta - T_HIT) / 0.25) * 7 : 0;
  camera('side', c[0], c[1], c[2], c[3], shk, mirror);
  drawUmpire(ta); drawBatter(ta); drawCatcher(ta); drawUmpireHand(ta); drawPitcher(ta);   // 타자는 홈플레이트 건너편 타석: 공이 타자 앞으로 지나 미트에
  drawSideBall(t);
  const q = pts();
  if (sc.catchPitch) { burst(q.arr[0], q.arr[1], ta - T_ARR, 0.16, false); burst(q.back[0], q.back[1], ta - T_BACK, 0.12, false); }
  else burst(q.arr[0], q.arr[1], ta - T_HIT, 0.22, true);
  if (sc.dust) for (const [dt, fx] of sc.dust) dust(B.x - fx * K, B.y, ta - dt);
}

/* =========================================================
   2) 투수 뒤 화면 (가운데 외야 카메라): 투수 뒷모습, 멀리 타자·포수·심판 앞모습
   ========================================================= */
const PB = { x: LEFTY ? 326 : 372, y: 436 }, KB = 1.3;   // 투수 뒤 카메라는 살짝 옆에 있어 투수가 왼쪽에 보임 → 공이 날아가는 길이 길게 보임   // 투수는 투수판을 밟고 섬 (투수판은 배경에서 투수 발밑으로 옮겨 그림)
const BF = { x: 622, y: 326 }, CF = { x: 532, y: 334 }, UF = { x: 486, y: 302 }, KF = 1.16;   // 오른손 타자: 투수 뒤에서 보면 포수 오른쪽 타석(흰 선 안)   // 오른손 타자: 투수 뒤에서 보면 포수 오른쪽(3루 쪽) 타석   // 타자·포수·심판을 크게 (예전 0.6)
const cf = {
  end: 3.3,
  torso: track([[0,0,-42,0,1,1],[0.5,0,-42,0,1,1],[0.85,3,-49,-3,1,1],[1.05,1,-47,-1,1,1],[1.25,-4,-40,0,1.04,0.96],[1.36,0,-46,3,1,0.97],[1.55,-7,-52,-6,0.97,0.93],[1.85,-3,-45,-2,1,1],[2.5,0,-42,0,1,1],[3.3,0,-42,0,1,1]]),
  hand: track([[0,8,-40],[0.5,8,-40],[0.85,6,-52],[0.98,26,-30],[1.10,42,-48],[1.22,48,-86],[1.30,50,-116],[1.36,50,-126],[1.40,46,-128],[1.46,38,-121],[1.54,-22,-50],[1.66,-38,-16],[1.95,-36,-22],[2.6,8,-40],[3.3,8,-40]]),   // 공은 머리 오른쪽 위에서 놓음, 던진 손은 왼쪽 허리 옆으로
  glove: track([[0,-16,-44],[0.5,-16,-44],[0.85,-14,-56],[1.05,-40,-60],[1.22,-44,-58],[1.36,-34,-48],[1.55,-36,-34],[1.95,-34,-40],[2.6,-16,-44],[3.3,-16,-44]]),   // 글러브(왼손)는 늘 몸 앞(뒤에서 보면 몸 너머) → 몸통 뒤에 그려 옆으로 삐져나온 만큼만 보임
  footF: track([[0,-16,0,0,1],[0.5,-16,0,0,1],[0.8,-8,-24,8,1],[1.0,-10,-22,4,1],[1.13,-18,-12,0,0.95],[1.25,-22,-14,0,0.9],[2.5,-20,-12,0,0.9],[3.3,-16,0,0,1]]),
  footB: track([[0,16,0,0,1],[1.38,16,0,0,1],[1.46,14,-6,-12,1],[1.62,4,-18,0,0.95],[1.8,8,-12,0,0.92],[2.5,10,-8,0,0.95],[3.3,16,0,0,1]]),
  head: t => pick(t, [[1.45,1.9,2]], 0),
  sfx: [[T_ARR,'mitt',0.6],[2.05,'ump_strike',0.9]],
};
for (const [k, n] of [['torso', 1], ['hand', 0], ['glove', 0]]) cf[k] = sqTrack(cf[k], -17, n);
{ const f = cf.torso; cf.torso = t => { const v = f(t); v[4] *= 1.12; return v; }; }   // 뒷모습 몸통은 등번호가 다 보이게 조금 덜 줄임
function cfBallW(t) {   // 원근: 가까운 투수 손에서 먼 포수 미트로. 구종마다 속도와 휘는 길이 다름 (t = 실제 시간)
  const h = cf.hand(T_REL), r0 = [PB.x + (h[0] + 2) * KB, PB.y + (h[1] - 4) * KB], m = cfMitt(T_ARR);
  const u = pFrac(clamp((t - T_REL) / pDur(BASE_C), 0, 1)), z0 = 1, z1 = 6, z = z0 + (z1 - z0) * u, f = (1 / z0 - 1 / z) / (1 / z0 - 1 / z1);
  const pt = PITCH[PTYPE], [bx, by, n] = BRK[PTYPE], A = KF * 1.9, Ay = KF * 1.25;
  if (pt.para) return [lerp(r0[0], m[0], f) + bx * A * (Math.pow(f, 2) - f), lerp(r0[1], m[1], f) - 34 * Math.sin(Math.PI * Math.pow(f, 0.8)), 6.2 / z];   // 커브: 둥글게 떴다가 부드럽게 떨어짐
  const aim = [m[0] - bx * A, m[1] - by * Ay];   // 처음엔 이쪽으로 오는 것처럼 보임
  return [lerp(r0[0], aim[0], f) + bx * A * Math.pow(f, n), lerp(r0[1], aim[1], f) + by * Ay * Math.pow(f, n), 6.2 / z];
}
const CFM = {};
function cfMittT(t) { const k = PTYPE; if (!CFM[k]) { const [mx, my] = PITCH[k].cf; CFM[k] = track([[0,8,-40],[1.3,8,-40],[1.7,mx,my + 2],[1.86,mx,my],[1.92,mx,my + 4],[2.3,mx * 0.6 + 3,my + 2],[3.3,8,-40]]); } return CFM[k](t); }
const IBBX = t => CUR() === 'ibbCF' ? (LEFTY ? 1 : -1) * 46 * sm(0.3, 0.9, t) : 0;   // 고의사구: 포수가 타자 반대쪽으로 비켜 서서 받음
function cfMitt(t) { const m = cfMittT(t), ib = CUR() === 'ibbCF'; return [CF.x + IBBX(t) + (ib ? 0 : m[0] * KF), CF.y + (ib ? -40 * KF * sm(0.3, 0.9, t) - 34 * KF : Yq(m[1], -2) * KF)]; }
function drawCF(tr) {
  const t = warpT(tr, BASE_C);   // 사람 동작 시간
  camera('cf', 474, 290, 430, 262);   // 투수 어깨 너머로 타자·포수·심판이 잘 보이게
  // 심판(제일 멀리) → 포수 → 타자 → 공 → 투수(제일 가까이)
  const noCall = CUR() === 'ibbCF' || CUR() === 'buntCF' || CUR() === 'cfBall' || CUR() === 'cfBB';
  const call = noCall ? 0 : env(t, 2.0, 2.8), up = noCall ? 0 : sm(1.95, 2.15, t) * (1 - sm(2.7, 3.0, t));
  ctx.save(); ctx.translate(CUR() === 'ibbCF' ? CF.x + (LEFTY ? -1 : 1) * 4 * sm(0.3, 0.9, t) : LEFTY ? 2 * CF.x - UF.x : UF.x, UF.y - (CUR() === 'ibbCF' ? 6 * sm(0.3, 0.9, t) : 0)); ctx.scale(KF * 0.92, KF * 0.92);   // 주심은 타자 쪽 어깨 너머로 봄 (왼손 타자면 반대쪽)
  shadow(0, 2, 40, 0.8);
  part(IMG.ufs, -14, -8, 26, 17); part(IMG.ufs, 14, -8, 26, 17, 0, -1, 1);
  const uy = Yq(-40, -16);
  part(IMG.uft, 0, uy - up * 6, 40, 48 * SQ);
  part(IMG[t > 2.02 && t < 2.75 ? 'uf1' : 'uf0'], 0, uy - 52 * HQ - up * 8, 80, 85, call * -6);
  if (up > 0.05) part(IMG.uff, 34 + 10 * call, Yq(-70 - 40 * call, -16), 24, 22, 0);
  ctx.restore();
  const ibS = CUR() === 'ibbCF' ? sm(0.3, 0.9, t) : 0;   // 고의사구: 일어서서 옆으로
  ctx.save(); ctx.translate(CF.x + IBBX(t), CF.y); ctx.scale(KF, KF);
  shadow(0, 2, 42, 0.9);
  part(IMG.cfs, -18, -8, 28, 18); part(IMG.cfs, 18, -8, 28, 18, 0, -1, 1);
  const pop = env(t, 1.86, 1.98);
  const cy = Yq(-26, -2);
  part(IMG.cft, 0, cy + pop * 2 - ibS * 20, 42, 48 * SQ * (1 + ibS * 0.18));
  part(IMG[t > 2.0 && t < 2.6 && !ibS ? 'cf1' : 'cf0'], 0, cy - 46 * HQ + pop * 2 - ibS * 26, 80, 82);
  const mm = ibS ? [lerp(8, 20, ibS), lerp(-40, -66, ibS)] : cfMittT(t); part(IMG.cfm, mm[0], Yq(mm[1], -2), 36, 31, 0, -1, 1);   // 포수 미트는 왼손: 주머니 엄지가 화면 오른쪽
  ctx.restore();
  ctx.save(); ctx.translate(LEFTY ? 2 * CF.x - BF.x : BF.x, BF.y); ctx.scale(LEFTY ? KF : -KF, KF);   // 좌우를 바꿔 홈플레이트(왼쪽)를 보게, 배트는 뒤 어깨(오른쪽) 위
  shadow(0, 2, 40, 0.9);
  const fl = env(t, 1.7, 1.95), br = breathe(t, true, 1), ang = t > 2.05 && t < 2.8;
  part(IMG.bfs, -15, -8, 27, 18); part(IMG.bfs, 15, -8, 27, 18, 0, -1, 1);
  const bun = CUR() === 'buntCF' ? sm(1.0, 1.32, t) : 0;   // 번트: 투수가 다리를 들 때 몸을 투수 쪽으로 돌리고 배트를 가슴 앞에 눕힘
  const bty = Yq(-38, -15) + bun * 5;
  part(IMG.bft, -fl * 3 * (1 - bun), bty, 38 * (1 + bun * 0.08), 45 * SQ, -fl * 4 * (1 - bun), 1, 1 + br);
  if (bun > 0.01) {   // 두 손: 뒤 손은 손잡이, 앞 손은 배트 가운데 (손가락은 배트 뒤로) — 배트는 홈플레이트 위로 거의 수평
    const tap = CUR() === 'buntCF' ? env(t, T_ARR - 0.08, T_ARR + 0.12) * 3 : 0;
    const hx = lerp(-29, -6, bun), hy = Yq(lerp(-60, -40, bun), -15) + tap;
    drawBat({ ang: lerp(-98 - fl * 8, -4, bun) * D, L: 1, dx: 0, dy: 0 }, hx, hy, 1);
    part(IMG.bfh, hx, hy, 17, 17); part(IMG.bfh, hx + lerp(3, 30, bun), hy + lerp(-8, -5, bun), 17, 17);
  } else {
    drawBat({ ang: (-98 - fl * 8 + Math.sin(t * 5) * 3) * D, L: 1, dx: 0, dy: 0 }, -29, Yq(-60, -15), 1);   // 두 손은 뒤 어깨 옆에서 배트를 위아래로
    part(IMG.bfh, -31, Yq(-56, -15), 17, 17); part(IMG.bfh, -28, Yq(-64, -15), 17, 17);
  }
  part(IMG[ang && !bun ? 'bf2' : 'bf0'], -6 - fl * 3 * (1 - bun) + bun * 4, bty - 48 * HQ - br * 40, 86, 75, (ang && !bun ? 6 * Math.sin((t - 2.05) * 20) * env(t, 2.05, 2.6) : 0));
  ctx.restore();
  if (SHOTO !== 'bunt') { const m = cfMitt(T_ARR); burst(m[0], m[1], t - T_ARR, 0.16, false); }
  // 투수 뒷모습
  const [tx, ty, tl, sx, sy] = cf.torso(t), lag = cf.torso(t - 0.04), h = cf.hand(t), g = cf.glove(t), f1 = cf.footF(t), f2 = cf.footB(t);
  ctx.save(); ctx.translate(PB.x, PB.y); ctx.scale(KB, KB);
  shadow(0, 0, 50, 0.9);
  // 뒤에서 보면: 글러브는 늘 몸 너머(앞쪽), 던지는 손은 뒤로 젖혀 올릴 때(0.95~1.5)만 몸 이쪽 → 그때만 몸 위에 그림
  const handNear = t >= 0.95 && t < 1.47;   // 공을 놓은 손은 잠깐 그 자리에 보였다가 앞(머리 너머)으로 사라짐
  part(IMG.pkg, g[0], g[1], 33, 32, -10);
  if (!handNear) part(IMG[t < T_REL ? 'pkb' : 'pkh'], h[0], h[1], 24, 25, t < T_REL ? 0 : 10);
  part(IMG.pks, f1[0], f1[1] - 10, 30 * f1[3], 27 * f1[3], f1[2]);
  part(IMG.pks, f2[0], f2[1] - 10, 30 * f2[3], 27 * f2[3], f2[2], -1, 1);
  const pbr = breathe(t, t < 0.5 || t > 2.4, 0);
  part(IMG.pkt, tx, ty, 44, 50, tl, sx, sy + pbr);
  part(IMG['pk' + cf.head(t)], lag[0], lag[1] - 50 * 1.04 - pbr * 40, 88, 82, lag[2] * 0.5);   // 등번호가 머리에 가리지 않게
  if (handNear) { const hs = 1 - 0.22 * sm(T_REL, 1.47, t); part(IMG[t < T_REL ? 'pkb' : 'pkh'], h[0], h[1], 24 * hs, 25 * hs, t < T_REL ? 0 : 10); }
  ctx.restore();
  // 공은 투수 몸 위에 그려 처음부터 끝까지 길이 다 보이게
  const buntHit = CUR() === 'buntCF' ? unwarpT(T_ARR - 0.03, BASE_C) : Infinity;   // 번트: 배트에 맞는 순간 공이 툭 떨어져 앞으로 구름
  if (tr > buntHit) {
    const c0 = cfBallW(buntHit), u = clamp((tr - buntHit) / 0.9, 0, 1), e = 1 - Math.pow(1 - u, 2.2), gy = CF.y - 2;
    const x = c0[0] + (LEFTY ? -1 : 1) * 30 * e, y = lerp(c0[1], gy + 10 * e, Math.min(1, u * 3.5)) - Math.abs(Math.sin(u * 7)) * 5 * (1 - u);
    shadow(x, gy + 10 * e + 1, 9, 0.5); ballDot(x, y, 4.2 + 1.2 * e);
    if (u < 0.15) burst(c0[0], c0[1], tr - buntHit, 0.12, false);
  }
  if (tr >= T_REL && tr <= Math.min(buntHit, T_REL + pDur(BASE_C))) {
    const b = cfBallW(tr), col = PITCH[PTYPE].col;
    ctx.save(); ctx.strokeStyle = `rgba(${col},0.85)`; ctx.lineCap = 'round'; let prev = null;   // 공이 지나간 자국 (가까울수록 굵게)
    for (let tt = T_REL; tt <= tr; tt += 0.008) { const p = cfBallW(tt); if (prev) { ctx.lineWidth = Math.max(2.6, p[2] * 1.25); ctx.globalAlpha = Math.min(1, (tt - T_REL) / 0.03); ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); } prev = p; }
    ctx.restore(); ballDot(b[0], b[1], b[2]); }
}

function closeCam(bg, cx, cy, fw, fh, par) {   // 배경은 덜, 사람은 더 움직여 깊이가 느껴지게 (배경 그림은 흐리지 않음)
  camera(bg, cx - par, cy, fw, fh);
  camera(bg + 'F', cx, cy, fw, fh);   // 같은 카메라 (배경 없이 위치만)
}
function lampGlow(t, lamps) {   // 조명탑 불빛이 살짝 번지고 일렁임
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [x, y] of lamps) { const r = 80 + 6 * Math.sin(t * 3 + x), g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, 'rgba(255,236,190,0.30)'); g.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  ctx.restore();
}
function motes(t, seed) {   // 햇빛 속에 떠다니는 먼지 (화면에 깊이감)
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) { const k = i * 97.13 + seed, x = (k * 13.7 + t * (8 + i % 5 * 3)) % 1100, y = 80 + (k * 7.3 % 330) + Math.sin(t * 0.9 + i) * 10, r = 1.2 + (i % 4) * 0.7;
    ctx.fillStyle = `rgba(255,232,180,${0.18 + 0.12 * Math.sin(t * 2 + i)})`; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  ctx.restore();
}
function vignette() {   // 화면 가장자리를 살짝 어둡게 해 인물에 눈이 가게
  ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const g = ctx.createRadialGradient(VW / 2, VH * 0.55, VH * 0.35, VW / 2, VH * 0.55, VW * 0.62);
  g.addColorStop(0, 'rgba(40,20,0,0)'); g.addColorStop(1, 'rgba(40,20,0,0.32)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); ctx.restore();
}
function sweatDrop(x, y, s, a) {   // 물방울: 투명하게 빛나는 방울 (얼룩처럼 보이지 않게)
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= a;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.bezierCurveTo(4, -3, 7, 2, 7, 5); ctx.arc(0, 5, 7, 0, Math.PI); ctx.bezierCurveTo(-7, 2, -4, -3, 0, -9); ctx.closePath();
  const g = ctx.createLinearGradient(-6, -8, 6, 12); g.addColorStop(0, 'rgba(235,248,255,0.95)'); g.addColorStop(1, 'rgba(150,200,235,0.85)');
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(70,110,150,0.7)'; ctx.lineWidth = 1.1; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.ellipse(-2.5, 3, 1.8, 3, -0.3, 0, 7); ctx.fill();
  ctx.restore();
}
/* 3) 클로즈업: 타석의 타자 ↔ 마운드의 투수가 서로 노려봄. 낮은 카메라에서 올려다보고, 뒤 관중석·조명은 또렷한 그림 */
function drawCloseBatter(t) {   // 오른손 타자: 투수 쪽(화면 오른쪽)을 노려보고, 배트는 뒤 어깨(화면 왼쪽) 위에서 까딱
  const push = sm(0, 2.7, t) + 0.05 * sm(1.4, 1.55, t);
  closeCam('cub', lerp(540, 500, push), lerp(262, 256, push), lerp(1100, 880, push), lerp(372, 330, push), 22 * push);   // 머리부터 발끝까지 (자막·버튼 자리 빼고)
  lampGlow(t, [[721, 55], [931, 59]]);
  const X = 430, Y = 424, br = Math.sin(t * 2.4) * 0.022, bob = Math.sin(t * 2.4 - 0.4) * 2.6;
  ctx.save(); ctx.translate(X, Y); ctx.scale(0.86, 0.86);
  boxMarks();
  shadow(0, -4, 160, 1.2);
  const dg = env(t, 0.25, 1.05) * Math.sin((t - 0.25) * 21);   // 앞발로 흙 고르기
  part(IMG.cbS, -44, -24, 98, 59);   // 신발 앞코는 투수 쪽(화면 오른쪽)
  part(IMG.cbS, 56 + dg * 7, -22 - Math.abs(dg) * 5, 98, 59, dg * 12);
  dust(60, -8, t - 0.42, 1.5); dust(64, -8, t - 0.8, 1.3);
  const th = 160 * 0.84, tw = 134, ty = -30 - th / 2 + 12;
  const w = t * 4.4, hx = -98 + 4 * Math.sin(w), hy = -146 + 3 * Math.cos(w) + bob;
  const ba = (-114 + 8 * Math.sin(w - 0.7)) * D, ux = Math.cos(ba), uy = Math.sin(ba);   // 배트는 뒤 어깨 위로 비스듬히
  drawBat({ ang: ba, L: 1, dx: 0, dy: 0 }, hx, hy, 1, IMG.batL, 262, 50);
  part(IMG.cbT, 0, ty - th * br / 2, tw, th * (1 + br));
  const face = inW(t, [[0.62, 0.72], [2.02, 2.1]]) ? 'cbH1' : (t > 1.45 ? 'cbH2' : 'cbH0');
  const hw = 238, hh = hw * 438 / 505, nod = 4 * sm(1.4, 1.6, t);
  part(IMG[face], 10, ty - th / 2 - hh / 2 + 36 + bob * 1.3 + nod * 0.6, hw, hh, nod + Math.sin(t * 1.3) * 1.2);
  // 두 손이 손잡이를 위아래로 붙여 쥠 (배트 줄기 위에 손이 겹쳐 이어져 보이게)
  part(IMG.cbF0, hx - ux * 6, hy - uy * 6, 58, 61, -30); part(IMG.cbF1, hx + ux * 34, hy + uy * 34, 54, 61, -24);
  ctx.restore();
  motes(t, 1); vignette();
}
function boxMarks() {   // 타석: 발을 둘러싼 분필 선 + 투수 쪽 앞의 홈플레이트 (같은 흙 위에 낮게 깔림)
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(250,244,228,.78)'; ctx.lineWidth = 5;
  ctx.shadowColor = 'rgba(250,240,220,.35)'; ctx.shadowBlur = 3;
  ctx.beginPath(); ctx.moveTo(-182, -46); ctx.lineTo(118, -46); ctx.moveTo(-200, 26); ctx.lineTo(132, 26); ctx.moveTo(-182, -46); ctx.lineTo(-200, 26); ctx.stroke();
  ctx.shadowBlur = 0;
  const px = 238, py = -6;   // 홈플레이트: 오각형을 땅에 눕힘 (앞이 넓고 뒤가 뾰족)
  ctx.fillStyle = 'rgba(70,40,20,.35)'; ctx.beginPath(); ctx.ellipse(px + 6, py + 6, 74, 16, 0, 0, 7); ctx.fill();
  const g = ctx.createLinearGradient(px - 60, py - 14, px + 60, py + 14); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#e8dcc6');
  ctx.fillStyle = g; ctx.strokeStyle = 'rgba(120,80,50,.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px - 64, py + 6); ctx.lineTo(px - 50, py - 10); ctx.lineTo(px + 50, py - 10); ctx.lineTo(px + 64, py + 6); ctx.lineTo(px, py + 16); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(150,100,60,.35)'; ctx.beginPath(); ctx.moveTo(px - 64, py + 6); ctx.lineTo(px, py + 16); ctx.lineTo(px + 64, py + 6); ctx.lineTo(px, py + 20); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawClosePitcher(t) {   // 오른손 투수: 마운드에서 모자챙 아래로 포수 사인을 노려봄. 던지는 손(오른손)으로 공을 굴리고, 글러브는 왼손
  const push = sm(0, 2.5, t) + 0.05 * sm(1.25, 1.45, t);
  closeCam('cup', lerp(560, 600, push), lerp(262, 256, push), lerp(1100, 880, push), lerp(372, 330, push), -22 * push);
  lampGlow(t, [[281, 55], [813, 55]]);
  const X = 610, Y = 424, br = Math.sin(t * 2.2) * 0.022, bob = Math.sin(t * 2.2 - 0.4) * 2.4;
  ctx.save(); ctx.translate(X, Y); ctx.scale(0.88, 0.88);
  shadow(0, -4, 150, 1.2);
  part(IMG.cpS, -42, -24, 94, 58); part(IMG.cpS, 44, -22, 94, 58);   // 신발 앞코는 포수 쪽(화면 왼쪽)
  const th = 146 * 0.86, tw = 130, ty = -30 - th / 2 + 12;
  part(IMG.cpT, 0, ty - th * br / 2, tw, th * (1 + br));
  // 고개: 사인 하나는 고개 저어 거르고(0.45~0.95), 다음 사인에 끄덕(1.2~1.5)
  const shake = env(t, 0.45, 0.95) * Math.sin((t - 0.45) * 26) * 6, nod = env(t, 1.2, 1.5) * 9;
  const face = inW(t, [[0.28, 0.37], [2.08, 2.16]]) ? 'cpH1' : (t > 1.5 ? 'cpH2' : 'cpH0');
  const hw = 236, hh = hw * 438 / 490, hx = -6 + shake, hy = ty - th / 2 - hh / 2 + 34 + bob * 1.2 + nod;
  part(IMG[face], hx, hy, hw, hh, -nod * 0.5 + shake * 0.3);
  // 오른손 투수가 화면 왼쪽을 보고 섬: 가까운 쪽(화면 오른쪽)이 왼손 = 글러브, 먼 쪽(화면 왼쪽)이 오른손 = 공
  // 공 굴리기: 손가락 자리를 바꿔 쥐며 살짝 돌림
  const fid = Math.sin(t * 7) * 1.6 * (1 - env(t, 1.2, 1.6));   // 글러브 안에서 공을 만지작
  part(IMG.cpGB, 6 + fid, ty + 6 + bob * 0.5, 106, 107, -4 + fid * 1.5);
  // 진땀: 해설이 말할 때 관자놀이에서 흘러내림
  for (const t0 of [0.6, 1.55]) { const u = (t - t0) / 1.0; if (u > 0 && u < 1) sweatDrop(hx + 56 + u * 4, hy - 30 + u * u * 70, 1.25, Math.min(1, u * 6) * (1 - sm(0.8, 1, u))); }
  ctx.restore();
  motes(t, 7); vignette();
}

/* =========================================================
   4) 외야: 홈런 타구, 펜스까지 쫓아가 뛰어오르는 외야수
   ========================================================= */
const OF = {
  end: 3.0,
  run: track([[0,260],[1.5,800],[1.62,822],[3.0,830]]),
  jump: t => 46 * env(t, 1.52, 2.05),
  ball: t => { const u = clamp(t / 1.9, 0, 1); return [lerp(-40, 900, u), lerp(250, 170, u) - 95 * Math.sin(Math.PI * u), 6.5 - 2 * u]; },
  sfx: [[1.95,'homerun',0.8],[1.9,'cheer',0.5]],
};
function drawRunner(x, y, k, t, speed, faceImg, bodyImg, shoe, hand, glove, mirror, opt = {}) {  // 뛰는 사람: 발 번갈아, 손 흔들기, 앞으로 기울기
  const ph = t * speed, s1 = Math.sin(ph), c1 = Math.cos(ph), lift = opt.air || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(mirror ? -k : k, k);
  shadow(0, 2 + lift, 44, lift > 0 ? 0.5 : 1);
  const lean = opt.lean != null ? opt.lean : 10, bob = -Math.abs(c1) * 4 - lift;
  part(shoe, -14 * s1 - 2, -9 - Math.max(0, -c1) * 10 - lift, 29, 18, -15 * s1);
  const by = Yq(-38, -14), hy = Yq(-44, -14);
  const gs0 = (opt.gs != null ? opt.gs : ((opt.back || faceImg === IMG.pk0) ? -1 : 1)) * (mirror ? -1 : 1);
  part(hand, (-14 * s1 - 8) * gs0, hy + bob - 8 * c1, 18, 18);   // 던지는 손(오른손)은 글러브 반대쪽
  part(bodyImg, 4, by + bob, 40, 48 * SQ, lean);
  part(shoe, 14 * s1 + 2, -9 - Math.max(0, c1) * 10 - lift, 29, 18, 15 * s1);
  part(faceImg, 10, by - 50 * HQ + bob, 86, 80, lean * 0.4 + (opt.headTilt || 0), opt.faceFlip ? -1 : 1, 1);
  // 글러브는 왼손: 앞모습이면 화면 오른쪽(주머니가 보이게 그림을 뒤집음), 뒷모습이면 화면 왼쪽. 몸을 좌우로 뒤집어 그려도 글러브 쪽은 그대로
  const back = opt.back || faceImg === IMG.pk0, gs = (opt.gs != null ? opt.gs : (back ? -1 : 1)) * (mirror ? -1 : 1);
  if (glove) part(glove, opt.gx != null ? opt.gx * gs : (22 + 10 * s1) * gs, opt.gy != null ? Yq(opt.gy, -14) : hy + bob + 8 * c1, 30, 31, -10 * gs, (back ? 1 : -1) * gs);
  else part(hand, (14 * s1 + 14) * gs, hy + bob + 8 * c1, 18, 18);
  ctx.restore();
}
const OFC = { ball: t => { const u = clamp(t / 1.6, 0, 1); return [lerp(-40, 852, u), lerp(250, 214, u) - 110 * Math.sin(Math.PI * u), 6.5 - 2 * u]; } };   // 뜬공 아웃: 외야수가 뛰어올라 글러브로 잡음
function drawOFCatch(t) {
  const cx = lerp(420, 720, sm(0, 1.7, t));
  camera('of', cx, 240, 560, 320);
  const x = OF.run(t)[0], jp = OF.jump(t) * 0.75, up = jp > 1;
  drawRunner(x, 366, 1.6, t, t < 1.5 ? 15 : 4, IMG[t > 1.4 ? 'f1b' : 'f1a'], IMG.pt0, IMG.psh, IMG.phand, IMG.pglove, false,
    { air: jp, lean: up ? -6 : 10, gx: up ? 20 + jp * 0.2 : undefined, gy: up ? -96 - jp * 0.6 : undefined, headTilt: up ? -14 : 0 });
  if (t < 1.6) { const b = OFC.ball(t); for (let k = 4; k >= 1; k--) { const q = OFC.ball(t - k * 0.02); ctx.fillStyle = `rgba(255,252,240,${0.08 * (5 - k)})`; ctx.beginPath(); ctx.arc(q[0], q[1], q[2], 0, 7); ctx.fill(); } ballDot(b[0], b[1], b[2]); }
}
function drawOF(t) {
  const cx = lerp(420, 720, sm(0, 1.7, t));
  camera('of', cx, 240, 560, 320);   // 외야수를 크게, 따라가며
  const b = OF.ball(t), x = OF.run(t)[0], jp = OF.jump(t), up = jp > 1;
  const runSpeed = t < 1.5 ? 15 : 4;
  drawRunner(x, 366, 1.6, t, runSpeed, IMG[t > 1.4 ? 'f1b' : 'f1a'], IMG.pt0, IMG.psh, IMG.phand, IMG.pglove, false,
    { air: jp, lean: up ? -6 : 10, gx: up ? 20 + jp * 0.2 : undefined, gy: up ? -96 - jp * 0.6 : undefined, headTilt: up ? -14 : 0 });
  if (t < 2.05) { for (let k = 4; k >= 1; k--) { const p = OF.ball(t - k * 0.02); ctx.fillStyle = `rgba(255,252,240,${0.08 * (5 - k)})`; ctx.beginPath(); ctx.arc(p[0], p[1], p[2], 0, 7); ctx.fill(); } ballDot(b[0], b[1], b[2]); }
  burst(900, 160, t - 1.9, 0.3, true);
}

/* =========================================================
   5) 관중
   ========================================================= */
function drawCrowd(t) {
  camera('crowd', 550, 330, 900 - 120 * sm(0, 3, t), 420 - 50 * sm(0, 3, t));
  const fans = [[240,0,0.0],[410,1,1.3],[580,2,2.1],[750,3,0.6],[915,5,2.7]];   // 앞줄 응원단: 얼굴이 화면 안·자막 위에 들어오게
  for (const [x, i, ph] of fans) {
    const bob = -Math.abs(Math.sin(t * 7 + ph)) * 16, y = 548 + bob, hw = Math.sin(t * 9 + ph) * 18;
    part(IMG['fb' + i], x, y - 40, 110, 110);
    const fhI = MODE3 ? IMG.fhd : handSprite(i % 2 ? 'open' : 'fist'), fhS = MODE3 ? 1 : 1.2;   // 번쩍 든 손: 손가락·주먹이 보이게
    part(fhI, x - 70, y - 150 - Math.abs(hw), 44 * fhS, 42 * fhS, -8, -1, 1); part(fhI, x + 70, y - 150 - Math.abs(Math.cos(t * 9 + ph) * 18), 44 * fhS, 42 * fhS, 8);
    if (i % 2 === 0) part(IMG.ftw, x + 82, y - 205, 120, 48, 30 + hw * 1.5);
    part(IMG['fh' + i], x, y - 130, 190, 152, Math.sin(t * 5 + ph) * 4);
  }
  // 꽃종이
  const cols = ['#e2463a', '#ffffff', '#f6c343', '#3a7bd5'];
  for (let i = 0; i < 70; i++) { const sx = (i * 137.5) % 1100, sp = 60 + (i * 37) % 80, y = ((t * sp + i * 53) % 700) - 40, x = sx + Math.sin(t * 2 + i) * 20; ctx.save(); ctx.translate(x, y); ctx.rotate(t * 3 + i); ctx.fillStyle = cols[i % 4]; ctx.fillRect(-4, -2, 8, 4); ctx.restore(); }
}

/* =========================================================
   6) 1루: 땅볼 아웃(수비) / 홈런 뒤 베이스 돌기(주루)
   ========================================================= */
const BAG = { x: 885, y: 384 };
const FB1 = { x: 975, y: 356 }, BU = { x: 700, y: 340 };   // 1루수는 베이스 오른쪽에서 발만 뻗고, 1루심은 왼편 뒤쪽: 주자가 둘을 한꺼번에 가리지 않게
const D1 = {
  out: { end: 3.2, run: track([[0,360],[1.75,890],[2.15,1085],[3.2,1330]]), sfx: [[1.65,'mitt',0.7],[1.9,'ump_out',0.9]] },
  trot: { end: 3.6, run: track([[0,290],[1.8,560],[3.6,790],[4.5,900]]), sfx: [[0.2,'cheer',0.35]] },
};
function d1Glove(t) { const s = sm(1.2, 1.58, t) * (1 - sm(2.2, 2.6, t)); return [lerp(14, 50, s), lerp(-44, -40, s)]; }
function drawFirst(kind, t) {
  const d = D1[kind], x = d.run(t)[0];
  camera('1b', clamp(x + 60, 600, 820), 300, 720, 320);   // 처음부터 1루수·1루심까지 다 들어오게
  // 1루심 (왼쪽을 봄) — 아웃 장면에만
  if (kind === 'out') {
  ctx.save(); ctx.translate(BU.x, BU.y); ctx.scale(-1.0, 1.0);
  shadow(0, 2, 40, 1);
  const call = kind === 'out' ? env(t, 1.85, 2.9) : 0, hammer = kind === 'out' ? sm(1.85, 2.0, t) * (1 - sm(2.6, 2.9, t)) : 0;
  part(IMG.ush, -14, -8, 29, 17); part(IMG.ush, 14, -8, 29, 17);
  part(IMG.ut1, 4 - hammer * 6, Yq(-38, -14), 44, 48 * SQ, 8 - hammer * 14);
  part(IMG[call > 0.2 ? 'uh1' : 'uh0'], 6 - hammer * 6, Yq(-38, -14) - 50 * HQ, 80, 83, -hammer * 6);
  part(hammer > 0.1 && !MODE3 ? handSprite('fist') : IMG[hammer > 0.1 ? 'ufist' : 'uopen'], lerp(18, -10, hammer), Yq(lerp(-30, -110, hammer), -14) + 30 * Math.max(0, Math.sin((t - 2.05) * 14)) * hammer * (t > 2.05 && t < 2.3 ? 1 : 0), 26, 24);
  ctx.restore();
  }
  // 1루수 (왼쪽을 봄)
  const s = kind === 'out' ? sm(1.2, 1.58, t) * (1 - sm(2.2, 2.6, t)) : 0, g = d1Glove(t);
  const fbx = kind === 'out' ? FB1.x : 985;   // 홈런 뒤엔 1루수가 베이스 뒤쪽에 비켜 서 있음
  ctx.save(); ctx.translate(fbx, FB1.y); ctx.scale(-1.1, 1.1);
  shadow(0, 2, 44, 1);
  part(IMG.psh, -16, -9, 30, 18); part(IMG.psh, kind === 'out' ? (fbx - BAG.x) / 1.1 : 16, -9, 30, 18);   // 앞발은 1루 베이스 위
  const fty = Yq(-40 + s * 4, -16);
  part(IMG[s > 0.3 ? 'pt1' : 'pt0'], lerp(0, 12, s), fty, 42, 48 * SQ, lerp(0, 18, s));
  const sad = kind === 'trot' && t > 1.6;
  part(IMG[sad ? 'f2b' : (s > 0.3 ? 'f2b' : 'f2a')], lerp(2, 18, s), fty - 50 * HQ + s * 2, 86, 82, lerp(0, 10, s) + (sad ? 8 : 0));
  if (kind === 'out') { part(IMG.pglove, g[0], Yq(g[1], -16), 30, 31, -10); part(IMG.phand, -6, Yq(-42, -16), 20, 20); }
  else { part(IMG.pglove, 16, Yq(-44, -16), 30, 31, -10); part(IMG.phand, -6, Yq(-42, -16), 20, 20); }
  ctx.restore();
  // 달리는 타자 (오른쪽으로)
  const done = kind === 'out' && t > 1.9, slow = kind === 'out' ? (t < 1.75 ? 17 : lerp(17, 6, sm(1.75, 2.4, t))) : 11;
  const face = kind === 'out' ? (t < 1.75 ? 'bh1' : 'bh6') : (inW(t, [[1.2,1.32]]) ? 'bh7' : 'bh3');
  drawRunner(x, 406, 1.3, t, slow, IMG[face], IMG.bt0, IMG.bsh, IMG.bhd, kind === 'trot' ? null : null, false,
    { lean: done ? 2 : (kind === 'trot' ? 6 : 12), headTilt: done ? 10 : 0 });
  if (kind === 'trot') { const up = env(t, 1.6, 2.6); if (up > 0.02) { ctx.save(); ctx.translate(x, 406); ctx.scale(1.3, 1.3); part(IMG.bhd, 18, -96 - up * 20, 20, 20); ctx.restore(); } }
  // 공: 왼쪽 밖에서 날아와 1루수 글러브로
  if (kind === 'out' && t > 1.15 && t < 1.66) {
    const u = (t - 1.15) / 0.5, gw = [FB1.x - g[0] * 1.1, FB1.y + Yq(g[1], -16) * 1.1], s0 = [CAM.vx - 20, 300];
    const bx = lerp(s0[0], gw[0], u), by = lerp(s0[1], gw[1], u) - 30 * Math.sin(Math.PI * u);
    for (let k = 4; k >= 1; k--) { const uu = u - k * 0.03; if (uu < 0) continue; ctx.fillStyle = `rgba(255,252,240,${0.08 * (5 - k)})`; ctx.beginPath(); ctx.arc(lerp(s0[0], gw[0], uu), lerp(s0[1], gw[1], uu) - 30 * Math.sin(Math.PI * uu), 4.5, 0, 7); ctx.fill(); }
    ballDot(bx, by, 5);
  }
  if (kind === 'out') { burst(FB1.x - 50 * 1.1, FB1.y - 40 * 1.1, t - 1.66, 0.16, false); dust(BAG.x, BAG.y + 6, t - 1.75); }
}

/* =========================================================
   7) 중계석: 캐스터·해설, 말할 때 입이 움직여요
   ========================================================= */
/* 입 모양: 자막 글자를 한 자씩 따라가며 열고 닫음 (아·애·야처럼 큰 모음은 크게) */
const WIDE = new Set([0, 1, 2, 3, 9, 10]);   // ㅏ ㅐ ㅑ ㅒ ㅘ ㅙ
function mouthAt(l, t) {
  const chars = Array.from(l.text), dur = l.t1 - l.t0, per = dur / chars.length, u = (t - l.t0) / per, k = Math.floor(u), f = u - k;
  const ch = chars[Math.min(k, chars.length - 1)] || ' ', c = ch.codePointAt(0);
  if (c >= 0xAC00 && c <= 0xD7A3) {
    if (f > 0.72) return 0;                          // 글자 사이 잠깐 닫기
    const jung = Math.floor(((c - 0xAC00) % 588) / 28);
    return WIDE.has(jung) ? (l.loud ? 2 : 1) : (f < 0.5 ? 1 : 0);
  }
  if (/[0-9A-Za-z]/.test(ch)) return f < 0.6 ? 1 : 0;
  return 0;                                          // 띄어쓰기·문장부호
}
const DESK = 346;   // 책상 뒤 모서리 (사람 몸은 여기서 책상 뒤로 숨음)
const DESK_FRONT = [[395, 280, 50, 66], [653, 280, 58, 66]];   // 사람보다 앞에 있는 두 마이크
function boothFront() {
  const img = IMG.bg_booth; if (!img || !img.width) return;
  const k = img.height / 471;
  ctx.drawImage(img, 0, DESK * k, img.width, img.height - DESK * k, 0, DESK, 1100, 471 - DESK);
  for (const [x, y, w, h] of DESK_FRONT) ctx.drawImage(img, x * k, y * k, w * k, h * k, x, y, w, h);
}
function drawBooth(t, lines) {
  camera('booth', 550, 262, 800, 330);
  const talk = who => (lines || []).find(l => l.who === who && t >= l.t0 && t < l.t1);
  const SEAT = { A: 318, B: 790 };
  for (const who of ['A', 'B']) {
    const l = talk(who), x = SEAT[who], f = who === 'A' ? 'caA' : 'caB', face = who === 'A' ? 1 : -1;
    let m = 0;
    if (l) m = mouthAt(l, t);
    else if (inW(t % 3.7, [[who === 'A' ? 1.2 : 2.6, (who === 'A' ? 1.2 : 2.6) + 0.13]])) m = 3;
    const lean = l ? Math.sin(t * 3 + (who === 'A' ? 0 : 1)) * 2 : 0, bob = l ? -Math.abs(Math.sin(t * 6)) * 2 : Math.sin(t * 2) * 1;
    part(IMG[who === 'A' ? 'catA' : 'catB'], x, 352 + bob * 0.4, 158, 168);
    part(IMG[f + m], x + face * 6, 205 + bob, 210, who === 'A' ? 200 : 197, lean);
  }
  boothFront();   // 책상 앞쪽·마이크를 다시 그려 몸 아래를 가림
  for (const who of ['A', 'B']) { const x = SEAT[who], face = who === 'A' ? 1 : -1, l = talk(who), gest = l ? Math.sin(t * 7 + (who === 'A' ? 0 : 2)) : 0;
    part(IMG.cahand, x + face * 62, 350 - Math.max(0, gest) * 24, 44, 43); part(IMG.cahand, x - face * 56, 356, 44, 43); }
}

/* =========================================================
   중계 이어 보기 / 장면 고르기
   ========================================================= */
/* =========================================================
   8) 칠 때: 1루 쪽 우리 덕아웃에서 보는 화면
   실제 배치: 1루 덕아웃에서 보면 홈이 왼쪽, 투수가 오른쪽. 오른손 타자는 홈플레이트 건너편(3루 쪽) 타석에서 이쪽을 보고 서고,
   포수·심판은 홈 쪽(왼쪽)에서 투수(오른쪽)를 봄. 옆 화면 세상을 좌우로 바꿔 그리되, 투수는 화면 밖(오른쪽)에 둠.
   ========================================================= */
const DUG_CAM = [772, 318, 470, 235];   // 맞는 자리가 화면 안쪽에, 사람들은 조금 위로 (아래는 난간·감독 자리)
// 덕아웃 동료: 난간 뒤에서 머리만 내밀고 두 손은 난간 위. 맞는 순간 벌떡 뛰며 두 손을 번쩍, 삼진이면 고개를 떨굼
const MATES = [[0.555, 'dh0', 0.0, 'dbt0'], [0.665, 'dh2', 1.3, 'dbt1'], [0.775, 'dh3', 2.1, 'dbt2']];   // 12/25: 옆 사람 손과 겹쳐 손이 몇 개인지 헷갈리지 않게 간격을 벌림   // [화면 x, 뒷머리, 박자 어긋남]
function dugMates(t, mood, rh, front) {
  const hitT = unwarpT(T_HIT, BASE_H), kT = 2.0;
  const up = mood === 'hit' ? sm(hitT + 0.04, hitT + 0.2, t) : 0, down = mood === 'k' ? sm(kT, kT + 0.45, t) : 0;
  const hs = VH * 0.2, railY = VH - rh;
  for (const [fx, nm, ph, bd] of MATES) {
    const tt = t - ph * 0.04, bounce = up * (VH * 0.03 + VH * 0.022 * Math.abs(Math.sin((tt - hitT) * 8.5 + ph)));
    const idle = Math.sin(t * 1.7 + ph) * VH * 0.004;
    const x = VW * fx + Math.sin(t * 0.9 + ph) * 2, hy = railY - hs * 0.3 - bounce + down * VH * 0.035 + idle;
    const head = up > 0.5 && nm === 'dh2' ? 'dh5' : (down > 0.5 && nm !== 'dh3' ? 'dh4' : nm), tilt = down * (nm === 'dh0' ? -10 : 8);
    if (!front) { const bi = IMG[bd]; if (bi && bi.width) part(bi, x, hy + hs * 0.6, hs * 0.74, hs * 0.86, tilt * 0.4);   // 몸통: 평소엔 난간 뒤, 뛰면 같이 올라와 보임
      const im = IMG[head]; if (im && im.width) part(im, x, hy, hs * im.width / im.height, hs, tilt + up * Math.sin((tt - hitT) * 9 + ph) * 6); continue; }
    // 손: 평소엔 난간 위에 얹고, 맞으면 머리 위로 흔들고, 삼진이면 난간 아래로 축 늘어짐
    const hsz = VH * 0.075;
    for (const sd of [-1, 1]) {
      const rx = x + sd * hs * 0.3, ry = railY + VH * 0.008 + down * VH * 0.03;
      const ux = x + sd * hs * 0.56, uy = hy - hs * 0.42 + Math.sin((tt - hitT) * 11 + sd + ph) * VH * 0.02;
      if (up <= 0.4) part(IMG.pkh, lerp(rx, ux, up), lerp(ry, uy, up), hsz, hsz, sd * 12, sd < 0 ? -1 : 1, 1);
    }
    if (up > 0.4) {   // 맞으면 응원 수건을 머리 위로 펼쳐 흔듦: 두 주먹이 수건 양 끝을 쥠 (동그란 손만 떠 있으면 공처럼 보여서)
      const k = sm(0.4, 0.7, up), wv = Math.sin((tt - hitT) * 11 + ph) * VH * 0.02;
      const lift = hs * (0.78 + (ph > 1 && ph < 2 ? 0.16 : 0)), tw = hs * 0.33, ax = x - tw, bx = x + tw, ay = hy - lift + wv, by = hy - lift - wv;   // 머리 위로, 가운데 사람은 조금 더 높이: 수건끼리 안 겹치고 얼굴을 안 가림
      ctx.save(); ctx.globalAlpha *= k; towel(ax, ay, bx, by, t, ph, window.__UC || '#d8322b');
      part(handSprite('fist'), ax, ay, hsz * 1.1, hsz * 1.1, -14, -1, 1); part(handSprite('fist'), bx, by, hsz * 1.1, hsz * 1.1, 14);
      ctx.restore();
    }
  }
}
function dugFront(t = 0, mood = 'hit') {   // 화면 앞쪽 가장자리: 덕아웃 난간 + 동료들 + 오른쪽 아래 감독 뒷모습 (타자·공은 가리지 않게 아래쪽만)
  const im = IMG.dug_rail; if (!im || !im.width) return;
  if (LEFTY) ctx.setTransform(-DPR, 0, 0, DPR, VW * DPR, 0); else ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const w = im.width, h = im.height, rh = VH * 0.11;
  dugMates(t, mood, rh, false);
  const mh = VH * 0.34, mw = mh * (w * 0.28) / (h * 0.74);   // 감독은 난간 뒤에 서 있고(난간 위쪽만 그림), 난간을 그 앞에 한 번에 그려 이음새가 없게
  ctx.drawImage(im, w * 0.72, 0, w * 0.28, h * 0.74, VW - mw - VW * 0.015, VH - rh * 0.5 - mh, mw, mh);
  ctx.drawImage(im, 0, h * 0.69, w * 0.7, h * 0.31, 0, VH - rh, VW, rh);                 // 난간은 화면 폭만큼
  dugMates(t, mood, rh, true);
}
function dugView(variant, t, cam, mood) {   // 왼손 타자는 3루 쪽 덕아웃에서 봄: 세상을 그대로 그리고(타자가 1루 쪽 타석에서 이쪽을 봄), 앞의 난간·동료만 좌우로
  const c = cam || DUG_CAM;
  drawSide(variant, t, c, !LEFTY);   // (거울 카메라도 화면 가운데는 같은 자리)
  dugFront(t, mood);
}
function drawDug(t, cam) { dugView('hit', t, cam, 'hit'); }

/* =========================================================
   9) 큰 타구·홈런: 홈 뒤 관중석에서 보는 화면 (앞줄 관중 뒷모습 + 타구가 뻗는 길)
   ========================================================= */
const ST = { plate: [550, 340], first: [754, 271], second: [550, 237], third: [345, 271], box: LEFTY ? [600, 347] : [500, 347] };   // 배경 그림의 베이스 자리   // 홈 뒤에서 보면 오른손 타자는 홈 왼쪽(3루 쪽) 타석
const FRONT = ['f1a', 'pt0', 'psh', 'phand', 'pglove'], BACK = ['pk0', 'pkt', 'pks', 'pkh', 'pkg'];
const NUM = { cf: 'pkt24', rf: 'pkt8', lf: 'pkt5', ss: 'pkt6', '2b': 'pkt11', p: 'pkt', '1b': 'pkt33', '3b': 'pkt9' };   // 뒷모습 등번호가 사람마다 다름 (투수만 17)
// 수비: [이름, 처음 자리 x, y, 크기, 쫓아갈 자리(없으면 제자리), 출발, 도착]
const STF = [['cf', 552, 214, 0.322, [648, 200], 0.25, 2.3, 'f1'], ['rf', 735, 216, 0.333, [772, 202], 0.3, 2.2, 'f3'], ['lf', 372, 216, 0.333, [420, 207], 0.4, 1.6, 'f2F'],   // 외야수는 담장 앞 흙길(y≈192)을 넘지 않음
  ['ss', 452, 236, 0.391, [488, 228], 0.3, 1.0, 'f3F'], ['2b', 645, 236, 0.391, [675, 226], 0.3, 1.1, 'f1F'], ['p', 547, 274, 0.46, null, 0, 0, 'f1'], ['1b', 800, 268, 0.448, null, 0, 0, 'f3'], ['3b', 322, 266, 0.448, null, 0, 0, 'f2F']];   // 사람마다 얼굴이 다름
const FACE = (fc, ab) => IMG[fc.slice(0, 2) + ab];   // 얼굴 그림 (F가 붙으면 좌우를 뒤집어 다른 사람처럼)
const FFLIP = fc => fc.endsWith('F');
function standPeople(t) {   // 그라운드의 사람들: 거리에 맞는 크기로, 공이 뜨면 돌아서서 쳐다보거나 쫓아감
  for (const [n, x, y, k, to, a, b, fc] of STF) {
    const turn = t > (to ? 0.35 : 1.4);   // 외야는 바로 돌아서 쫓아가고, 내야는 처음엔 얼굴을 든 채 공을 올려다봄
    const tt = to ? 0.35 : 1.4, sq = Math.max(0.15, Math.min(1, Math.abs(t - tt) / 0.09));   // 돌아설 때 몸을 좁혔다 펴서 한 번에 바뀌어 보이지 않게
    ctx.save(); ctx.translate(px0(x, to, a, b, t), 0); ctx.scale(sq, 1); ctx.translate(-px0(x, to, a, b, t), 0);
    const u = to ? sm(a, b, t) : 0, px = to ? lerp(x, to[0], u) : x, py = to ? lerp(y, to[1], u) : y, run = to && t > a && t < b + 0.1;
    const [, bo, sh, ha, gl] = turn ? BACK : FRONT, face = turn ? IMG.pk0 : FACE(fc, 'a');   // 멀리 있는 얼굴은 단순한 표정 하나로
    drawRunner(px, py, k, t, run ? 15 : 0, face, IMG[turn ? NUM[n] : bo] || IMG[bo], IMG[sh], IMG[ha], IMG[gl], to ? to[0] < x : false, { headTilt: turn ? 0 : -10 * sm(0.2, 0.6, t), faceFlip: !turn && FFLIP(fc), back: turn });
    ctx.restore();
  }
}
function px0(x, to, a, b, t) { return to ? lerp(x, to[0], sm(a, b, t)) : x; }
function standNear(t) {   // 포수·심판: 홈 바로 뒤라 공보다 카메라에 가까움 → 공 다음에 그림 (이쪽으로 등을 보임)
  drawRunner(ST.plate[0] + 4, ST.plate[1] + 18, 0.56, t, 0, IMG.cbh, IMG.cbt, IMG.pks, IMG.pkh, IMG.pkg, false, { back: true, lean: 0 });   // 포수: 헬멧·보호대·등번호 2 뒷모습
  drawRunner(ST.plate[0] + (LEFTY ? -44 : 52), ST.plate[1] + 40, 0.6, t, 0, IMG.ubh, IMG.ubt, IMG.ush, IMG.pkh, null, false, { back: true, lean: 0 });    // 주심: 검은 모자·심판 옷 뒷모습
}
function standBall(t) {   // 홈에서 가운데 담장 너머로: 멀어질수록 작아지고, 높이 떴다가 관중석에 떨어짐
  const s = clamp(t / 2.3, 0, 1.15), g = Math.min(s, 1), sc = 1 - 0.64 * Math.min(s, 1.1);
  const gp = 1 - Math.pow(1 - g, 1.5);   // 땅 위 그림자 자리: 처음엔 빨리, 담장 가까이선 천천히 (원근)
  const gy = ST.plate[1] - 16 - 206 * gp - (s > 1 ? 14 * (s - 1) / 0.15 : 0), hh = 120 * s * (1.15 - s) / (0.575 * 0.575);
  return [ST.plate[0] + 235 * gp + (s > 1 ? 20 * (s - 1) / 0.15 : 0), gy - hh * sc, Math.max(4, 11 * sc)];   // 오른쪽 가운데 담장 너머로
}
// ?hc=홈 팀 색: 앞줄 관중의 빨간 모자·옷을 홈 팀 색으로 (원정이면 상대 팀 색 → 남의 구장에 온 느낌)
const HC = (location.search.match(/[?&]hc=%23([0-9a-fA-F]{6})/) || [])[1] || null;
let FANSC = null;
function fansImg() {
  const im = IMG.fans_back; if (!HC || !im || !im.width) return im;
  if (FANSC) return FANSC;
  try {
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), a = d.data, tr = parseInt(HC.slice(0, 2), 16), tg = parseInt(HC.slice(2, 4), 16), tb = parseInt(HC.slice(4, 6), 16);
    const tl = (tr * 0.3 + tg * 0.59 + tb * 0.11) || 1;
    for (let i = 0; i < a.length; i += 4) {
      const r = a[i], gg = a[i + 1], b = a[i + 2];
      if (r > 90 && r > gg * 1.55 && r > b * 1.55) {   // 빨간 천만 (피부·머리색은 그대로)
        const l = r * 0.3 + gg * 0.59 + b * 0.11, k = Math.min(2.2, l / tl * 1.35);
        a[i] = Math.min(255, tr * k); a[i + 1] = Math.min(255, tg * k); a[i + 2] = Math.min(255, tb * k);
      }
    }
    g.putImageData(d, 0, 0); FANSC = c;
  } catch (e) { FANSC = im; }
  return FANSC;
}
function fansFront(t, hr = true) {   // 앞줄 관중 뒷모습: 공이 멀리 갈수록 펄쩍펄쩍
  const im = fansImg(); if (!im || !im.width) return;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const fh = VH * 0.27, fw = fh * im.width / im.height, n = 9, sw = im.width / n, dw = fw / n, cheer = sm(0.7, 1.5, t), hands = hr ? sm(1.6, 2.1, t) : 0, rise = hr ? sm(2.3, 2.6, t) : 0;
  for (let i = 0, x0 = -fw * 0.08; x0 < VW; i++, x0 += fw) {
    for (let j = 0; j < n; j++) {
      const bob = -Math.abs(Math.sin(t * (7 + (j % 3)) + j * 1.7 + i * 2.3)) * VH * 0.035 * cheer - Math.sin(t * 2 + j) * 1.5 - rise * VH * 0.03;   // 홈런이면 다 일어섬
      const jj = i % 2 ? n - 1 - j : j;   // 이웃 줄은 좌우를 바꿔 같은 사람이 반복돼 보이지 않게
      ctx.save(); ctx.translate(x0 + (j + 0.5) * dw, VH - fh * 0.93 + bob); if (i % 2) ctx.scale(-1, 1);
      ctx.drawImage(im, jj * sw, 0, sw, im.height, -dw / 2 - 0.5, 0, dw + 1, fh); ctx.restore();
      if (hands > 0 && (j + i) % 3 === 0) for (const sd of [-1, 1]) {   // 두 손 번쩍 (떠 있는 동그란 손)
        const hx = x0 + (j + 0.5) * dw + sd * dw * 0.4, hy = VH - fh * 0.86 + bob - fh * 0.08 * hands + Math.sin(t * 10 + j * 2 + sd) * VH * 0.01;
        part(handSprite((i + j) % 2 ? 'open' : 'fist'), hx, hy, dw * 0.36, dw * 0.36, sd * (10 + 14 * Math.sin(t * 13 + j)), sd < 0 ? -1 : 1, 1); }   // 손가락이 보이는 손·주먹
    }
  }
}
let LED = null, LEDQ = null;
function ledBoard(t, on) {   // 배경 그림 속 전광판 화면(세계 좌표 661~742, 103~125)에 점으로 된 글자
  if (on <= 0) return;
  if (!LED) { const c = document.createElement('canvas'); c.width = 66; c.height = 14; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = '900 12px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HOME RUN', 33, 7.5); const d = g.getImageData(0, 0, 66, 14).data; LED = []; for (let y = 0; y < 14; y++) for (let x = 0; x < 66; x++) if (d[(y * 66 + x) * 4 + 3] > 110) LED.push([x, y]); }
  const x0 = 663, y0 = 104.5, cw = 77 / 66, chh = 19 / 14, u = t - 2.35, fl = u < 1.2 ? ((Math.floor(u * 7) % 2) ? 0.78 : 1) : 1;   // 켜지는 순간 번쩍번쩍
  ctx.save(); ctx.globalAlpha = on;
  ctx.fillStyle = '#0b0805'; ctx.fillRect(661, 103, 81, 22);
  const glow = ctx.createRadialGradient(701, 114, 2, 701, 114, 60); glow.addColorStop(0, `rgba(255,226,120,${0.35 + 0.45 * fl})`); glow.addColorStop(1, 'rgba(255,200,90,0)'); ctx.fillStyle = glow; ctx.fillRect(640, 80, 124, 68);   // 전광판 둘레가 환하게
  ctx.shadowColor = 'rgba(255,170,40,1)'; ctx.shadowBlur = 9 * DPR * 0.6;
  for (const [x, y] of LED) { const wv = 0.88 + 0.12 * Math.sin(t * 9 - x * 0.35); ctx.fillStyle = `rgba(255,${200 + 30 * wv | 0},${40 + 30 * wv | 0},${fl})`; ctx.beginPath(); ctx.arc(x0 + x * cw, y0 + y * chh, 0.66, 0, 7); ctx.fill(); }
  ctx.restore();
}
function tossBat(t) {   // 타자가 배트를 옆으로 툭 던짐: 손에서 떠나 빙글 돌며 타석 옆 흙에 떨어져 멈춤
  const [bx, by] = ST.box, k = 0.56, dr = LEFTY ? -1 : 1;
  if (t < 0.3) { ctx.save(); ctx.translate(bx + dr * 30 * k, by - 72 * k); ctx.scale(dr, 1); ctx.rotate(-1.15); ctx.drawImage(IMG.bat, -10, -4.5, 64, 9); ctx.restore(); return; }
  const u = clamp((t - 0.3) / 0.5, 0, 1), x = bx + dr * (30 * k - 46 * u), y = lerp(by - 72 * k, by + 10, u) - 34 * Math.sin(Math.PI * u), r = -1.15 - 7.6 * (1 - Math.pow(1 - u, 2));
  if (u >= 1) shadow(x + dr * 18, by + 12, 28, 0.6);
  ctx.save(); ctx.translate(x, y); ctx.scale(dr, 1); ctx.rotate(r); ctx.drawImage(IMG.bat, -10, -4.5, 64, 9); ctx.restore();
  if (t > 0.8 && t < 1.2) dust(x + dr * 18, by + 12, t - 0.8, 0.6);
}
function drawStand(t) {
  const e = sm(0.1, 2.3, t), b0 = standBall(Math.min(t, 2.3));
  camera('stand', lerp(560, 664, e), lerp(300, 205, e), lerp(860, 600, e), lerp(380, 270, e));   // 공이 날아가는 오른쪽 가운데 담장 쪽으로 다가감   // 공을 따라 담장 쪽으로 다가감
  standPeople(t);
  tossBat(t);
  const u = sm(0.34, 2.9, t) * 0.78;   // 타자는 배트를 던진 뒤 왼쪽 타석에서 1루(오른쪽)로 뛰어감
  drawRunner(lerp(ST.box[0], ST.first[0], u), lerp(ST.box[1], ST.first[1], u), lerp(0.56, 0.47, u), t, 13, IMG[t < 0.6 ? 'bh2' : 'bh3'], IMG.bt0, IMG.bsh, IMG.bhd, null, false);
  if (t < 2.65) {
    ctx.save(); ctx.strokeStyle = 'rgba(255,252,240,0.75)'; ctx.lineCap = 'round'; ctx.beginPath(); for (let tt = Math.max(0, t - 0.9); tt <= t; tt += 0.02) { const p = standBall(tt); ctx.lineWidth = p[2] * 0.7; tt === Math.max(0, t - 0.9) ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]); } ctx.stroke(); ctx.restore();   // 타구가 뻗어 가는 길
    const b = standBall(t); ballDot(b[0], b[1], b[2]);
  }
  standNear(t);
  LEDQ = [t, sm(2.35, 2.45, t), { ...CAM }];   // 전광판은 저녁 빛을 입힌 뒤에 그려 환하게 (renderShot)
  { const l = standBall(2.3); burst(l[0], l[1], t - 2.4, 0.3, true); }
  fansFront(t);
}

/* 11) 땅볼 아웃: 관중석 화면 그대로. 유격수 앞 땅볼 → 1루로 던짐 → 한 발 늦은 타자, 1루심 아웃 */
const OUTS = { ss: [458, 238], ssTo: [482, 246], fb: [802, 258], bag: [754, 271], ump: [858, 302] };
const FBG = [802 + 50 * 0.46, 258 + Yq(-96, -14) * 0.46];   // 1루수 글러브: 얼굴 옆 높이 (얼굴을 덮지 않게)   // 1루수는 베이스 오른쪽에서 왼발로 베이스를 밟고 높이 받음, 1루심은 더 오른쪽   // 1루수는 베이스 안쪽에서 발로 베이스를 밟고, 주자는 베이스를 밟고 지나감
function outBall(t) {
  if (t < 0.1) return null;
  if (t < 0.95) { const u = (t - 0.1) / 0.85, e = 1 - Math.pow(1 - u, 1.6); return [lerp(ST.plate[0] - 8, OUTS.ssTo[0] + 12, e), lerp(ST.plate[1] - 6, OUTS.ssTo[1] - 4, e) - Math.abs(Math.sin(u * 9)) * 6 * (1 - u), 6]; }   // 통통 튀며 굴러감
  if (t < 1.2) return null;   // 글러브 속
  if (t < 1.62) { const u = (t - 1.2) / 0.42; return [lerp(OUTS.ssTo[0] - 8, FBG[0], u), lerp(OUTS.ssTo[1] - 20, FBG[1], u) - 26 * Math.sin(Math.PI * u), 6]; }
  return null;
}
function drawOut(t) {
  camera('stand', lerp(600, 640, sm(0.6, 1.8, t)), 296, 690, 310);
  for (const [n, x, y, k, to, , , fc] of STF) {   // 나머지 수비는 제자리에서 지켜봄
    if (n === 'ss' || n === '1b') continue;
    drawRunner(x, y, k, t, 0, FACE(fc, 'a'), IMG.pt0, IMG.psh, IMG.phand, IMG.pglove, false, { lean: 0, headTilt: Math.sin(t * 1.5 + x) * 2, faceFlip: FFLIP(fc) });
  }
  // 유격수: 앞으로 달려 나와 낮게 잡고 1루로 던짐
  const sk = 0.42, sx = lerp(OUTS.ss[0], OUTS.ssTo[0], sm(0.15, 0.85, t)), sy = lerp(OUTS.ss[1], OUTS.ssTo[1], sm(0.15, 0.85, t));
  const scoop = env(t, 0.75, 1.15), thr = env(t, 1.05, 1.45);
  drawRunner(sx, sy, sk, t, t > 0.15 && t < 0.85 ? 14 : 0, IMG[t < 1.0 ? 'f3a' : 'f3b'], IMG.pt0, IMG.psh, IMG.phand, IMG.pglove, false,
    { lean: 18 * scoop - 8 * thr, gx: 18, gy: -44 + 30 * scoop, headTilt: 8 * scoop });
  // 1루수: 베이스를 밟고 유격수 쪽(화면 왼쪽)으로 글러브를 뻗음 — 몸을 돌려 서서 글러브(왼손)가 화면 왼쪽
  const reach = sm(1.0, 1.5, t) * (1 - sm(2.3, 2.8, t)), fk = 0.46;
  drawRunner(OUTS.fb[0], OUTS.fb[1], fk, t, 0, IMG[t > 1.7 ? 'f1b' : 'f1a'], IMG.pt0, IMG.psh, IMG.phand, IMG.pglove, false,
    { lean: -4 * reach, gx: lerp(22, 50, reach), gy: -50 - 46 * reach });   // 1루수 글러브도 왼손(화면 오른쪽), 공을 높이 받음
  // 타자 주자: 왼쪽 타석에서 1루로 전력 질주, 공보다 한 발 늦음
  const u = sm(0.05, 1.78, t), rx = lerp(ST.box[0], OUTS.bag[0], u), ry = lerp(ST.box[1], OUTS.bag[1] + 4, u), done = t > 1.8;
  drawRunner(rx + (done ? Math.min(t - 1.8, 0.8) * 28 : 0), ry + (done ? Math.min(t - 1.8, 0.8) * 16 : 0), lerp(0.56, 0.47, u), t, done ? 6 : 17, IMG[t < 1.75 ? 'bh1' : 'bh6'], IMG.bt0, IMG.bsh, IMG.bhd, null, false, { lean: done ? 2 : 14 });
  // 1루심: 아웃 신호 (주먹을 들었다 내림)
  const call = sm(1.8, 1.95, t) * (1 - sm(2.7, 3.0, t));
  drawRunner(OUTS.ump[0], OUTS.ump[1], 0.5, t, 0, IMG[call > 0.2 ? 'ub1' : 'ub0'], IMG.ubt || IMG.ut0, IMG.ush, IMG.uopen, IMG.ufist, false,
    { lean: 0, gs: -1, gx: lerp(20, 30, call), gy: lerp(-40, -128, call) + Math.max(0, Math.sin((t - 2.0) * 14)) * 12 * call * (t > 2.0 && t < 2.3 ? 1 : 0) });
  const b = outBall(t); if (b) ballDot(b[0], b[1], b[2]);
  burst(FBG[0] + 4, FBG[1], t - 1.62, 0.16, false);
  dust(OUTS.bag[0], OUTS.bag[1] + 4, t - 1.78, 0.5);
  fansFront(t, false);
}
/* 11-2) 번트 뒤: 관중석 화면. 공이 홈 앞에서 데굴데굴 → 투수가 달려 나와 잡아 던짐.
   SHOTO 'out' 1루 아웃(희생번트) · 'safe' 번트 안타 · 'fail2'/'fail3' 선행 주자를 2루/3루에서 잡음 (타자는 1루 세이프) */
function buntBall(t) {   // 홈 앞에서 투수 쪽으로 천천히 굴러가다 멈춤
  const sd = LEFTY ? 1 : -1, u = clamp((t - 0.05) / 1.0, 0, 1), e = 1 - Math.pow(1 - u, 2.4);
  return [lerp(ST.plate[0] + sd * 4, ST.plate[0] + sd * 26, e), lerp(ST.plate[1] - 8, ST.plate[1] - 40, e) - Math.abs(Math.sin(u * 8)) * 4 * (1 - u), 5.5];
}
function drawBunt(t) {
  const o = SHOTO || 'out', lead = o === 'fail2' ? 'second' : o === 'fail3' ? 'third' : null;
  camera('stand', lerp(590, lead === 'third' ? 520 : 610, sm(0.8, 1.8, t)), lerp(300, lead ? 284 : 296, sm(0.8, 1.8, t)), 700, 320);
  const pick = buntBall(1.05), cover = lead === 'second' ? 'ss' : lead === 'third' ? '3b' : null;
  for (const [n, x, y, k, , , , fc] of STF) {   // 나머지 수비는 제자리에서 지켜봄
    if (n === 'p' || n === '1b' || n === cover) continue;
    drawRunner(x, y, k, t, 0, FACE(fc, 'a'), IMG.pt0, IMG.psh, IMG.phand, IMG.pglove, false, { lean: 0, headTilt: Math.sin(t * 1.5 + x) * 2, faceFlip: FFLIP(fc) });
  }
  // 선행 주자를 잡으러 베이스로 들어가는 수비 (유격수는 2루로 뛰어가고, 3루수는 베이스를 밟고 기다림)
  const tgt = lead ? ST[lead] : FBG, catchT = 1.62;
  if (cover) {
    const st0 = STF.find(f => f[0] === cover), to = lead === 'second' ? [ST.second[0] - 6, ST.second[1] + 2] : [ST.third[0] - 4, ST.third[1] - 2];
    const v = sm(0.15, 0.95, t), cx = lerp(st0[1], to[0], v), cy = lerp(st0[2], to[1], v), rch = sm(1.2, 1.55, t) * (1 - sm(2.3, 2.8, t));
    drawRunner(cx, cy, st0[3], t, t > 0.15 && t < 0.95 ? 15 : 0, IMG[st0[7].slice(0, 2) + (rch > 0.3 ? 'b' : 'a')], IMG.pt0, IMG.psh, IMG.phand, IMG.pglove, false, { lean: 0, gx: 22 + 14 * rch, gy: -50 - 30 * rch, faceFlip: FFLIP(st0[7]) });
  }
  // 선행 주자: 1루→2루 또는 2루→3루, 공보다 한 발 늦음
  if (lead) {
    const from = lead === 'second' ? ST.first : ST.second, u = sm(0.0, 1.8, t), done = t > 1.8;
    drawRunner(lerp(from[0], tgt[0], u), lerp(from[1], tgt[1], u) + 2, 0.4, t, done ? 0 : 16, IMG[done ? 'bh6' : 'bh1'], IMG.bt0, IMG.bsh, IMG.bhd, null, tgt[0] < from[0], { lean: done ? 0 : 14 });
  }
  // 투수: 마운드에서 달려 내려와 낮게 잡고 던짐
  const P0 = [547, 274], P1 = [pick[0] + (LEFTY ? 10 : -10), pick[1] - 6], pv = sm(0.25, 1.0, t), scoop = env(t, 0.95, 1.25), thr = env(t, 1.15, 1.5);
  drawRunner(lerp(P0[0], P1[0], pv), lerp(P0[1], P1[1], pv), 0.47, t, t > 0.25 && t < 1.0 ? 15 : 0, IMG[t < 1.1 ? 'f1a' : 'f1b'], IMG.pt0, IMG.psh, IMG.phand, IMG.pglove, false,
    { lean: 18 * scoop - 8 * thr, gx: 18, gy: -44 + 30 * scoop, headTilt: 8 * scoop });
  // 1루수: 베이스를 밟고 공을 받음 (선행 주자를 노리면 1루는 비워 둠 → 베이스 옆에서 지켜봄)
  const reach = lead ? 0 : sm(1.0, 1.5, t) * (1 - sm(2.3, 2.8, t));
  drawRunner(OUTS.fb[0], OUTS.fb[1], 0.46, t, 0, IMG[t > 1.7 && !lead ? 'f1b' : 'f1a'], IMG.pt0, IMG.psh, IMG.phand, IMG.pglove, false, { lean: -4 * reach, gx: lerp(22, 50, reach), gy: -50 - 46 * reach });
  // 타자 주자: 번트 자세에서 한 박자 늦게 출발. 아웃이면 공보다 늦고, 안타·야수 선택이면 먼저 닿음
  const arr = o === 'out' ? 1.85 : 1.45, u = sm(0.12, arr, t), done = t > arr;
  const rx = lerp(ST.box[0], OUTS.bag[0], u), ry = lerp(ST.box[1], OUTS.bag[1] + 4, u);
  drawRunner(rx + (done ? Math.min(t - arr, 0.8) * 26 : 0), ry + (done ? Math.min(t - arr, 0.8) * 14 : 0), lerp(0.56, 0.47, u), t, done ? 6 : 17, IMG[t < arr ? 'bh1' : o === 'out' ? 'bh6' : 'bh3'], IMG.bt0, IMG.bsh, IMG.bhd, null, false, { lean: done ? 2 : 14 });
  // 1루심: 아웃이면 주먹, 세이프면 두 팔을 옆으로 쫙
  const call = sm(1.85, 2.0, t) * (1 - sm(2.75, 3.05, t)), out1 = o === 'out';
  drawRunner(OUTS.ump[0], OUTS.ump[1], 0.5, t, 0, IMG[call > 0.2 ? 'ub1' : 'ub0'], IMG.ubt || IMG.ut0, IMG.ush, IMG.uopen, out1 ? IMG.ufist : IMG.uopen, false,
    out1 ? { lean: 0, gs: -1, gx: lerp(20, 30, call), gy: lerp(-40, -128, call) } : { lean: 0, gs: -1, gx: lerp(20, 58, call), gy: lerp(-40, -62, call) });
  // 공: 굴러감 → 투수 글러브 속 → 1루(또는 2루·3루)로
  if (t < 1.05) { const b = buntBall(t); shadow(b[0], ST.plate[1] - 8 + (b[1] - ST.plate[1] + 8) * 0 + (pick[1] - ST.plate[1] + 8) * clamp((t - 0.05) / 1, 0, 1), 8, 0.4); ballDot(b[0], b[1], b[2]); }
  else if (t > 1.3 && t < catchT) { const v = (t - 1.3) / (catchT - 1.3), a0 = [P1[0], P1[1] - 20]; ballDot(lerp(a0[0], tgt[0] + (lead ? 4 : 0), v), lerp(a0[1], tgt[1] - (lead ? 26 : 0), v) - 22 * Math.sin(Math.PI * v), 6); }
  burst(tgt[0] + 4, tgt[1] - (lead ? 26 : 0), t - catchT, 0.16, false);
  dust(OUTS.bag[0], OUTS.bag[1] + 4, t - arr, 0.5);
  if (lead) dust(tgt[0], tgt[1] + 2, t - 1.8, 0.5);
  fansFront(t, false);
}
/* 10) 홈런 뒤 베이스 돌기: 관중석 화면 그대로, 1루 → 2루 → 3루 → 홈. 멀어질수록 작게 */
const TROT = { d: 5.6, path: track([[0, 0], [5.0, 3]]) };
function trotAt(t) {   // 0~3: 1루→2루→3루→홈
  const u = clamp(TROT.path(t)[0], 0, 3), i = Math.min(2, Math.floor(u)), f = u - i, B4 = [ST.first, ST.second, ST.third, ST.plate];
  const a = B4[i], b = B4[i + 1], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
  const bow = 10 * Math.sin(Math.PI * f);   // 베이스 사이는 살짝 바깥으로 둥글게
  const nx = cx - 550, ny = cy - 289, nl = Math.hypot(nx, ny) || 1;
  return [lerp(a[0], b[0], f) + nx / nl * bow, lerp(a[1], b[1], f) + ny / nl * bow, i];
}
const TROTF = { cf: [566, 194], rf: [772, 202], lf: [420, 207], ss: [468, 208], '2b': [640, 208], p: [652, 312], '1b': [814, 284], '3b': [300, 286] };   // 베이스 길에서 비켜 선 자리
function drawTrot(t) {
  const [rx, ry, leg] = trotAt(t);
  camera('stand', 550 + (rx - 550) * 0.3, 292 + (ry - 289) * 0.25, 640, 288);
  const list = [];   // 멀리 있는 사람(위쪽)부터 그려야 가까운 사람이 앞에 섬
  for (const [n, , , k, , , , fc] of STF) { const [px, py] = TROTF[n];
    list.push([py, () => drawRunner(px, py, k * (n === 'p' ? 0.95 : 1), t, 0, FACE(fc, 'a'), IMG.pt0, IMG.psh, IMG.phand, IMG.pglove, false, { lean: 0, headTilt: Math.sin(t * 1.3 + px) * 3, faceFlip: FFLIP(fc) })]); }
  const mate = env(t, 4.5, 5.6);   // 홈에서 기다리던 다음 타자와 손뼉
  list.push([ST.plate[1] + 6, () => drawRunner(ST.plate[0] + 44, ST.plate[1] + 6, 0.5, t, 0, IMG[mate > 0.2 ? 'bh3' : 'bh0'], IMG.bt0, IMG.bsh, IMG.bhd, null, true, { lean: 0, gy: -60 - 60 * mate, gx: 20 })]);
  const k = 0.36 + 0.14 * clamp((ry - 237) / 103, 0, 1), up = env(t, 0.9, 2.0);
  list.push([ry, () => { drawRunner(rx, ry, k, t, 10, IMG[up > 0.2 ? 'bh7' : 'bh3'], IMG.bt0, IMG.bsh, IMG.bhd, null, leg === 2 ? false : (leg === 0), { lean: 6 });
    if (up > 0.02) { ctx.save(); ctx.translate(rx, ry); ctx.scale(k, k); part(IMG.bhd, 22, Yq(-100, -14) - up * 24, 20, 20); ctx.restore(); } }]);   // 2루로 가며 주먹을 번쩍
  list.sort((a, b) => a[0] - b[0]).forEach(e => e[1]());
  fansFront(t + 3);
}
const L_INTRO = [{ who:'A', t0:0.3, t1:2.9, text:'7회 말 투아웃, 한 점 뒤진 상황! 4번 타자 박한방 선수가 들어섭니다!', loud:true }, { who:'B', t0:3.1, t1:5.2, text:'오늘 감이 아주 좋아요. 하나만 걸리면 넘어갑니다!' }];
const L_OUT = [{ who:'B', t0:0.2, t1:2.0, text:'제가 뭐랬어요! 하하하!', loud:true }, { who:'A', t0:2.2, t1:4.2, text:'경기는 다시 원점입니다! 대단한 한 방!', loud:true }];
const CUT = 0.5;   // 공이 반쯤 왔을 때 투수 뒤 화면 → 덕아웃 화면으로 (맞는 순간은 덕아웃 화면 안에서)
const SHOT = {
  abCF: { draw: drawCF, pitch: 'c', get d() { return T_REL + CUT * pDur(BASE_C) - (pDur(BASE_C) - BASE_C); }, lines: [{ who:'A', t0:0.6, t1:1.9, text:'제1구… 던졌습니다!' }] },
  abDug: { draw: t => drawDug(t), pitch: 'h', cut: true, get t0() { return T_REL + CUT * pDur(BASE_H); }, get d() { return unwarpT(T_HIT + 0.45, BASE_H) - this.t0 - (pDur(BASE_H) - BASE_H); }, sfx: [[T_HIT,'bat',0.8]], lines: [{ who:'A', t0:0.2, t1:9, text:'쳤습니다!', loud:true }] },
  abStand: { draw: drawStand, cut: true, d: 3.4, sfx: [[0.05,'cheer',0.5],[2.55,'homerun',0.8]], lines: [{ who:'A', t0:0.0, t1:2.4, text:'크다! 크다! 넘어갑니다!', loud:true }, { who:'A', t0:2.4, t1:3.4, text:'홈런!!! 동점 솔로 홈런!', loud:true }] },
  dugOnly: { draw: t => drawDug(t), t0: 0.9, d: 2.8, pitch: 'h', sfx: [[T_HIT,'bat',0.8]] },
  // 삼진: 투수 뒤에서 미트에 꽂히는 것까지 → 덕아웃 화면에서 타자 표정·심판 삼진 동작 (전환 한 번)
  kCF: { draw: drawCF, pitch: 'c', get d() { return unwarpT(T_ARR + 0.2, BASE_C) - (pDur(BASE_C) - BASE_C); }, sfx: [[T_ARR,'mitt',0.6]] },
  kDug: { draw: t => dugView('k', t, DUG_CAM, 'k'), pitch: 'c', cut: true, get t0() { return unwarpT(T_ARR + 0.2, BASE_C); }, get d() { return 3.6 - this.t0; }, sfx: [[2.05,'ump_strike',0.9]] },
  // 안타: 투수 뒤 → (공 반쯤) 덕아웃 화면에서 맞히고 공이 뻗어 나감 (전환 한 번)
  hDug: { draw: t => drawDug(t), pitch: 'h', cut: true, get t0() { return T_REL + CUT * pDur(BASE_H); }, get d() { return 2.9 - this.t0; }, sfx: [[T_HIT,'bat',0.8],[T_HIT + 0.3,'cheer',0.35]] },
  booth1: { draw: t => drawBooth(t, L_INTRO), noPip: true, d: 5.5, lines: L_INTRO },
  cub: { draw: drawCloseBatter, eve: 0.6, d: 2.7, tag: '4번 타자 · 박한방  타율 .312  홈런 21' },
  cf: { draw: drawCF, d: 3.2, pitch: 'c', sfx: cf.sfx, lines: [{ who:'A', t0:1.95, t1:3.1, text:'초구… 스트라이크! 바깥쪽 꽉 찼어요.' }] },
  cup: { draw: drawClosePitcher, eve: 0.6, d: 2.4, tag: '투수 · 최강속  평균자책 2.85', lines: [{ who:'B', t0:0.3, t1:2.1, text:'상대 투수, 지금 진땀 좀 나겠는데요?' }] },
  swing: { draw: t => drawSide('hit', t), t0: 0.2, d: 1.95, pitch: 'h', sfx: SC.hit.sfx },
  of: { draw: drawOF, d: 2.8, sfx: OF.sfx, lines: [{ who:'A', t0:0.0, t1:2.7, text:'쳤습니다! 크다! 크다! 넘어갑니다!', loud:true }] },
  crowd: { draw: drawCrowd, d: 2.4, sfx: [[0.05,'cheer',0.5]], lines: [{ who:'A', t0:0.0, t1:2.3, text:'홈런!!! 동점 솔로 홈런!', loud:true }] },
  replay: { draw: t => { REPLAY = true; drawDug(t, [lerp(784, 764, sm(1.5, 2.2, t)), 322, 440, 220]); REPLAY = false; }, t0: 1.45, d: 3.2, speed: 0.25, replay: true, pitch: 'h', lines: [{ who:'B', t0:0.2, t1:3.0, text:'다시 보시죠. 몸쪽 공을 그대로 잡아당겼어요!' }] },
  trot: { draw: drawTrot, d: TROT.d, sfx: [[0.2,'cheer',0.35]], lines: [{ who:'A', t0:0.3, t1:2.9, text:'박한방 선수, 천천히 베이스를 돕니다.' }, { who:'B', t0:3.2, t1:5.4, text:'홈에서 동료들이 기다리고 있네요!' }] },
  booth2: { draw: t => drawBooth(t, L_OUT), noPip: true, d: 4.5, lines: L_OUT },
  strike: { draw: t => drawSide('strike', t), d: 4.6, pitch: 'c', sfx: SC.strike.sfx },
  k: { draw: t => drawSide('k', t), d: 4.6, pitch: 'c', sfx: SC.k.sfx },
  hit: { draw: t => drawSide('hit', t), d: 3.7, pitch: 'h', sfx: SC.hit.sfx },
  cfLoop: { draw: drawCF, d: 3.3, pitch: 'c', sfx: cf.sfx },
  out: { draw: drawOut, d: 3.2, sfx: [[0.06,'bat',0.5],[1.62,'mitt',0.7],[1.9,'ump_out',0.9]], lines: [{ who:'A', t0:0.15, t1:1.5, text:'땅볼! 유격수 앞으로!' }, { who:'A', t0:1.7, t1:3.1, text:'1루에서… 아웃! 한 발 늦었어요.' }] },
  booth: { noPip: true, draw: t => drawBooth(t, L_INTRO.concat(L_OUT.map(l => ({ ...l, t0: l.t0 + 5.6, t1: l.t1 + 5.6 })))), d: 10.2, lines: L_INTRO.concat(L_OUT.map(l => ({ ...l, t0: l.t0 + 5.6, t1: l.t1 + 5.6 }))) },
};
SHOT.buntCF = { draw: drawCF, pitch: 'c', get d() { return unwarpT(T_ARR + 0.75, BASE_C) - (pDur(BASE_C) - BASE_C); }, sfx: [[T_ARR - 0.03,'bat',0.3]] };
SHOT.bunt = { draw: drawBunt, d: 3.2, get sfx() { return [[1.62, 'mitt', 0.7], [1.9, (SHOTO || 'out') === 'out' ? 'ump_out' : 'ump_safe', 0.9]]; } };
SHOT.ibbCF = { draw: drawCF, d: 3.0, pitch: 'c', sfx: [[T_ARR,'mitt',0.4]] };
SHOT.ofCatch = { draw: drawOFCatch, d: 2.6, sfx: [[1.6,'mitt',0.7],[1.95,'ump_out',0.9]] };
SHOT.cfBall = { ...SHOT.cfLoop, sfx: [[T_ARR,'mitt',0.6],[2.05,'ump_ball',0.8]] };
SHOT.cfBB = { ...SHOT.cfLoop, sfx: [[T_ARR,'mitt',0.6],[2.05,'ump_fourball',0.9]] };
const PROG = {
  all: ['booth1', 'cub', 'cup', 'abCF', 'abDug', 'abStand', 'replay', 'trot', 'booth2'],   // 한 타석: 투수 뒤 → 덕아웃 → 관중석 (전환 두 번)
  bunt: ['buntCF', 'bunt'], ibb: ['ibbCF'],
  strike: ['cfLoop'], k: ['kCF', 'kDug'], hit: ['abCF', 'hDug'], cf: ['cfLoop'], hr: ['abCF', 'abDug', 'abStand', 'replay'], dug: ['dugOnly'], stand: ['abStand'], out: ['out'], trot: ['trot'], booth: ['booth'],
};
let prog = 'all', si = 0, lt = 0, speed = 1, paused = false, last = null;
// ── 본 게임 승부처에 끼워 쓰기 (?embed=1): 버튼·자막·작은 중계 창 없이, 부모(match.html)가 정해 준 장면 순서만 한 번 돌고 멈춤
const EMBED = /[?&]embed=1/.test(location.search);
let EMB = null, EMBV = 0;   // { list:[{s,p,v}], done }, v = 엔진이 정한 공 속도
if (EMBED) { document.documentElement.classList.add('embed'); paused = true; }
const snd = {}; let unlocked = false;
function sfx(n, v) { if (EMBED) { try { parent.__mpSfx && parent.__mpSfx(n, v); } catch (e) {} return; } if (!unlocked) return; try { const a = snd[n] || (snd[n] = new Audio('../../assets/sfx/' + n + '.mp3')); a.volume = v; a.currentTime = 0; a.play().catch(() => {}); } catch (e) {} }
const $ = id => document.getElementById(id);
const cap = $('cap'), tag = $('ltag'), rep = $('rep');
function shotTime(sh, l) { return (sh.t0 || 0) + l * (sh.speed || 1); }
const shotBase = sh => sh.pitch === 'h' ? BASE_H : BASE_C;
function shotDur(sh) { return sh.d + (sh.pitch ? (pDur(shotBase(sh)) - shotBase(sh)) / (sh.speed || 1) : 0); }   // 느린 구종이면 장면이 그만큼 길어짐
function animL(sh, l) { return sh.pitch ? (warpT(shotTime(sh, l), shotBase(sh)) - (sh.t0 || 0)) / (sh.speed || 1) : l; }
/* 작은 중계석 창: 캐스터·해설 얼굴 두 개를 동그란 창에, 말하는 사람은 테두리가 밝아지고 입이 자막 글자를 따라 움직임 */
function pipBubble(cx, cy, d, who, m, talk) {
  const img = IMG.bg_booth; if (!img || !img.width) return;
  const r = d / 2 * (talk ? 1.07 : 1), X = who === 'A' ? 318 : 790, face = who === 'A' ? 1 : -1, s = d / 250;
  ctx.save();
  ctx.fillStyle = 'rgba(40,24,8,.28)'; ctx.beginPath(); ctx.arc(cx, cy + 3, r, 0, 7); ctx.fill();
  ctx.fillStyle = talk ? '#f2a23a' : '#fff1d2'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r - Math.max(2.5, d * 0.045), 0, 7); ctx.clip();
  ctx.translate(cx - (X + face * 6) * s, cy - 0.06 * d - 205 * s); ctx.scale(s, s);
  ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, 1100, 471);
  part(IMG[who === 'A' ? 'catA' : 'catB'], X, 352, 158, 168);
  part(IMG[(who === 'A' ? 'caA' : 'caB') + m], X + face * 6, 205 + (talk ? -Math.abs(Math.sin(performance.now() / 160)) * 3 : 0), 210, who === 'A' ? 200 : 197, 0);
  boothFront();
  ctx.restore();
}
function drawPip(sh, al) {
  if (sh.noPip || EMBED) return;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const r = cap.getBoundingClientRect(), d = clamp(VH * 0.17, 52, 104);   // 자막과 왼쪽 줄을 맞추고(노치 자리 피함), 자막 바로 위에
  const top = r.height > 0 && cap.textContent ? Math.min(r.top, VH - 44) : VH - 44, y = top - 8 - d / 2, x0 = r.left + d / 2;
  for (const [i, who] of [[0, 'A'], [1, 'B']]) {
    const l = (sh.lines || []).find(x => x.who === who && al >= x.t0 && al < x.t1);
    const m = l ? mouthAt(l, al) : (inW((al + i * 1.7) % 3.7, [[1.2, 1.33]]) ? 3 : 0);
    pipBubble(x0 + i * d * 1.06, y, d, who, m, !!l);
  }
}
function eveLight(k) {   // 노을: 왼쪽 위에서 따뜻한 빛, 오른쪽 아래는 살짝 그늘 (배경·사람 모두 같은 빛을 받게)
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const W = cv.width, H = cv.height;
  ctx.globalCompositeOperation = 'soft-light';
  let g = ctx.createRadialGradient(W * 0.05, -H * 0.1, 0, W * 0.05, -H * 0.1, W * 0.95);
  g.addColorStop(0, `rgba(255,186,96,${0.55 * k})`); g.addColorStop(0.6, `rgba(255,170,90,${0.22 * k})`); g.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'multiply';
  g = ctx.createLinearGradient(W * 0.35, H * 0.2, W, H); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(150,110,140,${0.32 * k})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
let lastSh = null, REPLAY = false;   // 느린 화면에선 맞힌 뒤에도 이를 악문 얼굴
function renderShot(sh, l) {
  sizeCheck();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#1c160e'; ctx.fillRect(0, 0, cv.width, cv.height);
  sh.draw(shotTime(sh, l));
  if (!sh.noPip) eveLight(sh.eve == null ? 1 : sh.eve);
  if (LEDQ) { const [lt0, on, C0] = LEDQ; LEDQ = null; ctx.save(); ctx.setTransform(DPR * C0.s, 0, 0, DPR * C0.s, DPR * (-C0.vx * C0.s), DPR * (-C0.vy * C0.s)); ledBoard(lt0, on); ctx.restore(); }
  // 장면 바뀔 때 아주 짧게 어두워졌다 밝아짐 (끊기지 않게)
  const fade = (sh.cut ? 0 : Math.max(0, 1 - l / 0.14) * 0.7) + (sh.replay ? Math.max(0, 1 - l / 0.3) * 0.3 : 0);
  if (fade > 0) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(20,14,8,${fade})`; ctx.fillRect(0, 0, cv.width, cv.height); }
  if (sh.replay) { ctx.setTransform(1, 0, 0, 1, 0, 0); const g = ctx.createRadialGradient(cv.width / 2, cv.height / 2, cv.height * 0.3, cv.width / 2, cv.height / 2, cv.width * 0.7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(30,20,10,.45)'); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height); }
  const al = animL(sh, l), line = (sh.lines || []).find(x => al >= x.t0 && al < x.t1) || null;
  drawPip(sh, al);
  if (lastSh !== sh) { lastSh = sh; for (const el of [cap, tag]) { el.style.transition = 'none'; el.classList.remove('on'); el.textContent = ''; el.dataset.t = ''; void el.offsetWidth; el.style.transition = ''; } }   // 앞 장면 글자는 바로 지움
  const want = line && !EMBED && prog !== 'strike' && prog !== 'k' && prog !== 'hit' && prog !== 'cf' ? (line.who === 'A' ? '캐스터 · ' : '해설 · ') + line.text : '';
  if (cap.dataset.t !== want) { cap.dataset.t = want; if (want) cap.textContent = want; cap.classList.toggle('on', !!want); }   // 사라질 땐 글자를 둔 채 흐려지게 (빈 말풍선 안 보이게)
  const st = shotTime(sh, al), pt = PITCH[PTYPE];
  const tg = sh.tag && l < sh.d - 0.2 ? sh.tag : (sh.pitch && !sh.replay && st > T_REL - 0.05 && st < T_REL + shotBase(sh) + 1.1 ? pt.name + ' · ' + (EMBV || pt.kmh) + 'km/h' : '');   // 구종 이름과 속도
  if (tag.dataset.t !== tg) { tag.dataset.t = tg; if (tg) tag.textContent = tg; tag.classList.toggle('on', !!tg); }
  rep.classList.toggle('on', !!sh.replay);
}
function frame(now) {
  if (last == null) last = now;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!paused && !document.body.classList.contains('three')) {
    let sh = SHOT[PROG[prog][si]]; SHOTO = EMB ? EMB.list[si].o || null : TESTO;
    const prevT = shotTime(sh, lt); lt += dt * speed; const curT = shotTime(sh, lt);
    for (const [tt0, n, v] of sh.sfx || []) { const tt = sh.pitch ? unwarpT(tt0, shotBase(sh)) : tt0; if (prevT < tt && curT >= tt) sfx(n, v); }
    const hold = EMB ? 0 : PROG[prog].length === 1 ? 0.6 : 0;
    if (lt > shotDur(sh) + hold) {
      if (EMB && si + 1 >= PROG[prog].length) { renderShot(sh, shotDur(sh)); paused = true; const d = EMB.done; EMB = null; d && d(); requestAnimationFrame(frame); return; }
      lt = 0; si = (si + 1) % PROG[prog].length; sh = SHOT[PROG[prog][si]]; if (EMB && EMB.list[si].p) setPitch(EMB.list[si].p); SHOTO = EMB ? EMB.list[si].o || null : TESTO; }
    renderShot(sh, Math.min(lt, shotDur(sh)));
  }
  requestAnimationFrame(frame);
}
function setProg(p) { prog = p; si = 0; lt = 0; document.querySelectorAll('#scn button[data-p]').forEach(b => b.classList.toggle('cur', b.dataset.p === p)); $('bAll').classList.toggle('on', p === 'all'); }
let left = NAMES.length + NAMES3.length;
const loaded = () => { if (--left === 0) { setMode(MODE3); if (EMBED) { prog = 'cfLoopOnly'; PROG.cfLoopOnly = ['cfLoop']; } else { const qp = (location.search.match(/[?&]prog=([A-Za-z]+)/) || [])[1]; setProg(qp && PROG[qp] ? qp : 'all'); } requestAnimationFrame(frame); } };
for (const n of NAMES) { const im = new Image(); im.onload = im.onerror = loaded; im.src = R + n + '.webp?v=' + V; IMG[n] = IMGP[n] = im; }
for (const n of NAMES3) { const im = new Image(); im.onload = im.onerror = loaded; im.src = R3 + n + '.webp?v=' + V; IMG3[n] = im; }
document.querySelectorAll('#scn button[data-p]').forEach(b => b.onclick = () => { unlocked = true; setProg(b.dataset.p); document.body.classList.remove('menu'); });
function setPitch(k) { PTYPE = k; PTS = null; document.querySelectorAll('#scn button[data-pt]').forEach(b => b.classList.toggle('cur', b.dataset.pt === k)); }
document.querySelectorAll('#scn button[data-pt]').forEach(b => b.onclick = () => { unlocked = true; setPitch(b.dataset.pt); document.body.classList.remove('menu'); if (prog === 'all' || prog === 'out' || prog === 'trot' || prog === 'booth') setProg('cf'); si = 0; lt = 0; });   // 구종 고르면 그 공부터 다시
$('bAll').onclick = () => { unlocked = true; setProg('all'); document.body.classList.remove('menu'); };
$('bMenu').onclick = () => { unlocked = true; document.body.classList.toggle('menu'); };
$('bAgain').onclick = () => { unlocked = true; si = 0; lt = 0; };
$('bSlow').onclick = () => { unlocked = true; speed = speed === 1 ? 0.25 : 1; $('bSlow').classList.toggle('on', speed !== 1); $('bSlow').textContent = speed === 1 ? '느리게' : '보통 속도'; };
$('bCmp').onclick = () => { unlocked = true; setMode(!MODE3); };   // 그림 ↔ 2.5D: 보던 장면·시간 그대로 이어서
// 부모가 부름: list = [{ s: 장면 이름, p: 구종 }] → 다 돌면 끝남
window.__embedPlay = (list, opt = {}) => new Promise((ok) => {
  const L = list.filter((x) => SHOT[x.s]); if (!L.length) return ok();
  PROG.emb = L.map((x) => x.s); EMB = { list: L, done: ok }; speed = opt.speed || 1;
  prog = 'emb'; si = 0; lt = 0; lastSh = null; if (L[0].p) setPitch(L[0].p); EMBV = L[0].v || EMBV; last = null; paused = false;
});
window.__pinfo = (k) => PITCH[k] ? { name: PITCH[k].name, kmh: PITCH[k].kmh } : null;
window.__embedReady = () => left === 0 && !!window.__REALDONE;
window.__embedStop = () => { if (EMB) { const d = EMB.done; EMB = null; paused = true; d && d(); } };
/* 점검용 */
window.__ready = () => left === 0;
window.__mode = m => setMode(m);
window.__st = () => [prog, si, +lt.toFixed(2), MODE3];
window.__cam = () => CAM;
window.__shot = (name, l, o) => { paused = true; FORCECUR = name; SHOTO = o !== undefined ? o : TESTO; const sh = SHOT[name]; renderShot(sh, l); };
window.__pitch = k => setPitch(k);
window.__dur = name => shotDur(SHOT[name]);
window.__shots = () => Object.fromEntries(Object.entries(SHOT).map(([k, v]) => [k, v.d]));
window.__prog = p => PROG[p];
window.__probe = (variant, t) => { sc = SC[variant]; PTS = null; const out = { pHand: pW(t, sc.pHand), pGlove: pW(t, sc.pGlove), bHand: mW(B, K, t, sc.bHand), bTip: batTip(t, 0.82), cMitt: mW(C, KC, t, sc.cMitt), cHand: mW(C, KC, t, sc.cHand), uHand: mW(U, KU, t, sc.uHandA), ball: ballAt(t) }; return out; };
window.__pts = v => { sc = SC[v]; PTS = null; const q = pts(); return { rel: q.rel, arr: q.arr, thr: q.thr, back: q.back }; };
window.__cf = t => ({ ball: t >= T_REL && t <= T_ARR ? cfBallW(t) : null, mitt: cfMitt(t), hand: (() => { const h = cf.hand(t); return [PB.x + h[0] * KB, PB.y + h[1] * KB]; })() });
window.__MP = { ctx, part, shadow, Yq, SQ, HQ, IMG, sizeCheck, pause: v => { paused = v; }, get VW() { return VW; }, get VH() { return VH; }, get DPR() { return DPR; }, get left() { return left; } };   // players.js 가 같은 그리기를 씀
})();
