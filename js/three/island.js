// 3D 구단 섬 — proto/campus.html 시안을 게임 화면용 모듈로 옮긴 것
// createIsland(root, api): root 안에 섬을 그리고, 건물을 누르면 api.onTap(id)로 알려요
import * as THREE from '../../lib/three/three.module.min.js';
import { OrbitControls } from '../../lib/three/OrbitControls.js';
import { createRivals, ISLAND_R } from './rivals.js';

const HUD = `<div id="stage"></div><div id="labels"></div><div id="toast"></div>
<div id="walkui" hidden><div id="joy"><i></i></div><button id="wMap" aria-label="지도 · 빠른 이동"><canvas width="152" height="152"></canvas><span>🗺️</span></button><button id="wAct" hidden></button><button id="wAct2" hidden></button><div id="wMenu" hidden></div></div>
<div class="isl-hidden" hidden><button id="bMoney"></button><button id="bDev"></button><div id="dev"><div id="seg"></div><div id="tseg"></div></div>
<div id="iseg"></div><div id="clock"></div><div id="score"></div><button id="bSeason"></button><button id="bPlay"></button><div id="sheet"></div></div>`;

export function createIsland(root, api = {}) {
root.classList.add('isl');
root.innerHTML = HUD;
const $ = (id) => root.querySelector('#' + id);
const W = () => root.clientWidth || innerWidth, H = () => root.clientHeight || innerHeight;
const EXT = !!api.onTap;


let seed = 20261207;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a) => a[(rnd() * a.length) | 0];
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

// ───────── 무대 ─────────
const stage = $('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x000000, 0);
stage.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -300, 500);
cam.position.set(80, 94, 45);
const controls = new OrbitControls(cam, renderer.domElement);
controls.enablePan = true; controls.enableDamping = true; controls.dampingFactor = 0.12;
// 한 손가락 = 지도 끌어서 이동 · 두 손가락 = 확대/회전 (마우스: 왼쪽 이동 · 오른쪽 회전)
controls.screenSpacePanning = false;
controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
const PAN_HOME = [-42, 88, -36, 60];
let PAN_BOUNDS = PAN_HOME;
const _tgt = new THREE.Vector3();
function clampPan() {
  _tgt.copy(controls.target);
  controls.target.x = Math.min(PAN_BOUNDS[1], Math.max(PAN_BOUNDS[0], controls.target.x));
  controls.target.z = Math.min(PAN_BOUNDS[3], Math.max(PAN_BOUNDS[2], controls.target.z));
  controls.target.y = 0;
  cam.position.add(_tgt.subVectors(controls.target, _tgt));
}
controls.minZoom = 0.8; controls.maxZoom = 5;
controls.minPolarAngle = 0.4; controls.maxPolarAngle = 1.15;
const HOME_T = new THREE.Vector3(0, 0, 2);
controls.target.copy(HOME_T);
const openCount = () => ZONES.filter((z) => z.open).length;
const ZK = EXT ? 1.5 : 1; // 게임 화면의 섬 창은 작아서 더 가까이
const homeZoom = () => { const pt = W() < H(); return ZK * (ZB.team.open ? (pt ? 0.84 : 0.72) : (pt ? 1.3 : 1.0)); };
const homeTarget = () => (ZB.team.open ? new THREE.Vector3(28, 0, 15) : HOME_T);
cam.zoom = ZK * (W() < H() ? 1.3 : 1.0);
let lastWH = '';
function frame() {
  const w = W(), h = H(), a = w / h;
  // 크기가 그대로면 캔버스를 다시 만들지 않아요 (아이폰은 스크롤할 때마다 resize가 와서, 매번 지우면 화면이 깜빡여요)
  if (`${w}x${h}x${renderer.getPixelRatio()}` === lastWH) return;
  lastWH = `${w}x${h}x${renderer.getPixelRatio()}`;
  const v = a < 1 ? 45 / a : Math.max(34, 45 / a);
  cam.left = -v * a; cam.right = v * a; cam.top = v; cam.bottom = -v;
  cam.updateProjectionMatrix();
  renderer.setSize(w, h);
}
addEventListener('resize', frame);
const offs = [() => removeEventListener('resize', frame)];
// 폰이 3D 화면(WebGL)을 끊으면 알려서 섬을 새로 만들게 해요
const onLost = (e) => { e.preventDefault(); renderer.setAnimationLoop(null); setTimeout(() => api.onLost?.(), 0); };
renderer.domElement.addEventListener('webglcontextlost', onLost);
offs.push(() => renderer.domElement.removeEventListener('webglcontextlost', onLost));

const hemi = new THREE.HemisphereLight(0xeaf6ff, 0x5d7a3a, 1.2);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d2, 2.0);
sun.position.set(-50, 80, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0006;
Object.assign(sun.shadow.camera, { left: -74, right: 74, top: 74, bottom: -74, near: 1, far: 300 });
scene.add(sun);

const C = {
  grass1: 0x7cc35c, grass2: 0x72b955, field1: 0x4fae4a, field2: 0x60c257, sand: 0xecdca8, path: 0xe8d29c, path2: 0xdcc58c,
  plaza: 0xddd6c8, plaza2: 0xcfc7b6, soil: 0x8a5a33, soil2: 0x74492a, rock: 0x737885, rock2: 0x5f6370,
  navy: 0x1d2b53, gold: 0xffd23f, cream: 0xf3ead6, brick: 0xb85a40, white: 0xf4f2ea, wood: 0x9a6a3f, wood2: 0x7d5230,
  red: 0xd9473b, red2: 0xa8392f, mint: 0x93d3bd, glass: 0x6f9fd0, dirt: 0xc98a4b, dirt2: 0xb97a3e, gray: 0x9aa3b5, gray2: 0x7d879b,
  dark: 0x2a3350, leaf: 0x2f8a3c, leaf2: 0x45a84d, trunk: 0x7a4b2a, orange: 0xff7a2f, skin: 0xf2c28f, water: 0x3aa7d8, sky: 0x5fb3ff,
  pipe: 0x8a93a8, plank: 0xd8a25a, asphalt: 0x4a4f5c,
};
if (api.colors) { C.navy = api.colors[0]; C.gold = api.colors[1]; }
const CROWD = [C.navy, C.gold, C.white, C.navy, 0xff7a59, C.sky, C.gold];

// ───────── 블록 빌더 ─────────
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const solidMat = new THREE.MeshLambertMaterial();
const winMat = new THREE.MeshLambertMaterial({ color: 0x8cc8f0, emissive: 0xffc96b, emissiveIntensity: 0 });
const lampMat = new THREE.MeshLambertMaterial({ color: 0xfff3c2, emissive: 0xfff0a8, emissiveIntensity: 0.25 });
const flagMat = new THREE.MeshLambertMaterial({ color: C.gold });
const darkMat = new THREE.MeshLambertMaterial({ color: C.dark });
const grayMat = new THREE.MeshLambertMaterial({ color: C.gray });
const m4 = new THREE.Matrix4(), col = new THREE.Color();
function inst(list, material, colored, shadow = true) {
  const im = new THREE.InstancedMesh(boxGeo, material, list.length);
  list.forEach((q, i) => {
    m4.makeScale(q[3], q[4], q[5]); m4.setPosition(q[0], q[1] + q[4] / 2, q[2]);
    im.setMatrixAt(i, m4);
    if (colored) im.setColorAt(i, col.setHex(q[6]));
  });
  im.castShadow = shadow; im.receiveShadow = true;
  return im;
}
let flags = [];
function Builder() {
  const s = [], w = [], l = [], extra = [];
  return {
    box: (x, y, z, W, H, D, c) => s.push([x, y, z, W, H, D, c]),
    win: (x, y, z, W, H, D) => w.push([x, y, z, W, H, D]),
    lamp: (x, y, z, W, H, D) => l.push([x, y, z, W, H, D]),
    add: (m) => extra.push(m),
    flag(x, y, z) { const g = new THREE.BoxGeometry(1.4, 0.9, 0.08); g.translate(0.7, 0, 0); const m = new THREE.Mesh(g, flagMat); m.position.set(x, y, z); m.castShadow = true; extra.push(m); flags.push(m); },
    build(shadow = true) {
      const g = new THREE.Group();
      if (s.length) g.add(inst(s, solidMat, true, shadow));
      if (w.length) g.add(inst(w, winMat, false, false));
      if (l.length) g.add(inst(l, lampMat, false, false));
      extra.forEach((e) => g.add(e));
      return g;
    },
  };
}
function windowsAround(b, W, D, y, xs, sides = 'fsl') {
  for (const x of xs) {
    if (sides.includes('f')) b.win(x, y, D / 2, 0.9, 1, 0.14);
    if (sides.includes('b')) b.win(x, y, -D / 2, 0.9, 1, 0.14);
  }
  const zs = xs.filter((x) => Math.abs(x) < D / 2 - 0.6);
  for (const z of zs) {
    if (sides.includes('s')) b.win(W / 2, y, z, 0.14, 1, 0.9);
    if (sides.includes('l')) b.win(-W / 2, y, z, 0.14, 1, 0.9);
  }
}

// ───────── 건물 정의: 메뉴 = 건물 ─────────
const RX = 34, RZ = 27;
const inIsland = (x, z) => { const nx = x / RX, nz = z / RZ; const jag = (Math.sin(x * 1.3) + Math.cos(z * 1.7)) * 0.03; return nx ** 4 + nz ** 4 < 1 + jag; };
const PLAZA = new THREE.Vector3(0, 0, 6);
const BUILDINGS = [
  // 🏟️ 홈구장 섬 — 팬 · 비즈니스 (팬샵·먹거리는 구장 레벨 따라 주변에 생김)
  { id: 'stadium', icon: '🏟️', name: '가디언즈 파크', sub: '홈구장 · 경기 · 팬샵 · 먹거리', x: 0, z: -13, w: 30, d: 23, base: 30, fn: stadium, rect: [-16, 16, -22, 0], door: [0, 0.5], lz: -11, sc: [0, 10, 14, 6] },
  { id: 'front', icon: '🏢', name: '프런트', sub: '운영 · 스카우트 · 스폰서', x: -18, z: 5, w: 8, d: 8, base: 12, fn: front },
  { id: 'hof', icon: '🏛️', name: '역사관', sub: '명예의 전당', x: 17, z: 6, w: 8, d: 6, base: 25, fn: hof, req: ['stadium', 3] },
  { id: 'camp', icon: '📦', name: '임시 훈련장', sub: '컨테이너 라커룸 · 간이 훈련', x: -22, z: -10, w: 10, d: 10, base: 0, fn: camp, fixed: true },
  // 🏕️ 선수단 섬 — 육성 · 생활 (의무실·과학센터는 본관, 아카데미는 2군 구장 안으로)
  { id: 'club', icon: '🧢', name: '선수단 본관', sub: '로스터 · 코치 · 의무실', x: 48, z: 28, w: 14, d: 7, base: 15, fn: clubhouse, sc: [1.5, 0, 12, 6.4], zone: 'team' },
  { id: 'train', icon: '💪', name: '훈련장', sub: '선수 육성', x: 66, z: 26, w: 10, d: 8, base: 10, fn: training, zone: 'team' },
  { id: 'dorm', icon: '🛏️', name: '선수 숙소', sub: '사기 · 생활', x: 60, z: 42, w: 9, d: 6, base: 10, fn: dorm, zone: 'team', req: ['club', 2] },
  { id: 'farm', icon: '🌱', name: '2군 구장', sub: '퓨처스 · 아카데미', x: 71, z: 37, w: 10, d: 10, base: 20, fn: farm, zone: 'team', req: ['club', 2] },
];
const FAN_STREET = [[-13, -3, 10.5, 18], [3, 13, 9.5, 19]];
// 확장 지역: 바다 매립 · 다리로 잇는 섬
const ZONES = [
  { id: 'team', icon: '🏕️', name: '선수단 섬', sub: '훈련 · 숙소 · 2군 — 선수들의 집', cx: 58, cz: 33, rx: 22, rz: 17, plaza: [58, 33], entry: [38.5, 22], via: [[31, 17.5]], bridge: [31, 17.5, 38.5, 22], cost: 300, weeks: 8, req: ['stadium', 2] },
];
const ZB = Object.fromEntries(ZONES.map((z) => [z.id, z]));
const jit = (a) => (rnd() - 0.5) * a;
function pathTo(b) {
  const start = [[PLAZA.x + jit(4), PLAZA.z + jit(4)]];
  if (!b.zone) return [...start, [b.door[0] + jit(2.4), b.door[1] + jit(2.4)]];
  const z = ZB[b.zone];
  return [...start, ...z.via, ...(z.bridge ? [[z.bridge[2], z.bridge[3]]] : []), ...(z.plaza ? [[z.plaza[0] + jit(4), z.plaza[1] + jit(4)]] : []), [b.door[0] + jit(1.4), b.door[1] + jit(1.4)]];
}
function backPath(zid) { const z = ZB[zid]; return [...(z.plaza ? [[z.plaza[0] + jit(3), z.plaza[1] + jit(3)]] : []), ...(z.bridge ? [[z.bridge[2], z.bridge[3]]] : []), ...z.via.slice().reverse()]; }
const teamOpen = () => ZB.team.open && ZB.team.rise === undefined;
const BY = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));
for (const b of BUILDINGS) {
  const ref = b.zone ? (ZB[b.zone].plaza ?? ZB[b.zone].entry) : [PLAZA.x, PLAZA.z];
  const dx = ref[0] - b.x, dz = ref[1] - b.z;
  if (b.id === 'stadium') b.rot = 0;
  else if (Math.abs(dx) > Math.abs(dz)) b.rot = dx > 0 ? Math.PI / 2 : -Math.PI / 2;
  else b.rot = dz > 0 ? 0 : Math.PI;
  const side = Math.abs(Math.sin(b.rot)) > 0.5;
  const fw = side ? b.d : b.w, fd = side ? b.w : b.d;
  b.rect ??= [b.x - fw / 2 - 1, b.x + fw / 2 + 1, b.z - fd / 2 - 1, b.z + fd / 2 + 1];
  if (!b.door) { const depth = b.d / 2 + 0.8; b.door = [b.x + Math.sin(b.rot) * depth, b.z + Math.cos(b.rot) * depth]; }
}
const cost = (b, n) => Math.round(b.base * n ** 1.5);
const weeksFor = (n) => 2 + n;

// ───────── 섬 지형 ─────────
const segs = BUILDINGS.filter((b) => !b.zone).map((b) => [PLAZA.x, PLAZA.z, b.door[0], b.door[1]]);
for (const z of ZONES) { const pts = [[PLAZA.x, PLAZA.z], ...z.via]; for (let i = 0; i < pts.length - 1; i++) segs.push([...pts[i], ...pts[i + 1]]); }
const segDist = (px, pz, [ax, az, bx, bz]) => { const vx = bx - ax, vz = bz - az; const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz))); return Math.hypot(px - ax - vx * t, pz - az - vz * t); };
const inRect = (x, z, r, m = 0) => x >= r[0] - m && x <= r[1] + m && z >= r[2] - m && z <= r[3] + m;
const tiles = [], free = [], grassIdx = [];
for (let x = -RX - 1; x <= RX + 1; x++) {
  for (let z = -RZ - 1; z <= RZ + 1; z++) {
    if (!inIsland(x, z)) continue;
    const e1 = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => !inIsland(x + a, z + c));
    const e2 = !e1 && [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, c]) => !inIsland(x + a, z + c));
    let c = ((x + z) & 1) ? C.grass1 : C.grass2, kind = 'grass';
    if (e1 || e2) { c = ((x * 3 + z) & 1) ? C.sand : 0xe3d29c; kind = 'beach'; }
    else if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < 4.6) { c = ((x + z) & 1) ? C.plaza : C.plaza2; kind = 'plaza'; }
    else if (segs.some((s) => segDist(x, z, s) < 1.05)) { c = ((x * 5 + z * 3) % 4) ? C.path : C.path2; kind = 'path'; }
    if (kind === 'grass') grassIdx.push([tiles.length, (x + z) & 1]);
    tiles.push([x, -1, z, 1, 1, 1, c]);
    if (e1) {
      const depth = 4 + Math.floor((Math.sin(x * 0.9) + Math.cos(z * 1.1) + 2) * 1.1);
      for (let y = -2; y >= -depth; y--) tiles.push([x, y, z, 1, 1, 1, y > -3 ? ((y & 1) ? C.soil : C.soil2) : ((y & 1) ? C.rock : C.rock2)]);
    }
    if (kind === 'grass' && !BUILDINGS.some((b) => inRect(x, z, b.rect, 0.5)) && !FAN_STREET.some((r) => inRect(x, z, r, 0.5))) free.push([x, z]);
  }
}
const tilesMesh = inst(tiles, solidMat, true);
scene.add(tilesMesh);
const zoneLand = (z, x, q) => { const nx = (x - z.cx) / z.rx, nz = (q - z.cz) / z.rz; return nx ** 4 + nz ** 4 < 1 + (Math.sin(x * 1.1) + Math.cos(q * 1.4)) * 0.03 && !inIsland(x, q); };
for (const z of ZONES) {
  const solid = (x, q) => zoneLand(z, x, q) || inIsland(x, q);
  const zb = BUILDINGS.filter((b) => b.zone === z.id);
  const zsegs = [];
  const pts = [[PLAZA.x, PLAZA.z], ...z.via]; for (let i = 0; i < pts.length - 1; i++) zsegs.push([...pts[i], ...pts[i + 1]]);
  if (z.plaza) { zsegs.push([...z.entry, ...z.plaza]); for (const b of zb) zsegs.push([...z.plaza, ...b.door]); }
  else for (const b of zb) zsegs.push([...z.entry, ...b.door]);
  const zfree = [];
  const zt = []; z.grassIdx = [];
  for (let x = Math.floor(z.cx - z.rx - 1); x <= z.cx + z.rx + 1; x++) for (let q = Math.floor(z.cz - z.rz - 1); q <= z.cz + z.rz + 1; q++) {
    if (!zoneLand(z, x, q)) continue;
    const e1 = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => !solid(x + a, q + c));
    const e2 = !e1 && [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, c]) => !solid(x + a, q + c));
    let c = ((x + q) & 1) ? C.grass1 : C.grass2, grass = true;
    if (e1 || e2) { c = ((x * 3 + q) & 1) ? C.sand : 0xe3d29c; grass = false; }
    else if (z.plaza && Math.hypot(x - z.plaza[0], q - z.plaza[1]) < 4.2) { c = ((x + q) & 1) ? C.plaza : C.plaza2; grass = false; }
    else if (zsegs.some((sg) => segDist(x, q, sg) < 1.05)) { c = ((x * 5 + q * 3) % 4) ? C.path : C.path2; grass = false; }
    if (grass) { z.grassIdx.push([zt.length, (x + q) & 1]); if (!e2 && !zb.some((b) => inRect(x, q, b.rect, 0.5))) zfree.push([x, q]); }
    zt.push([x, -1, q, 1, 1, 1, c]);
    if (e1) { const depth = 4 + ((x + q) & 1); for (let y = -2; y >= -depth; y--) zt.push([x, y, q, 1, 1, 1, y > -3 ? ((y & 1) ? C.soil : C.soil2) : ((y & 1) ? C.rock : C.rock2)]); }
  }
  z.treeSpots = [];
  for (const [x, q] of zfree.sort(() => rnd() - 0.5)) {
    if (z.treeSpots.length > 18) break;
    if (z.treeSpots.some((t) => Math.hypot(t.x - x, t.z - q) < 2.6)) continue;
    const r = rnd();
    z.treeSpots.push({ x, z: q, kind: r < 0.62 ? 'tree' : r < 0.85 ? 'bush' : 'flower', h: 1.2 + rnd() * 0.9, s: 0.8 + rnd() * 0.5, k: (rnd() * 3) | 0, fl: [0, 1, 2].map(() => [jit(1.4), jit(1.4), pick([0xff8fb1, 0xffe066, 0xffffff, 0xb59bff])]) });
  }
  z.g = new THREE.Group();
  z.mesh = inst(zt, solidMat, true); z.g.add(z.mesh);
  if (z.bridge) {
    const bb = Builder(), [x0, q0, x1, q1] = z.bridge, len = Math.hypot(x1 - x0, q1 - q0) + 2.4;
    bb.box(0, -0.3, 0, len, 0.3, 2.6, C.wood);
    for (let i = -len / 2; i <= len / 2 + 0.01; i += 1) for (const sd of [-1.2, 1.2]) bb.box(i, 0, sd, 0.18, 0.9, 0.18, C.wood2);
    for (const sd of [-1.2, 1.2]) bb.box(0, 0.8, sd, len, 0.14, 0.14, C.white);
    for (const t of [-0.25, 0.25]) bb.box(t * len, -3, 0, 0.8, 2.7, 0.8, C.rock);
    const bg = bb.build(); bg.position.set((x0 + x1) / 2, 0, (q0 + q1) / 2); bg.rotation.y = -Math.atan2(q1 - q0, x1 - x0);
    z.g.add(bg);
  }
  scene.add(z.g);
  const bu = Builder();
  for (let a = 0; a < Math.PI * 2; a += 0.22) {
    const ca = Math.cos(a), sa = Math.sin(a), x = z.cx + Math.sign(ca) * Math.abs(ca) ** 0.5 * z.rx * 1.06, q = z.cz + Math.sign(sa) * Math.abs(sa) ** 0.5 * z.rz * 1.06;
    if (inIsland(Math.round(x), Math.round(q))) continue;
    bu.box(x, -2.4, q, 0.6, 0.6, 0.6, C.orange); bu.box(x, -1.8, q, 0.12, 0.55, 0.12, C.white);
  }
  z.buoys = bu.build(); scene.add(z.buoys);
}
const water = new THREE.Mesh(new THREE.PlaneGeometry(api.rivals ? 1600 : 600, api.rivals ? 1600 : 600), new THREE.MeshLambertMaterial({ color: C.water, transparent: true, opacity: 0.93 }));
water.rotation.x = -Math.PI / 2; water.position.y = -2.3; water.receiveShadow = false; scene.add(water);
const treeSpots = [];
{
  const spots = free.slice().sort(() => rnd() - 0.5), used = [];
  for (const [x, z] of spots) {
    if (used.length > 40) break;
    if (used.some(([a, c]) => Math.hypot(a - x, c - z) < 2.6)) continue;
    used.push([x, z]);
    const r = rnd();
    treeSpots.push({ x, z, kind: r < 0.62 ? 'tree' : r < 0.85 ? 'bush' : 'flower', h: 1.2 + rnd() * 0.9, s: 0.8 + rnd() * 0.5, k: (rnd() * 3) | 0,
      fl: [0, 1, 2].map(() => [(rnd() - 0.5) * 1.4, (rnd() - 0.5) * 1.4, pick([0xff8fb1, 0xffe066, 0xffffff, 0xb59bff])]) });
  }
}

// ───────── 건물 모양 (Lv.1~5, +z 가 정면) ─────────
function stadium(b, L) {
  const R = 10, HZ = 6, inFair = (ang) => Math.abs(ang) <= Math.PI / 4 + 0.06, s45 = Math.SQRT1_2;
  for (let x = -R - 1; x <= R + 1; x++) for (let z = HZ - R - 1; z <= HZ + 2; z++) {
    const dz = z - HZ, d = Math.hypot(x, dz), ang = Math.atan2(x, -dz);
    if (d < R - 0.2 && inFair(ang)) {
      let c = (Math.floor((x + z) / 2) & 1) ? C.field1 : C.field2;
      const inner = Math.abs(x) + Math.abs(z - (HZ - 3.4)) < 2.3;
      if (d >= 2.8 && d <= 6 && !inner) c = ((x * 7 + z * 3) & 3) ? C.dirt : C.dirt2;
      b.box(x, 0, z, 1, 0.16, 1, c);
    } else if (d < 2.2) b.box(x, 0, z, 1, 0.16, 1, C.dirt);
    if (inFair(ang) && d >= R - 0.2 && d < R + 0.8) {
      if (L === 1) b.box(x, 0, z, 1, 0.8, 0.3, C.wood);
      else { b.box(x, 0, z, 1, 1.3, 1, C.navy); b.box(x, 1.3, z, 1, 0.3, 1, C.gold); }
    }
  }
  b.box(0, 0.16, HZ, 0.7, 0.06, 0.7, C.white);
  for (const [bx, bz] of [[3.2, HZ - 3.2], [0, HZ - 6.4], [-3.2, HZ - 3.2]]) b.box(bx, 0.16, bz, 0.6, 0.12, 0.6, C.white);
  b.box(0, 0.16, HZ - 3.4, 1.6, 0.25, 1.6, C.dirt); b.box(0, 0.41, HZ - 3.4, 0.6, 0.06, 0.2, C.white);
  for (let t = 0.8; t < R - 0.3; t += 0.6) for (const sg of [-1, 1]) b.box(sg * t * s45, 0.16, HZ - t * s45, 0.22, 0.04, 0.22, C.white);
  for (const sg of [-1, 1]) b.box(sg * R * s45, 0, HZ - R * s45, 0.4, L === 1 ? 3 : 5, 0.4, C.gold);
  if (L === 1) {
    for (let r = 0; r < 3; r++) for (let x = -3; x <= 3; x++) {
      b.box(x, 0, HZ + 2.5 + r, 1, 0.45 * (r + 1), 1, (r & 1) ? C.wood : C.wood2);
      if (rnd() < 0.35) b.box(x, 0.45 * (r + 1), HZ + 2.5 + r, 0.55, 0.55, 0.55, pick(CROWD));
    }
    return;
  }
  const T = [0, 0, 2, 3, 4, 5][L];
  for (let x = -R - 5; x <= R + 5; x++) for (let z = HZ - R - 1; z <= HZ + T + 3; z++) {
    const dz = z - HZ, d = Math.hypot(x, dz), ang = Math.atan2(x, -dz);
    if (inFair(ang) || d > R + 2.5) continue;
    const fd = s45 * Math.min(Math.abs(x + dz), Math.abs(dz - x));
    if (fd < 1.4) continue;
    const tier = Math.floor(fd - 1.4) + 1;
    if (tier > (dz > 1 ? Math.min(T, 3) : T)) continue;
    const h = tier * 0.7;
    b.box(x, 0, z, 1, h, 1, (tier & 1) ? C.gray : C.gray2);
    if (rnd() < 0.45 + L * 0.09) b.box(x, h, z, 0.58, 0.6, 0.58, pick(CROWD));
  }
  const big = L >= 4, bw = big ? 10 : 6, bh = big ? 4.5 : 3, by = big ? 4.5 : 3, bz = HZ - R - 3;
  for (const sg of [-1, 1]) b.box(sg * (bw / 2 - 1), 0, bz, 0.6, by, 0.6, C.dark);
  b.box(0, by, bz, bw, bh, 0.8, C.navy);
  b.lamp(0, by + 0.4, bz + 0.42, bw - 0.8, bh - 0.8, 0.06);
  b.box(-bw / 4, by + bh - 1.3, bz + 0.48, bw / 3, 0.5, 0.06, C.red);
  b.box(-bw / 4, by + bh - 2.2, bz + 0.48, bw / 3, 0.5, 0.06, C.gold);
  if (L >= 4) for (const [lx, lz] of [[-12, HZ - 9], [12, HZ - 9], [-12.5, HZ + 1], [12.5, HZ + 1]]) {
    b.box(lx, 0, lz, 0.5, 12, 0.5, C.gray); b.box(lx, 12, lz, 2.8, 1.4, 0.7, C.dark); b.lamp(lx, 12.2, lz + 0.36, 2.4, 1.0, 0.06);
  }
  if (L === 5) {
    for (const sg of [-1, 1]) b.box(sg * 5.5, 0, HZ + 6.5, 0.4, 5.6, 0.4, C.gray2);
    b.box(0, 5.6, HZ + 4.6, 12, 0.4, 4.4, C.navy); b.box(0, 5.6, HZ + 2.4, 12, 0.5, 0.3, C.gold);
  }
}
function front(b, L) {
  const W = 7, D = 7, H = [0, 3, 4.5, 6, 8.5, 11][L], fh = L < 4 ? 3 : 2.2;
  b.box(0, 0, 0, W + 1.2, 0.2, D + 1.2, C.plaza2);
  b.box(0, 0.2, 0, W, H, D, L < 4 ? C.cream : C.glass);
  const floors = Math.floor(H / fh);
  for (let f = 0; f < floors; f++) windowsAround(b, W, D, 0.2 + f * fh + (L < 4 ? 1 : 0.6), f === 0 ? [-2.4, 2.4] : [-2.4, -0.8, 0.8, 2.4]);
  b.box(0, 0.2, D / 2 + 0.03, 1.5, 2, 0.12, C.navy);
  b.box(0, 2.4, D / 2 + 0.05, 3.2, 0.6, 0.14, C.gold);
  b.box(0, 0.2 + H, 0, W + 0.4, 0.4, D + 0.4, C.navy);
  if (L === 5) { b.box(0, 0.6 + H, 0, 2, 2, 2, C.gold); b.box(0, 2.6 + H, 0, 0.15, 3, 0.15, C.white); b.lamp(0, 5.6 + H, 0, 0.4, 0.4, 0.4); }
  else if (L >= 2) b.box(1.8, 0.6 + H, -1.5, 1.6, 0.8, 1.2, C.gray);
  if (L >= 3) for (const sg of [-1, 1]) b.box(sg * 3, 0, D / 2 + 1.4, 1.1, 0.8, 1.1, C.leaf2);
}
function clubhouse(b, L) {
  const W = 9, D = 6.4, floors = L >= 4 ? 2 : 1, H = floors * 3;
  b.box(0, 0, 0, W + 1, 0.2, D + 1, C.plaza2);
  b.box(0, 0.2, 0, W, H, D, C.brick);
  for (let f = 0; f < floors; f++) windowsAround(b, W, D, 0.2 + f * 3 + 1, f === 0 ? [-3.2, -1.8, 1.8, 3.2] : [-3.2, -1.8, 0, 1.8, 3.2], 'fl');
  b.box(0, 0.2, D / 2 + 0.03, 1.5, 2, 0.12, C.navy);
  b.box(0, 2.3, D / 2 + 0.3, 3.4, 0.25, 0.8, L >= 3 ? C.gold : C.navy);
  b.box(0, 0.2 + H, 0, W + 0.4, 0.4, D + 0.4, C.navy);
  b.box(0, 0.6 + H, 0, W - 1.4, 0.7, D - 1.4, C.navy);
  b.box(-W / 2 + 0.6, 1.3 + H, -D / 2 + 0.6, 0.15, 3, 0.15, C.white);
  b.flag(-W / 2 + 0.65, 3.8 + H, -D / 2 + 0.6);
  if (L >= 2) for (const sg of [-1, 1]) b.box(sg * 3, 0, D / 2 + 1.4, 1.2, 0.9, 1.2, C.leaf2);
  if (L === 5) {
    b.box(W / 2 + 1.7, 0.2, 0.4, 3.4, 3.4, D - 1.2, C.cream);
    windowsAround({ win: (x, y, z, a, c, d) => b.win(x + W / 2 + 1.7, y, z + 0.4, a, c, d) }, 3.4, D - 1.2, 1.3, [-0.8, 0.8], 'fs');
    b.box(W / 2 + 1.7, 3.6, 0.4, 3.8, 0.35, D - 0.8, C.gold);
  }
}
function training(b, L) {
  const cx = 2, z0 = -3.5, z1 = 3.5, hw = 1.6, h = 3;
  for (const x of [cx - hw, cx + hw]) for (const z of [z0, 0, z1]) b.box(x, 0, z, 0.2, h, 0.2, C.dark);
  for (let y = 0.8; y <= h; y += 0.75) for (const x of [cx - hw, cx + hw]) b.box(x, y, 0, 0.06, 0.06, z1 - z0, C.dark);
  for (const z of [z0, 0, z1]) b.box(cx, h, z, hw * 2, 0.15, 0.15, C.dark);
  for (let z = z0; z <= z1; z++) for (let x = cx - 1; x <= cx + 1; x++) b.box(x, 0, z, 1, 0.1, 1, ((x + z) & 1) ? C.dirt : C.dirt2);
  b.box(cx, 0.1, z1 - 0.6, 0.6, 0.05, 0.6, C.white);
  if (L >= 2) { b.box(cx, 0, z0 + 0.6, 0.8, 1.2, 0.8, C.gray2); b.box(cx, 1.2, z0 + 0.6, 0.5, 0.5, 0.9, C.dark); }
  if (L < 5) {
    b.box(-2.5, 0, 0, 3, 0.3, 3, C.dirt); b.box(-2.5, 0.3, 0, 0.7, 0.06, 0.2, C.white);
    b.box(-2.5, 0, 3.4, 0.8, 0.8, 0.8, C.white);
    if (L >= 2) for (let i = 0; i < 3; i++) b.box(-4.2, i * 0.35, -3 + i * 0.1, 1.2, 0.35, 1.2, 0x222222);
  }
  if (L >= 3) { b.box(cx, h + 0.15, 0, hw * 2 + 1, 0.3, z1 - z0 + 1, C.navy); b.box(cx, h + 0.45, 0, hw * 2 + 1.2, 0.15, 0.4, C.gold); }
  if (L === 4) for (const sg of [-1, 1]) { b.box(-2.5 + sg * 2.2, 0, -3.2, 0.3, 5, 0.3, C.gray); b.lamp(-2.5 + sg * 2.2, 5, -3.2, 1.2, 0.6, 0.5); }
  if (L === 5) {
    b.box(-2.6, 0, 0, 4.4, 3.8, 7.4, C.white);
    b.box(-2.6, 3.8, 0, 4.8, 0.35, 7.8, C.navy); b.box(-2.6, 2.6, 3.72, 4.4, 0.4, 0.06, C.gold);
    b.win(-2.6, 0.4, 3.71, 2, 2, 0.1); b.win(-4.82, 1.2, -1.5, 0.1, 1, 1.4); b.win(-4.82, 1.2, 1.5, 0.1, 1, 1.4);
    b.lamp(-2.6, 4.15, 0, 0.6, 0.4, 0.6);
  }
}
function scout(b, L) {
  b.box(0, 0, 0, 5.6, 0.2, 5.6, C.plaza2);
  b.box(0, 0.2, 0, 4.6, 2.6, 4.6, C.wood);
  b.box(0, 2.8, 0, 5.4, 0.5, 5.4, C.red2); b.box(0, 3.3, 0, 4, 0.5, 4, C.red2); b.box(0, 3.8, 0, 2.4, 0.5, 2.4, C.red2);
  b.win(-1.3, 1.1, 2.3, 1, 0.9, 0.14); b.win(2.3, 1.1, 0, 0.14, 0.9, 1);
  b.box(0.9, 0.2, 2.33, 1.1, 1.9, 0.12, C.wood2);
  if (L >= 2) { b.box(1.4, 4.3, -1.2, 0.15, 1, 0.15, C.gray); b.box(1.4, 5.1, -1.2, 1.4, 1.2, 0.15, C.white); }
  if (L >= 3) { b.win(-2.3, 1.1, 0, 0.14, 0.9, 1); b.box(-0.6, 2.2, 2.4, 1.6, 0.45, 0.1, C.gold); }
  if (L >= 4) {
    for (const [x, z] of [[-3.4, -3.4], [-1.8, -3.4], [-3.4, -1.8], [-1.8, -1.8]]) b.box(x, 0, z, 0.25, 5, 0.25, C.wood2);
    b.box(-2.6, 5, -2.6, 2.2, 0.3, 2.2, C.wood); b.box(-2.6, 5.3, -2.6, 0.6, 0.5, 0.9, C.dark);
  }
  if (L === 5) { b.box(-2.6, 5.3, -3.5, 0.12, 2.2, 0.12, C.white); b.flag(-2.55, 7, -3.5); b.lamp(-2.6, 5.8, -2.6, 0.4, 0.4, 0.4); }
}
function medical(b, L) {
  const W = 6, D = 5, floors = L <= 2 ? 1 : L <= 4 ? 2 : 3, H = floors * 2.4 + 0.8;
  b.box(0, 0, 0, W + 1, 0.2, D + 1, C.plaza2);
  b.box(0, 0.2, 0, W, H, D, C.white);
  b.box(0, 0.2, D / 2 + 0.03, 1.4, 1.8, 0.12, C.sky);
  b.box(0, 2.1, D / 2 + 0.05, 0.4, 1.1, 0.12, C.red); b.box(0, 2.45, D / 2 + 0.05, 1.2, 0.4, 0.12, C.red);
  windowsAround(b, W, D, 1.1, [-2, 2], 'fsl');
  for (let f = 1; f < floors; f++) windowsAround(b, W, D, 1.1 + f * 2.4, [-2, -0.7, 0.7, 2], 'fsl');
  b.box(0, 0.2 + H, 0, W + 0.3, 0.3, D + 0.3, C.gray);
  if (L >= 2) b.box(-3.6, 0, 1.2, 1.1, 0.8, 1.1, C.leaf2);
  if (L === 5) { b.box(0, 0.5 + H, 0, 3.2, 0.08, 3.2, C.dark); b.box(-0.5, 0.58 + H, 0, 0.25, 0.04, 1.6, C.white); b.box(0.5, 0.58 + H, 0, 0.25, 0.04, 1.6, C.white); b.box(0, 0.58 + H, 0, 1, 0.04, 0.25, C.white); }
  b.lamp(2.4, 0.5 + H, -1.8, 0.5, 0.4, 0.5);
}
function shop(b, L) {
  if (L <= 2) {
    const w = L === 1 ? 5 : 7;
    b.box(0, 0, 0, w, 1, 1.4, C.wood);
    for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) for (const z of [-1, 1.2]) b.box(x, 0, z, 0.25, 2.6, 0.25, C.wood2);
    for (let i = 0; i < w; i++) b.box(-w / 2 + 0.5 + i, 2.6, 0.1, 1, 0.25, 2.8, (i & 1) ? C.gold : C.navy);
    for (let i = 0; i < w - 2; i++) b.box(-w / 2 + 1.4 + i, 1, 0, 0.6, 0.35, 0.6, pick([C.navy, C.gold, C.red, C.white]));
    if (L === 2) for (const sg of [-1, 1]) { b.box(sg * 3, 0, 2.6, 1, 0.7, 1, C.white); b.box(sg * 3, 0.7, 2.6, 0.12, 1.3, 0.12, C.white); b.box(sg * 3, 2, 2.6, 2, 0.2, 2, sg > 0 ? C.red : C.sky); }
    return;
  }
  const H = L === 5 ? 6 : 3.4;
  b.box(0, 0, 0, 8, 0.2, 5, C.plaza2);
  b.box(0, 0.2, -0.3, 7, H, 4, C.cream);
  b.win(0, 0.4, 1.72, 5.2, 2, 0.14);
  if (L === 5) windowsAround({ win: (x, y, z, a, c, d) => b.win(x, y, z - 0.3, a, c, d) }, 7, 4, 4, [-2.4, -0.8, 0.8, 2.4], 'f');
  for (let i = 0; i < 7; i++) b.box(-3 + i, 2.7, 2.2, 1, 0.3, 1.3, (i & 1) ? C.gold : C.navy);
  b.box(0, 0.2 + H, -0.3, 7.4, 0.3, 4.4, C.navy);
  if (L >= 4) { b.box(0, 0.5 + H, -0.3, 1.8, 1.8, 1.8, C.white); b.box(0, 1.1 + H, 0.62, 1.2, 0.12, 0.06, C.red); b.box(0, 1.6 + H, 0.62, 1.2, 0.12, 0.06, C.red); }
  if (L === 5) b.lamp(0, H - 0.9, 1.72, 4, 0.6, 0.1);
}
function dorm(b, L) {
  const W = 8.4, D = 5.4, floors = [0, 1, 2, 3, 3, 4][L], H = floors * 2.4;
  b.box(0, 0, 0, W + 1, 0.2, D + 1, C.plaza2);
  b.box(0, 0.2, 0, W, H, D, C.mint);
  for (let f = 0; f < floors; f++) {
    windowsAround(b, W, D, 0.2 + f * 2.4 + 0.9, f === 0 ? [-3, -1.6, 1.6, 3] : [-3, -1.6, 0, 1.6, 3], 'fsl');
    if (f > 0) b.box(0, 0.2 + f * 2.4 + 0.6, D / 2 + 0.4, W - 0.6, 0.15, 0.8, L >= 4 ? C.gold : C.white);
  }
  b.box(0, 0.2, D / 2 + 0.03, 1.4, 1.9, 0.12, C.wood2);
  b.box(0, 0.2 + H, 0, W + 0.4, 0.35, D + 0.4, C.red2);
  if (L === 5) for (const [x, z] of [[-2.6, -1], [0, 1], [2.6, -1]]) b.box(x, 0.55 + H, z, 1.4, 0.9, 1.4, C.leaf2);
  else b.box(0, 0.55 + H, 0, W - 1, 0.5, D - 1.4, C.red2);
}
function sponsor(b, L) {
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) b.box(x, 0, z, 1, 0.12, 1, ((x + z) & 1) ? C.plaza : C.plaza2);
  const BRAND = [[0x2f6fd6, C.white], [0xff7a2f, C.navy], [0x2f8a3c, C.gold], [0xd9473b, C.white]];
  const slots = [[-1.8, -2.8, 'x'], [1.8, -2.8, 'x'], [-2.9, 0.6, 'z'], [2.9, 0.6, 'z']];
  for (let i = 0; i < Math.min(4, L); i++) {
    const [x, z, ax] = slots[i], [c1, c2] = BRAND[i];
    const wx = ax === 'x' ? 3 : 0.3, wz = ax === 'x' ? 0.3 : 3;
    b.box(x + (ax === 'x' ? -1 : 0), 0, z + (ax === 'z' ? -1 : 0), 0.2, 1.6, 0.2, C.dark);
    b.box(x + (ax === 'x' ? 1 : 0), 0, z + (ax === 'z' ? 1 : 0), 0.2, 1.6, 0.2, C.dark);
    b.box(x, 1.6, z, wx, 1.6, wz, c1);
    b.box(x, 2.1, z, ax === 'x' ? 2 : wx + 0.04, 0.4, ax === 'z' ? 2 : wz + 0.04, c2);
  }
  if (L >= 3) for (const sg of [-1, 1]) { b.box(sg * 1.2, 0, 2.6, 0.12, 3.4, 0.12, C.white); b.flag(sg * 1.2 + 0.05, 3, 2.6); }
  if (L === 5) { b.box(0, 0, -0.4, 1.4, 6, 1.4, C.navy); b.lamp(0, 3.2, 0.32, 1.1, 2.4, 0.06); b.lamp(0.72, 3.2, -0.4, 0.06, 2.4, 1.1); b.box(0, 6, -0.4, 1.6, 0.3, 1.6, C.gold); }
  else b.box(0, 0, 0, 1, 0.6, 1, C.gold);
}
function farm(b, L) {
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) {
    const dd = Math.abs(x) + Math.abs(z - 0.5);
    b.box(x, 0, z, 1, 0.12, 1, dd >= 1.6 && dd <= 3.2 ? C.dirt : ((x + z) & 1 ? C.field1 : C.field2));
  }
  b.box(0, 0.12, 3.5, 0.6, 0.06, 0.6, C.white);
  for (let i = -4.5; i <= 4.5; i += 1) { b.box(i, 0, -4.6, 1, 0.6, 0.12, C.white); b.box(-4.6, 0, i, 0.12, 0.6, 1, C.white); b.box(4.6, 0, i, 0.12, 0.6, 1, C.white); }
  if (L >= 2) for (let r = 0; r < (L >= 5 ? 3 : 2); r++) for (let x = -2; x <= 2; x++) { b.box(x, 0, 5.2 + r, 1, 0.4 * (r + 1), 1, C.wood); if (rnd() < 0.3) b.box(x, 0.4 * (r + 1), 5.2 + r, 0.5, 0.5, 0.5, pick(CROWD)); }
  if (L >= 3) for (const sg of [-1, 1]) { b.box(sg * 3.6, 0, 3.6, 1.6, 0.9, 0.8, C.navy); b.box(sg * 3.6, 0.9, 3.6, 1.8, 0.15, 1, C.gold); }
  if (L >= 4) for (const sg of [-1, 1]) { b.box(sg * 4.6, 0, -4.6, 0.3, 6, 0.3, C.gray); b.lamp(sg * 4.6, 6, -4.6, 1.6, 0.6, 0.5); }
  if (L === 5) { b.box(0, 0, -5.2, 0.4, 2.4, 0.4, C.dark); b.box(0, 2.4, -5.2, 4, 2, 0.5, C.navy); b.lamp(0, 2.7, -4.92, 3.4, 1.4, 0.06); }
}
function hof(b, L) {
  const W = 7, D = 5;
  b.box(0, 0, 0, W + 1.4, 0.3, D + 1.4, C.plaza); b.box(0, 0.3, 0, W + 0.6, 0.3, D + 0.6, C.plaza2);
  b.box(0, 0.6, -0.6, W - 0.6, 3, D - 1.8, C.cream);
  const n = L >= 3 ? 6 : 4;
  for (let i = 0; i < n; i++) b.box(-W / 2 + 0.6 + i * (W - 1.2) / (n - 1), 0.6, D / 2 - 0.5, 0.5, 3, 0.5, C.white);
  b.box(0, 0.6, 1.03, 1.4, 2, 0.1, C.navy);
  const roof = L >= 4 ? C.gold : C.cream;
  b.box(0, 3.6, 0, W + 0.4, 0.4, D + 0.2, C.cream); b.box(0, 4.0, 0, W - 1, 0.5, D - 0.6, roof); b.box(0, 4.5, 0, W - 3, 0.5, D - 1.2, roof);
  if (L >= 2) for (const sg of [-1, 1]) { b.box(sg * 4.6, 0, 2.6, 1, 0.8, 1, C.plaza2); b.box(sg * 4.6, 0.8, 2.6, 0.5, 0.7, 0.35, C.gold); b.box(sg * 4.6, 1.5, 2.6, 0.45, 0.45, 0.45, C.gold); }
  if (L >= 3) { b.lamp(-2, 2.2, 1.04, 0.7, 0.9, 0.06); b.lamp(2, 2.2, 1.04, 0.7, 0.9, 0.06); }
  if (L === 5) { b.box(0, 5, 0, 0.5, 0.4, 0.5, C.gold); b.box(0, 5.4, 0, 0.3, 0.6, 0.3, C.gold); b.box(0, 6, 0, 1, 0.8, 1, C.gold); b.lamp(0, 6.8, 0, 0.3, 0.3, 0.3); }
}
function airport(b, L) {
  b.box(0, 0, 1, 15, 0.1, 2.6, C.asphalt);
  for (let x = -6; x <= 6; x += 2) b.box(x, 0.1, 1, 1, 0.02, 0.2, C.white);
  const tw = [0, 3, 4, 6, 7, 8][L], th = [0, 1.6, 2, 2.4, 2.8, 3.4][L], tx = -7 + tw / 2 + 0.3;
  b.box(tx, 0, -1.8, tw, th, 2, C.white);
  b.win(tx, 0.5, -0.78, tw - 0.6, th * 0.45, 0.1);
  b.box(tx, th, -1.8, tw + 0.3, 0.25, 2.3, C.navy);
  if (L >= 3) { b.box(5.5, 0, -2, 0.8, 2.5 + L, 0.8, C.white); b.box(5.5, 2.5 + L, -2, 1.6, 1, 1.6, C.navy); b.win(5.5, 2.65 + L, -2, 1.7, 0.6, 1.7); }
  const plane = (px) => {
    b.box(px, 0.3, 1, 3, 0.7, 0.7, C.white); b.box(px, 0.55, 1, 0.7, 0.12, 3.2, C.white);
    b.box(px - 1.3, 0.9, 1, 0.5, 0.9, 0.12, C.navy); b.box(px - 1.3, 0.75, 1, 0.4, 0.1, 1.2, C.white);
    b.win(px + 1.45, 0.6, 1, 0.12, 0.3, 0.5); b.box(px, 0.15, 1, 0.2, 0.15, 0.2, C.dark);
  };
  plane(L >= 4 ? -2 : 0); if (L >= 4) plane(3);
  if (L === 5) for (let x = -7; x <= 7; x += 2) for (const z of [-0.3, 2.3]) b.lamp(x, 0.1, z, 0.25, 0.15, 0.25);
  if (L >= 2) { b.box(-6.8, 0, 2.9, 0.1, 1.8, 0.1, C.white); b.box(-6.5, 1.5, 2.9, 0.6, 0.3, 0.3, C.orange); }
}
function camp(b) {
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) b.box(x, 0, z, 1, 0.1, 1, ((x + z) & 1) ? C.dirt : C.dirt2);
  const box = (x, y, z, c, rib) => { b.box(x, y, z, 5, 2.3, 2.3, c); for (let i = -2; i <= 2; i++) b.box(x + i, y + 0.15, z, 0.12, 2, 2.4, rib); b.win(x - 1.4, y + 0.9, z + 1.16, 0.9, 0.6, 0.06); b.box(x + 1.4, y + 0.1, z + 1.16, 0.9, 1.9, 0.06, rib); };
  box(-1.5, 0.1, -2.6, C.orange, 0xc9551f); box(-1.5, 2.4, -2.6, C.sky, 0x3f7fc0); box(1.6, 0.1, 1.4, 0x6fae4f, 0x4f8a35);
  for (let i = 0; i < 5; i++) b.box(-4.6, 0.1 + i * 0.48, -1.6 + i * 0.1, 0.9, 0.48, 0.6, C.gray2);
  b.box(-1.5, 4.7, -2.6, 5.2, 0.12, 2.5, C.gray2);
  for (const [x, z] of [[-3.8, 0.6], [-1.4, 0.6], [-3.8, 3.6], [-1.4, 3.6]]) b.box(x, 0.1, z, 0.12, 2.2, 0.12, C.dark);
  for (let y = 0.9; y <= 2.3; y += 0.7) { b.box(-2.6, y, 0.6, 2.4, 0.05, 0.05, C.dark); b.box(-2.6, y, 3.6, 2.4, 0.05, 0.05, C.dark); }
  b.box(-2.6, 2.3, 2.1, 2.5, 0.1, 3.1, C.dark);
  for (let i = 0; i < 3; i++) b.box(3.4, 0.1 + i * 0.35, -2.6, 1.1, 0.35, 1.1, 0x222222);
  b.box(-1.5, 2.45, -1.43, 3.2, 0.7, 0.06, C.navy); b.box(-1.5, 2.6, -1.4, 2.4, 0.4, 0.06, C.gold);
}
function food(b, L) {
  for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) b.box(x, 0, z, 1, 0.1, 1, ((x + z) & 1) ? C.plaza : C.plaza2);
  const cols = [C.red, C.gold, C.sky, 0x7dc95e, 0xff8fb1];
  for (let i = 0; i < [0, 2, 3, 4, 5, 5][L]; i++) {
    const x = -3.6 + i * 1.8;
    b.box(x, 0, -2.1, 1.5, 1, 1.1, C.wood); b.box(x - 0.65, 0, -2.6, 0.15, 2.3, 0.15, C.wood2); b.box(x + 0.65, 0, -2.6, 0.15, 2.3, 0.15, C.wood2);
    b.box(x, 2.3, -2, 1.7, 0.25, 1.6, cols[i]); b.box(x, 1, -2.1, 0.5, 0.3, 0.5, pick([C.white, C.orange, C.gold]));
  }
  if (L >= 2) for (const x of [-2.5, 0, 2.5].slice(0, Math.min(3, L))) { b.box(x, 0, -0.1, 0.9, 0.7, 0.9, C.white); b.box(x, 0.7, -0.1, 0.12, 1.1, 0.12, C.white); b.box(x, 1.8, -0.1, 1.7, 0.15, 1.7, cols[(x + 3) % 5 | 0]); }
  if (L >= 3) for (let i = 0; i < L - 2; i++) {
    const x = -2.6 + i * 3, c = cols[(i + 2) % 5];
    b.box(x, 0.3, 1.9, 2.6, 1.5, 1.3, c); b.box(x + 1.1, 0.3, 1.9, 0.6, 1.1, 1.3, C.white); b.win(x - 0.2, 0.9, 2.56, 1.4, 0.6, 0.06);
    for (const wx of [-0.8, 0.8]) { b.box(x + wx, 0, 2.6, 0.5, 0.45, 0.2, C.dark); b.box(x + wx, 0, 1.2, 0.5, 0.45, 0.2, C.dark); }
  }
  if (L >= 4) { for (const x of [-4.2, 4.2]) b.box(x, 0, 0.9, 0.15, 3.2, 0.15, C.dark); for (let x = -4; x <= 4.01; x += 0.8) b.lamp(x, 3 - Math.abs(x) * 0.08, 0.9, 0.25, 0.25, 0.25); }
  if (L === 5) { for (const x of [-3.9, 3.9]) b.box(x, 0, 3.3, 0.4, 3.8, 0.4, C.navy); b.box(0, 3.8, 3.3, 8.2, 0.9, 0.4, C.navy); b.lamp(0, 3.95, 3.52, 6, 0.6, 0.06); }
}
function park(b, L) {
  for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) b.box(x, 0, z, 1, 0.1, 1, ((x + z) & 1) ? 0x8fd16a : 0x84c860);
  for (let x = -3; x <= 0; x++) for (let z = -1; z <= 2; z++) if (Math.abs(x + 1.5) + Math.abs(z - 0.5) <= 2.2) b.box(x, 0.1, z, 1, 0.05, 1, C.sand);
  for (const [x, z] of [[-1.5, 2.3], [0.3, 0.5], [-1.5, -1.3], [-3.3, 0.5]]) b.box(x, 0.15, z, 0.4, 0.08, 0.4, C.white);
  for (let i = -4.4; i <= 4.4; i += 1.1) { b.box(i, 0, 3.4, 0.15, 0.6, 0.15, C.white); }
  if (L >= 2) { for (let i = 0; i < 4; i++) b.box(2.2, i * 0.45, -2 + i * 0.5, 1, 0.45, 0.5, C.sky); b.box(3.2, 1.8, -0.3, 1, 0.3, 1, C.red); for (let i = 0; i < 4; i++) b.box(3.2, 1.6 - i * 0.42, 0.5 + i * 0.55, 1, 0.2, 0.6, C.gold); }
  if (L >= 3) { for (const x of [1.4, 3.2]) for (const z of [1.6, 3]) b.box(x, 0, z, 0.15, 2, 0.15, C.dark); b.box(2.3, 2, 2.3, 2, 0.12, 1.6, C.dark); b.box(2.3, 0.1, 2.3, 1.6, 0.05, 1.2, C.dirt); }
  if (L >= 4) { b.box(-3.6, 0, -2.5, 1.2, 2.2, 1, C.navy); b.lamp(-3.6, 1.1, -1.98, 0.9, 0.6, 0.06); b.box(-3.6, 2.2, -2.5, 1.4, 0.3, 1.2, C.gold); }
  if (L === 5) {
    b.box(-0.6, 0, -2.4, 2.6, 0.4, 1.6, C.plaza2); b.box(-0.6, 0.4, -2.4, 2.2, 2.2, 0.8, 0xa0602c);
    for (let i = 0; i < 4; i++) b.box(-1.35 + i * 0.5, 2.6, -2.4, 0.4, 0.9, 0.7, 0xa0602c);
    b.box(0.75, 1.6, -2.4, 0.5, 0.9, 0.7, 0xa0602c); b.box(-0.6, 1.4, -1.9, 0.9, 0.9, 0.9, C.white); b.box(-0.6, 1.6, -1.44, 0.6, 0.08, 0.02, C.red);
  }
}
function academy(b, L) {
  const W = 7, D = 4.6, floors = [0, 1, 1, 2, 2, 3][L], H = floors * 2.6, z0 = -1.6;
  b.box(0, 0, z0, W + 1, 0.2, D + 1, C.plaza2);
  b.box(0, 0.2, z0, W, H, D, 0xf1e3c4);
  for (let f = 0; f < floors; f++) for (const x of [-2.6, -1.3, 1.3, 2.6]) b.win(x, 0.2 + f * 2.6 + 0.9, z0 + D / 2, 0.9, 1, 0.14);
  b.box(0, 0.2, z0 + D / 2 + 0.03, 1.4, 1.9, 0.12, C.navy);
  b.box(0, 0.2 + H, z0, W + 0.4, 0.35, D + 0.4, 0x2f6b3c); b.box(0, 0.55 + H, z0, W - 1.2, 0.5, D - 1.4, 0x2f6b3c);
  for (let x = -3; x <= 3; x++) for (let z = 1.6; z <= 3.6; z++) b.box(x, 0, z, 1, 0.1, 1, ((x + z) & 1) ? C.field1 : C.field2);
  if (L >= 2) for (const x of [-2, 0, 2]) b.box(x, 0.1, 2.6, 0.5, 0.06, 0.5, C.white);
  if (L >= 4) { b.box(W / 2 + 0.7, 0, z0 - 1, 1.1, H + 3, 1.1, 0xf1e3c4); b.box(W / 2 + 0.7, H + 3, z0 - 1, 1.4, 0.8, 1.4, 0x2f6b3c); b.lamp(W / 2 + 0.7, H + 1.8, z0 - 0.44, 0.7, 0.7, 0.06); }
  if (L === 5) { b.box(-W / 2 + 0.3, H + 0.55, z0, 0.12, 2.2, 0.12, C.white); b.flag(-W / 2 + 0.35, H + 2.3, z0); }
}
function lab(b, L) {
  const W = 6, D = 6;
  b.box(0, 0, 0, W + 1, 0.2, D + 1, C.white);
  b.box(0, 0.2, 0, W, 2.6, D, C.white);
  b.win(0, 0.6, D / 2, W - 1, 1.6, 0.14); b.win(W / 2, 0.6, 0, 0.14, 1.6, D - 1); b.win(-W / 2, 0.6, 0, 0.14, 1.6, D - 1);
  let y = 2.8;
  for (let i = 0; i < Math.min(L, 4); i++) { const sz = W - 1.2 - i * 1.2; b.box(0, y, 0, sz, 0.7, sz, (i & 1) ? C.glass : 0xcfd6e3); y += 0.7; }
  if (L >= 3) { b.box(2.2, 2.8, -2.2, 0.12, 2.8, 0.12, C.gray); b.box(2.2, 5.6, -2.2, 0.9, 0.12, 0.9, C.gray); }
  if (L === 5) b.lamp(0, y, 0, 1.2, 0.8, 1.2);
  b.box(0, 0.2, D / 2 + 0.03, 1.4, 1.9, 0.12, C.sky);
}
function hotel(b, L) {
  const W = 6, D = 4.4, floors = [0, 2, 3, 4, 6, 8][L], H = floors * 1.4 + 0.8, z0 = -1.4;
  b.box(0, 0, 0, W + 2, 0.2, D + 3.4, C.plaza);
  b.box(0, 0.2, z0, W, H, D, C.white);
  for (let f = 0; f < floors; f++) {
    const y = 0.9 + f * 1.4;
    for (const x of [-2.1, -0.7, 0.7, 2.1]) b.win(x, y, z0 + D / 2, 0.9, 0.8, 0.12);
    for (const q of [-1.2, 0, 1.2]) { b.win(W / 2, y, z0 + q, 0.12, 0.8, 0.8); b.win(-W / 2, y, z0 + q, 0.12, 0.8, 0.8); }
    if (f > 0) b.box(0, y - 0.25, z0 + D / 2 + 0.3, W - 0.4, 0.12, 0.6, C.gold);
  }
  b.box(0, 0.2, z0 + D / 2 + 0.03, 1.6, 1.4, 0.12, C.gold);
  b.box(0, 0.2 + H, z0, W + 0.3, 0.3, D + 0.3, C.navy);
  if (L >= 2) { b.box(1.8, 0.2, 2.6, 3.4, 0.2, 2.2, C.white); b.box(1.8, 0.3, 2.6, 3, 0.15, 1.8, 0x4fd0f0); }
  if (L >= 3) for (const x of [-1.6, -2.9]) { b.box(x, 0.2, 2.6, 0.1, 1.4, 0.1, C.white); b.box(x, 1.6, 2.6, 1.1, 0.15, 1.1, x < -2 ? C.red : C.gold); }
  if (L >= 4) b.lamp(0, H - 0.5, z0 + D / 2 + 0.07, 3.2, 0.45, 0.06);
  if (L === 5) { b.box(0, 0.5 + H, z0, 3, 0.08, 3, C.dark); b.box(0, 0.58 + H, z0, 1.6, 0.04, 0.25, C.white); b.lamp(1.8, 0.5 + H, z0 - 1.8, 0.3, 0.3, 0.3); }
  for (const [x, z] of [[-W / 2 - 0.5, 2.6], [W / 2 + 0.5, -3]]) {
    for (let i = 0; i < 5; i++) b.box(x + i * 0.08, i * 0.6, z, 0.35, 0.6, 0.35, C.trunk);
    b.box(x + 0.4, 3, z, 2.6, 0.2, 0.6, C.leaf2); b.box(x + 0.4, 3, z, 0.6, 0.2, 2.6, C.leaf2); b.box(x + 0.4, 3.2, z, 0.7, 0.4, 0.7, C.leaf);
  }
}
function plot(b, w, d, canBuild) {
  const hw = Math.floor(w / 2), hd = Math.floor(d / 2);
  for (let x = -hw; x <= hw; x++) for (let z = -hd; z <= hd; z++) b.box(x, 0, z, 1, 0.1, 1, rnd() < 0.5 ? C.dirt : C.dirt2);
  for (const [x, z] of [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]]) { b.box(x, 0.1, z, 0.5, 0.7, 0.5, C.orange); b.box(x, 0.5, z, 0.54, 0.14, 0.54, C.white); }
  b.box(0, 0, hd + 0.2, 0.2, 1.4, 0.2, C.wood); b.box(0, 1.1, hd + 0.2, 1.8, 0.9, 0.15, canBuild ? C.gold : C.gray);
}
// 공사장: 비계 + 크레인 + 오르내리는 훅
const CREW_M = { v: new THREE.MeshLambertMaterial({ color: 0xff7a2f }), h: new THREE.MeshLambertMaterial({ color: 0xffd23f }), s: new THREE.MeshLambertMaterial({ color: 0xf2c28f }), p: new THREE.MeshLambertMaterial({ color: 0x1d2b53 }), t: new THREE.MeshLambertMaterial({ color: 0x8c93a3 }), w: new THREE.MeshLambertMaterial({ color: 0x9a6a3f }) };
function scaffold(bd, h0) {
  const [cx, cz, w, d] = bd.sc ?? [0, 0, Math.min(bd.w, 12) - 1, bd.d - 1];
  const H = Math.max(3, h0 + 1.6), sb = Builder();
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const sx = w / Math.max(2, Math.round(w / 2)), sz = d / Math.max(2, Math.round(d / 2));
  for (let x = x0; x <= x1 + 0.01; x += sx) for (const z of [z0, z1]) sb.box(x, 0, z, 0.14, H, 0.14, C.pipe);
  for (let z = z0 + sz; z < z1 - 0.01; z += sz) for (const x of [x0, x1]) sb.box(x, 0, z, 0.14, H, 0.14, C.pipe);
  for (let y = 1.4; y < H; y += 1.4) {
    sb.box(cx, y, z1, w, 0.12, 0.5, C.plank); sb.box(cx, y, z0, w, 0.12, 0.5, C.plank);
    sb.box(x0, y, cz, 0.5, 0.12, d, C.plank); sb.box(x1, y, cz, 0.5, 0.12, d, C.plank);
  }
  sb.box(cx, H - 0.7, z1 + 0.08, w, 0.45, 0.05, C.orange);
  const tx = x0 - 1.3, TH = H + 4.5, jl = x1 - tx + 0.6;
  sb.box(tx, 0, cz, 0.7, TH, 0.7, C.gold);
  sb.box(tx + jl / 2, TH, cz, jl, 0.45, 0.45, C.gold);
  sb.box(tx - 1.2, TH - 0.2, cz, 1.4, 0.9, 0.9, C.gray2);
  sb.box(tx + 0.7, TH - 1.1, cz, 0.9, 0.9, 0.9, C.white);
  for (const [x, z] of [[x0 - 0.4, z1 + 0.7], [x1 + 0.4, z1 + 0.7]]) { sb.box(x, 0, z, 0.5, 0.7, 0.5, C.orange); sb.box(x, 0.45, z, 0.54, 0.12, 0.54, C.white); }
  sb.box(x1 - 0.8, 0, z1 + 1.1, 1.2, 0.6, 0.8, C.gray2);
  const g = sb.build();
  const hook = new THREE.Group();
  const line = new THREE.Mesh(boxGeo, darkMat); line.scale.set(0.07, 1, 0.07);
  const blk = new THREE.Mesh(boxGeo, grayMat); blk.scale.set(0.8, 0.6, 0.8); blk.castShadow = true;
  const beam = new THREE.Mesh(boxGeo, new THREE.MeshLambertMaterial({ color: C.orange })); beam.scale.set(2.2, 0.3, 0.3); beam.position.y = -0.55; beam.castShadow = true;
  hook.add(line, blk, beam);
  hook.position.set(cx, H, cz);
  hook.userData = { top: TH, line, base: H };
  g.add(hook);
  bd.hook = hook;
  bd.crew = [];
  const MV = CREW_M.v, MH = CREW_M.h, MS = CREW_M.s, MP = CREW_M.p, MT = CREW_M.t;
  const part = (m, sx, sy, sz, x, y, z, par) => { const o = new THREE.Mesh(boxGeo, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = true; par.add(o); return o; };
  const worker = (x, y, z, kind, ph) => {
    const wg = new THREE.Group(); wg.position.set(x, y, z); wg.scale.setScalar(1.7);
    part(MP, 0.36, 0.4, 0.26, 0, 0.2, 0, wg); part(MV, 0.5, 0.62, 0.32, 0, 0.7, 0, wg); part(MS, 0.3, 0.3, 0.3, 0, 1.17, 0, wg); part(MH, 0.4, 0.15, 0.4, 0, 1.38, 0, wg);
    const mkArm = (sx) => { const a = new THREE.Group(); a.position.set(sx, 0.95, 0); part(MV, 0.15, 0.5, 0.15, 0, -0.2, 0, a); wg.add(a); return a; };
    const arm = mkArm(0.33), arm2 = mkArm(-0.33);
    if (kind === 'hammer') part(MT, 0.2, 0.14, 0.3, 0, -0.5, 0.1, arm);
    if (kind === 'carry') { arm.rotation.x = -2.4; arm2.rotation.x = -2.4; part(CREW_M.w, 0.22, 0.14, 1.8, 0, -0.5, 0.2, arm); }
    g.add(wg); bd.crew.push({ g: wg, arm, arm2, kind, ph, x, z, y });
  };
  worker(cx - w * 0.22, 1.46, z1 + 0.05, 'hammer', 0);
  worker(cx + w * 0.2, 1.46, z0 - 0.05, 'hammer', 1.7);
  if (H > 3) worker(x1 + 0.05, 2.86, cz, 'hammer', 3.1);
  worker(cx, 0, z1 + 1.4, 'carry', 0);
  worker(cx - w * 0.35, 0, z1 + 1.9, 'hammer', 2.2);
  return g;
}

// 광장 · 가로등
function decor() {
  const b = Builder();
  // 선착장: 외국인 · FA 선수가 배로 오가요
  for (let z = 23; z <= 31; z++) b.box(-8, -0.3, z, 2.2, 0.3, 1, C.wood);
  for (const z of [25, 28, 31]) for (const sx of [-1, 1]) b.box(-8 + sx, -3, z, 0.3, 2.8, 0.3, C.wood2);
  b.box(-5.9, -2.3, 29.5, 1.6, 0.7, 3.6, C.white); b.box(-5.9, -2.35, 29.5, 1.64, 0.25, 3.64, C.navy); b.box(-5.9, -1.6, 29, 1.2, 0.9, 1.6, 0xeef2f6); b.box(-5.9, -0.7, 29, 0.08, 1, 0.08, C.white); b.box(-5.55, -0.2, 29, 0.7, 0.4, 0.05, C.gold);
  b.box(-9.4, 0, 23.5, 0.15, 2, 0.15, C.white); b.lamp(-9.4, 2, 23.5, 0.4, 0.4, 0.4);
  for (const [ax, az, bx, bz] of segs) {
    const len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
    for (let t = 5.5, i = 0; t < len - 2; t += 5.5, i++) {
      const sg = i & 1 ? 1 : -1, x = ax + (bx - ax) * t / len + nx * 1.7 * sg, z = az + (bz - az) * t / len + nz * 1.7 * sg;
      b.box(x, 0, z, 0.2, 2.2, 0.2, C.dark); b.lamp(x, 2.2, z, 0.5, 0.45, 0.5);
    }
  }
  const off = (dx, dz) => ({ box: (x, y, z, ...r) => b.box(x + dx, y, z + dz, ...r), win: (x, y, z, ...r) => b.win(x + dx, y, z + dz, ...r), lamp: (x, y, z, ...r) => b.lamp(x + dx, y, z + dz, ...r), flag: (x, y, z) => b.flag(x + dx, y, z + dz) });
  if (lv.stadium >= 2) shop(off(-8, 14), [0, 0, 1, 2, 4, 5][lv.stadium]);
  if (lv.stadium >= 3) food(off(8, 14), [0, 0, 0, 2, 4, 5][lv.stadium]);
  if (lv.stadium >= 3) {
    for (const [x, z, w, d] of [[0, 4.2, 4.4, 0.6], [0, 7.8, 4.4, 0.6], [-1.9, 6, 0.6, 3], [1.9, 6, 0.6, 3]]) b.box(x, 0, z, w, 0.7, d, C.plaza2);
    b.box(0, 0, 6, 3.2, 0.5, 3.0, C.sky);
    for (const [x, z] of [[-3.6, 1.8], [3.6, 1.8], [-3.6, 10.2], [3.6, 10.2]]) { b.box(x, 0, z, 1.8, 0.5, 0.6, C.wood); b.box(x, 0.5, z - 0.25, 1.8, 0.5, 0.12, C.wood2); }
    if (lv.hof >= 1) {
      b.box(0, 0.5, 6, 1.6, 1.0, 1.6, C.plaza);
      b.box(-0.2, 1.5, 6, 0.3, 0.8, 0.35, C.gold); b.box(0.2, 1.5, 6, 0.3, 0.8, 0.35, C.gold);
      b.box(0, 2.3, 6, 0.9, 0.9, 0.5, C.gold); b.box(0, 3.2, 6, 0.75, 0.7, 0.7, C.gold); b.box(0.55, 2.6, 6, 0.2, 1.7, 0.2, C.gold);
    } else b.box(0, 0.5, 6, 0.4, 1.2, 0.4, C.white);
  }
  return b.build();
}
function makeNpc() {
  const b = Builder();
  b.box(0, 0, 0, 0.45, 0.5, 0.32, C.dark);
  b.box(0, 0.5, 0, 0.6, 0.55, 0.4, pick([C.navy, C.white, C.gold, C.red, C.sky]));
  b.box(0, 1.05, 0, 0.55, 0.5, 0.5, C.skin);
  b.box(0, 1.5, 0, 0.6, 0.16, 0.56, pick([C.navy, C.red, C.gold]));
  return b.build();
}

// ───────── 상태 ─────────
const lv = {}, works = {};
let money = 320, decorG = null, npcs = [];
const reqOk = (b) => !b.req || lv[b.req[0]] >= b.req[1];
const won = (n) => `${n.toLocaleString()}억`;
const bMoney = $('bMoney');
$('bDev').onclick = () => { const d = $('dev'); d.hidden = !d.hidden; };
const setMoney = (m) => { money = m; bMoney.textContent = `💰 ${won(money)}`; };
const labels = $('labels');
for (const b of BUILDINGS) {
  b.lbl = document.createElement('button'); b.lbl.className = 'lbl';
  b.lbl.onclick = (e) => { e.stopPropagation(); open(b.id); };
  labels.appendChild(b.lbl);
}
const disposeGroup = (g) => { scene.remove(g); g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); };
function rebuild(b) {
  if (b.group) disposeGroup(b.group);
  b.hook = null; b.crew = null;
  const bb = Builder(), L = lv[b.id];
  if (L === 0) plot(bb, b.id === 'airport' ? 13 : Math.min(b.w, 11) - 1, b.d - 1, reqOk(b)); else b.fn(bb, L);
  b.group = bb.build();
  b.group.rotation.y = b.rot;
  b.group.position.set(b.x, 0, b.z);
  b.group.userData.bid = b.id;
  b.group.visible = b.id === 'camp' ? !teamOpen() : !b.zone || (ZB[b.zone].open && ZB[b.zone].rise === undefined);
  scene.add(b.group);
  b.group.updateMatrixWorld(true);
  const h0 = new THREE.Box3().setFromObject(b.group).max.y;
  if (works[b.id]) b.group.add(scaffold(b, Math.min(h0, 9)));
  b.h = new THREE.Box3().setFromObject(b.group).max.y;
  label(b);
}
function label(b) {
  const L = lv[b.id], w = works[b.id];
  b.lbl.style.display = b.group.visible ? '' : 'none';
  if (b.fixed) { b.lbl.classList.remove('lock'); b.lbl.innerHTML = `${b.icon}<span class="nm"> ${b.name}</span>`; return; }
  b.lbl.classList.toggle('lock', L === 0 && !w);
  if (w) b.lbl.innerHTML = `${L ? b.icon : '🏗️'}<span class="nm"> ${b.name}</span><em class="bd">🏗️ ${w.left}주</em>`;
  else if (L === 0) b.lbl.innerHTML = `${reqOk(b) ? '＋' : '🔒'}<span class="nm"> ${b.name}</span>`;
  else b.lbl.innerHTML = `${b.icon}<span class="nm"> ${b.name}</span><em>${L}</em>`;
}
function refreshDecor() { if (decorG) disposeGroup(decorG); decorG = decor(); scene.add(decorG); }
const PRESET = {
  1: { lv: { stadium: 1, front: 1, camp: 1 }, zones: [], money: 320 },
  2: { lv: { stadium: 3, front: 3, camp: 1, club: 3, train: 2, dorm: 1, farm: 1 }, zones: ['team'], money: 900 },
  3: { lv: { stadium: 5, front: 5, hof: 3, camp: 1, club: 5, train: 5, dorm: 4, farm: 4 }, zones: ['team'], money: 3000 },
};
function setPreset(n, keepCam) {
  const P = typeof n === 'object' ? n : PRESET[n];
  if (current || curZone || curPlayer) close();
  for (const k of Object.keys(works)) delete works[k];
  Object.assign(works, JSON.parse(JSON.stringify(P.works || {})));
  flags = [];
  for (const z of ZONES) { z.open = P.zones.includes(z.id); z.work = P.zoneWork?.[z.id] ? { ...P.zoneWork[z.id] } : null; z.rise = undefined; z.g.visible = z.open; z.g.position.y = 0; z.buoys.visible = !z.open; zoneLabel(z); }
  for (const b of BUILDINGS) lv[b.id] = P.lv[b.id] || 0;
  for (const b of BUILDINGS) rebuild(b);
  refreshDecor();
  if (P.money != null) setMoney(P.money);
  npcs.forEach((q) => disposeGroup(q.g)); npcs = [];
  const count = 4 + Math.round(Object.values(lv).reduce((a, c) => a + c, 0) / 3);
  for (let i = 0; i < Math.min(10, count); i++) {
    const g = makeNpc(); scene.add(g);
    const q = { g, sp: 1.6 + rnd() * 1.2, seed: rnd() * 9, path: [], at: null };
    q.go = () => {
      if (q.at) { q.path = [...(q.at.zone ? backPath(q.at.zone) : []), [PLAZA.x + jit(6), PLAZA.z + jit(6)]]; q.at = null; }
      else { const tgt = pick(BUILDINGS.filter((b) => lv[b.id] > 0 && b.group.visible)); q.path = pathTo(tgt); q.at = tgt; }
    };
    g.position.set(PLAZA.x + jit(8), 0, PLAZA.z + jit(8)); npcs.push(q);
  }
  root.querySelectorAll('#seg button').forEach((x) => x.classList.toggle('on', +x.dataset.l === n));
  if (bus) { disposeGroup(bus.g); bus = null; }
  if (players.length) players.forEach((p) => { p.dest = null; p.g.position.set(PLAZA.x + jit(8), 0, PLAZA.z + jit(8)); route(p); });
  if (!keepCam) flyTo(homeTarget(), homeZoom());
}
root.querySelectorAll('#seg button').forEach((x) => { x.onclick = () => setPreset(+x.dataset.l); });
bMoney.onclick = () => { setMoney(money + 100); toast('💰 시안용 자금 +100억'); if (current) render(); if (curZone) renderZone(); };

root.querySelectorAll('#iseg button').forEach((x) => {
  x.onclick = () => {
    if (current || curZone || curPlayer) close();
    const k = x.dataset.i, pt = W() < H();
    if (k === 'league') { api.onTap?.('league'); return; }
    if (k === 'all') flyTo(homeTarget(), homeZoom());
    else if (k === 'home') flyTo(new THREE.Vector3(0, 0, 2), pt ? 1.6 : 1.2);
    else if (!ZB.team.open) openZone(ZB.team);
    else flyTo(new THREE.Vector3(58, 0, 33), pt ? 1.6 : 1.2);
  };
});
// ───────── 섬 확장 ─────────
for (const z of ZONES) {
  z.lbl = document.createElement('button'); z.lbl.className = 'lbl lock';
  z.lbl.onclick = (e) => { e.stopPropagation(); openZone(z); };
  labels.appendChild(z.lbl);
}
function zoneLabel(z) {
  z.lbl.style.display = z.open ? 'none' : '';
  z.lbl.innerHTML = z.work ? `🏗️<span class="nm"> ${z.name}</span><em class="bd">${z.work.left}주</em>` : `${z.icon} ${z.name} · 예정지`;
}
let curZone = null;
function openZone(z) {
  if (walkOn) return;
  if (api.onTap) { api.onTap('zone:' + z.id); return; }
  current = null; curPlayer = null; curZone = z; renderZone();
  sheet.classList.add('open'); root.classList.add('sheet');
  BUILDINGS.forEach((q) => q.lbl.classList.remove('on')); ZONES.forEach((q) => q.lbl.classList.toggle('on', q === z));
  const down = new THREE.Vector3(0, -1, 0).applyQuaternion(cam.quaternion);
  flyTo(new THREE.Vector3(z.cx, 0, z.cz).addScaledVector(down, (cam.top / 1.7) * 0.4), 1.7);
}
function renderZone() {
  const z = curZone; if (!z) return;
  const r = BY[z.req[0]], ok = lv[z.req[0]] >= z.req[1];
  let up;
  if (z.open) up = `<div class="card up"><h4>✨ 완성된 지역</h4></div>`;
  else if (z.work) up = `<div class="card up"><h4>🏗️ ${z.bridge ? '섬 조성 · 다리 공사' : '매립 공사'} 중</h4>${bar(Math.round((1 - z.work.left / z.work.total) * 100), 'build')}<p class="muted">${z.work.left}주 남았어요 · 시안에서는 1초가 1주예요</p><button class="cta sub" data-zrush>⏩ 바로 완공 (시안용)</button></div>`;
  else {
    const btn = !ok ? `<button class="cta" disabled>🔒 ${r.name} Lv.${z.req[1]} 필요</button>` : money < z.cost ? `<button class="cta" disabled>💰 자금이 부족해요 (${won(z.cost)})</button>` : `<button class="cta" data-zup>🏗️ 공사 시작 · ${won(z.cost)} · ${z.weeks}주</button>`;
    up = `<div class="card up"><h4>${z.bridge ? '새 섬 만들기 + 다리 놓기' : '바다 매립'}</h4><p class="muted">조건: ${r.name} Lv.${z.req[1]} ${ok ? '✅' : '❌'}</p>${btn}</div>`;
  }
  sheet.innerHTML = `<div class="sh-head"><div class="sh-ico">${z.icon}</div><div class="sh-t"><b>${z.name}</b><span>${z.sub}</span></div><button class="x" aria-label="닫기">✕</button></div>${up}
    <div class="card"><h4>이 땅에 생기는 것</h4>${BUILDINGS.filter((b) => b.zone === z.id).map((b) => `<div class="row"><span class="nm">${b.icon} ${b.name}</span><span class="muted" style="margin:0">${b.sub}</span></div>`).join('')}</div>`;
}
function startZone(z) {
  if (z.open || z.work || money < z.cost || lv[z.req[0]] < z.req[1]) return;
  setMoney(money - z.cost);
  z.work = { left: z.weeks, total: z.weeks };
  zoneLabel(z); renderZone();
  toast(`🏗️ ${z.name} 공사 시작!`);
}
function finishZone(z) {
  z.work = null; z.open = true; z.rise = 0;
  z.g.visible = true; z.g.position.y = -9; z.buoys.visible = false;
  zoneLabel(z);
  curZone = null; current = null; curPlayer = null;
  sheet.classList.remove('open'); root.classList.remove('sheet');
  flyTo(new THREE.Vector3(z.cx, 0, z.cz), 1.5);
  toast(`${z.icon} 땅이 솟아올라요!`);
}
function zoneDone(z) {
  z.rise = undefined; z.g.position.y = 0;
  if (z.id === 'team') for (const id of ['club', 'train']) lv[id] = Math.max(1, lv[id]);
  for (const b of BUILDINGS.filter((q) => q.zone === z.id || q.id === 'camp')) rebuild(b);
  fireworks(z.cx, 2, z.cz);
  if (z.id === 'team') { toast('🏕️ 선수단 독립! 선수들이 이사해요'); players.forEach((p) => { route(p); p.wait = rnd() * 3; }); }
  else toast(`🎉 ${z.name} 완성! 새 건물을 지을 수 있어요`);
}
const easeBack = (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;
function splash(z) {
  const a = rnd() * Math.PI * 2, x = z.cx + Math.cos(a) * z.rx, q = z.cz + Math.sin(a) * z.rz;
  const mat = (sparkMats[0xffffff] ??= new THREE.MeshBasicMaterial({ color: 0xffffff }));
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(sparkGeo, mat); m.position.set(x, -2, q); scene.add(m);
    sparks.push({ m, v: new THREE.Vector3(Math.cos(a) * (1 + rnd() * 2) + jit(2), 4 + rnd() * 4, Math.sin(a) * (1 + rnd() * 2) + jit(2)), life: 1, delay: 0 });
  }
}

// ───────── 증축 ─────────
function startWork(b) {
  const n = lv[b.id] + 1, c = cost(b, n);
  if (n > 5 || works[b.id] || money < c || !reqOk(b)) return;
  setMoney(money - c);
  works[b.id] = { left: weeksFor(n), total: weeksFor(n) };
  rebuild(b); render();
  toast(`🏗️ ${b.name} ${lv[b.id] ? '증축' : '건설'} 시작!`);
}
function finish(b) {
  delete works[b.id];
  lv[b.id] += 1;
  rebuild(b);
  for (const q of BUILDINGS) if (q.req && q.req[0] === b.id && lv[q.id] === 0) rebuild(q);
  refreshDecor();
  bounce = b; bounceT = 0;
  fireworks(b.x, b.h, b.lz ?? b.z);
  toast(`🎉 ${b.name} Lv.${lv[b.id]} 완공!`);
  if (current) render();
}
let tick = 0;

// 폭죽
const sparks = [], sparkGeo = new THREE.BoxGeometry(0.35, 0.35, 0.35), sparkMats = {};
function fireworks(x, y, z) {
  for (let k = 0; k < 3; k++) {
    const cx = x + (rnd() - 0.5) * 6, cz = z + (rnd() - 0.5) * 6, cy = y + 4 + rnd() * 3;
    const hex = pick([C.gold, C.red, C.sky, 0xff8fb1, 0xffffff, 0x7dff8a]);
    const mat = (sparkMats[hex] ??= new THREE.MeshBasicMaterial({ color: hex }));
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(sparkGeo, mat);
      const th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1), sp = 5 + rnd() * 3;
      m.position.set(cx, cy, cz); m.visible = false; scene.add(m);
      sparks.push({ m, v: new THREE.Vector3(Math.sin(ph) * Math.cos(th) * sp, Math.cos(ph) * sp, Math.sin(ph) * Math.sin(th) * sp), life: 1.4, delay: k * 0.35 });
    }
  }
}
const toastEl = $('toast');
let toastT = 0;
function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('show'); toastT = 1.8; }

// ───────── 하루 흐름 ─────────
let hour = 7, playing = true, lastPh = null;
const HOUR_SEC = 4; // 시안: 1시간 = 4초
// [시각, 햇빛색, 햇빛세기, 하늘빛, 하늘빛세기, 배경, 바다, 밤정도]
const KEYS = [
  [0, 0xa4b8ff, 0.45, 0x6f84c9, 0.45, 0x0a1736, 0x1d4a75, 1],
  [5, 0xa4b8ff, 0.5, 0x7d93d6, 0.5, 0x16244d, 0x1f4f7a, 1],
  [7, 0xffc89a, 1.5, 0xf3e6ff, 0.95, 0x8fc9ef, 0x3a9ed0, 0],
  [12, 0xfff4e0, 2.1, 0xeaf6ff, 1.2, 0x3aa7d8, 0x3aa7d8, 0],
  [17, 0xffd9a8, 1.8, 0xfbeedd, 1.05, 0x5bb0d8, 0x3a9ed0, 0],
  [19, 0xff9a5e, 1.0, 0xc79ad6, 0.75, 0x3b4f8a, 0x2c6a9a, 0.6],
  [21, 0xa4b8ff, 0.5, 0x7d93d6, 0.5, 0x0f1d42, 0x1d4a75, 1],
  [24, 0xa4b8ff, 0.45, 0x6f84c9, 0.45, 0x0a1736, 0x1d4a75, 1],
];
const PH = { morning: ['🌅', '아침 훈련'], day: ['☀️', '자유 시간'], match: ['⚾', '경기날'], night: ['🌙', '휴식'] };
const phaseKey = (h = hour) => (h >= 6 && h < 11 ? 'morning' : h >= 11 && h < 16.8 ? 'day' : h >= 16.8 && h < 22.5 ? 'match' : 'night');
const cA = new THREE.Color(), cB = new THREE.Color();
const clockEl = $('clock'), scoreEl = $('score');
function applyTime() {
  let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= hour) i++;
  const A = KEYS[i], B = KEYS[i + 1], f = (hour - A[0]) / (B[0] - A[0]);
  const cl = (a, b) => cA.setHex(a).lerp(cB.setHex(b), f);
  sun.color.copy(cl(A[1], B[1])); sun.intensity = lerp(A[2], B[2], f);
  hemi.color.copy(cl(A[3], B[3])); hemi.intensity = lerp(A[4], B[4], f);
  if (EXT) { sun.intensity = Math.max(sun.intensity, 1.05); hemi.intensity = Math.max(hemi.intensity, 0.85); }
  { const bg = cl(A[5], B[5]); if (EXT) bg.lerp(cB.setHex(0x4f86c6), 0.45 * lerp(A[7], B[7], f)); root.style.background = bg.getStyle(); }
  water.material.color.copy(cl(A[6], B[6]));
  if (season === 3) water.material.color.lerp(cB.setHex(0xa9cbe0), 0.35); else if (season === 1) water.material.color.lerp(cB.setHex(0x2fc4d6), 0.18);
  const n = lerp(A[7], B[7], f) * (EXT ? 0.55 : 1); // 게임 화면의 밤은 덜 어둡게
  winMat.emissiveIntensity = 1.15 * n; winMat.color.setHex(n > 0.5 ? 0x3a4a6a : 0x8cc8f0);
  lampMat.emissiveIntensity = 0.25 + 2 * n + (hour >= 17.5 && hour < 21.8 && (!life || life.kind === 'home') ? 0.9 : 0);
  if (rainy()) { sun.intensity *= 0.5; hemi.intensity *= 0.78; water.material.color.multiplyScalar(0.82); }
  const az = ((hour - 6) / 12) * Math.PI;
  sun.position.set(-Math.cos(az) * 70, Math.max(28, Math.sin(az) * 85), 35);
  const ph = phaseKey(), hh = Math.floor(hour), mm = Math.floor((hour - hh) * 6) * 10;
  clockEl.textContent = `${PH[ph][0]} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} · ${PH[ph][1]}`;
  root.querySelectorAll('#tseg button').forEach((x) => x.classList.toggle('on', phaseKey(+x.dataset.h) === ph));
  if (ph !== lastPh) {
    if (lastPh) toast(phaseToast(ph));
    if (lastPh) {
      if (ph === 'match') { awayTrip = life?.kind === 'away'; setTimeout(() => sendBus(true), 1800); if (awayTrip) setTimeout(() => sendPlane(true), 4200); }
      if (lastPh === 'match' && ph === 'night') { if (awayTrip) { sendPlane(false); setTimeout(() => sendBus(false), 5200); } else setTimeout(() => sendBus(false), 1800); awayTrip = false; }
    }
    lastPh = ph;
    players.forEach((p) => { route(p); p.wait = rnd() * 2.5; });
    if (ph !== 'match') { match.h = match.a = match.inn = 0; match.done = false; }
  }
}
root.querySelectorAll('#tseg button').forEach((x) => { x.onclick = () => { hour = +x.dataset.h; applyTime(); }; });
const bPlay = $('bPlay');
bPlay.onclick = () => { playing = !playing; bPlay.textContent = playing ? '⏸' : '▶'; };

// ───────── 계절 ─────────
const SEASONS = [
  { n: '봄', i: '🌸', grass: [0x86cc60, 0x7cc35c], leaf: [0xffb7d5, 0xff9ec4, 0x6cc04a], bush: 0x6cc04a, flowers: true, p: { c: 0xffb7d5, n: 140, speed: 1.2, sway: 1.6 } },
  { n: '여름', i: '🌳', grass: [0x7cc35c, 0x72b955], leaf: [C.leaf, C.leaf2], bush: C.leaf2, flowers: true, p: null },
  { n: '가을', i: '🍁', grass: [0xb3b05a, 0xa6a24f], leaf: [0xe8873a, 0xd4542f, 0xf2c14e], bush: 0xc77a35, flowers: false, p: { c: 0xe8873a, n: 110, speed: 1.4, sway: 1.3 } },
  { n: '겨울', i: '⛄', grass: [0xf2f6f8, 0xe2eaef], leaf: [0xe8f1f5, 0x2f6b3c, 0xdfe9ee], bush: 0xdfe9ee, flowers: false, p: { c: 0xffffff, n: 260, speed: 2.4, sway: 0.5 } },
];
let season = 0, treesG = null;
function treeBuilder(spots, se) {
  const b = Builder(), L = se.leaf;
  spots.forEach((t, i) => {
    if (t.kind === 'tree') {
      b.box(t.x, 0, t.z, 0.6, t.h, 0.6, C.trunk);
      b.box(t.x, t.h, t.z, 2.4 * t.s, 1.7 * t.s, 2.4 * t.s, L[(t.k + i) % L.length]);
      b.box(t.x + 0.25, t.h + 1.5 * t.s, t.z - 0.2, 1.5 * t.s, 1.2 * t.s, 1.5 * t.s, L[(t.k + i + 1) % L.length]);
    } else if (t.kind === 'bush') b.box(t.x, 0, t.z, 1.2, 0.7, 1.2, se.bush);
    else if (se.flowers) t.fl.forEach(([dx, dz, c]) => b.box(t.x + dx, 0, t.z + dz, 0.3, 0.3, 0.3, c));
  });
  return b.build();
}
function buildTrees(se) {
  if (treesG) disposeGroup(treesG);
  treesG = treeBuilder(treeSpots, se); scene.add(treesG);
  for (const z of ZONES) {
    if (z.treeG) { z.g.remove(z.treeG); z.treeG.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); }
    z.treeG = treeBuilder(z.treeSpots, se); z.g.add(z.treeG);
  }
}
const PMAX = 450;
const particles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.12, 0.3), new THREE.MeshBasicMaterial({ color: 0xffffff }), PMAX);
particles.frustumCulled = false; scene.add(particles);
const pData = Array.from({ length: PMAX }, () => ({ x: (rnd() - 0.5) * 84, y: rnd() * 30, z: (rnd() - 0.5) * 70, s: rnd() * 6.28, r: rnd() * 6.28 }));
const bSeason = $('bSeason');
let seasonG = null, seasonHook = null; // seasonHook: 리그 월드 섬들도 계절 따라 다시 짓기 (월드 쪽에서 채워요)
function seasonProps(i) {
  if (seasonG) { disposeGroup(seasonG); seasonG = null; }
  if (i !== 2 && i !== 3) return;
  const b = Builder();
  if (i === 3) {
    b.box(-9, 0, 3.5, 1.3, 1.2, 1.3, C.white); b.box(-9, 1.2, 3.5, 0.9, 0.85, 0.9, C.white); b.box(-9, 2.05, 3.5, 0.6, 0.55, 0.6, C.white);
    b.box(-9, 2.25, 3.82, 0.12, 0.12, 0.35, C.orange); b.box(-9.15, 2.38, 3.8, 0.1, 0.1, 0.04, 0x1a1a1a); b.box(-8.85, 2.38, 3.8, 0.1, 0.1, 0.04, 0x1a1a1a);
    b.box(-9, 2.6, 3.5, 0.75, 0.12, 0.75, C.red); b.box(-9, 2.72, 3.5, 0.5, 0.35, 0.5, C.red);
    for (const [x, z] of [[6, 4], [-4, 9.5], [9, 8], [-12, 7]]) { b.box(x, 0, z, 1.4, 0.35, 1, C.white); b.box(x + 0.2, 0.35, z, 0.8, 0.25, 0.6, C.white); }
  } else for (const [x, z] of [[6, 4], [-4, 9.5], [9, 8], [-12, 7], [-7, 2]]) { b.box(x, 0, z, 1.2, 0.25, 0.9, 0xe8873a); b.box(x + 0.15, 0.25, z, 0.6, 0.2, 0.5, 0xd4542f); }
  seasonG = b.build(); scene.add(seasonG);
}
function applySeason(i) {
  const changed = season !== i;
  season = i; const se = SEASONS[i];
  seasonProps(i);
  if (changed) seasonHook?.(i);
  for (const [idx, par] of grassIdx) tilesMesh.setColorAt(idx, col.setHex(se.grass[par]));
  tilesMesh.instanceColor.needsUpdate = true;
  for (const z of ZONES) { for (const [idx, par] of z.grassIdx) z.mesh.setColorAt(idx, col.setHex(se.grass[par])); z.mesh.instanceColor.needsUpdate = true; }
  buildTrees(se);
  particles.material.color.setHex(se.p?.c ?? 0xffffff); particles.count = se.p && !rainy() ? se.p.n : 0;
  bSeason.textContent = `${se.i} ${se.n}`;
}
bSeason.onclick = () => { applySeason((season + 1) % 4); toast(`${SEASONS[season].i} ${SEASONS[season].n}이 왔어요`); };

// ───────── 우리 선수들 ─────────
const ROSTER = api.roster?.length ? api.roster : [
  { n: '한도윤', pos: '선발 투수', o: 80, num: 18, q: '오늘 공 끝이 좋아요. 선발 맡겨주세요!' },
  { n: '서지호', pos: '포수', o: 73, num: 27, q: '투수들 컨디션은 제가 제일 잘 알죠.' },
  { n: '민태건', pos: '유격수', o: 84, num: 7, q: '내야는 제가 책임질게요.' },
  { n: '오세찬', pos: '중견수', o: 77, num: 9, q: '다리는 거의 다 나았어요. 조금만 기다려 주세요!', inj: true },
  { n: '박하준', pos: '1루수', o: 75, num: 25, q: '오늘은 담장 넘길 것 같은 날이에요.' },
  { n: '이준서', pos: '2루수', o: 72, num: 4, q: '수비 훈련 한 번 더 하고 올게요.' },
  { n: '김도현', pos: '3루수', o: 74, num: 15, q: '팬샵에 제 유니폼 많이 팔렸대요!' },
  { n: '정민혁', pos: '우익수', o: 76, num: 33, q: '어깨는 자신 있어요.' },
  { n: '배태양', pos: '마무리 투수', o: 79, num: 1, q: '9회는 저한테 맡기세요.' },
  { n: '강하람', pos: '투수 · 신인', o: 61, num: 61, q: '언젠가 1군 마운드에 서고 싶어요!' },
];
function makePlayer(d) {
  const b = Builder();
  for (const sx of [-0.2, 0.2]) { b.box(sx, 0, 0.03, 0.34, 0.2, 0.5, C.dark); b.box(sx, 0.2, 0, 0.32, 0.3, 0.34, C.navy); b.box(sx, 0.5, 0, 0.34, 0.45, 0.36, C.white); }
  b.box(0, 0.95, 0, 0.9, 0.7, 0.5, C.white); b.box(0, 0.95, 0, 0.92, 0.1, 0.52, C.navy);
  b.box(0, 1.2, -0.26, 0.4, 0.32, 0.03, C.navy);
  for (const sx of [-0.57, 0.57]) { b.box(sx, 1.05, 0, 0.24, 0.55, 0.28, C.white); b.box(sx, 0.85, 0, 0.24, 0.2, 0.28, C.skin); }
  b.box(0, 1.65, 0, 0.8, 0.72, 0.74, C.skin);
  b.box(0, 2.3, 0, 0.84, 0.26, 0.8, C.navy); b.box(0, 2.3, 0.5, 0.84, 0.06, 0.4, C.navy);
  b.box(-0.18, 1.95, 0.375, 0.09, 0.14, 0.02, 0x1a1a1a); b.box(0.18, 1.95, 0.375, 0.09, 0.14, 0.02, 0x1a1a1a);
  if (d.inj) b.box(0.2, 0.62, 0, 0.4, 0.14, 0.4, 0xffffff);
  const g = b.build();
  const mk = new THREE.Mesh(boxGeo, flagMat); mk.scale.set(0.32, 0.32, 0.32); mk.rotation.set(0.6, 0.78, 0); g.add(mk);
  g.userData.mk = mk;
  return g;
}
const players = [];
let bus = null;
function makeBus() {
  const b = Builder();
  b.box(0, 0.35, 0, 1.6, 1.4, 3.8, C.navy); b.box(0, 1.75, 0, 1.6, 0.14, 3.8, C.gold); b.box(0, 0.9, 0, 1.62, 0.12, 3.82, C.gold);
  b.win(0.81, 1.05, 0.2, 0.06, 0.5, 2.8); b.win(-0.81, 1.05, 0.2, 0.06, 0.5, 2.8); b.win(0, 1.05, 1.91, 1.3, 0.6, 0.06);
  for (const x of [-0.72, 0.72]) for (const z of [-1.2, 1.2]) b.box(x, 0, z, 0.3, 0.6, 0.6, C.dark);
  return b.build();
}
function sendBus(toStadium) {
  if (!teamOpen()) return;
  if (bus) disposeGroup(bus.g);
  const z = ZB.team, g = makeBus(); scene.add(g);
  const way = [z.plaza, [z.bridge[2], z.bridge[3]], [z.bridge[0], z.bridge[1]], [PLAZA.x + 4, PLAZA.z], BY.stadium.door];
  const path = toStadium ? way : way.slice().reverse();
  g.position.set(path[0][0], 0, path[0][1]);
  bus = { g, path: path.slice(1), seed: 0 };
  toast(toStadium ? '🚌 선수단 버스 출발 → 가디언즈 파크' : '🚌 선수단 버스가 섬으로 돌아가요');
}
const has = (id) => lv[id] > 0 && BY[id].group.visible;
function destFor(p) {
  const ph = phaseKey(), d = p.d;
  let ids;
  if (!teamOpen()) ids = ph === 'match' ? ['stadium'] : ph === 'night' || d.inj ? ['camp'] : ['camp', 'camp', 'stadium'];
  else if (d.inj) ids = ph === 'night' ? ['dorm', 'club'] : ['club'];
  else if (ph === 'morning') ids = d.fk ? (d.fk === 'rest' || (d.cond ?? 100) < 45 ? ['dorm'] : d.fk === 'fielding' || d.fk === 'speed' ? ['farm', 'train'] : ['train']) : /투수/.test(d.pos) ? ['train'] : ['train', 'train', 'farm'];
  else if (ph === 'match' && life?.kind === 'off') ids = ['club', 'dorm', 'train'];
  else if (ph === 'day') ids = ['club', 'club', 'train', 'dorm'];
  else if (ph === 'match') ids = d.pos.includes('신인') ? ['farm', 'train'] : ['stadium'];
  else ids = ['dorm', 'club'];
  const ok = ids.filter(has);
  return BY[ok.length ? pick(ok) : teamOpen() ? 'club' : 'camp'];
}
function route(p) {
  const b = destFor(p), pp = p.g.position;
  const prevZ = p.dest?.zone;
  p.dest = b; p.hidden = false; p.g.visible = true;
  if (prevZ && prevZ === b.zone) { const z = ZB[prevZ]; p.path = [...(z.plaza ? [[z.plaza[0] + jit(4), z.plaza[1] + jit(4)]] : []), [b.door[0] + jit(1.4), b.door[1] + jit(1.4)]]; return; }
  const back = prevZ ? backPath(prevZ) : [];
  const to = pathTo(b);
  if (!back.length && Math.hypot(pp.x - PLAZA.x, pp.z - PLAZA.z) < 5) to.shift();
  p.path = [...back, ...to];
}
function walk(o, dt, t, speed) {
  const [tx, tz] = o.path[0], g = o.g, dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz), st = speed * dt;
  if (d < st) { g.position.x = tx; g.position.z = tz; o.path.shift(); }
  else { g.position.x += (dx / d) * st; g.position.z += (dz / d) * st; g.rotation.y = Math.atan2(dx, dz); }
  g.position.y = Math.abs(Math.sin(t * 10 + (o.seed || 0))) * 0.12;
}
function updatePlayer(p, dt, t) {
  if (p.reactT > 0) p.reactT -= dt;
  p.g.userData.mk.position.y = 2.95 + Math.sin(t * 3 + p.d.num) * 0.12;
  if (p.wait > 0) { p.wait -= dt; return; }
  if (p.path.length) {
    walk(p, dt, t, p.d.inj ? 1.5 : 3.2);
    if (!p.path.length) {
      if (p.dest.id === 'stadium' && phaseKey() === 'match') { p.g.visible = false; p.hidden = true; }
      p.wait = 2 + rnd() * 4;
    }
  } else if (!p.hidden) {
    p.path = [[p.dest.door[0] + (rnd() - 0.5) * 3, p.dest.door[1] + (rnd() - 0.5) * 3]];
    p.wait = 1 + rnd() * 3;
  }
}

// ───────── 살아 있는 섬 (탐험형 월드 3단계): 게임 데이터대로 움직여요 ─────────
// life = { kind: 'home'|'away'|'off', opp, att(0~1 관중 비율), weather: 'rain'|'hot'|'cold'|'fine'|'clear'|'dome' }
let life = api.life || null;
const rainy = () => life?.weather === 'rain' || !!life?.monsoon;
const rainN = () => (life?.weather === 'rain' ? RAIN_N : Math.round(RAIN_N * 0.45)); // 장마철엔 비가 가늘게 계속 와요
const fanRate = () => (life ? Math.max(0.25, Math.min(1.3, life.att ?? 0.7)) : 1);
function phaseToast(ph) {
  const w = life?.weather === 'rain' ? ' · 🌧️ 비' : life?.monsoon ? ' · ☔ 장마철' : life?.weather === 'hot' ? ' · 🥵 폭염' : '';
  if (ph === 'match' && life) {
    if (life.kind === 'home') return `🏟️ 홈경기 vs ${life.opp} · 관중 입장!${w}`;
    if (life.kind === 'away') return `🚌 ${life.opp} 원정 가는 날 · 섬은 조용해요${w}`;
    return `☀️ 경기 없는 날 · 자유 시간${w}`;
  }
  if (ph === 'morning' && life) return `🌅 아침 훈련 · 훈련 계획대로 흩어져요${w}`;
  return `${PH[ph][0]} ${PH[ph][1]}${ph === 'match' ? ' · 관중 입장 시작!' : ''}`;
}
// 선수 머리 위 아이콘: 재활 🩹 · 아침엔 훈련 종목 · 지치면 💦 · 기분이 아주 좋거나 나쁘면 표정
const emoMats = new Map();
function emoMat(e) {
  if (!emoMats.has(e)) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    if (x) { x.font = '50px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 32, 36); }
    emoMats.set(e, new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  }
  return emoMats.get(e);
}
function playerEmo(p) {
  if (p.reactT > 0) return p.reactE;
  if (!life) return null;
  const d = p.d, ph = phaseKey();
  if (d.inj) return '🩹';
  if (ph === 'morning' && d.fi) return d.fi;
  if ((d.cond ?? 100) < 45) return '💦';
  return d.mo || null;
}
function setEmo(p) {
  const e = playerEmo(p);
  if (e === p.emo) return;
  p.emo = e;
  if (e && !p.sp) { p.sp = new THREE.Sprite(emoMat(e)); p.sp.scale.set(1.4, 1.4, 1); p.sp.position.y = 3.35; p.g.add(p.sp); }
  if (p.sp) { p.sp.visible = !!e; if (e) p.sp.material = emoMat(e); }
  p.g.userData.mk.visible = !e;
}
// 비 오는 날: 섬 위로 빗줄기
const RAIN_N = 260;
let rain = null, rData = null;
function updateRain(dt) {
  if (!rainy()) { if (rain) rain.visible = false; return; }
  if (!rain) {
    rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.1, 0.06), new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.55 }), RAIN_N);
    rain.frustumCulled = false; scene.add(rain);
    rData = Array.from({ length: RAIN_N }, () => ({ x: (rnd() - 0.5) * 110, y: rnd() * 34, z: (rnd() - 0.5) * 90, v: 26 + rnd() * 10 }));
  }
  rain.visible = true; rain.count = rainN();
  const cx = controls.target.x, cz = controls.target.z, sp = worldOn ? 3 : 1;
  for (let i = 0; i < rain.count; i++) {
    const q = rData[i]; q.y -= q.v * dt;
    if (q.y < -2) { q.y = 30 + rnd() * 6; q.x = (rnd() - 0.5) * 110; q.z = (rnd() - 0.5) * 90; }
    m4.makeTranslation(cx + q.x * sp, q.y, cz + q.z * sp); rain.setMatrixAt(i, m4);
  }
  rain.instanceMatrix.needsUpdate = true;
}
function setLife(l) {
  const prev = life; life = l || null;
  if (prev?.weather !== life?.weather || !!prev?.monsoon !== !!life?.monsoon) { applyTime(); particles.count = SEASONS[season].p && !rainy() ? SEASONS[season].p.n : 0; }
}
// 선수 데이터(훈련 종목·기분·컨디션·부상)가 바뀌면 같은 선수 모형에 바로 반영해요
function setRoster(list) {
  for (const d of list || []) {
    const p = players.find((x) => x.d.id === d.id); if (!p) continue;
    const injChanged = !!p.d.inj !== !!d.inj;
    p.d = { ...p.d, ...d };
    if (injChanged) { const pos = p.g.position.clone(), rot = p.g.rotation.y; disposeGroup(p.g); p.g = makePlayer(p.d); p.g.userData.pid = players.indexOf(p); p.g.position.copy(pos); p.g.rotation.y = rot; scene.add(p.g); p.sp = null; p.emo = undefined; route(p); }
  }
}

// ───────── 경기날: 관중 입장 · 실시간 스코어 ─────────
const fans = []; let fanAcc = 0;
const FAN_SRC = () => pick([[-14, 20], [14, 20], [0, 22], [-26, 8], [26, -4], [-8, 16], [8, 17]]);
function spawnFan(leaving) {
  if (fans.length > 20 + 50 * Math.min(1, fanRate())) return;
  const g = makeNpc(); scene.add(g);
  const sd = BY.stadium.door, st = leaving ? [sd[0] + (rnd() - 0.5) * 3, sd[1]] : FAN_SRC();
  const end = leaving ? FAN_SRC() : [sd[0] + (rnd() - 0.5) * 2.5, sd[1] - 0.6];
  g.position.set(st[0], 0, st[1]);
  fans.push({ g, path: [[PLAZA.x + (rnd() - 0.5) * 5, PLAZA.z + (rnd() - 0.5) * 5], end], sp: 2.6 + rnd(), seed: rnd() * 9 });
}
const match = { h: 0, a: 0, inn: 0, done: false, acc: 0 };
function updateMatch(dt) {
  if (life) { scoreEl.hidden = true; return; }
  if (hour >= 18 && hour < 21.3) {
    match.inn = Math.min(9, 1 + Math.floor(((hour - 18) / 3.3) * 9));
    match.acc += dt;
    if (match.acc > 3) {
      match.acc = 0;
      const r = rnd();
      if (r < 0.1) { match.h++; toast('💥 홈런! 가디언즈 득점'); fireworks(0, 12, -13); }
      else if (r < 0.26) { match.h++; toast('⚾ 적시타! 가디언즈 득점'); }
      else if (r < 0.38) { match.a++; toast('😣 붉은여우 득점'); }
    }
  } else if (hour >= 21.3 && hour < 22.5 && match.inn && !match.done) {
    match.done = true;
    const win = match.h > match.a;
    toast(win ? `🎉 승리! ${match.h} : ${match.a}` : match.h === match.a ? `무승부 ${match.h} : ${match.a}` : `아쉬운 패배 ${match.h} : ${match.a}`);
    if (win) fireworks(0, 14, -13);
  }
  const show = phaseKey() === 'match' && hour >= 18;
  scoreEl.hidden = !show;
  if (show) scoreEl.textContent = `가디언즈 ${match.h} : ${match.a} 붉은여우 · ${match.done ? '경기 끝' : `${match.inn}회`}`;
}

// ───────── 건물 패널 ─────────
const sheet = $('sheet');
const CAP = [0, 1200, 5000, 9800, 16000, 24000];
const STADIUM_STAGE = ['', '나무 관중석', '1층 스탠드', '2층 스탠드', '조명탑', '지붕 · 대형 전광판'];
const bar = (p, cls = '') => `<div class="bar ${cls}"><i style="width:${p}%"></i></div>`;
const ROOMS = [0, 40, 90, 160, 280, 420];
const EFFECT = {
  stadium: (n) => `수용 인원 ${CAP[n - 1].toLocaleString()} → ${CAP[n].toLocaleString()}석 · ${STADIUM_STAGE[n]}`,
  front: () => '부서 +1 (운영 · 스카우트 · 스폰서) · 예산 한도 ↑',
  club: (n) => (n === 4 ? '2층 증축 · 코치 자리 +1' : n === 5 ? '라운지 별관 · 팀 분위기 회복이 빨라져요' : '팀 분위기 회복 속도 +10%'),
  train: () => '선수 성장 속도 +8%',
  scout: (n) => (n === 4 ? '전망대 · 해외 유망주도 보여요' : '유망주 정보가 더 정확해져요'),
  med: () => '부상 회복 기간 −10%',
  shop: () => '굿즈 매출 · 팬덤 성장이 빨라져요',
  dorm: () => '선수 사기 ↑ · FA 잔류 확률 ↑',
  sponsor: (n) => (n <= 4 ? `스폰서 자리 ${n - 1} → ${n}개` : 'LED 타워 · 스폰서 단가 +30%'),
  farm: (n) => (n === 3 ? '유소년 아카데미 개설' : '2군 유망주 성장 ↑'),
  hof: () => '레전드 헌액 자리 ↑ · 팬 충성도 ↑',
  airport: (n) => `외국인 영입 후보 ${n} → ${n + 1}명`,
  food: () => '가게가 늘어 경기날 매출 ↑',
  park: () => '어린이 팬이 늘어 미래 팬덤 ↑',
  academy: () => '아카데미 유망주 +4명',
  lab: () => '부상 확률 −6% · 훈련 효율 +3%',
  hotel: (n) => `객실 ${ROOMS[n - 1]} → ${ROOMS[n]}실`,
};
function info(b, L) {
  switch (b.id) {
    case 'stadium': return `<div class="stats"><div class="stat"><b>${CAP[L].toLocaleString()}석</b><span>수용 인원</span></div><div class="stat"><b>${STADIUM_STAGE[L]}</b><span>시설</span></div></div>
      <div class="card"><h4>다음 경기</h4><div class="vs"><span class="away">붉은여우</span><em>VS</em><span>가디언즈</span></div><p class="muted" style="text-align:center">토요일 18:30 · 예상 관중 ${Math.round(CAP[L] * 0.82).toLocaleString()}명</p><a class="cta sub" href="./voxel.html">⚾ 경기 보기</a></div>
      <p class="muted">구장 주변: ${['', '아직 없음', '팬샵 매대', '팬샵 · 먹거리 골목', '팬샵 · 먹거리 골목 확장', '굿즈 스토어 · 먹거리 골목'][L]}</p>`;
    case 'club': return `<div class="card"><h4>1군 주축</h4>${[['투수', '한도윤', 78], ['포수', '서지호', 71], ['유격수', '민태건', 82], ['중견수', '오세찬', 75]].map(([p, n, o]) => `<div class="row"><span class="pos">${p}</span><span class="nm">${n}</span><span class="chip">${o + (L - 1) * 2}</span></div>`).join('')}</div>
      <div class="card"><h4>팀 분위기</h4>${bar([0, 60, 66, 72, 78, 85][L])}<p class="muted">감독 박철웅: “불펜이 좀 지쳐 있어요. 이번 주는 선발을 길게 가죠.”</p></div>
      <div class="card"><h4>🩹 의무실</h4><div class="row"><span class="nm">오세찬 · 햄스트링</span><span class="chip r">복귀 D-${7 - L}</span></div><p class="muted">평균 컨디션 ${80 + L * 2} · 본관 Lv.4부터 스포츠 과학실</p></div>`;
    case 'front': return `<div class="stats"><div class="stat"><b>${['', '42억', '90억', '186억', '320억', '520억'][L]}</b><span>올해 예산</span></div><div class="stat"><b>3통</b><span>안 읽은 메일</span></div></div>
      <div class="card"><h4>메일함</h4>${['붉은여우 단장 · 트레이드 제안', '방송사 · 중계권 재계약', '팬클럽 · 사인회 요청'].map((t) => `<div class="row"><span class="nm">✉️ ${t}</span></div>`).join('')}</div>
      <div class="card"><h4>🔭 스카우트 · 🤝 스폰서</h4><div class="row"><span class="nm">고3 우투 강하람</span><span class="chip g">잠재 A</span></div><div class="row"><span class="nm">스폰서 ${Math.min(4, L)}곳 · 연 ${L * 12}억</span></div></div>`;
    case 'train': return `<div class="card"><h4>이번 주 훈련</h4>${[['타격', 70], ['투구', 55], ['수비', 40], ['주루', 30]].map(([t, p]) => `<div class="row"><span class="nm">${t}</span><span style="width:55%">${bar(p)}</span></div>`).join('')}<p class="muted">시설 보너스 · 성장 속도 +${(L - 1) * 8}%</p></div>`;
    case 'scout': return `<div class="card"><h4>지켜보는 유망주</h4>${[['고3 · 우투', '강하람', 'A'], ['대학 · 포수', '윤시우', 'B+'], ['독립리그 · 외야', '정바다', 'B']].map(([p, n, g]) => `<div class="row"><span class="pos" style="width:84px">${p}</span><span class="nm">${n}</span><span class="chip g">잠재 ${g}</span></div>`).join('')}</div>`;
    case 'med': return `<div class="stats"><div class="stat"><b>${80 + L * 2}</b><span>평균 컨디션</span></div><div class="stat"><b>1명</b><span>부상자</span></div></div><div class="card"><h4>재활 중</h4><div class="row"><span class="nm">오세찬 · 햄스트링</span><span class="chip r">복귀 D-${7 - L}</span></div></div>`;
    case 'shop': return `<div class="stats"><div class="stat"><b>Lv.${L * 3}</b><span>팬덤 레벨</span></div><div class="stat"><b>${(L * L * 0.8).toFixed(1)}억</b><span>이번 달 굿즈 매출</span></div></div><div class="card"><h4>인기 굿즈</h4><div class="row"><span class="nm">🧢 홈 유니폼 모자</span></div><div class="row"><span class="nm">🦊 여우 잡는 응원봉</span></div></div>`;
    case 'dorm': return `<div class="card"><h4>숙소 만족도</h4>${bar(55 + L * 8)}<p class="muted">식단 · 휴게실이 선수 사기에 영향을 줘요</p></div>`;
    case 'sponsor': return `<div class="card"><h4>스폰서 ${Math.min(4, L)}곳 · 연 ${L * 12}억</h4>${['푸른바다 식품', '번개 통신', '초록숲 건설', '빨강 자동차'].slice(0, Math.min(4, L)).map((t) => `<div class="row"><span class="nm">🤝 ${t}</span></div>`).join('')}</div>`;
    case 'farm': return `<div class="card"><h4>퓨처스 유망주</h4><div class="row"><span class="nm">강하람 · 투수</span><span class="chip">${58 + L}</span></div><div class="row"><span class="nm">정바다 · 외야</span><span class="chip">${55 + L}</span></div>${L >= 3 ? `<div class="row"><span class="nm">🎒 아카데미 · 중3 유격수 한별</span><span class="chip g">잠재 A</span></div>` : '<p class="muted">2군 구장 Lv.3부터 유소년 아카데미</p>'}</div>`;
    case 'hof': return `<div class="card"><h4>명예의 전당 · ${L * 2}자리</h4><div class="row"><span class="nm">“철벽” 문기태 · 통산 210승</span><span class="chip">헌액</span></div><div class="row"><span class="nm">“홈런왕” 배윤호 · 통산 412홈런</span><span class="chip">후보</span></div></div>`;
    case 'food': return `<div class="stats"><div class="stat"><b>${L * 3}곳</b><span>가게</span></div><div class="stat"><b>${(L * 1.6).toFixed(1)}억</b><span>경기날 매출</span></div></div><div class="card"><h4>인기 메뉴</h4><div class="row"><span class="nm">🍗 가디언즈 치킨</span></div><div class="row"><span class="nm">🌭 홈런 핫도그</span></div></div>`;
    case 'park': return `<div class="card"><h4>어린이 팬 ${L * 300}명 / 주</h4>${bar(40 + L * 10)}<p class="muted">어린이 팬이 늘면 10년 뒤 팬덤이 커져요</p></div>`;
    case 'academy': return `<div class="card"><h4>아카데미 유망주 ${L * 4}명</h4><div class="row"><span class="nm">중3 · 유격수 · 한별</span><span class="chip g">잠재 A</span></div><div class="row"><span class="nm">고1 · 투수 · 서우진</span><span class="chip g">잠재 B+</span></div><p class="muted">아카데미 출신은 연고 우선 지명으로 데려올 수 있어요</p></div>`;
    case 'lab': return `<div class="stats"><div class="stat"><b>−${L * 6}%</b><span>부상 확률</span></div><div class="stat"><b>+${L * 3}%</b><span>훈련 효율</span></div></div>`;
    case 'hotel': return `<div class="stats"><div class="stat"><b>${ROOMS[L]}실</b><span>객실</span></div><div class="stat"><b>${70 + L * 4}%</b><span>경기날 점유율</span></div></div><div class="card"><h4>원정 팬 패키지</h4><div class="row"><span class="nm">🏨 숙박 + 경기 티켓</span><span class="chip">인기</span></div></div>`;
    case 'camp': return `<div class="card"><h4>임시 선수단 시설</h4><div class="row"><span class="nm">📦 컨테이너 라커룸</span></div><div class="row"><span class="nm">🥎 간이 배팅 케이지</span></div><div class="row"><span class="nm">🩹 구급 상자</span><span class="chip r">의무실 없음</span></div></div>`;
    case 'airport': return `<div class="card"><h4>외국인 후보 ${L + 1}명</h4><div class="row"><span class="nm">루카스 페냐 · 외야 · 도미니카</span><span class="chip g">A</span></div><div class="row"><span class="nm">켄지 오노 · 투수 · 일본</span><span class="chip g">B+</span></div></div>`;
  }
  return '';
}
function upgradeCard(b) {
  if (b.fixed) return `<div class="card up"><h4>🏕️ 선수단 섬으로 독립하기</h4><p class="muted">지금은 구장 옆 컨테이너에서 훈련하고 생활해요 · 훈련 효율 −20%</p><button class="cta" data-gozone>🏝️ 선수단 섬 예정지 보기</button></div>`;
  const L = lv[b.id], w = works[b.id];
  const dots = `<div class="lvdots">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= L ? 'on' : i === L + 1 && w ? 'next' : ''}"></i>`).join('')}</div>`;
  if (w) return `<div class="card up"><h4>🏗️ 공사 중 · Lv.${L + 1}</h4>${dots}${bar(Math.round((1 - w.left / w.total) * 100), 'build')}<p class="muted">${w.left}주 남았어요 · 시안에서는 1초가 1주예요</p><button class="cta sub" data-rush>⏩ 바로 완공 (시안용)</button></div>`;
  if (L >= 5) return `<div class="card up"><h4>✨ 최고 단계 Lv.5</h4>${dots}</div>`;
  const n = L + 1, c = cost(b, n);
  let btn = `<button class="cta" data-up>🏗️ ${L ? '증축' : '건설'} · ${won(c)} · ${weeksFor(n)}주</button>`;
  if (!reqOk(b)) btn = `<button class="cta" disabled>🔒 ${BY[b.req[0]].name} Lv.${b.req[1]} 필요</button>`;
  else if (money < c) btn = `<button class="cta" disabled>💰 자금이 부족해요 (${won(c)})</button>`;
  return `<div class="card up"><h4>${L ? `Lv.${L} → Lv.${n}` : '새로 짓기'}</h4>${dots}<p class="muted">${L ? EFFECT[b.id](n) : `건물이 생기고 <b>${b.sub}</b> 메뉴가 열려요`}</p>${btn}</div>`;
}
function render() {
  const b = current; if (!b) return;
  const L = lv[b.id];
  const top = L === 0 ? `<div class="lockbox"><div class="big">${works[b.id] ? '🏗️' : '🌱'}</div><p>${works[b.id] ? '짓는 중이에요' : '아직 빈 땅이에요'}</p></div>` : info(b, L);
  sheet.innerHTML = `<div class="sh-head"><div class="sh-ico">${L ? b.icon : '🏗️'}</div><div class="sh-t"><b>${b.name}${L ? ` · Lv.${L}` : ''}</b><span>${b.sub}</span></div><button class="x" aria-label="닫기">✕</button></div>${upgradeCard(b)}${top}`;
}
sheet.addEventListener('click', (e) => {
  if (e.target.closest('.x')) return close();
  if (curZone) { if (e.target.closest('[data-zup]')) startZone(curZone); else if (e.target.closest('[data-zrush]')) finishZone(curZone); return; }
  if (!current) return;
  if (e.target.closest('[data-gozone]')) return openZone(ZB.team);
  if (e.target.closest('[data-up]')) startWork(current);
  else if (e.target.closest('[data-rush]')) finish(current);
});
let current = null, bounce = null, bounceT = 0;
function focusFor(b, sh = 0.4, zm = 1) {
  const z = zm * (b.id === 'stadium' ? 1.9 : b.id === 'farm' || b.id === 'airport' ? 2.6 : 3.2) * (EXT ? 0.6 : 1); // 게임 화면에선 건물 주변까지 보이게 덜 당겨요
  const p = new THREE.Vector3(b.x, b.h * 0.35, b.lz ?? b.z);
  if (b.crew?.length) { b.group.updateMatrixWorld(true); const c = new THREE.Vector3(), q = new THREE.Vector3(); b.crew.forEach((w) => c.add(w.g.getWorldPosition(q))); c.divideScalar(b.crew.length); p.set(c.x, 1, c.z); }
  const down = new THREE.Vector3(0, -1, 0).applyQuaternion(cam.quaternion);
  return { p: p.addScaledVector(down, (cam.top / z) * sh), z };
}
function open(id) {
  const b = BY[id];
  if (walkOn) { ownerToBuilding(b); return; }
  if (api.onTap) { bounce = b; bounceT = 0; api.onTap(id); return; }
  curZone = null; curPlayer = null; ZONES.forEach((q) => q.lbl.classList.remove('on'));
  current = b; render();
  sheet.classList.add('open'); root.classList.add('sheet');
  BUILDINGS.forEach((q) => q.lbl.classList.toggle('on', q === b));
  const f = focusFor(b); flyTo(f.p, f.z);
  bounce = b; bounceT = 0;
}
let curPlayer = null;
function openPlayer(i) {
  if (walkOn) { ownerToPlayer(players[i]); return; }
  if (api.onTap) { api.onTap('player:' + (players[i]?.d.id ?? i)); return; }
  const p = players[i]; current = null; curZone = null; curPlayer = p;
  const where = p.hidden ? '경기에 나가 있어요' : p.path.length ? `${p.dest.name}(으)로 가는 중` : `${p.dest.name}에 있어요`;
  sheet.innerHTML = `<div class="sh-head"><div class="sh-ico" style="font-size:17px;font-weight:900">${p.d.num}</div><div class="sh-t"><b>${p.d.n}</b><span>${p.d.pos} · 가디언즈</span></div><button class="x" aria-label="닫기">✕</button></div>
    <div class="stats"><div class="stat"><b>${p.d.o}</b><span>능력치</span></div><div class="stat"><b>${p.d.inj ? '재활 중' : 78 + (p.d.num % 17)}</b><span>${p.d.inj ? '상태' : '컨디션'}</span></div></div>
    <div class="card"><h4>💬 한마디</h4><p style="font-weight:700;font-size:14px">“${p.d.q}”</p><p class="muted">지금: ${where}</p></div>`;
  sheet.classList.add('open'); root.classList.add('sheet');
  BUILDINGS.forEach((q) => q.lbl.classList.remove('on'));
  const down = new THREE.Vector3(0, -1, 0).applyQuaternion(cam.quaternion);
  flyTo(new THREE.Vector3(p.g.position.x, 1, p.g.position.z).addScaledVector(down, (cam.top / 3.6) * 0.4), 3.6);
}
function close() {
  if (!current && !curPlayer && !curZone) return;
  current = null; curPlayer = null; curZone = null;
  sheet.classList.remove('open'); root.classList.remove('sheet');
  flyTo(homeTarget(), homeZoom());
}
{ const k = (e) => { if (e.key === 'Escape') close(); }; addEventListener('keydown', k); offs.push(() => removeEventListener('keydown', k)); }
let fly = null;
function flyTo(t, z, done) { const pd = fly?.done; fly = { done: pd && done ? () => { pd(); done(); } : done || pd, t: 0, ft: controls.target.clone(), tt: t.clone(), fz: cam.zoom, tz: z, off: cam.position.clone().sub(controls.target) }; }

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let press = null;
renderer.domElement.addEventListener('pointerdown', (e) => { press = { x: e.clientX, y: e.clientY, t: performance.now() }; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!press) return;
  const tap = Math.hypot(e.clientX - press.x, e.clientY - press.y) < 8 && performance.now() - press.t < 450;
  press = null;
  if (!tap) return;
  { const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); }
  ray.setFromCamera(ndc, cam);
  if (walkOn) { walkTap(); return; }
  const hits = ray.intersectObjects([...BUILDINGS.filter((b) => b.group.visible).map((b) => b.group), ...players.filter((p) => p.g.visible).map((p) => p.g), ...(rivals?.groups || []), ...(rivals?.camp ? [rivals.camp.g] : [])], true);
  if (hits.length) {
    let o = hits[0].object; while (o && o.userData.bid === undefined && o.userData.pid === undefined && o.userData.rid === undefined && !o.userData.camp) o = o.parent;
    if (o?.userData.camp) { api.onTap?.('camp'); return; }
    if (o?.userData.rid !== undefined) { openRival(o.userData.rid); return; }
    if (o?.userData.pid !== undefined) { openPlayer(o.userData.pid); return; }
    if (o) { open(o.userData.bid); return; }
  }
  close();
});

// ───────── 루프 ─────────
frame();
if (api.name) BY.stadium.name = api.name;
setPreset(api.initial || 1);
ROSTER.forEach((d, i) => {
  const g = makePlayer(d); g.userData.pid = i; scene.add(g);
  g.position.set(PLAZA.x + (rnd() - 0.5) * 8, 0, PLAZA.z + (rnd() - 0.5) * 8);
  players.push({ d, g, path: [], wait: 0, seed: i });
});
applySeason(api.season ?? 0);
if (api.hour != null) hour = api.hour;
applyTime();
// ───────── 탐험형 월드: 바다 건너 상대 구단 섬 ─────────
let rivals = null, worldOn = false;
const W_CENTER = new THREE.Vector3(20, 0, 8);
const camDirs = () => {
  const f = new THREE.Vector3().subVectors(controls.target, cam.position); f.y = 0; f.normalize();
  return { fwd: f, right: new THREE.Vector3(-f.z, 0, f.x) };
};
const rivalHtml = (d) => `${d.icon || '⚾'}<span class="nm"> ${d.short}</span><em>${d.rank ? d.rank + '위' : '-'}</em>${d.opp ? '<em class="op">오늘 상대</em>' : ''}`;
let homeLbl = null, campLbl = null, campD = null;
const campColor = () => (api.colors ? '#' + api.colors[1].toString(16).padStart(6, '0') : '#1d2b53');
// 캠프 섬: 캠프 기간에만 리그 월드에 떠요 ({ loc, ko, icon, kind: 'spring'|'fall' } 또는 null)
function setCamp(d) {
  campD = d || null;
  if (!rivals) return;
  rivals.setCamp(campD, campColor());
  rivalLabels(); setBounds();
  if (worldOn) { const z = worldZoom(); controls.minZoom = Math.min(0.8, z * 0.8); flyTo(W_TGT, z); }
}
function rivalLabels() {
  if (!homeLbl) { homeLbl = document.createElement('button'); homeLbl.className = 'lbl rv me'; homeLbl.innerHTML = `🏠<span class="nm"> 우리 섬</span>`; homeLbl.onclick = (e) => { e.stopPropagation(); api.onTap?.('world:home'); }; labels.appendChild(homeLbl); }
  homeLbl.style.display = worldOn ? '' : 'none';
  if (!campLbl) { campLbl = document.createElement('button'); campLbl.className = 'lbl rv camp'; campLbl.onclick = (e) => { e.stopPropagation(); api.onTap?.('camp'); }; labels.appendChild(campLbl); }
  campLbl.innerHTML = campD ? `${campD.icon || '🏕️'}<span class="nm"> ${campD.ko}</span><em>${campD.kind === 'fall' ? '마무리 캠프' : '스프링캠프'}</em>` : '';
  campLbl.style.display = worldOn && campD && rivals?.camp ? '' : 'none';
  for (const r of rivals.items) {
    if (!r.lbl) { r.lbl = document.createElement('button'); r.lbl.className = 'lbl rv'; const id = r.id; r.lbl.onclick = (e) => { e.stopPropagation(); openRival(id); }; labels.appendChild(r.lbl); }
    r.lbl.innerHTML = rivalHtml(r.d); r.lbl.classList.toggle('opp', !!r.d.opp);
    r.lbl.style.display = worldOn ? '' : 'none';
  }
}
const OUR = () => [{ x: 0, z: 0, rx: 38, rz: 31 }, { x: ZB.team.cx, z: ZB.team.cz, rx: ZB.team.rx + 5, rz: ZB.team.rz + 5 }];
function setRivals(list, homeCity = api.homeCity) {
  if (!list?.length) return;
  if (!rivals) { const { fwd, right } = camDirs(); rivals = createRivals({ THREE, Builder, C, scene, center: W_CENTER, teams: list, fwd, right, home: homeCity, obstacles: OUR(), season }); rivalLabels(); setBounds(); return; }
  const old = rivals.items.map((r) => r.lbl);
  if (rivals.setTeams(list, homeCity)) afterRebuild(old);
  rivalLabels();
}
seasonHook = (i) => { if (!rivals) return; const old = rivals.items.map((r) => r.lbl); if (rivals.setSeason(i)) { afterRebuild(old); rivalLabels(); } };
function afterRebuild(old) {
  old.forEach((l) => l?.remove()); setGames(lastGames); if (campD) rivals.setCamp(campD, campColor()); setBounds();
}
// 오늘 경기 배편: 우리 구단이면 우리 섬, 아니면 그 구단 섬
let lastGames = [];
function setGames(games) {
  lastGames = games || [];
  if (!rivals) return;
  const posOf = (id) => {
    const r = rivals.items.find((x) => x.id === id);
    if (r) return { x: r.x, z: r.z, r: ISLAND_R };
    return { x: 0, z: 0, r: 31 };
  };
  const teamOf = (id) => rivals.items.find((x) => x.id === id)?.d || { color: api.colors ? '#' + api.colors[1].toString(16).padStart(6, '0') : '#1d2b53', color2: '#ffffff' };
  // 우리 원정 경기는 배 대신 구단 전세기로 날아가요
  rivals.setGames(lastGames.filter((g) => rivals.items.some((r) => r.id === g.away)), posOf, teamOf, OUR());
}
function openRival(id) {
  const r = rivals?.items.find((x) => x.id === id); if (!r) return;
  bounce = { group: r.g, rv: true }; bounceT = 0;
  api.onTap?.('team:' + id);
}
// 리그 월드 화면: 모든 섬이 들어오게 가운데·확대 비율을 정해요 (땅의 세로 길이는 카메라 기울기만큼 줄어 보여요 ≈ 0.72)
let W_BOUNDS = [-200, 240, -200, 220], W_TGT = W_CENTER.clone(), wFrame = null;
function setBounds() {
  wFrame = rivals.frame();
  W_TGT = new THREE.Vector3(wFrame.x, 0, wFrame.z);
  const R = Math.hypot(wFrame.w, wFrame.h) / 2 + 60;
  W_BOUNDS = [wFrame.x - R, wFrame.x + R, wFrame.z - R, wFrame.z + R];
  if (worldOn) PAN_BOUNDS = W_BOUNDS;
}
const worldZoom = () => {
  const a = W() / H(), v = a < 1 ? 45 / a : Math.max(34, 45 / a), f = wFrame || { w: 260, h: 320 };
  return Math.max(0.18, Math.min(1.2, (v * a) / (f.w / 2 + 8), v / (0.72 * (f.h / 2 + 22))));
};
function setWorld(on) {
  if (!rivals || on === worldOn) return;
  worldOn = on;
  root.classList.toggle('world', on);
  rivalLabels();
  if (on && fly) fly.done = null;
  if (on) { PAN_BOUNDS = W_BOUNDS; const z = worldZoom(); controls.minZoom = Math.min(0.8, z * 0.8); flyTo(W_TGT, z); }
  else flyTo(homeTarget(), homeZoom(), () => { PAN_BOUNDS = PAN_HOME; controls.minZoom = 0.8; });
}
// ───────── 탐험형 월드 4단계: 원정 전세기 · 구단주 산책 ─────────
let awayTrip = false;
function makePlane(sc = 1) {
  const b = Builder(), c1 = api.colors?.[1] ?? C.navy, c2 = api.colors?.[0] ?? C.white;
  b.box(0, 0, 0, 1.1, 1.1, 5.2, C.white); b.box(0, 0.05, 0, 1.12, 0.22, 5.22, c1);
  b.box(0, 0.15, 2.75, 0.8, 0.8, 0.5, C.white); b.box(0, 0.45, 2.55, 0.7, 0.3, 0.32, 0x26354f);
  b.box(0, 0.3, 0.2, 6.4, 0.16, 1.3, C.white); b.box(0, 0.32, 0.2, 6.5, 0.1, 0.35, c1);
  for (const x of [-1.7, 1.7]) b.box(x, -0.3, 0.4, 0.5, 0.5, 1.1, c2);
  b.box(0, 0.9, -2.3, 0.16, 1.5, 0.9, c1); b.box(0, 0.6, -2.4, 2.4, 0.12, 0.7, C.white);
  for (let z = -1.6; z <= 1.8; z += 0.7) for (const x of [-0.56, 0.56]) b.win(x, 0.45, z, 0.04, 0.22, 0.3);
  const g = b.build(); g.scale.setScalar(sc); g.rotation.order = 'YXZ';
  return g;
}
// 오늘 상대 섬 방향 (모르면 오른쪽 위로)
function oppDir() {
  const r = rivals?.items.find((x) => x.d.opp);
  const v = r ? new THREE.Vector3(r.x, 0, r.z) : new THREE.Vector3(1, 0, -1);
  return v.setY(0).normalize();
}
const planes = [];
// 우리 섬: 구장 위에서 이륙해 상대 섬 쪽으로 날아가요 (돌아올 땐 반대로)
function sendPlane(out) {
  if (EXT && !life) return;
  const g = makePlane(1), dir = oppDir();
  const A = new THREE.Vector3(BY.stadium.x, 3, BY.stadium.z + 6), B = A.clone().addScaledVector(dir, 170).setY(46);
  scene.add(g);
  planes.push({ g, from: out ? A : B, to: out ? B : A, t: 0, dur: 8, out });
  toast(out ? `✈️ 구단 전세기 출발 → ${life?.opp || '원정'}` : '✈️ 원정 마치고 섬으로 돌아왔어요');
}
let wPlane = null;
function updatePlanes(dt) {
  for (let i = planes.length - 1; i >= 0; i--) {
    const q = planes[i]; q.t = Math.min(1, q.t + dt / q.dur);
    const e = q.out ? q.t * q.t : 1 - (1 - q.t) * (1 - q.t);
    const prev = q.g.position.clone();
    q.g.position.lerpVectors(q.from, q.to, e);
    const d = q.g.position.clone().sub(prev);
    if (d.lengthSq() > 1e-6) { q.g.rotation.y = Math.atan2(d.x, d.z); q.g.rotation.x = -Math.atan2(d.y, Math.hypot(d.x, d.z)); }
    q.g.rotation.z = Math.sin(q.t * 6) * 0.06;
    if (q.t >= 1) { disposeGroup(q.g); planes.splice(i, 1); }
  }
  // 리그 월드: 원정 가는 날이면 우리 섬 → 상대 섬으로 전세기가 오가요
  const r = !worldOn ? null : rivals?.camp ? rivals.camp : life?.kind === 'away' ? rivals?.items.find((x) => x.d.opp) : null;
  if (!r) { if (wPlane) wPlane.g.visible = false; return; }
  if (!wPlane) { wPlane = { g: makePlane(3.2), t: 0 }; scene.add(wPlane.g); }
  const w = wPlane; w.g.visible = true; w.t = (w.t + dt / 9) % 1;
  const u = Math.min(1, w.t / 0.85), A = new THREE.Vector3(0, 6, 0), B = new THREE.Vector3(r.x, 6, r.z);
  const prev = w.g.position.clone();
  w.g.position.lerpVectors(A, B, u); w.g.position.y = 6 + Math.sin(u * Math.PI) * 38;
  w.g.visible = w.t < 0.85;
  const d = w.g.position.clone().sub(prev);
  if (d.lengthSq() > 1e-6) { w.g.rotation.y = Math.atan2(d.x, d.z); w.g.rotation.x = -Math.atan2(d.y, Math.hypot(d.x, d.z)); }
}
// 구단주 산책: 구단주가 섬을 걷고, 선수를 누르면 다가가 말을 걸어요
let walkOn = false, owner = null;
// 전체 화면 조작 모드: 들어갈 때 하늘에서 구단주 등 뒤로 내려오는 카메라, 경영 메뉴를 보는 동안엔 잠깐 멈춤
const WALK_POLAR = 1.12, WALK_ZOOM = 3.1;
let camAnim = null, walkHold = false;
const _sph = new THREE.Spherical(), HOME_SPH = new THREE.Spherical().setFromVector3(new THREE.Vector3(80, 94, 45).sub(HOME_T));
const wrapA = (a) => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
// 카메라를 목표 지점·확대·기울기·방향으로 부드럽게 옮겨요 (fp: 시작 기울기를 따로 줄 때)
function animCam(tt, tz, tp, ta, dur, o = {}) {
  _sph.setFromVector3(cam.position.clone().sub(controls.target));
  fly = null;
  camAnim = { t: 0, dur, ft: controls.target.clone(), tt: tt.clone(), fz: o.fz ?? cam.zoom, tz, fp: o.fp ?? _sph.phi, tp, fa: _sph.theta, ta: _sph.theta + wrapA(ta - _sph.theta), R: Math.max(80, _sph.radius), done: o.done };
  controls.minPolarAngle = 0.05; controls.maxPolarAngle = 1.3; controls.enabled = false;
}
function stepCamAnim(dt) {
  const a = camAnim; a.t = Math.min(1, a.t + dt / a.dur);
  const e = a.t * a.t * (3 - 2 * a.t);
  controls.target.lerpVectors(a.ft, a.tt, e);
  // 기울기는 처음엔 천천히(하늘에서 내려다보다가) 끝에서 빠르게 눕혀요
  const ep = Math.pow(e, 1.6);
  cam.position.setFromSphericalCoords(a.R, lerp(a.fp, a.tp, ep), lerp(a.fa, a.ta, e)).add(controls.target);
  cam.zoom = lerp(a.fz, a.tz, e); cam.updateProjectionMatrix(); cam.lookAt(controls.target);
  if (a.t >= 1) {
    camAnim = null; controls.enabled = true;
    controls.minPolarAngle = walkOn ? 0.4 : 0.4; controls.maxPolarAngle = walkOn ? 1.3 : 1.15;
    a.done?.();
  }
}
function makeOwner() {
  const b = Builder(), suit = 0x1b2440;
  for (const sx of [-0.2, 0.2]) { b.box(sx, 0, 0.03, 0.34, 0.2, 0.5, 0x111111); b.box(sx, 0.2, 0, 0.32, 0.75, 0.34, suit); }
  b.box(0, 0.95, 0, 0.92, 0.72, 0.52, suit); b.box(0, 1.1, 0.24, 0.3, 0.55, 0.06, C.white); b.box(0, 1.05, 0.27, 0.12, 0.5, 0.04, C.gold);
  for (const sx of [-0.58, 0.58]) { b.box(sx, 1.0, 0, 0.24, 0.62, 0.28, suit); b.box(sx, 0.8, 0, 0.24, 0.2, 0.28, C.skin); }
  b.box(0, 1.65, 0, 0.8, 0.72, 0.74, C.skin);
  b.box(0, 2.3, 0, 0.84, 0.16, 0.8, 0x9aa0a8); b.box(0, 1.95, -0.36, 0.84, 0.5, 0.1, 0x9aa0a8);
  b.box(-0.18, 1.95, 0.375, 0.09, 0.14, 0.02, 0x1a1a1a); b.box(0.18, 1.95, 0.375, 0.09, 0.14, 0.02, 0x1a1a1a);
  b.box(0, 1.98, 0.38, 0.62, 0.05, 0.02, 0x1a1a1a);
  const g = b.build();
  const sp = new THREE.Sprite(emoMat('👑')); sp.scale.set(1.2, 1.2, 1); sp.position.y = 3.2; g.add(sp);
  return g;
}
function zoneAt(x, z) { for (const q of ZONES) if (q.open && q.rise === undefined && ((x - q.cx) / q.rx) ** 2 + ((z - q.cz) / q.rz) ** 2 < 1.05) return q.id; return null; }
function pathToPoint(x, z) {
  const o = owner.g.position, zf = zoneAt(o.x, o.z), zt = zoneAt(x, z);
  if (zf === zt) return [[x, z]];
  if (!zf) { const q = ZB[zt]; return [[PLAZA.x, PLAZA.z], ...q.via, [q.bridge[2], q.bridge[3]], [q.plaza[0], q.plaza[1]], [x, z]]; }
  if (!zt) return [...backPath(zf), [PLAZA.x, PLAZA.z], [x, z]];
  return [[x, z]];
}
function ownerToBuilding(b) {
  if (!owner || !b?.door) return;
  owner.target = null; owner.path = pathToPoint(b.door[0], b.door[1] + 1.2);
  bounce = b; bounceT = 0;
}
function ownerToPlayer(p) {
  if (!owner || !p) return;
  if (p.hidden) { toast(`🏟️ ${p.d.n} 선수는 경기에 나가 있어요`); return; }
  p.path = []; p.wait = 40;
  const o = owner.g.position, pp = p.g.position, d = Math.hypot(o.x - pp.x, o.z - pp.z) || 1;
  const near = zoneAt(o.x, o.z) === zoneAt(pp.x, pp.z);
  const sx = pp.x + (near ? ((o.x - pp.x) / d) * 1.7 : 0), sz = pp.z + (near ? ((o.z - pp.z) / d) * 1.7 : 1.7);
  owner.target = p; owner.tries = 0; owner.path = pathToPoint(sx, sz);
  toast(`🚶 ${p.d.n} 선수에게 가는 중…`);
}
function walkTap() {
  const hits = ray.intersectObjects([...BUILDINGS.filter((b) => b.group.visible).map((b) => b.group), ...players.filter((p) => p.g.visible).map((p) => p.g)], true);
  if (!hits.length) return;
  let o = hits[0].object; while (o && o.userData.bid === undefined && o.userData.pid === undefined) o = o.parent;
  if (o?.userData.pid !== undefined) ownerToPlayer(players[o.userData.pid]);
  else if (o) ownerToBuilding(BY[o.userData.bid]);
}
function setWalk(on) {
  if (on === walkOn) return;
  if (on && worldOn) setWorld(false);
  walkOn = on; root.classList.toggle('walk', on);
  if (on) {
    if (!owner) { owner = { g: makeOwner(), path: [], seed: 7 }; scene.add(owner.g); }
    owner.g.visible = true; owner.path = []; owner.target = null; walkHold = false;
    owner.g.position.set(PLAZA.x + 2, 0, PLAZA.z + 3); owner.g.rotation.y = Math.PI;
    if (fly) fly.done = null;
    // 하늘 높이에서 내려다보다가 구단주 등 뒤로 쭉 내려와요 (시작할 때 하얀 번쩍임으로 장면을 바꿔요)
    root.classList.remove('warp'); void root.offsetWidth; root.classList.add('warp');
    animCam(new THREE.Vector3(owner.g.position.x, 1, owner.g.position.z), WALK_ZOOM, WALK_POLAR, owner.g.rotation.y + Math.PI, 1.8, { fz: ZK * 0.75, fp: 0.08, done: () => toast('🚶 조이스틱으로 걸어요 · 선수 옆에서 말 걸기') });
    walkUI.hidden = false; drawMini(true);
  } else {
    walkUI.hidden = true; wMenu.hidden = true; joyV.x = joyV.y = 0; keys.clear(); if (boat) endBoat(true);
    if (owner) { owner.g.visible = false; if (owner.target) owner.target.wait = 1; owner.target = null; }
    walkHold = false;
    animCam(homeTarget(), homeZoom(), HOME_SPH.phi, HOME_SPH.theta, 1.0);
  }
}
// 경영 메뉴를 보는 동안: 구단주는 그 자리에 서 있고 조작 버튼은 숨겨요. 메뉴를 닫으면 다시 구단주 쪽으로 카메라가 돌아와요
function holdWalk(on) {
  on = !!on;
  if (!walkOn || on === walkHold) return;
  walkHold = on;
  walkUI.hidden = on;
  if (on) { joyV.x = joyV.y = 0; keys.clear(); wMenu.hidden = true; if (owner?.target) owner.target = null; owner && (owner.path = []); }
  else if (owner) { _sph.setFromVector3(cam.position.clone().sub(controls.target)); animCam(new THREE.Vector3(owner.g.position.x, 1, owner.g.position.z), WALK_ZOOM, WALK_POLAR, _sph.theta, 0.8); }
}
function updateOwner(dt, t) {
  if (!walkOn || !owner || walkHold) return;
  if (boat) { updateBoat(dt, t); return; }
  if (manualMove(dt, t)) { /* 조이스틱·키보드로 걷는 중 */ }
  else if (owner.path.length) walk(owner, dt, t, owner.path.length > 2 ? 13 : 7.5); // 다리 건너 멀리 갈 땐 빠르게
  else {
    owner.g.position.y = 0;
    const p = owner.target;
    if (p) {
      const pp = p.g.position, o = owner.g.position, d = Math.hypot(pp.x - o.x, pp.z - o.z);
      if (d < 2.9) {
        owner.target = null; p.wait = 6;
        owner.g.rotation.y = Math.atan2(pp.x - o.x, pp.z - o.z); p.g.rotation.y = Math.atan2(o.x - pp.x, o.z - pp.z);
        api.onTap?.('talk:' + p.d.id);
      } else if (++owner.tries > 3 || p.hidden) { owner.target = null; toast(`${p.d.n} 선수가 자리를 떠났어요`); }
      else { p.path = []; p.wait = 40; owner.path = pathToPoint(pp.x, pp.z + 1.7); }
    }
  }
  ctxT -= dt; if (ctxT <= 0) { ctxT = 0.2; updateContext(); drawMini(); }
  // 카메라가 구단주를 따라가요
  if (!fly && !camAnim) {
    const k = Math.min(1, dt * 2.5), dx = (owner.g.position.x - controls.target.x) * k, dz = (owner.g.position.z - controls.target.z) * k;
    controls.target.x += dx; controls.target.z += dz; cam.position.x += dx; cam.position.z += dz;
  }
}
// ───────── 직접 조작 모드: 조이스틱(폰)·WASD(PC)로 걷고, 다리로 선수단 섬, 항구에서 배로 다른 구단 섬 ─────────
const walkUI = $('walkui'), joyEl = $('joy'), joyKnob = joyEl.querySelector('i'), wAct = $('wAct'), wAct2 = $('wAct2'), wMenu = $('wMenu'), wMap = $('wMap');
const joyV = { x: 0, y: 0 }, keys = new Set();
{
  let pid = null;
  const set = (e) => {
    const r = joyEl.getBoundingClientRect(), R = r.width / 2;
    let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    joyV.x = x; joyV.y = y; joyKnob.style.transform = `translate(${x * R * 0.55}px, ${y * R * 0.55}px)`;
  };
  joyEl.addEventListener('pointerdown', (e) => { pid = e.pointerId; joyEl.setPointerCapture?.(pid); set(e); e.preventDefault(); e.stopPropagation(); });
  joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === pid) { set(e); e.preventDefault(); } });
  const end = (e) => { if (e.pointerId !== pid) return; pid = null; joyV.x = joyV.y = 0; joyKnob.style.transform = ''; };
  joyEl.addEventListener('pointerup', end); joyEl.addEventListener('pointercancel', end);
  // 아이폰: 조이스틱을 당길 때 페이지가 같이 스크롤되지 않게 터치 기본 동작을 막아요 (포인터 이벤트는 그대로 와요)
  const stopTouch = (e) => { if (e.cancelable) e.preventDefault(); };
  joyEl.addEventListener('touchstart', stopTouch, { passive: false }); joyEl.addEventListener('touchmove', stopTouch, { passive: false });
  const kd = (e) => { if (!walkOn || /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '')) return; const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) { keys.add(k); if (k !== 'shift') e.preventDefault(); } };
  const ku = (e) => keys.delete(e.key.toLowerCase());
  addEventListener('keydown', kd); addEventListener('keyup', ku); offs.push(() => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); });
}
// 걸을 수 있는 땅: 본섬 · 열린 선수단 섬 · 다리 / 막는 것: 지어진 건물
const onBridge = (x, z) => ZONES.some((q) => q.open && q.rise === undefined && q.bridge && segDist(x, z, q.bridge) < 1.7);
const blocked = (x, z) => BUILDINGS.some((b) => b.group.visible && lv[b.id] > 0 && inRect(x, z, b.rect, -0.6));
const walkable = (x, z) => (inIsland(x, z) || onBridge(x, z) || ZONES.some((q) => q.open && q.rise === undefined && zoneLand(q, x, z)) || nearPier(x, z)) && !blocked(x, z);
// 항구: 광장 남쪽 해변 끝의 선착장
let PIER = null;
{
  let ze = 0; for (let z = 0; z < 40; z += 0.5) if (inIsland(0, z)) ze = z;
  PIER = { x: 0, z: ze + 3.2 };
  const b = Builder();
  for (let i = 0; i < 6; i++) b.box(0, -0.45, ze - 0.5 + i, 2.2, 0.2, 0.95, C.plank);
  for (const sx of [-1, 1]) for (const k of [1.5, 4.5]) b.box(sx, -2.2, ze + k, 0.2, 1.9, 0.2, C.wood2);
  b.box(1.3, -0.25, ze + 4.6, 0.3, 0.5, 0.3, C.wood2);
  b.box(-1.6, -0.3, ze + 1.2, 0.6, 0.6, 0.6, C.orange);
  scene.add(b.build());
}
function nearPier(x, z) { return PIER && Math.abs(x - PIER.x) < 1.1 && z > PIER.z - 4 && z < PIER.z + 1.8; }
function manualMove(dt, t) {
  let ix = joyV.x, iy = joyV.y;
  if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
  if (keys.has('d') || keys.has('arrowright')) ix += 1;
  if (keys.has('w') || keys.has('arrowup')) iy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) iy += 1;
  let m = Math.hypot(ix, iy);
  if (m < 0.12) return false;
  if (m > 1) { ix /= m; iy /= m; m = 1; }
  owner.path = []; if (owner.target) { owner.target.wait = 1; owner.target = null; }
  const { fwd, right } = camDirs();
  const run = m > 0.85 || keys.has('shift');
  const sp = (run ? 7.5 : 4.2) * Math.max(0.35, m) * dt;
  const vx = (right.x * ix - fwd.x * iy) * sp, vz = (right.z * ix - fwd.z * iy) * sp;
  const o = owner.g.position;
  if (walkable(o.x + vx, o.z + vz)) { o.x += vx; o.z += vz; }
  else if (walkable(o.x + vx, o.z)) o.x += vx;
  else if (walkable(o.x, o.z + vz)) o.z += vz;
  owner.g.rotation.y = Math.atan2(vx, vz);
  o.y = Math.abs(Math.sin(t * (run ? 14 : 10))) * 0.12;
  return true;
}
// 지금 할 수 있는 일: 선수 옆 → 말 걸기, 건물 앞 → 들어가기, 선착장 → 배 타기
let ctxT = 0, ctx = null;
function updateContext() {
  if (!owner || boat) return;
  const o = owner.g.position;
  let best = null, bd = 3;
  for (const p of players) { if (!p.g.visible || p.hidden) continue; const d = Math.hypot(p.g.position.x - o.x, p.g.position.z - o.z); if (d < bd) { bd = d; best = { k: 'talk', p }; } }
  if (!best) { bd = 3.4; for (const b of BUILDINGS) { if (!b.group.visible || !(lv[b.id] > 0) || !b.door) continue; const d = Math.hypot(b.door[0] - o.x, b.door[1] - o.z); if (d < bd) { bd = d; best = { k: 'enter', b }; } } }
  if (!best && Math.hypot(PIER.x - o.x, PIER.z - o.z) < 4.2) best = { k: 'boat' };
  const key = best ? best.k + (best.p?.d.id ?? best.b?.id ?? '') : '';
  if (key === (ctx?.key || '')) return;
  ctx = best ? { ...best, key } : null;
  wAct.hidden = !ctx; wAct2.hidden = true;
  if (ctx) wAct.textContent = ctx.k === 'talk' ? `💬 말 걸기 · ${ctx.p.d.n}` : ctx.k === 'enter' ? `${ctx.b.icon} 들어가기 · ${ctx.b.name}` : '⛴️ 배 타기';
}
wAct.onclick = (e) => {
  e.stopPropagation();
  if (boat?.arrived) { api.onTap?.('team:' + boat.id); return; }
  if (!ctx) return;
  if (ctx.k === 'talk') { const p = ctx.p, o = owner.g.position; p.path = []; p.wait = 6; owner.g.rotation.y = Math.atan2(p.g.position.x - o.x, p.g.position.z - o.z); p.g.rotation.y = Math.atan2(o.x - p.g.position.x, o.z - p.g.position.z); api.onTap?.('talk:' + p.d.id); }
  else if (ctx.k === 'enter') { bounce = ctx.b; bounceT = 0; api.onTap?.(ctx.b.id); }
  else boatMenu();
};
wAct2.onclick = (e) => { e.stopPropagation(); if (boat?.arrived) sailHome(); };
// 빠른 이동 · 배편 메뉴
const menuRow = (k, ico, nm, sub = '') => `<button data-go="${k}"><span>${ico}</span><b>${nm}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
// 오른쪽 위 작은 지도: 우리 섬(+선수단 섬)·다리·항구·구단주 위치와 바라보는 방향
const miniCv = wMap.querySelector('canvas'), miniCtx = miniCv.getContext?.('2d');
function drawMini(force) {
  if (!miniCtx || !owner || (!force && (walkUI.hidden || !walkOn))) return;
  const c = miniCtx, S = miniCv.width, x0 = -48, x1 = 98, z0 = -42, z1 = 72;
  const sc = Math.min(S / (x1 - x0), S / (z1 - z0)), ox = (S - (x1 - x0) * sc) / 2, oz = (S - (z1 - z0) * sc) / 2;
  const P = (x, z) => [ox + (x - x0) * sc, oz + (z - z0) * sc];
  c.clearRect(0, 0, S, S);
  c.fillStyle = '#2f8fc4'; c.fillRect(0, 0, S, S);
  c.fillStyle = '#7fcf6a'; c.strokeStyle = '#e9d9a6'; c.lineWidth = 3;
  for (const [i, o] of OUR().entries()) { if (i > 0 && !teamOpen()) continue; const [px, pz] = P(o.x, o.z); c.beginPath(); c.ellipse(px, pz, o.rx * sc, o.rz * sc, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
  if (teamOpen()) { const [ax, az] = P(0, 0), [bx, bz] = P(ZB.team.cx, ZB.team.cz); c.strokeStyle = '#c8a36a'; c.lineWidth = 4; c.beginPath(); c.moveTo(ax, az); c.lineTo(bx, bz); c.stroke(); }
  if (PIER) { const [px, pz] = P(PIER.x, PIER.z); c.fillStyle = '#8a5a2b'; c.fillRect(px - 4, pz - 3, 8, 9); }
  const o = owner.g.position, [px, pz] = P(Math.max(x0, Math.min(x1, o.x)), Math.max(z0, Math.min(z1, o.z))), ry = owner.g.rotation.y;
  c.fillStyle = '#ffd23f'; c.strokeStyle = '#0e1630'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(px + Math.sin(ry) * 11, pz + Math.cos(ry) * 11); c.lineTo(px + Math.sin(ry + 2.4) * 7, pz + Math.cos(ry + 2.4) * 7); c.lineTo(px + Math.sin(ry - 2.4) * 7, pz + Math.cos(ry - 2.4) * 7); c.closePath(); c.fill(); c.stroke();
}
function travelMenu() {
  const rows = [menuRow('plaza', '⛲', '광장'), ...BUILDINGS.filter((b) => b.group.visible && lv[b.id] > 0 && b.door).map((b) => menuRow('b:' + b.id, b.icon, b.name)), menuRow('pier', '⚓', '항구', '다른 구단 섬으로 가는 배')];
  openMenu('🗺️ 빠른 이동', rows.join(''));
}
function boatMenu() {
  if (!rivals?.items.length) { toast('지금은 갈 수 있는 섬이 없어요'); return; }
  const rows = rivals.items.slice().sort((a, b) => (a.d.rank || 99) - (b.d.rank || 99)).map((r) => menuRow('sail:' + r.id, r.d.icon || '⚾', r.d.short, `${r.d.rank ? r.d.rank + '위' : ''}${r.d.opp ? ' · 오늘 상대' : ''}`));
  openMenu('⛴️ 어느 섬으로 갈까요?', rows.join(''));
}
function openMenu(title, html) { wMenu.innerHTML = `<div class="wm-h"><b>${title}</b><button data-go="x" aria-label="닫기">✕</button></div><div class="wm-l">${html}</div>`; wMenu.hidden = false; }
wMenu.onclick = (e) => {
  e.stopPropagation();
  const k = e.target.closest('[data-go]')?.dataset.go; if (!k) return;
  wMenu.hidden = true;
  if (k === 'x') return;
  if (k.startsWith('sail:')) return sailTo(k.slice(5));
  const to = k === 'plaza' ? [PLAZA.x + 2, PLAZA.z + 2] : k === 'pier' ? [PIER.x, PIER.z - 3] : (() => { const b = BY[k.slice(2)]; return [b.door[0] + (PLAZA.x - b.door[0]) * 0.08, b.door[1] + 1.4]; })();
  warpTo(to[0], to[1]);
};
wMap.onclick = (e) => { e.stopPropagation(); if (boat) return; travelMenu(); };
function warpTo(x, z) {
  owner.path = []; owner.target = null;
  if (!walkable(x, z)) { for (let r = 0.5; r < 6; r += 0.5) { const a = [[0, r], [r, 0], [-r, 0], [0, -r]].find(([dx, dz]) => walkable(x + dx, z + dz)); if (a) { x += a[0]; z += a[1]; break; } } }
  owner.g.position.set(x, 0, z);
  root.classList.remove('warp'); void root.offsetWidth; root.classList.add('warp');
  flyTo(new THREE.Vector3(x, 1, z), 2.1);
}
// 배 타고 다른 구단 섬으로: 항구 → 섬 (다른 섬은 피해서), 도착하면 구단 보기 / 우리 섬으로
let boat = null;
function makeBoat() {
  const b = Builder(), c = api.colors?.[1] ?? C.navy;
  b.box(0, 0, 0, 1.6, 0.6, 3.6, C.white); b.box(0, 0.05, 0, 1.62, 0.18, 3.62, c); b.box(0, 0.6, -0.3, 1.2, 0.9, 1.4, C.white); b.box(0, 1.5, -0.3, 1.3, 0.15, 1.5, c);
  b.win(0, 0.95, 0.42, 0.9, 0.35, 0.05); b.box(0, 0.6, 1.4, 0.5, 0.25, 0.5, C.gold);
  const g = b.build(); g.scale.setScalar(1.6); return g;
}
function sailTo(id) {
  const r = rivals?.items.find((x) => x.id === id); if (!r) return;
  const path = rivals.sail({ x: PIER.x, z: PIER.z + 1, r: 0.5 }, id, OUR().map((o, i) => (i === 0 ? { ...o, rx: o.rx - 6, rz: o.rz - 6 } : o)));
  if (!path) { toast('그 섬으로 가는 뱃길을 찾지 못했어요'); return; }
  let L = 0, pr = path(0); for (let i = 1; i <= 40; i++) { const q = path(i / 40); L += Math.hypot(q.x - pr.x, q.z - pr.z); pr = q; }
  const g = makeBoat(); scene.add(g);
  owner.g.visible = false; ctx = null; wAct.hidden = true; wAct2.hidden = true;
  boat = { g, path, u: 0, dur: Math.max(4, Math.min(9, L / 22)), id, back: false, arrived: false, name: r.d.short };
  PAN_BOUNDS = W_BOUNDS; controls.minZoom = 0.3;
  flyTo(new THREE.Vector3(PIER.x, 0, PIER.z), 1);
  toast(`⛴️ ${r.d.short} 섬으로 출발!`);
}
function sailHome() {
  if (!boat) return;
  boat.back = true; boat.arrived = false; boat.u = 0; wAct.hidden = true; wAct2.hidden = true;
  toast('⛴️ 우리 섬으로 돌아가요');
}
function updateBoat(dt, t) {
  const b = boat;
  if (!b.arrived) {
    b.u = Math.min(1, b.u + dt / b.dur);
    const e = b.u * b.u * (3 - 2 * b.u), k = b.back ? 1 - e : e, k2 = b.back ? 1 - Math.min(1, e + 0.02) : Math.min(1, e + 0.02);
    const p = b.path(k), q = b.path(k2);
    b.g.position.set(p.x, -2.1 + Math.sin(t * 2.4) * 0.08, p.z);
    if (q.x !== p.x || q.z !== p.z) b.g.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
    b.g.rotation.z = Math.sin(t * 1.7) * 0.05;
    if (!fly) { const dx = (p.x - controls.target.x) * Math.min(1, dt * 3), dz = (p.z - controls.target.z) * Math.min(1, dt * 3); controls.target.x += dx; controls.target.z += dz; cam.position.x += dx; cam.position.z += dz; }
    if (b.u >= 1) {
      if (b.back) { endBoat(); return; }
      b.arrived = true; wAct.textContent = `🏟️ ${b.name} 구단 보기`; wAct.hidden = false; wAct2.textContent = '⛴️ 우리 섬으로'; wAct2.hidden = false;
      toast(`🏝️ ${b.name} 섬에 도착했어요`);
    }
  } else b.g.position.y = -2.1 + Math.sin(t * 2.4) * 0.08;
}
function endBoat(quiet) {
  if (!boat) return;
  disposeGroup(boat.g); boat = null;
  PAN_BOUNDS = worldOn ? W_BOUNDS : PAN_HOME; controls.minZoom = 0.8;
  wAct.hidden = true; wAct2.hidden = true; ctx = null;
  if (owner) { owner.g.visible = walkOn; owner.g.position.set(PIER.x, 0, PIER.z - 3); }
  if (!quiet) { flyTo(new THREE.Vector3(PIER.x, 1, PIER.z - 3), 2.1); toast('⚓ 우리 섬 항구에 도착했어요'); }
}
// 폰이 버거워하면 자동으로 화질을 낮춰요 (처음 3초 평균 프레임으로 판단)
let qT = 0, qN = 0, qDone = false;
function autoQuality(dt) {
  if (qDone) return;
  qT += dt; qN++;
  if (qT < 3) return;
  qDone = true;
  if (qT / qN > 1 / 38) {
    renderer.setPixelRatio(1);
    sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null;
    frame();
  }
}
try { if (api.rivals) setRivals(api.rivals); if (api.camp) setCamp(api.camp); } catch (e) { console.warn('rivals', e); rivals = null; }

const clock = new THREE.Clock(), v3 = new THREE.Vector3();
const __dbg = ({ __island: (k) => root.querySelector(`#iseg [data-i=${k}]`).click(), __zone: (id) => openZone(ZB[id]), __zfinish: (id) => finishZone(ZB[id]), __open: open, __preset: setPreset, __time: (h) => { hour = h; applyTime(); }, __season: applySeason, __player: openPlayer, __start: (id) => startWork(BY[id]), __finish: (id) => finish(BY[id]), __joy: (x, y) => { joyV.x = x; joyV.y = y; }, __owner: () => owner && { x: owner.g.position.x, z: owner.g.position.z, vis: owner.g.visible }, __ctx: () => ctx?.key || '', __act: () => wAct.click(), __act2: () => wAct2.click(), __warp: warpTo, __sail: sailTo, __boat: () => boat && { arrived: boat.arrived, back: boat.back, u: boat.u }, __walkable: (x, z) => walkable(x, z), __pier: () => PIER, __menu: (k) => { if (k === 'travel') travelMenu(); else boatMenu(); return wMenu.textContent; } });
const loop = () => {
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
  if (camAnim) stepCamAnim(dt);
  if (fly) {
    fly.t = Math.min(1, fly.t + dt / 0.7);
    const e = ease(fly.t);
    controls.target.lerpVectors(fly.ft, fly.tt, e);
    cam.position.copy(controls.target).add(fly.off);
    cam.zoom = lerp(fly.fz, fly.tz, e); cam.updateProjectionMatrix();
    if (fly.t >= 1) { const done = fly.done; fly = null; done?.(); }
  }
  // 공사 진행: 1초 = 1주
  tick += EXT ? 0 : dt;
  if (tick >= 1) {
    tick -= 1;
    for (const id of Object.keys(works)) {
      const w = works[id], b = BY[id];
      w.left -= 1;
      if (w.left <= 0) finish(b); else { label(b); if (current === b) render(); }
    }
    for (const z of ZONES) if (z.work) { z.work.left -= 1; if (z.work.left <= 0) finishZone(z); else { zoneLabel(z); if (curZone === z) renderZone(); } }
  }
  for (const b of BUILDINGS) if (b.crew) for (const c of b.crew) {
    if (c.kind === 'hammer') { c.arm.rotation.x = -1.3 + Math.sin(t * 8 + c.ph) * 0.85; c.g.position.y = c.y + Math.max(0, Math.sin(t * 8 + c.ph)) * 0.03; }
    else { const k = t * 0.5 + c.ph; c.g.position.x = c.x + Math.sin(k) * 2.4; c.g.rotation.y = Math.cos(k) > 0 ? Math.PI / 2 : -Math.PI / 2; c.g.position.y = c.y + Math.abs(Math.sin(t * 7)) * 0.07; }
  }
  for (const b of BUILDINGS) if (b.hook) {
    const u = b.hook.userData, y = u.base + 0.6 + (Math.sin(t * 1.3 + b.x) + 1) * 0.5 * (u.top - u.base - 1.6);
    b.hook.position.y = y;
    const len = u.top - y; u.line.scale.y = len; u.line.position.y = len / 2 + 0.3;
  }
  if (bounce) { bounceT += dt / 0.4; bounce.group.position.y = Math.sin(Math.min(1, bounceT) * Math.PI) * 0.7; if (bounceT >= 1) { bounce.group.position.y = 0; bounce = null; } }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    if (s.delay > 0) { s.delay -= dt; continue; }
    s.m.visible = true; s.v.y -= 9 * dt; s.m.position.addScaledVector(s.v, dt);
    s.life -= dt; s.m.scale.setScalar(Math.max(0.01, s.life / 1.4));
    if (s.life <= 0) { scene.remove(s.m); sparks.splice(i, 1); }
  }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) toastEl.classList.remove('show'); }
  if (playing) { hour = (hour + dt / HOUR_SEC) % 24; }
  applyTime();
  updateMatch(dt);
  fanAcc += dt;
  if (fanAcc > 0.16 / fanRate()) { fanAcc = 0; if (!life || life.kind === 'home') { if (hour >= 16.8 && hour < 18.4) spawnFan(false); else if (hour >= 21.4 && hour < 22.4) spawnFan(true); } }
  for (let i = fans.length - 1; i >= 0; i--) { const f = fans[i]; walk(f, dt, t, f.sp); if (!f.path.length) { disposeGroup(f.g); fans.splice(i, 1); } }
  players.forEach((p) => { updatePlayer(p, dt, t); setEmo(p); });
  updateRain(dt);
  const sp = SEASONS[season].p, pSp = worldOn ? 3 : 1;
  if (sp) {
    for (let i = 0; i < sp.n; i++) {
      const q = pData[i];
      q.y -= sp.speed * dt * (0.7 + 0.12 * (i % 5)); q.x += Math.sin(t * 1.3 + q.s) * sp.sway * dt; q.r += dt * 2;
      if (q.y < 0) { q.y = 26 + rnd() * 4; q.x = (rnd() - 0.5) * 84; q.z = (rnd() - 0.5) * 70; }
      m4.makeRotationY(q.r); m4.setPosition(controls.target.x + q.x * pSp, q.y, controls.target.z + q.z * pSp); particles.setMatrixAt(i, m4);
    }
    particles.instanceMatrix.needsUpdate = true;
  }
  for (const n of npcs) { if (!n.path.length) n.go(); else walk(n, dt, t, n.sp); }
  if (bus) { walk(bus, dt, t, 7); bus.g.position.y = 0; if (!bus.path.length) { disposeGroup(bus.g); bus = null; } }
  for (const z of ZONES) {
    if (z.rise !== undefined) { z.rise = Math.min(1, z.rise + dt / 2.6); z.g.position.y = lerp(-9, 0, easeBack(z.rise)); if (rnd() < 0.6) splash(z); if (z.rise >= 1) zoneDone(z); }
    z.buoys.position.y = Math.sin(t * 2 + z.cx) * 0.12;
    if (!z.open) { v3.set(z.cx, 0.5, z.cz).project(cam); z.lbl.style.transform = `translate(${(v3.x * 0.5 + 0.5) * W()}px, ${(-v3.y * 0.5 + 0.5) * H()}px) translate(-50%, -100%)`; }
  }
  flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 3 + i) * 0.35; });
  water.position.y = -2.3 + Math.sin(t * 0.8) * 0.05;
  rivals?.update(t);
  updateOwner(dt, t); updatePlanes(dt, t);
  autoQuality(dt);
  controls.update();
  clampPan();
  root.classList.toggle('far', cam.zoom < (EXT ? 1.1 : 1.45));
  renderer.render(scene, cam);
  for (const b of BUILDINGS) {
    v3.set(b.x, b.h + 1.2, b.lz ?? b.z).project(cam);
    b.lbl.style.transform = `translate(${(v3.x * 0.5 + 0.5) * W()}px, ${(-v3.y * 0.5 + 0.5) * H()}px) translate(-50%, -100%)`;
  }
  if (rivals && worldOn) { v3.set(0, 16, -12).project(cam); homeLbl.style.transform = `translate(${(v3.x * 0.5 + 0.5) * W()}px, ${(-v3.y * 0.5 + 0.5) * H()}px) translate(-50%, -100%)`; }
  if (rivals && worldOn && campLbl && rivals.camp) { v3.set(rivals.camp.x, 12, rivals.camp.z).project(cam); campLbl.style.transform = `translate(${(v3.x * 0.5 + 0.5) * W()}px, ${(-v3.y * 0.5 + 0.5) * H()}px) translate(-50%, -100%)`; }
  if (rivals && worldOn) for (const r of rivals.items) {
    v3.set(r.x, r.top, r.z).project(cam);
    r.lbl.style.transform = `translate(${(v3.x * 0.5 + 0.5) * W()}px, ${(-v3.y * 0.5 + 0.5) * H()}px) translate(-50%, -100%)`;
  }
};
renderer.setAnimationLoop(loop);


const clockT = clock;
return {
  el: root,
  apply: (d) => setPreset(d, true),
  setTime: (h) => { hour = h; applyTime(); },
  setSeason: (i) => { const ch = i !== season; applySeason(i); if (ch) toast(`${SEASONS[i].i} ${SEASONS[i].n}이 왔어요${i === 3 ? ' · 섬에 눈이 덮였어요' : i === 2 ? ' · 섬마다 단풍이 들었어요' : i === 0 ? ' · 벚꽃이 피었어요' : ''}`); },
  toast, fireworks,
  resize: frame,
  focus: (id, sh, zm) => { const b = BY[id]; if (b) { const f = focusFor(b, sh, zm); flyTo(f.p, f.z); } },
  home: () => (worldOn ? setWorld(false) : flyTo(homeTarget(), homeZoom())),
  world: (on) => setWorld(!!on),
  setRivals, setGames, setLife, setRoster,
  walk: (on) => setWalk(!!on),
  holdWalk,
  setCamp,
  react: (pid, e) => { const p = players.find((x) => x.d.id === pid); if (p) { p.reactE = e; p.reactT = 4.5; p.emo = undefined; } },
  pause: () => renderer.setAnimationLoop(null),
  resume: () => { clockT.getDelta(); frame(); renderer.setAnimationLoop(loop); },
  dispose: () => { renderer.setAnimationLoop(null); rivals?.dispose(); homeLbl?.remove(); campLbl?.remove(); offs.forEach((f) => f()); renderer.dispose(); renderer.forceContextLoss?.(); root.innerHTML = ''; },
  debug: __dbg,
};
}
