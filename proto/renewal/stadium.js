// 홈 구장 2.5D — 그림 배경 위를 돌아다니는 둥근 3D 캐릭터 층 (시험 화면 전용)
// 호출: proto/renewal/stadium.html → createLife(host, { lv, night, onSpark })
// 반환: { hitAt(x, y), setLevel(lv), setNight(bool), setBuild(bool, 그림 단계), dispose() }
// 좌표: 그림(16:9) 위의 % 자리. 판(844×390)에 그림이 가로로 꽉 차고 위아래는 40% 지점 기준으로 잘려요.
// 땅 위 자리는 다이아몬드 좌표(u: 1루 방향, v: 3루 방향, 홈=0,0 · 1루=1,0 · 2루=1,1 · 3루=0,1)를 그림의 네 베이스 자리로 옮겨서 찍어요.
import * as THREE from '../../lib/three/three.module.min.js';

export const STAGE = { w: 844, h: 390, imgH: 844 * 9 / 16 };
STAGE.top = -(STAGE.imgH - STAGE.h) * 0.4;
export const toStage = (px, py) => [px / 100 * STAGE.w, py / 100 * STAGE.imgH + STAGE.top];

// 그림마다 잰 네 베이스 자리 (그림 % 좌표)
const DIAMOND = {
  near: { home: [50, 73.1], first: [76.4, 53.2], second: [50, 45.4], third: [23.5, 53.2] }, // 1~3단계
  big: { home: [50, 79.8], first: [72.3, 61.7], second: [50, 53.5], third: [27.7, 61.7] },  // 4~5단계
};
const geomOf = (lv) => (lv >= 4 ? DIAMOND.big : DIAMOND.near);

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

const C = { brick: 0xb2423f, navy: 0x24345c, white: 0xf7f3ea, skin: 0xffd9b8, pink: 0xf4a6c0, gold: 0xf2c14e, yellow: 0xffc928, orange: 0xff8a2a, green: 0x3f8e4f, gray: 0x8d93a0, wood: 0xa8743f };
const FAN_SHIRTS = [C.brick, C.pink, C.white, C.navy, C.gold, C.brick, C.pink];

// 단계별 등장인물. 땅(field) 자리는 다이아몬드 좌표, 관중석(img) 자리는 그림 % 좌표
const CAST = {
  1: {
    field: [
      { role: 'catch', a: [-0.12, 0.42], b: [-0.12, 0.86], cap: C.brick },
      { role: 'run', speed: 0.22, cap: C.navy },
      { role: 'rake', a: [0.35, 0.62], b: [0.62, 0.35], cap: C.green },
      { role: 'kid', area: [[1.1, 1.45], [1.1, 1.45]], cap: C.orange },
    ],
    img: [{ role: 'fan', at: [9, 63], s: 0.95 }, { role: 'fan', at: [14, 68], s: 1 }],
    cat: [[80, 86], [96, 82]],
  },
  2: {
    field: [
      { role: 'catch', a: [-0.12, 0.42], b: [-0.12, 0.86], cap: C.brick },
      { role: 'catch', a: [0.42, -0.12], b: [0.86, -0.12], cap: C.brick },
      { role: 'run', speed: 0.24, cap: C.navy },
      { role: 'rake', a: [0.35, 0.62], b: [0.62, 0.35], cap: C.green },
      { role: 'coach', at: [-0.2, 0.18], cap: C.navy },
    ],
    img: [{ role: 'fan', at: [7, 55], s: 0.8 }, { role: 'fan', at: [11, 60], s: 0.85 }, { role: 'fan', at: [15, 64], s: 0.9 }, { role: 'fan', at: [90, 61], s: 0.85 }, { role: 'fan', at: [95, 57], s: 0.8 }],
  },
  3: {
    field: [
      { role: 'catch', a: [-0.12, 0.42], b: [-0.12, 0.86], cap: C.brick },
      { role: 'catch', a: [0.42, -0.12], b: [0.86, -0.12], cap: C.brick },
      { role: 'run', speed: 0.26, cap: C.navy },
      { role: 'rake', a: [0.35, 0.62], b: [0.62, 0.35], cap: C.green },
      { role: 'coach', at: [-0.2, 0.18], cap: C.navy },
      { role: 'mascot', at: [0.55, -0.22] },
    ],
    img: [{ role: 'fan', at: [6, 49], s: 0.7 }, { role: 'fan', at: [10, 54], s: 0.75 }, { role: 'fan', at: [4, 56], s: 0.75 }, { role: 'fan', at: [13, 59], s: 0.8 }, { role: 'fan', at: [92, 54], s: 0.75 }, { role: 'fan', at: [96, 50], s: 0.7 }, { role: 'fan', at: [88, 58], s: 0.8 },
      { role: 'vendor', a: [4, 62], b: [16, 70], s: 0.85 }],
  },
  4: {
    field: [
      { role: 'catch', a: [-0.1, 0.42], b: [-0.1, 0.86], cap: C.brick },
      { role: 'catch', a: [0.42, -0.1], b: [0.86, -0.1], cap: C.brick },
      { role: 'run', speed: 0.26, cap: C.navy },
      { role: 'rake', a: [0.35, 0.62], b: [0.62, 0.35], cap: C.green },
      { role: 'coach', at: [-0.18, 0.2], cap: C.navy },
      { role: 'mascot', at: [0.6, -0.2] },
    ],
    img: [[4, 62], [8, 68], [12, 74], [5, 75], [9, 81], [3, 69], [93, 62], [96, 69], [89, 74], [94, 77], [91, 68]].map((at) => ({ role: 'fan', at, s: 0.7 + (at[1] - 60) / 60 }))
      .concat([{ role: 'vendor', a: [3, 72], b: [13, 82], s: 0.95 }, { role: 'vendor', a: [97, 66], b: [88, 79], s: 0.9 }]),
  },
};
CAST[5] = CAST[4];
const LINES = {
  catch: ['어깨 좀 풀어볼까!', '나이스 볼~!', '오늘 공 잘 오는데?'],
  run: ['한 바퀴 더!', '헉헉… 주루는 기본이죠', '도루 연습 중이에요!'],
  rake: ['흙 고르는 게 제 일이에요', '오늘도 그라운드 반짝반짝!', '물웅덩이는 제가 막아요'],
  kid: ['형들 공 주워드려요!', '나도 커서 매화 선수 할래!'],
  coach: ['자세가 좋아졌어', '오늘 연습은 여기까지!', '구장이 좋아지니 선수들 눈빛이 달라'],
  fan: ['매화 화이팅!!', '오늘 이길 것 같아요!', '자리 넓어져서 좋네요', '응원가 불러요~'],
  vendor: ['시원한 음료 있어요~', '치킨 한 마리요? 바로 갑니다!', '오늘 매점 장사 잘 돼요'],
  mascot: ['매화봉이 왔어요!', '같이 춤춰요~', '홈런 나오면 덤블링!'],
  worker: ['안전모 꼭 쓰세요!', '여기는 공사 중이에요', '곧 관중석 올라가요', '쾅쾅! 거의 다 됐어요'],
  cat: ['냐아~', '(꼬리를 살랑살랑)'],
};

export function createLife(host, opts = {}) {
  let lv = opts.lv || 1, night = !!opts.night, building = false;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2.5, (devicePixelRatio || 1) * (opts.scale || 1)));
  renderer.setClearColor(0x000000, 0);
  renderer.setSize(STAGE.w, STAGE.h, false);
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(0, STAGE.w, 0, -STAGE.h, -3000, 3000);
  cam.position.z = 1500;
  const hemi = new THREE.HemisphereLight(0xfff3e0, 0x6b5a48, 1.35); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-0.6, 0.9, 1); scene.add(sun);
  const geo = {}, mats = {};
  const mat = (c) => mats[c] ||= new THREE.MeshLambertMaterial({ color: c });
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false });
  function ball(p, r, c, x, y, z) { const m = new THREE.Mesh(geo['s' + r] ||= new THREE.SphereGeometry(r, 16, 12), mat(c)); m.position.set(x, y, z); p.add(m); return m; }
  function stick(p, len, r, c, x, y, z, rz = 0) { const m = new THREE.Mesh(geo['c' + len + r] ||= new THREE.CylinderGeometry(r, r, len, 6), mat(c)); m.position.set(x, y, z); m.rotation.z = rz; p.add(m); return m; }
  function block(p, w, h, d, c, x, y, z) { const m = new THREE.Mesh(geo['b' + w + h + d] ||= new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); p.add(m); return m; }

  // 둥근 장난감 캐릭터: 큰 머리, 작은 알 몸통, 떠 있는 손·발 (경기 화면과 같은 몸)
  function toy(o = {}) {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const sh = new THREE.Mesh(geo.sh ||= new THREE.CircleGeometry(0.5, 20), shadowMat); sh.scale.set(1, 0.36, 1); sh.position.set(0, 0.02, -0.6); root.add(sh);
    const head = new THREE.Group(); head.position.y = 1.05; body.add(head);
    ball(head, 0.42, o.skin || C.skin, 0, 0, 0);
    if (o.hat === 'hard') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.47, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(C.yellow)); h.position.y = 0.05; head.add(h); block(head, 1.0, 0.06, 0.9, C.yellow, 0, 0.06, 0.05); }
    else if (o.hat !== 'none') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(o.cap || C.brick)); h.position.y = 0.07; head.add(h); block(head, 0.5, 0.05, 0.3, o.cap || C.brick, 0, 0.07, 0.38); }
    if (o.ears) { ball(head, 0.14, o.skin, -0.3, 0.34, 0).scale.set(1, 1.3, 0.6); ball(head, 0.14, o.skin, 0.3, 0.34, 0).scale.set(1, 1.3, 0.6); }
    for (const ex of [-0.14, 0.14]) ball(head, 0.05, 0x222222, ex, 0, 0.38);
    ball(head, 0.06, 0xff9a9a, -0.24, -0.1, 0.33).scale.set(1, 0.6, 0.4); ball(head, 0.06, 0xff9a9a, 0.24, -0.1, 0.33).scale.set(1, 0.6, 0.4);
    const torso = ball(body, 0.27, o.shirt || C.white, 0, 0.48, 0); torso.scale.set(1, 1.15, 0.9);
    const hL = ball(body, 0.11, o.hand || o.shirt || C.white, -0.42, 0.55, 0.05), hR = ball(body, 0.11, o.hand || o.shirt || C.white, 0.42, 0.55, 0.05);
    const fL = ball(body, 0.12, o.shoe || C.navy, -0.15, 0.1, 0.05), fR = ball(body, 0.12, o.shoe || C.navy, 0.15, 0.1, 0.05);
    fL.scale.set(1, 0.7, 1.4); fR.scale.set(1, 0.7, 1.4);
    root.userData = { body, head, hL, hR, fL, fR };
    return root;
  }
  function mascot() {
    const t = toy({ skin: C.pink, hat: 'none', shirt: C.white, hand: C.pink, shoe: C.brick });
    const { head } = t.userData;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ball(head, 0.17, 0xffd0e0, Math.cos(a) * 0.3, 0.36, Math.sin(a) * 0.3).scale.set(1, 0.5, 1); }
    ball(head, 0.09, C.gold, 0, 0.44, 0);
    return t;
  }

  const actors = [], thrown = [];
  let H;
  const SIZE = 0.145; // 다이아몬드 한 변 대비 캐릭터 키
  function scaleAt(u, v) { const a = H(u, v), b = H(u + 0.05, v), c = H(u, v + 0.05); return (Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - a[0], c[1] - a[1])) / 2 / 0.05 * SIZE / 1.5; }
  function placeField(a, u, v) { const [x, y] = H(u, v); const s = scaleAt(u, v); a.t.position.set(x, -y, y); a.t.scale.setScalar(s * (1 + (a.pop > 0 ? a.pop : 0))); a.sx = x; a.sy = y; a.s = s; }
  function placeImg(a, px, py, k) { const [x, y] = toStage(px, py); const s = 22 * k; a.t.position.set(x, -y, y); a.t.scale.setScalar(s * (1 + (a.pop > 0 ? a.pop : 0))); a.sx = x; a.sy = y; a.s = s; }
  function face(a, dx, dy) { if (Math.abs(dx) + Math.abs(dy) < 1e-4) return; a.yaw = Math.atan2(dx, dy); }
  const BASES = [[0, 0], [1, 0], [1, 1], [0, 1]];
  function add(role, t, extra = {}) { t.rotation.x = 0.32; scene.add(t); const a = { role, t, ph: Math.random() * 6, yaw: 0, sx: 0, sy: 0, s: 1, ...extra }; actors.push(a); return a; }

  function spawn() {
    actors.splice(0).forEach((a) => scene.remove(a.t)); thrown.splice(0).forEach((b) => scene.remove(b.m));
    H = homography([[0, 0], [1, 0], [1, 1], [0, 1]], [geomOf(lv).home, geomOf(lv).first, geomOf(lv).second, geomOf(lv).third].map(([x, y]) => toStage(x, y)));
    if (building) {
      // 공사 중: 안전모 인부들이 자재를 나르고 망치질
      const spots = [[[-0.25, 0.3], [-0.25, 1.0]], [[0.3, -0.25], [1.0, -0.25]], [[0.2, 0.2], [0.75, 0.75]], [[1.2, 0.3], [0.6, 1.25]], [[0.55, 0.05], [0.55, 0.05]]];
      spots.forEach(([a, b], i) => {
        const t = toy({ hat: 'hard', shirt: C.orange, hand: C.white, shoe: 0x5a4636 });
        const k = i === 4 ? 'hammer' : i % 2 ? 'carry2' : 'carry';
        if (k === 'carry') block(t.userData.body, 1.6, 0.12, 0.25, C.wood, 0, 0.95, 0.2);
        else if (k === 'carry2') block(t.userData.body, 0.6, 0.45, 0.45, 0xc9a56b, 0, 0.95, 0.2);
        else stick(t.userData.body, 0.5, 0.05, C.gray, 0.5, 0.75, 0.1, 0.6);
        add('worker', t, { a, b, k, speed: 0.1 + i * 0.02, d: Math.random() });
      });
      const boss = toy({ hat: 'hard', shirt: C.yellow, shoe: 0x5a4636 }); block(boss.userData.body, 0.35, 0.45, 0.06, C.white, 0.42, 0.6, 0.15); add('worker', boss, { at: [-0.3, -0.05], k: 'boss' });
      return;
    }
    const cast = CAST[lv] || CAST[1];
    for (const c of cast.field) {
      if (c.role === 'catch') {
        const A = add('catch', toy({ cap: c.cap, hand: 0x8a5a3a })), B = add('catch', toy({ cap: c.cap, hand: 0x8a5a3a }));
        A.at = c.a; B.at = c.b; A.mate = B; B.mate = A;
        const m = ball(scene, 1, C.white, 0, 0, 0); thrown.push({ m, A, B, t: Math.random() * 2 });
      } else if (c.role === 'run') add('run', toy({ cap: c.cap }), { d: Math.random() * 4, speed: c.speed });
      else if (c.role === 'rake') { const t = toy({ cap: c.cap, shirt: 0x7aa36b }); stick(t.userData.body, 1.3, 0.04, C.wood, 0.5, 0.7, 0.2, 0.5); block(t.userData.body, 0.5, 0.08, 0.1, C.gray, 0.82, 0.12, 0.25); add('rake', t, { a: c.a, b: c.b, d: Math.random() }); }
      else if (c.role === 'kid') add('kid', toy({ cap: c.cap, shirt: 0x7cc0e8 }), { area: c.area, tgt: null, at: [1.3, 1.3], wait: 0 });
      else if (c.role === 'coach') { const t = toy({ cap: c.cap, shirt: C.navy, hand: C.navy }); block(t.userData.body, 0.32, 0.42, 0.05, C.white, 0.4, 0.62, 0.2); add('coach', t, { at: c.at }); }
      else if (c.role === 'mascot') add('mascot', mascot(), { at: c.at });
    }
    for (const c of cast.img || []) {
      if (c.role === 'fan') { const sh = FAN_SHIRTS[(Math.random() * FAN_SHIRTS.length) | 0]; const t = toy({ cap: Math.random() < 0.6 ? C.brick : C.navy, shirt: sh, hat: Math.random() < 0.3 ? 'none' : 'cap', hand: C.skin }); add('fan', t, { at: c.at, k: c.s }); }
      else if (c.role === 'vendor') { const t = toy({ cap: C.orange, shirt: C.orange }); block(t.userData.head, 0.9, 0.3, 0.6, 0xf3e6c8, 0, 0.62, 0); add('vendor', t, { a: c.a, b: c.b, k: c.s, d: Math.random() }); }
    }
    if (cast.cat) { const t = toy({ skin: 0xf2a35e, hat: 'none', shirt: 0xf2a35e, hand: 0xf2a35e, shoe: 0xf2a35e, ears: true }); add('cat', t, { a: cast.cat[0], b: cast.cat[1], k: 0.7, d: 0 }); }
  }

  // ───────── 움직임 ─────────
  const lerp = (a, b, t) => a + (b - a) * t;
  function walkPose(a, t, sp = 1) {
    const { body, hL, hR, fL, fR } = a.t.userData; const s = Math.sin(t * 9 * sp);
    body.position.y = Math.abs(s) * 0.12; fL.position.z = 0.05 + s * 0.18; fR.position.z = 0.05 - s * 0.18; hL.position.z = 0.05 - s * 0.15; hR.position.z = 0.05 + s * 0.15;
  }
  function idlePose(a, t) { const { body, fL, fR } = a.t.userData; body.position.y = Math.sin(t * 2 + a.ph) * 0.03; fL.position.z = fR.position.z = 0.05; }
  function step(dt, T) {
    for (const a of actors) {
      const u = a.t.userData; const t = T + a.ph;
      if (a.pop > 0) a.pop -= dt;
      if (a.role === 'catch') { placeField(a, ...a.at); const m = a.mate; face(a, m.sx - a.sx, m.sy - a.sy); idlePose(a, t); }
      else if (a.role === 'run') {
        a.d = (a.d + dt * a.speed) % 4; const i = Math.floor(a.d), f = a.d - i, p = BASES[i], q = BASES[(i + 1) % 4];
        const ox = a.sx, oy = a.sy; placeField(a, lerp(p[0], q[0], f) * 1.03, lerp(p[1], q[1], f) * 1.03);
        face(a, a.sx - ox, a.sy - oy); walkPose(a, t, 1.4);
      } else if (a.role === 'rake' || a.role === 'cat') {
        a.d += dt * (a.role === 'cat' ? 0.05 : 0.06); const k = (Math.sin(a.d * Math.PI) + 1) / 2; const ox = a.sx, oy = a.sy;
        if (a.role === 'cat') placeImg(a, lerp(a.a[0], a.b[0], k), lerp(a.a[1], a.b[1], k), a.k); else placeField(a, lerp(a.a[0], a.b[0], k), lerp(a.a[1], a.b[1], k));
        face(a, a.sx - ox, a.sy - oy); walkPose(a, t, 0.5);
        if (a.role === 'rake') u.hR.position.z = 0.25 + Math.sin(t * 4) * 0.15;
      } else if (a.role === 'kid') {
        if (!a.tgt) { a.wait -= dt; idlePose(a, t); placeField(a, ...a.at); if (a.wait <= 0) a.tgt = [lerp(...a.area[0], Math.random()), lerp(...a.area[1], Math.random())]; }
        else { const dx = a.tgt[0] - a.at[0], dy = a.tgt[1] - a.at[1], dd = Math.hypot(dx, dy); if (dd < 0.01) { a.tgt = null; a.wait = 1 + Math.random() * 2; } else { const sp = Math.min(dd, dt * 0.12); a.at = [a.at[0] + dx / dd * sp, a.at[1] + dy / dd * sp]; const ox = a.sx, oy = a.sy; placeField(a, ...a.at); face(a, a.sx - ox, a.sy - oy); walkPose(a, t, 1.2); } }
      } else if (a.role === 'coach') { placeField(a, ...a.at); a.yaw = Math.sin(t * 0.4) * 0.8; idlePose(a, t); u.hR.position.y = 0.6 + Math.max(0, Math.sin(t * 1.3)) * 0.25; }
      else if (a.role === 'mascot') { placeField(a, ...a.at); const j = Math.abs(Math.sin(t * 3.2)); u.body.position.y = j * 0.45; a.yaw = Math.sin(t * 1.6) * 1.2; u.hL.position.y = 0.55 + j * 0.5; u.hR.position.y = 0.55 + (1 - j) * 0.5; }
      else if (a.role === 'fan') {
        placeImg(a, a.at[0], a.at[1], a.k); a.yaw = 0;
        const cheer = (Math.sin(T * 0.7 + a.at[0] * 0.08) > 0.6) || a.boost > 0; if (a.boost > 0) a.boost -= dt;
        u.body.position.y = cheer ? Math.abs(Math.sin(t * 7)) * 0.25 : Math.sin(t * 2) * 0.03;
        u.hL.position.y = cheer ? 1.0 + Math.sin(t * 9) * 0.15 : 0.55; u.hR.position.y = cheer ? 1.0 + Math.cos(t * 9) * 0.15 : 0.55;
      } else if (a.role === 'vendor') { a.d += dt * 0.05; const k = (Math.sin(a.d * Math.PI) + 1) / 2; const ox = a.sx, oy = a.sy; placeImg(a, lerp(a.a[0], a.b[0], k), lerp(a.a[1], a.b[1], k), a.k); face(a, a.sx - ox, a.sy - oy); walkPose(a, t, 0.6); u.hL.position.y = u.hR.position.y = 1.2; }
      else if (a.role === 'worker') {
        if (a.k === 'boss') { placeField(a, ...a.at); a.yaw = Math.sin(t * 0.5) * 0.9; idlePose(a, t); }
        else if (a.k === 'hammer') { placeField(a, ...a.a); a.yaw = 0.7; idlePose(a, t); const h = Math.sin(t * 8); u.hR.position.y = 0.75 + h * 0.25; if (h > 0.96 && !a.hit) { a.hit = 1; opts.onSpark?.(a.sx + a.s * 0.45, a.sy - a.s * 0.35); } if (h < 0) a.hit = 0; }
        else { a.d += dt * a.speed; const k = (Math.sin(a.d * Math.PI) + 1) / 2; const ox = a.sx, oy = a.sy; placeField(a, lerp(a.a[0], a.b[0], k), lerp(a.a[1], a.b[1], k)); face(a, a.sx - ox, a.sy - oy); walkPose(a, t, 0.8); u.hL.position.y = u.hR.position.y = 0.95; }
      }
      u.body.rotation.y = a.yaw;
    }
    for (const b of thrown) {
      b.t += dt * 0.55; if (b.t > 2) b.t -= 2; const go = b.t < 1, f = go ? b.t : b.t - 1; const P = go ? b.A : b.B, Q = go ? b.B : b.A;
      const x = lerp(P.sx, Q.sx, f), y = lerp(P.sy - P.s * 0.9, Q.sy - Q.s * 0.9, f) - Math.sin(f * Math.PI) * 30;
      b.m.position.set(x, -y, Math.max(P.sy, Q.sy) + 30); b.m.scale.setScalar(Math.max(2, P.s * 0.1));
      P.t.userData.hR.position.y = 0.55 + (f < 0.15 ? (0.15 - f) * 4 : 0); Q.t.userData.hL.position.y = 0.55 + (f > 0.8 ? (f - 0.8) * 2.5 : 0);
    }
  }

  // ───────── 낮·밤 ─────────
  function applyLight() {
    if (night) { hemi.color.set(0xb8c4ff); hemi.groundColor.set(0x2a2440); hemi.intensity = 1.0; sun.color.set(0xffe2b0); sun.intensity = 1.3; sun.position.set(0.2, 1, 0.9); }
    else { hemi.color.set(0xfff3e0); hemi.groundColor.set(0x6b5a48); hemi.intensity = 1.35; sun.color.set(0xffffff); sun.intensity = 1.6; sun.position.set(-0.6, 0.9, 1); }
  }
  applyLight(); spawn();

  // 판 좌표(x, y)에서 가장 가까운 캐릭터를 찾아 통 튀게 하고, 할 말을 돌려줘요
  function hitAt(sx, sy) {
    let best = null, bd = 1e9;
    for (const a of actors) { const d = Math.hypot(sx - a.sx, sy - (a.sy - a.s * 0.7)); if (d < Math.max(18, a.s * 0.95) && d < bd) { bd = d; best = a; } }
    if (!best) return null;
    best.pop = 0.3; if (best.role === 'fan') best.boost = 2.5;
    const pool = LINES[best.role] || ['…'];
    return { role: best.role, line: pool[(Math.random() * pool.length) | 0], x: best.sx, y: best.sy - best.s * 1.7 };
  }

  let raf = 0, last = performance.now(), T = 0, alive = true;
  function loop(now) { if (!alive) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt; step(dt, T); renderer.render(scene, cam); raf = requestAnimationFrame(loop); }
  raf = requestAnimationFrame(loop);
  return {
    hitAt,
    setLevel(n) { lv = n; spawn(); },
    setNight(b) { night = !!b; applyLight(); },
    setBuild(b, n) { building = !!b; if (n) lv = n; spawn(); },
    get count() { return actors.length; },
    dispose() { alive = false; cancelAnimationFrame(raf); renderer.dispose(); renderer.domElement.remove(); },
  };
}
