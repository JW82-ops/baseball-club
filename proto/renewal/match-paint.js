// 경기 장면 시안: 그림 부위를 이어 움직이는 투구·스윙 (스트라이크 / 삼진 / 안타)
(() => {
const R = '../../assets/ui/rig/';
const NAMES = ['bg','bh0','bh1','bh2','bh3','bh4','bh5','bh6','bh7','bt0','bt1','bhd','bsh','bat',
  'ph0','ph1','ph2','ph3','ph4','ph5','ph6','ph7','pt0','pt1','pball','phand','pglove','pglove2','pfist','psh',
  'ch0','ch1','ch2','ch3','ct','cmitt','chand','cball','csh','uh0','uh1','uh2','uh3','ut0','ut1','ufist','upoint','uopen','ush'];
const IMG = {};
const SW = 844, SH = 475;
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
let S = 1, OX = 0, OY = 0, DPR = 1;
function fit() {
  const vw = innerWidth, vh = innerHeight; DPR = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(vw * DPR); cv.height = Math.round(vh * DPR); cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  S = Math.max(vw / SW, vh / SH); OX = (vw - SW * S) / 2; OY = (vh - SH * S) * 0.62;
}
addEventListener('resize', fit); fit();

/* 부드러운 이음: 단조 큐빅 (넘치거나 튀지 않게) */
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
const D = Math.PI / 180;
const inW = (t, ws) => ws.some(w => t >= w[0] && t < w[1]);
const pick = (t, list, dflt) => { for (const [a, b, v] of list) if (t >= a && t < b) return v; return dflt; };
const env = (t, a, b) => (t <= a || t >= b) ? 0 : Math.sin(Math.PI * (t - a) / (b - a));

/* ---------- 무대 위치 ---------- */
const K = 1.3;
const P = { x: 126, y: 318 };      // 투수 (오른쪽을 봄)
const B = { x: 548, y: 396 };      // 타자 (왼쪽을 봄, 그림 뒤집음)
const C = { x: 664, y: 398 };      // 포수 (왼쪽을 봄)
const U = { x: 750, y: 390 };      // 심판 (왼쪽을 봄)
const T_REL = 1.40, T_HIT = 1.81, T_ARR = 1.86, T_THROW = 3.18, T_BACK = 3.78;

/* ---------- 투수: 모든 장면이 같은 투구 ---------- */
const PT = [[0,0,-40,0,1,1],[0.5,0,-40,0,1,1],[0.85,-4,-50,-7,1,1],[1.05,-2,-46,-4,1,1],[1.25,8,-37,2,1.06,0.95],[1.36,16,-37,12,1,1],[1.55,20,-33,20,1.03,0.97],[1.85,12,-38,8,1,1]];
const PH = [[0,12,-44],[0.5,12,-44],[0.85,6,-58],[0.98,-14,-42],[1.10,-32,-54],[1.22,-30,-88],[1.30,-8,-120],[1.36,26,-112],[1.40,46,-84],[1.52,40,-38],[1.66,16,-18],[1.95,6,-30]];
const PG = [[0,17,-46],[0.5,17,-46],[0.85,12,-60],[1.05,24,-60],[1.22,32,-60],[1.36,20,-50],[1.55,10,-40],[1.95,16,-44]];
const PFB = [[0,-16,0,0],[1.36,-16,0,0],[1.44,-14,-4,-25],[1.58,-2,-18,-10],[1.78,14,3,0]];
const PFF = [[0,14,0,0],[0.5,14,0,0],[0.8,24,-14,16],[1.0,28,-13,10],[1.13,36,-7,-4],[1.25,42,5,0]];
const pFaceBase = t => pick(t, [[1.12,1.34,1],[1.34,1.62,2]], 0);
const pBack = (base) => base.concat([[2.4,10,3,0],[3.3,10,3,0],[4.6,-16,0,0]]);
const pBackF = PFF.concat([[2.4,34,4,0],[3.3,34,4,0],[4.6,14,0,0]]);
const pRecvGlove = [[3.3,18,-48],[3.6,36,-58],[3.78,36,-58],[3.86,31,-55],[4.2,20,-50],[4.6,17,-46]];

/* ---------- 장면 ---------- */
const SC = {};
SC.hit = {
  name: '안타', end: 3.7,
  pTorso: track(PT.concat([[2.5,4,-40,2,1,1],[3.7,0,-40,0,1,1]])),
  pHand: track(PH.concat([[2.5,12,-42],[3.7,12,-44]])),
  pGlove: track(PG.concat([[2.5,18,-46],[3.7,17,-46]])),
  pFootB: track(PFB.concat([[2.5,10,3,0],[3.7,-16,0,0]])),
  pFootF: track(PFF.concat([[2.5,34,4,0],[3.7,14,0,0]])),
  pHeadX: t => -16 * Math.min(1, Math.max(0, (t - 1.95) / 0.35)) * (t < 3.1 ? 1 : Math.max(0, 1 - (t - 3.1) / 0.6)),
  pFace: t => pick(t, [[1.98,3.3,3]], pFaceBase(t)),
  pHandImg: t => t < T_REL ? 'pball' : 'phand',
  pGloveImg: () => 'pglove',
  bTorso: track([[0,0,-38,0,1,1],[1.2,0,-38,0,1,1],[1.5,-6,-39,-7,1,1],[1.62,-3,-36,-4,1.04,0.96],[1.72,4,-35,6,1,1],[1.84,8,-36,11,1.02,0.98],[2.05,4,-38,5,1,1],[3.0,2,-38,2,1,1],[3.7,0,-38,0,1,1]]),
  bHand: track([[0,-20,-62],[1.2,-20,-62],[1.5,-29,-67],[1.62,-27,-63],[1.70,-13,-51],[1.78,9,-45],[1.84,22,-51],[1.92,18,-74],[2.05,-8,-90],[2.4,-14,-88],[3.0,-32,-58],[3.7,-20,-62]]),
  bBat: track([[0,175,72],[1.2,175,72],[1.5,170,58],[1.62,166,52],[1.70,122,20],[1.78,32,5],[1.81,6,3],[1.86,-38,10],[1.94,-108,30],[2.05,-158,45],[2.4,-170,50],[3.0,-180,58],[3.7,-185,72]]),
  bBehind: [1.84, 2.98], bHandsBehind: [1.87, 2.98], smear: [1.64, 2.0],
  bFootB: track([[0,-20,0,0],[1.78,-20,0,0],[1.87,-18,-3,-22],[2.3,-16,-2,-16],[3.0,-20,0,0],[3.7,-20,0,0]]),
  bFootF: track([[0,18,0,0],[1.35,18,0,0],[1.48,10,-11,8],[1.58,16,-8,0],[1.64,28,1,0],[3.0,26,1,0],[3.7,18,0,0]]),
  bHeadX: t => -13 * Math.min(1, Math.max(0, (t - 1.92) / 0.33)) * (t < 3.1 ? 1 : Math.max(0, 1 - (t - 3.1) / 0.5)),
  bFace: t => pick(t, [[1.6,1.92,1],[1.92,2.04,2],[2.04,3.35,3]], inW(t, [[0.5,0.62]]) ? 7 : 0),
  cTorso: track([[0,0,-28,0],[1.5,0,-28,0],[1.85,1,-28,0],[2.1,-2,-46,-6],[3.0,-2,-46,-6],[3.7,0,-28,0]]),
  cMitt: track([[0,24,-48],[1.2,24,-50],[1.6,26,-46],[1.85,26,-48],[2.1,18,-40],[3.0,18,-40],[3.7,24,-48]]),
  cHand: track([[0,8,-38],[3.7,8,-38]]),
  cFootB: track([[0,-20,0,0],[1.9,-20,0,0],[2.1,-14,0,0],[3.0,-14,0,0],[3.7,-20,0,0]]),
  cFootF: track([[0,22,0,0],[1.9,22,0,0],[2.1,16,0,0],[3.0,16,0,0],[3.7,22,0,0]]),
  cHeadX: t => -18 * env(t, 1.9, 3.3) ** 0.4,
  cFace: t => pick(t, [[1.9,3.2,2]], 0), cHandImg: () => 'chand',
  uTorso: track([[0,0,-42,0],[0.9,0,-42,0],[1.2,6,-36,8],[1.9,6,-36,8],[2.15,0,-46,-6],[3.0,0,-46,-6],[3.6,0,-42,0],[3.7,0,-42,0]]),
  uMix: [1.0, 1.15, 1.95, 2.1],
  uHandA: track([[0,12,-34],[1.2,18,-30],[1.9,18,-30],[2.2,40,-108],[2.9,40,-108],[3.4,12,-34],[3.7,12,-34]]),
  uHandAImg: t => t > 2.05 && t < 3.0 ? 'upoint' : 'uopen',
  uHandB: track([[0,-6,-32],[1.2,0,-28],[1.9,0,-28],[2.2,-6,-34],[3.7,-6,-32]]),
  uFootB: track([[0,-16,0,0],[3.7,-16,0,0]]), uFootF: track([[0,16,0,0],[3.7,16,0,0]]),
  uHeadX: t => -14 * env(t, 1.95, 3.3) ** 0.4,
  uFace: t => pick(t, [[1.2,1.95,2],[1.95,3.0,3]], 0),
  sfx: [[T_HIT,'bat',0.8],[T_HIT + 0.3,'cheer',0.35]],
};

function catchScene(name, end, k) {
  const my = k ? -22 : -46;
  const sc = {
    name, end, drop: k ? 26 : 0,
    pTorso: track(PT.concat(k ? [[2.05,8,-46,-6,1.02,1.03],[2.25,8,-44,-3,1,1],[2.45,8,-46,-6,1.02,1.03],[2.7,6,-42,-2,1,1],[3.4,4,-40,0,1,1],[3.78,4,-39,-3,1,1],[3.9,3,-38,-1,1.03,0.97],[4.6,0,-40,0,1,1]]
                                : [[2.4,6,-40,2,1,1],[3.4,4,-40,0,1,1],[3.78,4,-39,-3,1,1],[3.9,3,-38,-1,1.03,0.97],[4.6,0,-40,0,1,1]])),
    pHand: track(PH.concat(k ? [[2.14,50,-112],[2.26,46,-98],[2.4,54,-120],[2.54,48,-102],[2.85,10,-42],[3.4,10,-40],[3.78,8,-44],[4.6,12,-44]]
                             : [[2.4,10,-40],[3.4,10,-40],[3.78,8,-44],[4.6,12,-44]])),
    pGlove: track(PG.concat([[2.4,14,-42]], pRecvGlove)),
    pFootB: track(pBack(PFB)), pFootF: track(pBackF),
    pHeadX: k ? (t => -10 * env(t, 1.98, 2.7)) : (t => 4 * env(t, 2.0, 2.6)),
    pFace: k ? (t => pick(t, [[1.98,2.9,4],[2.9,3.6,5]], inW(t, [[0.3,0.42],[4.2,4.32]]) ? 7 : pFaceBase(t)))
             : (t => pick(t, [[1.95,2.9,5]], inW(t, [[0.3,0.42],[4.2,4.32]]) ? 7 : pFaceBase(t))),
    pHandImg: t => t < T_REL ? 'pball' : (k && t > 1.98 && t < 2.75 ? 'pfist' : 'phand'),
    pGloveImg: t => t > 3.45 && t < 3.95 ? 'pglove2' : 'pglove',
    cTorso: track([[0,0,-28,0],[1.5,0,-28,0],[1.8,1,-28,0],[1.86,-2,-27,-3],[1.95,0,-28,0],[2.5,0,-29,0],[2.85,-2,-44,-4],[3.05,-4,-44,-8],[3.18,4,-42,10],[3.4,2,-44,2],[3.9,0,-42,0],[4.4,0,-28,0],[end,0,-28,0]]),
    cMitt: track([[0,24,-48],[1.2,24,-50],[1.6,26,-46],[1.80,28,my],[1.86,28,my],[1.92,22,my + 2],[2.6,24,-47],[2.75,14,-54],[2.9,20,-58],[3.1,32,-60],[3.3,22,-50],[3.9,18,-46],[4.4,24,-48],[end,24,-48]]),
    cHand: track([[0,8,-38],[1.86,8,-38],[2.55,10,-44],[2.75,14,-54],[2.9,-8,-70],[3.04,-20,-92],[3.12,4,-102],[3.18,30,-88],[3.32,36,-56],[3.8,8,-38],[end,8,-38]]),
    cHandImg: t => t > 2.76 && t < T_THROW ? 'cball' : 'chand',
    cFootB: track([[0,-20,0,0],[2.6,-20,0,0],[2.85,-14,0,0],[3.6,-14,0,0],[4.4,-20,0,0],[end,-20,0,0]]),
    cFootF: track([[0,22,0,0],[2.6,22,0,0],[2.85,16,0,0],[3.05,14,-8,0],[3.18,26,0,0],[3.6,24,0,0],[4.4,22,0,0],[end,22,0,0]]),
    cHeadX: t => 0,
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
    uHeadX: t => 0,
    uFace: k ? (t => pick(t, [[1.2,2.08,2],[2.08,2.95,1]], 0)) : (t => pick(t, [[1.2,2.1,2],[2.12,2.75,1]], 0)),
    sfx: k ? [[T_ARR,'mitt',0.7],[2.18,'ump_sanjin',0.9],[2.45,'cheer',0.3],[T_BACK,'mitt',0.25]]
           : [[T_ARR,'mitt',0.7],[2.14,'ump_strike',0.9],[T_BACK,'mitt',0.25]],
    catchPitch: true,
  };
  return sc;
}
SC.k = Object.assign(catchScene('삼진', 4.6, true), {
  bTorso: track([[0,0,-38,0,1,1],[1.2,0,-38,0,1,1],[1.5,-6,-39,-7,1,1],[1.62,-3,-36,-4,1.04,0.96],[1.72,4,-35,6,1,1],[1.84,8,-36,11,1.02,0.98],[2.05,4,-38,5,1,1],[2.2,5,-37,6,1,1],[2.32,6,-35,4,1.04,0.95],[2.6,3,-38,3,1,1],[2.95,2,-35,8,1,0.96],[4.1,2,-35,8,1,0.96],[4.6,0,-38,0,1,1]]),
  bHand: track([[0,-20,-62],[1.2,-20,-62],[1.5,-29,-67],[1.62,-27,-63],[1.70,-13,-51],[1.78,9,-45],[1.84,22,-51],[1.92,18,-74],[2.05,-8,-90],[2.5,-10,-88],[2.72,-32,-58],[3.0,-8,-40],[4.1,-8,-40],[4.6,-20,-62]]),
  bBat: track([[0,175,72],[1.2,175,72],[1.5,170,58],[1.62,166,52],[1.70,122,20],[1.78,32,5],[1.81,6,3],[1.86,-38,10],[1.94,-108,30],[2.05,-158,45],[2.5,-172,48],[2.72,-182,24],[3.0,-185,-55],[4.1,-185,-55],[4.6,-185,72]]),
  bBehind: [1.84, 2.72], bHandsBehind: [1.87, 2.72], smear: [1.64, 2.0],
  bFootB: track([[0,-20,0,0],[1.78,-20,0,0],[1.87,-18,-3,-22],[2.1,-18,-2,-16],[2.6,-20,0,0],[4.6,-20,0,0]]),
  bFootF: track([[0,18,0,0],[1.35,18,0,0],[1.48,10,-11,8],[1.58,16,-8,0],[1.64,28,1,0],[2.15,28,1,0],[2.25,26,-12,10],[2.33,28,1,0],[4.1,26,1,0],[4.6,18,0,0]]),
  bHeadX: t => 9 * Math.sin((t - 2.05) * 30) * env(t, 2.05, 2.62) + 10 * env(t, 2.8, 4.3) ** 0.3,
  bFace: t => pick(t, [[1.6,1.9,1],[1.9,2.02,2],[2.02,2.75,4],[2.75,4.15,5]], inW(t, [[0.5,0.62],[4.4,4.52]]) ? 7 : 0),
  dust: [[2.33, 28]],
});
SC.strike = Object.assign(catchScene('스트라이크', 4.6, false), {
  bTorso: track([[0,0,-38,0,1,1],[1.2,0,-38,0,1,1],[1.5,-6,-39,-7,1,1],[1.72,-4,-38,-5,1,1],[1.86,-5,-37,-3,1.02,0.98],[2.3,-1,-38,0,1,1],[4.6,0,-38,0,1,1]]),
  bHand: track([[0,-20,-62],[1.2,-20,-62],[1.5,-29,-67],[1.75,-27,-66],[2.2,-22,-63],[2.9,-24,-58],[3.6,-20,-62],[4.6,-20,-62]]),
  bBat: track([[0,175,72],[1.2,175,72],[1.5,170,58],[1.75,168,56],[1.86,171,62],[2.2,172,64],[2.9,178,42],[3.6,175,72],[4.6,175,72]]),
  bBehind: null, bHandsBehind: null, smear: null,
  bFootB: track([[0,-20,0,0],[4.6,-20,0,0]]),
  bFootF: track([[0,18,0,0],[1.35,18,0,0],[1.48,12,-9,6],[1.6,18,-6,0],[1.68,26,1,0],[3.4,26,1,0],[4.6,18,0,0]]),
  bHeadX: t => 5 * Math.sin((t - 2.1) * 26) * env(t, 2.1, 2.55) + 6 * env(t, 2.6, 3.4),
  bFace: t => pick(t, [[1.86,1.98,2],[2.05,2.95,6]], inW(t, [[0.5,0.62],[4.1,4.22]]) ? 7 : 0),
});
const ORDER = ['strike', 'k', 'hit'];

/* ---------- 그리기 ---------- */
function part(img, x, y, w, h, rot, sx, sy, a) {
  if (!img || !img.width) return;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot * D); ctx.scale(sx || 1, sy || 1);
  if (a != null) ctx.globalAlpha *= a;
  ctx.drawImage(img, -w/2, -h/2, w, h); ctx.restore();
}
const rotv = (x, y, deg) => { const c = Math.cos(deg*D), s = Math.sin(deg*D); return [x*c - y*s, x*s + y*c]; };
function shadow(x, y, w, a) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.28);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w); g.addColorStop(0, `rgba(40,25,10,${0.38*a})`); g.addColorStop(1, 'rgba(40,25,10,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w, 0, 7); ctx.fill(); ctx.restore();
}
function mixAt(t, w) { if (!w) return 0; const [a0, a1, b0, b1] = w; if (t < a0) return 0; if (t < a1) return (t - a0) / (a1 - a0); if (t < b0) return 1; if (t < b1) return 1 - (t - b0) / (b1 - b0); return 0; }
function drawTorso(i0, i1, mix, x, y, w0, h0, w1, h1, tilt, sx, sy) {
  const squeeze = 1 - 0.14 * Math.sin(Math.PI * Math.min(1, Math.max(0, mix)));
  const a0 = Math.min(1, 2 * (1 - mix)), a1 = Math.min(1, 2 * mix);   // 한쪽은 늘 꽉 차게 (비쳐 보이지 않게)
  if (a0 > 0) part(i0, x, y, w0, h0, tilt, sx * squeeze, sy, a0);
  if (a1 > 0) part(i1, x, y, w1, h1, tilt, sx * squeeze, sy, a1);
}
const breathe = (t, on, ph) => on ? Math.sin(t * 3.1 + ph) * 0.012 : 0;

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
  const ballBack = t > 0.9 && t < 1.33;
  if (ballBack) part(hand, hb[0], hb[1], hw, hh, -20);
  drawTorso(IMG.pt0, IMG.pt1, mix, tx, ty, 41, 49, 43, 48, tl, sx, sy + br);
  part(IMG.psh, ff[0], ff[1] - 9, 30, 18, ff[2]);
  const hv = rotv(2, -51, lag[2]);
  part(IMG['ph' + sc.pFace(t)], lag[0] + hv[0], lag[1] + hv[1] - br * 40, 83, 79, lag[2] * 0.55 + sc.pHeadX(t));
  if (!ballBack && t < 0.9) part(hand, hb[0], hb[1], hw, hh, 0);
  const gi = sc.pGloveImg(t);
  if (gi === 'pglove2') part(IMG.pglove2, gl[0], gl[1], 31, 30, -6); else part(IMG.pglove, gl[0], gl[1], 29, 30, -8);
  if (!ballBack && t >= 0.9) part(hand, hb[0], hb[1], hw, hh, t < 1.5 ? 25 : 0);
  ctx.restore();
}

function batGeom(t) {
  const [a, e] = sc.bBat(t), wave = t < 1.25 ? Math.sin(t * 5.2) * 5 : 0;
  const ee = (e + wave) * D, aa = a * D;
  const dx = Math.cos(ee) * Math.cos(aa), dz = Math.cos(ee) * Math.sin(aa), dy = -Math.sin(ee);
  const L = Math.max(0.2, Math.hypot(dx, dy));
  let front = dz > -0.15;
  if (sc.bBehind && t >= sc.bBehind[0]) front = t >= sc.bBehind[1];
  return { ang: Math.atan2(dy, dx), L, front, dx, dy };
}
function batTip(t, f) { const h = sc.bHand(t), g = batGeom(t), len = 112 * 0.86 * f; return [B.x - (h[0] + g.dx * len) * K, B.y + (h[1] + g.dy * len) * K]; }
function drawBat(g, hx, hy, a) {
  const img = IMG.bat; if (!img) return; const w = 114, hgt = 22;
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
  const hv = rotv(3, -51, lag[2]);
  part(IMG['bh' + sc.bFace(t)], lag[0] + hv[0], lag[1] + hv[1] - br * 40, 92, 79, lag[2] * 0.5 + sc.bHeadX(t));
  if (g.front) drawBats();
  if (!handsBehind) drawHands();
  ctx.restore();
}

const KC = 1.3, KU = 1.25;
function drawCatcher(t) {
  const [tx, ty, tl] = sc.cTorso(t), lag = sc.cTorso(t - 0.04), fb = sc.cFootB(t), ff = sc.cFootF(t), m = sc.cMitt(t), h = sc.cHand(t);
  ctx.save(); ctx.translate(C.x, C.y); ctx.scale(-KC, KC);
  shadow(0, 2, 46, 1);
  const br = breathe(t, true, 2);
  part(IMG.csh, fb[0], fb[1] - 9, 30, 19, fb[2]);
  const hi = sc.cHandImg(t), behind = hi === 'chand' && (t < 2.6 || t > 3.6);
  if (behind) part(IMG.chand, h[0], h[1], 21, 19, 0);
  part(IMG.ct, tx, ty, 40, 48, tl, 1, 1 + br);
  part(IMG.csh, ff[0], ff[1] - 9, 30, 19, ff[2]);
  const hv = rotv(3, -48, lag[2]);
  part(IMG['ch' + sc.cFace(t)], lag[0] + hv[0], lag[1] + hv[1] - br * 30, 81, 78, lag[2] * 0.5 + sc.cHeadX(t));
  part(IMG.cmitt, m[0], m[1], 33, 29, -10);
  if (!behind) part(IMG[hi], h[0], h[1], 21, hi === 'cball' ? 21 : 19, 0);
  ctx.restore();
}
function drawUmpire(t) {
  const [tx, ty, tl] = sc.uTorso(t), lag = sc.uTorso(t - 0.045), fb = sc.uFootB(t), ff = sc.uFootF(t), a = sc.uHandA(t), b = sc.uHandB(t);
  ctx.save(); ctx.translate(U.x, U.y); ctx.scale(-KU, KU);
  shadow(0, 2, 44, 1);
  const br = breathe(t, true, 3);
  part(IMG.ush, fb[0], fb[1] - 8, 29, 17, fb[2]);
  part(IMG.uopen, b[0], b[1], 22, 20, 0);
  drawTorso(IMG.ut0, IMG.ut1, mixAt(t, sc.uMix), tx, ty, 40, 49, 44, 48, tl, 1, 1 + br);
  part(IMG.ush, ff[0], ff[1] - 8, 29, 17, ff[2]);
  const hv = rotv(2, -52, lag[2]);
  part(IMG['uh' + sc.uFace(t)], lag[0] + hv[0], lag[1] + hv[1] - br * 30, 80, 83, lag[2] * 0.5 + sc.uHeadX(t));
  ctx.restore();
}
function drawUmpireHand(t) {   // 부르는 손은 포수보다 앞에 그려 가려지지 않게
  const a = sc.uHandA(t), ai = sc.uHandAImg(t), fs = ai === 'ufist' ? 1.3 : 1;
  ctx.save(); ctx.translate(U.x, U.y); ctx.scale(-KU, KU);
  part(IMG[ai], a[0], a[1], (ai === 'uopen' ? 22 : 21) * fs, 20 * fs, ai === 'upoint' ? 30 : 0);
  ctx.restore();
}

/* 공 */
let PTS = null;
function pts() {
  if (PTS && PTS.sc === sc) return PTS;
  PTS = { sc, rel: pW(T_REL, sc.pHand, 3, -2) };
  if (sc.catchPitch) { PTS.arr = mW(C, KC, T_ARR, sc.cMitt, -3, 1); PTS.thr = mW(C, KC, T_THROW, sc.cHand); PTS.back = pW(T_BACK, sc.pGlove); }
  else PTS.arr = batTip(T_HIT, 0.82);
  return PTS;
}
function ballAt(t) {
  if (t < T_REL || t > sc.end) return null;
  const q = pts(), te = sc.catchPitch ? T_ARR : T_HIT;
  if (t <= te) { const u = (t - T_REL) / (te - T_REL); const dr = sc.drop || 0; return [q.rel[0] + (q.arr[0] - q.rel[0]) * u, q.rel[1] + (q.arr[1] - dr - q.rel[1]) * u - 16 * u * (1 - u) + dr * u * u, 1]; }
  if (!sc.catchPitch) { const s = t - T_HIT; return [q.arr[0] - 560 * s, q.arr[1] - 430 * s + 260 * s * s, 1 + s * 0.15]; }
  if (t < T_THROW || t > T_BACK) return null;
  const u = (t - T_THROW) / (T_BACK - T_THROW);
  return [q.thr[0] + (q.back[0] - q.thr[0]) * u, q.thr[1] + (q.back[1] - q.thr[1]) * u - 70 * 4 * u * (1 - u), 1];
}
function groundY(x) { if (x > B.x) return B.y; return P.y + (B.y - P.y) * Math.min(1, Math.max(0, (x - P.x) / (B.x - P.x))); }
function drawBall(t) {
  const b = ballAt(t); if (!b) return;
  const gy = groundY(b[0]), hgt = Math.max(0, gy - b[1]);
  shadow(b[0], gy, 9, Math.max(0.15, 1 - hgt / 260));
  for (let k = 5; k >= 1; k--) { const p = ballAt(t - k * 0.012); if (!p) continue; ctx.fillStyle = `rgba(255,252,240,${0.09 * (6 - k)})`; ctx.beginPath(); ctx.arc(p[0], p[1], 4.2 * p[2], 0, 7); ctx.fill(); }
  const r = 5 * b[2], g = ctx.createRadialGradient(b[0] - r * .35, b[1] - r * .35, r * .2, b[0], b[1], r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d9d2c2');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b[0], b[1], r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(70,45,20,.75)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = '#d0453a'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(b[0] - r * 1.1, b[1], r * 0.8, -0.7, 0.7); ctx.stroke(); ctx.beginPath(); ctx.arc(b[0] + r * 1.1, b[1], r * 0.8, Math.PI - 0.7, Math.PI + 0.7); ctx.stroke();
}
function burst(x, y, s, dur, big) {
  if (s < 0 || s > dur) return; const u = s / dur;
  ctx.save(); ctx.globalAlpha = 1 - u; ctx.strokeStyle = '#fff6d6'; ctx.lineWidth = (big ? 3 : 2) * (1 - u) + 1; ctx.lineCap = 'round';
  const n = big ? 9 : 6, R0 = big ? 8 : 6, R1 = big ? 16 : 11, G = big ? 34 : 16;
  for (let k = 0; k < n; k++) { const a = k * (360 / n) * D + 0.3, r0 = R0 + G * 0.5 * u, r1 = R1 + G * u; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.stroke(); }
  if (big) { ctx.beginPath(); ctx.arc(x, y, 6 + 30 * u, 0, 7); ctx.stroke(); }
  ctx.restore();
}
function dust(x, y, s) {
  if (s < 0 || s > 0.45) return; const u = s / 0.45;
  ctx.save(); ctx.globalAlpha = 0.45 * (1 - u); ctx.fillStyle = '#d8b98a';
  for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.arc(x + k * (6 + 14 * u), y - 3 - 6 * u * Math.abs(Math.cos(k)), 3 + 4 * u, 0, 7); ctx.fill(); }
  ctx.restore();
}
function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#2b2418'; ctx.fillRect(0, 0, cv.width, cv.height);
  const shk = !sc.catchPitch && t > T_HIT && t < T_HIT + 0.2 ? (1 - (t - T_HIT) / 0.2) * 3 : 0;
  ctx.setTransform(DPR * S, 0, 0, DPR * S, DPR * (OX + shk * Math.sin(t * 190)), DPR * (OY + shk * Math.cos(t * 230)));
  if (IMG.bg) ctx.drawImage(IMG.bg, 0, 0, SW, SH);
  drawUmpire(t); drawCatcher(t); drawUmpireHand(t); drawPitcher(t); drawBatter(t);
  drawBall(t);
  const q = pts();
  if (sc.catchPitch) { burst(q.arr[0], q.arr[1], t - T_ARR, 0.16, false); burst(q.back[0], q.back[1], t - T_BACK, 0.12, false); }
  else burst(q.arr[0], q.arr[1], t - T_HIT, 0.22, true);
  if (sc.dust) for (const [dt, fx] of sc.dust) dust(B.x - fx * K, B.y, t - dt);
}

/* ---------- 재생 ---------- */
let speed = 1, clock = 0, last = null, paused = false, lock = null, idx = 0;
const snd = {}; let unlocked = false;
function sfx(n, v) { if (!unlocked) return; try { const a = snd[n] || (snd[n] = new Audio('../../assets/sfx/' + n + '.mp3')); a.volume = v; a.currentTime = 0; a.play().catch(() => {}); } catch (e) {} }
const $ = id => document.getElementById(id);
function setScene(k) { sc = SC[k]; PTS = null; clock = 0; document.querySelectorAll('#scn button').forEach(b => b.classList.toggle('cur', b.dataset.s === k)); }
function frame(now) {
  if (last == null) last = now;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!paused && !document.body.classList.contains('three')) {
    const prev = clock; clock += dt * speed;
    for (const [tt, n, v] of sc.sfx) if (prev < tt && clock >= tt) sfx(n, v);
    if (clock > sc.end + 0.6) { if (lock) clock = 0; else { idx = (idx + 1) % ORDER.length; setScene(ORDER[idx]); } }
    render(Math.min(clock, sc.end));
  }
  requestAnimationFrame(frame);
}
let left = NAMES.length;
for (const n of NAMES) { const im = new Image(); im.onload = im.onerror = () => { if (--left === 0) { setScene(ORDER[0]); render(0); requestAnimationFrame(frame); } }; im.src = R + n + '.webp?v=2'; IMG[n] = im; }
document.querySelectorAll('#scn button').forEach(b => b.onclick = () => { unlocked = true; lock = b.dataset.s; idx = ORDER.indexOf(lock); setScene(lock); });
$('bAgain').onclick = () => { unlocked = true; clock = 0; };
$('bSlow').onclick = () => { unlocked = true; speed = speed === 1 ? 0.25 : 1; $('bSlow').classList.toggle('on', speed !== 1); $('bSlow').textContent = speed === 1 ? '느리게' : '보통 속도'; };
$('bCmp').onclick = () => {
  const on = document.body.classList.toggle('three');
  if (on && !$('cmp').firstChild) { const f = document.createElement('iframe'); f.src = 'atbat.html?auto'; $('cmp').appendChild(f); }
  $('bCmp').textContent = on ? '그림으로 보기' : '지금 3D로 보기';
  if (!on) clock = 0;
};
/* 점검용 */
window.__seek = (t, k) => { paused = true; if (k) { lock = k; setScene(k); } render(t); };
window.__ready = () => left === 0;
window.__probe = t => {
  const out = { pHand: pW(t, sc.pHand), pGlove: pW(t, sc.pGlove), bHand: mW(B, K, t, sc.bHand), bTip: batTip(t, 0.82), cMitt: mW(C, KC, t, sc.cMitt), cHand: mW(C, KC, t, sc.cHand), uHand: mW(U, KU, t, sc.uHandA), ball: ballAt(t) };
  for (const [k, tr, root, kk] of [['pTorso', sc.pTorso, P, K], ['bTorso', sc.bTorso, B, -K], ['cTorso', sc.cTorso, C, -KC], ['uTorso', sc.uTorso, U, -KU]]) { const v = tr(t); out[k] = [root.x + v[0] * kk, root.y + v[1] * Math.abs(kk)]; }
  return out;
};
window.__pts = () => { const q = pts(); return q; };
})();
