// 계약 장면: 도장 뒤에 두 사람이 악수 → 카메라 플래시 → 기념사진 한 장 (약 4초, 화면을 누르면 바로 넘어가요)
// 큰 계약(FA 대형·외국인·감독·큰 스폰서)은 기자회견장, 작은 계약은 지금 있는 방에서 조명만 비춰요.
// 사람은 Higgsfield 그림 부위(얼굴·몸통·신발·둥근 손)를 그 자리에서 이어 그려요. 선수 얼굴은 그 선수의 고정 얼굴(rig.js faceForPlayer).
// 찍은 사진은 localStorage 'rn_photos'(최근 8장)에 남아 사무실 액자에 걸려요. 게임 저장 파일은 건드리지 않아요.
import { faceForPlayer, hsPick } from './rig.js?v=4';
import { spLogo } from './splogo.js';

const PL = '../../assets/ui/pl/', RIG = '../../assets/ui/rig/', CER = '../../assets/ui/cer/', V = 1;
const IM = {};
const img = (u) => IM[u] || (IM[u] = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; }));
const hexRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const TC = new Map();
// 초록(모자·저지) 또는 남색(유니폼·양복)을 정한 색으로 칠하기 (players.js·rig.js 와 같은 방법을 줄인 것)
function tint(im, hex, kind) {
  if (!im) return null; const key = im.src + '|' + hex + '|' + kind; if (TC.has(key)) return TC.get(key);
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, [tr, tg, tb] = hexRGB(hex), n = c.width * c.height, M = new Float32Array(n), L = new Float32Array(n), Ls = [];
  for (let i = 0; i < n; i++) {
    const r = p[i * 4], gg = p[i * 4 + 1], b = p[i * 4 + 2]; if (p[i * 4 + 3] < 8) continue;
    let m = 0, l = 0;
    if (kind === 'green') { const q = (gg - r) / Math.max(gg, 1); if (gg > r + 18 && b < gg + 24) m = Math.min(1, Math.max(0, (q - 0.06) / 0.08)); l = gg * 0.75 + r * 0.125 + b * 0.125; }
    else { const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = (mx - mn) / Math.max(mx, 1); m = Math.min(1, Math.max(0, (b - r - 4) / 14)) * Math.min(1, Math.max(0, (sat - 0.12) / 0.12)) * (mx < 185 ? 1 : 0) * (b >= gg - 6 ? 1 : 0); l = (r + gg + b) / 3 * 2.2; }
    M[i] = m; L[i] = l; if (m > 0.6) Ls.push(l);
  }
  Ls.sort((a, b) => a - b); let med = Ls.length > 30 ? Ls[Ls.length >> 1] : 150; if (kind !== 'green') med = Math.max(med, 60);
  for (let i = 0; i < n; i++) {
    const m = M[i]; if (!m) continue; const rel = L[i] / med; let cr, cg, cb;
    if (rel < 1) { const k = Math.max(0.1, rel); cr = tr * k; cg = tg * k; cb = tb * k; } else { const k = Math.min(1, (rel - 1) * 1.1); cr = tr + (255 - tr) * k; cg = tg + (255 - tg) * k; cb = tb + (255 - tb) * k; }
    p[i * 4] = p[i * 4] * (1 - m) + cr * m; p[i * 4 + 1] = p[i * 4 + 1] * (1 - m) + cg * m; p[i * 4 + 2] = p[i * 4 + 2] * (1 - m) + cb * m;
  }
  g.putImageData(d, 0, 0); TC.set(key, c); return c;
}
// 손 색을 얼굴 살색에 맞춤
function skinOf(im) {
  const W = Math.min(120, im.width), H = Math.round(im.height * W / im.width), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H); const p = g.getImageData(0, 0, W, H).data, R = [], G = [], B = [];
  for (let y = H * 0.45 | 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, r = p[i], gg = p[i + 1], b = p[i + 2]; if (p[i + 3] < 200) continue; if (r > gg && gg > b - 6 && r - b > 25 && r - b < 160 && r > 70) { R.push(r); G.push(gg); B.push(b); } }
  const md = (a) => { a.sort((x, y) => x - y); return a[a.length >> 1]; };
  return R.length > 30 ? [md(R), md(G), md(B)] : null;
}
function skinHand(hand, face) {
  const t = face && skinOf(face), h = skinOf(hand); if (!t || !h) return hand;
  const c = document.createElement('canvas'); c.width = hand.width; c.height = hand.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(hand, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, k = [t[0] / h[0], t[1] / h[1], t[2] / h[2]];
  for (let i = 0; i < p.length; i += 4) { p[i] = Math.min(255, p[i] * k[0]); p[i + 1] = Math.min(255, p[i + 1] * k[1]); p[i + 2] = Math.min(255, p[i + 2] * k[2]); }
  g.putImageData(d, 0, 0); return c;
}
function skinMix(im, f1, f2) {
  const a = f1 && skinOf(f1), b = f2 && skinOf(f2), h = skinOf(im); if (!h || (!a && !b)) return im;
  const t = a && b ? [0, 1, 2].map((i) => (a[i] + b[i]) / 2) : (a || b);
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, k = [t[0] / h[0], t[1] / h[1], t[2] / h[2]];
  for (let i = 0; i < p.length; i += 4) { p[i] = Math.min(255, p[i] * k[0]); p[i + 1] = Math.min(255, p[i + 1] * k[1]); p[i + 2] = Math.min(255, p[i + 2] * k[2]); }
  g.putImageData(d, 0, 0); return c;
}
const hashS = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const REPS = ['s02', 's05', 's08', 's12', 's17', 's28', 's29', 's04', 's10', 's01', 's26', 's18'];   // 회사 대표 얼굴 (맨머리, 사진 찍는 날이라 웃는 얼굴 위주)

// 사람 한 명 준비: face(그림 이름), cap(모자 색, 맨머리면 null), wear('uni' 우리 유니폼 | 'suit' | 'jack' 코치 점퍼)
async function person(o, team) {
  const [face, uni, suit, jack, shoe, hand] = await Promise.all([img(PL + o.face + '.webp?v=5'), img(RIG + 'pt0.webp?v=11'), img(PL + 't_suit.webp?v=2'), img(PL + 't_jack.webp?v=2'), img(RIG + 'psh.webp?v=11'), img(RIG + 'phand.webp?v=11')]);
  if (!face) return null;
  const head = o.cap ? tint(face, o.cap, 'green') : face;
  const tor = o.wear === 'uni' ? tint(uni, team, 'body') : o.wear === 'jack' ? tint(jack, team, 'green') : suit;
  return { head, tor, shoe: tint(shoe, '#24345c', 'body'), hand: skinHand(hand, face), face, o };
}
// 사람 그리기 (hs.py bs()와 같은 배치를 s배): x = 발 가운데, y = 땅. flip = 오른쪽을 봄. hands = [[x,y,회전],[x,y,회전]] 손 자리(사람 기준), x가 null이면 그 손은 안 그림(악수 손은 따로)
function drawP(g, P, x, y, s, flip, hands, bob = 0) {
  if (!P) return;
  const fit = (im, w, h) => { let r = w / im.width; if (h && im.height * r > h) r = h / im.height; return [im.width * r, im.height * r]; };
  g.save(); g.translate(x, y); g.scale(flip ? -s : s, s);
  const [sw, sh] = fit(P.shoe, 64); g.drawImage(P.shoe, -62, -8 - sh, sw, sh); g.drawImage(P.shoe, -2, -8 - sh, sw, sh);
  const [tw, th] = fit(P.tor, 128, 126); g.drawImage(P.tor, -tw / 2, -20 - th + bob, tw, th);
  const [hw, hh] = fit(P.head, 206, 200); g.drawImage(P.head, -hw / 2 + 3, -20 - th + 38 - hh + bob * 1.3, hw, hh);
  g.restore();
  const hs = 46 * s, H = hands || [[-69, -69, 0], [69, -69, 0]];
  H.forEach(([hx, hy, rot], i) => { if (hx == null) return; g.save(); g.translate(x + (flip ? -hx : hx) * s, y + hy * s + bob * s); g.rotate(flip ? -rot : rot); if ((i === 1) !== !!flip) g.scale(-1, 1); g.drawImage(P.hand, -hs / 2, -hs / 2, hs, hs); g.restore(); });
}

let CSS = false;
function css() {
  if (CSS) return; CSS = true;
  const st = document.createElement('style'); st.textContent = `
.cer { position: absolute; inset: 0; z-index: 36; overflow: hidden; pointer-events: auto; cursor: pointer; }
/* 전설 영입: 금빛 빛줄기와 반짝이 */
.cer.gold .gray { position: absolute; inset: -40%; background: repeating-conic-gradient(from 0deg, rgba(255,214,90,.0) 0 8deg, rgba(255,214,90,.34) 8deg 14deg); animation: cgr 9s linear infinite; mix-blend-mode: screen; pointer-events: none; z-index: 2; }
.cer.gold .ttl { color: #ffe27a !important; text-shadow: 0 0 12px rgba(255,200,60,.95), 0 2px 0 #7a4a00 !important; }
.cer.gold .gsp i { position: absolute; width: 10px; height: 10px; background: radial-gradient(circle, #fff 0 20%, #ffd75a 40%, transparent 70%); border-radius: 50%; animation: cgs 1.6s ease-in-out infinite; z-index: 3; pointer-events: none; }
.cer.gold .gsp i:nth-child(1) { left: 18%; top: 22%; } .cer.gold .gsp i:nth-child(2) { left: 78%; top: 18%; animation-delay: .3s; } .cer.gold .gsp i:nth-child(3) { left: 30%; top: 70%; animation-delay: .6s; }
.cer.gold .gsp i:nth-child(4) { left: 66%; top: 74%; animation-delay: .9s; } .cer.gold .gsp i:nth-child(5) { left: 50%; top: 12%; animation-delay: 1.2s; } .cer.gold .gsp i:nth-child(6) { left: 88%; top: 52%; animation-delay: .45s; }
@keyframes cgr { to { transform: rotate(360deg); } } @keyframes cgs { 0%, 100% { transform: scale(.4); opacity: .2; } 50% { transform: scale(1.6); opacity: 1; } }
.cer .bg { position: absolute; inset: 0; opacity: 0; transition: opacity .35s; }
.cer.small .bg { background: radial-gradient(ellipse 34% 62% at 50% 66%, rgba(255,236,190,.14), rgba(18,9,3,.48) 64%, rgba(12,6,2,.84)); }
.cer.big .bg { background-size: 844px 474.75px; background-position: 0 -40px; }
.cer.on .bg { opacity: 1; }
.cer canvas.cv { position: absolute; left: 0; top: 0; width: 844px; height: 390px; }
.cer canvas.bd { position: absolute; left: 202px; top: 28px; width: 439px; height: 219px; opacity: 0; transition: opacity .5s .1s; }
.cer.on canvas.bd { opacity: 1; }
.cer .fl { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; }
.cer .fl.go { animation: cerFl .28s ease-out; }
@keyframes cerFl { 0% { opacity: .92 } 100% { opacity: 0 } }
.cer .ttl { position: absolute; left: 50%; top: 14px; transform: translateX(-50%); padding: 5px 16px 4px; border-radius: 999px; background: linear-gradient(#c8432f, #9e2f20); color: #fff3dc; font-family: 'Jua', sans-serif; font-size: 15px; white-space: nowrap; box-shadow: 0 3px 6px rgba(0,0,0,.35); opacity: 0; transition: opacity .3s; }
.cer.on .ttl { opacity: 1; }
.cer .ph { position: absolute; left: 50%; top: 50%; width: 300px; padding: 8px 8px 26px; background: #fffdf6; border-radius: 3px; box-shadow: 0 10px 24px rgba(0,0,0,.45); transform: translate(-50%, -50%) rotate(-3deg) scale(.2); opacity: 0; font-family: 'Jua', sans-serif; color: #3a2208; text-align: center; font-size: 13px; }
.cer .ph img { display: block; width: 100%; border-radius: 2px; }
.cer .ph b { display: block; margin-top: 5px; font-weight: normal; }
.cer .ph.go { animation: cerPh .5s cubic-bezier(.2,1.3,.4,1) forwards; }
@keyframes cerPh { to { transform: translate(-50%, -50%) rotate(-3deg) scale(1); opacity: 1 } }
#stage.cer-on > :not(#world):not(#wfill):not(.cer), #stage.cer-on #life, #stage.cer-on #paint, #stage.cer-on #pins, #stage.cer-on #fore, #stage.cer-on #ads, #stage.cer-on #fx { visibility: hidden; }
.cer.out { animation: cerOut .35s ease-in forwards; } @keyframes cerOut { to { opacity: 0 } }`;
  document.head.appendChild(st);
}
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// o = { kind, big, title, sub, who: { pid | name, role: 'player'|'coach'|'sponsor', logo }, team: 팀 색, play: 소리 함수, onEnd }
export async function ceremony(o) {
  try {
    const host = document.getElementById('stage'); if (!host) return;
    css();
    const S = window.RN && window.RN.S, team = o.team || (S && S.teams && S.teams[S.userTeamId] && S.teams[S.userTeamId].color) || '#c8302a';
    // 우리 쪽: 단장(정해진 얼굴, 양복). 상대: 선수 = 그 선수 얼굴 + 우리 모자·유니폼, 코치 = 코치 얼굴 + 남색 모자·점퍼, 회사 = 대표 얼굴 + 양복
    let them;
    const w = o.who || {};
    if (w.role === 'sponsor') them = { face: REPS[hashS(w.name) % REPS.length], cap: null, wear: 'suit' };
    else if (w.role === 'manager') them = { face: hsPick(w.name, { cap: 0x24345c, shirt: 0x24345c }).id, cap: team, wear: 'uni' };   // 감독: 면접 때 그 얼굴 + 우리 모자·유니폼
    else if (w.role === 'coach') them = { face: hsPick(w.name, { hat: 'hair', male: 1 }).id, cap: null, wear: 'jack' };   // 코치: 면접 때 그 얼굴(맨머리) + 우리 색 점퍼
    else { const p = w.pid && S && S.players && S.players[w.pid]; const id = (p && faceForPlayer(p)) || hsPick(w.name || '').id; them = { face: id, cap: team, wear: 'uni' }; }
    // 배경: 은퇴식(명예의 전당 헌액)은 구장 위 레드카펫 무대, 큰 계약은 기자회견장
    const [A, B, bg, shakeIm, jersey, bouquet, cam, logo] = await Promise.all([
      person({ face: 's03', cap: null, wear: 'suit' }, team), person(them, team),
      o.retire ? img(CER + 'retire.webp?v=1') : o.big ? img(CER + 'press.webp?v=' + V) : null, img(CER + 'shake.webp?v=' + V), img(CER + 'jersey.webp?v=' + V), img(CER + 'bouquet.webp?v=' + V), img(CER + 'camera.webp?v=' + V), w.logo ? img(w.logo) : null]);
    const el = document.createElement('div'); el.className = 'cer ' + (o.big ? 'big' : 'small') + (o.gold ? ' gold' : '');
    el.innerHTML = `<div class="bg"${bg ? ` style="background-image:url(${bg.src})"` : ''}></div><canvas class="bd" width="878" height="438"></canvas><canvas class="cv" width="1688" height="780"></canvas><div class="fl"></div>${o.gold ? '<div class="gray"></div><div class="gsp"><i></i><i></i><i></i><i></i><i></i><i></i></div>' : ''}<div class="ttl">${o.title || '계약'}</div><div class="ph"><img alt=""><b>${o.title || ''}${o.sub ? ' · ' + o.sub : ''}</b></div>`;
    host.appendChild(el); host.classList.add('cer-on'); requestAnimationFrame(() => el.classList.add('on'));
    const cv = el.querySelector('canvas.cv'), g = cv.getContext('2d'); g.scale(2, 2);
    if (o.big && !o.retire) {   // 회견장 뒤 벽: 우리 엠블럼과 스폰서 로고를 번갈아 찍은 백드롭
      const L = [];
      if (S && S.rn && S.rn.emblem) L.push(img('../../assets/ui/m16/e_' + S.rn.emblem + '.webp'));
      if (w.role === 'sponsor' && w.logo) L.push(img(w.logo));
      try { for (const d of (window.RN.sponsorInfo().deals || []).slice(0, 3)) if (d.name !== w.name) L.push(img(spLogo(d.name))); } catch (e) {}
      const ims = (await Promise.all(L)).filter(Boolean), bd = el.querySelector('canvas.bd'), q = bd.getContext('2d');
      if (ims.length) { q.globalAlpha = 0.88; let k = 0; for (let r = 0; r < 5; r++) for (let c = -1; c < 8; c++) { const x = c * 124 + (r % 2 ? 62 : 0) + 30, y = r * 88 + 22, im = ims[k++ % ims.length]; q.drawImage(im, x, y, 56, 56); } }
    }
    const jer = jersey && tint(jersey, team, 'green');
    const shk = shakeIm && A && B ? skinMix(shakeIm, A.face, B.face) : null;   // 맞잡은 손 색은 두 사람 살색의 가운데
    const GY = o.big ? 296 : 334, SC = o.big ? 0.62 : 0.66, XL = 336, XR = 508, prop = o.retire ? 'bouquet' : w.role === 'sponsor' ? 'logo' : w.role === 'coach' || w.role === 'manager' ? 'bouquet' : 'jersey';
    let t0 = performance.now(), shot = false, done = false, flashes = 0, raf = 0;
    const play = (k, v) => { try { if (o.play) o.play(k, v); } catch (e) {} };
    const flash = () => { const f = el.querySelector('.fl'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); play('shutter', 0.5); };
    function frame(now) {
      const t = window.__CERT != null ? window.__CERT : (now - t0) / 1000; g.clearRect(0, 0, 844, 390);
      const inK = ease(t / 0.5), xl = XL - (1 - inK) * 260, xr = XR + (1 - inK) * 260;
      const hk = ease((t - 0.5) / 0.35) * (1 - ease((t - 1.95) / 0.3));   // 악수 손이 가운데로 나왔다 돌아감
      const pose = ease((t - 2.0) / 0.35);   // 기념 촬영 자세: 저지·꽃다발·로고판을 함께 듦
      const mx = (xl + xr) / 2;
      // 상대(오른쪽, 왼쪽을 봄) 먼저, 우리 단장(왼쪽, 오른쪽을 봄)은 앞에. 기념 촬영 땐 안쪽 손이 들고 있는 것의 양 끝을 잡음
      const handB = pose > 0 ? [[-46 - 10 * pose, -86 - 12 * pose, -0.3], [69, -69, 0]] : [[null, 0, 0], [69, -69, 0]];
      const handA = pose > 0 ? [[-69, -69, 0], [46 + 10 * pose, -86 - 12 * pose, 0.3]] : [[-69, -69, 0], [null, 0, 0]];
      g.save(); g.fillStyle = 'rgba(20,10,4,.28)'; for (const x0 of [xl, xr]) { g.beginPath(); g.ellipse(x0, GY - 6 * SC, 64 * SC, 11 * SC, 0, 0, 7); g.fill(); } g.restore();
      drawP(g, B, xr, GY, SC, false, handB, Math.sin(t * 2.4) * 1.2);
      if (pose > 0) {   // 들고 있는 것: 두 사람 사이 가슴 높이 (단장 몸 뒤, 손 앞)
        const py = GY - 104 * SC - 14 * pose;
        g.save(); g.globalAlpha = pose;
        if (prop === 'jersey' && jer) { const w2 = 96 * SC * 1.6, h2 = w2 * jer.height / jer.width; g.drawImage(jer, mx - w2 / 2, py - h2 * 0.35, w2, h2); }
        if (prop === 'bouquet' && bouquet) { const w2 = 70 * SC * 1.6, h2 = w2 * bouquet.height / bouquet.width; g.drawImage(bouquet, mx - w2 / 2, py - h2 * 0.45, w2, h2); }
        if (prop === 'logo') { const W2 = 112 * SC * 1.3, H2 = W2 * 0.62; g.fillStyle = '#fffdf6'; g.strokeStyle = '#5a3a20'; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(mx - W2 / 2, py - H2 * 0.4, W2, H2, 6); else g.rect(mx - W2 / 2, py - H2 * 0.4, W2, H2); g.fill(); g.stroke(); if (logo) { const s2 = H2 * 0.62; g.drawImage(logo, mx - s2 / 2, py - H2 * 0.4 + 5, s2, s2); } g.fillStyle = '#5a3a20'; g.font = `${Math.round(H2 * 0.16)}px Jua, sans-serif`; g.textAlign = 'center'; g.fillText(w.name || '', mx, py + H2 * 0.55); }
        g.restore();
      }
      drawP(g, A, xl, GY, SC, true, handA, Math.sin(t * 2.4 + 1) * 1.2);
      if (pose <= 0 && A && B && hk > 0) {   // 악수: 두 사람의 오른손이 가운데로 나와 맞잡고(엄지·손가락이 보이는 악수 그림) 위아래로 흔들어요
        const hs = 50 * SC, sy0 = GY - 69 * SC, hy = GY - 92 * SC, y = sy0 + (hy - sy0) * hk;
        if (hk < 0.9 || !shk) {
          const ax = (xl + 69 * SC) + (mx - 18 - (xl + 69 * SC)) * hk, bx = (xr - 69 * SC) + (mx + 18 - (xr - 69 * SC)) * hk;
          g.save(); g.translate(bx, y); g.drawImage(B.hand, -hs / 2, -hs / 2, hs, hs); g.restore();
          g.save(); g.translate(ax, y); g.scale(-1, 1); g.drawImage(A.hand, -hs / 2, -hs / 2, hs, hs); g.restore();
        } else {
          const W2 = 112 * SC * 1.25, H2 = W2 * shk.height / shk.width, pump = Math.sin(Math.max(0, t - 0.85) * 11) * 7 * (t > 0.85 && t < 1.95 ? 1 : 0.3);
          g.save(); g.translate(mx, y + pump); g.rotate(pump * 0.012); g.drawImage(shk, -W2 / 2, -H2 / 2, W2, H2); g.restore();
        }
      }
      if (o.big && t > 1.1) {   // 기자석 카메라 플래시 반짝 (큰 계약)
        g.save(); for (const [bx2, by2] of [[150, 352], [282, 360], [560, 358], [700, 350]]) { if (Math.sin(t * 13 + bx2) < 0.86) continue; const r = g.createRadialGradient(bx2, by2, 0, bx2, by2, 46); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(bx2 - 46, by2 - 46, 92, 92); } g.restore();
      }
      if (t > 1.1 && flashes === 0) { flashes = 1; flash(); }
      if (o.big && t > 1.5 && flashes === 1) { flashes = 2; flash(); }
      if (t > 2.55 && !shot) { shot = true; flash(); snap(); }
      if (t > 4.2 && window.__CERT == null) return end();
      raf = requestAnimationFrame(frame);
    }
    function snap() {   // 기념사진: 지금 장면(배경+백드롭+사람)을 작은 사진으로
      try {
        const W = 480, H = 291, c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d');
        const sx = 422 - 165, sy = GY - 196;   // 두 사람 둘레를 잘라 냄 (무대 좌표 가로 330 × 세로 200)
        if (bg) q.drawImage(bg, sx / 844 * bg.width, (sy + 40) / 474.75 * bg.height, 330 / 844 * bg.width, 200 / 474.75 * bg.height, 0, 0, W, H);
        const bdc = el.querySelector('canvas.bd'); if (o.big && bdc) q.drawImage(bdc, (202 - sx) * W / 330, (28 - sy) * H / 200, 439 * W / 330, 219 * H / 200);
        else { const gr = q.createRadialGradient(W / 2, H * 0.7, 10, W / 2, H * 0.6, W * 0.7); gr.addColorStop(0, '#f6e6c4'); gr.addColorStop(1, '#a8876a'); q.fillStyle = gr; q.fillRect(0, 0, W, H); }
        q.drawImage(cv, sx * 2, sy * 2, 660, 400, 0, 0, W, H);
        const url = c.toDataURL('image/jpeg', 0.78);
        const ph = el.querySelector('.ph'); ph.querySelector('img').src = url; setTimeout(() => ph.classList.add('go'), 260);
        let L = []; try { L = JSON.parse(localStorage.getItem('rn_photos') || '[]'); } catch (e) {}
        L.unshift({ img: url, t: o.title || '', s: o.sub || '', k: o.kind || '', at: (S && S.season) || '' }); localStorage.setItem('rn_photos', JSON.stringify(L.slice(0, 8)));
      } catch (e) {}
    }
    function end() { if (done) return; done = true; cancelAnimationFrame(raf); el.classList.add('out'); setTimeout(() => { el.remove(); if (!host.querySelector('.cer')) host.classList.remove('cer-on'); }, 380); if (o.onEnd) o.onEnd(); }
    el.addEventListener('pointerdown', () => { if (!shot) { shot = true; snap(); setTimeout(end, 900); } else end(); });
    raf = requestAnimationFrame(frame);
  } catch (e) {}
}
// 사무실 액자용: 최근 기념사진들
export function photos() { try { return JSON.parse(localStorage.getItem('rn_photos') || '[]'); } catch (e) { return []; } }
