// 탐험형 월드 1단계: 우리 섬 바다 건너 상대 구단들의 도시 섬
// island.js가 불러요 — createRivals({ THREE, Builder, C, scene, center, teams, right, fwd })
// teams = [{ id, short, icon, color, color2, rank, theme, opp }]
// 반환: { items, groups, update(t), setTeams(teams), dispose() }

const THEMES = { beaver: 'port', owl: 'fortress', wolf: 'snow', rocket: 'science', fox: 'maple', phoenix: 'heat', whale: 'harbor', bunny: 'blossom', tanger: 'jeju' };
export const RIVAL_S = 3.4;               // 섬 확대 배율 (지역 좌표 × S = 월드 좌표)
export const RING = { rh: 96, rv: 140 }; // 화면 가로·세로 방향 반지름 (세로로 긴 휴대폰 화면에 맞춘 타원)

export function createRivals({ THREE, Builder, C, scene, center, teams, right, fwd }) {
  let seed = 4242;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[(rnd() * a.length) | 0];
  const jit = (a) => (rnd() - 0.5) * a;
  const hex = (s) => parseInt(String(s || '#1d2b53').replace('#', ''), 16);
  const flags = [], boats = [], items = [], groups = [], mats = [];

  function tree(b, x, z, leaf, leaf2, s = 1) { b.box(x, 0.2, z, 0.4, 0.9 * s, 0.4, C.trunk); b.box(x, 0.2 + 0.9 * s, z, 1.4 * s, 1.1 * s, 1.4 * s, leaf); b.box(x + 0.15, 0.2 + 1.9 * s, z, 0.8 * s, 0.7 * s, 0.8 * s, leaf2); }

  function island(t) {
    seed = [...t.id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 7);
    const b = Builder(), c1 = hex(t.color), c2 = hex(t.color2), th = t.theme || THEMES[t.id] || 'metro';
    const snow = th === 'snow';
    const g1 = snow ? 0xeef3f6 : 0x7cc35c, g2 = snow ? 0xdfe8ee : 0x72b955;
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

  // 배치: 우리 섬들을 둘러싼 타원 (구단 순서대로, 화면 위쪽부터 시계 방향)
  function place(n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 - (i / n) * Math.PI * 2 - 0.18;
      const k = 1 + (((i * 7) % 5) - 2) * 0.035;
      const sx = Math.cos(a) * RING.rh * k, sv = Math.sin(a) * RING.rv * k; // sv>0 = 화면 위쪽(먼 쪽)
      out.push([center.x + right.x * sx + fwd.x * sv, center.z + right.z * sx + fwd.z * sv]);
    }
    return out;
  }

  function build(list) {
    const pts = place(list.length);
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
    mats.forEach((m) => m.dispose());
    groups.length = 0; items.length = 0; flags.length = 0; boats.length = 0; mats.length = 0;
  }
  return {
    items, groups,
    update(t) {
      flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 3 + i) * 0.35; });
      for (const bt of boats) { const a = t * 0.12 + bt.ph; bt.g.position.set(Math.cos(a) * bt.r, -0.85 + Math.sin(t * 2 + bt.ph) * 0.05, Math.sin(a) * bt.r); bt.g.rotation.y = -a; }
    },
    // 색·테마가 같으면 섬은 그대로 두고 순위·상대 표시만 바꿔요 (다시 지었으면 true)
    setTeams(list) {
      const sig = (L) => L.map((t) => `${t.id}${t.color}${t.color2}${t.theme || ''}`).join('|');
      if (sig(list) !== sig(items.map((x) => x.d))) { dispose(); build(list); return true; }
      list.forEach((t, i) => { items[i].d = t; });
      return false;
    },
    dispose,
  };
}
