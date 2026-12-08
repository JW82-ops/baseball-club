// 3D 대한민국 리그 지도 — proto/league.html 시안을 게임 화면용 모듈로 옮긴 것
// 호출: js/ui/island-view.js의 leagueMap() → createKoreaMap(root, api)
// api.teams = [{id, city, short, color, color2, rank, w, l, me, icon}], api.games = [{home, away}] (오늘 경기), api.onTap(teamId)
// 반환: {apply, resize, pause, resume, dispose, focus, home}
import * as THREE from '../../lib/three/three.module.min.js';
import { OrbitControls } from '../../lib/three/OrbitControls.js';

const CITY_LL = {
  서울: [126.98, 37.57, 1, -1], 인천: [126.62, 37.46, -3.5, 0.5], 수원: [127.02, 37.26, 1.5, 3.5], 춘천: [127.73, 37.88], 청주: [127.49, 36.64], 대전: [127.38, 36.35],
  전주: [127.15, 35.82], 광주: [126.85, 35.16], 대구: [128.6, 35.87], 포항: [129.37, 36.03], 울산: [129.31, 35.54], 부산: [129.07, 35.18, 0.5, -1], 창원: [128.62, 35.24, -3, -1.5], 제주: [126.53, 33.5],
};
const THEMES = { beaver: 'port', owl: 'fortress', wolf: 'snow', rocket: 'science', fox: 'maple', phoenix: 'heat', whale: 'harbor', bunny: 'blossom', tanger: 'jeju' };
const RAIL = [['서울', '수원'], ['수원', '대전'], ['대전', '대구'], ['대구', '부산'], ['대전', '광주'], ['서울', '춘천'], ['대구', '창원'], ['창원', '부산'], ['서울', '인천'], ['대전', '청주'], ['대전', '전주'], ['대구', '포항'], ['부산', '울산']];

export function createKoreaMap(root, api = {}) {
root.classList.add('isl', 'kmap');
root.innerHTML = '<div class="km-stage"></div><div class="km-labels"></div>';
const stage = root.querySelector('.km-stage'), labels = root.querySelector('.km-labels');
const W = () => root.clientWidth || innerWidth, H = () => root.clientHeight || innerHeight;

let seed = 1945;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a) => a[(rnd() * a.length) | 0];
const jit = (a) => (rnd() - 0.5) * a;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const hex = (s) => parseInt(String(s || '#1d2b53').replace('#', ''), 16);

// ───────── 무대 ─────────
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x000000, 0);
stage.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -400, 600);
cam.position.set(21, 120, 78);
const controls = new OrbitControls(cam, renderer.domElement);
controls.enablePan = true; controls.enableDamping = true; controls.dampingFactor = 0.12; controls.screenSpacePanning = false;
controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
const PAN_BOUNDS = [-40, 75, -62, 66];
const _tgt = new THREE.Vector3();
function clampPan() {
  _tgt.copy(controls.target);
  controls.target.x = Math.min(PAN_BOUNDS[1], Math.max(PAN_BOUNDS[0], controls.target.x));
  controls.target.z = Math.min(PAN_BOUNDS[3], Math.max(PAN_BOUNDS[2], controls.target.z));
  controls.target.y = 0;
  cam.position.add(_tgt.subVectors(controls.target, _tgt));
}
controls.minZoom = 0.55; controls.maxZoom = 6; controls.minPolarAngle = 0.35; controls.maxPolarAngle = 1.1;
const HOME = new THREE.Vector3(21, 0, 2);
controls.target.copy(HOME);
const homeZoom = () => (W() < H() ? 0.86 : 0.95);
cam.zoom = homeZoom();
function frame() {
  const w = W(), h = H(), a = w / h, v = a < 1 ? 49 / a : Math.max(60, 49 / a);
  cam.left = -v * a; cam.right = v * a; cam.top = v; cam.bottom = -v; cam.updateProjectionMatrix();
  renderer.setSize(w, h);
}
let ro = null;
if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => frame()); ro.observe(root); }
scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x5d7a3a, 1.2));
const sun = new THREE.DirectionalLight(0xfff0d2, 2.0);
sun.position.set(-70, 110, 40); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006;
Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 360 });
scene.add(sun);
const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshLambertMaterial({ color: 0x3aa7d8, transparent: true, opacity: 0.93 }));
water.rotation.x = -Math.PI / 2; water.position.y = -2.3; scene.add(water);

const C = {
  navy: 0x1d2b53, gold: 0xffd23f, white: 0xf4f2ea, sand: 0xecdca8, sand2: 0xe3d29c,
  field: 0x4fae4a, field2: 0x60c257, gray: 0x9aa3b5, dark: 0x2a3350, trunk: 0x7a4b2a, leaf: 0x2f8a3c,
  g0: 0x86c95f, g0b: 0x7cbf57, g1: 0x62ad4b, g2: 0x4a9440, g3: 0x6f8063, g4: 0xe9eff3, river: 0x4ab0e0, city: 0xcfd3da, city2: 0xbfc5ce,
};
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const solidMat = new THREE.MeshLambertMaterial();
const lampMat = new THREE.MeshLambertMaterial({ color: 0xfff3c2, emissive: 0xffd27a, emissiveIntensity: 0.9 });
const m4 = new THREE.Matrix4(), col = new THREE.Color();
function inst(list, material, colored, shadow = true) {
  const im = new THREE.InstancedMesh(boxGeo, material, list.length);
  list.forEach((q, i) => { m4.makeScale(q[3], q[4], q[5]); m4.setPosition(q[0], q[1] + q[4] / 2, q[2]); im.setMatrixAt(i, m4); if (colored) im.setColorAt(i, col.setHex(q[6])); });
  im.castShadow = shadow; im.receiveShadow = true; return im;
}
function Builder() {
  const s = [], l = [], extra = [];
  return {
    box: (x, y, z, w, h, d, c) => s.push([x, y, z, w, h, d, c]),
    lamp: (x, y, z, w, h, d) => l.push([x, y, z, w, h, d]),
    add: (m) => extra.push(m),
    build() { const g = new THREE.Group(); if (s.length) g.add(inst(s, solidMat, true)); if (l.length) g.add(inst(l, lampMat, false, false)); extra.forEach((e) => g.add(e)); return g; },
  };
}
const disposeGroup = (g) => { if (!g) return; scene.remove(g); g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); };

// ───────── 대한민국 블록 지형 ─────────
const K = 20, LX = 0.81 * K;
const P = (lon, lat) => [(lon - 127.8) * LX, (36.0 - lat) * K];
const KOREA = [[126.10, 37.70], [126.68, 37.95], [127.10, 38.30], [127.60, 38.33], [128.10, 38.32], [128.36, 38.62], [128.55, 38.30], [128.90, 37.85], [129.20, 37.45], [129.35, 37.00], [129.45, 36.50], [129.45, 36.05], [129.58, 36.00], [129.40, 35.60], [129.25, 35.30], [129.10, 35.10], [128.75, 35.05], [128.50, 34.90], [128.30, 34.85], [127.90, 34.80], [127.60, 34.70], [127.30, 34.50], [126.90, 34.40], [126.55, 34.30], [126.35, 34.50], [126.25, 34.80], [126.40, 35.10], [126.50, 35.50], [126.60, 35.90], [126.50, 36.20], [126.40, 36.40], [126.15, 36.70], [126.30, 36.85], [126.55, 36.90], [126.65, 37.10], [126.70, 37.40], [126.55, 37.60]].map(([a, b]) => P(a, b));
const pip = (x, z, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const ELL = [
  [126.55, 33.38, 6.6, 3.4, 'jeju'], [130.87, 37.50, 1.4, 1.2, 'ulleung'], [131.86, 37.24, 0.7, 0.7, 'dokdo'], [131.90, 37.245, 0.6, 0.6, 'dokdo'],
  [126.10, 34.70, 1.2, 1, ''], [126.30, 34.15, 1.3, 1, ''], [127.05, 34.30, 1, 0.9, ''], [128.05, 34.65, 1.1, 0.9, ''], [125.95, 35.05, 0.9, 0.8, ''], [126.45, 37.45, 1.3, 1, ''],
].map(([lon, lat, rx, rz, id]) => { const [x, z] = P(lon, lat); return { x, z, rx, rz, id }; });
const inEll = (x, z) => ELL.find((e) => ((x - e.x) / e.rx) ** 2 + ((z - e.z) / e.rz) ** 2 <= 1);
const isLand = (x, z) => pip(x, z, KOREA) || !!inEll(x, z);
const segD = (px, pz, ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz, t = L2 ? Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / L2)) : 0; return Math.hypot(px - ax - vx * t, pz - az - vz * t); };
const RANGES = [[...P(128.45, 38.45), ...P(129.05, 36.25), 7.5, 4.2], [...P(128.55, 36.95), ...P(127.75, 35.4), 6, 3.2], [...P(127.73, 35.34), ...P(127.73, 35.34), 5, 3.4], [...P(126.53, 33.37), ...P(126.53, 33.37), 4.6, 4.4], [...P(130.87, 37.5), ...P(130.87, 37.5), 1.2, 1.6]];
const RIVERS = [
  [[128.3, 37.55], [127.6, 37.55], [127.2, 37.52], [126.95, 37.53], [126.65, 37.62]],
  [[128.7, 36.6], [128.55, 36.0], [128.45, 35.6], [128.75, 35.35], [128.95, 35.1]],
  [[127.6, 36.2], [127.35, 36.45], [127.1, 36.2], [126.75, 36.0]],
].map((r) => r.map(([a, b]) => P(a, b)));
const nearRiver = (x, z) => RIVERS.some((r) => r.some((p, i) => i > 0 && segD(x, z, ...r[i - 1], ...p) < 0.75));

// 도시 이름 → 월드 좌표
const CITIES = {};
for (const [ko, [lon, lat, ox = 0, oz = 0]] of Object.entries(CITY_LL)) { const [x, z] = P(lon, lat); CITIES[ko] = { ko, x: x + ox, z: z + oz, derby: ko === '제주' ? [-6, 0.5] : [0, -7] }; }
const flatR = (x, z) => Object.values(CITIES).some((c) => Math.hypot(x - c.x, z - c.z) < 4.2 || Math.hypot(x - c.x - c.derby[0], z - c.z - c.derby[1]) < 3.8);

function heightAt(x, z) {
  if (!isLand(x, z)) return -1;
  let h = 0;
  for (const [ax, az, bx, bz, w, top] of RANGES) h = Math.max(h, Math.max(0, 1 - segD(x, z, ax, az, bx, bz) / w) * top);
  h += (Math.sin(x * 0.7) + Math.cos(z * 0.55) + Math.sin((x + z) * 0.31)) * 0.35;
  if (flatR(x, z)) h = Math.min(h, 0.2);
  return Math.max(0, Math.min(5, Math.round(h)));
}
const tiles = [], tops = new Map();
for (let x = -34; x <= 70; x++) for (let z = -56; z <= 58; z++) {
  if (!isLand(x, z)) continue;
  const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => !isLand(x + a, z + c));
  let h = heightAt(x, z), top, c;
  const river = !edge && h <= 1 && nearRiver(x, z);
  if (river) { h = 0; top = -0.45; c = C.river; }
  else {
    top = h * 0.7;
    c = edge ? (((x + z) & 1) ? C.sand : C.sand2) : h === 0 ? (((x + z) & 1) ? C.g0 : C.g0b) : h === 1 ? C.g1 : h === 2 ? C.g2 : h === 3 ? C.g3 : C.g4;
    if (inEll(x, z)?.id === 'dokdo') { top = 1.6; c = C.g3; }
  }
  tops.set(`${x},${z}`, top);
  tiles.push([x, -3.2, z, 1, top + 3.2, 1, c]);
}
const terrain = inst(tiles, solidMat, true); scene.add(terrain);
const groundAt = (x, z) => tops.get(`${Math.round(x)},${Math.round(z)}`) ?? -2.1;

// KTX 선로 + 상시 운행 열차 한 대
const rail = Builder();
for (const [a, c] of RAIL) {
  const A = CITIES[a], Bc = CITIES[c]; if (!A || !Bc) continue;
  const len = Math.hypot(Bc.x - A.x, Bc.z - A.z);
  for (let s = 3.6; s < len - 3.6; s += 0.55) { const x = lerp(A.x, Bc.x, s / len), z = lerp(A.z, Bc.z, s / len); rail.box(x, groundAt(x, z) + 0.02, z, 0.32, 0.1, 0.32, 0x5b6070); }
}
scene.add(rail.build());
const train = (() => {
  const b = Builder();
  for (let i = 0; i < 3; i++) { b.box(0, 0, -i * 1.25, 0.7, 0.7, 1.15, C.white); b.box(0, 0.22, -i * 1.25, 0.72, 0.16, 1.17, 0x2f6fd6); }
  b.box(0, 0, 0.75, 0.7, 0.5, 0.4, C.white); b.box(0, 0.1, 0.95, 0.5, 0.3, 0.2, 0x2f6fd6);
  return b.build();
})();
scene.add(train);
const nbr = {};
for (const [a, c] of RAIL) { (nbr[a] ||= []).push(c); (nbr[c] ||= []).push(a); }
function cityPath(from, to) {
  const prev = { [from]: null }, q = [from];
  while (q.length) { const u = q.shift(); if (u === to) break; for (const v of nbr[u] || []) if (!(v in prev)) { prev[v] = u; q.push(v); } }
  const legs = []; let cur = to;
  while (prev[cur]) { legs.unshift([prev[cur], cur]); cur = prev[cur]; }
  return legs;
}
const trainRun = { legs: [], t: 0 };
function nextTrain() { const ks = Object.keys(CITIES).filter((c) => nbr[c]); const a = pick(ks), b = pick(ks.filter((c) => c !== a)); trainRun.legs = cityPath(a, b); trainRun.t = 0; }
nextTrain(); trainRun.t = rnd();

// ───────── 구단 도시 · 구장 ─────────
const flags = [];
function tree(b, x, z, leaf, leaf2, s = 1) { b.box(x, 0, z, 0.4, 0.9 * s, 0.4, C.trunk); b.box(x, 0.9 * s, z, 1.4 * s, 1.1 * s, 1.4 * s, leaf); b.box(x + 0.15, 1.9 * s, z, 0.8 * s, 0.7 * s, 0.8 * s, leaf2); }
function cityBlock(t) {
  const b = Builder(), R = 2.2, c1 = hex(t.color), c2 = hex(t.color2);
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.hypot(x, z) < 3.6) b.box(x, 0, z, 1, 0.08, 1, ((x + z) & 1) ? C.city : C.city2);
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) b.box(x, 0.08, z, 1, 0.1, 1, (x + z) & 1 ? C.field : C.field2);
  b.box(0, 0.18, 0.6, 0.9, 0.05, 0.9, 0xc98a4b);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R; b.box(x, 0.08, z, 0.9, 0.9, 0.9, c1); b.box(x, 0.98, z, 0.9, 0.25, 0.9, c2); }
  for (const [x, z] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) { b.box(x, 0, z, 0.15, 2.4, 0.15, C.gray); b.lamp(x, 2.4, z, 0.5, 0.3, 0.5); }
  b.box(2.6, 0, -0.5, 0.12, 3.4, 0.12, C.white);
  const fg = new THREE.BoxGeometry(1.3, 0.8, 0.06); fg.translate(0.65, 0, 0);
  const fm = new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ color: c1 })); fm.position.set(2.65, 3.0, -0.5); fm.castShadow = true; b.add(fm); flags.push(fm);
  const B = (x, z, w, h, d, c) => b.box(x, 0, z, w, h, d, c);
  switch (t.theme) {
    case 'metro': B(-3.4, -1.5, 1.2, 4, 1.2, 0x6f9fd0); B(-3.6, 0.4, 1, 3, 1, 0x9fb7d6); B(3.6, 1.6, 1, 2.6, 1, 0xb8c6dc); b.box(-3.4, 4, -1.5, 0.3, 1.4, 0.3, C.white); b.lamp(-3.4, 5.4, -1.5, 0.5, 0.4, 0.5); break;
    case 'port': B(-3.6, 0, 0.3, 3, 0.3, 0xffd23f); b.box(-2.8, 3, 0, 1.8, 0.25, 0.25, 0xffd23f); B(3.4, 0.5, 1.4, 0.8, 0.8, 0xff7a2f); b.box(3.4, 0.8, 0.5, 1.4, 0.8, 0.8, 0x2f7fd6); B(3.4, -0.6, 1.4, 0.8, 0.8, 0x6fae4f); break;
    case 'fortress': for (let i = -3; i <= 3; i++) B(i, -3.6, 1, 0.9, 0.6, 0x9a9686); B(0, -3.6, 1.4, 1.5, 0.8, 0x8a8576); b.box(0, 1.5, -3.6, 1.8, 0.35, 1.1, C.dark); B(3.6, 1.5, 1, 3.4, 1, 0x7a8db0); break;
    case 'snow': for (const [x, z] of [[-3.6, -1], [3.5, 1.8], [-3, 2.6]]) { b.box(x, 0, z, 0.3, 0.5, 0.3, C.trunk); b.box(x, 0.5, z, 1.1, 0.8, 1.1, 0x2f6b3c); b.box(x, 1.3, z, 0.6, 0.5, 0.6, C.white); } B(3.4, -1.5, 0.7, 0.7, 0.7, C.white); b.box(3.4, 0.7, -1.5, 0.5, 0.5, 0.5, C.white); break;
    case 'science': B(-3.4, -1, 0.9, 4.2, 0.9, C.white); b.box(-3.4, 4.2, -1, 0.6, 0.8, 0.6, 0xd9473b); b.box(-3.4, 0, -1.6, 0.4, 1.2, 0.4, C.gray); B(3.5, 1, 1.8, 1.2, 1.8, 0xc0c6cf); b.box(3.5, 1.2, 1, 1.2, 0.6, 1.2, 0xc0c6cf); break;
    case 'maple': for (const [x, z] of [[-3.5, -1], [3.5, 1.5], [-3, 2.4], [3, -2.4]]) tree(b, x, z, pick([0xe8662f, 0xd4542f, 0xf2a13e]), 0xf2c14e); break;
    case 'heat': for (const [x, z] of [[-3.5, -1], [3.4, 1.6]]) tree(b, x, z, C.leaf, 0xd9342b); B(-3, 2.6, 0.4, 1.4, 0.4, C.dark); b.lamp(-3, 1.4, 2.6, 0.6, 0.6, 0.6); B(3.3, -2.3, 1, 2, 1, 0xd9a07a); break;
    case 'harbor': for (let i = 0; i < 4; i++) b.box(3.6, i * 1, -1.5, 0.9, 1, 0.9, i & 1 ? C.white : 0xd9473b); b.lamp(3.6, 4, -1.5, 0.7, 0.5, 0.7); for (const x of [-3.6, -2.6]) { b.box(x, 0, 2.6, 0.08, 0.9, 0.08, C.white); b.box(x, 0.9, 2.6, 0.9, 0.12, 0.9, x < -3 ? 0xd9473b : 0xffd23f); } break;
    case 'blossom': for (const [x, z] of [[-3.5, -1], [3.5, 1.5], [-3, 2.4], [3, -2.4], [0, -3.4]]) tree(b, x, z, 0xffb7d5, 0xff9ec4); break;
    case 'jeju': for (const [x, z] of [[-3.4, -1], [3.4, 1.6], [-2.8, 2.4]]) { b.box(x, 0, z, 0.3, 0.6, 0.3, C.trunk); b.box(x, 0.6, z, 1, 0.8, 1, 0x2f8a3c); for (let k = 0; k < 3; k++) b.box(x + jit(0.8), 0.9 + rnd() * 0.5, z + jit(0.8), 0.25, 0.25, 0.25, 0xff9a1f); } B(3.4, -2, 0.6, 1.2, 0.5, 0x6b6870); b.box(3.4, 1.2, -2, 0.7, 0.5, 0.6, 0x6b6870); break;
    default: B(-3.4, -1.5, 1.1, 2.6, 1.1, 0xb8c6dc); B(3.5, 1.5, 1, 2, 1, 0x9fb7d6); break;
  }
  return b.build();
}

// ───────── 원정 이동 (오늘 경기: 원정팀이 홈 도시로) ─────────
function makeBus(t) {
  const b = Builder(), c1 = hex(t.color), c2 = hex(t.color2);
  b.box(0, 0.25, 0, 1.1, 0.9, 2.0, c1); b.box(0, 1.15, 0, 1.12, 0.16, 2.02, c2 === 0xffffff ? 0xeef2f6 : c2);
  for (const sx of [-0.56, 0.56]) b.box(sx, 0.62, 0.05, 0.03, 0.34, 1.5, 0xbfe3ff);
  b.box(0, 0.62, 1.01, 0.86, 0.38, 0.03, 0xbfe3ff); b.lamp(-0.35, 0.35, 1.02, 0.18, 0.12, 0.03); b.lamp(0.35, 0.35, 1.02, 0.18, 0.12, 0.03);
  for (const sx of [-0.5, 0.5]) for (const sz of [-0.6, 0.6]) b.box(sx, 0, sz, 0.22, 0.42, 0.42, C.dark);
  const g = b.build(); g.scale.setScalar(1.5); return g;
}
function makePlane(t) {
  const b = Builder(), c1 = hex(t.color);
  b.box(0, 0, 0, 0.6, 0.6, 2.6, C.white); b.box(0, 0.05, 0, 0.62, 0.14, 2.62, c1); b.box(0, 0, 0.15, 3, 0.1, 0.7, C.white);
  b.box(0, 0.5, -1.05, 0.1, 0.8, 0.5, c1); b.box(0, 0.05, -1.05, 1.2, 0.08, 0.35, C.white); b.box(0, 0.12, 1.32, 0.4, 0.25, 0.06, 0xbfe3ff);
  const g = b.build(); g.scale.setScalar(1.7); return g;
}

// ───────── 구단 배치 · 이름표 ─────────
const T = {};            // id → {d, g, lbl, x, z, h, bus, plane, chip}
let trips = [], cycleT = 0;
const CYCLE = 22;
const lblHtml = (t) => `${t.icon || '⚾'}<span class="nm"> ${t.city} ${t.short}</span><em>${t.rank}위</em>`;
function pillar(d) {
  const b = Builder(), n = (d.w || 0) + (d.l || 0), pct = n ? d.w / n : 0.5, h = 2 + Math.pow(pct, 1.4) * 22, c1 = hex(d.color), c2 = hex(d.color2);
  b.box(0, 0, 0, 2.6, 0.4, 2.6, C.dark);
  b.box(0, 0.4, 0, 2, h, 2, c1);
  for (let y = 1.4; y < h; y += 2) b.box(0, y, 0, 2.08, 0.3, 2.08, c2);
  b.box(0, 0.4 + h, 0, 2.3, 0.45, 2.3, d.rank === 1 ? 0xffd23f : C.white);
  if (d.me || d.rank === 1) b.lamp(0, 0.85 + h, 0, 1, 1, 1);
  const g = b.build(); g.userData.tid = d.id; return g;
}
function removeTeam(o) { disposeGroup(o.pil); disposeGroup(o.g); disposeGroup(o.bus); disposeGroup(o.plane); o.lbl.remove(); o.chip.remove(); }
function apply(teams, games = []) {
  const byCity = {};
  for (const t of teams) (byCity[t.city] ||= []).push(t);
  const keep = new Set(teams.map((t) => t.id));
  for (const id of Object.keys(T)) if (!keep.has(id)) { removeTeam(T[id]); delete T[id]; }
  for (const d of teams) {
    const c = CITIES[d.city] || CITIES['서울'];
    const second = (byCity[d.city] || []).length > 1 && d.me;
    const x = c.x + (second ? c.derby[0] : 0), z = c.z + (second ? c.derby[1] : 0);
    const sig = `${d.color}${d.color2}${d.city}${d.me ? 1 : 0}`;
    let o = T[d.id];
    if (!o || o.sig !== sig) {
      if (o) removeTeam(o);
      o = T[d.id] = { sig };
      const bd = { ...d, theme: d.me ? 'metro' : (THEMES[d.id] || 'metro') };
      o.g = cityBlock(bd); o.g.userData.tid = d.id; scene.add(o.g);
      o.lbl = document.createElement('button'); o.lbl.onclick = (e) => { e.stopPropagation(); api.onTap?.(d.id); }; labels.appendChild(o.lbl);
      o.bus = makeBus(d); o.plane = makePlane(d); o.bus.visible = o.plane.visible = false; scene.add(o.bus, o.plane);
      o.chip = document.createElement('div'); o.chip.style.display = 'none'; labels.appendChild(o.chip);
    }
    const ps = `${d.w}-${d.l}-${d.rank}-${d.color}-${d.me ? 1 : 0}`;
    if (!o.pil || o.ps !== ps) { if (o.pil) disposeGroup(o.pil); o.ps = ps; o.pil = pillar(d); scene.add(o.pil); }
    o.pil.position.set(x - 5.6, groundAt(x - 5.6, z + 1.2), z + 1.2);
    o.d = d; o.x = x; o.z = z; o.city = d.city;
    o.g.position.set(x, groundAt(x, z), z); o.h = o.g.position.y + 5.2;
    o.lbl.className = `lbl${d.me ? ' me' : ''}`; o.lbl.innerHTML = lblHtml(d);
    o.chip.className = `vchip${d.me ? ' me' : ''}`; o.chip.textContent = d.me ? `${d.icon || '⚾'} 우리` : (d.icon || '⚾');
  }
  trips = [];
  for (const g of games) {
    const a = T[g.away], h = T[g.home]; if (!a || !h) continue;
    const air = a.city === '제주' || h.city === '제주';
    const hc = CITIES[h.city] || CITIES['서울'];
    const park = [hc.x + 4.4, hc.z + 1.6];
    trips.push({ o: a, from: [a.x, a.z], to: park, air, u: 0, len: Math.hypot(park[0] - a.x, park[1] - a.z) || 1 });
  }
  cycleT = 0;
  for (const o of Object.values(T)) { o.bus.visible = o.plane.visible = false; o.chip.style.display = 'none'; }
}
function stepTrips(dt, t) {
  cycleT += dt;
  if (cycleT > CYCLE) { cycleT = 0; for (const tr of trips) tr.u = 0; }
  for (const tr of trips) {
    const o = tr.o;
    tr.u = Math.min(1, tr.u + ((tr.air ? 13 : 6.5) * dt) / tr.len);
    const x = lerp(tr.from[0], tr.to[0], tr.u), z = lerp(tr.from[1], tr.to[1], tr.u), dx = tr.to[0] - tr.from[0], dz = tr.to[1] - tr.from[1];
    const moving = tr.u < 1;
    o.chip.style.display = moving ? '' : 'none';
    if (tr.air) {
      o.plane.visible = moving; o.bus.visible = !moving;
      if (moving) { o.plane.position.set(x, Math.max(0, groundAt(x, z)) + 0.6 + Math.sin(Math.PI * tr.u) * 12, z); o.plane.rotation.set(Math.cos(Math.PI * tr.u) * -0.25, Math.atan2(dx, dz), 0, 'YXZ'); }
      else { o.bus.position.set(tr.to[0], Math.max(0, groundAt(tr.to[0], tr.to[1])) + 0.12, tr.to[1]); o.bus.rotation.set(0, Math.atan2(dx, dz), 0); }
    } else {
      o.plane.visible = false; o.bus.visible = true;
      o.bus.position.set(x, Math.max(0, groundAt(x, z)) + 0.12 + (moving ? Math.abs(Math.sin(t * 12)) * 0.12 : 0), z); o.bus.rotation.set(0, Math.atan2(dx, dz), 0);
    }
  }
}

// 바다 이름
const SEAS = [['서 해', 125.3, 36.2, ''], ['동 해', 130.2, 36.9, ''], ['남 해', 127.9, 34.0, ''], ['울릉도', 130.87, 37.62, 'sm'], ['독도', 131.88, 37.36, 'sm'], ['제주도', 126.3, 33.05, 'sm']].map(([n, lon, lat, cls]) => {
  const el = document.createElement('div'); el.className = `sea ${cls}`; el.textContent = n; labels.appendChild(el); const [x, z] = P(lon, lat); return { el, x, z };
});

// 카메라 이동
let fly = null;
function flyTo(t, z) { fly = { t: 0, ft: controls.target.clone(), tt: t.clone(), fz: cam.zoom, tz: z, off: cam.position.clone().sub(controls.target) }; }
function focus(id) { const o = T[id]; if (!o) return; flyTo(new THREE.Vector3(o.x, 1, o.z), 2.6); }
function home() { flyTo(HOME, homeZoom()); }

// 탭 (구장 블록을 눌러도 구단 정보가 열려요)
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let press = null;
renderer.domElement.addEventListener('pointerdown', (e) => { press = { x: e.clientX, y: e.clientY, t: performance.now() }; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!press) return;
  const tap = Math.hypot(e.clientX - press.x, e.clientY - press.y) < 8 && performance.now() - press.t < 450; press = null;
  if (!tap) return;
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam);
  const hits = ray.intersectObjects(Object.values(T).map((o) => o.g), true);
  if (hits.length) { let o = hits[0].object; while (o && !o.userData.tid) o = o.parent; if (o) api.onTap?.(o.userData.tid); }
});

// ───────── 루프 ─────────
const clock = new THREE.Clock(), v3 = new THREE.Vector3();
let running = true;
function stepTrain(dt) {
  if (!trainRun.legs.length) nextTrain();
  const leg = trainRun.legs[0]; if (!leg) return;
  const A = CITIES[leg[0]], B = CITIES[leg[1]], len = Math.hypot(B.x - A.x, B.z - A.z);
  trainRun.t += (6 * dt) / len;
  if (trainRun.t >= 1) { trainRun.legs.shift(); trainRun.t = 0; return; }
  const x = lerp(A.x, B.x, trainRun.t), z = lerp(A.z, B.z, trainRun.t);
  train.position.set(x, Math.max(-1.9, groundAt(x, z)) + 0.1, z); train.rotation.y = Math.atan2(B.x - A.x, B.z - A.z);
}
function loop() {
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
  if (fly) { fly.t = Math.min(1, fly.t + dt / 0.8); const e = ease(fly.t); controls.target.lerpVectors(fly.ft, fly.tt, e); cam.position.copy(controls.target).add(fly.off); cam.zoom = lerp(fly.fz, fly.tz, e); cam.updateProjectionMatrix(); if (fly.t >= 1) fly = null; }
  stepTrain(dt); stepTrips(dt, t);
  flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 3 + i) * 0.35; });
  water.position.y = -2.3 + Math.sin(t * 0.8) * 0.05;
  controls.update(); clampPan();
  root.classList.toggle('far', cam.zoom < 1.5);
  renderer.render(scene, cam);
  const w = W(), h = H();
  for (const o of Object.values(T)) { v3.set(o.x, o.h, o.z).project(cam); o.lbl.style.transform = `translate(${(v3.x * 0.5 + 0.5) * w}px, ${(-v3.y * 0.5 + 0.5) * h}px) translate(-50%, -100%)`; }
  for (const tr of trips) { const o = tr.o; if (o.chip.style.display === 'none') continue; const g = tr.air ? o.plane : o.bus; v3.set(g.position.x, g.position.y + 1.6, g.position.z).project(cam); o.chip.style.transform = `translate(${(v3.x * 0.5 + 0.5) * w}px, ${(-v3.y * 0.5 + 0.5) * h}px) translate(-50%, -100%)`; }
  for (const s of SEAS) { v3.set(s.x, 0, s.z).project(cam); s.el.style.transform = `translate(${(v3.x * 0.5 + 0.5) * w}px, ${(-v3.y * 0.5 + 0.5) * h}px) translate(-50%, -50%)`; }
}
frame();
apply(api.teams || [], api.games || []);
renderer.setAnimationLoop(loop);
return {
  apply,
  resize: frame,
  pause() { if (running) { running = false; renderer.setAnimationLoop(null); } },
  resume() { if (!running) { running = true; clock.getDelta(); renderer.setAnimationLoop(loop); frame(); } },
  dispose() { running = false; renderer.setAnimationLoop(null); ro?.disconnect(); renderer.dispose(); renderer.forceContextLoss?.(); root.innerHTML = ''; root.classList.remove('isl', 'kmap'); },
  focus, home,
};
}
