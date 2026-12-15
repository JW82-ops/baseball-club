// 3D 블록 야구장 중계 — proto/voxel.html 시안을 게임 화면용 모듈로 옮긴 것
// 호출: js/ui/screens/live.js (mountLive에서 createStadium, 매 프레임 update, 경기 이벤트에서 pitch/swing/cast/react/final)
// 입력: live.js의 논리 장면 sc = {fielders:[{pos,x,y}], batter:{x,y,a}, runners:[{pid,x,y,a}], ball:{x,y,h,v}, cheer}
//       논리 좌표(360×320, 홈플레이트 (180,296), 담장 거리 218)를 블록 구장 월드 좌표로 바꿔 그려요
import * as THREE from '../../lib/three/three.module.min.js';
import { makeChar, setExpr, pose, apply, SPECS, px } from './blockchar.js';

const HOMEP = { x: 0, z: 16 };         // 홈플레이트(월드)
const FENCE = 27;                       // 홈에서 담장까지
const K = FENCE / 218;                  // 논리 → 월드 배율
const LH = 180, LV = 296;               // 논리 홈플레이트
const toX = (x) => (x - LH) * K;
const toZ = (y) => HOMEP.z + (y - LV) * K;
const C = {
  g1: 0x4fae4a, g2: 0x5fc155, gF: 0x4a9e45, dirt: 0xc98a4b, dirt2: 0xb97a3e, track: 0xa86b38,
  soil: 0x8a5a33, soil2: 0x74492a, rock: 0x6f7480, rock2: 0x5c606b,
  wall: 0x1d2b53, wallTop: 0xffd23f, stand: 0x9aa3b5, stand2: 0x7d879b, hill: 0x3f8f42,
  leaf: 0x2f8a3c, leaf2: 0x3fa04a, trunk: 0x7a4b2a, white: 0xf4f1e6, water: 0x3aa7d8,
};
const hexNum = (s) => parseInt(String(s || '#1d2b53').replace('#', ''), 16);
const mix = (hex, k) => { const n = hexNum(hex), r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k); return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`; };
const pickOf = (a) => a[Math.floor(Math.random() * a.length)];

// 해설 멘트: _us = 우리 팀에 좋은 일, _them = 상대에게 좋은 일
const AL = {
  hr_us: ['완벽한 타이밍이었어요!', '실투를 놓치지 않았네요.', '이게 4번 타자죠!'],
  hr_them: ['높게 몰렸어요. 아쉬운 공입니다.', '저건 투수 실투예요.'],
  run_us: ['이런 게 클러치 능력이죠!', '주자가 판단을 잘했어요.'],
  run_them: ['수비 위치가 아쉬웠습니다.', '볼카운트 싸움에서 졌어요.'],
  hit_us: ['밀어치기가 좋았어요.', '노림수가 통했네요.'],
  hit_them: ['코스는 나쁘지 않았는데요.', '잘 친 타구예요.'],
  so_us: ['결정구가 기가 막혔네요.', '직구 힘이 살아 있어요.'],
  so_them: ['유인구에 방망이가 나갔어요.', '오늘 저 투수 공이 좋네요.'],
  out_us: ['수비가 깔끔했어요.', '좋은 판단이었어요.'],
  out_them: ['아쉬운 타구였어요.', '잘 맞았는데 정면이네요.'],
  win: ['선수들 모두 잘해 줬어요!', '팬들 응원이 큰 힘이 됐죠!'],
  lose: ['내일 다시 하면 됩니다.', '찬스 때 한 방이 아쉬웠어요.'],
};
export const analystLine = (key) => pickOf(AL[key] || AL.out_us);

export function createStadium(root, api = {}) {
root.classList.add('stad');
root.innerHTML = '<div class="st-view"></div><div class="st-floats"></div><div class="st-pip"><span>LIVE</span><div class="st-line"></div></div>';
const view = root.querySelector('.st-view'), lineEl = root.querySelector('.st-line'), floatsEl = root.querySelector('.st-floats'), pipEl = root.querySelector('.st-pip');
const W = () => root.clientWidth || 360, H = () => root.clientHeight || 340;
const userSide = () => api.userSide || 'home';

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
view.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc9ecff, 120, 220);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 400);
let camMode = 0;
const CAMS = [{ p: [46, 50, 74], t: [0, 0, 7], z: 1.15 }, { p: [0, 26, HOMEP.z + 24], t: [0, 1, HOMEP.z - 9], z: 1.5 }];
function setCam(m) { camMode = m % CAMS.length; const c = CAMS[camMode]; cam.position.set(...c.p); cam.zoom = c.z; cam.lookAt(...c.t); cam.updateProjectionMatrix(); }
function resize() {
  const w = W(), h = H(), a = w / h, v = 36;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.setSize(w, h, false);
  cam.left = -v * a; cam.right = v * a; cam.top = v; cam.bottom = -v; cam.updateProjectionMatrix();
}
let ro = null;
if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => resize()); ro.observe(root); }

scene.add(new THREE.HemisphereLight(0xe9f6ff, 0x5b7a3a, 1.15));
const sun = new THREE.DirectionalLight(0xfff0d0, 2.1);
sun.position.set(-40, 70, 30); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 200 });
scene.add(sun);
const hemi = scene.children.find((o) => o.isHemisphereLight);
// 야간 경기: 남색 하늘, 약한 환경광, 따뜻한 투광기 + 조명탑 글로우·빛기둥 (가짜 블룸)
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,248,205,1)'); r.addColorStop(0.35, 'rgba(255,230,150,.45)'); r.addColorStop(1, 'rgba(255,230,150,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const nightFx = new THREE.Group(); nightFx.visible = false; scene.add(nightFx);
let night = false;
function setNight(on) {
  night = !!on;
  scene.fog.color.set(night ? 0x0b1432 : 0xc9ecff);
  hemi.color.set(night ? 0x7f95d8 : 0xe9f6ff); hemi.groundColor.set(night ? 0x1a2540 : 0x5b7a3a); hemi.intensity = night ? 0.62 : 1.15;
  sun.color.set(night ? 0xffe9b8 : 0xfff0d0); sun.intensity = night ? 2.6 : 2.1; sun.position.set(night ? -10 : -40, 70, night ? 10 : 30);
  renderer.toneMappingExposure = night ? 1.25 : 1.05;
  water.material.color.set(night ? 0x1a3566 : C.water);
  for (const l of lamps) { l.material.emissiveIntensity = night ? 3 : 0.6; }
  nightFx.visible = night;
  root.classList.toggle('night', night);
}

// ───────── 블록 지형 ─────────
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const vox = [];
const V = (x, y, z, c, sx = 1, sy = 1, sz = 1) => vox.push({ x, y, z, c, sx, sy, sz });
const inIsland = (x, z) => { const nx = x / 27, nz = (z - 3) / 26; return Math.pow(Math.abs(nx), 4) + Math.pow(Math.abs(nz), 4) < 1 + (Math.sin(x * 1.7) + Math.cos(z * 1.3)) * 0.035; };
const polar = (x, z) => { const dx = x - HOMEP.x, dz = z - HOMEP.z; return { d: Math.hypot(dx, dz), ang: Math.atan2(dx, -dz) }; };
const isFair = (ang) => Math.abs(ang) <= Math.PI / 4 + 0.02;
const foulDist = (x, z) => { const { d, ang } = polar(x, z); return d * Math.sin(Math.abs(Math.abs(ang) - Math.PI / 4)); };
const MOUND = { x: 0, z: 8.2 };
const crowd = [];
for (let x = -30; x <= 30; x++) {
  for (let z = -26; z <= 32; z++) {
    if (!inIsland(x, z)) continue;
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([dx, dz]) => !inIsland(x + dx, z + dz));
    const { d, ang } = polar(x, z);
    const fair = isFair(ang);
    let top = C.g1, h = 0;
    if (fair && d < FENCE) {
      top = ((Math.floor((x + z) / 2) % 2) === 0) ? C.g1 : C.g2;
      if (d >= FENCE - 1.6) top = C.track;
      const inner = Math.abs(x) + Math.abs(z - (HOMEP.z - 6.4)) < 5.3;
      if (d >= 6 && d <= 14.5 && !inner) top = ((x + z) % 3 === 0) ? C.dirt2 : C.dirt;
      if (Math.hypot(x - MOUND.x, z - MOUND.z) < 1.6) { top = C.dirt; h = 0.5; }
    } else if (!fair && d < 4.5 && z > HOMEP.z - 2) top = C.dirt;
    else if (fair && d >= FENCE && d < FENCE + 1) top = C.track;
    else if (fair && d >= FENCE + 1) { top = C.hill; h = Math.min(3, Math.floor((d - FENCE - 1) / 2) + 1); }
    else {
      top = C.gF;
      const fd = foulDist(x, z);
      if (fd >= 3.5 && d >= 5 && d <= 25 && !(z > HOMEP.z + 2 && Math.abs(x) < 8)) {
        const tier = Math.min(6, Math.floor((fd - 3.5) / 1.3) + 1);
        for (let y = 1; y <= tier; y++) V(x, y, z, (y % 2) ? C.stand : C.stand2);
        if (Math.random() < 0.72) crowd.push({ x, y: tier + 0.85, z, seed: Math.random() * 6.28, side: x > 0 ? 'home' : 'away', leave: Math.random() });
        top = C.stand2;
      }
    }
    if (h > 0 && h < 1) { V(x, 0, z, top); V(x, 0.5, z, top, 1, 0.5, 1); }
    else { V(x, h, z, top); for (let y = 0; y < h; y++) V(x, y, z, top === C.hill ? C.soil : C.dirt2); }
    if (edge) {
      const depth = 4 + Math.floor((Math.sin(x * 0.9) + Math.cos(z * 1.1) + 2) * 1.2);
      for (let y = -1; y >= -depth; y--) V(x, y, z, y > -3 ? (y % 2 ? C.soil : C.soil2) : (y % 2 ? C.rock : C.rock2));
    }
  }
}
const fenceSet = new Set();
for (let a = -Math.PI / 4; a <= Math.PI / 4; a += 0.012) {
  const x = Math.round(HOMEP.x + Math.sin(a) * FENCE), z = Math.round(HOMEP.z - Math.cos(a) * FENCE);
  const k = `${x},${z}`; if (fenceSet.has(k)) continue; fenceSet.add(k);
  V(x, 1, z, C.wall); V(x, 2, z, C.wall); V(x, 2.7, z, C.wallTop, 1, 0.35, 1);
}
for (const s of [-1, 1]) { const x = Math.round(Math.sin(s * Math.PI / 4) * FENCE), z = Math.round(HOMEP.z - Math.cos(Math.PI / 4) * FENCE); for (let y = 3; y <= 10; y++) V(x, y, z, C.wallTop, 0.5, 1, 0.5); }
for (let x = -5; x <= 5; x++) { V(x, 1, HOMEP.z + 5, C.wall); V(x, 2, HOMEP.z + 5, C.wall, 1, 1, 0.3); }
const terrain = new THREE.InstancedMesh(boxGeo, new THREE.MeshLambertMaterial(), vox.length);
const m4 = new THREE.Matrix4(), col = new THREE.Color();
vox.forEach((v, i) => { m4.makeScale(v.sx, v.sy, v.sz); m4.setPosition(v.x, v.y - (1 - v.sy) / 2, v.z); terrain.setMatrixAt(i, m4); terrain.setColorAt(i, col.setHex(v.c).multiplyScalar(0.8 + 0.2 * Math.min(1, Math.max(0, (v.y + 1.5) / 4)))); });
terrain.castShadow = true; terrain.receiveShadow = true; scene.add(terrain);
const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: C.water, transparent: true, opacity: 0.92 }));
water.rotation.x = -Math.PI / 2; water.position.y = -3.6; scene.add(water);

const whiteMat = new THREE.MeshLambertMaterial({ color: C.white });
const flat = (w, d, x, z, ry = 0, y = 0.53) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), whiteMat); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); return m; };
for (const s of [-1, 1]) flat(0.22, FENCE - 1, HOMEP.x + Math.sin(s * Math.PI / 4) * FENCE / 2, HOMEP.z - Math.cos(Math.PI / 4) * FENCE / 2, s * Math.PI / 4);
const BASEPOS = [[6.4, HOMEP.z - 6.4], [0, HOMEP.z - 12.8], [-6.4, HOMEP.z - 6.4]];
BASEPOS.forEach(([x, z]) => { const b = flat(0.9, 0.9, x, z, Math.PI / 4, 0.6); b.scale.y = 3; });
flat(0.9, 0.9, 0, HOMEP.z, Math.PI / 4, 0.58);
for (const s of [-1, 1]) { flat(0.12, 2.2, s * 1.6, HOMEP.z); flat(0.12, 2.2, s * 0.6, HOMEP.z); flat(1.1, 0.12, s * 1.1, HOMEP.z - 1.1); flat(1.1, 0.12, s * 1.1, HOMEP.z + 1.1); }
flat(0.9, 0.18, MOUND.x, MOUND.z, 0, 1.03);

// 전광판 (진짜 팀 이름·점수)
const sbCanvas = document.createElement('canvas'); sbCanvas.width = 128; sbCanvas.height = 64;
const sbTex = new THREE.CanvasTexture(sbCanvas); sbTex.magFilter = THREE.NearestFilter; sbTex.minFilter = THREE.NearestFilter;
const bd = { away: '원정', home: '홈', a: 0, h: 0, inn: 1, top: true, outs: 0, over: false, ac: '#ff8a7a', hc: '#ffd23f' };
function drawBoard() {
  const g = sbCanvas.getContext('2d');
  g.fillStyle = '#0b1020'; g.fillRect(0, 0, 128, 64);
  g.textBaseline = 'top';
  g.font = 'bold 13px sans-serif'; g.fillStyle = bd.ac; g.fillText(String(bd.away).slice(0, 6), 6, 5);
  g.fillStyle = bd.hc; g.fillText(String(bd.home).slice(0, 6), 6, 23);
  g.fillStyle = '#fff'; g.font = 'bold 15px monospace'; g.fillText(String(bd.a), 104, 4); g.fillText(String(bd.h), 104, 22);
  g.fillStyle = '#9fb0e0'; g.font = 'bold 11px sans-serif'; g.fillText(bd.over ? '경기 종료' : `${bd.inn}회${bd.top ? '초' : '말'}`, 6, 43);
  g.font = 'bold 9px monospace'; g.fillText('O', 90, 45);
  for (let i = 0; i < 2; i++) { g.fillStyle = i < bd.outs ? '#ff5a5a' : '#2a3350'; g.fillRect(100 + i * 8, 46, 6, 6); }
  sbTex.needsUpdate = true;
}
drawBoard();
const sbGroup = new THREE.Group();
const sbFrame = new THREE.Mesh(new THREE.BoxGeometry(13, 7, 1), new THREE.MeshLambertMaterial({ color: 0x1d2b53 })); sbFrame.castShadow = true;
const sbFace = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), new THREE.MeshBasicMaterial({ map: sbTex })); sbFace.position.z = 0.51;
const sbLegs = [-4, 4].map((x) => { const l = new THREE.Mesh(new THREE.BoxGeometry(1, 7, 1), new THREE.MeshLambertMaterial({ color: 0x2a3350 })); l.position.set(x, -6.5, 0); l.castShadow = true; return l; });
sbGroup.add(sbFrame, sbFace, ...sbLegs); sbGroup.position.set(0, 13, HOMEP.z - FENCE - 4); scene.add(sbGroup);
const lamps = [];
for (const [x, z] of [[-19, -4], [19, -4], [-23, 12], [23, 12]]) {
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.7, 16, 0.7), new THREE.MeshLambertMaterial({ color: 0x8a93a8 })); pole.position.set(x, 8.5, z); pole.castShadow = true; scene.add(pole);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 1), new THREE.MeshLambertMaterial({ color: 0xfff6c8, emissive: 0xfff0a0, emissiveIntensity: 0.6 })); lamp.position.set(x, 17, z); lamp.lookAt(0, 0, 4); scene.add(lamp); lamps.push(lamp);
}
for (const l of lamps) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.95 })); sp.scale.set(15, 15, 1); sp.position.copy(l.position); nightFx.add(sp);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(11, 26, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const to = new THREE.Vector3(0, 0, 4); const mid = l.position.clone().lerp(to, 0.5); cone.position.copy(mid); cone.lookAt(to); cone.rotateX(Math.PI / 2); cone.scale.set(1, 1.15, 1); nightFx.add(cone);
}
function tree(x, z, s = 1) {
  const { d, ang } = polar(x, z);
  const y0 = isFair(ang) && d > FENCE + 1 ? Math.min(3, Math.floor((d - FENCE - 1) / 2) + 1) : 0;
  const t = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2, 0.7), new THREE.MeshLambertMaterial({ color: C.trunk })); trunk.position.y = 1; t.add(trunk);
  for (const [dx, dy, dz, w] of [[0, 2.6, 0, 2.6], [0.6, 3.6, 0.3, 1.8], [-0.5, 3.4, -0.4, 1.6], [0, 4.4, 0, 1.2]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(w, w * 0.8, w), new THREE.MeshLambertMaterial({ color: Math.random() < 0.5 ? C.leaf : C.leaf2 })); l.position.set(dx, dy, dz); t.add(l); }
  t.traverse((o) => { o.castShadow = true; }); t.position.set(x, y0 + 0.5, z); t.scale.setScalar(s); scene.add(t);
}
for (let i = 0; i < 40; i++) { const a = (Math.random() - 0.5) * Math.PI * 0.62, r = FENCE + 3 + Math.random() * 6; const x = Math.round(Math.sin(a) * r), z = Math.round(HOMEP.z - Math.cos(a) * r); if (inIsland(x, z) && Math.abs(x) > 7) tree(x, z, 0.8 + Math.random() * 0.5); }

// ───────── 관중 (홈 = 오른쪽 스탠드, 원정 = 왼쪽) ─────────
const crowdMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.7, 0.62), new THREE.MeshLambertMaterial(), crowd.length);
function paintCrowd(hc, ac) {
  const CC = { home: [hc, 0xffffff, hc, 0xffd23f, hc], away: [ac, 0xffffff, 0x8c1f17, ac, 0xffb199] };
  crowd.forEach((c, i) => { const cs = CC[c.side]; crowdMesh.setColorAt(i, col.setHex(cs[i % cs.length])); });
  if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
}
paintCrowd(0x1d2b53, 0xd94b3d);
crowdMesh.castShadow = true; scene.add(crowdMesh);
const mood = { home: { hype: 0, boo: 0, gone: 0 }, away: { hype: 0, boo: 0, gone: 0 } };
// 파도타기: 관중석을 홈 뒤쪽을 따라 한 바퀴 도는 순서(waveK)로 일어섰다 앉아요
for (const c of crowd) { const a = polar(c.x, c.z).ang; c.waveK = a < 0 ? a + Math.PI * 2 : a; }
const WK0 = Math.min(...crowd.map((c) => c.waveK)), WK1 = Math.max(...crowd.map((c) => c.waveK));
let waveS = null; // { t, dur, lap }
function wave(side = null, laps = 2) { waveS = { side, t: 0, lap: 1.9, dur: 1.9 * laps }; }
const OTHER = { home: 'away', away: 'home' };
const sc4 = new THREE.Matrix4();
function updateCrowd(t) {
  crowd.forEach((c, i) => {
    const md = mood[c.side];
    const wave = Math.max(0, Math.sin(t * 7 - c.x * 0.35 * Math.sign(c.x) + c.seed * 0.3));
    let y = c.y + Math.max(0, Math.sin(t * 5 + c.seed)) * 0.07;
    y += md.hype * (0.25 + wave * 0.85); y -= md.boo * 0.28;
    if (waveS && (!waveS.side || waveS.side === c.side)) { const front = WK0 - 0.5 + ((waveS.t % waveS.lap) / waveS.lap) * (WK1 - WK0 + 1); const d = (c.waveK - front) / 0.32; y += Math.exp(-d * d) * 1.5; }
    const xj = md.boo * Math.sin(t * 22 + c.seed) * 0.06;
    const s = c.leave < md.gone * 0.45 ? 0 : 1;
    m4.makeTranslation(c.x + xj, y, c.z); sc4.makeScale(s, s, s); m4.multiply(sc4); crowdMesh.setMatrixAt(i, m4);
  });
  crowdMesh.instanceMatrix.needsUpdate = true;
  for (const sd of ['home', 'away']) { const m = mood[sd]; m.hype = Math.max(0, m.hype - 0.004); m.boo = Math.max(0, m.boo - 0.004); }
}
const floats = [], fv = new THREE.Vector3();
function burst(side, kind, n) {
  const pl = crowd.filter((c) => c.side === side);
  if (!pl.length) return;
  const words = kind === 'boo' ? ['👎', '우~', '우우~', '에이~', '👎'] : ['🎉', '와아!', '📣', '최고!', '👏'];
  for (let i = 0; i < n; i++) {
    const c = pl[Math.floor(Math.random() * pl.length)];
    const el = document.createElement('div'); el.className = `fl ${kind}`; el.textContent = words[i % words.length]; floatsEl.appendChild(el);
    floats.push({ el, x: c.x, y: c.y + 1.2, z: c.z, t: -i * 0.12 });
  }
}
function updateFloats(dt) {
  const w = W(), h = H();
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t += dt;
    if (f.t > 1.8) { f.el.remove(); floats.splice(i, 1); continue; }
    fv.set(f.x, f.y + Math.max(0, f.t) * 1.6, f.z).project(cam);
    f.el.style.left = `${(fv.x * 0.5 + 0.5) * w}px`; f.el.style.top = `${(-fv.y * 0.5 + 0.5) * h}px`;
    f.el.style.opacity = f.t < 0 ? 0 : Math.min(1, (1.8 - f.t) * 2);
  }
}
function react(side, power) {
  mood[side].hype = Math.max(mood[side].hype, power); mood[side].boo = 0;
  burst(side, 'cheer', Math.round(power * 5));
  if (power >= 0.45) { const o = OTHER[side]; mood[o].boo = Math.max(mood[o].boo, power * 0.9); mood[o].hype = 0; burst(o, 'boo', Math.round(power * 4)); }
}
const sparks = [], sparkGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
function firework(x = -16 + Math.random() * 32, y = 15 + Math.random() * 6, z = -10 + Math.random() * 10) {
  const c = [0xffd23f, 0xff7a59, 0x8fd3ff, 0xffffff, 0x9cff8f][Math.floor(Math.random() * 5)];
  const m = new THREE.MeshBasicMaterial({ color: c });
  for (let i = 0; i < 22; i++) {
    const s = new THREE.Mesh(sparkGeo, m); s.position.set(x, y, z);
    const a = Math.random() * Math.PI * 2, b = (Math.random() - 0.3) * Math.PI, v = 5 + Math.random() * 4;
    s.userData = { v: new THREE.Vector3(Math.cos(a) * Math.cos(b) * v, Math.sin(b) * v + 3, Math.sin(a) * Math.cos(b) * v), t: 0 };
    scene.add(s); sparks.push(s);
  }
}
function updateSparks(dt) {
  for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i], u = s.userData; u.t += dt; u.v.y -= 9 * dt; s.position.addScaledVector(u.v, dt); s.scale.setScalar(Math.max(0.001, 1 - u.t / 1.5)); if (u.t > 1.5) { scene.remove(s); sparks.splice(i, 1); } }
}

// ───────── 블록 선수 (팀 컬러 유니폼) ─────────
const CH_SCALE = 0.62;
function teamSpec(jersey, cap) {
  return {
    ...SPECS.player, cap, bill: cap, capLogo: jersey === '#f6f6f2' ? cap : '#ffc531',
    top: jersey, sleeve: 3, sleeveColor: cap, pants: '#f6f6f2', socks: cap, belt: cap,
    frontTex: (g) => { px(g, 0, 0, jersey, 16, 14); px(g, 6, 0, cap, 4, 1); px(g, 7, 1, cap, 2, 1); px(g, 8, 2, cap, 1, 12); },
    backTex: (g) => { px(g, 0, 0, jersey, 16, 14); px(g, 5, 0, cap, 6, 1); },
  };
}
let sides = { home: { jersey: '#f6f6f2', cap: '#1d2b53' }, away: { jersey: '#d94b3d', cap: '#8c1f17' } };
const pool = { sig: '', fielders: {}, batter: null, runners: {}, ump: null, def: null, off: null };
const people = new THREE.Group(); scene.add(people);
// api.makeChar(spec, role)가 있으면 그걸로 선수를 만들어요 (시제품 /proto/renewal/ 에서 새 캐릭터를 끼우는 자리). 없으면 기존 블록 선수.
const mkChar = (spec, role) => (api.makeChar ? api.makeChar(spec, role) : makeChar(spec));
function mk(sd, face = 0, role = 'fielder') { const c = mkChar(teamSpec(sd.jersey, sd.cap), role); c.scale.setScalar(CH_SCALE); c.userData.face = face; people.add(c); return c; }
function rebuild(offSide) {
  const sig = `${offSide}|${sides.home.jersey}${sides.home.cap}${sides.away.jersey}${sides.away.cap}`;
  if (pool.sig === sig) return;
  pool.sig = sig;
  while (people.children.length) people.remove(people.children[0]);
  pool.fielders = {}; pool.runners = {}; pool.batter = null;
  pool.off = sides[offSide]; pool.def = sides[OTHER[offSide]];
  pool.batter = mk(pool.off, Math.PI / 2, 'batter');
  const dark = '#222831';
  const ump = mkChar({ ...SPECS.player, cap: dark, bill: dark, top: dark, sleeveColor: dark, pants: '#555b66', socks: dark, belt: dark, frontTex: (g) => px(g, 0, 0, dark, 16, 14), backTex: (g) => px(g, 0, 0, dark, 16, 14) }, 'umpire');
  ump.scale.setScalar(CH_SCALE); ump.position.set(0, 0.5, HOMEP.z + 2.6); ump.rotation.y = Math.PI; people.add(ump); pool.ump = ump;
}
const baseY = 0.5;

// 공 + 그림자
const ball = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x666666 }));
ball.castShadow = true; scene.add(ball);
const ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.35, 8), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 })); ballShadow.rotation.x = -Math.PI / 2; scene.add(ballShadow);

// 공 궤적 꼬리 (최근 위치를 작은 큐브로 남김)
const TRAIL_N = 9, trail = [];
for (let i = 0; i < TRAIL_N; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })); m.visible = false; scene.add(m); trail.push(m); }
let trailT = 0, trailK = 0;
// 중계 카메라 컷: 타구/홈런 때 공 쪽으로 줌 → 서서히 복귀 (+살짝 흔들림)
let cut = null; // {k, t, dur, z, shake}
const lastBall = new THREE.Vector3(0, 2, 0);
const _off = new THREE.Vector3();
// 시네마틱 컷: 홈런 = 타자 클로즈업 → 공 따라가기(카메라가 돌며) → 떨어진 관중석 → 복귀, 끝내기 = 경기장 한 바퀴 돌기
function camCut(kind) {
  if (kind === 'hrcine') { lastBall.set(HOMEP.x, 2, HOMEP.z - 6); cut = { k: kind, t: 0, dur: 3.4, z: 0, shake: 0.6 }; return; }
  if (kind === 'walkoff') { cut = { k: kind, t: 0, dur: 4.2, z: 0, shake: 0 }; return; }
  cut = kind === 'clutch' ? { k: kind, t: 0, dur: 1.6, z: 0.6, shake: 0 } : kind === 'hr' ? { k: kind, t: 0, dur: 2.6, z: 0.42, shake: 0.5 } : kind === 'hit' ? { k: kind, t: 0, dur: 1.2, z: 0.22, shake: 0 } : { k: kind, t: 0, dur: 0.8, z: 0.14, shake: 0 };
}
const _look = new THREE.Vector3(), _t0 = new THREE.Vector3();
function applyCine(dt) {
  const c = CAMS[camMode];
  const T = cut.t;
  const sm = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  _t0.set(...c.t);
  let zoom = 1, rot = 0, shake = 0;
  if (cut.k === 'hrcine') {
    const pA = sm(0, 0.35, T), pB = sm(0.35, 1.5, T), pC = sm(1.5, 1.9, T), pD = sm(2.7, 3.4, T);
    _look.set(HOMEP.x, 1.5, HOMEP.z - 1);                // 타자 클로즈업
    if (ball.visible) lastBall.copy(ball.position);
    _look.lerp(lastBall, pB);              // 공을 따라가요
    _look.lerp(_t0, pD);                   // 원래 자리로
    zoom = Math.max(1, 1 + (0.9 * pA - 0.4 * pB + 0.7 * pC) * (1 - pD));
    rot = (0.55 * pB - 0.55 * pD) * (lastBall.x >= 0 ? 1 : -1); // 타구 쪽으로 카메라가 돌아가요
    if (T > 1.5 && T < 2.4) shake = cut.shake * (1 - sm(1.5, 2.4, T));
  } else {
    const u = T / cut.dur;
    const inOut = sm(0, 0.2, T) * (1 - sm(cut.dur - 0.8, cut.dur, T));
    _look.copy(_t0);
    zoom = 1 + 0.25 * inOut;
    rot = Math.sin(u * Math.PI) * 1.1;   // 경기장을 크게 돌아보듯이
  }
  _off.set(...c.p).sub(_t0).applyAxisAngle(_yAxis, rot);
  cam.position.copy(_look).add(_off);
  if (shake) { cam.position.y += shake * Math.sin(T * 55); cam.position.x += shake * 0.6 * Math.cos(T * 47); }
  cam.zoom = c.z * zoom;
  cam.lookAt(_look); cam.updateProjectionMatrix();
}
const _yAxis = new THREE.Vector3(0, 1, 0);
function applyCut(dt) {
  if (!cut) return;
  const c = CAMS[camMode];
  cut.t += dt;
  if (cut.k === 'hrcine' || cut.k === 'walkoff') { applyCine(dt); if (cut.t >= cut.dur) { cut = null; setCam(camMode); } return; }
  const u = Math.min(1, cut.t / cut.dur);
  const w = cut.k === 'clutch' ? Math.min(1, u / 0.45) : u < 0.25 ? u / 0.25 : 1 - (u - 0.25) / 0.75; // 빠르게 들어가고 천천히 복귀 (승부처는 줌인 유지)
  const e = w * w * (3 - 2 * w);
  _t0.set(...c.t); _look.copy(_t0);
  if (cut.k === 'clutch') _look.set(HOMEP.x, 1.5, HOMEP.z - 4).lerp(_t0, 1 - 0.85 * e);
  else if (ball.visible) _look.lerp(ball.position, 0.55 * e);
  cam.position.set(...c.p).add(_look).sub(_t0);
  if (cut.k === 'hr') cam.position.y += cut.shake * (1 - u) * Math.sin(cut.t * 60);
  cam.zoom = c.z * (1 + cut.z * e);
  cam.lookAt(_look); cam.updateProjectionMatrix();
  if (u >= 1) { cut = null; setCam(camMode); }
}

// ───────── 중계석 (캐스터·해설) ─────────
const booth = new THREE.Scene();
booth.background = new THREE.Color(0x22315e);
booth.add(new THREE.HemisphereLight(0xeef7ff, 0x40486a, 1.6));
const bLight = new THREE.DirectionalLight(0xfff3d6, 1.6); bLight.position.set(2, 5, 6); booth.add(bLight);
const bBox = (w, h, d, c, x, y, z, basic) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), basic ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); booth.add(m); return m; };
bBox(9, 6, 0.3, 0x2b3c70, 0, 2.5, -1.6); bBox(5.6, 1.5, 0.1, 0x8fd3ff, 0, 2.7, -1.4, true); bBox(5.6, 0.55, 0.1, 0x4fae4a, 0, 1.8, -1.38, true);
bBox(5.8, 0.18, 0.2, 0x1d2b53, 0, 3.5, -1.35); bBox(5.8, 0.18, 0.2, 0x1d2b53, 0, 1.5, -1.35);
bBox(4.6, 1.1, 1.1, 0x1d2b53, 0, 0.55, 0.95); bBox(4.65, 0.12, 1.15, 0xffc531, 0, 1.12, 0.95);
const bCaster = makeChar(SPECS.caster), bAnalyst = makeChar(SPECS.analyst);
bCaster.position.set(-1.05, 0, 0); bCaster.rotation.y = 0.18; booth.add(bCaster);
bAnalyst.position.set(1.05, 0, 0); bAnalyst.rotation.y = -0.18; booth.add(bAnalyst);
const boothCam = new THREE.PerspectiveCamera(24, 1.2, 0.1, 50); boothCam.position.set(0, 2.4, 7.8); boothCam.lookAt(0, 2.0, 0);
const pipR = new THREE.WebGLRenderer({ antialias: true }); pipR.setPixelRatio(Math.min(2, devicePixelRatio));
pipEl.appendChild(pipR.domElement);
let pipW = 0, pipH = 0;
function renderBooth() {
  const w = pipEl.clientWidth, h = pipEl.clientHeight; if (!w || !h) return;
  if (w !== pipW || h !== pipH) { pipW = w; pipH = h; pipR.setSize(w, h); boothCam.aspect = w / h; boothCam.updateProjectionMatrix(); }
  pipR.render(booth, boothCam);
}
const cast = { tone: 'neutral', cT: 0, aT: 0, aAt: 0, aOn: false, bt: 0, blink: 2, final: null };
function castSay(tone, text) { if (text) { lineEl.textContent = `해설 · ${text}`; lineEl.classList.add('on'); clearTimeout(castSay.t); castSay.t = setTimeout(() => lineEl.classList.remove('on'), 3200); } cast.tone = tone; cast.cT = 1.8; cast.aT = 0; cast.aAt = performance.now() + 1300; cast.aOn = true; }
function boothStep(dt) {
  cast.bt += dt; cast.cT -= dt;
  if (cast.aOn && performance.now() >= cast.aAt) { cast.aOn = false; cast.aT = 1.8; } else cast.aT -= dt;
  cast.blink -= dt; if (cast.blink <= 0) cast.blink = 2.4 + Math.random() * 2;
  const blink = cast.blink < 0.12, flap = Math.floor(cast.bt * 8) % 2 === 0;
  const tone = cast.final === 'win' ? 'good' : cast.final === 'lose' ? 'bad' : cast.cT > 0 || cast.aT > 0 ? cast.tone : 'neutral';
  const face = (sp) => (tone === 'good' ? (sp ? (flap ? 'cheertalk' : 'cheer') : 'cheer') : tone === 'bad' ? (sp ? (flap ? 'sadtalk' : 'sad') : 'sad') : sp ? (flap ? 'talk' : 'normal') : (blink ? 'blink' : 'normal'));
  const kind = (sp) => (tone === 'good' ? (sp ? 'talkhype' : 'cheer') : tone === 'bad' ? (sp ? 'talk' : 'sad') : sp ? 'talk' : 'idle');
  const cs = cast.cT > 0, as = cast.aT > 0;
  const pc = pose(kind(cs), cast.bt, 0), pa = pose(kind(as), cast.bt + 0.7, 1); pc.rootY *= 0.25; pa.rootY *= 0.25;
  apply(bCaster, pc, dt); apply(bAnalyst, pa, dt); setExpr(bCaster, face(cs)); setExpr(bAnalyst, face(as));
}

// ───────── 연출 신호 ─────────
let pitchT = 9, swingT = 9;
const state = { done: false };
function setTeams(home, away) {
  sides = {
    home: { jersey: '#f6f6f2', cap: home.color || '#1d2b53' },
    away: { jersey: away.color || '#d94b3d', cap: mix(away.color2 && away.color2 !== '#ffffff' ? away.color2 : away.color || '#8c1f17', 0.7) },
  };
  paintCrowd(hexNum(home.color), hexNum(away.color));
  bd.home = home.short; bd.away = away.short; bd.hc = home.color || '#ffd23f'; bd.ac = away.color || '#ff8a7a'; drawBoard();
}
function board(o) { Object.assign(bd, o); drawBoard(); }
function final(kind) {
  cast.final = kind; state.done = true;
  const sd = kind === 'win' ? userSide() : OTHER[userSide()];
  mood[sd].hype = 1; mood[OTHER[sd]].boo = 0.8; burst(sd, 'cheer', 6); burst(OTHER[sd], 'boo', 4);
  if (kind === 'win') wave(sd, 3); // 이기면 우리 관중석 파도타기
}

// ───────── 매 프레임 ─────────
const clock = new THREE.Clock();
let tAcc = 0, finTick = 0;
let barrageN = 0, barrageT = 0;
function barrage(n = 6) { barrageN += n; barrageT = 0; }
const prev = new WeakMap();
function placeChar(c, x, z, y, face, dt, kindOverride, who, t) {
  const p = prev.get(c) || { x, z };
  const mx = x - p.x, mz = z - p.z, sp = Math.hypot(mx, mz) / Math.max(dt, 0.001);
  prev.set(c, { x, z });
  c.position.set(x, y, z);
  const moving = sp > 1.6;
  c.rotation.y = moving ? Math.atan2(mx, mz) : face;
  apply(c, pose(kindOverride || (moving ? 'walk' : 'idle'), t * (moving ? Math.min(2.2, sp / 7) : 1), who), dt);
}
function update(sc, ctx = {}) {
  const dt = Math.min(0.05, clock.getDelta()); tAcc += dt;
  const t = tAcc;
  if (!sc) { renderer.render(scene, cam); return; }
  rebuild(ctx.offIsHome ? 'home' : 'away');
  pitchT += dt; swingT += dt;
  const seen = new Set();
  for (const f of sc.fielders || []) {
    seen.add(f.pos);
    let c = pool.fielders[f.pos];
    if (!c) c = pool.fielders[f.pos] = mk(pool.def, 0, f.pos === 'P' ? 'pitcher' : f.pos === 'C' ? 'catcher' : 'fielder');
    const wx = f.pos === 'C' ? 0 : toX(f.x), wz = f.pos === 'C' ? HOMEP.z + 1.4 : toZ(f.y);
    const toHome = Math.atan2(HOMEP.x - wx, HOMEP.z - wz);
    if (f.pos === 'P') placeChar(c, wx, wz, 1.0, toHome, dt, pitchT < 2.7 ? 'pitch' : null, 0, pitchT < 2.7 ? pitchT : t);
    else if (f.pos === 'C') placeChar(c, wx, wz, baseY, Math.PI, dt, 'idle', 1, t);
    else placeChar(c, wx, wz, baseY, toHome, dt, null, f.x, t);
  }
  for (const k of Object.keys(pool.fielders)) if (!seen.has(k)) { people.remove(pool.fielders[k]); delete pool.fielders[k]; }
  const b = sc.batter, bc = pool.batter;
  if (b && b.a > 0.15) {
    bc.visible = true;
    const bx = toX(b.x), bz = toZ(b.y);
    const atPlate = Math.abs(bz - (HOMEP.z + 0.1)) < 1.2 && Math.abs(bx) < 2.6;
    placeChar(bc, bx, bz, baseY, b.x < LH ? Math.PI / 2 : -Math.PI / 2, dt, swingT < 1.3 ? 'swing' : atPlate ? 'idle' : null, 2, swingT < 1.3 ? swingT : t);
  } else bc.visible = false;
  const rseen = new Set();
  for (const r of sc.runners || []) {
    rseen.add(r.pid);
    let c = pool.runners[r.pid]; if (!c) c = pool.runners[r.pid] = mk(pool.off, 0, 'runner');
    c.visible = (r.a ?? 1) > 0.15;
    placeChar(c, toX(r.x), toZ(r.y), baseY, Math.atan2(HOMEP.x - toX(r.x), HOMEP.z - toZ(r.y)), dt, null, r.x, t);
  }
  for (const k of Object.keys(pool.runners)) if (!rseen.has(k)) { people.remove(pool.runners[k]); delete pool.runners[k]; }
  const bl = sc.ball;
  if (bl && bl.v) {
    const x = toX(bl.x), z = toZ(bl.y), y = 0.9 + (bl.h || 0) * K * 1.5;
    ball.visible = ballShadow.visible = true; ball.position.set(x, y, z); ballShadow.position.set(x, 0.62, z); ballShadow.scale.setScalar(Math.max(0.5, 1.1 - (bl.h || 0) * 0.004));
  } else ball.visible = ballShadow.visible = false;
  if (state.done) {
    finTick -= dt;
    const win = cast.final === 'win';
    if (finTick <= 0) {
      finTick = win ? 0.8 : 1.1;
      if (win) { firework(); burst(userSide(), 'cheer', 2); } else burst(userSide(), 'boo', 2);
    }
    if (!win) mood[userSide()].gone = Math.min(1, mood[userSide()].gone + dt / 6);
  }
  if (sc.cheer) { const sd = ctx.offIsHome ? 'home' : 'away'; mood[sd].hype = Math.max(mood[sd].hype, 0.8); }
  if (ball.visible) {
    trailT += dt;
    if (trailT > 0.03) { trailT = 0; const m = trail[trailK++ % TRAIL_N]; m.position.copy(ball.position); m.userData.life = 1; m.visible = true; }
  }
  for (const m of trail) if (m.visible) { m.userData.life -= dt * 3.2; m.material.opacity = Math.max(0, m.userData.life) * 0.55; m.scale.setScalar(0.5 + m.userData.life * 0.6); if (m.userData.life <= 0) m.visible = false; }
  applyCut(dt);
  if (waveS) { waveS.t += dt; if (waveS.t >= waveS.dur) waveS = null; }
  if (barrageN > 0) { barrageT -= dt; if (barrageT <= 0) { barrageN--; barrageT = 0.28 + Math.random() * 0.25; firework(); } }
  updateCrowd(t); updateFloats(dt); updateSparks(dt); boothStep(dt);
  water.position.y = -3.6 + Math.sin(t * 0.8) * 0.04;
  renderer.render(scene, cam);
  renderBooth();
}
resize(); setCam(0);
return {
  update, resize, setTeams, board, final, react, firework, setNight,
  camCut, wave, barrage, pitch() { pitchT = 0; }, swing() { swingT = 0; },
  cast(tone, text) { castSay(tone, text); },
  camToggle() { setCam(camMode + 1); },
  resetFinal() { state.done = false; cast.final = null; for (const sd of ['home', 'away']) Object.assign(mood[sd], { hype: 0, boo: 0, gone: 0 }); },
  dispose() { ro?.disconnect(); renderer.dispose(); renderer.forceContextLoss?.(); pipR.dispose(); root.innerHTML = ''; root.classList.remove('stad'); },
};
}
