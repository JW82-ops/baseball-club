// 탐험형 월드 1단계: 우리 섬 바다 건너 상대 구단들의 도시 섬
// island.js가 불러요 — createRivals({ THREE, Builder, C, scene, center, teams, right, fwd })
// teams = [{ id, short, icon, color, color2, rank, theme, opp }]
// 반환: { items, groups, update(t), setTeams(teams), dispose() }

const THEMES = { beaver: 'port', owl: 'fortress', wolf: 'snow', rocket: 'science', fox: 'maple', phoenix: 'heat', whale: 'harbor', bunny: 'blossom', tanger: 'jeju' };
export const RIVAL_S = 3.4;               // 섬 확대 배율 (지역 좌표 × S = 월드 좌표)
export const RING = { rh: 96, rv: 140 }; // 연고지 좌표를 모를 때 쓰는 타원 배치 (화면 가로·세로 반지름)
// 연고 도시 위치 (경도, 위도) — 섬을 대한민국 지도 모양으로 놓아요
const CITY_LL = {
  서울: [126.98, 37.57], 인천: [126.62, 37.46], 수원: [127.02, 37.26], 춘천: [127.73, 37.88], 청주: [127.49, 36.64], 대전: [127.38, 36.35],
  전주: [127.15, 35.82], 광주: [126.85, 35.16], 대구: [128.6, 35.87], 포항: [129.37, 36.03], 울산: [129.31, 35.54], 부산: [129.07, 35.18], 창원: [128.62, 35.24], 제주: [126.53, 33.5],
};
const GEO_K = 60; // 위도 1도 = 60칸 (경도는 ×0.81)
export const ISLAND_R = 6.4 * RIVAL_S;

// 계절(0 봄 · 1 여름 · 2 가을 · 3 겨울)에 따라 잔디·나무 색이 바뀌고 겨울엔 눈이 덮여요
const SEASON_GRASS = [[0x86cc60, 0x7cc35c], [0x7cc35c, 0x72b955], [0xb3b05a, 0xa6a24f], [0xeef3f6, 0xdfe8ee]];
const AUTUMN = [0xe8873a, 0xd4542f, 0xf2c14e];
export function createRivals({ THREE, Builder, C, scene, center, teams, right, fwd, home, obstacles = [], season = 1 }) {
  let seed = 4242;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[(rnd() * a.length) | 0];
  const jit = (a) => (rnd() - 0.5) * a;
  const hex = (s) => parseInt(String(s || '#1d2b53').replace('#', ''), 16);
  const flags = [], boats = [], items = [], groups = [], mats = [];
  let ferries = [];

  // 나무 색: 겨울엔 눈 덮인 잎, 가을엔 단풍, 봄엔 초록 나무에 벚꽃이 섞여요 (원래 테마 색은 그 계절에만 덮어써요)
  const leafOf = (c, k) => (season === 3 ? (k ? 0xe8f1f5 : 0xdfe9ee) : season === 2 && (c === C.leaf || c === C.leaf2 || c === 0x2f6b3c || c === 0x2f8a3c || c === 0x7fa05a) ? AUTUMN[(k + ((c >> 4) & 3)) % 3] : season === 0 && c === C.leaf ? 0xffb7d5 : c);
  function tree(b, x, z, leaf, leaf2, s = 1) { leaf = leafOf(leaf, 0); leaf2 = leafOf(leaf2, 1); b.box(x, 0.2, z, 0.4, 0.9 * s, 0.4, C.trunk); b.box(x, 0.2 + 0.9 * s, z, 1.4 * s, 1.1 * s, 1.4 * s, leaf); b.box(x + 0.15, 0.2 + 1.9 * s, z, 0.8 * s, 0.7 * s, 0.8 * s, leaf2); }

  function island(t) {
    seed = [...t.id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 7);
    const b = Builder(), c1 = hex(t.color), c2 = hex(t.color2), th = t.theme || THEMES[t.id] || 'metro';
    const snow = th === 'snow' || season === 3;
    const [g1, g2] = snow ? SEASON_GRASS[3] : SEASON_GRASS[season] || SEASON_GRASS[1];
    // 섬 바닥: 모래 테두리 + 잔디
    for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) {
      const d = Math.hypot(x, z) + Math.sin(x * 1.7 + z) * 0.25;
      if (d > 6.4) continue;
      if (d > 5.3) b.box(x, -0.9, z, 1, 0.9, 1, ((x * 3 + z) & 1) ? C.sand : 0xe3d29c);
      else b.box(x, -0.9, z, 1, 1.1, 1, ((x + z) & 1) ? g1 : g2);
    }
    // 구장: 잔디 · 내야 흙 · 2층 관중석
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.hypot(x, z) < 2.6) b.box(x, 0.2, z, 1, 0.1, 1, (x + z) & 1 ? C.field1 : C.field2);
    b.box(0, 0.3, 1.1, 1.3, 0.05, 1.3, C.dirt);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      if (Math.sin(a) > 0.82) continue; // 홈플레이트 뒤 입구
      const x = Math.cos(a) * 3.2, z = Math.sin(a) * 3.2, x2 = Math.cos(a) * 3.9, z2 = Math.sin(a) * 3.9;
      b.box(x, 0.2, z, 1.05, 0.9, 1.05, c1); b.box(x, 1.1, z, 1.05, 0.2, 1.05, c2);
      b.box(x2, 0.2, z2, 1, 1.7, 1, c1); b.box(x2, 1.9, z2, 1, 0.25, 1, c2);
    }
    for (const [x, z] of [[-3.3, -3.3], [3.3, -3.3], [-3.6, 2.6], [3.6, 2.6]]) { b.box(x, 0.2, z, 0.2, 3.6, 0.2, C.gray); b.lamp(x, 3.8, z, 0.8, 0.45, 0.8); }
    // 전광판
    b.box(0, 0.2, -4.4, 2.6, 2.4, 0.4, C.dark); b.lamp(0, 1.2, -4.18, 2.1, 1, 0.05);
    if (season === 3) { b.box(0, 2.6, -4.4, 2.7, 0.2, 0.5, C.white); for (let i = 0; i < 20; i += 2) { const a = (i / 20) * Math.PI * 2; if (Math.sin(a) > 0.82) continue; b.box(Math.cos(a) * 3.9, 2.15, Math.sin(a) * 3.9, 1.05, 0.18, 1.05, C.white); } b.box(-1.5, 0.2, 5, 0.9, 0.9, 0.9, C.white); b.box(-1.5, 1.1, 5, 0.6, 0.6, 0.6, C.white); b.box(-1.5, 1.3, 5.32, 0.1, 0.1, 0.2, C.orange); }
    // 깃발
    b.box(4.7, 0.2, -1.4, 0.14, 4.4, 0.14, C.white);
    const fg = new THREE.BoxGeometry(1.6, 1, 0.08); fg.translate(0.8, 0, 0);
    const fmat = new THREE.MeshLambertMaterial({ color: c1 }); mats.push(fmat, fg);
    const fm = new THREE.Mesh(fg, fmat); fm.position.set(4.75, 4.1, -1.4); b.add(fm); flags.push(fm);
    // 선착장 (지역 +z = 우리 섬 쪽)
    for (let i = 0; i < 3; i++) b.box(0.9, -0.1, 6.2 + i, 1.2, 0.18, 0.9, C.plank);
    for (const sx of [0.35, 1.45]) b.box(sx, -0.8, 8.4, 0.16, 0.9, 0.16, C.wood2);
    // 도시 테마 소품
    const B = (x, z, w, h, d, c) => b.box(x, 0.2, z, w, h, d, c);
    switch (th) {
      case 'port': B(-4.6, 0, 0.3, 3.4, 0.3, C.gold); b.box(-3.8, 3.6, 0, 1.9, 0.25, 0.25, C.gold); B(4.2, 2.2, 1.4, 0.8, 0.8, C.orange); b.box(4.2, 1, 2.2, 1.4, 0.8, 0.8, 0x2f7fd6); B(4.2, 1.2, 1.4, 0.8, 0.8, 0x6fae4f); break;
      case 'fortress': for (let i = -3; i <= 3; i++) B(i, -5, 1, 0.9, 0.6, 0x9a9686); B(0, -5.3, 1.6, 1.6, 0.8, 0x8a8576); b.box(0, 1.8, -5.3, 2, 0.4, 1.1, C.dark); B(-4.4, 1.8, 1, 3.4, 1, 0x7a8db0); break;
      case 'snow': for (const [x, z] of [[-4.6, -1], [4.3, 2.4], [-3.8, 3.4], [-2, -4.8]]) { b.box(x, 0.2, z, 0.3, 0.5, 0.3, C.trunk); b.box(x, 0.7, z, 1.1, 0.9, 1.1, 0x2f6b3c); b.box(x, 1.6, z, 0.6, 0.5, 0.6, C.white); } B(-4.2, -3, 0.8, 0.8, 0.8, C.white); b.box(-4.2, 1, -3, 0.55, 0.55, 0.55, C.white); break;
      case 'science': B(-4.4, -1, 0.9, 4.6, 0.9, C.white); b.box(-4.4, 4.8, -1, 0.6, 0.8, 0.6, C.red); B(4.3, 2.4, 1.8, 1.2, 1.8, 0xc0c6cf); b.box(4.3, 1.4, 2.4, 1.2, 0.6, 1.2, 0xc0c6cf); break;
      case 'maple': for (const [x, z] of [[-4.5, -1], [4.3, 2.5], [-3.6, 3.3], [3.6, -3.6], [-2, -4.8]]) tree(b, x, z, pick([0xe8662f, 0xd4542f, 0xf2a13e]), 0xf2c14e); break;
      case 'heat': for (const [x, z] of [[-4.5, -1], [4.3, 2.4]]) tree(b, x, z, C.leaf, 0xd9342b); B(-3.8, 3.3, 0.4, 1.6, 0.4, C.dark); b.lamp(-3.8, 1.8, 3.3, 0.6, 0.6, 0.6); B(3.6, -3.6, 1.2, 2.4, 1.2, 0xd9a07a); break;
      case 'harbor': for (let i = 0; i < 5; i++) b.box(-4.6, 0.2 + i, -1.5, 0.9, 1, 0.9, i & 1 ? C.white : C.red); b.lamp(-4.6, 5.2, -1.5, 0.7, 0.5, 0.7); for (const x of [3.6, 4.5]) { b.box(x, 0.2, 3, 0.08, 1, 0.08, C.white); b.box(x, 1.2, 3, 0.9, 0.12, 0.9, 0x2f7fd6); } break;
      case 'blossom': for (const [x, z] of [[-4.5, -1], [4.3, 2.4], [-3.6, 3.3], [3.6, -3.6], [-1.6, -4.9], [1.8, -4.9]]) tree(b, x, z, 0xffb7d5, 0xff9ec4); break;
      case 'jeju': for (const [x, z] of [[-4.4, -1], [4.3, 2.4], [-3.6, 3.3], [3.4, -3.6]]) { b.box(x, 0.2, z, 0.3, 0.6, 0.3, C.trunk); b.box(x, 0.8, z, 1, 0.8, 1, 0x2f8a3c); for (let k = 0; k < 3; k++) b.box(x + jit(0.8), 1.1 + rnd() * 0.5, z + jit(0.8), 0.25, 0.25, 0.25, C.orange); } B(-1.8, -4.9, 0.9, 1.2, 0.7, C.rock); break;
      default: B(-4.4, -1.5, 1.2, 3.4, 1.2, C.glass); B(-4.4, 0.6, 1, 2.4, 1, 0x9fb7d6); B(4.3, 2.4, 1, 2.6, 1, 0xb8c6dc); tree(b, 3.6, -3.6, C.leaf, C.leaf2); break;
    }
    // 섬을 도는 요트 한 척
    const yb = Builder();
    yb.box(0, 0, 0, 0.7, 0.35, 1.8, C.white); yb.box(0, 0.35, -0.1, 0.06, 1.6, 0.06, C.white);
    yb.box(0.25, 0.55, -0.1, 0.05, 1.1, 0.8, c1);
    const yacht = yb.build(false);
    const g = b.build(false);
    g.add(yacht); boats.push({ g: yacht, ph: rnd() * 6.28, r: 8.6 + rnd() * 0.8 });
    g.scale.setScalar(RIVAL_S);
    return g;
  }

  // 화면 좌표(가로 sx, 세로 sv: 위쪽 +) ↔ 월드 좌표
  const toW = (sx, sv) => [center.x + right.x * sx + fwd.x * sv, center.z + right.z * sx + fwd.z * sv];
  const toS = (x, z) => { const dx = x - center.x, dz = z - center.z; return [dx * right.x + dz * right.z, dx * fwd.x + dz * fwd.z]; };
  // 배치: 연고 도시를 다 알면 대한민국 지도 모양(북쪽 = 화면 위), 모르면 우리 섬을 둘러싼 타원
  function place(list) {
    const H = CITY_LL[home];
    if (H && list.every((t) => CITY_LL[t.city])) return geoPlace(list, H);
    const n = list.length;
    return list.map((_, i) => {
      const a = Math.PI / 2 - (i / n) * Math.PI * 2 - 0.18;
      const k = 1 + (((i * 7) % 5) - 2) * 0.035;
      return toW(Math.cos(a) * RING.rh * k, Math.sin(a) * RING.rv * k);
    });
  }
  // 실제 위치에 놓은 뒤, 겹치는 섬끼리(같은 도시 포함)·우리 섬과 겹치는 섬을 살살 밀어내요. 원래 자리로 당기는 힘도 있어서 모양은 유지돼요
  function geoPlace(list, H) {
    const tgt = list.map((t) => { const [lo, la] = CITY_LL[t.city]; return [(lo - H[0]) * GEO_K * 0.81, (la - H[1]) * GEO_K]; });
    const P = tgt.map(([a, b], i) => { const same = tgt.filter(([c, d], j) => j < i && Math.abs(c - a) < 1 && Math.abs(d - b) < 1).length; return [a + same * 9, b - same * 4]; });
    const obs = obstacles.map((o) => { const [sx, sv] = toS(o.x, o.z); return { sx, sv, rx: o.rx + ISLAND_R + 8, rz: o.rz + ISLAND_R + 8, o }; });
    const D = ISLAND_R * 2 + 26;
    for (let it = 0; it < 400; it++) {
      for (let i = 0; i < P.length; i++) {
        P[i][0] += (tgt[i][0] - P[i][0]) * 0.02; P[i][1] += (tgt[i][1] - P[i][1]) * 0.02;
        for (let j = i + 1; j < P.length; j++) {
          let dx = P[j][0] - P[i][0], dv = P[j][1] - P[i][1], d = Math.hypot(dx, dv);
          if (d >= D) continue;
          if (d < 0.01) { dx = 1; dv = 0; d = 1; }
          const push = (D - d) / 2 / d; P[i][0] -= dx * push; P[i][1] -= dv * push; P[j][0] += dx * push; P[j][1] += dv * push;
        }
        // 우리 섬(본섬·선수단 섬)은 월드 좌표 타원이라 월드에서 검사해요
        for (const ob of obs) {
          const [wx, wz] = toW(P[i][0], P[i][1]);
          const nx = (wx - ob.o.x) / ob.rx, nz = (wz - ob.o.z) / ob.rz, q = Math.hypot(nx, nz);
          if (q >= 1) continue;
          const k = q < 0.01 ? 1 : 1 / q;
          const [sx, sv] = toS(ob.o.x + (q < 0.01 ? 1 : nx * k) * ob.rx * 1.001, ob.o.z + (q < 0.01 ? 0 : nz * k) * ob.rz * 1.001);
          P[i][0] = sx; P[i][1] = sv;
        }
      }
    }
    return P.map(([a, b]) => toW(a, b));
  }
  // 리그 월드 화면 맞춤: 상대 섬 + 우리 섬을 다 담는 화면 좌표 사각형
  function frame() {
    let x0 = Infinity, x1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    const add = (sx, sv, r) => { x0 = Math.min(x0, sx - r); x1 = Math.max(x1, sx + r); v0 = Math.min(v0, sv - r); v1 = Math.max(v1, sv + r); };
    for (const it of items) { const [sx, sv] = toS(it.x, it.z); add(sx, sv, ISLAND_R + 4); }
    for (const o of obstacles) { const [sx, sv] = toS(o.x, o.z); add(sx, sv, Math.max(o.rx, o.rz)); }
    if (camp) { const [sx, sv] = toS(camp.x, camp.z); add(sx, sv, ISLAND_R + 6); }
    const [cx, cz] = toW((x0 + x1) / 2, (v0 + v1) / 2);
    return { x: cx, z: cz, w: x1 - x0, h: v1 - v0 };
  }

  function build(list) {
    const pts = place(list);
    list.forEach((t, i) => {
      const g = island(t);
      const [x, z] = pts[i];
      g.position.set(x, 0, z);
      g.rotation.y = Math.atan2(center.x - x, center.z - z); // 선착장이 우리 섬을 봐요
      g.userData.rid = t.id;
      g.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
      scene.add(g); groups.push(g);
      items.push({ id: t.id, d: t, g, x, z, top: 6.4 * RIVAL_S });
    });
  }
  build(teams);

  function dispose() {
    for (const g of groups) { scene.remove(g); g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); }
    mats.forEach((m) => m.dispose()); clearFerries();
    if (camp) { scene.remove(camp.g); camp = null; }
    groups.length = 0; items.length = 0; flags.length = 0; boats.length = 0; mats.length = 0;
  }
  // 오늘 경기: 원정팀 배가 홈팀 섬으로 건너가요 (posOf(id) → {x, z, r}: 섬 중심과 반지름)
  function ferryMesh(t) {
    const b = Builder(), c1 = hex(t?.color), c2 = hex(t?.color2);
    b.box(0, 0, 0, 1.3, 0.55, 3.2, c1); b.box(0, 0.55, -0.2, 1.1, 0.6, 1.6, C.white); b.box(0, 1.15, -0.2, 1.15, 0.12, 1.65, c2 === 0xffffff ? 0xeef2f6 : c2);
    for (const sx of [-0.56, 0.56]) b.box(sx, 0.72, -0.2, 0.03, 0.26, 1.3, 0xbfe3ff);
    b.box(0, 0.55, 1.2, 0.5, 0.06, 0.5, C.white); b.lamp(0, 1.27, -0.6, 0.25, 0.2, 0.25);
    const g = b.build(false); g.scale.setScalar(2.1); g.traverse((o) => { o.castShadow = false; o.receiveShadow = false; }); return g;
  }
  function clearFerries() { for (const f of ferries) { scene.remove(f.g); f.g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); } ferries = []; }
  // 배 항로: 3차 곡선(출발·도착 각도를 바꿔 가며) 중 섬 위를 안 지나는 길을 골라요
  const cub = (f, e) => { const u = 1 - e; return { x: u * u * u * f.a.x + 3 * u * u * e * f.c1.x + 3 * u * e * e * f.c2.x + e * e * e * f.b.x, z: u * u * u * f.a.z + 3 * u * u * e * f.c1.z + 3 * u * e * e * f.c2.z + e * e * e * f.b.z }; };
  const ANG = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6];
  function route(A, B, obst) {
    const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
    const rot = (a) => ({ x: ux * Math.cos(a) - uz * Math.sin(a), z: ux * Math.sin(a) + uz * Math.cos(a) });
    let best = null, bestHits = Infinity;
    for (const kk of [0.42, 0.75]) for (const a1 of ANG) for (const a2 of ANG) {
      const d1 = rot(a1), d2 = rot(-a2), k = L * kk;
      const f = { a: { x: A.x, z: A.z }, b: { x: B.x, z: B.z }, c1: { x: A.x + d1.x * k, z: A.z + d1.z * k }, c2: { x: B.x - d2.x * k, z: B.z - d2.z * k } };
      // 출발 섬을 벗어나는 지점 ~ 도착 섬에 닿기 직전까지만 써요
      let t0 = 0, t1 = 1;
      for (let i = 0; i <= 60; i++) { const p = cub(f, i / 60); if (Math.hypot(p.x - A.x, p.z - A.z) > A.r + 3) { t0 = i / 60; break; } }
      for (let i = 60; i >= 0; i--) { const p = cub(f, i / 60); if (Math.hypot(p.x - B.x, p.z - B.z) > B.r + 3) { t1 = i / 60; break; } }
      if (t1 <= t0) continue;
      let hits = 0;
      for (let i = 0; i <= 40; i++) { const p = cub(f, t0 + (t1 - t0) * (i / 40)); if (obst.some((o) => ((p.x - o.x) / o.rx) ** 2 + ((p.z - o.z) / o.rz) ** 2 < 1)) hits++; }
      const len = Math.abs(a1) + Math.abs(a2) + (kk > 0.5 ? 0.5 : 0);
      if (hits < bestHits || (hits === bestHits && len < best.len)) { best = { ...f, t0, t1, len }; bestHits = hits; }
      if (bestHits === 0 && len === 0) break;
    }
    return best;
  }
  function setGames(games, posOf, teamOf, obstacles = []) {
    clearFerries();
    games.forEach((gm, i) => {
      const A = posOf(gm.away), B = posOf(gm.home);
      if (!A || !B) return;
      const others = [...obstacles, ...items.filter((it) => it.id !== gm.home && it.id !== gm.away).map((it) => ({ x: it.x, z: it.z, rx: ISLAND_R + 3, rz: ISLAND_R + 3 }))]
        .filter((o) => Math.hypot(o.x - A.x, o.z - A.z) > 1 && Math.hypot(o.x - B.x, o.z - B.z) > 1);
      const f = route(A, B, others);
      if (!f) return;
      const g = ferryMesh(teamOf(gm.away)); scene.add(g);
      ferries.push({ g, f, ph: i * 0.137 });
    });
  }
  // ───── 캠프 섬: 스프링캠프·마무리 캠프 장소를 지도 바깥쪽 방향에 띄워요 ─────
  // 방향은 화면 기준(오른쪽 +, 위 = 북쪽 +), 거리는 리그 섬들 바깥으로 얼마나 떨어질지
  const CAMP_AT = { home: [-0.3, -1, 40], okinawa: [-0.5, -1, 70], australia: [0.15, -1, 95], arizona: [1, 0.2, 90], miyazaki: [0.8, -0.7, 60] };
  let camp = null;
  function campIsland(loc, c1) {
    seed = [...loc].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 11);
    const b = Builder();
    const ground = { arizona: [0xd9a066, 0xcf9459], australia: [0xb7c66a, 0xa9bb5e] }[loc] || [0x7cc35c, 0x72b955];
    const shore = loc === 'arizona' ? 0xc98552 : C.sand;
    for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) {
      const d = Math.hypot(x, z) + Math.sin(x * 1.3 + z * 0.7) * 0.3;
      if (d > 6.6) continue;
      b.box(x, -0.9, z, 1, d > 5.2 ? 0.9 : 1.1, 1, d > 5.2 ? ((x + z) & 1 ? shore : 0xe3d29c) : ((x + z) & 1 ? ground[0] : ground[1]));
    }
    // 연습 구장: 내야 다이아몬드 + 불펜 마운드 3개 + 배팅 케이지
    for (let x = -2; x <= 1; x++) for (let z = -2; z <= 1; z++) b.box(x, 0.2, z, 1, 0.1, 1, (x + z) & 1 ? C.field1 : C.field2);
    b.box(-0.5, 0.3, 0.6, 1.3, 0.05, 1.3, C.dirt);
    for (const x of [2.6, 3.6, 4.6]) { b.box(x, 0.2, -1.6, 0.9, 0.3, 0.9, C.dirt); b.box(x, 0.2, 0.4, 0.5, 0.1, 0.5, C.white); }
    b.box(-3.8, 0.2, -1.4, 0.12, 1.6, 2.4, 0x2b3444); b.box(-2.4, 0.2, -1.4, 0.12, 1.6, 2.4, 0x2b3444); b.box(-3.1, 1.7, -1.4, 1.5, 0.1, 2.4, 0x2b3444);
    // 팀 텐트 + 깃발 (우리 구단 색)
    b.box(-0.6, 0.2, -4.2, 3, 1.2, 1.6, C.white); b.box(-0.6, 1.4, -4.2, 3.2, 0.3, 1.8, c1); b.box(-0.6, 1.7, -4.2, 2.2, 0.3, 1.2, c1);
    b.box(4.4, 0.2, 2.4, 0.14, 3.6, 0.14, C.white);
    const fg = new THREE.BoxGeometry(1.5, 0.9, 0.08); fg.translate(0.75, 0, 0);
    const fmat = new THREE.MeshLambertMaterial({ color: c1 }); mats.push(fmat, fg);
    const fm = new THREE.Mesh(fg, fmat); fm.position.set(4.45, 3.3, 2.4); b.add(fm); flags.push(fm);
    // 장소 소품
    const palm = (x, z, h = 2.6) => { for (let i = 0; i < 4; i++) b.box(x + i * 0.08, 0.2 + i * (h / 4), z, 0.32, h / 4, 0.32, 0x9b7a4c); for (const [dx, dz] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) b.box(x + 0.3 + dx * 0.7, h + 0.1, z + dz * 0.7, dx ? 1.3 : 0.4, 0.18, dz ? 1.3 : 0.4, 0x3d9a48); b.box(x + 0.3, h + 0.2, z, 0.5, 0.4, 0.5, 0x3d9a48); };
    switch (loc) {
      case 'okinawa':
        for (const [x, z] of [[-4.6, 1.6], [-3.8, 3.6], [4.4, -3.6], [1.8, 4.6], [-2, 4.9]]) palm(x, z);
        b.box(3.4, 0.2, 3.4, 2, 1.4, 1.6, C.white); b.box(3.4, 1.6, 3.4, 2.3, 0.4, 1.9, 0xc4512f); break;
      case 'australia':
        for (const [x, z] of [[-4.5, 1.8], [4.2, -3.8], [-3.4, 3.8], [2.2, 4.6]]) { b.box(x, 0.2, z, 0.3, 2.4, 0.3, 0xe6e0d2); b.box(x, 2.4, z, 1.3, 0.9, 1.3, 0x7fa05a); b.box(x + 0.2, 3.1, z, 0.8, 0.6, 0.8, 0x8fb06a); }
        b.box(3.6, 0.2, 3.4, 0.5, 0.7, 0.8, 0xa06a3c); b.box(3.6, 0.9, 3.7, 0.35, 0.4, 0.35, 0xa06a3c); b.box(3.6, 0.2, 2.9, 0.15, 0.15, 0.6, 0xa06a3c); break;
      case 'arizona':
        for (const [x, z] of [[-4.5, 1.6], [-3.5, 3.8], [4.2, -3.6], [2.4, 4.6]]) { b.box(x, 0.2, z, 0.4, 2, 0.4, 0x3f8a4a); b.box(x + 0.45, 0.9, z, 0.5, 0.25, 0.3, 0x3f8a4a); b.box(x + 0.6, 1.1, z, 0.25, 0.6, 0.25, 0x3f8a4a); b.box(x - 0.4, 1.3, z, 0.4, 0.25, 0.3, 0x3f8a4a); b.box(x - 0.55, 1.5, z, 0.25, 0.5, 0.25, 0x3f8a4a); }
        b.box(3.5, 0.2, 3.2, 2.2, 2.4, 1.8, 0xb8623a); b.box(3.5, 2.6, 3.2, 2.6, 0.3, 2.2, 0xc8724a); break;
      case 'miyazaki':
        for (const [x, z] of [[-4.5, 1.6], [4.3, -3.6], [-3.4, 3.8]]) tree(b, x, z, 0x2f6b3c, 0x3b7d48, 1.1);
        b.box(2.6, 0.2, 3.8, 0.25, 2, 0.25, 0xd23a2a); b.box(4.2, 0.2, 3.8, 0.25, 2, 0.25, 0xd23a2a); b.box(3.4, 2.1, 3.8, 2.4, 0.25, 0.35, 0xd23a2a); b.box(3.4, 1.6, 3.8, 1.9, 0.18, 0.25, 0xd23a2a); break;
      default: // 국내 (고흥·제주): 돌담 + 귤나무 + 컨테이너 라커룸
        for (let i = -3; i <= 3; i++) b.box(i, 0.2, 5, 1, 0.6, 0.5, C.rock);
        for (const [x, z] of [[-4.4, 1.6], [4.3, -3.6], [-3.4, 3.6]]) { b.box(x, 0.2, z, 0.3, 0.6, 0.3, C.trunk); b.box(x, 0.8, z, 1, 0.8, 1, 0x2f8a3c); for (let k = 0; k < 3; k++) b.box(x + jit(0.8), 1.1 + rnd() * 0.5, z + jit(0.8), 0.25, 0.25, 0.25, C.orange); }
        b.box(3.4, 0.2, 3.2, 2.6, 1.1, 1.1, 0x2f7fd6); b.box(3.4, 1.3, 3.2, 2.6, 1.1, 1.1, C.orange); break;
    }
    const g = b.build(false);
    // 운동장을 도는 선수 6명 (러닝)
    const runners = [];
    for (let i = 0; i < 6; i++) {
      const rb = Builder(); rb.box(0, 0, 0, 0.35, 0.5, 0.25, C.white); rb.box(0, 0.5, 0, 0.3, 0.3, 0.3, C.skin); rb.box(0, 0.8, 0, 0.32, 0.1, 0.32, c1);
      const m = rb.build(false); g.add(m); runners.push({ m, ph: i / 6 });
    }
    g.scale.setScalar(RIVAL_S);
    return { g, runners };
  }
  function setCamp(c, color) {
    if (camp && (!c || camp.loc !== c.loc || camp.color !== color)) { scene.remove(camp.g); camp = null; }
    if (!c || camp) { if (camp) camp.d = c; return !!c; }
    const [ux, uv, dist] = CAMP_AT[c.loc] || CAMP_AT.home;
    camp = null; const f = frame();
    const n = Math.hypot(ux, uv), hx = f.w / 2, hv = f.h / 2;
    const reach = Math.min(Math.abs(ux / n) > 1e-3 ? hx / Math.abs(ux / n) : 1e9, Math.abs(uv / n) > 1e-3 ? hv / Math.abs(uv / n) : 1e9);
    const [fx, fv] = toS(f.x, f.z), k = reach + dist;
    const [x, z] = toW(fx + (ux / n) * k, fv + (uv / n) * k);
    const ci = campIsland(c.loc, hex(color));
    ci.g.position.set(x, 0, z); scene.add(ci.g); ci.g.userData.camp = 1;
    camp = { ...ci, x, z, loc: c.loc, color, d: c };
    return true;
  }
  const FERRY_T = 26; // 한 번 건너는 데 26초 (출항 → 항해 → 입항 → 잠깐 정박)
  return {
    items, groups, setGames, frame, setCamp,
    // 구단주 배편: A(항구) → 섬 id 까지 다른 섬을 피해 가는 길 (u 0~1 → {x, z})
    sail(A, id, obstacles = []) {
      const it = items.find((x) => x.id === id); if (!it) return null;
      const B = { x: it.x, z: it.z, r: ISLAND_R };
      const others = [...obstacles, ...items.filter((x) => x.id !== id).map((x) => ({ x: x.x, z: x.z, rx: ISLAND_R + 3, rz: ISLAND_R + 3 }))];
      const f = route(A, B, others); if (!f) return null;
      return (u) => cub(f, f.t0 + (f.t1 - f.t0) * u);
    },
    // 계절이 바뀌면 섬을 다시 지어요 (다시 지었으면 true)
    setSeason(sn) { if (sn === season) return false; season = sn; const list = items.map((x) => x.d); dispose(); build(list); return true; },
    get camp() { return camp; },
    update(t) {
      for (const f of ferries) {
        const k = ((t / FERRY_T + f.ph) % 1), m = Math.min(1, k / 0.85), e = m * m * (3 - 2 * m);
        const r = f.f, u = r.t0 + (r.t1 - r.t0) * e, p = cub(r, u), q = cub(r, Math.min(1, u + 0.01));
        f.g.position.set(p.x, -2.2 + Math.sin(t * 2.2 + f.ph * 9) * 0.08, p.z);
        if (q.x !== p.x || q.z !== p.z) f.g.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
        f.g.rotation.z = Math.sin(t * 1.6 + f.ph * 7) * 0.04;
      }
      flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 3 + i) * 0.35; });
      if (camp) for (const q of camp.runners) { const a = t * 0.5 + q.ph * Math.PI * 2; q.m.position.set(-0.5 + Math.cos(a) * 2.9, 0.25 + Math.abs(Math.sin(t * 9 + q.ph * 20)) * 0.12, -0.5 + Math.sin(a) * 2.9); q.m.rotation.y = -a; }
      for (const bt of boats) { const a = t * 0.12 + bt.ph; bt.g.position.set(Math.cos(a) * bt.r, -0.85 + Math.sin(t * 2 + bt.ph) * 0.05, Math.sin(a) * bt.r); bt.g.rotation.y = -a; }
    },
    // 색·테마가 같으면 섬은 그대로 두고 순위·상대 표시만 바꿔요 (다시 지었으면 true)
    setTeams(list, h = home) {
      const sig = (L) => L.map((t) => `${t.id}${t.color}${t.color2}${t.theme || ''}${t.city || ''}`).join('|');
      if (h !== home || sig(list) !== sig(items.map((x) => x.d))) { home = h; dispose(); build(list); return true; }
      list.forEach((t, i) => { items[i].d = t; });
      return false;
    },
    dispose,
  };
}
