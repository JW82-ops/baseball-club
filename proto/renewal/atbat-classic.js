// 원작 형식 3D 타석 (시제품): 코드로 만든 저폴리·단색 선수와 구장
// 투구(코드 동작) → 볼 → 헛스윙 → 홈런 → 타구 추적 → 주루·득점 → 반복. 소리는 공 놓는 순간에 '맞는 시각'으로 예약
// 호출: proto/renewal/atbat-classic.html 하나뿐. 지금 게임(js/three/*)과 세이브는 읽지도 바꾸지도 않아요.
import * as THREE from '../../lib/three/three.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp01 = (t) => Math.max(0, Math.min(1, t));
const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const COL = { skin: 0xf2b58c, cheek: 0xff8a8a, lip: 0xe2585f, cream: 0xf4ead2, brick: 0xb3333b, navy: 0x2a3f86, navy2: 0x1b2a5c, shoe: 0x2b2420, white: 0xffffff, glove: 0x9a5a26, ump: 0x2d2f3a, gold: 0xf2c94c };
const M = new Map();
const mat = (c) => { if (!M.has(c)) M.set(c, new THREE.MeshLambertMaterial({ color: c, flatShading: true })); return M.get(c); };

// ── 키프레임: [[시간, 값(숫자|배열)], …] 캣멀롬 ──
function track(keys) {
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    const n = keys.length;
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 1; while (keys[i][0] < t) i++;
    const k0 = keys[Math.max(0, i - 2)][1], k1 = keys[i - 1][1], k2 = keys[i][1], k3 = keys[Math.min(n - 1, i + 1)][1];
    const u = (t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
    const cr = (a, b, c, d) => { const u2 = u * u, u3 = u2 * u; return 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3); };
    return Array.isArray(k1) ? k1.map((_, j) => cr(k0[j], k1[j], k2[j], k3[j])) : cr(k0, k1, k2, k3);
  };
}

// ── 저폴리 선수 (머리가 몸의 40%, 큰 귀·넓은 입·졸린 눈) ──
// 마디: hips → (legL/legR → shin → foot), spine → chest → (armL/armR → fore → hand), head
function makeToy({ team = 'home', role = 'fielder', num = '', face = 0 } = {}) {
  const top = team === 'home' ? COL.cream : team === 'ump' ? COL.ump : COL.navy;
  const pant = team === 'home' ? COL.cream : team === 'ump' ? 0x55575f : COL.navy;
  const trim = team === 'home' ? COL.brick : team === 'ump' ? 0x16171c : COL.cream;
  const cap = team === 'home' ? COL.brick : team === 'ump' ? 0x16171c : COL.navy2;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const G = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const mesh = (geo, c, p, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
  const J = {};
  J.hips = G(body, 0, 0.98, 0);
  mesh(new THREE.CylinderGeometry(0.33, 0.3, 0.28, 8), pant, J.hips, 0, 0.02, 0);
  for (const s of [1, -1]) {
    const k = s > 0 ? 'L' : 'R';
    const leg = J['leg' + k] = G(J.hips, s * 0.16, -0.08, 0);
    mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.46, 7), pant, leg, 0, -0.22, 0);
    const shin = J['shin' + k] = G(leg, 0, -0.44, 0);
    mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.36, 7), trim, shin, 0, -0.16, 0);
    mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.06, 7), team === 'home' ? COL.cream : COL.white, shin, 0, -0.1, 0);
    const foot = J['foot' + k] = G(shin, 0, -0.38, 0);
    mesh(new THREE.BoxGeometry(0.22, 0.14, 0.36), COL.shoe, foot, 0, -0.04, 0.06);
    J['sole' + k] = G(foot, 0, -0.11, 0.06);
  }
  J.spine = G(J.hips, 0, 0.12, 0);
  const torso = mesh(new THREE.CylinderGeometry(0.34, 0.33, 0.62, 8), top, J.spine, 0, 0.3, 0); torso.scale.z = 0.85;
  mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.07, 8), team === 'home' ? 0x5a3a24 : 0x111111, J.spine, 0, 0.02, 0).scale.z = 0.86;
  if (team !== 'ump') mesh(new THREE.BoxGeometry(0.04, 0.5, 0.02), trim, J.spine, 0, 0.32, 0.29);
  if (num) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 96; const g = c.getContext('2d');
    g.fillStyle = team === 'home' ? '#b3333b' : '#f4ead2'; g.font = 'bold 84px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, 64, 52);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), new THREE.MeshBasicMaterial({ map: t, transparent: true })); pl.position.set(0, 0.34, -0.29); pl.rotation.y = Math.PI; J.spine.add(pl);
  }
  J.chest = G(J.spine, 0, 0.5, 0);
  for (const s of [1, -1]) {
    const k = s > 0 ? 'L' : 'R';
    const arm = J['arm' + k] = G(J.chest, s * 0.4, 0.04, 0);
    mesh(new THREE.SphereGeometry(0.14, 6, 4), top, arm, 0, -0.02, 0);
    mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.28, 6), top, arm, 0, -0.14, 0);
    const fore = J['fore' + k] = G(arm, 0, -0.28, 0);
    mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.24, 6), team === 'ump' ? COL.ump : COL.skin, fore, 0, -0.12, 0);
    const hand = J['hand' + k] = G(fore, 0, -0.27, 0);
    if (s > 0 && (role === 'fielder' || role === 'pitcher' || role === 'catcher')) { const gl = mesh(new THREE.SphereGeometry(role === 'catcher' ? 0.2 : 0.16, 7, 5), COL.glove, hand, 0, -0.02, 0.02); gl.scale.set(1, 1.1, 0.65); }
    else mesh(new THREE.SphereGeometry(0.1, 6, 5), COL.skin, hand, 0, 0, 0);
  }
  // 머리
  const head = J.head = G(J.chest, 0, 0.12, 0);
  const Hd = G(head, 0, 0.52, 0);
  const skull = mesh(new THREE.IcosahedronGeometry(0.56, 1), COL.skin, Hd); skull.scale.set(1.0, 0.98, 0.94);
  for (const s of [1, -1]) { mesh(new THREE.SphereGeometry(0.17, 6, 5), COL.skin, Hd, s * 0.58, -0.02, 0).scale.set(0.55, 1, 0.75); mesh(new THREE.SphereGeometry(0.08, 5, 4), 0xe0956a, Hd, s * 0.64, -0.02, 0.03).scale.set(0.4, 1, 0.6); }
  // 얼굴 장식은 머리 구 표면에 붙여요
  const flatM = (c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
  const onFace = (m, x, y, lift = 0.006) => { const R = 0.56 * 0.94; const z = Math.sqrt(Math.max(0.01, R * R - x * x - y * y)) + lift; m.position.set(x, y, z); m.lookAt(x * 3, y * 3, z * 3); Hd.add(m); return m; };
  for (const s of [1, -1]) {
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.075, 10, Math.PI, Math.PI), flatM(0x1c1410)); onFace(eye, s * 0.2, 0.03);          // 아래 반달 = 졸린 눈
    onFace(new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.035), flatM(0x2a1a12)), s * 0.2, 0.035, 0.009);                                  // 눈꺼풀 선
    onFace(new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.05), flatM(0x2a1a12)), s * 0.21, 0.18, 0.009).rotateZ(s * (face === 1 ? 0.25 : -0.06)); // 굵은 눈썹
    onFace(new THREE.Mesh(new THREE.CircleGeometry(0.085, 10), flatM(COL.cheek)), s * 0.34, -0.13);                                      // 볼터치
  }
  mesh(new THREE.SphereGeometry(0.06, 5, 4), 0xe8a27a, Hd, 0, -0.07, 0.53);
  const lip = mesh(new THREE.SphereGeometry(0.1, 8, 5), COL.lip, Hd, 0, -0.27, 0.46); lip.scale.set(2.3, face === 2 ? 1.1 : 0.65, 0.6); // 넓고 두툼한 입술
  if (role === 'caster') {
    mesh(new THREE.SphereGeometry(0.6, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.42), 0x3a2418, Hd, 0, 0.05, -0.05).scale.set(1.03, 1, 1.02);
    mesh(new THREE.SphereGeometry(0.22, 6, 4), 0x3a2418, Hd, 0.18, 0.42, 0.3).scale.set(1.4, 0.6, 0.8);
  } else if (role === 'batter' || role === 'runner') {
    mesh(new THREE.SphereGeometry(0.6, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52), cap, Hd, 0, 0.02, -0.02).scale.set(1.02, 0.95, 1.0);
    mesh(new THREE.SphereGeometry(0.24, 6, 4), cap, Hd, role === 'batter' ? -0.5 : 0.5, -0.05, -0.02).scale.set(0.5, 1, 1);
    mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 10, 1, false, -Math.PI / 2, Math.PI), cap, Hd, 0, 0.12, 0.32).rotation.x = 0.15;
  } else {
    mesh(new THREE.SphereGeometry(0.585, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.45), cap, Hd, 0, 0.06, -0.02).scale.set(1, 0.9, 1);
    mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 10, 1, false, -Math.PI / 2, Math.PI), cap, Hd, 0, 0.17, 0.36).rotation.x = 0.12;
    if (team !== 'ump') { const b = new THREE.Mesh(new THREE.CircleGeometry(0.11, 8), flatM(COL.cream)); b.position.set(0, 0.42, 0.43); b.rotation.x = -0.5; Hd.add(b); }
  }
  if (role === 'catcher' || (team === 'ump' && role !== 'caster')) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.06), new THREE.MeshLambertMaterial({ color: 0x222326, transparent: true, opacity: 0.55 })); m.position.set(0, -0.08, 0.62); Hd.add(m); }

  const restQ = new Map(); for (const k in J) restQ.set(J[k], J[k].quaternion.clone());
  const e = new THREE.Euler(0, 0, 0, 'YXZ'), tmp = V(), tmp2 = V(), bq = new THREE.Quaternion(), pq = new THREE.Quaternion();
  const L1 = 0.28, L2 = 0.27;
  function aim(b, child, want) {
    const bw = b.getWorldPosition(V()), cw = child.getWorldPosition(V());
    const q = new THREE.Quaternion().setFromUnitVectors(cw.sub(bw).normalize(), want.clone().sub(bw).normalize());
    b.getWorldQuaternion(bq); b.parent.getWorldQuaternion(pq);
    b.quaternion.copy(pq.invert().multiply(q.multiply(bq))); b.updateMatrixWorld(true);
  }
  const self = {
    root, J, dropY: 0, ground: true,
    pose(p) {
      for (const k of ['hips', 'spine', 'chest', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR', 'footL', 'footR']) {
        const v = p[k], g = J[k];
        if (v) { e.set(v[0], v[1], v[2], 'YXZ'); g.quaternion.setFromEuler(e); } else g.quaternion.copy(restQ.get(g));
      }
      body.position.set(0, 0, p.dz || 0);
      root.updateMatrixWorld(true);
      if (self.ground) {
        const ry = root.getWorldPosition(tmp).y, sc = root.getWorldScale(tmp2).y;
        const f = (Math.min(J.soleL.getWorldPosition(tmp).y, J.soleR.getWorldPosition(tmp2).y) - ry) / sc;
        body.position.y = -f - self.dropY;
        root.updateMatrixWorld(true);
      }
    },
    reach(side, target, pole) {
      const up = J['arm' + side], lo = J['fore' + side], hd = J['hand' + side];
      const sc = root.getWorldScale(tmp).y, l1 = L1 * sc, l2 = L2 * sc;
      const S = up.getWorldPosition(V()), d0 = target.clone().sub(S); let d = d0.length();
      d = Math.max(0.01, Math.min(d, (l1 + l2) * 0.999)); const u = d0.normalize();
      const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      const pv = pole.clone().sub(S); pv.sub(u.clone().multiplyScalar(pv.dot(u))).normalize();
      const E = S.clone().add(u.clone().multiplyScalar(a)).add(pv.multiplyScalar(h));
      aim(up, lo, E); aim(lo, hd, S.clone().add(u.multiplyScalar(d)));
    },
  };
  return self;
}

// ── 자세들 (팔 아래·다리 곧게 = 0, 선수는 +z를 봐요) ──
const IDLE = (t, ph = 0) => ({ spine: [0.03 + Math.sin(t * 2 + ph) * 0.02, 0, 0], armL: [0, 0, 0.2], armR: [0, 0, -0.2], foreL: [-0.3, 0, 0], foreR: [-0.3, 0, 0], legL: [0, 0, 0.04], legR: [0, 0, -0.04] });
const READY = (t, ph = 0) => ({ hips: [0, Math.sin(t * 1.5 + ph) * 0.06, 0], spine: [0.45, 0, 0], head: [-0.35, 0, 0], legL: [-0.55, 0, 0.25], shinL: [0.8, 0, 0], footL: [-0.25, 0, 0], legR: [-0.55, 0, -0.25], shinR: [0.8, 0, 0], footR: [-0.25, 0, 0], armL: [-0.7, 0, 0.35], foreL: [-0.6, 0, 0], armR: [-0.7, 0, -0.35], foreR: [-0.6, 0, 0] });
function RUN(t, speed = 1) {
  const f = t * 2.4 * Math.PI * 2 * speed, s = Math.sin(f), c = Math.cos(f);
  return {
    spine: [0.3, -s * 0.15, 0], head: [-0.2, s * 0.12, 0],
    legL: [-1.0 * s - 0.15, 0, 0.05], shinL: [0.3 + 1.1 * Math.max(0, -Math.sin(f - 0.9)), 0, 0], footL: [-0.15, 0, 0],
    legR: [1.0 * s - 0.15, 0, -0.05], shinR: [0.3 + 1.1 * Math.max(0, Math.sin(f - 0.9)), 0, 0], footR: [-0.15, 0, 0],
    armL: [0.95 * s, 0, 0.25], foreL: [-1.5, 0, 0], armR: [-0.95 * s, 0, -0.25], foreR: [-1.5, 0, 0],
    hips: [0, s * 0.12, 0], _bob: Math.abs(c) * 0.14,
  };
}

// ── 투구 (투수 기준: 홈이 +z, 오른손 투수) ── 0.0 준비 → 0.7 다리 들기 → 1.15 내딛기 → 1.30 공 놓기 → 1.6 마무리 → 2.6 준비로
const PT = {
  yaw: track([[0, 0], [0.25, -0.2], [0.7, -1.25], [1.05, -1.1], [1.3, 0.2], [1.6, 0.55], [2.2, 0.2], [2.6, 0]]),
  lean: track([[0, 0.03], [0.7, -0.12], [1.05, 0.05], [1.3, 0.5], [1.6, 0.75], [2.2, 0.15], [2.6, 0.03]]),
  dz: track([[0, 0], [0.7, -0.05], [1.15, 0.45], [1.3, 0.55], [1.6, 0.65], [2.0, 0.6], [2.6, 0]]),
  legL: track([[0, [0, 0, 0.05]], [0.3, [-0.3, 0, 0.05]], [0.7, [-1.55, 0, 0.12]], [0.95, [-1.2, 0, 0.3]], [1.15, [-0.75, 0, 0.12]], [1.3, [-0.85, 0, 0.08]], [1.6, [-0.65, 0, 0.08]], [2.2, [-0.15, 0, 0.05]], [2.6, [0, 0, 0.05]]]),
  shinL: track([[0, 0], [0.3, 0.4], [0.7, 1.75], [0.95, 1.2], [1.15, 0.45], [1.3, 0.35], [1.6, 0.45], [2.2, 0.15], [2.6, 0]]),
  legR: track([[0, [0, 0, -0.05]], [0.7, [-0.15, 0, -0.05]], [1.15, [0.45, 0, -0.12]], [1.3, [0.8, 0, -0.12]], [1.6, [0.25, 0, -0.1]], [2.2, [0, 0, -0.05]], [2.6, [0, 0, -0.05]]]),
  shinR: track([[0, 0], [0.7, 0.3], [1.15, 0.5], [1.3, 1.1], [1.6, 1.7], [1.9, 0.6], [2.6, 0]]),
  handR: track([[0, [-0.05, 1.55, 0.36]], [0.7, [0.0, 1.62, 0.28]], [0.95, [-0.35, 1.45, -0.45]], [1.12, [-0.55, 1.95, -0.5]], [1.24, [-0.38, 2.15, 0.15]], [1.3, [-0.22, 2.0, 0.8]], [1.42, [0.05, 1.35, 1.0]], [1.6, [0.35, 0.95, 0.75]], [2.2, [0.15, 1.3, 0.45]], [2.6, [-0.05, 1.55, 0.36]]]),
  handL: track([[0, [0.07, 1.55, 0.38]], [0.7, [0.05, 1.62, 0.3]], [1.0, [0.35, 1.7, 0.8]], [1.3, [0.42, 1.35, 0.25]], [1.6, [0.36, 1.15, 0.15]], [2.2, [0.15, 1.4, 0.4]], [2.6, [0.07, 1.55, 0.38]]]),
};
const PITCH_REL = 1.3, PITCH_END = 2.6;

// ── 타자 스윙 (타자 기준: 앞 +z, 투수 쪽 +x) — 0초 = 배트에 맞는 순간 ──
const SW = {
  grip: track([[-9, [-0.18, 1.78, 0.34]], [-0.42, [-0.18, 1.78, 0.34]], [-0.22, [-0.32, 1.86, 0.2]], [-0.1, [-0.14, 1.58, 0.48]], [0, [0.16, 1.2, 0.6]], [0.1, [0.38, 1.3, 0.36]], [0.28, [0.22, 1.7, 0.0]], [1.1, [0.2, 1.72, -0.02]], [1.7, [-0.18, 1.78, 0.34]], [9, [-0.18, 1.78, 0.34]]]),
  dir: track([[-9, [-0.28, 0.88, -0.42]], [-0.42, [-0.28, 0.88, -0.42]], [-0.22, [-0.45, 0.72, -0.55]], [-0.1, [-0.55, 0.28, -0.8]], [0, [0.15, 0.04, 1]], [0.1, [1, 0.12, -0.2]], [0.28, [0.25, 0.55, -0.8]], [1.1, [0.2, 0.6, -0.78]], [1.45, [0.1, 1, -0.4]], [1.7, [-0.28, 0.88, -0.42]], [9, [-0.28, 0.88, -0.42]]]),
  yaw: track([[-9, -0.32], [-0.42, -0.32], [-0.22, -0.45], [-0.08, -0.1], [0, 0.55], [0.12, 1.05], [0.3, 1.2], [1.1, 1.2], [1.7, -0.32], [9, -0.32]]),
  legL: track([[-9, [-0.25, 0, 0.22]], [-0.4, [-0.25, 0, 0.22]], [-0.26, [-0.7, 0, 0.12]], [-0.12, [-0.15, 0, 0.32]], [0, [-0.05, 0, 0.32]], [1.1, [-0.05, 0, 0.32]], [1.7, [-0.25, 0, 0.22]], [9, [-0.25, 0, 0.22]]]),
  shinL: track([[-9, 0.45], [-0.4, 0.45], [-0.26, 1.0], [-0.12, 0.25], [0, 0.1], [1.1, 0.1], [1.7, 0.45], [9, 0.45]]),
  legR: track([[-9, [-0.25, 0, -0.22]], [-0.1, [-0.25, 0, -0.22]], [0.05, [-0.1, 0.5, -0.25]], [0.3, [0.05, 0.9, -0.15]], [1.1, [0.05, 0.9, -0.15]], [1.7, [-0.25, 0, -0.22]], [9, [-0.25, 0, -0.22]]]),
  shinR: track([[-9, 0.5], [-0.1, 0.5], [0.05, 0.75], [0.3, 0.6], [1.1, 0.6], [1.7, 0.5], [9, 0.5]]),
};
const BATLEN = 1.25;
function batterPose(t) {
  const y = SW.yaw(t);
  return { pose: { hips: [0, y * 0.55, 0], spine: [0.2, y * 0.25, 0], chest: [0, y * 0.25, 0], head: [-0.05, 1.3 - y * 0.85, 0], legL: SW.legL(t), shinL: [SW.shinL(t), 0, 0], legR: SW.legR(t), shinR: [SW.shinR(t), 0, 0] }, grip: V(...SW.grip(t)), dir: V(...SW.dir(t)).normalize() };
}

// ── 장면 ──
export function createClassic(host, { say = () => {}, sfx = () => {}, at = () => {}, onScore = () => {}, onCount = () => {}, onSpeed = () => {}, onHR = () => {}, onCut = () => {} }) {
  const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  host.appendChild(r.domElement);
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 16 / 9, 0.1, 500);
  sc.background = new THREE.Color(0x8ec9f2); sc.fog = new THREE.Fog(0xb6dcf5, 120, 260);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x88aa66, 1.9));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008;
  sc.add(sun, sun.target);
  const setSun = (cx, cz, span) => { sun.position.set(cx - 12, 30, cz - 10); sun.target.position.set(cx, 0, cz); Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 100 }); sun.shadow.camera.updateProjectionMatrix(); };
  const st = buildField(sc);
  const { B1, B2, B3, HOME, D, MOUND } = st;

  const add = (p, x, z, ry, y = 0) => { p.root.position.set(x, y, z); p.root.rotation.y = ry; sc.add(p.root); return p; };
  const pitcher = add(makeToy({ team: 'away', role: 'pitcher', num: '21' }), 0, MOUND, 0, 0.36);
  const batter = add(makeToy({ team: 'home', role: 'batter', num: '4', face: 1 }), -1.45, 0.05, Math.PI / 2);
  const catcher = add(makeToy({ team: 'away', role: 'catcher', num: '2' }), 0.05, 1.3, Math.PI);
  const ump = add(makeToy({ team: 'ump', role: 'ump' }), 0.25, 2.35, Math.PI);
  const runner1 = add(makeToy({ team: 'home', role: 'runner', num: '7' }), 0, 0, 0), runner3 = add(makeToy({ team: 'home', role: 'runner', num: '1' }), 0, 0, 0);
  const FP = { '1B': [B1.x - 2.2, B1.z - 3.2, '3'], '2B': [6.5, -2 * D + 4.5, '4'], SS: [-7, -2 * D + 4.5, '6'], '3B': [B3.x + 2.2, B3.z - 3.2, '5'], LF: [-18, -37, '7'], CF: [0, -41, '8'], RF: [18, -37, '9'] };
  const fielders = Object.entries(FP).map(([k, [x, z, n]], i) => ({ k, i, p: add(makeToy({ team: 'away', role: 'fielder', num: n }), x, z, 0), home: V(x, 0, z) }));
  const bat = new THREE.Group();
  { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.4, 6), mat(0x3a2618)); h.position.y = 0.2; bat.add(h);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.035, BATLEN - 0.4, 7), mat(0xe2b57a)); b.position.y = 0.4 + (BATLEN - 0.4) / 2; bat.add(b);
    bat.traverse((o) => { if (o.isMesh) o.castShadow = true; }); }
  batter.root.add(bat);
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  sc.add(ball); ball.visible = false;
  const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.005, 1, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false }));
  sc.add(trail); trail.visible = false;
  const shadowBall = new THREE.Mesh(new THREE.CircleGeometry(0.1, 8), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }));
  shadowBall.rotation.x = -Math.PI / 2; sc.add(shadowBall); shadowBall.visible = false;
  const fx = fireworks(sc);

  // ── 카메라 컷 ── 중계: 투수 왼쪽 뒤에서 망원으로 (투수는 크게 앞에, 타자·포수는 가운데)
  let cutName = 'main';
  const look = V(), camPos = V();
  function cut(n) {
    cutName = n;
    if (n === 'main') { cam.fov = 17; cam.position.set(-1.5, 3.35, MOUND - 7.2); look.set(-0.35, 1.45, 0); cam.lookAt(look); setSun(0, -6, 16); }
    else setSun(0, -18, 46);
    cam.updateProjectionMatrix(); onCut(n);
  }
  function resize() { const w = host.clientWidth || 640, h = host.clientHeight || 360; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }

  // ── 진행 ──
  const FLY = 0.46;
  const plan = [{ k: 'ball' }, { k: 'miss' }, { k: 'hr' }];
  const G = { home: 2, away: 3, b: 0, s: 0, o: 2 };
  let T = 0, ph = 'set', pt = 0, step = 0, swingAt = null, hit = null, trot = null, batDrop = false, catchPop = 0, cheer = 0;
  const ballFrom = V(), ballTo = V();
  function reset() {
    G.home = 2; G.b = 0; G.s = 0; onScore(G.home, G.away); onCount(G);
    step = 0; hit = null; trot = null; batDrop = false; swingAt = null; cheer = 0; ball.visible = false; trail.visible = false; shadowBall.visible = false; fx.reset();
    batter.root.position.set(-1.45, 0, 0.05); batter.root.rotation.y = Math.PI / 2; batter.dropY = 0; if (bat.parent !== batter.root) batter.root.add(bat);
    runner1.root.position.set(B1.x - 1.2, 0, B1.z + 0.6); runner1.root.rotation.y = -Math.PI * 0.75;
    runner3.root.position.set(B3.x + 1.2, 0, B3.z + 0.6); runner3.root.rotation.y = Math.PI * 0.75;
    fielders.forEach((f) => { f.p.root.position.copy(f.home); f.p.root.rotation.y = 0; f.moved = false; });
    cut('main'); say('7회말 2사 1, 3루! 한 점 뒤진 한강 매화, 4번 타자가 들어서요.');
    ph = 'set'; pt = 0;
  }
  function trailOn(from, to) {
    const d = to.clone().sub(from), len = Math.min(d.length(), 1.6); if (len < 0.05) { trail.visible = false; return; }
    trail.visible = true; trail.scale.set(1, len, 1); d.normalize(); trail.position.copy(to).addScaledVector(d, -len / 2); trail.quaternion.setFromUnitVectors(V(0, 1, 0), d.negate());
  }
  const pitchT = () => (ph === 'pitch' ? pt : ph === 'after' ? PITCH_REL + FLY + pt : hit ? PITCH_REL + FLY * 0.86 + hit.t : 0);

  function frame(dt, noRender) {
    dt = Math.min(dt, 1 / 20); T += dt; pt += dt;
    const cur = plan[Math.min(step, plan.length - 1)];
    if (ph === 'set' && pt > (step === 0 ? 2.6 : 1.4)) { ph = 'pitch'; pt = 0; swingAt = null; }
    // ─ 투수 (코드 동작 + 두 손 IK) ─
    const tp = Math.min(pitchT(), PITCH_END), dz = PT.dz(tp);
    pitcher.pose({ hips: [0, PT.yaw(tp), 0], spine: [PT.lean(tp), 0, 0], head: [-0.05, -PT.yaw(tp) * 0.85, 0], legL: PT.legL(tp), shinL: [PT.shinL(tp), 0, 0], legR: PT.legR(tp), shinR: [PT.shinR(tp), 0, 0], dz });
    const pR = pitcher.root;
    pitcher.reach('R', pR.localToWorld(V(...PT.handR(tp)).add(V(0, 0, dz))), pR.localToWorld(V(-1, 0.8, -0.4 + dz)));
    pitcher.reach('L', pR.localToWorld(V(...PT.handL(tp)).add(V(0, 0, dz))), pR.localToWorld(V(1, 0.6, dz)));
    if (ph === 'pitch') {
      if (pt >= PITCH_REL && !ball.visible && !hit) {
        pitcher.J.handR.getWorldPosition(ballFrom); ball.visible = true; shadowBall.visible = true;
        catcher.root.localToWorld(ballTo.set(-0.05, 0.95, 0.62));
        if (cur.k === 'ball') ballTo.x += 0.55; if (cur.k === 'miss') ballTo.y -= 0.3;
        onSpeed(138 + Math.floor(Math.random() * 13));
        if (cur.k === 'hr') at('bat', FLY * 0.86 - (pt - PITCH_REL), 1); else at('mitt', FLY - (pt - PITCH_REL), 0.75);
        if (cur.k !== 'ball') swingAt = T + FLY * (cur.k === 'hr' ? 0.86 : 0.93) - (pt - PITCH_REL);
      }
      if (ball.visible && !hit) {
        const k = (pt - PITCH_REL) / FLY;
        ball.position.lerpVectors(ballFrom, ballTo, Math.min(k, 1)); ball.position.y += Math.sin(clamp01(k) * Math.PI) * 0.2;
        trailOn(ballFrom, ball.position);
        if (cur.k === 'hr' && k >= 0.86) startHit();
        else if (k >= 1) {
          ball.visible = false; trail.visible = false; shadowBall.visible = false; catchPop = 0.18;
          if (cur.k === 'ball') { G.b++; say('초구, 바깥쪽으로 빠졌어요. 볼!'); } else { G.s++; say('헛스윙! 뚝 떨어지는 공이었어요.'); }
          onCount(G); ph = 'after'; pt = 0;
        }
      }
    }
    if (ph === 'after' && pt > PITCH_END - PITCH_REL - FLY + 0.4) { step++; ph = 'set'; pt = 0; }
    // ─ 타자 ─
    if (!trot) {
      const bp = batterPose(swingAt != null ? T - swingAt : -9);
      batter.pose(bp.pose);
      if (!batDrop) {
        const grip = bp.grip, dir = bp.dir;
        bat.position.copy(grip).addScaledVector(dir, -0.15); bat.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
        const elb = batter.root.localToWorld(V(0, 0.6, 0.35));
        batter.reach('L', batter.root.localToWorld(grip.clone().addScaledVector(dir, -0.05)), elb);
        batter.reach('R', batter.root.localToWorld(grip.clone().addScaledVector(dir, 0.08)), elb);
      }
    }
    // ─ 포수 · 심판 ─
    catchPop = Math.max(0, catchPop - dt);
    catcher.pose({ spine: [0.35, 0, 0], head: [-0.3, 0, 0], legL: [-1.45, 0, 0.45], shinL: [2.3, 0, 0], footL: [-0.7, 0, 0], legR: [-1.45, 0, -0.45], shinR: [2.3, 0, 0], footR: [-0.7, 0, 0] });
    const mt = catcher.root.localToWorld(V(0.05, 0.98, 0.62));
    if (ball.visible && !hit && ph === 'pitch') mt.lerp(ballTo, smooth((pt - PITCH_REL) / FLY));
    if (catchPop > 0) mt.add(V(0, 0, 0.14 * catchPop / 0.18).applyQuaternion(catcher.root.quaternion));
    catcher.reach('L', mt, catcher.root.localToWorld(V(0.8, 0.5, 0.2)));
    catcher.reach('R', catcher.root.localToWorld(V(-0.4, 0.88, 0.25)), catcher.root.localToWorld(V(-0.9, 1.0, 0)));
    ump.pose({ spine: [0.55, 0, 0], head: [-0.45, 0, 0], legL: [-0.85, 0, 0.3], shinL: [1.3, 0, 0], legR: [-0.85, 0, -0.3], shinR: [1.3, 0, 0] });
    ump.reach('L', ump.root.localToWorld(V(0.3, 0.95, 0.42)), ump.root.localToWorld(V(0.8, 1.2, 0)));
    ump.reach('R', ump.root.localToWorld(V(-0.3, 0.95, 0.42)), ump.root.localToWorld(V(-0.8, 1.2, 0)));
    // ─ 수비 · 주자 ─
    if (hit) hitFrame(dt);
    fielders.forEach((f) => { if (!f.moved) { f.p.pose(READY(T, f.i)); if (hit) f.p.root.lookAt(ball.position.x, 0, ball.position.z); } });
    if (!trot) for (const rr of [runner1, runner3]) rr.pose({ ...READY(T, 2), armL: [-0.3, 0, 0.5], armR: [-0.3, 0, -0.5] });
    if (ball.visible) shadowBall.position.set(ball.position.x, 0.02, ball.position.z);
    fx.update(dt); cheer = Math.max(0, cheer - dt * 0.12); st.update(T, cheer);
    if (!noRender) r.render(sc, cam);
  }

  function startHit() { hit = { t: 0, p0: ball.position.clone(), land: V(-21, 8.5, -60), apex: 24, dur: 2.8, over: false }; say('쳤습니다! 크게, 크게~'); cheer = 1; ph = 'hit'; pt = 0; }
  function hitFrame(dt) {
    hit.t += dt; const t = hit.t, k = Math.min(1, t / hit.dur);
    const p = V().lerpVectors(hit.p0, hit.land, k); p.y = hit.p0.y + (hit.land.y - hit.p0.y) * k + 4 * hit.apex * k * (1 - k);
    if (!hit.over) { trailOn(ball.position.clone(), p); ball.position.copy(p); }
    if (t > 0.45 && cutName === 'main') {
      cut('follow'); camPos.set(2.4, 3.4, 8); look.copy(ball.position); cam.fov = 40;
      batDrop = true; const wp = bat.getWorldPosition(V()), wq = bat.getWorldQuaternion(new THREE.Quaternion());
      sc.add(bat); bat.position.copy(wp); bat.quaternion.copy(wq); bat.userData.v = V(0, 2.2, 0).add(V(-1.5, 0, 0.5).applyQuaternion(batter.root.quaternion));
      trot = makeTrot(); fielders.forEach((f) => { if (f.k === 'LF' || f.k === 'CF') f.moved = true; });
    }
    if (cutName === 'follow') {
      look.lerp(V(ball.position.x * 0.9, Math.min(ball.position.y * 0.45 + 2.5, 11), ball.position.z), 1 - Math.exp(-dt * 5));
      camPos.lerp(V(4, 7 + Math.min(t, 2.5) * 1.6, 13), 1 - Math.exp(-dt * 1.1));
      cam.position.copy(camPos); cam.fov = THREE.MathUtils.lerp(cam.fov, 52, 1 - Math.exp(-dt * 2)); cam.lookAt(look); cam.updateProjectionMatrix();
      fielders.forEach((f) => {
        if (!f.moved) return;
        const tgt = V(hit.land.x * (f.k === 'LF' ? 0.78 : 0.45), 0, -47), d = tgt.clone().sub(f.p.root.position);
        if (d.length() > 0.5 && !hit.over) { d.normalize(); f.p.root.position.addScaledVector(d, dt * 7.5); f.p.root.rotation.y = Math.atan2(d.x, d.z); f.p.pose(RUN(T, 1.1)); }
        else { f.p.root.lookAt(ball.position.x, 0, ball.position.z); f.p.pose({ ...IDLE(T, f.i), head: [-0.7, 0, 0] }); }
      });
    }
    if (!hit.over && k >= 1) {
      hit.over = true; ball.visible = false; trail.visible = false; shadowBall.visible = false;
      onHR(); sfx('homerun', 0.9); cheer = 1;
      fx.burst(hit.land.clone().add(V(0, 10, 0))); fx.burst(V(16, 24, -62)); setTimeout(() => hit && fx.burst(V(-30, 22, -50)), 450); setTimeout(() => hit && fx.burst(V(2, 28, -66)), 900);
      say('넘어갑니다~! 역전 3점 홈런!');
    }
    if (hit.over && cutName === 'follow' && t > hit.dur + 1.5) { cut('wide'); camPos.set(-8, 15, 20); look.set(0, 0, -12); cam.fov = 44; }
    if (cutName === 'wide') {
      camPos.lerp(V(-2, 13, 16), 1 - Math.exp(-dt * 0.35)); look.lerp(V(trot.focus.x * 0.6, 0, trot.focus.z * 0.6 - 5), 1 - Math.exp(-dt * 1.5));
      cam.position.copy(camPos); cam.lookAt(look); cam.updateProjectionMatrix();
      fielders.forEach((f) => { if (f.moved) f.p.pose({ ...IDLE(T, f.i), spine: [0.3, 0, 0], head: [0.35, 0, 0] }); });
    }
    if (batDrop) {
      const v = bat.userData.v;
      if (bat.position.y > 0.06 || v.y > 0) { v.y -= 12 * dt; bat.position.addScaledVector(v, dt); bat.rotateX(dt * 7); }
      else { bat.position.y = 0.06; bat.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0.8)), 1 - Math.exp(-dt * 12)); }
    }
    if (trot) trotFrame(dt);
  }
  function makeTrot() {
    const path = (p, bases) => [p.root.position.clone(), ...bases];
    return { runners: [
      { p: batter, path: path(batter, [B1, B2, B3, HOME]), speed: 9.5, wait: 0.35, k: 0, i: 0 },
      { p: runner1, path: path(runner1, [B2, B3, HOME]), speed: 9, wait: 0.15, k: 0, i: 0 },
      { p: runner3, path: path(runner3, [HOME]), speed: 6.5, wait: 0.05, k: 0, i: 0 },
    ], focus: V(), done: false, t: 0 };
  }
  function trotFrame(dt) {
    trot.t += dt; let all = true; const f = V(); let n = 0;
    for (const rr of trot.runners) {
      const root = rr.p.root;
      if (rr.i >= rr.path.length - 1) { rr.p.dropY = 0; rr.p.pose({ ...IDLE(T, 1), armL: [-2.7 + Math.sin(T * 8) * 0.2, 0, 0.3], armR: [-2.7 - Math.sin(T * 8) * 0.2, 0, -0.3], foreL: [-0.1, 0, 0], foreR: [-0.1, 0, 0] }); continue; }
      all = false; f.add(root.position); n++;
      if (trot.t < rr.wait) { rr.p.pose(RUN(T, 0.5)); continue; }
      const a = rr.path[rr.i], b = rr.path[rr.i + 1], seg = Math.max(0.01, a.distanceTo(b));
      rr.k += dt * rr.speed / seg; root.position.lerpVectors(a, b, Math.min(1, rr.k));
      const yaw = Math.atan2(b.x - a.x, b.z - a.z); root.rotation.y += Math.atan2(Math.sin(yaw - root.rotation.y), Math.cos(yaw - root.rotation.y)) * Math.min(1, dt * 10);
      const rp = RUN(T, rr.speed / 8.5); rr.p.dropY = -rp._bob * 0.6; rr.p.pose(rp);
      if (rr.k >= 1) { rr.k = 0; rr.i++; if (b === HOME) { G.home++; onScore(G.home, G.away); sfx('cheer', 0.6); cheer = 1; say(G.home === 3 ? '3루 주자 홈인! 동점이에요!' : G.home === 4 ? '1루 주자도 들어와요! 역전!' : '타자까지 홈인! 5대 3, 경기를 뒤집었어요!'); } }
    }
    if (n) trot.focus.copy(f.divideScalar(n));
    if (all && !trot.done) { trot.done = true; trot.end = trot.t; }
    if (trot.done && trot.t - trot.end > 2.8) reset();
  }

  // 말풍선 옆 얼굴 초상: 같은 방식 캐릭터를 한 번 찍어 그림으로
  function portrait(opts, size = 160) {
    const t = makeToy(opts); t.pose(IDLE(0));
    const s2 = new THREE.Scene(); s2.add(new THREE.HemisphereLight(0xffffff, 0x998866, 2.4)); const d = new THREE.DirectionalLight(0xffffff, 1.2); d.position.set(1, 3, 4); s2.add(d); s2.add(t.root);
    const c = new THREE.PerspectiveCamera(24, 1, 0.1, 50); c.position.set(0, 2.25, 4.6); c.lookAt(0, 2.2, 0);
    const rr = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); rr.setSize(size, size); rr.outputColorSpace = THREE.SRGBColorSpace; rr.render(s2, c);
    const url = rr.domElement.toDataURL(); rr.dispose(); rr.forceContextLoss?.(); return url;
  }

  reset();
  return {
    frame, resize, reset, portrait,
    lowPower() { r.setPixelRatio(1); r.shadowMap.enabled = false; resize(); },
    debug: { get ph() { return ph; }, get cut() { return cutName; }, get t() { return T; }, P: { pitcher, batter, catcher, ump }, cam },
  };
}

// ── 단색 저폴리 구장 ──
function buildField(sc) {
  const g = new THREE.Group(); sc.add(g);
  const add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m; };
  const box = (w, h, d, c, x, y, z) => { const b = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)), x, y, z); b.receiveShadow = true; return b; };
  const flat = (geo, c, x, z, y = 0.01) => { const o = add(new THREE.Mesh(geo, mat(c)), x, y, z); o.rotation.x = -Math.PI / 2; o.receiveShadow = true; return o; };
  const MOUND = -14, BASE = 20.5, D = BASE / Math.SQRT2;
  const B1 = V(D, 0, -D), B2 = V(0, 0, -2 * D), B3 = V(-D, 0, -D), HOME = V(0, 0, 0);
  const grass = new THREE.Group(); g.add(grass);
  for (let i = -12; i < 14; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(260, 6), mat(i % 2 ? 0x4fbf4a : 0x5fcf55)); m.rotation.x = -Math.PI / 2; m.position.set(0, 0, -i * 6 + 20); m.receiveShadow = true; grass.add(m); }
  grass.rotation.y = Math.PI / 4;
  const DIRT = 0xd9a66b;
  flat(new THREE.CircleGeometry(4.8, 16), DIRT, 0, 0, 0.02);
  flat(new THREE.RingGeometry(2 * D * 0.86, 2 * D * 1.12, 24, 1, Math.PI * 1.25, Math.PI * 0.5), DIRT, 0, 0, 0.012);
  for (const b of [B1, B2, B3]) flat(new THREE.CircleGeometry(2.4, 12), DIRT, b.x, b.z, 0.015);
  for (const [a, b] of [[HOME, B1], [B1, B2], [B2, B3], [B3, HOME]]) { const m = flat(new THREE.PlaneGeometry(1.9, a.distanceTo(b)), DIRT, (a.x + b.x) / 2, (a.z + b.z) / 2, 0.014); m.rotation.z = Math.atan2(-(b.x - a.x), -(b.z - a.z)); }
  const mound = add(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 0.36, 12), mat(DIRT)), 0, 0.18, MOUND); mound.receiveShadow = true;
  box(0.7, 0.06, 0.18, COL.white, 0, 0.39, MOUND + 0.2);
  for (const s of [1, -1]) flat(new THREE.PlaneGeometry(0.16, 120), COL.white, s * 42.4, -42.4, 0.03).rotation.z = -s * Math.PI / 4;
  for (const s of [1, -1]) for (const [w, h, x, z] of [[1.3, 0.1, 0, 1.15], [1.3, 0.1, 0, -1.15], [0.1, 2.3, 0.65, 0], [0.1, 2.3, -0.65, 0]]) flat(new THREE.PlaneGeometry(w, h), COL.white, s * 1.35 + x, z, 0.03);
  const plate = new THREE.Shape([[-0.32, 0], [0.32, 0], [0.32, -0.3], [0, -0.55], [-0.32, -0.3]].map(([x, y]) => new THREE.Vector2(x, y)));
  flat(new THREE.ShapeGeometry(plate), COL.white, 0, -0.3, 0.04);
  for (const b of [B1, B2, B3]) box(0.55, 0.12, 0.55, COL.white, b.x, 0.06, b.z).rotation.y = Math.PI / 4;
  // 관중: 단순한 점무늬 관중석
  const crowdTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#4a5a8a'; x.fillRect(0, 0, 256, 64); const cols = ['#f4ead2', '#b3333b', '#2a3f86', '#f2c94c', '#ffffff', '#f2b58c']; for (let i = 0; i < 420; i++) { x.fillStyle = cols[Math.floor(Math.random() * cols.length)]; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 64, 2.2 + Math.random() * 1.6, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const fans = [];
  const stand = (width, rows) => {
    const s = new THREE.Group();
    for (let i = 0; i < rows; i++) {
      const y = 2.6 + i * 1.6, z = -(i * 2.1 + 1.2);
      const stp = new THREE.Mesh(new THREE.BoxGeometry(width, 0.3, 2.1), mat(0x6d7a99)); stp.position.set(0, y - 0.15, z); s.add(stp);
      const t = crowdTex.clone(); t.repeat.set(width / 10, 1); t.offset.x = Math.random(); t.needsUpdate = true;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(width, 1.6), new THREE.MeshBasicMaterial({ map: t })); m.position.set(0, y + 0.75, z + 0.4); s.add(m); fans.push({ m, y: y + 0.75, ph: Math.random() * 6 });
    }
    const back = new THREE.Mesh(new THREE.BoxGeometry(width, rows * 1.6 + 3, 0.6), mat(0x55607d)); back.position.set(0, (rows * 1.6 + 3) / 2, -(rows * 2.1 + 1.6)); s.add(back);
    return s;
  };
  const place = (s, x, z) => { s.position.set(x, 0, z); s.rotation.y = Math.atan2(-x, -z); g.add(s); };
  box(46, 2.6, 0.5, 0x2e8b57, 0, 1.3, 9.5); box(46, 0.2, 0.7, COL.gold, 0, 2.65, 9.5);   // 홈 뒤 벽
  place(stand(48, 7), 0, 10.2);
  for (const s of [-1, 1]) { const ss = stand(34, 6); ss.position.set(s * 30, 0, 2); ss.rotation.y = -s * Math.PI / 2 * 0.85; g.add(ss); }
  const FR = 54;
  for (let a = -45; a < 45; a += 5) { const t = (a + 2.5) * Math.PI / 180, x = -Math.sin(t) * FR, z = -Math.cos(t) * FR; box(4.75, 3, 0.4, 0x2e8b57, x, 1.5, z).rotation.y = t; box(4.75, 0.18, 0.5, COL.gold, x, 3.05, z).rotation.y = t; }
  for (const s of [-1, 1]) box(0.35, 16, 0.35, COL.gold, s * FR * Math.SQRT1_2, 8, -FR * Math.SQRT1_2);
  for (const a of [-0.66, -0.22, 0.22, 0.66]) place(stand(30, 7), -Math.sin(a) * (FR + 2), -Math.cos(a) * (FR + 2));
  box(22, 12, 1.2, 0x1f3a2a, 0, 20, -FR - 22); box(19, 8.5, 0.2, 0x0f1b14, 0, 20.5, -FR - 21.3);
  box(2, 14, 1, 0x1f3a2a, -6, 7, -FR - 22); box(2, 14, 1, 0x1f3a2a, 6, 7, -FR - 22);
  for (let i = 0; i < 10; i++) { const a = -1.1 + i * 0.245, R = FR + 26; const tr = add(new THREE.Group(), -Math.sin(a) * R, 0, -Math.cos(a) * R); const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 5, 6), mat(0x7a5232)); trunk.position.y = 2.5; tr.add(trunk); const top = new THREE.Mesh(new THREE.IcosahedronGeometry(4.2, 0), mat(0x3f9a3a)); top.position.y = 8; tr.add(top); }
  return { group: g, B1, B2, B3, HOME, D, MOUND, update(T, cheer) { fans.forEach((f) => { f.m.position.y = f.y + Math.abs(Math.sin(T * (4 + cheer * 7) + f.ph)) * (0.03 + cheer * 0.3); }); } };
}

// ── 불꽃놀이 ──
function fireworks(sc) {
  const N = 900, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.9, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  pts.frustumCulled = false; sc.add(pts);
  const palette = [[1, 0.85, 0.4], [1, 0.4, 0.35], [1, 1, 0.95], [0.55, 0.75, 1]];
  let next = 0; for (let i = 0; i < N; i++) pos[i * 3 + 1] = -999;
  return {
    reset() { for (let i = 0; i < N; i++) { life[i] = 0; pos[i * 3 + 1] = -999; } geo.attributes.position.needsUpdate = true; },
    burst(at) { const c = palette[Math.floor(Math.random() * palette.length)]; for (let k = 0; k < 180; k++) { const i = next; next = (next + 1) % N; const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, s = 9 + Math.random() * 5, q = Math.sqrt(1 - u * u); pos.set([at.x, at.y, at.z], i * 3); vel.set([q * Math.cos(th) * s, u * s, q * Math.sin(th) * s], i * 3); col.set(c, i * 3); life[i] = 1.6 + Math.random() * 0.6; } },
    update(dt) { for (let i = 0; i < N; i++) { if (life[i] <= 0) continue; life[i] -= dt; vel[i * 3 + 1] -= 6 * dt; for (let a = 0; a < 3; a++) { vel[i * 3 + a] *= 1 - dt * 1.2; pos[i * 3 + a] += vel[i * 3 + a] * dt; } if (life[i] <= 0) pos[i * 3 + 1] = -999; } geo.attributes.position.needsUpdate = true; },
  };
}
