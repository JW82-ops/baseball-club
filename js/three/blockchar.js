// 블록 인물 공용 모듈 — 선수·감독·캐스터·해설·관중을 같은 몸 틀로 만들어요 (시안끼리 공유)
import * as THREE from '../../lib/three/three.module.min.js';

const M = (c) => new THREE.MeshLambertMaterial({ color: c });
function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}
// ───────── 도트 텍스처 ─────────
export function cv(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const px = (g, x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const FONT = {
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'], G: ['111', '100', '101', '101', '111'],
};
export function glyph(g, ch, x, y, c, s = 1) {
  FONT[ch].forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') px(g, x + i * s, y + j * s, c, s, s); }));
}

// 얼굴 9×9: 표정별로 그려서 바꿔 끼워요
function drawFace(g, s, ex) {
  px(g, 0, 0, s.skin, 9, 9);
  px(g, 0, 0, s.hair, 9, 2);                      // 앞머리
  if (s.bang) px(g, 0, 2, s.hair, s.bang, 1);    // 옆가르마
  const dk = '#1b1b2e', br = s.brow || s.hair;
  // 눈썹
  if (ex === 'sad' || ex === 'sadtalk') { px(g, 2, 2, br); px(g, 1, 3, br); px(g, 6, 2, br); px(g, 7, 3, br); }
  else if (ex === 'cheer' || ex === 'cheertalk') { px(g, 1, 2, br, 2, 1); px(g, 6, 2, br, 2, 1); }
  else { px(g, 1, 3, br, 2, 1); px(g, 6, 3, br, 2, 1); }
  // 눈
  if (ex === 'blink') { px(g, 1, 4, dk, 2, 1); px(g, 6, 4, dk, 2, 1); }
  else if (ex === 'cheer' || ex === 'cheertalk') { px(g, 1, 5, dk); px(g, 2, 4, dk); px(g, 3, 5, dk); px(g, 5, 5, dk); px(g, 6, 4, dk); px(g, 7, 5, dk); }
  else if (ex === 'sad' || ex === 'sadtalk') { px(g, 2, 5, dk); px(g, 6, 5, dk); }
  else { px(g, 2, 4, dk, 1, 2); px(g, 6, 4, dk, 1, 2); px(g, 2, 4, '#ffffff'); px(g, 6, 4, '#ffffff'); }
  if (s.glasses) {
    const f = s.glasses;
    px(g, 1, 3, f, 3, 1); px(g, 5, 3, f, 3, 1); px(g, 4, 3, f); px(g, 0, 3, f); px(g, 8, 3, f); // 반테 안경
  }
  // 볼터치
  px(g, 0, 6, s.blush || '#f29b8a'); px(g, 8, 6, s.blush || '#f29b8a');
  // 수염
  if (s.mustache) px(g, 2, 6, s.mustache, 5, 1);
  if (s.beard) { px(g, 0, 7, s.beard, 1, 2); px(g, 8, 7, s.beard, 1, 2); px(g, 1, 8, s.beard, 7, 1); }
  const my = s.mustache ? 7 : 6, mo = '#7a2e2a';
  if (ex === 'cheer') { px(g, 3, my, dk, 3, 2); px(g, 4, my + 1, '#e0525a'); }
  else if (ex === 'talk' || ex === 'cheertalk') { px(g, 3, my, dk, 3, 1); px(g, 4, my + 1, '#e0525a'); }
  else if (ex === 'sadtalk') { px(g, 4, my, dk); px(g, 3, my + 1, dk, 3, 1); }
  else if (ex === 'sad') { px(g, 4, my, mo); px(g, 3, my + 1, mo); px(g, 5, my + 1, mo); }
  else { px(g, 3, my, mo); px(g, 4, my + 1 > 8 ? my : my + 1, mo); px(g, 5, my, mo); }
}
const EXPRS = ['normal', 'blink', 'cheer', 'sad', 'talk', 'cheertalk', 'sadtalk'];

// ───────── 인물 만들기 ─────────
// 단위: 1칸 = 1/8, 머리 9칸 · 몸 7칸 · 다리 6칸 → 약 2.5등신
export const U = 1 / 8;
export function makeChar(s) {
  const root = new THREE.Group();
  const rig = new THREE.Group(); rig.scale.setScalar(U); root.add(rig);
  const j = {};
  // 다리
  for (const side of [1, -1]) {
    const hip = new THREE.Group(); hip.position.set(side * 2, 6, 0);
    hip.add(box(4, 4, 4, M(s.pants), 0, -2, 0));
    if (s.socks) hip.add(box(4.05, 1, 4.05, M(s.socks), 0, -4.5, 0));
    hip.add(box(4.2, 2, 5, M(s.shoes), 0, -5, 0.5));
    rig.add(hip); j[side > 0 ? 'legL' : 'legR'] = hip;
  }
  // 몸통 (엉덩이 축)
  const body = new THREE.Group(); body.position.y = 6; rig.add(body); j.body = body;
  const side = M(s.top);
  const front = new THREE.MeshLambertMaterial({ map: cv(16, 14, s.frontTex) });
  const back = new THREE.MeshLambertMaterial({ map: cv(16, 14, s.backTex) });
  body.add(box(8, 7, 4, [side, side, side, side, front, back], 0, 3.5, 0));
  if (s.belt) body.add(box(8.1, 0.8, 4.1, M(s.belt), 0, 0.4, 0));
  // 팔
  for (const sd of [1, -1]) {
    const sh = new THREE.Group(); sh.position.set(sd * 5.5, 6.5, 0);
    const sl = s.sleeve;
    sh.add(box(3, sl, 3, M(s.sleeveColor || s.top), 0, -sl / 2 + 0.5, 0));
    sh.add(box(2.8, 7 - sl, 2.8, M(s.skin), 0, -sl - (7 - sl) / 2 + 0.5, 0));
    const hand = new THREE.Group(); hand.position.y = -6; sh.add(hand);
    body.add(sh); j[sd > 0 ? 'armL' : 'armR'] = sh; j[sd > 0 ? 'handL' : 'handR'] = hand;
  }
  // 머리
  const neck = new THREE.Group(); neck.position.y = 7; body.add(neck); j.head = neck;
  const sideTex = (backRight) => cv(9, 9, (g) => {
    px(g, 0, 0, s.skin, 9, 9); px(g, 0, 0, s.hair, 9, 3);
    if (backRight) px(g, 5, 0, s.hair, 4, 7); else px(g, 0, 0, s.hair, 4, 7);
    px(g, backRight ? 3 : 5, 4, s.ear || s.skin, 1, 2);
  });
  const faces = Object.fromEntries(EXPRS.map((e) => [e, cv(9, 9, (g) => drawFace(g, s, e))]));
  const faceMat = new THREE.MeshLambertMaterial({ map: faces.normal });
  const head = box(9, 9, 9, [
    new THREE.MeshLambertMaterial({ map: sideTex(true) }), new THREE.MeshLambertMaterial({ map: sideTex(false) }),
    M(s.hair), M(s.skin), faceMat,
    new THREE.MeshLambertMaterial({ map: cv(9, 9, (g) => { px(g, 0, 0, s.hair, 9, 7); px(g, 0, 7, s.skin, 9, 2); }) }),
  ], 0, 4.5, 0);
  head.receiveShadow = false; // 모자 그림자가 얼굴을 가리지 않게
  neck.add(head);
  // 모자
  if (s.cap) {
    const capFront = new THREE.MeshLambertMaterial({ map: cv(10, 3, (g) => { px(g, 0, 0, s.cap, 10, 3); if (s.capLogo) glyph(g, 'G', 4, -1, s.capLogo, 1); }) });
    const cm = M(s.cap);
    neck.add(box(9.6, 3, 9.6, [cm, cm, cm, cm, capFront, cm], 0, 8.4, 0));
    neck.add(box(9, 0.8, 4, M(s.bill || s.cap), 0, 7.2, 6.3));
  }
  // 헤드셋
  if (s.headset) {
    const hm = M('#22252e');
    neck.add(box(10.2, 1, 1.4, hm, 0, 9.4, 0));
    neck.add(box(1, 5, 1.4, hm, 4.9, 7, 0)); neck.add(box(1, 5, 1.4, hm, -4.9, 7, 0));
    neck.add(box(1.4, 3.4, 3.4, hm, 5, 4.4, 0)); neck.add(box(1.4, 3.4, 3.4, hm, -5, 4.4, 0));
    neck.add(box(0.7, 0.7, 4.8, hm, -5.1, 2.6, 2.6));
    neck.add(box(1.4, 1.4, 1.4, M('#e8452c'), -4.4, 2.4, 5));
  }
  // 손에 드는 것
  const items = {};
  const glove = new THREE.Group(); glove.add(box(4, 4, 2.4, M('#8b5a2b'), 0, -0.6, 0.6)); glove.add(box(1.2, 2.2, 2.4, M('#a8743e'), 2.4, 0.2, 0.6));
  if (s.glove) { j.handL.add(glove); items.glove = glove; }
  const bat = new THREE.Group();
  bat.add(box(1.1, 4, 1.1, M('#3b2a1a'), 0, 1.5, 0)); bat.add(box(1.7, 10, 1.7, M('#d8b27a'), 0, 8.5, 0));
  bat.rotation.x = -0.4; bat.position.z = 0.5; bat.visible = false; j.handR.add(bat); items.bat = bat;
  const ball = box(1.6, 1.6, 1.6, M('#fbfbf5'), 0, -0.6, 1.4); ball.visible = false; j.handR.add(ball); items.ball = ball;
  if (s.clipboard) {
    const cb = new THREE.Group(); cb.add(box(4.4, 5.6, 0.6, M('#b98b55'), 0, 0, 0)); cb.add(box(3.6, 4.4, 0.62, M('#fbf8ee'), 0, -0.3, 0.05));
    cb.position.set(-0.5, -0.5, 2); cb.rotation.x = -0.9; j.handL.add(cb); items.clip = cb;
  }
  root.userData = { s, j, faces, faceMat, items, expr: 'normal' };
  return root;
}
export function setExpr(c, e) { const u = c.userData; if (u.expr === e) return; u.expr = e; u.faceMat.map = u.faces[e]; u.faceMat.needsUpdate = true; }


// ───────── 기본 인물 ─────────
export const NAVY = '#1d2b53', GOLD = '#ffc531', WHITE = '#f6f6f2';
const SUIT = '#3a3f4b';
export const SPECS = {
  player: {
    skin: '#f2c49b', hair: '#2a1d16', bang: 3,
    cap: NAVY, bill: NAVY, capLogo: GOLD,
    top: WHITE, sleeve: 3, sleeveColor: NAVY, pants: WHITE, socks: NAVY, shoes: '#1e1e26', belt: NAVY,
    glove: true,
    frontTex: (g) => { px(g, 0, 0, WHITE, 16, 14); px(g, 6, 0, NAVY, 4, 1); px(g, 7, 1, NAVY, 2, 1); px(g, 8, 2, NAVY, 1, 12); glyph(g, 'G', 3, 3, NAVY, 1); px(g, 3, 3, GOLD); },
    backTex: (g) => { px(g, 0, 0, WHITE, 16, 14); px(g, 5, 0, NAVY, 6, 1); glyph(g, 1, 1, 3, NAVY, 2); glyph(g, 7, 9, 3, NAVY, 2); },
  },
  manager: {
    skin: '#e8b48a', hair: '#9a9aa3', brow: '#6d6d76', mustache: '#8c8c95',
    cap: NAVY, bill: NAVY, capLogo: GOLD,
    top: NAVY, sleeve: 6, pants: '#5d6272', shoes: '#15151b', clipboard: true,
    frontTex: (g) => { px(g, 0, 0, NAVY, 16, 14); px(g, 7, 0, GOLD, 2, 14); px(g, 6, 0, '#2c3c6e', 4, 2); glyph(g, 'G', 11, 3, GOLD, 1); px(g, 0, 12, '#2c3c6e', 16, 2); },
    backTex: (g) => { px(g, 0, 0, NAVY, 16, 14); px(g, 3, 3, GOLD, 10, 1); glyph(g, 8, 4, 6, GOLD, 1); glyph(g, 8, 9, 6, GOLD, 1); px(g, 0, 12, '#2c3c6e', 16, 2); },
  },
  caster: {
    skin: '#f5cfaa', hair: '#15121a', bang: 5, glasses: '#3b4152', headset: true,
    top: SUIT, sleeve: 6, pants: SUIT, shoes: '#111114',
    frontTex: (g) => { px(g, 0, 0, SUIT, 16, 14); px(g, 5, 0, '#ffffff', 6, 6); px(g, 6, 6, '#ffffff', 4, 2); px(g, 7, 1, '#d23a3a', 2, 8); px(g, 7, 9, '#a92c2c', 2, 2); px(g, 2, 3, '#ffd23f', 2, 1); },
    backTex: (g) => { px(g, 0, 0, SUIT, 16, 14); px(g, 6, 0, '#ffffff', 4, 1); },
  },
  // 해설위원: 왕년의 4번 타자, 짧은 머리·턱수염, 남색 콤비 재킷
  analyst: {
    skin: '#d9a273', hair: '#3a2a1c', beard: '#3a2a1c', headset: true,
    top: '#2f4a7a', sleeve: 6, pants: '#6b5d4f', shoes: '#1d1712',
    frontTex: (g) => { px(g, 0, 0, '#2f4a7a', 16, 14); px(g, 5, 0, '#e9e4d6', 6, 7); px(g, 7, 0, '#c9c2ae', 2, 7); px(g, 12, 3, '#ffd23f', 2, 1); },
    backTex: (g) => { px(g, 0, 0, '#2f4a7a', 16, 14); px(g, 6, 0, '#e9e4d6', 4, 1); },
  },
};

// ───────── 동작 ─────────
const JOINTS = ['rootY', 'bodyX', 'bodyY', 'bodyZ', 'headX', 'headY', 'armLx', 'armLz', 'armRx', 'armRz', 'legLx', 'legRx'];
const ZERO = Object.fromEntries(JOINTS.map((k) => [k, 0]));
const ss = (x) => x * x * (3 - 2 * x);
function keyed(keys, t) { // keys: [[시간, 자세], …] 한 바퀴 반복
  const T = keys.at(-1)[0]; t %= T;
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, a] = keys[i], [t1, b] = keys[i + 1];
    if (t >= t0 && t <= t1) {
      const f = ss((t - t0) / (t1 - t0) || 0), o = {};
      for (const k of JOINTS) o[k] = (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * f;
      return o;
    }
  }
  return { ...ZERO };
}
const PITCH = [
  [0, {}], [0.5, { armLx: -0.7, armRx: -0.7, armLz: -0.5, armRz: 0.5, bodyY: 0.2 }],
  [0.95, { legLx: -1.5, bodyY: 0.7, bodyX: -0.12, armLx: -0.7, armRx: -0.7, armLz: -0.5, armRz: 0.5, headY: -0.6 }],
  [1.25, { legLx: -0.7, bodyY: 0.5, bodyX: -0.15, armLx: -1.2, armRx: 1.3, armRz: -0.3, headY: -0.4 }],
  [1.42, { legLx: -0.5, legRx: 0.4, bodyY: -0.5, bodyX: 0.38, armLx: 0.4, armRx: -2.7, armRz: 0.2 }],
  [1.65, { legLx: -0.3, legRx: 0.6, bodyY: -0.7, bodyX: 0.42, armLx: 0.6, armRx: -0.6, armRz: 0.6 }],
  [2.3, {}], [2.7, {}],
];
const SWING = [
  [0, { armLx: -1.0, armRx: -1.0, armLz: -0.55, armRz: 0.55, bodyY: 0.55, headY: -0.5, legLx: -0.2 }],
  [0.55, { armLx: -1.0, armRx: -1.0, armLz: -0.55, armRz: 0.55, bodyY: 0.85, headY: -0.8, legLx: -0.5 }],
  [0.72, { armLx: -1.5, armRx: -1.5, armLz: -0.4, armRz: 0.4, bodyY: -0.6, headY: 0.2, legLx: 0.1 }],
  [0.9, { armLx: -2.2, armRx: -2.0, armLz: 0.3, armRz: 0.6, bodyY: -1.3, headY: 0.7, bodyX: -0.1 }],
  [1.3, { armLx: -2.2, armRx: -2.0, armLz: 0.3, armRz: 0.6, bodyY: -1.3, headY: 0.7, bodyX: -0.1 }],
];
export function pose(kind, t, who) {
  const p = { ...ZERO };
  if (kind === 'idle') {
    const b = Math.sin(t * 2.2 + who) ;
    p.rootY = 0; p.bodyX = b * 0.02; p.armLz = 0.06 + b * 0.03; p.armRz = -0.06 - b * 0.03; p.headY = Math.sin(t * 0.7 + who * 2) * 0.25;
  } else if (kind === 'walk') {
    const w = Math.sin(t * 8);
    p.legLx = w * 0.75; p.legRx = -w * 0.75; p.armLx = -w * 0.7; p.armRx = w * 0.7; p.rootY = Math.abs(Math.cos(t * 8)) * 0.7; p.bodyY = w * 0.08;
  } else if (kind === 'cheer') {
    const h = Math.abs(Math.sin(t * 6.5));
    p.rootY = h * 5; p.armLx = -2.75 + Math.sin(t * 13) * 0.15; p.armRx = -2.75 - Math.sin(t * 13) * 0.15; p.armLz = 0.35; p.armRz = -0.35;
    p.legLx = -h * 0.5; p.legRx = -h * 0.5; p.headX = -0.15;
  } else if (kind === 'pump') {
    const f = Math.max(0, Math.sin(t * 7));
    p.armRx = -2.2 - f * 0.6; p.armRz = -0.25; p.armLx = -0.3; p.armLz = 0.15; p.rootY = f * 1.5; p.headX = -0.2; p.bodyZ = 0.05;
  } else if (kind === 'sad') {
    p.headX = 0.3; p.bodyX = 0.14; p.armLz = -0.12; p.armRz = 0.12; p.armLx = 0.12; p.armRx = 0.12; p.headY = Math.sin(t * 1.4 + who) * 0.25; p.rootY = -0.2;
  } else if (kind === 'facepalm') {
    p.headX = 0.35; p.bodyX = 0.12; p.armRx = -1.9; p.armRz = 0.7; p.headY = Math.sin(t * 2) * 0.15;
  } else if (kind === 'cross') {
    p.armLx = -1.2; p.armRx = -1.2; p.armLz = -1.15; p.armRz = 1.15; p.headY = Math.sin(t * 0.9) * 0.2; p.bodyX = -0.04;
  } else if (kind === 'talk') {
    p.armRx = -0.9 + Math.sin(t * 5) * 0.35; p.armRz = 0.3; p.armLz = 0.05; p.headX = Math.sin(t * 4.2) * 0.07; p.headY = Math.sin(t * 1.3) * 0.3;
  } else if (kind === 'talkhype') {
    p.armRx = -2.4 + Math.sin(t * 9) * 0.3; p.armLx = -1.4 + Math.sin(t * 9 + 1) * 0.3; p.armLz = 0.4; p.armRz = -0.4; p.rootY = Math.abs(Math.sin(t * 9)) * 1.2; p.headX = -0.15;
  } else if (kind === 'pitch') Object.assign(p, keyed(PITCH, t));
  else if (kind === 'swing') Object.assign(p, keyed(SWING, Math.min(t, 1.29)));
  return p;
}
export function apply(c, p, dt) {
  const j = c.userData.j, k = 1 - Math.exp(-dt * 16), cur = c.userData.cur || (c.userData.cur = { ...ZERO });
  for (const key of JOINTS) cur[key] += (p[key] - cur[key]) * k;
  j.body.rotation.set(cur.bodyX, cur.bodyY, cur.bodyZ);
  j.head.rotation.set(cur.headX, cur.headY, 0);
  j.armL.rotation.set(cur.armLx, 0, cur.armLz); j.armR.rotation.set(cur.armRx, 0, cur.armRz);
  j.legL.rotation.x = cur.legLx; j.legR.rotation.x = cur.legRx;
  c.children[0].position.y = cur.rootY * U;
}

