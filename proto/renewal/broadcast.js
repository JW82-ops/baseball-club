// 경기 중계 시제품: 투수 뒤 방송 카메라로 본 2안 레트로 구장
// 투구 → 볼 → 헛스윙 → 홈런 → 타자 세리머니(모델에 든 환호 동작) → 주루·득점 → 처음부터 반복
// 호출: proto/renewal/index.html 의 경기 탭 하나뿐. 지금 게임 화면(js/three/stadium.js)은 쓰지도 바꾸지도 않아요.
import * as THREE from '../../lib/three/three.module.min.js';
import { pose, apply } from '../../js/three/blockchar.js';

const C = { cream: '#f3e6c8', navy: '#1f2c4a', brick: '#a8343a', mustard: '#e0a93a', green: '#2f5a3e' };

export function createBroadcast(host, { make, say = () => {}, sfx = () => {}, onScore = () => {}, onBig = () => {}, onCount = () => {} }) {
  const r = new THREE.WebGLRenderer({ antialias: true });
  r.setPixelRatio(Math.min(2, devicePixelRatio)); r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
  host.appendChild(r.domElement);
  const sc = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 400);

  const tex = (w, h, fn, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
  const L = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const add = (m, x = 0, y = 0, z = 0, p = sc) => { m.position.set(x, y, z); p.add(m); return m; };
  const box = (w, h, d, m, x, y, z, p) => { const b = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z, p); b.castShadow = b.receiveShadow = true; return b; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const F = (px) => `${px}px Jua, system-ui, sans-serif`;

  // ── 하늘 · 빛 ──
  sc.background = tex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5f8fc4'); gr.addColorStop(0.55, '#a9c9e2'); gr.addColorStop(1, '#f2dfb8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  sc.fog = new THREE.Fog(0xd9d4bf, 90, 220);
  sc.add(new THREE.HemisphereLight(0xfff6e6, 0x6c7a48, 1.5));
  const fill = new THREE.DirectionalLight(0xfff4e0, 0.8); sc.add(fill, fill.target); // 카메라 쪽에서 비추는 보조광
  const sun = new THREE.DirectionalLight(0xffeccc, 2.4); sun.position.set(-18, 34, -12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 120 }); sun.shadow.bias = -0.0006; sun.target.position.set(0, 0, -10); sc.add(sun, sun.target);

  // ── 그라운드 ── 홈 (0,0,0), 투수판 (0,0,-14), 1루는 +x 쪽, 3루는 -x 쪽
  const MOUND = -14, BASE = 20.5, D = BASE / Math.SQRT2;
  const B1 = new THREE.Vector3(D, 0, -D), B2 = new THREE.Vector3(0, 0, -2 * D), B3 = new THREE.Vector3(-D, 0, -D), HOME = new THREE.Vector3();
  const grassT = tex(64, 64, (g, w, h) => { g.fillStyle = '#5f9a45'; g.fillRect(0, 0, w, h); g.fillStyle = '#6fab50'; g.fillRect(0, 0, w, h / 2); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(30,60,20,${rnd(0.03, 0.09)})`; g.fillRect(rnd(0, w), rnd(0, h), 1, 2); } }, [30, 30]);
  const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshLambertMaterial({ map: grassT })), 0, 0, -20); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  const dirtT = tex(128, 128, (g, w, h) => { g.fillStyle = '#b97a4c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd(80, 140)},${rnd(45, 80)},${rnd(25, 45)},${rnd(0.08, 0.22)})`; g.fillRect(rnd(0, w), rnd(0, h), 2, 2); } }, [6, 6]);
  const dirtM = new THREE.MeshLambertMaterial({ map: dirtT });
  const flat = (geo, m, x, z, y = 0.01) => { const o = add(new THREE.Mesh(geo, m), x, y, z); o.rotation.x = -Math.PI / 2; o.receiveShadow = true; return o; };
  flat(new THREE.CircleGeometry(4.6, 48), dirtM, 0, 0, 0.02);
  flat(new THREE.RingGeometry(2 * D * 0.86, 2 * D * 1.12, 64, 1, Math.PI * 1.25, Math.PI * 0.5), dirtM, 0, 0, 0.012);
  for (const b of [B1, B2, B3]) flat(new THREE.CircleGeometry(2.4, 32), dirtM, b.x, b.z, 0.015);
  for (const [a, b] of [[HOME, B1], [B1, B2], [B2, B3], [B3, HOME]]) { const m = flat(new THREE.PlaneGeometry(1.9, a.distanceTo(b)), dirtM, (a.x + b.x) / 2, (a.z + b.z) / 2, 0.014); m.rotation.z = Math.atan2(-(b.x - a.x), -(b.z - a.z)); }
  const mound = add(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 0.36, 40), dirtM), 0, 0.18, MOUND); mound.receiveShadow = true;
  box(0.7, 0.06, 0.18, L(0xffffff), 0, 0.39, MOUND + 0.2);
  const white = L(0xf7f4ea);
  for (const s of [1, -1]) flat(new THREE.PlaneGeometry(0.14, 90), white, s * 31.8, -31.8, 0.03).rotation.z = -s * Math.PI / 4;
  for (const s of [1, -1]) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.3, 2.3)), new THREE.LineBasicMaterial({ color: 0xffffff })); l.rotation.x = -Math.PI / 2; add(l, s * 1.35, 0.035, 0); }
  const plate = new THREE.Shape([[-0.32, 0], [0.32, 0], [0.32, -0.3], [0, -0.55], [-0.32, -0.3]].map(([x, y]) => new THREE.Vector2(x, y)));
  flat(new THREE.ShapeGeometry(plate), white, 0, -0.3, 0.04);
  for (const b of [B1, B2, B3]) box(0.55, 0.12, 0.55, white, b.x, 0.06, b.z).rotation.y = Math.PI / 4;

  // ── 홈 뒤: 백스톱 벽 · 광고판 · 관중석 · 본관 ──
  const board = (w, h, draw) => new THREE.MeshLambertMaterial({ map: tex(Math.round(w * 64), Math.round(h * 64), draw) });
  const plum = (g, x, y, rr, col) => { g.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 - Math.PI / 2; g.beginPath(); g.arc(x + Math.cos(a) * rr * 0.55, y + Math.sin(a) * rr * 0.55, rr * 0.5, 0, 7); g.fill(); } g.fillStyle = C.mustard; g.beginPath(); g.arc(x, y, rr * 0.22, 0, 7); g.fill(); };
  const gull = (g, x, y, s, col) => { g.strokeStyle = col; g.lineWidth = s * 0.18; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - s, y); g.quadraticCurveTo(x - s * 0.5, y - s * 0.6, x, y); g.quadraticCurveTo(x + s * 0.5, y - s * 0.6, x + s, y); g.stroke(); };
  const ads = [
    (g, w, h) => { g.fillStyle = C.cream; g.fillRect(0, 0, w, h); g.strokeStyle = C.brick; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); plum(g, h * 0.62, h / 2, h * 0.3, C.brick); g.fillStyle = C.brick; g.font = F(h * 0.42); g.textBaseline = 'middle'; g.fillText('한강 매화', h * 1.15, h * 0.47); g.font = F(h * 0.16); g.fillStyle = C.navy; g.fillText('프로야구단', h * 1.2, h * 0.8); },
    (g, w, h) => { g.fillStyle = C.navy; g.fillRect(0, 0, w, h); g.fillStyle = '#2c4a7a'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(w * 0.2 + i * w * 0.22, h * 0.95, w * 0.14, h * 0.2, 0, 0, 7); g.fill(); } gull(g, h * 0.65, h * 0.5, h * 0.3, C.cream); g.fillStyle = C.cream; g.font = F(h * 0.4); g.textBaseline = 'middle'; g.fillText('바닷갈매기', h * 1.15, h * 0.5); },
    (g, w, h) => { g.fillStyle = C.mustard; g.fillRect(0, 0, w, h); g.strokeStyle = C.navy; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = C.navy; g.font = F(h * 0.3); g.textBaseline = 'middle'; g.fillText('우리의 야구,', w * 0.08, h * 0.34); g.fillText('우리의 구장!', w * 0.08, h * 0.7); },
    (g, w, h) => { g.fillStyle = C.brick; g.fillRect(0, 0, w, h); g.fillStyle = C.cream; g.font = F(h * 0.36); g.textBaseline = 'middle'; g.fillText('매화 우유', w * 0.1, h * 0.42); g.font = F(h * 0.17); g.fillText('고소한 한 잔 ★', w * 0.1, h * 0.78); },
  ];
  const WALLZ = 9.5;
  box(60, 2.4, 0.5, L(0x2f5a3e), 0, 1.2, WALLZ + 0.25);
  box(60, 0.18, 0.7, L(0xe8d9b5), 0, 2.45, WALLZ + 0.25);
  ads.forEach((d, i) => { const w = 8.4, h = 1.8; add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), board(w, h, d)), -17 + i * 11.3, 1.2, WALLZ - 0.02).rotation.y = Math.PI; });
  // 관중: 캔버스에 동글 얼굴을 줄줄이 그려 층마다 한 장씩, 들썩이게
  const fanT = (wid) => tex(512, 128, (g, w, h) => {
    g.fillStyle = '#9a8b78'; g.fillRect(0, 0, w, h); g.fillStyle = '#857766'; g.fillRect(0, h * 0.78, w, h * 0.22);
    for (let x = 14; x < w; x += 30) {
      const y = h * 0.42 + rnd(-5, 5), team = Math.random() < 0.72;
      g.fillStyle = team ? (Math.random() < 0.6 ? C.cream : C.brick) : C.navy; g.beginPath(); g.roundRect(x - 12, y + 10, 24, 50, 8); g.fill();
      g.fillStyle = ['#f6d3b3', '#eec3a0', '#f9dcc0'][Math.floor(rnd(0, 3))]; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill();
      g.beginPath(); g.arc(x - 14, y + 2, 4, 0, 7); g.arc(x + 14, y + 2, 4, 0, 7); g.fill();
      g.fillStyle = team ? C.brick : C.navy; g.beginPath(); g.arc(x, y - 4, 14.5, Math.PI, 0); g.fill(); g.fillRect(x - 3, y - 6, 19, 4);
      g.fillStyle = '#2a1f1d'; g.fillRect(x - 6, y + 1, 3, 3); g.fillRect(x + 3, y + 1, 3, 3);
      g.fillStyle = '#e88a8a'; g.beginPath(); g.arc(x, y + 8, 3, 0, Math.PI); g.fill();
      if (Math.random() < 0.15) { g.fillStyle = '#5a4a3a'; g.fillRect(x + 10, y - 44, 2, 40); g.fillStyle = team ? C.cream : '#e8eef6'; g.fillRect(x + 12, y - 44, 22, 15); if (team) plum(g, x + 23, y - 37, 6, C.brick); }
    }
  }, [wid / 9, 1]);
  const fans = [];
  // 관중석 한 덩어리: 그룹의 +z 방향이 홈 쪽을 봐요. rows 줄은 -z 방향으로 올라가요
  const stand = (width, rows) => {
    const grp = new THREE.Group();
    for (let i = 0; i < rows; i++) {
      const y = 2.6 + i * 1.15, z = -(i * 1.5 + 1.2);
      box(width, 0.3, 1.5, L(0x8d8478), 0, y - 0.15, z, grp);
      const m = add(new THREE.Mesh(new THREE.PlaneGeometry(width, 1.45), new THREE.MeshLambertMaterial({ map: fanT(width) })), 0, y + 0.7, z + 0.3, grp);
      fans.push({ m, y: y + 0.7, ph: rnd(0, 6) });
    }
    box(width, rows * 1.15 + 3, 0.5, L(0x6d655c), 0, (rows * 1.15 + 3) / 2, -(rows * 1.5 + 1.6), grp);
    return grp;
  };
  const placeStand = (g, x, z) => { g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, -z); sc.add(g); };
  placeStand(stand(64, 8), 0, WALLZ + 0.4);
  const hall = add(new THREE.Group(), 0, 0, WALLZ + 15);
  box(18, 15, 5, L(0x355f45), 0, 7.5, 0, hall);
  box(19, 0.7, 5.6, L(0xe8d9b5), 0, 15.2, 0, hall);
  add(new THREE.Mesh(new THREE.PlaneGeometry(14, 2.4), board(14, 2.4, (g, w, h) => { g.fillStyle = C.brick; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 18); g.fill(); g.strokeStyle = C.cream; g.lineWidth = 6; g.stroke(); plum(g, h * 0.6, h / 2, h * 0.3, C.cream); plum(g, w - h * 0.6, h / 2, h * 0.3, C.cream); g.fillStyle = C.cream; g.font = F(h * 0.5); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('한강 매화 구장', w / 2, h * 0.54); })), 0, 12.2, -2.6, hall).rotation.y = Math.PI;
  box(3, 2.6, 3, L(0x355f45), 0, 16.8, 0, hall);
  add(new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), board(2.4, 2.4, (g, w, h) => { g.fillStyle = '#fbf3df'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, 7); g.fill(); g.strokeStyle = C.navy; g.lineWidth = 8; g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2, h * 0.2); g.moveTo(w / 2, h / 2); g.lineTo(w * 0.72, h / 2); g.stroke(); })), 0, 16.8, -1.55, hall).rotation.y = Math.PI;
  const lampM = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
  const tower = (x, z) => { const g = add(new THREE.Group(), x, 0, z); for (const dx of [-0.6, 0.6]) box(0.25, 26, 0.25, L(0x3d5a48), dx, 13, 0, g); for (let y = 2; y < 26; y += 2.2) box(1.4, 0.12, 0.12, L(0x3d5a48), 0, y, 0, g); box(4.4, 2.6, 0.5, L(0x2c3d33), 0, 27, 0, g); const s = z > 0 ? -1 : 1; for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) add(new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), lampM), -1.5 + i, 26.4 + k * 1.1, 0.27 * s, g).rotation.y = s < 0 ? Math.PI : 0; return g; };
  tower(-16, WALLZ + 16); tower(16, WALLZ + 16);
  const flagT = [tex(96, 64, (g, w, h) => { g.fillStyle = C.cream; g.fillRect(0, 0, w, h); plum(g, w / 2, h / 2, h * 0.32, C.brick); }), tex(96, 64, (g, w, h) => { g.fillStyle = C.navy; g.fillRect(0, 0, w, h); gull(g, w / 2, h * 0.55, h * 0.3, C.cream); })];
  const flags = [];
  [[-5, 0, 17.6, 14.5], [5, 1, 17.6, 14.5], [-24, 0, 14, 12], [24, 1, 14, 12]].forEach(([x, k, y0, dz]) => { const z = WALLZ + dz; box(0.1, 4, 0.1, L(0x555555), x, y0 + 2, z); flags.push(add(new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2, 8, 1), new THREE.MeshLambertMaterial({ map: flagT[k], side: THREE.DoubleSide })), x - 0.9, y0 + 3.3, z)); });

  // ── 외야: 펜스 · 외야석 · 전광판 (주루 컷에서 보여요) ──
  const FR = 48;
  for (let a = -45; a < 45; a += 3) {
    const t = (a + 1.5) * Math.PI / 180, x = -Math.sin(t) * FR, z = -Math.cos(t) * FR;
    box(2.6, 2.6, 0.4, L(Math.abs(a) < 10 ? 0x2f5a3e : 0x37684a), x, 1.3, z).rotation.y = t;
    box(2.6, 0.15, 0.5, L(0xe0a93a), x, 2.65, z).rotation.y = t;
  }
  for (const s of [-1, 1]) box(0.3, 14, 0.3, L(0xe0a93a), s * FR * Math.SQRT1_2, 7, -FR * Math.SQRT1_2);
  for (const a of [-0.62, 0, 0.62]) placeStand(stand(38, 7), -Math.sin(a) * (FR + 1.5), -Math.cos(a) * (FR + 1.5));
  const sbd = add(new THREE.Group(), 0, 0, -FR - 14);
  box(16, 9, 1.2, L(0x1d2e25), 0, 13, 0, sbd);
  const ledT = tex(512, 288, (g, w, h) => { g.fillStyle = '#0f1b14'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb627'; g.textAlign = 'center'; g.font = F(56); g.fillText('매화  vs  갈매기', w / 2, 90); g.font = F(110); g.fillText('HOME RUN', w / 2, 220); });
  add(new THREE.Mesh(new THREE.PlaneGeometry(14, 7.6), new THREE.MeshBasicMaterial({ map: ledT })), 0, 13, 0.62, sbd);
  box(2, 8.5, 1, L(0x1d2e25), -5, 4.25, 0, sbd); box(2, 8.5, 1, L(0x1d2e25), 5, 4.25, 0, sbd);

  // ── 사람들 ── (make = 뼈대 있는 3D 모델 또는 임시 모델 공장)
  const HOMEC = { top: '#f6f6f2' }, AWAY = { top: '#2b3d66', away: true }, UMP = { top: '#333333', tint: '#5d5d66' };
  const P = (spec, role, x, z, rotY, y = 0) => { const c = make(spec, role); c.position.set(x, y, z); c.rotation.y = rotY; sc.add(c); c.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return c; };
  const pitcher = P(AWAY, 'pitcher', 0.25, MOUND, 0, 0.36);
  const catcher = P(AWAY, 'catcher', 0, 1.45, Math.PI);
  const ump = P(UMP, 'umpire', 0.25, 2.7, Math.PI);
  const bPos = new THREE.Vector3(-1.55, 0, 0.15);
  const batter = P(HOMEC, 'batter', bPos.x, bPos.z, Math.PI / 2);
  const FP = { '1B': [B1.x - 1.5, B1.z - 2.5], '2B': [7, -2 * D + 3.5], SS: [-7, -2 * D + 3.5], '3B': [B3.x + 1.5, B3.z - 2.5], LF: [-19, -38], CF: [0, -42], RF: [19, -38] };
  const fielders = Object.entries(FP).map(([k, [x, z]]) => ({ k, c: P(AWAY, 'fielder', x, z, 0), home: new THREE.Vector3(x, 0, z) }));
  const runners = [P(HOMEC, 'runner', B1.x - 1, B1.z + 0.5, -Math.PI / 4), P(HOMEC, 'runner', B3.x + 1, B3.z + 0.5, Math.PI / 4)];
  const ball = add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })), 0, -5, 0);
  const crouch = (t, deep) => ({ ...pose('idle', t, 1), rootY: deep ? -5.2 : -2.6, legLx: deep ? -1.35 : -0.7, legRx: deep ? -1.35 : -0.7, bodyX: deep ? 0.25 : 0.35, armLx: -0.9, armLz: 0.2, headX: -0.1 });

  // ── 카메라 컷 ──
  const tall = () => host.clientWidth / Math.max(1, host.clientHeight) < 1;
  const CUTS = {
    main: () => { const p = tall(); cam.fov = p ? 36 : 22; cam.position.set(-2.22, 2.5, MOUND - 9); cam.lookAt(-0.5, p ? 1.75 : 1.5, 0); },
    hero: () => { cam.fov = tall() ? 44 : 30; cam.position.set(batter.position.x + 4.4, 1.3, batter.position.z - 2.6); cam.lookAt(batter.position.x, 1.5, batter.position.z + 0.3); },
    wide: () => { cam.fov = tall() ? 60 : 40; cam.position.set(2, 10, 14); cam.lookAt(0, 0, -16); },
  };
  let cutName = 'main';
  const cut = (n) => { cutName = n; CUTS[n](); cam.updateProjectionMatrix(); };
  function resize() { const w = host.clientWidth || 360, h = host.clientHeight || 600; r.setSize(w, h, false); cam.aspect = w / h; cut(cutName); }

  // ── 진행 ──
  const plan = [{ k: 'ball', say: '초구… 바깥쪽 볼!' }, { k: 'miss', say: '헛스윙! 1볼 1스트라이크.' }, { k: 'hr', say: '쳤습니다! 크게, 크게~ 넘어갑니다!' }];
  const cnt = { b: 0, s: 0, o: 2 };
  let speed = 1, step = 0, ph = 'wait', pt = 0, T = 0, swung = false, cheer = 0, score = 3, ballV = null, trot = null;
  const rel = 1.42, fly = 0.46, hand = new THREE.Vector3(), mitt = new THREE.Vector3(0, 1.0, 1.05), lerp = THREE.MathUtils.lerp;
  const rigged = (c) => !!c.userData.play;
  function reset() {
    step = 0; cnt.b = cnt.s = 0; onCount(cnt); score = 3; onScore(score); cheer = 0; trot = null; ballV = null; ball.position.y = -5;
    if (rigged(batter)) batter.userData.stop();
    batter.position.copy(bPos); batter.rotation.y = Math.PI / 2;
    runners[0].position.set(B1.x - 1, 0, B1.z + 0.5); runners[0].rotation.y = -Math.PI / 4; runners[1].position.set(B3.x + 1, 0, B3.z + 0.5); runners[1].rotation.y = Math.PI / 4;
    runners.forEach((c) => { c.visible = true; });
    fielders.forEach((f) => { f.c.position.copy(f.home); f.c.rotation.y = 0; });
    cut('main'); say('7회말 2사 1, 3루! 타석에는 4번 타자.'); ph = 'wait'; pt = 0;
  }
  const BATR = { ...pose('idle', 0, 2), armLx: -1.0, armRx: -1.0, armLz: -0.55, armRz: 0.55, bodyY: 0.55, headY: -0.5 };
  function frame(dt) {
    T += dt * speed; pt += dt * speed;
    const cur = plan[step];
    let pP = pose('idle', T, 0), bP = { ...BATR, bodyX: Math.sin(T * 2) * 0.02 };
    if (ph === 'wait') { if (pt > 1.4) { ph = 'pitch'; pt = 0; swung = false; } }
    else if (ph === 'pitch') {
      pP = pose('pitch', pt, 0);
      if (pt > rel && pt < rel + fly) {
        if (!ballV) { const hb = pitcher.userData.bones?.handR; if (hb) hb.getWorldPosition(hand); else hand.set(0.6, 2.6, MOUND + 0.6); ballV = hand.clone(); }
        const k = (pt - rel) / fly; ball.position.lerpVectors(ballV, mitt, k); ball.position.y += Math.sin(k * Math.PI) * 0.25;
      }
      if (cur.k !== 'ball' && !swung && pt > rel + fly - 0.62) swung = true;
      if (swung) bP = pose('swing', pt - (rel + fly - 0.62), 2);
      if (pt >= rel + fly) {
        ballV = null;
        if (cur.k !== 'hr') { cnt[cur.k === 'ball' ? 'b' : 's']++; onCount(cnt); ball.position.y = -5; sfx('mitt', 0.6); say(cur.say); ph = 'after'; pt = 0; }
        else { sfx('bat', 0.9); setTimeout(() => sfx('homerun', 0.8), 250); say(cur.say); ph = 'hit'; pt = 0; cheer = 1; }
      }
    } else if (ph === 'after') { if (swung) bP = pose('swing', 1.29, 2); if (pt > 1.1) { ph = 'wait'; pt = 0; step++; } }
    else if (ph === 'hit') {
      bP = pose('swing', 0.9 + Math.min(pt, 0.4), 2);
      const k = Math.min(1, pt / 1.1); ball.position.set(lerp(0, 6, k), 1.3 + k * 18, lerp(0.3, -30, k));
      if (pt > 1.1) { ball.position.y = -5; cut('hero'); onBig(); ph = 'hero'; pt = 0; if (rigged(batter)) batter.userData.play(0); }
    } else if (ph === 'hero') {
      if (!rigged(batter)) bP = pose('cheer', T, 2);
      if (pt > 3.4) {
        if (rigged(batter)) batter.userData.stop();
        cut('wide'); say('주자 두 명 홈인! 쐐기 3점 홈런이에요!'); ph = 'trot'; pt = 0;
        trot = [{ c: batter, path: [B1, B2, B3, HOME] }, { c: runners[0], path: [B2, B3, HOME] }, { c: runners[1], path: [HOME] }].map((o) => ({ ...o, from: o.c.position.clone(), i: 0, k: 0 }));
      }
    } else if (ph === 'trot') {
      let all = true;
      for (const tr of trot) {
        if (tr.i >= tr.path.length) { if (tr.c !== batter) tr.c.visible = false; continue; }
        all = false; tr.k += dt / 1.25;
        const a = tr.i === 0 ? tr.from : tr.path[tr.i - 1], b = tr.path[tr.i];
        tr.c.position.lerpVectors(a, b, Math.min(1, tr.k)); tr.c.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
        if (tr.k >= 1) { tr.k = 0; tr.i++; if (b === HOME) { score++; onScore(score); sfx('cheer', 0.5); } }
      }
      for (const f of fielders) if (f.k === 'LF' || f.k === 'CF') f.c.rotation.y = Math.PI * 0.95;
      if (all && pt > 1) { ph = 'end'; pt = 0; batter.rotation.y = Math.PI; say('오늘의 영웅! 홈 팬들이 모두 일어났어요!'); }
    } else if (ph === 'end' && pt > 2.8) reset();

    const running = ph === 'trot';
    if (!(ph === 'hero' && rigged(batter))) apply(batter, running && trot[0].i < 4 ? pose('walk', T * 1.6, 2) : ph === 'end' ? pose('pump', T, 2) : bP, dt);
    apply(pitcher, pP, dt);
    apply(catcher, crouch(T, true), dt);
    apply(ump, crouch(T + 1, false), dt);
    for (const c of runners) apply(c, running ? pose('walk', T * 1.6, 3) : { ...pose('idle', T, 3), bodyX: 0.25, armLz: 0.3, armRz: -0.3 }, dt);
    fielders.forEach((f, i) => apply(f.c, ph === 'hit' || running ? pose('sad', T, i) : { ...pose('idle', T, i), bodyX: 0.2 }, dt));
    batter.userData.tick?.(dt);
    cheer = Math.max(0, cheer - dt * 0.07);
    fans.forEach((f) => { f.m.position.y = f.y + Math.abs(Math.sin(T * (4 + cheer * 6) + f.ph)) * (0.04 + cheer * 0.35); });
    flags.forEach((f, i) => { const p = f.geometry.attributes.position; for (let v = 0; v < p.count; v++) { const x = p.getX(v); p.setZ(v, Math.sin(T * 5 + x * 2.5 + i) * 0.12 * (0.9 - x)); } p.needsUpdate = true; });
    fill.position.copy(cam.position).add(new THREE.Vector3(0, 3, 0)); fill.target.position.set(0, 1, 0);
    r.render(sc, cam);
  }
  reset();
  return { frame, resize, debug: { cut, setPhase: (p, t = 0, sw = false) => { ph = p; pt = t; swung = sw; }, setSpeed: (v) => { speed = v; }, setStep: (n) => { step = n; }, camAt: (p, t, fov = 30) => { cutName = 'dbg'; CUTS.dbg = () => { cam.fov = fov; cam.position.set(...p); cam.lookAt(...t); }; cut('dbg'); } } };
}
