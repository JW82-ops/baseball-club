// 새 캐릭터(2안 레트로 볼파크 + 큰 머리 체형) — 시제품용 임시 모델
// blockchar.js와 같은 뼈대 이름(j.body/head/armL/armR/legL/legR/handL/handR)과 userData를 써서
// stadium.js의 pose()/apply()/setExpr()가 그대로 움직여요. 나중에 3D 생성 모델(뼈대 있는 GLB)로 바꿔 끼울 자리.
// 호출: proto/renewal/index.html (사무실 비서, 그리고 createStadium(root, { makeChar }) 로 경기 선수)
// 단위: blockchar와 같이 1칸 = 1/8 (apply가 children[0].position.y = rootY * U 로 씀)
import * as THREE from '../../lib/three/three.module.min.js';

export const U = 1 / 8;
const EXPRS = ['normal', 'blink', 'cheer', 'sad', 'talk', 'cheertalk', 'sadtalk', 'wink'];

// 4단 툰 음영 (매트한 장난감 느낌)
const grad = (() => {
  const c = document.createElement('canvas'); c.width = 4; c.height = 1; const g = c.getContext('2d');
  ['#9a9a9a', '#c8c8c8', '#ececec', '#ffffff'].forEach((col, i) => { g.fillStyle = col; g.fillRect(i, 0, 1, 1); });
  const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.NearestFilter; return t;
})();
const matCache = new Map();
const M = (col) => { const k = String(col); if (!matCache.has(k)) matCache.set(k, new THREE.MeshToonMaterial({ color: new THREE.Color(col), gradientMap: grad })); return matCache.get(k); };
const INK = new THREE.MeshBasicMaterial({ color: 0x1f2c4a, side: THREE.BackSide });

function part(geo, mat, x, y, z, parent, { ol = 0.06, s = null, rx = 0, ry = 0, rz = 0, shadow = true } = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); if (s) m.scale.set(...s);
  m.castShadow = shadow; parent.add(m);
  if (ol) { const o = new THREE.Mesh(geo, INK); o.scale.setScalar(1 + ol); m.add(o); }
  return m;
}
const SPH = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h);
const CAP = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 12);

// 얼굴: 작은 눈 + 굵은 눈썹 + 옆으로 넓은 입 + 동그란 볼터치 (우리 얼굴, 특정 캐릭터 복제 아님)
function face(skin, e, sleepy) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = skin; g.fillRect(0, 0, 512, 256);
  const cx = 128, cy = 132, ink = '#231a1a';
  g.fillStyle = 'rgba(232,90,80,.55)';
  for (const ex of [cx - 62, cx + 62]) { g.beginPath(); g.ellipse(ex, cy + 26, 17, 12, 0, 0, 7); g.fill(); }
  const happy = e.startsWith('cheer'), sad = e.startsWith('sad'), talk = e.endsWith('talk');
  g.strokeStyle = ink; g.lineCap = 'round'; g.lineWidth = 9;
  for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(cx + sd * 50, cy - 40 + (sad ? -6 : 0)); g.lineTo(cx + sd * 18, cy - 42 + (sad ? 6 : 0)); g.stroke(); }
  g.lineWidth = 7;
  for (const sd of [-1, 1]) {
    const ex = cx + sd * 34, ey = cy - 14;
    if (e === 'blink' || happy || (e === 'wink' && sd > 0)) { g.beginPath(); if (happy) g.arc(ex, ey + 6, 11, Math.PI * 1.1, Math.PI * 1.9); else { g.moveTo(ex - 11, ey + 2); g.lineTo(ex + 11, ey + 2); } g.stroke(); continue; }
    g.fillStyle = ink; g.beginPath(); g.ellipse(ex, ey + 2, 7, sleepy ? 6 : 9, 0, 0, 7); g.fill();
    if (sleepy) { g.fillStyle = skin; g.fillRect(ex - 12, ey - 14, 24, 12); g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.moveTo(ex - 12, ey - 2); g.lineTo(ex + 12, ey - 2); g.stroke(); g.lineWidth = 7; }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 2, ey - 1, 2.4, 0, 7); g.fill();
  }
  const mw = 46;
  g.fillStyle = '#b8323a'; g.strokeStyle = ink; g.lineWidth = 5;
  g.beginPath();
  if (talk || happy) { const open = talk ? 26 : 30; g.moveTo(cx - mw, cy + 18); g.quadraticCurveTo(cx, cy + 18 + open * 1.9, cx + mw, cy + 18); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(cx - mw * 0.55, cy + 19, mw * 1.1, 6); }
  else if (sad) { g.moveTo(cx - mw * 0.7, cy + 32); g.quadraticCurveTo(cx, cy + 14, cx + mw * 0.7, cy + 32); g.stroke(); }
  else { g.moveTo(cx - mw, cy + 18); g.quadraticCurveTo(cx, cy + 44, cx + mw, cy + 18); g.quadraticCurveTo(cx, cy + 28, cx - mw, cy + 18); g.fill(); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// s: stadium teamSpec 또는 직접 만든 스펙 {top, pants, cap, socks, belt, skin, hair, shoes, chest, stripe}
// role: 'batter' | 'pitcher' | 'catcher' | 'fielder' | 'runner' | 'umpire' | 'secretary'
export function makeChibi(s = {}, role = 'fielder') {
  const skin = s.skin || '#f3c9a2', hair = s.hair || '#2a1f1d';
  const top = s.top || '#f2e6cc', pants = s.pants || '#f2e6cc', cap = s.cap || '#1f2c4a';
  const shoes = s.shoes || (role === 'secretary' ? '#b8323a' : '#1f2c4a');
  const isSec = role === 'secretary', isUmp = role === 'umpire';
  const root = new THREE.Group();
  const rig = new THREE.Group(); rig.scale.setScalar(U); root.add(rig);
  const j = {};
  // 다리 (짧고 통통)
  for (const side of [1, -1]) {
    const hip = new THREE.Group(); hip.position.set(side * 1.7, 4.2, 0);
    part(CAP(1.5, 1.2), M(isSec ? skin : pants), 0, -1.6, 0, hip);
    if (!isSec && s.socks) part(new THREE.CylinderGeometry(1.42, 1.42, 1.4, 14), M(s.socks), 0, -2.6, 0, hip, { ol: 0.04 });
    part(SPH(1.9), M(shoes), 0, -3.6, 0.8, hip, { s: [1, 0.62, 1.45] });
    rig.add(hip); j[side > 0 ? 'legL' : 'legR'] = hip;
  }
  // 몸통
  const body = new THREE.Group(); body.position.y = 4.2; rig.add(body); j.body = body;
  const torso = new THREE.LatheGeometry([[0.01, 0], [3.4, 0], [3.7, 2.2], [3.6, 4.6], [2.4, 6], [0.01, 6.1]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
  part(torso, M(top), 0, 0, 0, body, { s: [1, 1, 0.8], ol: 0.04 });
  if (isSec) part(new THREE.CylinderGeometry(3.3, 4.6, 2.8, 24, 1, true), M(s.skirt || '#1f2c4a'), 0, -0.2, 0, body, { s: [1, 1, 0.82], ol: 0.03 });
  if (s.belt && !isSec) part(new THREE.CylinderGeometry(3.45, 3.45, 0.7, 24), M(s.belt), 0, 0.6, 0, body, { s: [1, 1, 0.8], ol: 0.02 });
  if (s.stripe) part(new THREE.CylinderGeometry(3.66, 3.66, 0.8, 24), M(s.stripe), 0, 3.2, 0, body, { s: [1, 1, 0.8], ol: 0 });
  if (s.chest) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = s.chestColor || '#b8323a'; g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.fillText(s.chest, 64, 50);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
    pl.position.set(0, 3.6, 2.95); body.add(pl);
  }
  // 팔 + 큰 장갑 손
  for (const sd of [1, -1]) {
    const sh = new THREE.Group(); sh.position.set(sd * 3.6, 5.0, 0);
    part(CAP(1.15, 2.2), M(s.sleeveColor || top), 0, -1.8, 0, sh);
    const hand = new THREE.Group(); hand.position.y = -4.2; sh.add(hand);
    part(SPH(1.65), M(skin), 0, 0, 0, hand, { s: [1, 1.05, 0.9] });
    part(SPH(0.7, 12, 8), M(skin), -sd * 1.1, 0.5, 0.6, hand, { ol: 0.04 });
    body.add(sh); j[sd > 0 ? 'armL' : 'armR'] = sh; j[sd > 0 ? 'handL' : 'handR'] = hand;
  }
  // 머리 (몸보다 큰 둥근 머리 + 옆으로 나온 큰 귀)
  const neck = new THREE.Group(); neck.position.y = 6.0; body.add(neck); j.head = neck;
  const faces = Object.fromEntries(EXPRS.map((e) => [e, face(skin, e, !!s.sleepy)]));
  const faceMat = new THREE.MeshToonMaterial({ map: faces.normal, gradientMap: grad });
  const HR = 5.6;
  part(SPH(HR, 36, 24), faceMat, 0, HR, 0, neck, { s: [1.06, 0.96, 1], ol: 0.035 });
  for (const sd of [1, -1]) part(SPH(1.7), M(skin), sd * HR * 1.08, HR - 0.4, -0.2, neck, { s: [0.55, 1, 0.8] });
  if (isSec) {
    part(SPH(HR * 1.08, 32, 20), M(hair), 0, HR + 0.6, -0.9, neck, { s: [1.06, 0.98, 0.96] });
    for (const [x, rz] of [[-2.6, 0.35], [0, 0], [2.6, -0.35]]) part(SPH(2.5, 16, 10), M(hair), x, HR + 3.3, 3.6, neck, { s: [1.3, 0.62, 0.55], rz });
    for (const sd of [1, -1]) part(SPH(2.6, 16, 12), M(hair), sd * 4.8, HR - 2.2, -0.4, neck, { s: [0.62, 1.25, 0.9] });
    const hm = M('#1f2c4a');
    part(new THREE.TorusGeometry(HR * 1.12, 0.45, 8, 32, Math.PI), hm, 0, HR + 0.4, 0, neck, { ol: 0 });
    for (const sd of [1, -1]) part(new THREE.CylinderGeometry(1.5, 1.5, 1.0, 16), hm, sd * HR * 1.22, HR - 0.6, 0, neck, { rz: Math.PI / 2 });
    part(CAP(0.25, 3.4), hm, -HR * 0.95, HR - 2.6, 2.2, neck, { rx: 1.2, ol: 0 });
    part(SPH(0.5, 10, 8), M('#b8323a'), -HR * 0.62, HR - 3.4, 3.7, neck, { ol: 0 });
  } else if (isUmp) {
    part(new THREE.SphereGeometry(HR * 1.04, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M('#2b2f38'), 0, HR + 0.8, 0, neck, { s: [1.05, 0.8, 1] });
  } else {
    part(new THREE.SphereGeometry(HR * 1.06, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), M(cap), 0, HR + 0.9, -0.1, neck, { s: [1.06, 0.95, 1], rx: -0.06 });
    part(new THREE.CylinderGeometry(3.8, 3.8, 0.4, 24), M(s.bill || cap), 0, HR + 1.4, HR * 0.95, neck, { s: [1, 1, 0.72], rx: 0.12 });
    const lg = document.createElement('canvas'); lg.width = 64; lg.height = 64; const g = lg.getContext('2d');
    g.fillStyle = '#f2e6cc'; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.arc(32 + Math.cos(a) * 13, 32 + Math.sin(a) * 13, 11, 0, 7); g.fill(); }
    g.fillStyle = '#b8323a'; g.beginPath(); g.arc(32, 32, 7, 0, 7); g.fill();
    const lt = new THREE.CanvasTexture(lg); lt.colorSpace = THREE.SRGBColorSpace;
    const logo = new THREE.Mesh(new THREE.CircleGeometry(1.7, 20), new THREE.MeshBasicMaterial({ map: lt, transparent: true }));
    logo.position.set(0, HR + 4.2, HR * 0.86); logo.rotation.x = -0.5; neck.add(logo);
  }
  // 손에 드는 것
  const items = {};
  if (role === 'fielder' || role === 'pitcher' || role === 'catcher') {
    const glove = new THREE.Group(); part(SPH(2.0), M('#8b5a2b'), 0, 0, 0.6, glove, { s: [1, 1.1, 0.7] });
    j.handL.add(glove); items.glove = glove;
  }
  if (role === 'batter') {
    const bat = new THREE.Group();
    part(new THREE.CylinderGeometry(0.35, 0.3, 3, 10), M('#3b2a1a'), 0, 1.5, 0, bat, { ol: 0.08 });
    part(new THREE.CylinderGeometry(0.85, 0.4, 9, 12), M('#d8b27a'), 0, 7.5, 0, bat, { ol: 0.05 });
    bat.rotation.set(-0.6, 0, 0.3); j.handR.add(bat); items.bat = bat;
  }
  root.userData = { s, j, faces, faceMat, items, expr: 'normal', role };
  return root;
}
