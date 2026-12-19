// [B안 시안 전용 사본] 시설 안 3D 공간 — 1단계는 허름하게, 잠긴 곳은 숨기고, 이름표는 작게
// 시설 안 3D 공간 — 둥근 장난감 디오라마 (시험 화면 전용)
// 호출: proto/renewal/hq.html 의 '들어가기' 화면 → createFacility(host, opts)
// opts = { kind: 'stadium'|'clubhouse'|'futures'|'camp', lv, place, built: {zoneKey: true}, onPick(zone|null) }
// 반환: { pick(key), build(key) → Promise, home(), resize(), dispose(), zones }
// 공간 이름·잠금 등급은 js/data/club.js 의 SUBS 와 같게 맞춰 뒀어요 (나중에 본 게임에 연결할 때 그대로 씀)
import * as THREE from '../../../../lib/three/three.module.min.js';
import { OrbitControls } from '../../../../lib/three/OrbitControls.js';

const C = { brick: 0xb2423f, brickD: 0x7a2a26, cream: 0xf3e6c8, navy: 0x24345c, grass: 0x6fbf5a, grassD: 0x4f9a43, dirt: 0xd9925a, soil: 0x8a5a3a, white: 0xf7f3ea, pink: 0xf4a6c0, gold: 0xf2c14e, glass: 0x9fd3e6, wood: 0xa8743f, gray: 0x9aa0ad, orange: 0xff8a2a, skin: 0xffd9b8 };

// ───────── 시설별 공간 (x, z 는 판 위 자리, w·d 는 칸 크기) ─────────
const ZONES = {
  stadium: [
    { key: 'field', ko: '그라운드', icon: '⚾', x: 0, z: 0, w: 9, d: 9, base: true, desc: '선수들이 연습하는 곳이에요.' },
    { key: 'stands', ko: '관중석', icon: '💺', x: -1.5, z: 6.2, w: 12, d: 3, base: true, desc: '등급이 오를수록 자리가 늘어요.' },
    { key: 'scoreboard', ko: '대형 전광판', icon: '📺', x: 6.2, z: -5.4, w: 3, d: 2, minLv: 1, desc: '팬 유입이 늘어요.' },
    { key: 'foodcourt', ko: '푸드코트', icon: '🍗', x: 7.2, z: 3.6, w: 3, d: 3, minLv: 1, desc: '관중 1명당 매출이 늘어요.' },
    { key: 'cheer', ko: '응원 단상', icon: '📣', x: -7.4, z: 2.6, w: 2.6, d: 2.6, minLv: 1, desc: '홈 경기 기세와 선수 기분이 올라요.' },
    { key: 'teamstore', ko: '팀 스토어', icon: '🧢', x: 7.2, z: -1.2, w: 3, d: 3, minLv: 2, desc: '유니폼·굿즈 매출이 늘어요.' },
    { key: 'bullpen', ko: '불펜', icon: '⚾', x: -7.4, z: -2.6, w: 2.6, d: 4, minLv: 2, desc: '투수 체력이 빨리 돌아와요.' },
    { key: 'kidszone', ko: '키즈존', icon: '🎠', x: -6.6, z: -7.4, w: 3, d: 2.6, minLv: 2, desc: '가족 팬이 늘어요.' },
    { key: 'skybox', ko: '스카이박스', icon: '🥂', x: 2.6, z: -7.6, w: 4, d: 2.2, minLv: 3, desc: 'VIP 좌석 수입이 생겨요.' },
    { key: 'roof', ko: '개폐식 지붕', icon: '🌂', x: -2.4, z: -7.6, w: 3, d: 2.2, minLv: 5, desc: '날씨와 상관없이 관중이 와요.' },
  ],
  clubhouse: [
    { key: 'locker', ko: '라커룸', icon: '🚪', x: 0, z: 0, w: 5, d: 4, base: true, desc: '선수들이 모이는 곳이에요.' },
    { key: 'weight', ko: '웨이트장', icon: '🏋️', x: -6, z: -4, w: 3.4, d: 3, minLv: 1, desc: '파워·구위·체력이 잘 자라요.' },
    { key: 'cage', ko: '배팅 케이지', icon: '🏏', x: -6, z: 0.4, w: 3.4, d: 3, minLv: 1, desc: '컨택이 잘 자라요.' },
    { key: 'medical', ko: '메디컬 센터', icon: '🏥', x: -6, z: 4.8, w: 3.4, d: 3, minLv: 1, desc: '부상이 줄고 빨리 나아요.' },
    { key: 'dining', ko: '선수 식당', icon: '🍱', x: 0, z: 5.4, w: 4, d: 2.6, minLv: 1, desc: '선수 기분이 좋아져요.' },
    { key: 'pitchlab', ko: '피칭 랩', icon: '🎯', x: 6, z: -4, w: 3.4, d: 3, minLv: 2, desc: '제구·변화구가 잘 자라요.' },
    { key: 'video', ko: '영상 분석실', icon: '🎞️', x: 6, z: 0.4, w: 3.4, d: 3, minLv: 2, desc: '선구안·멘탈이 잘 자라요.' },
    { key: 'recovery', ko: '회복실·사우나', icon: '♨️', x: 6, z: 4.8, w: 3.4, d: 3, minLv: 2, desc: '컨디션이 빨리 돌아와요.' },
    { key: 'data', ko: '데이터 센터', icon: '📊', x: 0, z: -5.4, w: 4, d: 2.6, minLv: 2, desc: '잠재력을 더 정확히 봐요.' },
    { key: 'lounge', ko: '선수 라운지', icon: '🛋️', x: -2.6, z: 8.4, w: 3, d: 2.2, minLv: 3, desc: '선수 사이 관계가 좋아져요.' },
    { key: 'mental', ko: '멘탈 코칭룸', icon: '🧘', x: 2.6, z: 8.4, w: 3, d: 2.2, minLv: 3, desc: '기분이 덜 떨어져요.' },
    { key: 'agility', ko: '민첩성 센터', icon: '👟', x: 0, z: -8.6, w: 6, d: 2, minLv: 3, desc: '주력·수비·송구가 잘 자라요.' },
  ],
  futures: [
    { key: 'field', ko: '연습 구장', icon: '⚾', x: -1.5, z: 0, w: 9, d: 9, base: true, desc: '2군 선수들이 뛰는 곳이에요.' },
    { key: 'dorm', ko: '유망주 기숙사', icon: '🛏️', x: 7, z: -3.6, w: 3.4, d: 3.4, minLv: 1, desc: '어린 선수 기분이 좋아져요.' },
    { key: 'academy', ko: '육성 아카데미', icon: '📚', x: 7, z: 1.4, w: 3.4, d: 3, minLv: 2, desc: '2군 성장이 빨라져요.' },
    { key: 'rehab', ko: '재활 훈련장', icon: '🩹', x: 7, z: 6, w: 3.4, d: 3, minLv: 2, desc: '부상에서 빨리 돌아와요.' },
    { key: 'lights', ko: '야간 조명', icon: '💡', x: -1.5, z: -7, w: 8, d: 2, minLv: 3, desc: '2군 실전 경험이 늘어요.' },
  ],
  camp: [
    { key: 'field', ko: '캠프 구장', icon: '⚾', x: -1.5, z: 0, w: 9, d: 9, base: true, desc: '연습 경기를 하는 곳이에요.' },
    { key: 'pen', ko: '불펜', icon: '⚾', x: 7, z: -4, w: 3.4, d: 3, base: true, desc: '투수들이 몸을 푸는 곳이에요.' },
    { key: 'cage', ko: '배팅 케이지', icon: '🏏', x: 7, z: 0.6, w: 3.4, d: 3, base: true, desc: '타자들이 스윙을 다듬어요.' },
    { key: 'track', ko: '러닝 트랙', icon: '🏃', x: -1.5, z: -7, w: 8, d: 2, base: true, desc: '체력 훈련을 해요.' },
    { key: 'dorm', ko: '숙소', icon: '🏨', x: 7, z: 5.4, w: 3.4, d: 3.4, base: true, desc: '캠프 동안 지내는 곳이에요.' },
  ],
};
export const FAC_ZONES = ZONES;

export function createFacility(host, opts = {}) {
  const kind = opts.kind || 'stadium', lv = opts.lv || 1, place = opts.place || 'home';
  const built = { ...(opts.built || {}) };
  host.innerHTML = '';
  const W = () => host.clientWidth || 800, H = () => host.clientHeight || 400;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio * 1.15));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
  host.appendChild(renderer.domElement);
  const labels = document.createElement('div'); labels.className = 'fz-labels'; host.appendChild(labels);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 2, 0.5, 300);
  const HOME_T = new THREE.Vector3(0.6, 0, 2.6), HOME_OFF = new THREE.Vector3(13, 19.5, 21);   // 아래 안내 칸에 가리지 않게 판을 조금 위로
  cam.position.copy(HOME_T).add(HOME_OFF);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.target.copy(HOME_T); controls.enableDamping = true; controls.dampingFactor = 0.12;
  controls.enablePan = true; controls.screenSpacePanning = false;
  controls.minDistance = 12; controls.maxDistance = 58; controls.minPolarAngle = 0.35; controls.maxPolarAngle = 1.15;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x8a7a66, 1.25));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.1); sun.position.set(14, 26, 10); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 70 }); sun.shadow.bias = -0.0015;
  scene.add(sun);

  // ───────── 재료 · 모양 도우미 ─────────
  const MATS = new Map();
  const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!MATS.has(k)) MATS.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? 0.62, metalness: 0, transparent: !!o.op, opacity: o.op ?? 1, emissive: o.e ?? 0, emissiveIntensity: o.ei ?? 0 })); return MATS.get(k); };
  const GEO = new Map();
  function rbox(w, h, d, r = 0.18) {   // 모서리가 둥근 상자 (장난감 느낌)
    const k = `rb${w}|${h}|${d}|${r}`; if (GEO.has(k)) return GEO.get(k);
    r = Math.max(0.005, Math.min(r, w / 2 - 0.01, d / 2 - 0.01, h / 2 - 0.01));
    const s = new THREE.Shape(), x = -w / 2 + r, y = -d / 2 + r, iw = w - 2 * r, id = d - 2 * r;
    s.moveTo(x, y - r); s.lineTo(x + iw, y - r); s.quadraticCurveTo(x + iw + r, y - r, x + iw + r, y); s.lineTo(x + iw + r, y + id); s.quadraticCurveTo(x + iw + r, y + id + r, x + iw, y + id + r);
    s.lineTo(x, y + id + r); s.quadraticCurveTo(x - r, y + id + r, x - r, y + id); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.01, h - 2 * r * 0.6), bevelEnabled: true, bevelThickness: r * 0.6, bevelSize: r * 0.6, bevelSegments: 3, curveSegments: 5 });
    g.rotateX(-Math.PI / 2); g.translate(0, r * 0.6, 0); g.computeVertexNormals(); GEO.set(k, g); return g;
  }
  const mesh = (g, m, p, shadow = true) => { const o = new THREE.Mesh(g, m); if (p) o.position.set(p[0], p[1], p[2]); o.castShadow = shadow; o.receiveShadow = true; return o; };
  const box = (grp, w, h, d, c, x, y, z, r = 0.16, o) => { const m = mesh(rbox(w, h, d, r), mat(c, o), [x, y, z]); grp.add(m); return m; };
  const cyl = (grp, rt, rb, h, c, x, y, z, seg = 18, o) => { const m = mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(c, o), [x, y + h / 2, z]); grp.add(m); return m; };
  const ball = (grp, r, c, x, y, z, o) => { const m = mesh(new THREE.SphereGeometry(r, 18, 12), o?.op ? new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o.op, roughness: 0.9 }) : mat(c, o), [x, y, z]); grp.add(m); return m; };
  const cone = (grp, r, h, c, x, y, z) => { const m = mesh(new THREE.ConeGeometry(r, h, 14), mat(c), [x, y + h / 2, z]); grp.add(m); return m; };
  const tree = (grp, x, z, pinkish = true, s = 1) => { cyl(grp, 0.1 * s, 0.14 * s, 0.7 * s, C.wood, x, 0.3, z, 8); ball(grp, 0.6 * s, pinkish ? C.pink : C.grassD, x, 1.25 * s + 0.3, z); ball(grp, 0.42 * s, pinkish ? 0xf7bfd2 : 0x5aa84b, x + 0.35 * s, 1.0 * s + 0.3, z + 0.2 * s); };
  const palm = (grp, x, z) => { cyl(grp, 0.09, 0.14, 2.2, C.wood, x, 0.3, z, 8); for (let i = 0; i < 5; i++) { const l = mesh(new THREE.SphereGeometry(0.7, 10, 6), mat(0x4fae4a)); l.scale.set(1, 0.18, 0.4); l.position.set(x + Math.cos(i * 1.26) * 0.55, 2.55, z + Math.sin(i * 1.26) * 0.55); l.rotation.y = -i * 1.26; grp.add(l); } };
  const cactus = (grp, x, z) => { cyl(grp, 0.22, 0.24, 1.4, 0x5d9e4f, x, 0.3, z, 12); ball(grp, 0.22, 0x5d9e4f, x, 1.7, z); cyl(grp, 0.13, 0.13, 0.5, 0x5d9e4f, x + 0.35, 0.95, z, 10); };

  // ───────── 판 (흙 옆면 + 잔디 테두리 + 크림 바닥) ─────────
  const board = new THREE.Group(); scene.add(board);
  const poor = lv <= 1;
  const ground = poor ? 0xcfb48a : { home: 0xe9dcc0, okinawa: 0xf2e4c4, australia: 0xe6d6b0, arizona: 0xe4c49a }[kind === 'camp' ? place : 'home'] || 0xe9dcc0;
  box(board, 24, 1.6, 22, C.soil, 0, -1.6, 0, 0.5);
  box(board, 24.2, 0.42, 22.2, kind === 'camp' && place === 'arizona' ? 0xc98a5a : C.grassD, 0, -0.32, 0, 0.45);
  box(board, 23.4, 0.2, 21.4, ground, 0, -0.05, 0, 0.3);
  if (poor) for (let i = 0; i < 16; i++) { const p = mesh(new THREE.CylinderGeometry(0.6 + Math.random() * 1.2, 0.8 + Math.random() * 1.2, 0.04, 9), mat(i % 3 ? 0x9cb06a : 0xb9a57a), [(Math.random() - 0.5) * 21, 0.07, (Math.random() - 0.5) * 19]); board.add(p); }

  // ───────── 공간 모형 ─────────
  const MAKE = {
    field(g, z) {
      if (poor) {   // 동네 야구장: 누런 잔디, 흙 마당, 철망 백네트
        box(g, z.w, 0.12, z.d, 0x9fb46c, 0, 0, 0, 0.3);
        for (let i = 0; i < 7; i++) cyl(g, 0.4 + Math.random() * 0.7, 0.5 + Math.random() * 0.7, 0.03, 0xc7a676, (Math.random() - 0.5) * z.w * 0.8, 0.13, (Math.random() - 0.5) * z.d * 0.8, 8);
        const d0 = mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.05, 4), mat(0xc99a66), [0, 0.15, 1.2]); d0.rotation.y = Math.PI / 4; g.add(d0);
        for (const [bx, bz] of [[0, 3.05], [1.85, 1.2], [0, -0.65], [-1.85, 1.2]]) box(g, 0.28, 0.06, 0.28, 0xeeeeea, bx, 0.19, bz, 0.03);
        for (let i = -3; i <= 3; i++) cyl(g, 0.04, 0.04, 1.6, 0x8c939e, i * 0.55, 0.1, 4.25, 6);
        const net = mesh(new THREE.BoxGeometry(3.4, 1.4, 0.03), new THREE.MeshStandardMaterial({ color: 0xb9c0c8, transparent: true, opacity: 0.35 })); net.position.set(0, 0.85, 4.25); g.add(net);
        return;
      }
      box(g, z.w, 0.16, z.d, C.grass, 0, 0, 0, 0.3);
      for (let i = -2; i <= 2; i++) box(g, z.w * 0.94, 0.02, 0.8, C.grassD, 0, 0.17, i * 1.7, 0.01);
      const di = mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.06, 4), mat(C.dirt), [0, 0.2, 1.2]); di.rotation.y = Math.PI / 4; g.add(di);
      const inner = mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.07, 4), mat(C.grass), [0, 0.21, 1.2]); inner.rotation.y = Math.PI / 4; g.add(inner);
      cyl(g, 0.45, 0.55, 0.14, C.dirt, 0, 0.2, 1.2, 16);
      for (const [bx, bz] of [[0, 3.05], [1.85, 1.2], [0, -0.65], [-1.85, 1.2]]) box(g, 0.3, 0.08, 0.3, C.white, bx, 0.24, bz, 0.03);
    },
    stands(g, z) {
      if (poor) {   // 낡은 나무 벤치 세 줄
        for (const sx of [-3.6, 0, 3.6]) for (let i = 0; i < 3; i++) { box(g, 2.6, 0.12, 0.42, 0xa8835a, sx, 0.25 + i * 0.32, -z.d / 2 + 0.6 + i * 0.42, 0.04); for (const lx of [-1.1, 1.1]) box(g, 0.1, 0.25 + i * 0.32, 0.1, 0x7a5a3a, sx + lx, 0, -z.d / 2 + 0.6 + i * 0.42, 0.02); }
        return;
      }
      const tiers = Math.min(5, 1 + Math.ceil(lv * 0.8));
      for (let i = 0; i < tiers; i++) box(g, z.w - i * 0.2, 0.45, 0.62, i % 2 ? C.cream : 0xe8d6b0, 0, i * 0.45, -z.d / 2 + 0.35 + i * 0.55, 0.1);
      box(g, z.w, 0.5 + tiers * 0.45, 0.4, C.brick, 0, 0, z.d / 2 - 0.1, 0.12);
      for (let i = 0; i < 8; i++) { const sx = -z.w / 2 + 0.9 + i * (z.w - 1.8) / 7; cyl(g, 0.05, 0.05, 1.0, C.white, sx, tiers * 0.45 + 0.4, z.d / 2 - 0.1, 6); box(g, 0.5, 0.3, 0.04, i % 2 ? C.pink : C.brick, sx + 0.28, tiers * 0.45 + 1.15, z.d / 2 - 0.1, 0.015); }
      if (lv >= 3) for (const sx of [-z.w / 2 + 0.6, z.w / 2 - 0.6]) { cyl(g, 0.1, 0.14, 3.6, C.navy, sx, 0, z.d / 2 - 0.4, 8); box(g, 1.0, 0.6, 0.3, C.white, sx, 3.7, z.d / 2 - 0.4, 0.08, { e: 0xfff2c0, ei: 0.6 }); }
    },
    scoreboard(g) {
      for (const sx of [-0.9, 0.9]) cyl(g, 0.1, 0.12, 1.4, C.navy, sx, 0, 0, 8);
      box(g, 2.8, 1.5, 0.35, C.navy, 0, 1.3, 0, 0.12);
      box(g, 2.3, 0.95, 0.05, 0x1b2236, 0, 1.55, 0.2, 0.02);
      [[C.gold, -0.6], [C.pink, 0], [0x7fd38a, 0.6]].forEach(([c, x]) => box(g, 0.45, 0.32, 0.05, c, x, 1.85, 0.23, 0.02, { e: c, ei: 0.5 }));
      ball(g, 0.25, C.white, 0, 3.05, 0.05, { e: 0xffffff, ei: 0.2 });
    },
    foodcourt(g) {
      box(g, 2.6, 1.3, 1.8, C.cream, 0, 0, -0.2, 0.18);
      for (let i = 0; i < 5; i++) box(g, 0.56, 0.12, 2.0, i % 2 ? C.white : C.brick, -1.12 + i * 0.56, 1.3, 0, 0.05);
      cyl(g, 0.28, 0.22, 0.4, C.brick, 0.6, 1.42, 0.2, 12); ball(g, 0.25, 0xd89540, 0.6, 1.95, 0.2);
      for (const tx of [-0.8, 0.8]) { cyl(g, 0.4, 0.4, 0.08, C.wood, tx, 0.5, 1.4, 14); cyl(g, 0.06, 0.06, 0.5, C.wood, tx, 0, 1.4, 6); }
    },
    cheer(g) {
      box(g, 2.2, 0.5, 2.2, C.navy, 0, 0, 0, 0.2);
      box(g, 2.2, 1.6, 0.2, C.brick, 0, 0.5, -1.0, 0.08);
      for (const [dx, c] of [[-0.6, C.brick], [0.15, C.gold], [0.75, C.brick]]) { cyl(g, 0.32, 0.32, 0.45, c, dx, 0.5, 0.2, 16); cyl(g, 0.33, 0.33, 0.04, C.white, dx, 0.95, 0.2, 16); }
    },
    teamstore(g) {
      box(g, 2.6, 1.6, 2.2, C.navy, 0, 0, -0.1, 0.2);
      box(g, 2.8, 0.25, 2.4, C.brick, 0, 1.6, -0.1, 0.1);
      box(g, 1.6, 0.9, 0.05, C.glass, 0, 0.35, 1.02, 0.02, { op: 0.75 });
      ball(g, 0.3, C.brick, -0.5, 0.75, 1.15); box(g, 0.5, 0.6, 0.1, C.white, 0.45, 0.6, 1.12, 0.04);
    },
    bullpen(g, z) {
      box(g, z.w - 0.2, 0.12, z.d - 0.2, C.grass, 0, 0, 0, 0.05);
      for (const pz of [-0.9, 0.9]) { cyl(g, 0.45, 0.6, 0.22, C.dirt, -0.5, 0.1, pz, 14); box(g, 0.5, 0.06, 0.5, C.white, 0.75, 0.13, pz, 0.02); }
      box(g, z.w - 0.2, 0.7, 0.1, C.navy, 0, 0.1, -z.d / 2 + 0.15, 0.04);
    },
    kidszone(g) {
      cyl(g, 1.2, 1.2, 0.25, C.cream, 0, 0, 0, 20); cyl(g, 0.08, 0.08, 1.6, C.gold, 0, 0.25, 0, 8);
      g.add(mesh(new THREE.ConeGeometry(1.35, 0.8, 16), mat(C.pink), [0, 2.25, 0]));
      for (let i = 0; i < 5; i++) { const a = i * 1.257; cyl(g, 0.03, 0.03, 1.4, C.white, Math.cos(a) * 0.9, 0.25, Math.sin(a) * 0.9, 6); ball(g, 0.2, [C.brick, C.gold, 0x7fd38a, C.glass, C.pink][i], Math.cos(a) * 0.9, 0.85, Math.sin(a) * 0.9); }
    },
    skybox(g, z) {
      for (const sx of [-1.4, 1.4]) cyl(g, 0.12, 0.12, 1.4, C.cream, sx, 0, 0, 8);
      box(g, z.w - 0.2, 0.3, z.d - 0.3, C.cream, 0, 1.4, 0, 0.1);
      box(g, z.w - 0.4, 0.9, z.d - 0.6, C.glass, 0, 1.7, 0, 0.12, { op: 0.7, e: 0xfff1c8, ei: 0.25 });
      box(g, z.w - 0.2, 0.15, z.d - 0.3, C.gold, 0, 2.6, 0, 0.05);
    },
    roof(g) {
      const arc = mesh(new THREE.TorusGeometry(1.2, 0.12, 8, 24, Math.PI), mat(C.white)); arc.position.set(0, 0.2, 0); g.add(arc);
      const arc2 = arc.clone(); arc2.scale.set(0.8, 0.8, 0.8); g.add(arc2);
    },
    building(g, z, c = C.cream, roofC = C.brick, h = 1.6, extra) {
      box(g, z.w - 0.3, h, z.d - 0.3, c, 0, 0, 0, 0.22);
      box(g, z.w - 0.1, 0.24, z.d - 0.1, roofC, 0, h, 0, 0.1);
      for (let i = 0; i < 3; i++) box(g, 0.5, 0.45, 0.05, C.glass, -0.8 + i * 0.8, h * 0.45, (z.d - 0.3) / 2 + 0.01, 0.02, { e: 0xffe7a8, ei: 0.35 });
      extra?.(g, h);
    },
  };
  const ROOMS = {
    locker: (g, z) => poor ? (() => {   // 녹슨 컨테이너
      box(g, z.w - 0.6, 1.7, z.d - 0.8, 0x7f95a3, 0, 0, 0, 0.06);
      for (let i = 0; i < 9; i++) box(g, 0.08, 1.6, z.d - 0.7, 0x6d8392, -z.w / 2 + 0.6 + i * (z.w - 1.2) / 8, 0.05, 0, 0.02);
      for (const [x, y] of [[-1.2, 0.3], [0.8, 1.2], [1.6, 0.4]]) box(g, 0.5, 0.35, z.d - 0.75, 0xa8643a, x, y, 0, 0.03);
      box(g, 0.9, 1.3, 0.06, 0x56697a, 0.4, 0, (z.d - 0.8) / 2 + 0.03, 0.02);
    })() : MAKE.building(g, z, C.cream, C.brick, 2.0, (gg, h) => { box(gg, 1.0, 1.2, 0.08, C.brickD, 0, 0, (z.d - 0.3) / 2 + 0.02, 0.03); box(gg, z.w * 0.6, 0.12, 0.6, C.navy, 0, h + 0.24, 0, 0.05); }),
    weight: (g, z) => MAKE.building(g, z, 0xe8eef4, C.navy, 1.3, (gg, h) => { for (const dx of [-0.6, 0.6]) { const bar = cyl(gg, 0.04, 0.04, 1.0, C.gray, dx, h + 0.45, 0.2, 6); bar.rotation.z = Math.PI / 2; ball(gg, 0.18, 0x30333a, dx - 0.5, h + 0.95, 0.2); ball(gg, 0.18, 0x30333a, dx + 0.5, h + 0.95, 0.2); } }),
    cage: (g, z) => { box(g, z.w - 0.3, 0.1, z.d - 0.3, C.grass, 0, 0, 0, 0.04); const net = mesh(rbox(z.w - 0.4, 1.4, z.d - 0.4, 0.1), new THREE.MeshStandardMaterial({ color: 0xdfe7ef, transparent: true, opacity: 0.35 })); net.position.y = 0.1; g.add(net); cyl(g, 0.12, 0.16, 0.7, C.navy, -0.8, 0.1, 0, 10); },
    medical: (g, z) => MAKE.building(g, z, C.white, 0x5aa9c8, 1.4, (gg, h) => { box(gg, 0.6, 0.18, 0.18, 0x4fb36a, 0, h + 0.4, 0, 0.04); box(gg, 0.18, 0.18, 0.6, 0x4fb36a, 0, h + 0.4, 0, 0.04); }),
    dining: (g, z) => { box(g, z.w - 0.3, 0.1, z.d - 0.3, 0xf6e3bf, 0, 0, 0, 0.04); for (const tx of [-1.1, 0, 1.1]) { box(g, 0.8, 0.12, 0.8, C.wood, tx, 0.5, 0, 0.05); cyl(g, 0.06, 0.06, 0.45, C.wood, tx, 0.05, 0, 6); ball(g, 0.14, C.brick, tx, 0.72, 0); } box(g, z.w - 0.3, 0.12, 0.3, C.brick, 0, 1.5, -z.d / 2 + 0.3, 0.05); for (const sx of [-1.6, 1.6]) cyl(g, 0.05, 0.05, 1.5, C.wood, sx, 0, -z.d / 2 + 0.3, 6); },
    pitchlab: (g, z) => { box(g, z.w - 0.3, 0.3, z.d - 0.3, C.cream, 0, 0, 0, 0.12); const d = mesh(new THREE.SphereGeometry(1.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: C.glass, transparent: true, opacity: 0.7 })); d.position.y = 0.3; g.add(d); cyl(g, 0.3, 0.4, 0.15, C.dirt, 0, 0.3, 0, 12); },
    video: (g, z) => MAKE.building(g, z, C.navy, C.brick, 1.5, (gg) => { box(gg, 1.6, 0.8, 0.06, 0x1b2236, 0, 0.4, (z.d - 0.3) / 2 + 0.03, 0.02); box(gg, 1.4, 0.6, 0.02, 0x6fc3e8, 0, 0.5, (z.d - 0.3) / 2 + 0.07, 0.005, { e: 0x6fc3e8, ei: 0.7 }); }),
    recovery: (g, z) => { box(g, z.w - 0.3, 0.3, z.d - 0.3, 0xe8eef4, 0, 0, 0, 0.12); box(g, z.w - 1.0, 0.1, z.d - 1.0, 0x5ec2e0, 0, 0.3, 0, 0.04, { e: 0x2a8fb0, ei: 0.2 }); for (let i = 0; i < 3; i++) ball(g, 0.12, C.white, -0.6 + i * 0.6, 0.7 + i * 0.15, -0.6, { op: 0.6 }); },
    data: (g, z) => MAKE.building(g, z, 0xdde3ec, C.navy, 1.2, (gg, h) => { for (let i = 0; i < 4; i++) box(gg, 0.3, 0.5, 0.3, 0x30333a, -0.9 + i * 0.6, h + 0.24, 0, 0.05, { e: 0x5ef0a0, ei: 0.3 }); }),
    lounge: (g, z) => { box(g, z.w - 0.3, 0.1, z.d - 0.3, 0xf3d9b4, 0, 0, 0, 0.04); box(g, 1.6, 0.4, 0.6, C.brick, -0.3, 0.1, 0, 0.18); box(g, 1.6, 0.4, 0.2, C.brick, -0.3, 0.5, -0.25, 0.08); cyl(g, 0.3, 0.3, 0.35, C.wood, 0.9, 0.1, 0.2, 14); },
    mental: (g, z) => { box(g, z.w - 0.3, 0.1, z.d - 0.3, 0xe9dfc6, 0, 0, 0, 0.04); ball(g, 0.35, 0x9aa0ad, -0.6, 0.25, 0); ball(g, 0.22, 0x9aa0ad, 0.3, 0.2, 0.3); tree(g, 0.8, -0.4, true, 0.6); },
    agility: (g, z) => { box(g, z.w - 0.2, 0.08, z.d - 0.2, 0xd2694a, 0, 0, 0, 0.03); for (let i = -2; i <= 2; i++) box(g, 0.06, 0.02, z.d - 0.4, C.white, i * 1.1, 0.09, 0, 0.005); for (let i = 0; i < 4; i++) cone(g, 0.14, 0.3, C.orange, -2 + i * 1.3, 0.1, 0.4); },
    dorm: (g, z) => MAKE.building(g, z, C.cream, C.navy, 2.2, (gg) => { for (let i = 0; i < 3; i++) box(gg, 0.5, 0.45, 0.05, C.glass, -0.8 + i * 0.8, 1.5, (z.d - 0.3) / 2 + 0.01, 0.02, { e: 0xffe7a8, ei: 0.35 }); }),
    academy: (g, z) => MAKE.building(g, z, 0xf2e8d4, 0x4f8a4a, 1.6, (gg, h) => { const tr = mesh(new THREE.ConeGeometry(1.1, 0.7, 4), mat(0x4f8a4a), [0, h + 0.55, 0]); tr.rotation.y = Math.PI / 4; gg.add(tr); }),
    rehab: (g, z) => ROOMS.recovery(g, z),
    lights: (g, z) => { for (const sx of [-z.w / 2 + 0.6, z.w / 2 - 0.6, 0]) { cyl(g, 0.1, 0.14, 3.6, C.navy, sx, 0, 0, 8); box(g, 1.0, 0.6, 0.3, C.white, sx, 3.6, 0, 0.08, { e: 0xfff2c0, ei: 0.7 }); } },
    pen: (g, z) => MAKE.bullpen(g, z),
    track: (g, z) => ROOMS.agility(g, z),
  };
  const PLACE_PROPS = {
    home: (g) => { for (const [x, z] of [[-10, -9], [10.5, -9.5], [-10.5, 9.3], [10.6, 9.4], [-10.6, 0]]) tree(g, x, z, kind === 'stadium', 0.9); },
    okinawa: (g) => { for (const [x, z] of [[-10.4, -9], [10.4, -9.4], [-10.4, 9], [10.6, 9.2], [-10.6, 0]]) palm(g, x, z); },
    australia: (g) => { for (const [x, z] of [[-10.4, -9], [10.4, -9.4], [-10.4, 9], [10.6, 9.2]]) tree(g, x, z, false, 1.1); },
    arizona: (g) => { for (const [x, z] of [[-10.4, -9], [10.4, -9.4], [-10.4, 9], [-10.6, 0]]) cactus(g, x, z); box(g, 2.2, 1.6, 1.6, 0xc4673e, 10.3, 0.1, 9, 0.5); },
  };

  // ───────── 공사장 (아직 안 지은 곳) · 잠긴 땅 ─────────
  function site(g, z, locked) {
    box(g, z.w - 0.3, 0.06, z.d - 0.3, locked ? 0xd7cfbd : 0xc79a6a, 0, 0, 0, 0.02);
    if (locked) return;
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { box(g, 0.1, 0.5, 0.1, C.wood, sx * (z.w / 2 - 0.3), 0.05, sz * (z.d / 2 - 0.3), 0.02); box(g, 0.16, 0.12, 0.16, C.orange, sx * (z.w / 2 - 0.3), 0.55, sz * (z.d / 2 - 0.3), 0.03); }
    box(g, 0.08, 0.8, 0.08, C.wood, 0, 0.05, 0, 0.02); box(g, 0.7, 0.45, 0.06, C.cream, 0, 0.85, 0, 0.04);
    if (true) return;
    const a = z.w - 0.4, b = z.d - 0.4, per = 2 * (a + b), n = Math.max(6, Math.round(per * 1.4));
    for (let i = 0; i < n; i++) {   // 나무 울타리
      const s = (i / n) * per; let x, zz;
      if (s < a) { x = -a / 2 + s; zz = -b / 2; } else if (s < a + b) { x = a / 2; zz = -b / 2 + (s - a); } else if (s < 2 * a + b) { x = a / 2 - (s - a - b); zz = b / 2; } else { x = -a / 2; zz = b / 2 - (s - 2 * a - b); }
      box(g, 0.12, 0.55, 0.12, C.wood, x, 0.05, zz, 0.03);
    }
    for (const [cx, cz] of [[-0.5, 0.3], [0.4, -0.3], [0.1, 0.6]]) cone(g, 0.15, 0.36, C.orange, cx * z.w * 0.5, 0.06, cz * z.d * 0.5);
    for (const sx of [-0.6, 0.6]) cyl(g, 0.04, 0.04, 1.3, 0xc9c2b2, sx * z.w * 0.4, 0.06, -z.d * 0.15, 6);
    box(g, z.w * 0.55, 0.06, 0.18, 0xc9c2b2, 0, 1.0, -z.d * 0.15, 0.02);
  }

  // ───────── 공간 배치 ─────────
  const zones = ZONES[kind].map((z) => ({ ...z }));
  const Z = {};
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function zoneState(z) { if (z.base) return 'built'; if (built[z.key]) return 'built'; if ((z.minLv || 1) > lv) return 'locked'; return 'site'; }
  function makeZone(z) {
    if (Z[z.key]) board.remove(Z[z.key].g);
    if (zoneState(z) === 'locked') { return new THREE.Group(); }
    const g = new THREE.Group(); g.position.set(z.x, 0.05, z.z); g.userData.zone = z.key;
    const st = zoneState(z);
    if (st === 'built') (ROOMS[z.key] || MAKE[z.key] || MAKE.building)(g, z); else site(g, z, st === 'locked');
    const hit = mesh(new THREE.BoxGeometry(z.w, 2.4, z.d), new THREE.MeshBasicMaterial({ visible: false }), [0, 1.2, 0], false); hit.userData.zone = z.key; g.add(hit);
    board.add(g);
    if (!Z[z.key]) {
      const el = document.createElement('div'); labels.appendChild(el);
      el.addEventListener('click', (e) => { e.stopPropagation(); pick(z.key); });
      Z[z.key] = { z, el };
    }
    Object.assign(Z[z.key], { g, st });
    Z[z.key].el.className = `fz-lbl ${st}${picked === z.key ? ' on' : ''}`;
    Z[z.key].el.innerHTML = st === 'site' ? `<b>＋</b><span>${z.ko}</span>` : `${z.icon}<span>${z.ko}</span>`;
    return g;
  }
  let picked = null;
  zones.forEach(makeZone);
  (PLACE_PROPS[kind === 'camp' ? place : 'home'] || PLACE_PROPS.home)(board);

  // ───────── 둥근 장난감 선수 (큰 머리 · 작은 알 몸통 · 떠 있는 손발) ─────────
  const players = [];
  function toy(cap = C.brick) {
    const g = new THREE.Group();
    ball(g, 0.42, C.skin, 0, 1.05, 0);
    g.add(mesh(new THREE.SphereGeometry(0.45, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(cap), [0, 1.12, 0]));
    box(g, 0.5, 0.05, 0.3, cap, 0, 1.12, 0.38, 0.02);
    for (const ex of [-0.14, 0.14]) ball(g, 0.05, 0x222222, ex, 1.05, 0.38);
    const b = ball(g, 0.27, C.white, 0, 0.48, 0); b.scale.set(1, 1.15, 0.9);
    const hL = ball(g, 0.11, C.white, -0.42, 0.55, 0.05), hR = ball(g, 0.11, C.white, 0.42, 0.55, 0.05);
    const fL = ball(g, 0.12, C.navy, -0.15, 0.1, 0.05), fR = ball(g, 0.12, C.navy, 0.15, 0.1, 0.05); fL.scale.set(1, 0.7, 1.4); fR.scale.set(1, 0.7, 1.4);
    g.userData = { hL, hR, fL, fR }; g.scale.setScalar(0.62);
    return g;
  }
  const fz = zones.find((z) => z.key === 'field') || { x: 0, z: 2.6 };
  const PATHS = [
    { a: [fz.x - 1.75, fz.z + 1], b: [fz.x + 1.75, fz.z + 1], kind: 'catch', face: Math.PI / 2 },
    { a: [fz.x + 1.75, fz.z + 1], b: [fz.x + 1.75, fz.z + 1], kind: 'catch', face: -Math.PI / 2 },
    { a: [fz.x - 2, fz.z - 2.2], b: [fz.x + 2.2, fz.z - 2.2], kind: 'run' },
    { a: [fz.x + 0.5, fz.z + 3.3], b: [fz.x + 0.5, fz.z + 3.3], kind: 'swing' },
    { a: [fz.x - 3.4, fz.z - 3.4], b: [fz.x - 3.4, fz.z + 3.4], kind: 'run' },
  ];
  PATHS.forEach((p, i) => { const t = toy(i % 2 ? C.navy : C.brick); t.position.set(p.a[0], 0.25, p.a[1]); board.add(t); players.push({ t, p, ph: i * 1.3 }); });
  const thrown = ball(board, 0.09, C.white, 0, 1, 0);

  // ───────── 고르기 · 카메라 ─────────
  let fly = null;
  const flyTo = (tgt, off, dur = 0.8) => { fly = { t: 0, dur, ft: controls.target.clone(), tt: tgt.clone(), fo: cam.position.clone().sub(controls.target), to: off.clone() }; };
  function pick(key) {
    picked = key && Z[key] ? key : null;
    Object.values(Z).forEach((o) => o.el.classList.toggle('on', o.z.key === picked));
    if (!picked) { flyTo(HOME_T, HOME_OFF); opts.onPick?.(null); return; }
    const o = Z[picked];
    flyTo(new THREE.Vector3(o.z.x, 0.6, o.z.z + 1.4), new THREE.Vector3(6.5, 8.5, 9.5));
    opts.onPick?.({ ...o.z, state: o.st });
  }
  function home() { picked = null; Object.values(Z).forEach((o) => o.el.classList.remove('on')); flyTo(HOME_T, HOME_OFF); }
  let press = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { press = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!press) return; const tap = Math.hypot(e.clientX - press.x, e.clientY - press.y) < 8 && performance.now() - press.t < 450; press = null; if (!tap) return;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam);
    const hits = ray.intersectObjects(board.children, true);
    for (const h of hits) { let o = h.object; while (o && !o.userData.zone) o = o.parent; if (o) { pick(o.userData.zone); return; } }
    pick(null);
  });

  // ───────── 공사 연출: 비계가 올라오고 먼지가 일다가, 새 공간이 통통 튀어나와요 ─────────
  const anims = [];
  function build(key) {
    const o = Z[key]; if (!o || o.st !== 'site') return Promise.resolve(false);
    return new Promise((ok) => {
      const scaf = new THREE.Group(); scaf.position.copy(o.g.position);
      for (let i = 0; i < 6; i++) { const sx = (i % 3 - 1) * o.z.w * 0.35, sz = (i < 3 ? -1 : 1) * o.z.d * 0.3; cyl(scaf, 0.05, 0.05, 2.2, 0xc9c2b2, sx, 0, sz, 6); }
      for (const y of [0.8, 1.6]) box(scaf, o.z.w * 0.8, 0.08, o.z.d * 0.7, C.wood, 0, y, 0, 0.02);
      board.add(scaf); scaf.scale.y = 0.01;
      const dust = []; for (let i = 0; i < 14; i++) { const d = ball(board, 0.25 + Math.random() * 0.25, 0xe8dcc4, o.z.x + (Math.random() - 0.5) * o.z.w, 0.3, o.z.z + (Math.random() - 0.5) * o.z.d, { op: 0.8 }); d.userData.v = [(Math.random() - 0.5) * 1.4, 0.8 + Math.random(), (Math.random() - 0.5) * 1.4]; d.visible = false; dust.push(d); }
      anims.push({ t: 0, step(dt) {
        this.t += dt; const t = this.t;
        if (t < 0.6) scaf.scale.y = Math.max(0.01, t / 0.6);
        if (t > 0.5) dust.forEach((d, i) => { if (t > 0.5 + i * 0.05) d.visible = true; if (!d.visible) return; d.position.x += d.userData.v[0] * dt; d.position.y += d.userData.v[1] * dt; d.position.z += d.userData.v[2] * dt; d.scale.multiplyScalar(1 + dt * 0.8); d.material.opacity = Math.max(0, 0.8 - (t - 0.5) * 0.55); });
        if (t > 1.2 && !this.g) { built[key] = true; this.g = makeZone(o.z); this.g.scale.setScalar(0.01); scaf.visible = false; }
        if (this.g) { const k = Math.min(1, (t - 1.2) / 0.55), s = Math.max(0.01, k) * (1 + Math.sin(k * Math.PI) * 0.22); this.g.scale.setScalar(s); }
        if (t > 2.0) { board.remove(scaf); dust.forEach((d) => board.remove(d)); if (this.g) this.g.scale.setScalar(1); ok(true); return true; }
        return false;
      } });
    });
  }

  // ───────── 크기 · 루프 ─────────
  function resize() { const w = W(), h = H(); cam.aspect = w / h; cam.fov = w / h < 1.3 ? 40 : 30; cam.updateProjectionMatrix(); renderer.setSize(w, h, false); }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null; ro?.observe(host); resize();
  const clock = new THREE.Clock(), v3 = new THREE.Vector3();
  function loop() {
    const dt = Math.min(0.05, clock.getDelta()), T = clock.elapsedTime;
    if (fly) { fly.t = Math.min(1, fly.t + dt / fly.dur); const e = fly.t * fly.t * (3 - 2 * fly.t); controls.target.lerpVectors(fly.ft, fly.tt, e); cam.position.copy(controls.target).add(v3.copy(fly.fo).lerp(fly.to, e)); if (fly.t >= 1) fly = null; }
    for (let i = anims.length - 1; i >= 0; i--) if (anims[i].step(dt)) anims.splice(i, 1);
    for (const pl of players) {
      const { t, p } = pl, u = T * 0.6 + pl.ph, { hL, hR, fL, fR } = t.userData;
      if (p.kind === 'run') { const k = (Math.sin(u) + 1) / 2; t.position.x = p.a[0] + (p.b[0] - p.a[0]) * k; t.position.z = p.a[1] + (p.b[1] - p.a[1]) * k; t.rotation.y = Math.atan2(p.b[0] - p.a[0], p.b[1] - p.a[1]) + (Math.cos(u) < 0 ? Math.PI : 0); t.position.y = 0.25 + Math.abs(Math.sin(u * 8)) * 0.12; fL.position.z = 0.05 + Math.sin(u * 8) * 0.15; fR.position.z = 0.05 - Math.sin(u * 8) * 0.15; }
      else if (p.kind === 'swing') { t.rotation.y = Math.PI; const s = Math.max(0, Math.sin(T * 2.2 + pl.ph)); hL.position.set(-0.3 + s * 0.6, 0.6 + s * 0.2, 0.2 - s * 0.2); hR.position.set(-0.15 + s * 0.6, 0.6 + s * 0.2, 0.25 - s * 0.2); }
      else if (p.kind === 'catch') { t.rotation.y = p.face; t.position.y = 0.25 + Math.abs(Math.sin(T * 1.6 + pl.ph)) * 0.04; }
    }
    { const k = (T * 0.8) % 2, f = k < 1 ? k : 2 - k; thrown.position.set(fz.x - 1.5 + 3 * f, 0.95 + Math.sin(f * Math.PI) * 1.1, fz.z + 1); }
    controls.update();
    renderer.render(scene, cam);
    const w = W(), h = H();
    for (const o of Object.values(Z)) { if (!o.el.isConnected) continue; v3.set(o.z.x, 2.6, o.z.z).project(cam); o.el.style.transform = `translate(${((v3.x * 0.5 + 0.5) * w).toFixed(1)}px, ${((-v3.y * 0.5 + 0.5) * h).toFixed(1)}px) translate(-50%, -100%)`; o.el.style.display = v3.z < 1 ? '' : 'none'; }
  }
  renderer.setAnimationLoop(loop);
  return {
    zones, state: (key) => Z[key]?.st,
    pick, build, home, resize,
    lowPower() { renderer.setPixelRatio(1); renderer.shadowMap.enabled = false; resize(); },
    dispose() { renderer.setAnimationLoop(null); ro?.disconnect(); renderer.dispose(); renderer.forceContextLoss?.(); host.innerHTML = ''; },
  };
}
