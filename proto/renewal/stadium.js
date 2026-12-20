// 시설 2.5D — 그림 배경 위를 돌아다니는 둥근 3D 캐릭터 층 (시험 화면 전용)
// 호출: proto/renewal/stadium.html → createLife(host, { onSpark, onPing })
// 반환: { setScene(spec), setNight(bool), hitAt(x, y), dispose() }
// spec = { diamond: { home, first, second, third } | null, floor: [y0, k0, y1, k1] | null, cast: [...], lines: {...} }
//   diamond: 그림 % 좌표의 네 베이스 자리 → 땅 위 자리를 다이아몬드 좌표(u: 1루 방향, v: 3루 방향, 홈=0,0 · 1루=1,0 · 2루=1,1 · 3루=0,1)로 찍어요.
//   floor: 실내처럼 베이스가 없는 그림은 바닥 높이(y %)에 따라 캐릭터 크기 k 를 정해요.
//   cast: 캐릭터 한 명({ act, at | path, field, k, look, prop, say }) 또는 묶음 연습({ drill: 'catch'|'bp'|'fungo'|'line', ... })
// 좌표: 판(844×390)에 그림이 가로로 꽉 차고 위아래는 40% 지점 기준으로 잘려요.
import * as THREE from '../../lib/three/three.module.min.js';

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
const LINES = {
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
  function stick(p, len, r, c, x, y, z, rz = 0, rx = 0) { const m = new THREE.Mesh(geo['c' + len + r] ||= new THREE.CylinderGeometry(r, r, len, 6), mat(c)); m.position.set(x, y, z); m.rotation.z = rz; m.rotation.x = rx; p.add(m); return m; }
  function block(p, w, h, d, c, x, y, z) { const m = new THREE.Mesh(geo['b' + w + h + d] ||= new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); p.add(m); return m; }

  // 둥근 장난감 캐릭터: 큰 머리, 작은 알 몸통, 떠 있는 손·발 (경기 화면과 같은 몸)
  function toy(o = {}) {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const sh = new THREE.Mesh(geo.sh ||= new THREE.CircleGeometry(0.5, 20), shadowMat); sh.scale.set(1, 0.36, 1); sh.position.set(0, 0.02, -0.6); root.add(sh);
    const head = new THREE.Group(); head.position.y = 1.05; body.add(head);
    ball(head, 0.42, o.skin || C.skin, 0, 0, 0);
    if (o.hat === 'hard') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.47, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(C.yellow)); h.position.y = 0.05; head.add(h); block(head, 1.0, 0.06, 0.9, C.yellow, 0, 0.06, 0.05); }
    else if (o.hat === 'hair') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 10, 0, Math.PI * 2, 0, Math.PI / 1.8), mat(o.hairC || 0x3a2a1a)); h.position.set(0, 0.06, -0.04); head.add(h); }
    else if (o.hat !== 'none') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(o.cap || C.brick)); h.position.y = 0.07; head.add(h); block(head, 0.5, 0.05, 0.3, o.cap || C.brick, 0, 0.07, 0.38); }
    if (o.ears) { ball(head, 0.14, o.skin, -0.3, 0.34, 0).scale.set(1, 1.3, 0.6); ball(head, 0.14, o.skin, 0.3, 0.34, 0).scale.set(1, 1.3, 0.6); }
    for (const ex of [-0.14, 0.14]) ball(head, 0.05, 0x222222, ex, 0, 0.38);
    ball(head, 0.06, 0xff9a9a, -0.24, -0.1, 0.33).scale.set(1, 0.6, 0.4); ball(head, 0.06, 0xff9a9a, 0.24, -0.1, 0.33).scale.set(1, 0.6, 0.4);
    const torso = ball(body, 0.27, o.shirt || C.white, 0, 0.48, 0); torso.scale.set(1, 1.15, 0.9);
    const hL = ball(body, 0.11, o.hand || o.shirt || C.white, -0.42, 0.55, 0.05), hR = ball(body, 0.11, o.hand || o.shirt || C.white, 0.42, 0.55, 0.05);
    const fL = ball(body, 0.12, o.shoe || C.navy, -0.15, 0.1, 0.05), fR = ball(body, 0.12, o.shoe || C.navy, 0.15, 0.1, 0.05);
    fL.scale.set(1, 0.7, 1.4); fR.scale.set(1, 0.7, 1.4);
    root.userData = { body, head, hL, hR, fL, fR, torso };
    return root;
  }
  // 손에 드는 물건
  function prop(t, kind) {
    const u = t.userData;
    if (kind === 'bar') { const g = new THREE.Group(); stick(g, 1.5, 0.035, 0x555555, 0, 0, 0, Math.PI / 2); for (const x of [-0.72, 0.72]) stick(g, 0.08, 0.2, 0x2a2a2a, x, 0, 0, Math.PI / 2); g.position.set(0, 0.6, 0.12); u.body.add(g); u.bar = g; }
    else if (kind === 'dumb') { for (const h of [u.hL, u.hR]) { const g = new THREE.Group(); stick(g, 0.28, 0.03, 0x555555, 0, 0, 0, Math.PI / 2); for (const x of [-0.14, 0.14]) ball(g, 0.08, 0x2a2a2a, x, 0, 0); h.add(g); } }
    else if (kind === 'bat') { const g = new THREE.Group(); stick(g, 0.95, 0.045, C.wood, 0, 0.45, 0); g.position.set(0.2, 0.68, 0.22); g.rotation.z = -0.5; g.rotation.x = -0.35; u.body.add(g); u.bat = g; }
    else if (kind === 'clip') block(u.body, 0.32, 0.42, 0.05, C.white, 0.4, 0.62, 0.2);
    else if (kind === 'box') block(u.body, 0.6, 0.45, 0.45, 0xc9a56b, 0, 0.95, 0.28);
    else if (kind === 'plank') block(u.body, 1.6, 0.12, 0.25, C.wood, 0, 0.95, 0.2);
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
  const P = (u, v) => { const [x, y] = H(u, v); const a = H(u + 0.05, v), b = H(u, v + 0.05); const s = (Math.hypot(a[0] - x, a[1] - y) + Math.hypot(b[0] - x, b[1] - y)) / 2 / 0.05 * SIZE / 1.5 * CF; return [x, y, Math.max(opts.minF || 0, s)]; };
  const floorK = (py) => { const f = spec.floor; if (!f) return 1; const t = Math.max(-0.4, Math.min(1.4, (py - f[0]) / (f[2] - f[0]))); return f[1] + (f[3] - f[1]) * t; };
  const I = (px, py, k) => { const [x, y] = toStage(px, py); const v = 22 * CS * (k ?? floorK(py)); return [x, y, Math.min(spec.maxS || opts.maxS || 1e9, k == null ? Math.max(opts.minS || 0, v) : v)]; };
  const pt = (a, q) => (a.field ? P(q[0], q[1]) : I(q[0], q[1], a.k));
  function put(a, p) { a.sx = p[0]; a.sy = p[1]; a.s = p[2]; a.t.position.set(p[0], -p[1], p[1]); a.t.scale.setScalar(p[2] * (1 + (a.pop > 0 ? a.pop : 0))); }
  function face(a, dx, dy) { if (Math.abs(dx) + Math.abs(dy) < 1e-3) return; a.yaw = Math.atan2(dx, dy); }
  function lookAt(a, b) { face(a, b.sx - a.sx, b.sy - a.sy); }

  function make(c) {
    const t = c.act === 'dance' ? mascot() : toy({ cap: C.brick, ...(c.look || {}) });
    if (c.prop) [].concat(c.prop).forEach((p) => prop(t, p));
    t.rotation.x = 0.32; scene.add(t);
    const a = { ...c, t, ph: Math.random() * 6, yaw: c.yaw || 0, sx: 0, sy: 0, s: 1, d: Math.random(), say: c.say || c.act };
    if (c.path) { a.pts = c.path; a.len = a.pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - a.pts[i][0], q[1] - a.pts[i][1]), 0); a.d = Math.random() * a.len; }
    if (a.at) put(a, pt(a, a.at)); else if (a.pts) put(a, pt(a, a.pts[0]));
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
  const faceFront = (y) => { const w = Math.atan2(Math.sin(y), Math.cos(y)); return Math.abs(w) > 1.75 ? Math.sign(w) * 0.6 : w; };
  function arrange(list) {
    if (!spec.indoor) return list;
    const zones = [], boxes = [], f = spec.floor || [60, 1, 92, 1];
    for (const [px, py] of spec.avoid || []) {
      zones.push(px > 70 ? [px - 14, py - 10, px + 1.5, py + 1] : [px - 1.5, py - 10, px + 14, py + 1]);   // 깃발 천
      zones.push([px - 6, py, px + 6, py + 9]);   // 깃발이 꽂힌 물건
    }
    const box = (x, y, k) => { const sz = I(x, y, k)[2], h = 1.45 * sz / STAGE.imgH * 100, w = 0.34 * sz / STAGE.w * 100; return [x - w, y - h, x + w, y]; };
    const hit = (b) => zones.some((z) => b[0] < z[2] && b[2] > z[0] && b[1] < z[3] && b[3] > z[1]) || boxes.some((z) => b[0] < z[2] && b[2] > z[0] && b[1] < z[3] && b[3] > z[1]);
    const C = []; for (const dy of [0, 4, 8, 12, 16, 20, 24]) for (const dx of [0, -6, 6, -12, 12, -18, 18, -26, 26, -34, 34]) C.push([dx, dy]);
    C.sort((p, q) => Math.abs(p[0]) * 1.1 + p[1] - (Math.abs(q[0]) * 1.1 + q[1]));
    const fit = (q, k) => { for (const [dx, dy] of C) { const x = Math.max(6, Math.min(94, q[0] + dx)), y = Math.max(f[0] - 6, Math.min(90, q[1] + dy)), b = box(x, y, k); if (!hit(b)) { boxes.push(b); return [x, y]; } } boxes.push(box(q[0], q[1], k)); return q; };
    return list.map((c) => {
      if (c.field || c.fixed) { if (c.at) boxes.push(box(c.at[0], c.at[1], c.k)); return c; }
      if (c.drill === 'catch') return { ...c, a: fit(c.a, c.k), b: fit(c.b, c.k) };
      if (c.at) return { ...c, at: fit(c.at, c.k) };
      if (c.path) {   // 걷는 사람: 지나가는 길이 깃발·물건을 가리면 길을 앞쪽(아래)으로 내려요
        const pts = []; c.path.forEach((q, i) => { pts.push(q); const n = c.path[i + 1]; if (n) pts.push([(q[0] + n[0]) / 2, (q[1] + n[1]) / 2]); });
        for (const dy of [0, 4, 8, 12, 16]) { if (pts.every(([x, y]) => y + dy <= 91) && !pts.some(([x, y]) => { const b = box(x, y + dy, c.k); return zones.some((z) => b[0] < z[2] && b[2] > z[0] && b[1] < z[3] && b[3] > z[1]); })) return dy ? { ...c, path: c.path.map(([x, y]) => [x, y + dy]) } : c; }
      }
      return c;
    });
  }
  function spawn() {
    actors.splice(0).forEach((a) => scene.remove(a.t)); drills.splice(0).forEach((d) => d.balls.forEach((b) => scene.remove(b)));
    H = spec.diamond ? homography([[0, 0], [1, 0], [1, 1], [0, 1]], [spec.diamond.home, spec.diamond.first, spec.diamond.second, spec.diamond.third].map(([x, y]) => toStage(x, y))) : null;
    for (const c of arrange((spec.cast || []).slice(0, spec.maxCast || opts.maxCast || 99))) {
      if (!c.drill) { make(c); continue; }
      const f = !!c.field, base = { field: f, k: c.k };
      if (c.drill === 'catch') {
        const med = c.ball === 'med';
        const A = make({ ...base, act: med ? 'medball' : 'catch', at: c.a, look: c.look, prop: med ? null : 'mitt' }), B = make({ ...base, act: med ? 'medball' : 'catch', at: c.b, look: c.look, prop: med ? null : 'mitt' });
        drills.push({ kind: 'catch', A, B, med, t: Math.random() * 2, balls: [newBall(med ? 0x8a4a2a : C.white)] });
      } else if (c.drill === 'bp') {
        const look = c.look || {};
        const pit = make({ ...base, act: 'pitch', at: [0.47, 0.47], look }), bat = make({ ...base, act: 'bat', at: [-0.035, 0.035], look: { ...look, cap: C.navy }, prop: 'bat' });
        const cat = make({ ...base, act: 'catcher', at: [-0.08, -0.08], look: { ...look, cap: C.navy }, prop: 'mitt' });
        const ofs = (c.of || [[1.75, 1.15], [1.15, 1.75]]).map((q) => make({ ...base, act: 'field', at: q, look, prop: 'mitt' }));
        drills.push({ kind: 'bp', pit, bat, cat, ofs, t: Math.random() * 3, tgt: [1.6, 1.6], balls: [newBall()] });
      } else if (c.drill === 'fungo') {
        const look = c.look || {};
        const coach = make({ ...base, act: 'fungo', at: [0.06, -0.1], look: { ...look, cap: C.navy, shirt: C.navy }, prop: 'bat' });
        const fs = (c.pos || [[0.55, 1.12], [1.12, 0.55], [0.1, 0.92]]).map((q) => make({ ...base, act: 'field', at: q, look, prop: 'mitt' }));
        const fb = make({ ...base, act: 'field', at: [1.0, 0.1], look, prop: 'mitt' });
        drills.push({ kind: 'fungo', coach, fs, fb, t: Math.random() * 3, i: 0, balls: [newBall()] });
      } else if (c.drill === 'line') {
        const n = Math.min(c.n || 4, opts.lineMax || 99); const L = c.path.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - c.path[i][0], q[1] - c.path[i][1]), 0);
        const d0 = Math.random() * L;
        for (let i = 0; i < n; i++) { const a = make({ ...base, act: 'run', path: c.path, loop: c.loop !== false, speed: c.speed || (f ? 0.2 : 3), look: c.look }); a.d = d0 - i * (c.gap || (f ? 0.12 : 2.2)); }
      }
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

  function step(dt, T) {
    for (const a of actors) {
      const u = a.t.userData, t = T + a.ph;
      if (a.pop > 0) a.pop -= dt;
      u.body.rotation.z = 0; u.body.rotation.x = 0;
      switch (a.act) {
        case 'run': case 'walk': case 'carry': case 'rake': case 'vendor': case 'cat': {
          a.d += dt * (a.speed || (a.field ? 0.05 : 2.5)); const ox = a.sx, oy = a.sy; put(a, pt(a, along(a, a.d))); face(a, a.sx - ox, a.sy - oy);
          walkPose(a, t, a.act === 'run' ? 1.4 : 0.6);
          if (a.act === 'carry' || a.act === 'vendor') u.hL.position.y = u.hR.position.y = a.act === 'vendor' ? 1.2 : 0.95;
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
      u.body.rotation.y = spec.indoor ? faceFront(a.yaw) : a.yaw;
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
    return { role: best.act, line: pool[(Math.random() * pool.length) | 0], x: best.sx, y: best.sy - best.s * 1.7 };
  }

  let raf = 0, last = performance.now(), T = 0, alive = true;
  function loop(now) { if (!alive) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt; step(dt, T); renderer.render(scene, cam); raf = requestAnimationFrame(loop); }
  raf = requestAnimationFrame(loop);
  return {
    hitAt,
    setScene(s) { spec = s || { cast: [] }; spawn(); },
    setNight(b) { night = !!b; applyLight(); },
    get count() { return actors.length; },
    dispose() { alive = false; cancelAnimationFrame(raf); renderer.dispose(); renderer.domElement.remove(); },
  };
}
