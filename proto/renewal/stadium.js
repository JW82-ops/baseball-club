// 시설 2.5D — 그림 배경 위를 돌아다니는 둥근 3D 캐릭터 층 (시험 화면 전용)
// 호출: proto/renewal/stadium.html → createLife(host, { onSpark, onPing })
// 반환: { setScene(spec), setNight(bool), hitAt(x, y), dispose() }
// spec = { diamond: { home, first, second, third } | null, floor: [y0, k0, y1, k1] | null, cast: [...], lines: {...} }
//   diamond: 그림 % 좌표의 네 베이스 자리 → 땅 위 자리를 다이아몬드 좌표(u: 1루 방향, v: 3루 방향, 홈=0,0 · 1루=1,0 · 2루=1,1 · 3루=0,1)로 찍어요.
//   floor: 실내처럼 베이스가 없는 그림은 바닥 높이(y %)에 따라 캐릭터 크기 k 를 정해요.
//   size: 실내 방은 가구에 맞춘 키 [기준 y%, 키 %, 눈높이 y%] — 있으면 floor 대신 써요.
//   cast: 캐릭터 한 명({ act, at | path, field, k, look, prop, say }) 또는 묶음 연습({ drill: 'catch'|'bp'|'fungo'|'line', ... })
// 좌표: 판(844×390)에 그림이 가로로 꽉 차고 위아래는 40% 지점 기준으로 잘려요.
import * as THREE from '../../lib/three/three.module.min.js';
import { paintLayer, STAFFRIG, PAINT } from './spr.js';
import { hsPick, promiseFace } from './rig.js?v=4';

export const STAGE = { w: 844, h: 390, imgH: 844 * 9 / 16 };
STAGE.top = -(STAGE.imgH - STAGE.h) * 0.4;
export const toStage = (px, py) => [px / 100 * STAGE.w, py / 100 * STAGE.imgH + STAGE.top];

// 네 점 → 네 점 사영 변환
function homography(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [X, Y] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -x * X, -y * X]); b.push(X);
    A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y]); b.push(Y);
  }
  for (let c = 0; c < 8; c++) {
    let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
  }
  const h = b.map((v, i) => v / A[i][i]);
  return (u, v) => { const w = h[6] * u + h[7] * v + 1; return [(h[0] * u + h[1] * v + h[2]) / w, (h[3] * u + h[4] * v + h[5]) / w]; };
}

export const C = { brick: 0xb2423f, navy: 0x24345c, white: 0xf7f3ea, skin: 0xffd9b8, pink: 0xf4a6c0, gold: 0xf2c14e, yellow: 0xffc928, orange: 0xff8a2a, green: 0x3f8e4f, gray: 0x8d93a0, wood: 0xa8743f, mitt: 0x8a5a3a, sky: 0x7cc0e8, teal: 0x2fa39a, black: 0x2a2a2a };
// ───────── 둥근 선수 몸 (경기 화면 atbat.js 와 같은 계열) ─────────
// 큰 둥근 머리 + 작은 알 몸통(윗도리·바지) + 떠 있는 동그란 손·큰 신발. 얼굴은 못생겼는데 귀여운 조합을 사람마다 고정(faceFor).
// 크기를 키울 땐 전체를 같은 비율로(scale) — 몸통만 늘리지 않아요. facility.js 도 이 함수를 같이 써요.
// 얼굴 성격: 대부분은 못생겼는데 귀여운 얼굴(goofy), 일부는 확실히 못생김(ugly)·터프(tough)·귀여움(cute).
const pk = (a, r) => a[r % a.length];
const FT = {
  goofy: { eye: ['eyeSleepy', 'eyeDots', 'eyeWink', 'eyeHalf', 'eyeSurprise', 'eyeTiny', 'eyeDots'], brow: [null, 'browThin', 'browWorried', 'browUni', 'browAngry'], nose: ['noseButton', 'nosePotato', 'noseUp', 'noseLong'], mouth: ['mouthGrin', 'mouthBuck', 'mouthO', 'mouthPout', 'mouthGap', 'mouthLips', 'mouthTongue', 'mouthFlat'] },
  ugly: { eye: ['eyeSleepy', 'eyeDots', 'eyeHalf', 'eyeGoggle', 'eyeTiny'], brow: ['browUni', 'browBushy', 'browWorried', 'browAngry'], nose: ['nosePotato', 'noseLong'], mouth: ['mouthBuck', 'mouthGap', 'mouthLips', 'mouthFrown', 'mouthTongue'] },
  tough: { eye: ['eyeSquint', 'eyeDots', 'eyeHalf'], brow: ['browThick', 'browAngry'], nose: ['nosePotato', 'noseButton', 'noseLong'], mouth: ['mouthFlat', 'mouthFrown', 'mouthGrin'] },
  cute: { eye: ['eyeBig', 'eyeBig', 'eyeWink', 'eyeDots'], brow: [null, 'browThin'], nose: ['noseButton', 'noseUp'], mouth: ['mouthSmile', 'mouthO', 'mouthTongue', 'mouthGrin'] },
};
export const HAIRS = ['part', 'buzz', 'messy', 'bowl', 'curly', 'bald', 'pony', 'slick', 'spike'];
const HAIRC = [0x3a2a1a, 0x1a1414, 0x5a3a1a, 0x7a5030, 0x2a2a30, 0x8d8a86, 0xa8723a, 0x3a2a1a];
const SKINS = [0xffd9b8, 0xffd9b8, 0xf6c9a0, 0xe9b48a, 0xffe3cc, 0xd69d70];
export function faceFor(n) {
  const h = (k) => { let x = (Math.imul(n + 11, 2654435761) ^ Math.imul(k + 3, 2246822519)) >>> 0; x ^= x >>> 16; x = Math.imul(x, 2146121005) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2221713035) >>> 0; x ^= x >>> 16; return x >>> 0; };
  const r = h(0) % 100, type = r < 52 ? 'goofy' : r < 72 ? 'ugly' : r < 86 ? 'tough' : 'cute', T = FT[type];
  return {
    type, eye: pk(T.eye, h(1)), brow: pk(T.brow, h(2)), nose: pk(T.nose, h(3)), mouth: pk(T.mouth, h(4)),
    stache: type === 'tough' ? h(5) % 2 === 0 : type === 'ugly' ? h(5) % 4 === 0 : type === 'goofy' && h(5) % 9 === 0,
    beard: type === 'tough' ? pk(['stubble', 'chin', null], h(7)) : type === 'ugly' && h(7) % 4 === 0 ? 'stubble' : null,
    band: type === 'tough' ? h(8) % 2 === 0 : type === 'goofy' && h(8) % 10 === 0,
    odd: type === 'ugly' ? h(6) % 2 === 0 : type === 'goofy' && h(6) % 4 === 0,
    freck: (type === 'cute' || type === 'goofy') && h(9) % 4 === 0,
    bigEar: (type === 'ugly' && h(10) % 2 === 0) || h(10) % 7 === 0,
    head: type === 'tough' ? 'wide' : type === 'cute' ? 'round' : pk(['round', 'round', 'wide', 'tall'], h(11)),
    hair: pk(HAIRS, h(12)), side: h(13) % 3 === 0, tuft: h(14) % 3 === 0, hairC: pk(HAIRC, h(15)), skin: pk(SKINS, h(16)),
  };
}
// 정해진 얼굴(이름 있는 직원·비서용): faceFor 기본값 위에 원하는 파츠만 덮어써요.
export const mkFace = (o) => ({ type: 'goofy', eye: 'eyeDots', brow: null, nose: 'noseButton', mouth: 'mouthLips', stache: false, beard: null, band: false, odd: false, freck: false, bigEar: false, head: 'round', hair: 'part', side: false, tuft: false, hairC: 0x3a2a1a, skin: C.skin, ...o });
// 비서: 새 게임 때(또는 사무실 설정에서) 여성·남성 중 고른 사람이 사무실 홈·말풍선·방 안내·3D 방에 똑같이 나와요. localStorage 'proto-sec' = 'f' | 'm'
export const SECS = {
  f: { name: '한별', img: 'chp/sec_f', look: { paint: 'sec_f', hat: 'hair', hairS: 'long', clip: 0xd84a5a, hairC: 0x5a3a1a, shirt: C.navy, pants: C.navy, skirt: true, shoe: C.black, face: mkFace({ eye: 'eyeDots', brow: 'browThin', nose: 'noseUp', mouth: 'mouthBuck', freck: true, skin: 0xffe3cc, hairC: 0x5a3a1a }) } },
  m: { name: '민재', img: 'chp/sec_m', look: { paint: 'sec_m', hat: 'hair', hairS: 'slick', hairC: 0x1a1414, shirt: C.navy, pants: 0x2a3048, shoe: C.black, face: mkFace({ eye: 'eyeGoggle', brow: 'browBushy', nose: 'nosePotato', mouth: 'mouthGap', head: 'tall', hairC: 0x1a1414 }) } },
};
// 이름 있는 직원·선수 초상(assets/ui/ch/이름.webp, portraits.html 로 다시 그려요)과 같은 사람의 3D 모습
export const STAFF_LOOKS = {
  keeper: { paint: 'keeper', cap: 0x3f6a4a, shirt: 0x5a7a4a, face: mkFace({ type: 'ugly', eye: 'eyeGoggle', brow: 'browBushy', nose: 'nosePotato', mouth: 'mouthFlat', stache: true, head: 'wide', side: true, hairC: 0x8d8a86, skin: 0xf6c9a0 }) },
  cond: { paint: 'cond', cap: C.teal, shirt: C.teal, face: mkFace({ type: 'cute', eye: 'eyeBig', mouth: 'mouthGrin', freck: true, tuft: true, hairC: 0x7a5030 }) },
  fut: { paint: 'fut', cap: C.green, shirt: 0xe9e4d6, face: mkFace({ type: 'tough', eye: 'eyeSquint', brow: 'browThick', nose: 'nosePotato', mouth: 'mouthFrown', beard: 'stubble', band: true, head: 'wide', side: true, skin: 0xe9b48a }) },
  camp: { paint: 'camp', cap: C.navy, shirt: C.navy, face: mkFace({ eye: 'eyeHalf', brow: 'browAngry', nose: 'noseLong', mouth: 'mouthFlat', stache: true, side: true, hairC: 0x8d8a86 }) },
  pcoach: { paint: 'pcoach', cap: C.navy, shirt: C.navy, face: mkFace({ eye: 'eyeWink', brow: 'browUni', nose: 'nosePotato', mouth: 'mouthTongue', tuft: true, head: 'wide', skin: 0xf6c9a0 }) },
  scout: { paint: 'scout', hat: 'hair', hairS: 'bald', hairC: 0x8d8a86, shirt: 0x3a3f55, face: mkFace({ type: 'ugly', eye: 'eyeGoggle', brow: 'browWorried', nose: 'noseLong', mouth: 'mouthO', stache: true, bigEar: true }) },
  agent: { paint: 'agent', hat: 'hair', hairS: 'slick', hairC: 0x111111, shirt: 0x1c1c28, face: mkFace({ eye: 'eyeHalf', brow: 'browThin', nose: 'noseUp', mouth: 'mouthGrin', beard: 'chin', head: 'tall', hairC: 0x111111 }) },
  clerk: { paint: 'clerk', hat: 'hair', hairS: 'bun', hairC: 0x2a1a10, shirt: 0xe9e4d6, skirt: true, pants: 0x4a4f62, face: mkFace({ eye: 'eyeGoggle', nose: 'nosePotato', mouth: 'mouthPout', odd: false, hairC: 0x2a1a10, skin: 0xffe3cc }) },
  shop: { paint: 'shop', hat: 'hair', hairS: 'curly', hairC: 0xa8723a, shirt: C.pink, face: mkFace({ eye: 'eyeSurprise', brow: 'browWorried', nose: 'noseUp', mouth: 'mouthBuck', bigEar: true, freck: true }) },
  pl1: { cap: C.brick, face: mkFace({ type: 'tough', eye: 'eyeSquint', brow: 'browThick', nose: 'nosePotato', mouth: 'mouthFlat', beard: 'stubble', side: true, head: 'wide', skin: 0xe9b48a }) },
  pl2: { cap: C.brick, face: mkFace({ eye: 'eyeSleepy', brow: 'browThin', nose: 'noseLong', mouth: 'mouthGrin', tuft: true, hairC: 0x1a1414 }) },
  pl3: { cap: C.brick, face: mkFace({ type: 'cute', eye: 'eyeBig', nose: 'noseButton', mouth: 'mouthO', freck: true }) },
  pl4: { cap: C.brick, face: mkFace({ type: 'ugly', eye: 'eyeTiny', brow: 'browUni', nose: 'nosePotato', mouth: 'mouthBuck', bigEar: true, odd: true, head: 'tall' }) },
  pl5: { cap: C.brick, face: mkFace({ eye: 'eyeWink', brow: 'browAngry', nose: 'noseUp', mouth: 'mouthTongue', side: true, skin: 0xd69d70, hairC: 0x1a1414 }) },
  pl6: { cap: C.brick, face: mkFace({ eye: 'eyeSurprise', brow: 'browWorried', nose: 'noseButton', mouth: 'mouthPout', stache: true, tuft: true, hairC: 0x5a3a1a }) },
};
export const secG = () => { try { return localStorage.getItem('proto-sec') === 'm' ? 'm' : 'f'; } catch (e) { return 'f'; } };
export const sec = () => SECS[secG()];
export const hashStr = (t) => { let x = 2166136261; for (let i = 0; i < t.length; i++) x = Math.imul(x ^ t.charCodeAt(i), 16777619); return x >>> 0; };
const CM = {}, CG = {};
const cmat = (c) => CM[c] ||= new THREE.MeshLambertMaterial({ color: c });
const sph = (r, ws = 18, hs = 12) => CG['s' + r + ws] ||= new THREE.SphereGeometry(r, ws, hs);
export function chibi(o = {}) {
  const R = 0.48, root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const sh = new THREE.Mesh(CG.sh ||= new THREE.CircleGeometry(0.5, 20), CM.shadow ||= new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }));
  sh.scale.set(1, 0.36, 1); sh.position.set(0, 0.02, -0.6); root.add(sh);
  const face = o.ears ? null : (o.face || faceFor(o.faceN ?? (Math.random() * 1e6) | 0));
  const skinC = o.skin || (face ? face.skin : C.skin), handC = !o.hand || o.hand === C.skin ? skinC : o.hand;
  const add = (par, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); par.add(m); return m; };
  // 몸통: 윗도리 알 + 바지(또는 치마) 알 (머리 밑으로 조금만 보여요)
  const pantsC = o.pants ?? (o.hat === 'hair' || o.hat === 'hard' ? (o.shirt === C.white ? 0x3a3f55 : 0x4a4f62) : 0xefe7d4);
  if (o.skirt) { const sk = add(body, new THREE.Mesh(CG.skirt ||= new THREE.CylinderGeometry(0.19, 0.27, 0.2, 20), cmat(pantsC)), 0, 0.29, 0); sk.scale.set(1, 1, 0.86); }
  else { const pants = add(body, new THREE.Mesh(sph(1, 20, 14), cmat(pantsC)), 0, 0.31, 0); pants.scale.set(0.215, 0.11, 0.185); }
  const torso = add(body, new THREE.Mesh(sph(1, 20, 14), cmat(o.shirt || C.white)), 0, 0.47, 0); torso.scale.set(0.235, 0.17, 0.2);
  // 손: 동그란 주먹 + 엄지 (몸에 안 붙고 떠 있어요)
  const fist = (sx) => { const m = add(body, new THREE.Mesh(sph(0.085), cmat(handC)), sx * 0.34, 0.46, 0.05); add(m, new THREE.Mesh(sph(0.035, 10, 8), cmat(handC)), -sx * 0.06, 0.02, 0.03).scale.set(0.9, 1.3, 0.9); return m; };
  const hL = fist(-1), hR = fist(1);
  // 발: 큼직한 신발
  const shoe = (sx) => { const m = add(body, new THREE.Mesh(sph(1, 18, 12), cmat(o.shoe || C.navy)), sx * 0.14, 0.09, 0.06); m.scale.set(0.135, 0.09, 0.2); return m; };
  const fL = shoe(-1), fR = shoe(1);
  // 머리 (얼굴형: 동글·넓적·길쭉)
  const head = new THREE.Group(); head.position.y = 0.99; body.add(head);
  if (face && face.head === 'wide') head.scale.set(1.08, 0.95, 1.02); else if (face && face.head === 'tall') head.scale.set(0.95, 1.06, 0.98);
  const skull = add(head, new THREE.Mesh(sph(R, 28, 20), cmat(skinC))); skull.scale.set(1.04, 0.96, 1);
  const on = (yaw, pitch, lift = 0) => { const n = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); return { p: n.clone().multiplyScalar(R + lift).multiply(new THREE.Vector3(1.04, 0.96, 1)), n }; };
  const place = (m, yaw, pitch, lift = 0, roll = 0) => { const { p, n } = on(yaw, pitch, lift); m.position.copy(p); m.lookAt(p.clone().add(n)); m.rotateZ(roll); head.add(m); return m; };
  const disc = (rad, c, sx = 1, sy = 1, depth = 0.35) => { const m = new THREE.Mesh(sph(1, 16, 10), cmat(c)); m.scale.set(rad * sx, rad * sy, rad * depth); return m; };
  const cap = (k, r, len, c) => new THREE.Mesh(CG['cp' + k] ||= new THREE.CapsuleGeometry(r, len, 4, 8), cmat(c));
  const arc = (k, r, t, c) => new THREE.Mesh(CG['ar' + k] ||= new THREE.TorusGeometry(r, t, 6, 16, Math.PI), cmat(c));
  const INK = 0x2a1e1a, WHITE = 0xfaf6ee, LIP = 0x7a2a2a;
  const hc = o.hairC || (face ? face.hairC : 0x3a2a1a);
  if (o.ears) {   // 동물(고양이): 세모 귀 + 점 눈 + 분홍 코
    for (const s of [-1, 1]) add(head, new THREE.Mesh(CG.cone ||= new THREE.ConeGeometry(0.15, 0.26, 10), cmat(skinC)), s * 0.28, R * 0.95, 0);
    for (const s of [-1, 1]) place(disc(R * 0.08, INK, 0.85, 1.1, 0.45), s * 0.32, -0.08);
    place(disc(R * 0.08, 0xf28c8c, 1.2, 0.8, 0.5), 0, -0.3);
  } else {
    const EY = o.hat === 'none' ? -0.05 : -0.17, EX = 0.34, big0 = face.bigEar ? 1.4 : 1;
    for (const s of [-1, 1]) place(disc(R * 0.24 * big0, skinC, 0.75, 1, 0.55), s * 1.55, EY - 0.08, -R * 0.04);   // 귀
    const ck = face.type === 'cute' ? 1.3 : 1;
    for (const s of [-1, 1]) place(disc(R * 0.2 * ck, 0xf28c8c, 1.25, 0.8, 0.2), s * 0.62, -0.4, -R * 0.01);   // 볼
    if (face.freck) for (const s of [-1, 1]) for (const [dy, dx] of [[0, 0], [0.07, 0.08], [-0.05, 0.1]]) place(disc(R * 0.025, 0xa0603a, 1, 1, 0.3), s * (0.5 + dx), -0.28 + dy, R * 0.012);
    const glasses = face.eye === 'eyeGoggle';
    for (const s of [-1, 1]) {
      const ey = EY + (face.odd && s > 0 ? -0.06 : 0), big = face.odd && s < 0 ? 1.25 : 1;   // 짝눈
      const e = face.eye;
      if (e === 'eyeSleepy') { place(disc(R * 0.1 * big, WHITE, 1.2, 1, 0.4), s * EX, ey); place(disc(R * 0.075 * big, INK, 1, 1, 0.5), s * EX, ey - 0.02, R * 0.02); place(disc(R * 0.12 * big, skinC, 1.15, 0.55, 0.5), s * EX, ey + 0.06, R * 0.025); }
      else if (e === 'eyeWink' && s > 0) place(arc('w', R * 0.08, R * 0.022, INK), s * EX, ey - 0.03, R * 0.01);
      else if (e === 'eyeHalf') { place(disc(R * 0.09 * big, INK, 1, 1, 0.45), s * EX, ey); place(disc(R * 0.12 * big, skinC, 1.2, 0.6, 0.5), s * EX, ey + 0.05, R * 0.02); }   // 멍한 반눈
      else if (e === 'eyeSquint') place(cap('sq', R * 0.026, R * 0.15, INK), s * EX, ey, R * 0.01, Math.PI / 2 + s * 0.18);   // 실눈(터프)
      else if (e === 'eyeBig') { place(disc(R * 0.13 * big, INK, 0.9, 1.12, 0.45), s * EX, ey); place(disc(R * 0.045, WHITE, 1, 1, 0.5), s * EX + 0.04, ey + 0.05, R * 0.04); place(disc(R * 0.022, WHITE, 1, 1, 0.5), s * EX - 0.03, ey - 0.04, R * 0.04); }
      else if (e === 'eyeSurprise') { place(disc(R * 0.13 * big, WHITE, 1, 1.1, 0.4), s * EX, ey); place(disc(R * 0.045, INK, 1, 1, 0.5), s * EX, ey, R * 0.03); }
      else if (e === 'eyeTiny') place(disc(R * 0.05 * big, INK, 1, 1, 0.45), s * (EX + 0.05), ey);
      else { place(disc(R * (glasses ? 0.07 : 0.085) * big, INK, 0.85, 1.1, 0.45), s * EX, ey); place(disc(R * 0.025, WHITE, 1, 1, 0.5), s * EX + 0.03, ey + 0.04, R * 0.03); }
    }
    if (glasses) {
      for (const s of [-1, 1]) place(new THREE.Mesh(CG.rim ||= new THREE.TorusGeometry(R * 0.17, R * 0.028, 8, 28), cmat(0x3b2b22)), s * EX, EY, R * 0.07);
      place(new THREE.Mesh(CG.br ||= new THREE.CylinderGeometry(R * 0.022, R * 0.022, R * 0.2, 6), cmat(0x3b2b22)), 0, EY + 0.02, R * 0.08, Math.PI / 2);
    }
    if (face.brow) for (const s of [-1, 1]) {
      const b0 = face.brow, thick = b0 === 'browBushy' ? 1.6 : b0 === 'browThick' ? 2.3 : b0 === 'browThin' ? 0.6 : 1, uni = b0 === 'browUni';
      const tilt = b0 === 'browAngry' || b0 === 'browThick' ? s * 0.35 : b0 === 'browWorried' ? -s * 0.4 : -s * 0.12;
      place(cap(b0, R * 0.03 * thick, R * (uni ? 0.26 : 0.14), INK), s * (uni ? 0.17 : EX), EY + (glasses ? 0.3 : 0.24), R * 0.01, Math.PI / 2 + tilt);
    }
    const nz = face.nose === 'noseLong' ? 1.7 : face.nose === 'noseUp' ? 0.8 : 1;
    place(disc(R * (face.nose === 'nosePotato' ? 0.15 : 0.12), 0xeaa98a, 1.1, 0.9, 0.7 * nz), 0, -0.3, -R * 0.02);
    if (face.stache) place(cap('st', R * 0.05, R * 0.26, 0x3a2618), 0, -0.4, R * 0.01, Math.PI / 2);
    if (face.beard === 'stubble') place(disc(R * 0.4, 0xc4a48e, 1.3, 0.55, 0.2), 0, -0.64, -R * 0.035);   // 수염 자국
    if (face.beard === 'chin') place(disc(R * 0.13, hc, 1, 1.2, 0.6), 0, -0.72, -R * 0.01);   // 염소수염
    if (face.band) { place(new THREE.Mesh(CG.band ||= new THREE.BoxGeometry(R * 0.36, R * 0.11, R * 0.04), cmat(0xf6dfb4)), -0.68, -0.46, R * 0.02, 0.55); place(new THREE.Mesh(CG.band2 ||= new THREE.BoxGeometry(R * 0.11, R * 0.09, R * 0.03), cmat(0xe3bf86)), -0.68, -0.46, R * 0.04, 0.55); }   // 반창고
    const MY = -0.5, m = face.mouth;
    if (m === 'mouthO') place(disc(R * 0.08, LIP, 0.9, 1.1, 0.3), 0, MY);
    else if (m === 'mouthSmile') place(arc('sm', R * 0.11, R * 0.025, INK), 0, MY + 0.06, R * 0.01, Math.PI);
    else if (m === 'mouthFrown') place(arc('fr', R * 0.11, R * 0.03, INK), 0, MY - 0.04, R * 0.01);
    else if (m === 'mouthFlat') place(cap('fl', R * 0.025, R * 0.2, INK), 0, MY + 0.02, R * 0.01, Math.PI / 2 + 0.08);
    else if (m === 'mouthPout') place(disc(R * 0.08, LIP, 1.3, 0.75, 0.8), 0, MY + 0.02);
    else {
      const lip = new THREE.Mesh(CG.lip ||= new THREE.SphereGeometry(R * 0.2, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), cmat(LIP));
      lip.scale.set(m === 'mouthGrin' ? 1.75 : m === 'mouthLips' ? 1.35 : 1.2, m === 'mouthGrin' ? 0.7 : m === 'mouthLips' ? 0.95 : 0.75, 0.3);
      place(lip, 0, MY + 0.08, -R * 0.01);
      if (m === 'mouthBuck') for (const s of [-1, 1]) place(new THREE.Mesh(CG.tooth ||= new THREE.BoxGeometry(R * 0.075, R * 0.1, R * 0.04), cmat(WHITE)), s * 0.045, MY + 0.03, R * 0.015);
      if (m === 'mouthGap') place(new THREE.Mesh(CG.gap ||= new THREE.BoxGeometry(R * 0.22, R * 0.05, R * 0.03), cmat(WHITE)), 0, MY + 0.06, R * 0.012);
      if (m === 'mouthGrin') place(new THREE.Mesh(CG.grin ||= new THREE.BoxGeometry(R * 0.5, R * 0.06, R * 0.03), cmat(WHITE)), 0, MY + 0.065, R * 0.012);
      if (m === 'mouthTongue') place(disc(R * 0.08, 0xe86a7a, 1.1, 0.9, 0.5), 0.03, MY - 0.02, R * 0.005);
    }
  }
  // 머리 위: 야구모자 / 안전모 / 머리카락(모양 여러 가지) / 없음
  const lump = (r, yaw, pitch, lift = 0, c = hc) => place(disc(r, c, 1, 1, 1), yaw, pitch, lift);
  const dome = (k, t, c = hc) => add(head, new THREE.Mesh(CG['dm' + k] ||= new THREE.SphereGeometry(R * 1.04, 28, 12, 0, Math.PI * 2, 0, Math.PI * t), cmat(c)));
  if (o.hat === 'hard') {
    const d = add(head, new THREE.Mesh(CG.dome ||= new THREE.SphereGeometry(R * 1.06, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), cmat(C.yellow)), 0, R * 0.18, 0); d.scale.set(1.04, 0.9, 1.04);
    add(head, new THREE.Mesh(CG.hb ||= new THREE.CylinderGeometry(R * 1.18, R * 1.18, R * 0.05, 24), cmat(C.yellow)), 0, R * 0.2, R * 0.04);
  } else if (o.hat === 'hair') {
    const st = o.hairS || (face ? face.hair : 'part');
    const back = (t0 = 0.3, t1 = 0.34) => { const b = add(head, new THREE.Mesh(CG['hb' + t0 + t1] ||= new THREE.SphereGeometry(R * 1.03, 28, 12, Math.PI * 0.82, Math.PI * 1.36, Math.PI * t0, Math.PI * t1), cmat(hc))); b.scale.set(1.04, 0.96, 1); return b; };
    const fringe = () => { const fr = new THREE.Mesh(sph(1, 14, 10), cmat(hc)); fr.scale.set(R * 0.5, R * 0.17, R * 0.22); place(fr, 0.25, 0.42, -R * 0.08, -0.25); };
    if (st === 'part' || st === 'pony' || st === 'long' || st === 'bob' || st === 'bun') {
      const t = dome('t', 0.42); t.scale.set(1.04, 0.96, 1.02); t.rotation.x = -0.18; fringe(); back();
      if (st === 'pony') { lump(R * 0.2, Math.PI, 0.05, R * 0.12); lump(R * 0.07, Math.PI, 0.22, R * 0.08, 0xd84a5a); }
      if (st === 'bun') { lump(R * 0.28, Math.PI * 0.85, 1.12, R * 0.12); lump(R * 0.08, Math.PI * 0.85, 0.86, R * 0.1, 0xd84a5a); }
      if (st === 'long' || st === 'bob') {   // 긴 머리·단발: 뒤로 내려오는 머리 + 양옆 머리
        const lb = add(head, new THREE.Mesh(CG['lng' + st] ||= new THREE.SphereGeometry(R * 1.08, 28, 14, Math.PI * 0.74, Math.PI * 1.52, Math.PI * 0.3, Math.PI * (st === 'long' ? 0.62 : 0.42)), cmat(hc)));
        lb.scale.set(1.06, st === 'long' ? 1.18 : 1.02, 1.04); lb.position.y = st === 'long' ? -R * 0.12 : -R * 0.02;
        for (const s of [-1, 1]) { const sl = cap('sl' + st, R * 0.11, R * (st === 'long' ? 0.75 : 0.42), hc); sl.position.set(s * R * 1.02, -R * (st === 'long' ? 0.4 : 0.24), -R * 0.02); sl.rotation.z = s * 0.12; head.add(sl); }
        if (o.clip) lump(R * 0.09, 0.62, 0.55, R * 0.12, o.clip);
      }
    } else if (st === 'buzz') { const t = dome('bz', 0.47); t.scale.set(1.02, 0.97, 1.01); t.rotation.x = -0.12; }
    else if (st === 'messy') { const t = dome('t', 0.42); t.scale.set(1.04, 0.96, 1.02); t.rotation.x = -0.18; back(); for (const [y, p] of [[0, 0.95], [0.9, 0.85], [-0.9, 0.85], [2.2, 0.75], [-2.2, 0.75], [0.4, 0.55], [-0.5, 0.6]]) lump(R * 0.19, y, p, R * 0.02); }
    else if (st === 'bowl') { const t = dome('bw', 0.47); t.scale.set(1.09, 1.0, 1.07); }
    else if (st === 'curly') { for (let i = 0; i < 14; i++) { const y = ((i % 7) / 7) * Math.PI * 2 + (i < 7 ? 0 : 0.45), p = i < 7 ? 0.42 : 0.9; lump(R * (i < 7 ? 0.24 : 0.22), y, p, R * 0.02); } lump(R * 0.26, 0, 1.45, 0); }
    else if (st === 'bald') { for (const s of [-1, 1]) lump(R * 0.15, s * 1.45, 0.25, 0); place(disc(R * 0.12, 0xfff4e8, 1.3, 0.8, 0.2), -0.35, 0.95, R * 0.005); }   // 옆머리만 + 반짝
    else if (st === 'slick') { const t = dome('t', 0.42); t.scale.set(1.04, 0.9, 1.04); t.rotation.x = -0.4; back(); lump(R * 0.22, 0, 0.75, R * 0.06); }   // 올백
    else if (st === 'spike') { const t = dome('bz', 0.47); t.scale.set(1.02, 0.97, 1.01); for (const [y, p] of [[0, 1.3], [0.7, 0.9], [-0.7, 0.9], [2.4, 0.9], [-2.4, 0.9], [Math.PI, 0.7]]) { const sp = new THREE.Mesh(CG.spk ||= new THREE.ConeGeometry(R * 0.17, R * 0.5, 8), cmat(hc)); const q = on(y, p, R * 0.05); sp.position.copy(q.p); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.n); head.add(sp); } }
  } else if (o.hat !== 'none') {
    const cc = o.cap || C.brick;
    const d = add(head, new THREE.Mesh(CG.cap ||= new THREE.SphereGeometry(R * 1.05, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), cmat(cc)), 0, R * 0.2, 0); d.scale.set(1.04, 0.86, 1.03);
    const br = add(head, new THREE.Mesh(CG.brim ||= new THREE.CylinderGeometry(R * 1.1, R * 1.1, R * 0.05, 28, 1, false, -0.85, 1.7), cmat(cc)), 0, R * 0.22, R * 0.12); br.rotation.x = 0.06;
    add(head, new THREE.Mesh(sph(R * 0.08, 10, 8), cmat(cc)), 0, R * 1.08, 0);
    const lg = new THREE.Mesh(CG.logo ||= new THREE.CircleGeometry(R * 0.2, 16), cmat(0xf1e2bf)); const lp = on(0, 0.68, R * 0.1); lg.position.copy(lp.p); lg.lookAt(lp.p.clone().add(lp.n)); head.add(lg);
    if (face && face.side) for (const s of [-1, 1]) place(disc(R * 0.1, hc, 0.7, 1.5, 0.4), s * 1.3, 0.02, -R * 0.01);   // 모자 밑 구레나룻
    if (face && face.tuft) for (const y of [2.7, Math.PI, -2.7]) lump(R * 0.15, y, 0.12, -R * 0.02);   // 뒤로 삐져나온 머리
  }
  root.userData = { body, head, hL, hR, fL, fR, torso };
  return root;
}

const LINES = {
  write: ['장부 맞추는 중이에요', '숫자가 하나 안 맞아요…'], read: ['오늘 상대 투수가 누구더라…', '게시판에 새 공지가 붙었네요'], shelf: ['서류는 제자리에!', '작년 장부가 어디 있더라…'], change: ['유니폼 갈아입고 나갈게요!', '오늘 등번호 잘 보이죠?'], rest: ['수건 좀… 땀이 비 오듯 해요', '5분만 쉬고 다시 할게요'],
  catch: ['어깨 좀 풀어볼까!', '나이스 볼~!', '오늘 공 잘 오는데?'],
  run: ['한 바퀴 더!', '헉헉… 주루는 기본이죠', '하나 둘! 하나 둘!'],
  rake: ['흙 고르는 게 제 일이에요', '오늘도 그라운드 반짝반짝!'],
  kid: ['형들 공 주워드려요!', '나도 커서 매화 선수 할래!'],
  coach: ['자세가 좋아졌어', '오늘 연습은 여기까지!', '집중! 한 개 더!'],
  fan: ['매화 화이팅!!', '오늘 이길 것 같아요!', '응원가 불러요~'],
  vendor: ['시원한 음료 있어요~', '치킨 한 마리요? 바로 갑니다!'],
  dance: ['매화봉이 왔어요!', '같이 춤춰요~', '홈런 나오면 덤블링!'],
  worker: ['안전모 꼭 쓰세요!', '여기는 공사 중이에요', '쾅쾅! 거의 다 됐어요'],
  cat: ['냐아~', '(꼬리를 살랑살랑)'],
  lift: ['하나… 둘… 으라차!', '오늘 개인 기록 깰 거예요', '하체가 힘이에요!'],
  curl: ['팔뚝이 터질 것 같아요', '열 개만 더!'],
  stretch: ['쭉~ 몸부터 풀어야죠', '부상 예방은 스트레칭!'],
  squat: ['허벅지가 불타요…', '스쿼트 스무 개째!'],
  swing: ['붕! 붕! 스윙 연습 중', '오늘은 밀어 치기 연습이에요'],
  sit: ['잠깐만 쉴게요~', '오늘 훈련 힘들었다…'],
  treat: ['여기 뭉쳤네요, 풀어 드릴게요', '얼음찜질 10분 더!'],
  patient: ['아야야… 살살 해 주세요', '금방 돌아갈게요!'],
  medball: ['받아라~ 메디신볼!', '복근에 힘 꽉!'],
  pitch: ['던집니다~!', '배팅볼 갑니다!'],
  bat: ['딱! 넘어갔나?', '오늘 감 좋은데요?'],
  catcher: ['나이스 공!', '공 좋다~'],
  field: ['오라이! 오라이!', '땅볼 하나 더 주세요!'],
  fungo: ['간다! 잡아!', '한 발 더 빨리!'],
  walk: ['훈련하러 가요~', '안녕하세요, 구단주님!'],
  type: ['서류가 산더미예요…', '이번 주 일정 정리 중이에요'],
  phone: ['네, 한강 매화 구단입니다!', '스폰서 쪽 전화예요'],
  carry: ['짐이 많네요~', '이거 어디에 둘까요?'],
  lie: ['아~ 시원하다…', '거기 거기! 살살요~', '잠들 것 같아요…'],
  eat: ['밥이 최고예요!', '한 그릇 더 주세요!', '단백질 챙겨 먹어야죠'],
};

export function createLife(host, opts = {}) {
  let night = false, spec = { cast: [] }, H = null;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2.5, devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);
  renderer.setSize(STAGE.w, STAGE.h, false);
  addEventListener('pagehide', () => { try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {} }, { once: true });
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });   // 뒤로 가기로 돌아오면(놓은 WebGL) 새로 그려요   // 다른 화면으로 갈 때 WebGL 을 바로 놓아요 (사파리가 여러 화면을 오가도 무겁지 않게)
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  host.appendChild(renderer.domElement);
  const PL = paintLayer(host, STAGE);   // 그림 캐릭터 층 (방 담당자·캠프 선수, spr.js)

  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(0, STAGE.w, 0, -STAGE.h, -3000, 3000);
  cam.position.z = 1500;
  const hemi = new THREE.HemisphereLight(0xfff3e0, 0x6b5a48, 1.35); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-0.6, 0.9, 1); scene.add(sun);
  const geo = {}, mats = {};
  const mat = (c) => mats[c] ||= new THREE.MeshLambertMaterial({ color: c });
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false });
  function ball(p, r, c, x, y, z) { const m = new THREE.Mesh(geo['s' + r] ||= new THREE.SphereGeometry(r, 16, 12), mat(c)); m.position.set(x, y, z); p.add(m); return m; }
  function stick(p, len, r, c, x, y, z, rz = 0, rx = 0) { const m = new THREE.Mesh(geo['c' + len + r] ||= new THREE.CylinderGeometry(r, r, len, 6), mat(c)); m.position.set(x, y, z); m.rotation.z = rz; m.rotation.x = rx; p.add(m); return m; }
  function block(p, w, h, d, c, x, y, z) { const m = new THREE.Mesh(geo['b' + w + h + d] ||= new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); p.add(m); return m; }

  // 둥근 장난감 캐릭터: 큰 머리, 작은 알 몸통, 떠 있는 손·발 (경기 화면과 같은 몸)
  const toy = (o = {}) => chibi(o);   // 경기 화면과 같은 몸·얼굴
  // 손에 드는 물건
  function prop(t, kind) {
    const u = t.userData;
    if (kind === 'bar') { const g = new THREE.Group(); stick(g, 1.5, 0.035, 0x555555, 0, 0, 0, Math.PI / 2); for (const x of [-0.72, 0.72]) stick(g, 0.08, 0.2, 0x2a2a2a, x, 0, 0, Math.PI / 2); g.position.set(0, 0.6, 0.12); u.body.add(g); u.bar = g; }
    else if (kind === 'dumb') { for (const h of [u.hL, u.hR]) { const g = new THREE.Group(); stick(g, 0.28, 0.03, 0x555555, 0, 0, 0, Math.PI / 2); for (const x of [-0.14, 0.14]) ball(g, 0.08, 0x2a2a2a, x, 0, 0); h.add(g); } }
    else if (kind === 'bat') { const g = new THREE.Group(); stick(g, 0.95, 0.045, C.wood, 0, 0.45, 0); g.position.set(0.2, 0.68, 0.22); g.rotation.z = -0.5; g.rotation.x = -0.35; u.body.add(g); u.bat = g; }
    else if (kind === 'clip') block(u.body, 0.32, 0.42, 0.05, C.white, 0.4, 0.62, 0.2);
    else if (kind === 'box') block(u.body, 0.5, 0.36, 0.36, 0xc9a56b, 0, 0.6, 0.3);
    else if (kind === 'plank') block(u.body, 1.6, 0.12, 0.25, C.wood, 0, 0.62, 0.3);
    else if (kind === 'hammer') stick(u.hR, 0.5, 0.05, C.gray, 0.08, 0.1, 0.05, 0.6);
    else if (kind === 'tray') { block(u.head, 0.86, 0.06, 0.56, 0xb9894e, 0, 0.6, 0); ball(u.head, 0.13, C.white, -0.18, 0.7, 0); ball(u.head, 0.11, 0xe2577e, 0.2, 0.69, 0.05); }
    else if (kind === 'rake') { stick(u.body, 1.3, 0.04, C.wood, 0.5, 0.7, 0.2, 0.5); block(u.body, 0.5, 0.08, 0.1, C.gray, 0.82, 0.12, 0.25); }
    else if (kind === 'papers') block(u.hL, 0.32, 0.04, 0.24, C.white, 0.05, 0.02, 0.1);
    else if (kind === 'phone') block(u.hR, 0.08, 0.22, 0.06, C.black, 0, 0.05, 0.05);
    else if (kind === 'mitt') { u.hL.material = mat(C.mitt); u.hL.scale.setScalar(1.35); }
    else if (kind === 'towel') block(u.body, 0.5, 0.06, 0.18, C.white, 0, 0.86, 0.05).rotation.z = 0.2;
  }
  function mascot() {
    const t = toy({ skin: C.pink, hat: 'none', shirt: C.white, hand: C.pink, shoe: C.brick });
    const { head } = t.userData;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ball(head, 0.17, 0xffd0e0, Math.cos(a) * 0.3, 0.36, Math.sin(a) * 0.3).scale.set(1, 0.5, 1); }
    ball(head, 0.09, C.gold, 0, 0.44, 0);
    return t;
  }

  const actors = [], drills = [];
  const SIZE = 0.145;   // 다이아몬드 한 변 대비 캐릭터 키
  const CS = opts.scale || 1, CF = opts.fieldScale || CS;   // 캐릭터 크기 배율 (stadium.html은 크게, 사람 수는 maxCast로 줄임)
  const P = (u, v) => { const [x, y] = H(u, v); const a = H(u + 0.05, v), b = H(u, v + 0.05); const s = (Math.hypot(a[0] - x, a[1] - y) + Math.hypot(b[0] - x, b[1] - y)) / 2 / 0.05 * SIZE / 1.5 * CF * (spec.fk || 1); return [x, y, Math.max(opts.minF || 0, s)]; };
  const floorK = (py) => { const f = spec.floor; if (!f) return 1; const t = Math.max(-0.4, Math.min(1.4, (py - f[0]) / (f[2] - f[0]))); return f[1] + (f[3] - f[1]) * t; };
  // 실내 방: size = [기준 y%, 그 자리에 선 캐릭터 키(그림 높이 %), 눈높이 y%] — 책상 높이의 약 1.6배·문 높이의 절반에 맞춰 정하고, 앞으로 올수록 원근대로 커져요(최대 30%).
  const CH = 0.3054;   // 캐릭터 크기 1 = 그림 높이의 0.3054% (머리 꼭대기까지 약 1.45)
  const I = (px, py, k) => {
    const [x, y] = toStage(px, py), z = spec.size;
    if (z) { const h = Math.max(z[1] * 0.72, Math.min(z[3] || 30, z[1] * 1.12, z[1] * (py - z[2]) / (z[0] - z[2]))) * (spec.ik || 1); return [x, y, h / CH * (k ? k / 2 : 1)]; }   // 앞으로 와도 기준 키의 1.12배까지만 (앞줄이 너무 커져 잘리지 않게)
    const v = 22 * CS * (k ?? floorK(py)); return [x, y, Math.min(spec.maxS || opts.maxS || 1e9, k == null ? Math.max(opts.minS || 0, v) : v)];
  };
  const pt = (a, q) => (a.field ? P(q[0], q[1]) : I(q[0], q[1], a.k));
  function put(a, p) { a.sx = p[0]; a.sy = p[1]; a.s = p[2]; a.t.position.set(p[0], -p[1], p[1]); a.t.scale.setScalar(p[2] * (1 + (a.pop > 0 ? a.pop : 0))); }
  function face(a, dx, dy) { if (Math.abs(dx) + Math.abs(dy) < 1e-3) return; a.yaw = Math.atan2(dx, dy); }
  function lookAt(a, b) { face(a, b.sx - a.sx, b.sy - a.sy); }

  function make(c) {
    const t = c.act === 'dance' ? mascot() : toy({ cap: C.brick, faceN: hashStr(JSON.stringify([actors.length, c.act, c.at || c.path || null, c.look || null, spec.floor || null])), ...(c.look || {}) });
    if (c.prop) [].concat(c.prop).forEach((p) => prop(t, p));
    t.rotation.x = spec.indoor ? 0.12 : spec.front ? 0.2 : 0.32; scene.add(t);   // 실내는 눈높이에 가깝게 (얼굴이 잘 보이게)
    const a = { ...c, t, ph: Math.random() * 6, yaw: c.yaw || 0, sx: 0, sy: 0, s: 1, d: Math.random(), say: c.say || c.act, indoor: !!spec.indoor };
    if (c.path) { a.pts = c.path; a.len = a.pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - a.pts[i][0], q[1] - a.pts[i][1]), 0); a.d = Math.random() * a.len; }
    if (a.at) put(a, pt(a, a.at)); else if (a.pts) put(a, pt(a, a.pts[0]));
    // 그림 캐릭터: 사람(look.paint·c.paint) 또는 캠프 장면의 동작(spec.paintAct) → 3D 몸은 숨기고 그림자만 남겨요
    const pa = spec.paintAct && spec.paintAct[c.act], pk = c.act === 'dance' ? 'mascot' : c.paint || (c.look && c.look.paint) || (pa && pa[actors.length % pa.length]);
    const own = c.paint || (c.look && c.look.paint), rl = pk === 'mascot' || (PAINT[pk] && PAINT[pk].whole) ? null : own && STAFFRIG[own] ? { ...(c.look || {}), ...STAFFRIG[own] } : pk && pk !== own ? (c.look || {}) : pk && PAINT[pk] && !PAINT[pk].staff ? (c.look || {}) : null;   // 담당자·캠프 동작도 그림 조립 캐릭터로 (비서만 원래 그림)
    if (rl && PL.rig(a, rl, hashStr(JSON.stringify([c.act, c.at || c.path || c.a || null, spec.floor || null])))) t.children[0].visible = false;
    else if (pk && PL.add(a, pk)) { t.children[0].visible = false; if (PAINT[pk] && PAINT[pk].whole) a.whole = 1; }
    else if (c.act !== 'dance' && !(c.look && c.look.ears) && PL.rig(a, c.look || {}, hashStr(JSON.stringify([c.act, c.at || c.path || c.a || null, c.look || null, spec.floor || null])))) t.children[0].visible = false;   // 그 밖의 사람은 그림 조립 캐릭터로
    actors.push(a); return a;
  }
  function along(a, dist) {
    const L = a.len || 1e-6; const m2 = ((dist % (2 * L)) + 2 * L) % (2 * L);
    let d = a.loop ? ((dist % L) + L) % L : (m2 > L ? 2 * L - m2 : m2);
    for (let i = 1; i < a.pts.length; i++) { const p = a.pts[i - 1], q = a.pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d <= l || i === a.pts.length - 1) { const f = l ? Math.min(1, d / l) : 0; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; } d -= l; }
    return a.pts[0];
  }
  const newBall = (c = C.white) => ball(scene, 1, c, 0, 0, 0);

  // 실내 방: 캐릭터가 물건·깃발을 가리지 않게 바닥 앞쪽·양옆 빈 곳으로 옮기고, 뒷모습 대신 옆·앞모습으로.
  const faceFront = (y) => { const w = Math.atan2(Math.sin(y), Math.cos(y)), m = Math.abs(w); return m > 2.2 ? Math.sign(w) * 0.5 : Math.sign(w) * Math.min(m, 1.0); };   // 실내는 앞·옆모습만 (크게 보이니 뒤통수 안 보이게)
  function arrange(list) {
    if (!spec.indoor) return list;
    const zones = [], boxes = [], f = spec.floor || [60, 1, 92, 1];
    for (const z of spec.ui || []) zones.push(z);   // 화면 버튼 자리(아래 왼쪽 담당자 배지, 아래 오른쪽 장소·성장 길·소리)에는 사람을 세우지 않아요
    for (const [px, py] of spec.avoid || []) {
      zones.push(px > 70 ? [px - 14, py - 10, px + 1.5, py + 1] : [px - 1.5, py - 10, px + 14, py + 1]);   // 깃발 천
      zones.push([px - 6, py, px + 6, py + 9]);   // 깃발이 꽂힌 물건
    }
    const box = (x, y, k) => { const sz = I(x, y, k)[2], h = 1.5 * sz / STAGE.imgH * 100, w = 0.5 * sz / STAGE.w * 100; return [x - w, y - h, x + w, y]; };
    const TOP = 19, out = (b) => b[0] < 2 || b[2] > 98 || b[1] < TOP;   // 화면 밖(왼쪽·오른쪽·위 상태줄 밑)으로 머리·손이 잘리지 않게
    const ov = (b, z, g = 0) => b[0] < z[2] + g && b[2] > z[0] - g && b[1] < z[3] && b[3] > z[1];
    const GAP = 2.2;   // 사람과 사람 사이 최소 간격(화면 가로 %) — 몸이 겹쳐 한 덩어리로 보이지 않게
    const hit = (b) => zones.some((z) => ov(b, z)) || boxes.some((z) => ov(b, z, GAP));
    const C = []; for (const dy of [0, 4, -4, 8, -8, 12, -12, 16, 20, 24]) for (const dx of [0, -6, 6, -12, 12, -18, 18, -26, 26, -34, 34, -44, 44]) C.push([dx, dy]);
    C.sort((p, q) => Math.abs(p[0]) * 1.1 + Math.abs(p[1]) * (p[1] < 0 ? 1.4 : 1) - (Math.abs(q[0]) * 1.1 + Math.abs(q[1]) * (q[1] < 0 ? 1.4 : 1)));   // 앞(아래)이 막히면 조금 뒤(위)로도 비켜 서요
    const fit = (q, k) => { for (const [dx, dy] of C) { const x = Math.max(6, Math.min(94, q[0] + dx)), y = Math.max(f[0] + 2, Math.min(Y, q[1] + dy)), b = box(x, y, k); if (!hit(b) && !out(b) && inG(x, y)) { boxes.push(b); return [x, y]; } } return null; };   // 자리가 없으면 그 사람은 빼요 (겹치게 세우지 않아요)
    // 바닥 영역(places.js ground): 발이 벽 나무판·가구 위로 올라가지 않게, 밖이면 가장 가까운 바닥 안으로
    const G = spec.ground, inG = (x, y) => { if (!G) return true; let c = false; for (let i = 0, j = G.length - 1; i < G.length; j = i++) { const [xi, yi] = G[i], [xj, yj] = G[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
    const toG = (q) => { if (!q || !G || inG(q[0], q[1])) return q; for (let d = 1; d < 30; d += 1) for (const [dx, dy] of [[0, d], [-d, 0], [d, 0], [-d, d], [d, d], [0, -d]]) if (inG(q[0] + dx, q[1] + dy)) return [q[0] + dx, q[1] + dy]; return q; };
    const Y = 84, low = (q) => (q && q[1] > Y ? [q[0], Y] : toG(q));   // 발이 판 아래로 잘리지 않게 (판 바닥 = 그림 89%)
    list = list.map((c) => (c.field ? c : { ...c, at: low(c.at), a: low(c.a), b: low(c.b), path: c.path && c.path.map(low) }));
    const flagOnly = zones.filter((z, i) => (i < (spec.ui || []).length && z[2] - z[0] < 40) || (i >= (spec.ui || []).length && (i - (spec.ui || []).length) % 2 === 0));   // 버튼 자리 + 깃발 천 (깃발이 꽂힌 물건 자리, 아래 말풍선 넓은 자리는 빼요: 물건을 쓰는 사람은 그 앞에 서야 해서)   // 버튼 자리 + 깃발 천 (깃발이 꽂힌 물건 자리는 빼요)
    const hitUse = (b) => flagOnly.some((z) => ov(b, z, -0.8)) || boxes.some((z) => ov(b, z, 0.8));
    const one = (c) => {
      if (c.field) return c;
      if (c.use && c.at) {   // 의자·벤치·책상·기구를 쓰는 사람: 그 물건 바로 앞이 자리예요
        for (const [dx, dy] of [[0, 0], [-2.5, 0], [2.5, 0], [-5, 0], [5, 0], [0, 2], [-3, 2], [3, 2], [-7, 0], [7, 0]]) { const x = c.at[0] + dx, y = Math.min(Y + 4, c.at[1] + dy), b = box(x, y, c.k); if (!hitUse(b) && !out(b)) { boxes.push(b); return { ...c, at: [x, y] }; } }
        { const b = box(c.at[0], c.at[1], c.k); if (!(spec.ui || []).some((z) => z[2] - z[0] < 40 && ov(b, z)) && !boxes.some((z) => ov(b, z, -1)) && !out(b)) { boxes.push(b); return c; } }   // 그래도 안 되면 깃발 천 뒤라도 제자리에 (물건 앞이 그 사람 자리)
        { const at = fit(c.at, c.k); if (!at) return null; return /^w(towel|phone|eat)$/.test(c.act) ? { ...c, at, act: 'wgrip' } : { ...c, at }; }   // 쓰던 의자·벤치 자리를 떠나면 서서
      }
      if (c.fixed && c.at) {   // 정해진 자리 사람도 버튼·화면 끝·다른 사람과 겹치면 가까운 빈자리로, 없으면 빼요
        const b = box(c.at[0], c.at[1], c.k), uiz = (spec.ui || []).some((z) => ov(b, z)); if (!uiz && !boxes.some((z) => ov(b, z, GAP)) && !out(b)) { boxes.push(b); return c; }   // 책상 앞 사람은 깃발 물건 옆이어도 제자리 (버튼·사람·화면 끝만 피함)
        const at = fit(c.at, c.k); return at ? { ...c, at } : null;
      }
      if (c.act === 'wander' && c.area) {   // 돌아다니는 사람: 다니는 구역 전체를 비워 두고, 안 되면 한자리에 서 있게
        const A = c.area, bs = [[A[0], A[1]], [A[2], A[1]], [A[0], A[3]], [A[2], A[3]]].map(([x, y]) => box(x, Math.min(Y, y), c.k));
        const u = [Math.min(...bs.map((b) => b[0])), Math.min(...bs.map((b) => b[1])), Math.max(...bs.map((b) => b[2])), Math.max(...bs.map((b) => b[3]))];
        if (!hit(u) && !out(u)) { boxes.push(u); return c; }
        const at = fit(c.at, c.k); if (!at) return null; const { area, ...rest } = c; return { ...rest, at, act: 'talk' };
      }
      if (c.at) { const at = fit(c.at, c.k); return at ? { ...c, at } : null; }
      if (c.path) {   // 걷는 사람: 지나가는 길이 깃발·물건·다른 사람을 가리면 길을 앞쪽(아래)으로 내리고, 안 되면 빼요
        const pts = []; c.path.forEach((q, i) => { pts.push(q); const n = c.path[i + 1]; if (n) pts.push([(q[0] + n[0]) / 2, (q[1] + n[1]) / 2]); });
        for (const dy of [0, 4, 8, 12, 16]) { const bs = pts.map(([x, y]) => box(x, y + dy, c.k)); if (pts.every(([x, y]) => y + dy <= Y) && !bs.some((b) => hit(b) || out(b))) { boxes.push(...bs); return dy ? { ...c, path: c.path.map(([x, y]) => [x, y + dy]) } : c; } }
        const at = fit(c.path[0], c.k); if (!at) return null;   // 걸을 길이 없으면 빈자리에 서 있게
        const { path, ...rest } = c; return { ...rest, at, act: c.act === 'cat' ? 'boss' : c.act === 'run' ? 'stretch' : 'talk' };
      }
      return c;
    };
    // 정해진 자리 사람 먼저 자리 잡고, 나머지는 남은 빈자리에
    const out2 = new Map(); list.forEach((c, i) => { if (c.field || (c.fixed && c.at) || (c.use && c.at)) out2.set(i, one(c)); }); list.forEach((c, i) => { if (!out2.has(i)) out2.set(i, one(c)); });
    return list.map((_, i) => out2.get(i)).filter(Boolean);
  }
  // 실내 일하는 자세: 이름 없는 직원·선수는 그 자리에서 하는 일을 하는 그림 한 장으로 (걷기 없이 거의 정지).
  // 얼굴이 정해진 사람(담당자·감독·코치, look.paint·c.paint)은 그대로 두고, 실내를 돌아다니던 사람은 빼요 (고양이·아이·마스코트는 그대로)
  // 실내 일하는 자세. 선수는 몸 그림 + 그 선수의 명단 얼굴(rig), 이름 없는 직원은 그림 한 장.
  // 앉는 자세는 그림 속 의자·소파·침대 자리(seat: 1로 표시한 자리)에서만, 아니면 서서 하는 자세로 (방에 없는 벤치를 새로 놓지 않아요)
  const WP = { type: ['u_laptop'], phone: ['u_mobile', 'w_phone'], shelf: ['w_trophy'], carry: ['w_files'], write: ['w_ledger'], ledger: ['w_ledger'], treat: ['s_trainer'] };
  const PW = { lift: ['wcurl'], curl: ['wcurl'], squat: ['wsquat'], stretch: ['wstretch'], swing: ['wbat'], eat: ['weat'], rest: ['wtowel', 'wphone'], patient: ['wtowel'], sit: ['wphone', 'wtowel'] };
  const FANS = /foodr|shopr|skyr|fan|kid|momr|hsr/;
  function workPose(c, i) {
    if (c.paint || (c.look && (c.look.paint || c.look.ears)) || c.act === 'dance' || c.act === 'cat' || c.drill || c.field) return c;
    const L = c.look || {}, staff = !!(L.hat === 'hair' && !L.pl), h = hashStr(JSON.stringify([c.act, c.at || c.path || null, i]));
    const fan = FANS.test(c.say || '') || L.role === 'kid';
    const sitting = c.act === 'sit' || c.act === 'rest' || c.act === 'patient' || c.act === 'eat';
    if (c.path || c.act === 'wander' || c.act === 'walk' || c.act === 'run' || c.act === 'vendor') {   // 실내에서 걷던 사람
      if (/kid/.test(c.say || '') || c.keepWalk) return c;
      if (c.act === 'vendor' && c.path) return { ...c, path: null, act: 'talk', at: c.path[0], paint: 'shop', fixed: 1 };   // 매점 직원은 카운터 뒤에 서서
      if (c.act === 'carry' && c.path) return { ...c, path: null, at: c.path[0], paint: 'w_files', fixed: 1 };
      return null;
    }
    if (fan) return sitting && !(c.seat || c.use) ? { ...c, act: 'talk' } : c;   // 손님·관중·면담 온 가족은 조립 캐릭터 그대로 (앉을 자리가 없으면 서서)
    if (c.act === 'lie') return { ...c, paint: 'p_lie' };
    if (c.act === 'change') return { ...c, paint: 'p_locker' };
    if (c.act === 'sit' && /vidr|acadr/.test(c.say || '')) return { ...c, paint: 'p_watch' };   // 영상실·강의실: 의자 달린 뒷모습 그림
    if (staff) {
      if (sitting) return (c.seat || c.use) ? { ...c, paint: ['u_sofa', 'u_meet'][h % 2] } : { ...c, act: 'talk', paint: 'u_hand' };
      if (c.act === 'read') return { ...c, paint: 'u_hand' };
      const l = WP[c.act]; return l ? { ...c, paint: l[h % l.length] } : c;
    }
    const l = WP[c.act]; if (l && c.act !== 'phone' && c.act !== 'type') return { ...c, paint: l[h % l.length] };
    if (sitting && !(c.seat || c.use)) return { ...c, act: c.act === 'eat' ? 'wgrip' : ['talk', 'wgrip'][h % 2], fixed: 1 };   // 앉을 데가 없으면 서서 얘기
    const p = PW[c.act]; if (p) return { ...c, act: p[h % p.length], fixed: 1 };
    return c;
  }
  function spawn() {
    PL.clear(); actors.splice(0).forEach((a) => scene.remove(a.t)); drills.splice(0).forEach((d) => d.balls.forEach((b) => scene.remove(b)));
    H = spec.diamond ? homography([[0, 0], [1, 0], [1, 1], [0, 1]], [spec.diamond.home, spec.diamond.first, spec.diamond.second, spec.diamond.third].map(([x, y]) => toStage(x, y))) : null;
    // 실내(방·사무실·클럽하우스)는 한 화면에 3~4명까지, 공을 주고받는 연습은 공 없이 마주 보고 얘기하는 두 사람으로 (공이 허공에 떠 보이지 않게)
    let cast = spec.cast || [];
    if (spec.indoor) cast = cast.flatMap((c) => c.drill === 'catch' ? [{ act: 'talk', at: c.a, look: c.look, k: c.k, yaw: 0.6, say: c.say }, { act: 'talk', at: c.b, look: c.look, k: c.k, yaw: -0.6, say: c.say }] : c.drill === 'line' ? [{ act: 'walk', path: c.path, look: c.look, k: c.k, speed: 2, say: c.say }] : c.drill ? [] : [c]);
    cast = cast.slice(0, spec.indoor ? (spec.room ? 3 : 4) : (spec.maxCast || opts.maxCast || 99));
    if (spec.indoor && spec.work) cast = cast.map(workPose).filter(Boolean);   // 훈련장은 우리 선수(정해진 얼굴)가 이어지는 훈련 동작이라 그대로
    for (const c of arrange(cast)) {
      if (!c.drill) { make(c); continue; }
      const f = !!c.field, base = { field: f, k: c.k };
      if (c.drill === 'catch') {
        const med = c.ball === 'med';
        const A = make({ ...base, act: med ? 'medball' : 'catch', at: c.a, look: c.look, prop: med ? null : 'mitt' }), B = make({ ...base, act: med ? 'medball' : 'catch', at: c.b, look: c.look, prop: med ? null : 'mitt' });
        drills.push({ kind: 'catch', A, B, med, t: Math.random() * 2, balls: [newBall(med ? 0x8a4a2a : C.white)] });
      } else if (c.drill === 'bp') {
        const look = c.look || {};
        const pit = make({ ...base, act: 'pitch', at: [0.47, 0.47], look }), bat = make({ ...base, act: 'bat', at: [-0.035, 0.035], look: { ...look, cap: C.navy }, prop: 'bat' });
        const cat = make({ ...base, act: 'catcher', at: [-0.15, -0.15], look: { ...look, cap: C.navy }, prop: 'mitt' });
        const ofs = (c.of || [[1.75, 1.15], [1.15, 1.75]]).map((q) => make({ ...base, act: 'field', at: q, look, prop: 'mitt' }));
        drills.push({ kind: 'bp', pit, bat, cat, ofs, t: Math.random() * 3, tgt: [1.6, 1.6], balls: [newBall()] });
      } else if (c.drill === 'fungo') {
        const look = c.look || {};
        const coach = make({ ...base, act: 'fungo', at: [0.06, -0.1], look: { ...look, cap: C.navy, shirt: C.navy }, prop: 'bat' });
        const fs = (c.pos || [[0.55, 1.12], [1.12, 0.55], [0.1, 0.92]]).map((q) => make({ ...base, act: 'field', at: q, look, prop: 'mitt' }));
        const fb = make({ ...base, act: 'field', at: [1.0, 0.1], look, prop: 'mitt' });
        drills.push({ kind: 'fungo', coach, fs, fb, t: Math.random() * 3, i: 0, balls: [newBall()] });
      } else if (c.drill === 'line') {   // 왕복하는 줄은 돌아설 때 서로 부딪쳐 겹치니 한 명만
        const n = c.loop === false ? 1 : Math.min(c.n || 4, opts.lineMax || 99); const L = c.path.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - c.path[i][0], q[1] - c.path[i][1]), 0);
        const d0 = Math.random() * L;
        for (let i = 0; i < n; i++) { const a = make({ ...base, act: 'run', path: c.path, loop: c.loop !== false, speed: c.speed || (f ? 0.2 : 3), look: c.look }); a.d = d0 - i * Math.max(c.gap || 0, f ? 0.26 : 4.5); }   // 줄지어 뛰는 사람끼리 몸이 겹치지 않게 간격
      }
    }
    tidy();
  }
  // 바깥 장소(구장·2군 구장 등)도 두 사람이 한 덩어리로 겹쳐 보이지 않게: 서 있는 사람끼리 겹치면 뒤에 넣은 사람을 빼고,
  // 지나다니는 사람이 서 있는 사람을 뚫고 지나가는 길이면 그 사람을 빼요 (같이 연습하는 짝은 남겨요)
  function tidy() {
    const MOV = new Set(['run', 'walk', 'carry', 'rake', 'vendor', 'cat', 'wander']);
    const inDrill = new Set(); drills.forEach((d) => Object.values(d).forEach((v) => { if (v && v.t) inDrill.add(v); if (Array.isArray(v)) v.forEach((w) => w && w.t && inDrill.add(w)); }));
    const bx = (x, y, s) => [x - 0.46 * s, y - 1.5 * s, x + 0.46 * s, y];
    const ovl = (p, q) => { const ix = Math.min(p[2], q[2]) - Math.max(p[0], q[0]), iy = Math.min(p[3], q[3]) - Math.max(p[1], q[1]); return ix > 0.18 * Math.min(p[2] - p[0], q[2] - q[0]) && iy > 0.3 * Math.min(p[3] - p[1], q[3] - q[1]); };
    const drop = (a) => { scene.remove(a.t); PL.drop(a); const i = actors.indexOf(a); if (i >= 0) actors.splice(i, 1); };
    const still = () => actors.filter((a) => !MOV.has(a.act) && !a.pts);
    for (let pass = 0; pass < 3; pass++) {
      const S = still(); let hit = null;
      const drillOf = (a) => drills.find((d) => Object.values(d).some((v) => v === a || (Array.isArray(v) && v.includes(a))));
      for (let i = 0; i < S.length && !hit; i++) for (let j = i + 1; j < S.length && !hit; j++) {
        if (!ovl(bx(S[i].sx, S[i].sy, S[i].s), bx(S[j].sx, S[j].sy, S[j].s))) continue;
        const di = drillOf(S[i]), dj = drillOf(S[j]);
        if (di && di === dj) continue;   // 같은 연습 짝(타자 뒤 포수 등)은 원래 붙어 있어요
        hit = !dj ? S[j] : !di ? S[i] : (dj.kind === 'catch' ? dj : di.kind === 'catch' ? di : null);
      }
      if (!hit) break;
      if (hit.kind == null) drop(hit); else { [hit.A, hit.B].forEach((a) => a && drop(a)); hit.balls.forEach((b) => scene.remove(b)); drills.splice(drills.indexOf(hit), 1); }   // 겹치는 캐치볼 짝은 둘 다 빼요
    }
    const SB = still().map((a) => bx(a.sx, a.sy, a.s));
    for (const a of actors.slice()) {
      if (!a.pts && !(a.act === 'wander' && a.area)) continue;
      const qs = a.pts ? Array.from({ length: 25 }, (_, i) => along({ ...a, loop: false }, (a.len || 0) * i / 24)) : [[a.area[0], a.area[1]], [a.area[2], a.area[1]], [a.area[0], a.area[3]], [a.area[2], a.area[3]]];
      if (qs.some((q) => { const p = pt(a, q); const b = bx(p[0], p[1], p[2]); return SB.some((z) => ovl(b, z)); })) drop(a);
    }
  }

  // ───────── 움직임 ─────────
  const lerp = (a, b, t) => a + (b - a) * t;
  function walkPose(a, t, sp = 1) {
    const { body, hL, hR, fL, fR } = a.t.userData; const s = Math.sin(t * 9 * sp);
    body.position.y = Math.abs(s) * 0.12; fL.position.z = 0.05 + s * 0.18; fR.position.z = 0.05 - s * 0.18; hL.position.z = 0.05 - s * 0.15; hR.position.z = 0.05 + s * 0.15;
  }
  function idlePose(a, t) { const { body, fL, fR } = a.t.userData; body.position.y = Math.sin(t * 2 + a.ph) * 0.03; fL.position.z = fR.position.z = 0.05; }
  function arc(m, P0, P1, f, h, r) { m.position.set(lerp(P0[0], P1[0], f), -(lerp(P0[1], P1[1], f) - Math.sin(f * Math.PI) * h), Math.max(P0[1], P1[1]) + 40); m.scale.setScalar(r); }
  const hand = (a) => [a.sx, a.sy - a.s * 0.8];

  // 실내 방 사람: 하는 일에 맞는 자세 하나로 거의 가만히 (그림 자세는 rig.js POSE). 몸을 흔들거나 고개를 돌리지 않아요
  const STILL = new Set(['read', 'ledger', 'report', 'talk', 'coach', 'boss', 'phone', 'type', 'shelf', 'sit', 'rest', 'patient', 'write', 'eat', 'treat', 'change', 'deskw', 'meet', 'readp', 'sitj', 'wbat', 'wcurl', 'weat', 'wgrip', 'wphone', 'wsquat', 'wstretch', 'wtowel']);
  const SITS = new Set(['sit', 'rest', 'patient', 'write', 'eat', 'deskw', 'meet', 'readp', 'sitj', 'weat', 'wphone', 'wstretch', 'wtowel']);
  function step(dt, T) {
    for (const a of actors) {
      const u = a.t.userData, t = T + a.ph;
      if (a.pop > 0) a.pop -= dt;
      u.body.rotation.z = 0; u.body.rotation.x = 0;
      if (a.indoor && (STILL.has(a.act) || a.whole) && !a.pts) {
        put(a, pt(a, a.at)); a.yaw = a.yaw0 ?? (a.yaw0 = a.yaw); const sitA = SITS.has(a.act);
        u.body.position.y = sitA ? -0.3 : 0; u.head.rotation.set(0, 0, 0);
        if (sitA) { u.fL.position.set(-0.15, 0.38, 0.4); u.fR.position.set(0.15, 0.38, 0.4); } else { u.fL.position.set(-0.14, 0.09, 0.06); u.fR.position.set(0.14, 0.09, 0.06); }
        u.body.rotation.y = faceFront(a.yaw); continue;
      }
      switch (a.act) {
        case 'run': case 'walk': case 'carry': case 'rake': case 'vendor': case 'cat': {
          a.d += dt * (a.speed || (a.field ? 0.05 : 2.5)); const ox = a.sx, oy = a.sy; put(a, pt(a, along(a, a.d))); face(a, a.sx - ox, a.sy - oy);
          walkPose(a, t, a.act === 'run' ? 1.4 : 0.6);
          if (a.act === 'carry' || a.act === 'vendor') u.hL.position.y = u.hR.position.y = a.act === 'vendor' ? 1.25 : 0.6;
          if (a.act === 'rake') u.hR.position.z = 0.25 + Math.sin(t * 4) * 0.15;
          break;
        }
        case 'wander': {
          if (!a.tgt) { a.wait = (a.wait || 0) - dt; idlePose(a, t); put(a, pt(a, a.at)); if (a.wait <= 0) a.tgt = [lerp(a.area[0], a.area[2], Math.random()), lerp(a.area[1], a.area[3], Math.random())]; }
          else { const dx = a.tgt[0] - a.at[0], dy = a.tgt[1] - a.at[1], dd = Math.hypot(dx, dy); if (dd < 0.01) { a.tgt = null; a.wait = 1 + Math.random() * 2; } else { const sp = Math.min(dd, dt * (a.field ? 0.12 : 3)); a.at = [a.at[0] + dx / dd * sp, a.at[1] + dy / dd * sp]; const ox = a.sx, oy = a.sy; put(a, pt(a, a.at)); face(a, a.sx - ox, a.sy - oy); walkPose(a, t, 1.2); } }
          break;
        }
        case 'coach': case 'talk': { put(a, pt(a, a.at)); a.yaw0 ??= a.yaw; a.yaw = a.yaw0 + Math.sin(t * 0.4) * 0.6; idlePose(a, t); u.hR.position.y = 0.6 + Math.max(0, Math.sin(t * 1.3)) * 0.25; if (a.act === 'talk') u.hL.position.y = 0.6 + Math.max(0, Math.sin(t * 1.1 + 1)) * 0.25; break; }
        case 'dance': { put(a, pt(a, a.at)); const j = Math.abs(Math.sin(t * 3.2)); u.body.position.y = j * 0.45; a.yaw = Math.sin(t * 1.6) * 1.2; u.hL.position.y = 0.55 + j * 0.5; u.hR.position.y = 0.55 + (1 - j) * 0.5; break; }
        case 'fan': {
          put(a, pt(a, a.at)); a.yaw = 0;
          const cheer = (Math.sin(T * 0.7 + a.at[0] * 0.08) > 0.6) || a.boost > 0; if (a.boost > 0) a.boost -= dt;
          u.body.position.y = cheer ? Math.abs(Math.sin(t * 7)) * 0.25 : Math.sin(t * 2) * 0.03;
          u.hL.position.y = cheer ? 1.0 + Math.sin(t * 9) * 0.15 : 0.55; u.hR.position.y = cheer ? 1.0 + Math.cos(t * 9) * 0.15 : 0.55;
          break;
        }
        case 'lift': { put(a, pt(a, a.at)); a.yaw = 0; const l = (Math.sin(t * 2.2) + 1) / 2; const y = 0.62 + l * 0.62; u.hL.position.set(-0.55, y, 0.12); u.hR.position.set(0.55, y, 0.12); if (u.bar) u.bar.position.y = y; u.body.position.y = -(1 - l) * 0.08; break; }
        case 'curl': { put(a, pt(a, a.at)); a.yaw0 ??= a.yaw; a.yaw = a.yaw0; const s = Math.sin(t * 3); u.hL.position.set(-0.42, 0.42 + Math.max(0, s) * 0.42, 0.18); u.hR.position.set(0.42, 0.42 + Math.max(0, -s) * 0.42, 0.18); idlePose(a, t); break; }
        case 'stretch': { put(a, pt(a, a.at)); a.yaw = 0; u.body.rotation.z = Math.sin(t * 1.3) * 0.35; u.hL.position.set(-0.25, 1.55, 0); u.hR.position.set(0.25, 1.55, 0); break; }
        case 'squat': { put(a, pt(a, a.at)); const l = (Math.sin(t * 2.4) + 1) / 2; u.body.position.y = -l * 0.22; u.hL.position.set(-0.3, 0.62, 0.38); u.hR.position.set(0.3, 0.62, 0.38); u.fL.position.y = u.fR.position.y = 0.1 + l * 0.22; break; }
        case 'swing': {
          put(a, pt(a, a.at)); const cyc = t % 2.6; a.yaw0 ??= (a.yaw || -0.6); const base = a.yaw0;
          a.yaw = cyc < 0.35 ? base + (cyc / 0.35) * 2.4 : cyc < 1.2 ? base + 2.4 - ((cyc - 0.35) / 0.85) * 2.4 : base;
          u.hL.position.set(0.05, 0.7, 0.25); u.hR.position.set(0.25, 0.72, 0.22); idlePose(a, t); break;
        }
        case 'write': { put(a, pt(a, a.at)); a.yaw = a.yaw0 ?? (a.yaw0 = a.yaw); u.body.position.y = -0.3; u.fL.position.set(-0.15, 0.38, 0.4); u.fR.position.set(0.15, 0.38, 0.4); u.body.rotation.x = 0.12; u.hL.position.set(-0.28, 0.5, 0.42); u.hR.position.set(0.22 + Math.sin(t * 6) * 0.06, 0.5 + Math.abs(Math.sin(t * 9)) * 0.05, 0.45); break; }
        case 'read': { put(a, pt(a, a.at)); a.yaw = a.yaw0 ?? (a.yaw0 = a.yaw); idlePose(a, t); u.head.rotation.x = -0.18; u.hL.position.set(-0.12, 0.95, 0.32); u.hR.position.set(0.42, 0.55 + Math.max(0, Math.sin(t * 0.9)) * 0.45, 0.25); break; }
        case 'shelf': { put(a, pt(a, a.at)); a.yaw = a.yaw0 ?? (a.yaw0 = a.yaw); idlePose(a, t); const r = (Math.sin(t * 1.4) + 1) / 2; u.hL.position.set(-0.4, 0.7 + r * 0.75, 0.25); u.hR.position.set(0.4, 1.45 - r * 0.75, 0.25); u.head.rotation.x = -0.25 * r; break; }
        case 'change': { put(a, pt(a, a.at)); a.yaw = a.yaw0 ?? (a.yaw0 = a.yaw); const c = (t % 3.2) / 3.2, up = c < 0.5 ? Math.sin(c * 2 * Math.PI) : 0; u.hL.position.set(-0.32, 0.6 + up * 0.95, 0.2); u.hR.position.set(0.32, 0.6 + up * 0.95, 0.2); idlePose(a, t); break; }
        case 'rest': { put(a, pt(a, a.at)); a.yaw = a.yaw0 ?? (a.yaw0 = a.yaw); u.body.position.y = -0.32 + Math.sin(t * 1.8) * 0.02; u.fL.position.set(-0.18, 0.38, 0.42); u.fR.position.set(0.18, 0.38, 0.42); u.hL.position.set(-0.36, 0.42, 0.34); u.hR.position.set(0.36, 0.42, 0.34); u.head.rotation.x = 0.1 + Math.sin(t * 0.5) * 0.08; break; }
        case 'sit': { put(a, pt(a, a.at)); u.body.position.y = -0.3; u.fL.position.set(-0.15, 0.38, 0.4); u.fR.position.set(0.15, 0.38, 0.4); u.head.rotation.y = Math.sin(t * 0.6) * 0.4; break; }
        case 'patient': { put(a, pt(a, a.at)); u.body.position.y = -0.3; u.fL.position.set(-0.15, 0.38, 0.4); u.fR.position.set(0.15, 0.6 + Math.sin(t * 1.2) * 0.15, 0.55); break; }
        case 'treat': { put(a, pt(a, a.at)); const s = Math.sin(t * 7); u.hL.position.set(-0.3, 0.45 + s * 0.08, 0.35); u.hR.position.set(0.3, 0.45 - s * 0.08, 0.35); u.body.rotation.x = 0.25; break; }
        case 'lie': { put(a, pt(a, a.at)); a.yaw = a.yaw0 ?? (a.yaw0 = a.yaw); u.body.rotation.x = -1.35; u.body.position.y = 0.78 + Math.sin(t * 1.4) * 0.015; u.fL.position.set(-0.15, 0.1, 0.05 + Math.max(0, Math.sin(t * 2)) * 0.12); u.fR.position.set(0.15, 0.1, 0.05); u.hL.position.set(-0.45, 0.62, 0.1); u.hR.position.set(0.45, 0.62, 0.1); break; }
        case 'eat': { put(a, pt(a, a.at)); u.body.position.y = -0.3; u.fL.position.set(-0.15, 0.38, 0.4); u.fR.position.set(0.15, 0.38, 0.4); const e = (Math.sin(t * 2.6) + 1) / 2; u.hR.position.set(0.22, 0.5 + e * 0.5, 0.38 - e * 0.05); u.hL.position.set(-0.32, 0.48, 0.35); u.head.rotation.x = e * 0.12; break; }
        case 'type': { put(a, pt(a, a.at)); u.hL.position.set(-0.3, 0.55 + Math.abs(Math.sin(t * 11)) * 0.08, 0.35); u.hR.position.set(0.3, 0.55 + Math.abs(Math.cos(t * 13)) * 0.08, 0.35); idlePose(a, t); break; }
        case 'phone': { put(a, pt(a, a.at)); a.yaw0 ??= a.yaw; a.yaw = a.yaw0 + Math.sin(t * 0.7) * 0.5; u.hR.position.set(0.36, 1.0, 0.18); u.hL.position.y = 0.6 + Math.max(0, Math.sin(t * 1.7)) * 0.3; idlePose(a, t); break; }
        case 'hammer': { put(a, pt(a, a.at)); a.yaw = a.yaw || 0.7; idlePose(a, t); const h = Math.sin(t * 8); u.hR.position.y = 0.75 + h * 0.25; if (h > 0.96 && !a.hit) { a.hit = 1; opts.onSpark?.(a.sx + a.s * 0.45, a.sy - a.s * 0.35); } if (h < 0) a.hit = 0; break; }
        case 'boss': { put(a, pt(a, a.at)); a.yaw = Math.sin(t * 0.5) * 0.9; idlePose(a, t); break; }
        default: { put(a, pt(a, a.at)); idlePose(a, t); }   // 묶음 연습 사람들은 아래에서 손·자세를 잡아요
      }
      u.body.rotation.y = spec.front ? faceFront(a.yaw) * 0.6 : spec.indoor ? faceFront(a.yaw) : a.yaw;
    }
    for (const d of drills) {
      const m = d.balls[0];
      if (d.kind === 'catch') {
        const { A, B } = d; lookAt(A, B); lookAt(B, A); A.t.userData.body.rotation.y = A.yaw; B.t.userData.body.rotation.y = B.yaw;
        d.t += dt * (d.med ? 0.42 : 0.55); if (d.t > 2) d.t -= 2; const go = d.t < 1, f = go ? d.t : d.t - 1; const S = go ? A : B, R = go ? B : A;
        arc(m, hand(S), hand(R), f, d.med ? 14 : 30, Math.max(2, S.s * (d.med ? 0.2 : 0.1)));
        const su = S.t.userData, ru = R.t.userData;
        if (d.med) { su.hL.position.y = su.hR.position.y = 0.75 + (f < 0.2 ? (0.2 - f) * 3 : 0); ru.hL.position.y = ru.hR.position.y = 0.75 + (f > 0.8 ? (f - 0.8) * 2 : 0); su.hL.position.z = su.hR.position.z = ru.hL.position.z = ru.hR.position.z = 0.3; }
        else { su.hR.position.y = 0.55 + (f < 0.15 ? (0.15 - f) * 4 : 0); ru.hL.position.y = 0.55 + (f > 0.8 ? (f - 0.8) * 2.5 : 0); }
      } else if (d.kind === 'bp') {
        const { pit, bat, cat, ofs } = d; lookAt(pit, bat); lookAt(cat, pit); ofs.forEach((o) => lookAt(o, bat));
        d.t += dt; if (d.t > 3.2) { d.t = 0; d.tgt = [1.2 + Math.random() * 0.9, 1.2 + Math.random() * 0.9]; }
        const t = d.t, pu = pit.t.userData, bu = bat.t.userData;
        pu.hR.position.y = t < 0.35 ? 0.55 + t * 2.4 : 0.55;
        const swing = t > 0.75 && t < 1.05 ? (t - 0.75) / 0.3 : t >= 1.05 && t < 1.5 ? 1 : 0;
        bat.yaw = 1.2 - swing * 2.6; bu.hL.position.set(0.05, 0.7, 0.25); bu.hR.position.set(0.25, 0.72, 0.22);
        if (t < 0.4) m.visible = false;
        else if (t < 0.9) { m.visible = true; arc(m, hand(pit), [bat.sx, bat.sy - bat.s * 0.6], (t - 0.4) / 0.5, 6, Math.max(2, pit.s * 0.1)); }
        else if (t < 2.4) { if (!d.hitDone) { d.hitDone = 1; opts.onPing?.(bat.sx, bat.sy - bat.s); } const g = P(...d.tgt); arc(m, [bat.sx, bat.sy - bat.s * 0.6], [g[0], g[1]], (t - 0.9) / 1.5, 120, Math.max(2, bat.s * 0.1)); }
        else { m.visible = false; d.hitDone = 0; }
        for (const o of ofs) o.t.userData.hL.position.y = t > 1.6 && t < 2.4 ? 1.1 : 0.55;
        cat.t.userData.body.position.y = -0.2;
        [pit, bat, cat, ...ofs].forEach((a) => (a.t.userData.body.rotation.y = a.yaw));
      } else if (d.kind === 'fungo') {
        const { coach, fs, fb } = d; const F = fs[d.i % fs.length];
        lookAt(coach, F); fs.forEach((o) => lookAt(o, coach)); lookAt(fb, F);
        d.t += dt; if (d.t > 2.6) { d.t = 0; d.i++; }
        const t = d.t, cu = coach.t.userData;
        coach.yaw += t < 0.25 ? -1.2 + (t / 0.25) * 1.8 : -1.2; cu.hL.position.set(0.05, 0.7, 0.25); cu.hR.position.set(0.25, 0.72, 0.22);
        const fu = F.t.userData; fu.body.position.y = t > 0.5 && t < 1.0 ? -0.18 : 0; fu.hL.position.y = t > 0.5 && t < 1.0 ? 0.25 : 0.55;
        if (t < 0.25) m.visible = false;
        else if (t < 0.95) { m.visible = true; const f = (t - 0.25) / 0.7; arc(m, [coach.sx, coach.sy - coach.s * 0.4], [F.sx, F.sy - F.s * 0.2], f, Math.abs(Math.sin(f * Math.PI * 3)) * 8, Math.max(2, coach.s * 0.1)); }
        else if (t < 1.2) m.visible = false;
        else if (t < 1.8) { m.visible = true; fu.hR.position.y = t < 1.35 ? 1.0 : 0.55; arc(m, hand(F), hand(fb), (t - 1.2) / 0.6, 22, Math.max(2, F.s * 0.1)); fb.t.userData.hL.position.y = 0.9; }
        else if (t < 2.4) { fb.t.userData.hL.position.y = 0.55; arc(m, hand(fb), hand(coach), (t - 1.8) / 0.6, 14, Math.max(2, fb.s * 0.1)); }
        else m.visible = false;
        [coach, ...fs, fb].forEach((a) => (a.t.userData.body.rotation.y = a.yaw));
      }
    }
  }

  // ───────── 낮·밤 ─────────
  function applyLight() {
    if (night) { hemi.color.set(0xb8c4ff); hemi.groundColor.set(0x2a2440); hemi.intensity = 1.0; sun.color.set(0xffe2b0); sun.intensity = 1.3; sun.position.set(0.2, 1, 0.9); }
    else { hemi.color.set(0xfff3e0); hemi.groundColor.set(0x6b5a48); hemi.intensity = 1.35; sun.color.set(0xffffff); sun.intensity = 1.6; sun.position.set(-0.6, 0.9, 1); }
  }
  applyLight();

  // 판 좌표(x, y)에서 가장 가까운 캐릭터를 찾아 통 튀게 하고, 할 말을 돌려줘요
  function hitAt(sx, sy) {
    let best = null, bd = 1e9;
    for (const a of actors) { const d = Math.hypot(sx - a.sx, sy - (a.sy - a.s * 0.7)); if (d < Math.max(18, a.s * 0.95) && d < bd) { bd = d; best = a; } }
    if (!best) return null;
    best.pop = 0.3; if (best.act === 'fan') best.boost = 2.5;
    const pool = (spec.lines && spec.lines[best.say]) || LINES[best.say] || LINES[best.act] || ['…'];
    return { role: best.act, say: best.say, s: best.s, line: pool[(Math.random() * pool.length) | 0], x: best.sx, y: best.sy - best.s * 1.7 };
  }

  let raf = 0, last = performance.now(), T = 0, alive = true;
  function loop(now) { if (!alive) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt; step(dt, T); PL.sync(dt, T); renderer.render(scene, cam); raf = requestAnimationFrame(loop); }
  raf = requestAnimationFrame(loop);
  return {
    hitAt,
    setScene(s) { spec = s || { cast: [] }; spawn(); },
    setNight(b) { night = !!b; applyLight(); },
    get count() { return actors.length; },
    dbg() { return actors.map((a) => ({ x: a.sx, y: a.sy, s: a.s, act: a.act, say: a.say })); },   // 자리·크기 (이름표를 머리 위에 붙일 때도 써요)   // 시험용: 사람 자리·크기
    dispose() { alive = false; cancelAnimationFrame(raf); PL.dispose(); renderer.dispose(); renderer.domElement.remove(); },
  };
}

// 얼굴 사진 (그림): 이름마다 늘 같은 얼굴 — 한글 이름은 한국 얼굴, 그 밖은 외국 얼굴, 맨머리(직원)는 직원 얼굴, 남색 모자·옷(감독·코치)은 코치 얼굴.
// 그림은 assets/ui/pl/hs 에 미리 칠해 둠 (_b 빨간 모자, _n 남색 모자, _bb 빨간 유니폼 전신, _bn 코치 점퍼 전신, _bd 직원 전신)
const HS = '../../assets/ui/pl/hs/', HSV = 1;
const HSN = new Set('c01 c02 c04 c05 c06 c07 c09 c10 c11 c12 c13 c14 c15 c17 c19 c20 c21 c22 c23 c24 c25 c26 c27 c28 c29 c30 c31 c32 c33 c34 c35 c36 c37 c38 c40 c41 c42 c43 c44 c45 c46 c47 f01 f02 f03 k01 k02 k03 k04 k05 k06 k07 k08 k09 k10 k11 k12 k13 k14 k15 k16 k17 k18 k19 k20 k21 k22 k23 k24 k25 k26 k27 k28 k29 k30 k31 k32 k33 k34 k35 k36 k37 k38 k39 k40 k41 k42 k43 k44 k45 k46 k47 k48 k49 k50 k51 k52 k53 k54 p01 p02 p03 p04 p05 p06 p07 p08 p09 p10 p11 p12 p13 p14 p15 p16 p17 p18 p19 p20'.split(' '));   // _n.webp 가 있는 얼굴
export function headShot(name, look = {}) {
  const f = hsPick(name, look); return HS + f.id + (f.staff ? '' : f.coach || (look.cap === C.navy && HSN.has(f.id)) ? '_n' : '_b') + '.webp?v=' + HSV;   // 남색 모자 그림(_n)은 코치 얼굴에만 있어요: 없는 선수 얼굴은 _b (상대 선수 얼굴이 빈 동그라미로 나오던 것)
}
// 아직 계약 전인 후보(스카우트 면담 유망주) 얼굴: 이름으로 약속해 두면 계약 뒤 명단·계약 장면도 같은 얼굴이에요 (rig.js promiseFace)
export function promiseShot(name, age) { return HS + promiseFace(name, age) + '_b.webp?v=' + HSV; }
// 머리부터 손발까지 한 장 (면담 판 왼쪽 아래 말하는 사람). headShot과 같은 얼굴이에요.
export function bodyShot(name, look = {}) {
  const f = hsPick(name, look); return HS + f.id + (f.staff ? '_bd' : f.coach ? '_bn' : '_bb') + '.webp?v=' + HSV;
}
