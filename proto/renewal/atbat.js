// 진짜 3D 타석 한 장면 (시제품)
// 투구(모델에 든 투구 동작) → 볼 → 헛스윙 → 홈런 스윙(뼈를 직접 움직이는 스윙) → 타구 추적 → 주루·득점 → 반복
// 중계 화면(투수 뒤)은 2안 구장 그림 위에 3D 선수만 그리고, 타구 뒤부터는 3D 구장 전체를 그려요.
// 호출: proto/renewal/atbat.html 하나뿐. 지금 게임(js/three/*)과 세이브는 읽지도 바꾸지도 않아요.
import * as THREE from '../../lib/three/three.module.min.js';
import { GLTFLoader } from '../../lib/three/addons/GLTFLoader.js';
import { clone as skClone } from '../../lib/three/addons/SkeletonUtils.js';

const H = 2.75;                    // 선수 키 (구장 단위)
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp01 = (t) => Math.max(0, Math.min(1, t));
const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };

// ── 키프레임: [[시간, 값(숫자|배열)], …] 을 캣멀롬으로 부드럽게 ──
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

// ── 유니폼 다시 칠하기 (원정·심판) ── 크림색 옷감과 진한 빨강 장식만 골라 부드럽게 바꿔요 (피부·볼터치·머리는 그대로)
function recolor(map, kind) {
  const img = map.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  const cloth = kind === 'ump' ? [70, 72, 80] : [40, 58, 104], trim = kind === 'ump' ? [24, 25, 30] : [228, 222, 206];
  const ss = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < a.length; i += 4) {
    const r = a[i], gg = a[i + 1], b = a[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx ? (mx - mn) / mx : 0;
    let hue = 0; if (mx > mn) { if (mx === r) hue = 60 * (((gg - b) / (mx - mn)) % 6); else if (mx === gg) hue = 60 * ((b - r) / (mx - mn) + 2); else hue = 60 * ((r - gg) / (mx - mn) + 4); } if (hue < 0) hue += 360;
    const wC = ss(0.335, 0.27, sat) * ss(16.5, 22, hue) * ss(46, 40, hue) * ss(45, 80, mx);   // 크림 옷감: 색조 20~40°, 채도 0.3 아래 (피부는 채도 0.35 위)
    const wR = ss(0.5, 0.62, sat) * ss(60, 100, mx) * ss(0.42, 0.34, gg / Math.max(1, r)) * (hue < 12 || hue > 330 ? 1 : 0);   // 볼터치(밝은 분홍)는 빼요          // 진한 빨강: 채도 높고 너무 어둡지 않은 것 (신발 제외)
    const l = mx / 235;
    if (wC > 0) { a[i] += (cloth[0] * l - r) * wC; a[i + 1] += (cloth[1] * l - gg) * wC; a[i + 2] += (cloth[2] * l - b) * wC; }
    else if (wR > 0) { const k = Math.min(1.15, mx / 150); a[i] += (trim[0] * k - r) * wR; a[i + 1] += (trim[1] * k - gg) * wR; a[i + 2] += (trim[2] * k - b) * wR; }
  }
  g.putImageData(d, 0, 0);
  // 주의: map.clone()은 그림 원본을 같이 써서 홈 유니폼까지 바뀌어요 → 새 텍스처로
  const t = new THREE.CanvasTexture(c);
  t.flipY = map.flipY; t.colorSpace = map.colorSpace; t.wrapS = map.wrapS; t.wrapT = map.wrapT; t.channel = map.channel; t.anisotropy = 4;
  return t;
}

// ── 선수 하나: 뼈에 '세상 축 기준' 회전을 주고, 모델 동작(투구)과 부드럽게 섞어요 ──
const JN = { hips: 'Hips', spine: 'Spine', chest: 'Spine02', neck: 'neck', head: 'Head', armL: 'LeftArm', foreL: 'LeftForeArm', armR: 'RightArm', foreR: 'RightForeArm', legL: 'LeftUpLeg', shinL: 'LeftLeg', footL: 'LeftFoot', legR: 'RightUpLeg', shinR: 'RightLeg', footR: 'RightFoot' };
// ── 얼굴 파츠 (눈·눈썹·코·입 스티커 그림 한 장) ── [u, v, w, h] (그림 위에서부터)
const FP_META = {"eyeSleepy":[0.0078,0.0645,0.2334,0.1201],"eyeDots":[0.2578,0.0771,0.2344,0.0957],"eyeGoggle":[0.5078,0.0615,0.2344,0.127],"eyeWink":[0.7578,0.0654,0.2344,0.1191],"browUni":[0.0078,0.335,0.2344,0.0791],"browAngry":[0.2578,0.335,0.2334,0.0791],"browThin":[0.5078,0.3467,0.2344,0.0557],"browBushy":[0.7578,0.3389,0.2344,0.0723],"noseButton":[0.0078,0.5352,0.2344,0.1797],"nosePotato":[0.2578,0.5312,0.2344,0.1875],"noseLong":[0.541,0.5078,0.168,0.2344],"noseUp":[0.7578,0.5449,0.2344,0.1592],"mouthLips":[0.0078,0.8076,0.2334,0.1338],"mouthBuck":[0.2578,0.7949,0.2344,0.1602],"mouthGap":[0.5078,0.7998,0.2334,0.1494],"mouthO":[0.7578,0.7598,0.2334,0.2295]};
const EYES = ['eyeSleepy', 'eyeDots', 'eyeGoggle', 'eyeWink'], BROWS = [null, 'browUni', 'browAngry', 'browThin', 'browBushy'], NOSES = [null, 'noseButton', 'nosePotato', 'noseLong', 'noseUp'], MOUTHS = ['mouthLips', 'mouthBuck', 'mouthGap', 'mouthO'];
// 선수 번호 → 늘 같은 얼굴 조합
export function faceFor(n) {
  const h = (k) => { let x = (Math.imul(n + 11, 2654435761) ^ Math.imul(k + 3, 2246822519)) >>> 0; x ^= x >>> 16; x = Math.imul(x, 2146121005) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2221713035) >>> 0; x ^= x >>> 16; return x >>> 0; };
  return { eye: EYES[h(1) % 4], brow: BROWS[h(2) % 5], nose: NOSES[h(3) % 5], mouth: MOUTHS[h(4) % 4], stache: h(5) % 6 === 0 };
}
// 얼굴을 피부 그림(텍스처)에 직접 그려 넣어요 → 고개를 돌려도·옆에서 봐도 얼굴이 머리와 한 몸으로 움직여요
// 모델이 쉬는 자세일 때 각 삼각형의 3D 위치를 '얼굴 정면 평면'으로 옮겨, 그 자리에 들어갈 파츠 그림을 텍스처 칸에 칠해요
// 체형별 얼굴 자리 (발바닥 0 ~ 모자 꼭대기 1 기준 높이, 얼굴 폭은 키 대비) — 기준 그림에서 잰 값
const FACE_AT = { B: { eye: 0.762, brow: 0.808, nose: 0.716, stache: 0.69, mouth: 0.664, w: 0.37 }, C: { eye: 0.77, brow: 0.81, nose: 0.73, stache: 0.705, mouth: 0.685, w: 0.3 } };
function faceFrame(model, B, bodyType) {
  model.updateMatrixWorld(true);
  const top = new THREE.Box3().setFromObject(model).max.y, F = FACE_AT[bodyType] || FACE_AT.B;
  const hp = B.head.getWorldPosition(V());
  return { top, F, r: top * F.w / 2, hc: V(hp.x, top * F.nose, hp.z) };
}
// 머리를 한 덩어리로: 자동으로 붙은 뼈 가중치는 얼굴 아래쪽이 목·가슴에도 걸려 있어서, 고개를 크게 돌리면 얼굴이 늘어나요.
// 턱보다 위(귀 포함) 점은 머리뼈만 따르게 바꾸고, 목 부분만 부드럽게 이어요 (이 선수 몫의 형상만 복사해서 고쳐요)
function rigidHead(model, B, fr) {
  const { r, hc, top, F } = fr, v = V();
  const chin = top * F.mouth - r * 0.55, hy0 = chin - r * 0.35;   // hy0 아래는 그대로, chin 위는 머리뼈 100%
  model.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return;
    const hi = mesh.skeleton.bones.indexOf(B.head); if (hi < 0) return;
    const ni = mesh.skeleton.bones.indexOf(B.neck), arms = new Set(['LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand'].map((nm) => mesh.skeleton.bones.findIndex((b) => b.name === nm)));
    if (!mesh.userData.ownGeo) { mesh.geometry = mesh.geometry.clone(); mesh.userData.ownGeo = true; }
    const si = mesh.geometry.attributes.skinIndex, sw = mesh.geometry.attributes.skinWeight, n = si.count;
    for (let i = 0; i < n; i++) {
      mesh.getVertexPosition(i, v); v.applyMatrix4(mesh.matrixWorld);
      if (v.y < hy0 || Math.hypot(v.x - hc.x, v.z - hc.z) > r * 2.0) continue;
      // 어깨·팔에 걸린 점은 그대로 둬요
      let hn = 0, ar = 0; for (let k = 0; k < 4; k++) { const j = si.getComponent(i, k), w = sw.getComponent(i, k); if (j === hi || j === ni) hn += w; if (arms.has(j)) ar += w; }
      if (ar > 0.05) continue;   // 얼굴 점은 가슴뼈에 걸린 경우가 많아 머리·목 여부로 거르지 않아요
      const a = smooth((v.y - hy0) / (chin - hy0));
      const m = new Map();
      for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k) * (1 - a); if (w > 0) { const j = si.getComponent(i, k); m.set(j, (m.get(j) || 0) + w); } }
      m.set(hi, (m.get(hi) || 0) + a);
      const top4 = [...m.entries()].sort((p, q) => q[1] - p[1]).slice(0, 4), sum = top4.reduce((t, e) => t + e[1], 0) || 1;
      for (let k = 0; k < 4; k++) { const e = top4[k]; si.setComponent(i, k, e ? e[0] : 0); sw.setComponent(i, k, e ? e[1] / sum : 0); }
    }
    si.needsUpdate = true; sw.needsUpdate = true;
  });
}
function faceParts(fr, face) {
  const { top, F, r } = fr, parts = [];
  const put = (name, half, x, yF, w) => {
    const m = FP_META[name]; if (!m) return;
    let [u0, v0, uw, vh] = m; if (half === 'L') uw /= 2; else if (half === 'R') { u0 += uw / 2; uw /= 2; }
    parts.push({ cx: x, cy: top * yF, hw: w / 2, hh: (w * vh / uw) * r / 2, u0, v0, uw, vh });
  };
  put(face.eye, 'L', -0.36, F.eye, 0.52); put(face.eye, 'R', 0.36, F.eye, 0.52);
  if (face.brow) { const ux = face.brow === 'browUni' ? 0.25 : 0.38; put(face.brow, 'L', -ux, F.brow, 0.5); put(face.brow, 'R', ux, F.brow, 0.5); }
  if (face.nose) put(face.nose, null, 0, F.nose, face.nose === 'noseLong' ? 0.3 : 0.4);
  if (face.stache) put('browBushy', null, 0, F.stache, 0.6);
  put(face.mouth, null, 0, F.mouth, face.mouth === 'mouthO' ? 0.38 : 0.85);
  return parts;
}
function bakeFace(model, fr, face, atlas, outSize) {
  const parts = faceParts(fr, face), { r, hc } = fr;
  let yMin = Infinity, yMax = -Infinity; for (const q of parts) { yMin = Math.min(yMin, q.cy - q.hh); yMax = Math.max(yMax, q.cy + q.hh); }
  const done = new Map(), v = V(), d = V();
  model.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.material.map) return;
    const map = mesh.material.map, img = map.image;
    if (!done.has(map)) {
      const W = outSize || img.width, Hh = outSize || img.height, c = document.createElement('canvas'); c.width = W; c.height = Hh;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0, W, Hh);
      done.set(map, { c, g, W, Hh, id: g.getImageData(0, 0, W, Hh) });
    }
    const T = done.get(map), px = T.id.data, W = T.W, Hh = T.Hh;
    const geo = mesh.geometry, n = geo.attributes.position.count, uv = geo.attributes.uv, idx = geo.index;
    const X = new Float32Array(n), Y = new Float32Array(n), ok = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      mesh.getVertexPosition(i, v); v.applyMatrix4(mesh.matrixWorld);
      d.subVectors(v, hc); const L = d.length();
      X[i] = d.x / r; Y[i] = v.y;
      ok[i] = d.z > 0.3 * L && v.y > yMin - 0.05 && v.y < yMax + 0.05 && Math.abs(X[i]) < 1.3 ? 1 : 0;
    }
    const tri = idx ? idx.array : null, tc = tri ? tri.length : n;
    const flip = map.flipY;
    for (let t = 0; t < tc; t += 3) {
      const a = tri ? tri[t] : t, b = tri ? tri[t + 1] : t + 1, c = tri ? tri[t + 2] : t + 2;
      if (!(ok[a] && ok[b] && ok[c])) continue;
      const ax = uv.getX(a) * W, ay = (flip ? 1 - uv.getY(a) : uv.getY(a)) * Hh, bx = uv.getX(b) * W, by = (flip ? 1 - uv.getY(b) : uv.getY(b)) * Hh, cx = uv.getX(c) * W, cy = (flip ? 1 - uv.getY(c) : uv.getY(c)) * Hh;
      const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(den) < 1e-9) continue;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)) - 1), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)) + 1);
      const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)) - 1), y1 = Math.min(Hh - 1, Math.ceil(Math.max(ay, by, cy)) + 1);
      for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
        const sx = xx + 0.5, sy = yy + 0.5;
        const w0 = ((by - cy) * (sx - cx) + (cx - bx) * (sy - cy)) / den, w1 = ((cy - ay) * (sx - cx) + (ax - cx) * (sy - cy)) / den, w2 = 1 - w0 - w1;
        if (w0 < -0.04 || w1 < -0.04 || w2 < -0.04) continue;
        const fx = w0 * X[a] + w1 * X[b] + w2 * X[c], fy = w0 * Y[a] + w1 * Y[b] + w2 * Y[c];
        for (const q of parts) {
          const s2 = (fx - q.cx) / q.hw * 0.5 + 0.5, t2 = (fy - q.cy) / q.hh * 0.5 + 0.5;
          if (s2 < 0 || s2 > 1 || t2 < 0 || t2 > 1) continue;
          const au = Math.min(atlas.w - 1, Math.floor((q.u0 + s2 * q.uw) * atlas.w)), av = Math.min(atlas.h - 1, Math.floor((q.v0 + (1 - t2) * q.vh) * atlas.h));
          const k = (av * atlas.w + au) * 4, al = atlas.d[k + 3] / 255; if (al <= 0.02) continue;
          const o = (yy * W + xx) * 4;
          px[o] += (atlas.d[k] - px[o]) * al; px[o + 1] += (atlas.d[k + 1] - px[o + 1]) * al; px[o + 2] += (atlas.d[k + 2] - px[o + 2]) * al;
        }
      }
    }
  });
  const out = new Map();
  for (const [map, T] of done) {
    T.g.putImageData(T.id, 0, 0);
    const t = new THREE.CanvasTexture(T.c); t.flipY = map.flipY; t.colorSpace = map.colorSpace; t.wrapS = map.wrapS; t.wrapT = map.wrapT; t.channel = map.channel; t.anisotropy = 4;
    out.set(map, t);
  }
  model.traverse((mesh) => { if (mesh.isMesh && out.has(mesh.material.map)) mesh.material.map = out.get(mesh.material.map); });
  return out;
}
// 원래 모자의 챙을 없애요: 이마보다 앞으로 튀어나온 모자 부분의 점들을 머리 안쪽으로 접어 넣어 보이지 않게 (이 선수 몫의 형상만 복사해서 고쳐요)
function removeBrim(model, fr) {
  const { r, hc, top, F } = fr, meshes = []; model.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const hit = new THREE.Raycaster(V(hc.x, top * F.brow - r * 0.05, hc.z + 6), V(0, 0, -1)).intersectObjects(meshes, false)[0];
  const fz = hit ? hit.point.z : hc.z + r * 0.9, v = V();
  for (const mesh of meshes) {
    const pos0 = mesh.geometry.attributes.position, n = pos0.count, W = new Float32Array(n * 3), brim = [], keep = [];
    for (let i = 0; i < n; i++) {
      mesh.getVertexPosition(i, v); v.applyMatrix4(mesh.matrixWorld); W[i * 3] = v.x; W[i * 3 + 1] = v.y; W[i * 3 + 2] = v.z;
      const near = Math.abs(v.x - hc.x) < r * 1.5 && v.y > top * F.eye;
      if (!near) continue;
      if (v.y > top * F.eye + r * 0.12 && v.z > fz + r * 0.06) brim.push(i); else if (v.z <= fz + r * 0.02) keep.push(i);
    }
    if (!brim.length || !keep.length) continue;
    // 챙 점마다 가장 가까운 '머리 쪽' 점 자리로 옮겨요 → 챙이 모자 표면에 납작하게 붙어 사라져요
    if (!mesh.userData.ownGeo) { mesh.geometry = mesh.geometry.clone(); mesh.userData.ownGeo = true; }
    const pos = mesh.geometry.attributes.position;
    for (const i of brim) {
      let best = -1, bd = Infinity; const x = W[i * 3], y = W[i * 3 + 1], z = W[i * 3 + 2];
      for (const j of keep) { const dx = W[j * 3] - x, dy = W[j * 3 + 1] - y, dz = W[j * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = j; } }
      pos.setXYZ(i, pos0.getX(best), pos0.getY(best), pos0.getZ(best));
    }
    pos.needsUpdate = true; mesh.geometry.computeBoundingSphere();
  }
  return fz;
}
// 포수·심판: 헬멧 + 마스크, 타자: 짧은 챙과 귀 보호대가 있는 헬멧 (코드로 만든 소품을 머리뼈에 달아요)
// 모자 꼭대기 근처 점들로 머리 중심을 잡고, 크기는 얼굴 폭 기준 (큰 귀는 빼요)
function headFrame(model, fr) {
  const { r, hc, top } = fr, pts = [], v = V();
  model.traverse((mesh) => { if (!mesh.isMesh) return; const n = mesh.geometry.attributes.position.count; for (let i = 0; i < n; i += 3) { mesh.getVertexPosition(i, v); v.applyMatrix4(mesh.matrixWorld); if (v.y > top - r * 0.5 && Math.abs(v.x - hc.x) < r * 0.9) pts.push(v.clone()); } });
  const c = pts.length ? pts.reduce((a, b) => a.add(b), V()).multiplyScalar(1 / pts.length) : V(hc.x, top - r * 0.3, hc.z);
  const R = r * 1.19;
  return { c, R, cy: top - R * 0.86, cz: c.z - R * 0.09 };
}
function addGear(model, B, fr, gear, kind, fresh = false) {
  const { r, hc, top, F } = fr, g = new THREE.Group();
  const fz = fresh ? 0 : removeBrim(model, fr);
  const hf = headFrame(model, fr), { c, R, cy, cz } = hf;
  const color = gear === 'helmet' ? (kind === 'home' ? 0xa8323a : 0x22335e) : (kind === 'ump' ? 0x1c1d22 : 0x1f2c4a);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: gear === 'helmet' ? 0.22 : 0.4, metalness: 0.1 }); if (gear === 'helmet') mat.userData.kindRole = 'cap';
  const shell = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 18, 0, Math.PI * 2, 0, Math.PI * (gear === 'helmet' ? 0.56 : 0.6)), mat);
  shell.scale.set(1, 0.92, 1.04); shell.position.set(c.x, cy, cz); g.add(shell);
  if (gear === 'helmet') {
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.02, R * 1.02, R * 0.05, 28, 1, false, -0.95, 1.9), mat);
    visor.position.set(c.x, cy - R * 0.16, cz + R * 0.12); visor.rotation.x = 0.12; g.add(visor);
    const flap = new THREE.Mesh(new THREE.SphereGeometry(R * 0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), mat);
    flap.rotation.z = -Math.PI / 2; flap.scale.set(1, 0.55, 1); flap.position.set(c.x + R * 0.86, top * F.eye - r * 0.05, cz - R * 0.04); g.add(flap);
    const logo = new THREE.Mesh(new THREE.CircleGeometry(R * 0.2, 16), new THREE.MeshStandardMaterial({ color: 0xf1e2bf, roughness: 0.5 }));
    logo.position.set(c.x, top - R * 0.55, cz + R * 0.87); logo.rotation.x = -0.45; g.add(logo);
  } else if (!fresh) {
    // 마스크: 얼굴 앞 패드 테두리 + 쇠살, 양옆 끈 (새 머리일 땐 newHead에서 새 얼굴 앞에 달아요)
    const z = Math.max(fz, hc.z + r * 0.6) + r * 0.32;
    const metal = new THREE.MeshStandardMaterial({ color: 0x1d1f24, roughness: 0.35, metalness: 0.6 });
    const pad = new THREE.MeshStandardMaterial({ color: kind === 'ump' ? 0x2a2c33 : 0x1f2c4a, roughness: 0.8 });
    const fw = r * 1.02, fh = r * 1.2, my = hc.y - r * 0.1;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.085, 8, 28), pad); ring.scale.set(fw, fh, 1); ring.position.set(hc.x, my, z - r * 0.08); g.add(ring);
    const bar = (x0, y0, x1, y1) => { const a = V(x0, y0, z), b = V(x1, y1, z), m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.035, r * 0.035, a.distanceTo(b), 6), metal); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); };
    for (const yy of [0.42, 0.05, -0.32, -0.68]) { const half = fw * Math.sqrt(Math.max(0.05, 1 - (yy * r / fh) ** 2)) * 0.95; bar(hc.x - half, my + yy * r, hc.x + half, my + yy * r); }
    for (const xx of [-0.3, 0.3]) bar(hc.x + xx * r, my + fh * 0.85, hc.x + xx * r, my - fh * 0.85);
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(r * 0.12, r * 0.1, r * 1.3), pad); st.position.set(hc.x + s * fw * 0.98, my + r * 0.25, z - r * 0.7); g.add(st); }
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  model.updateMatrixWorld(true);
  for (const m of [...g.children]) B.head.attach(m);
  return hf;
}
// 포수·심판 마스크: 얼굴 앞 패드 테두리 + 쇠살, 양옆 끈
function buildMask(g, cx, my, z, fw, fh, u, kind) {
  const metal = new THREE.MeshStandardMaterial({ color: 0x1d1f24, roughness: 0.35, metalness: 0.6 });
  const pad = new THREE.MeshStandardMaterial({ color: kind === 'ump' ? 0x2a2c33 : 0x1f2c4a, roughness: 0.8 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.085, 8, 28), pad); ring.scale.set(fw, fh, 1); ring.position.set(cx, my, z - u * 0.08); g.add(ring);
  const bar = (x0, y0, x1, y1) => { const a = V(x0, y0, z), b = V(x1, y1, z), m = new THREE.Mesh(new THREE.CylinderGeometry(u * 0.035, u * 0.035, a.distanceTo(b), 6), metal); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); };
  for (const yy of [0.42, 0.05, -0.32, -0.68]) { const half = fw * Math.sqrt(Math.max(0.05, 1 - (yy * u / fh) ** 2)) * 0.95; bar(cx - half, my + yy * u, cx + half, my + yy * u); }
  for (const xx of [-0.3, 0.3]) bar(cx + xx * u, my + fh * 0.85, cx + xx * u, my - fh * 0.85);
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(u * 0.12, u * 0.1, u * 1.3), pad); st.position.set(cx + s * fw * 0.98, my + u * 0.25, z - u * 0.7); g.add(st); }
}
// 새 머리: 자동 생성 모델의 얼굴은 비뚤게 붙어 있어서, 원래 머리는 안쪽으로 접어 숨기고
// 반듯한 둥근 머리 + 눈·코·입·안경·볼·눈썹·귀를 3D 조각으로 만들어 머리뼈에 고정해요 (어느 각도에서 봐도 반듯)
const SKIN = 0xf2c3a0;
function newHead(model, B, fr, face, hg, gear = null, kind = 'home', floaty = false) {
  const { r, top, F } = fr, g = new THREE.Group(), v = V();
  const R0 = hg ? hg.R : r * 1.19, Rh = R0 * 0.9;
  const hc = hg ? V(hg.c.x, hg.cy - R0 * 0.3, hg.cz + R0 * 0.08) : V(fr.hc.x, top - Rh * 1.1, fr.hc.z);
  // 1) 원래 머리 점들을 새 머리 중심 쪽으로 접어 넣어요 (팔·손에 걸린 점은 그대로)
  const chin = top * F.mouth - r * 0.55, y0 = hc.y - Rh * 1.05, y1 = hc.y - Rh * 0.55;
  model.traverse((mesh) => {
    if (floaty || !mesh.isSkinnedMesh) return;   // 팔다리 없는 몸이면 원래 몸은 통째로 숨기니까 접을 필요 없어요
    const hi = mesh.skeleton.bones.indexOf(B.head); if (hi < 0) return;
    if (!mesh.userData.ownGeo) { mesh.geometry = mesh.geometry.clone(); mesh.userData.ownGeo = true; }
    const pos = mesh.geometry.attributes.position, si = mesh.geometry.attributes.skinIndex, sw = mesh.geometry.attributes.skinWeight;
    const t = V(), d = V(), w = V(), J = new THREE.Matrix3(), HB = new Set(mesh.skeleton.bones.map((b, j) => (/^head/i.test(b.name) ? j : -1)).filter((j) => j >= 0)), AB = new Set(mesh.skeleton.bones.map((b, j) => (/(Shoulder|Arm|Hand)$/.test(b.name) ? j : -1)).filter((j) => j >= 0));
    const WA = new Float32Array(pos.count * 3), moved = new Uint8Array(pos.count), armP = new Uint8Array(pos.count), hiP = new Uint8Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      mesh.getVertexPosition(i, v); v.applyMatrix4(mesh.matrixWorld); WA[i * 3] = v.x; WA[i * 3 + 1] = v.y; WA[i * 3 + 2] = v.z;
      // 쉬는 자세(A자)에서 팔은 옆으로 멀리 있어서, 머리 기둥 안쪽 점만 고르면 팔은 안 걸려요.
      // (원래 모델은 얼굴 점 상당수가 어깨·팔뼈에 묶여 있어서, 팔이 움직이면 얼굴이 같이 끌려갔어요 → 아래에서 머리뼈로 다시 묶어요)
      // 머리뼈가 가장 크게 붙은 점(다리 긴 체형은 원래 턱·귀 끝이 더 아래에 있어요)은 위치와 상관없이 머리로 봐요
      let best = -1, bw = 0; for (let k = 0; k < 4; k++) { const ww = sw.getComponent(i, k); if (ww > bw) { bw = ww; best = si.getComponent(i, k); } }
      if (AB.has(best)) armP[i] = 1;
      if (v.y > y0 + r * 0.15) hiP[i] = 1;
      const headPt = HB.has(best) && v.y > y0 - r * 0.5 && Math.hypot(v.x - hc.x, v.z - hc.z) < r * 4;   // 가슴까지 머리뼈에 묶인 유니폼 점은 빼요
      if (headPt && v.y < y0 && Math.hypot(v.x - hc.x, v.z - hc.z) < r * 0.42) continue;   // 이미 목 굵기 안이면 그대로
      const hd0 = Math.hypot(v.x - hc.x, v.z - hc.z);
      if (!headPt && (v.y < y0 || (hd0 > r * (v.y > y0 + r * 0.4 ? 8 : 1.35) && (AB.has(best) || hd0 > r * 3)))) continue;   // 어깨 높이 근처에선 팔뼈가 주인인 점만 빼요   // 큰 귀는 머리 높이에서 멀리 뻗어 있어요 (어깨 관절보다 r*0.4 위부터는 팔이 없어요)
      const a = smooth((v.y - y0) / (y1 - y0)), k2 = 1 - a * 0.6;   // 위로 갈수록 더 많이 접어요 (y0 아래 머리뼈 점은 위로 끌지 않고 목 굵기로만 좁혀요)
      t.copy(v).sub(hc).multiplyScalar(k2).add(hc);
      // 그래도 새 머리 밖으로 삐져나오는 점(원래 턱·코·입)은 그 높이의 머리 단면 안쪽(목 아래는 목 굵기)으로 당겨요
      const ry = (t.y - hc.y) / (Rh * 0.96), lim = Math.max(r * 0.42, Math.abs(ry) < 1 ? Rh * Math.sqrt(1 - ry * ry) * 0.9 : 0);
      const hx = t.x - hc.x, hz = t.z - hc.z, hd = Math.hypot(hx, hz);
      if (hd > lim && (headPt || t.y > y0 + (y1 - y0) * 0.15)) { t.x = hc.x + hx * lim / hd; t.z = hc.z + hz * lim / hd; }
      // 뼈 묶음을 먼저 바꿔요: 위쪽은 머리뼈 100%, 목 쪽은 원래 묶음과 부드럽게 섞기. 머리뼈가 주인인 점은 머리 100%
      const S0 = [0, 1, 2, 3].map((k) => [si.getComponent(i, k), sw.getComponent(i, k)]);
      const aw = headPt && v.y >= y0 ? 1 : a, m = new Map();
      for (const [j, ww0] of S0) { const ww = ww0 * (1 - aw); if (ww > 0) m.set(j, (m.get(j) || 0) + ww); }
      m.set(hi, (m.get(hi) || 0) + aw);
      const t4 = [...m.entries()].sort((p, q) => q[1] - p[1]).slice(0, 4), sum = t4.reduce((u, e) => u + e[1], 0) || 1;
      for (let k = 0; k < 4; k++) { const e = t4[k]; si.setComponent(i, k, e ? e[0] : 0); sw.setComponent(i, k, e ? e[1] / sum : 0); }
      // 그 다음, 바뀐 묶음으로 형상 좌표 → 화면 좌표 변환(피부 계산 포함)을 이 점에서 직접 재서, 원하는 자리로 되돌려 놓아요
      // (뼈마다 쉬는 자세가 조금씩 달라서, 묶음을 바꾼 뒤에 재야 점이 엉뚱하게 튀지 않아요)
      const ox = pos.getX(i), oy = pos.getY(i), oz = pos.getZ(i), cols = [];
      mesh.getVertexPosition(i, w); const v1 = w.applyMatrix4(mesh.matrixWorld).clone();
      for (let k = 0; k < 3; k++) { pos.setXYZ(i, ox + (k === 0), oy + (k === 1), oz + (k === 2)); mesh.getVertexPosition(i, w); w.applyMatrix4(mesh.matrixWorld).sub(v1); cols.push(w.clone()); }
      J.set(cols[0].x, cols[1].x, cols[2].x, cols[0].y, cols[1].y, cols[2].y, cols[0].z, cols[1].z, cols[2].z);
      const det = J.determinant();
      if (!Number.isFinite(det) || Math.abs(det) < 1e-30) { pos.setXYZ(i, ox, oy, oz); for (let k = 0; k < 4; k++) { si.setComponent(i, k, S0[k][0]); sw.setComponent(i, k, S0[k][1]); } continue; }
      d.copy(t).sub(v1).applyMatrix3(J.invert());
      pos.setXYZ(i, ox + d.x, oy + d.y, oz + d.z);
      moved[i] = 1; WA[i * 3] = t.x; WA[i * 3 + 1] = t.y; WA[i * 3 + 2] = t.z;
    }
    // 접힌 점과 안 접힌 점을 잇는 길고 가는 삼각형(머리 밖으로 삐져나온 선)은 지워요
    const ix = mesh.geometry.index;
    if (ix) {
      const a0 = ix.array, keep = [], L2 = (r * 0.9) ** 2, e = (p, q) => (WA[p * 3] - WA[q * 3]) ** 2 + (WA[p * 3 + 1] - WA[q * 3 + 1]) ** 2 + (WA[p * 3 + 2] - WA[q * 3 + 2]) ** 2;
      for (let k = 0; k < a0.length; k += 3) {
        const p = a0[k], q = a0[k + 1], w2 = a0[k + 2];
        const mv = moved[p] + moved[q] + moved[w2];
        if (mv && Math.max(e(p, q), e(q, w2), e(w2, p)) > L2) continue;
        // 머리로 옮긴 점과 팔뼈가 주인인 점을 잇는 삼각형은 팔이 움직이면 가는 선처럼 늘어나요 → 지워요
        if (mv && mv < 3 && Math.max(hiP[p], hiP[q], hiP[w2]) && ((!moved[p] && armP[p]) || (!moved[q] && armP[q]) || (!moved[w2] && armP[w2]))) continue;   // 머리 높이의 것만 (어깨 깃은 그대로)
        keep.push(p, q, w2);
      }
      if (keep.length < a0.length) mesh.geometry.setIndex(keep);
    }
    pos.needsUpdate = true; si.needsUpdate = true; sw.needsUpdate = true; mesh.geometry.computeBoundingSphere();
  });
  // 2) 둥근 머리 (살짝 넓적, 턱은 둥글게)
  const skin = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.62 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(Rh, 32, 24), skin); head.scale.set(1.04, 0.96, 1); head.position.copy(hc); g.add(head);
  // 뒤통수·옆머리: 모자 밑으로 보이는 짧은 머리카락 (뒤에서 봐도 맨머리가 아니게)
  const hair = new THREE.Mesh(new THREE.SphereGeometry(Rh * 1.025, 32, 12, Math.PI * 0.82, Math.PI * 1.36, Math.PI * 0.3, Math.PI * 0.34), new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.85 }));
  hair.scale.set(1.04, 0.96, 1); hair.position.copy(hc); g.add(hair);
  // 머리 표면 위 자리: yaw(좌우, +x쪽이 +), pitch(위아래) → 위치와 바깥 방향
  const at = (yaw, pitch, lift = 0) => { const n = V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); return { p: n.clone().multiplyScalar(Rh + lift).multiply(V(1.04, 0.96, 1)).add(hc), n }; };
  const place = (m, yaw, pitch, lift = 0, roll = 0) => { const { p, n } = at(yaw, pitch, lift); m.position.copy(p); m.lookAt(p.clone().add(n)); m.rotateZ(roll); g.add(m); return m; };
  const mat = (c, ro = 0.5) => new THREE.MeshStandardMaterial({ color: c, roughness: ro });
  const ink = mat(0x2a1e1a, 0.35), white = mat(0xfaf6ee, 0.3), pink = mat(0xf28c8c, 0.7), lip = mat(0x7a2a2a, 0.55);
  const disc = (rad, m, sx = 1, sy = 1, depth = 0.35) => { const o = new THREE.Mesh(new THREE.SphereGeometry(rad, 18, 12), m); o.scale.set(sx, sy, depth); return o; };
  const EY = -0.17, EX = 0.34;   // 눈 높이(챙 아래), 눈 사이 각도
  // 귀
  for (const s of [-1, 1]) place(disc(Rh * 0.24, skin, 0.75, 1, 0.55), s * 1.55, EY - 0.08, -Rh * 0.04);
  // 볼
  for (const s of [-1, 1]) place(disc(Rh * 0.2, pink, 1.25, 0.8, 0.2), s * 0.62, -0.4, -Rh * 0.01);
  // 눈
  const eye = face.eye, glasses = eye === 'eyeGoggle';
  for (const s of [-1, 1]) {
    if (eye === 'eyeSleepy') { place(disc(Rh * 0.1, white, 1.2, 1, 0.4), s * EX, EY); place(disc(Rh * 0.075, ink, 1, 1, 0.5), s * EX, EY - 0.02, Rh * 0.02); place(disc(Rh * 0.12, skin, 1.15, 0.55, 0.5), s * EX, EY + 0.06, Rh * 0.025); }
    else if (eye === 'eyeWink' && s > 0) { const w = new THREE.Mesh(new THREE.TorusGeometry(Rh * 0.08, Rh * 0.022, 6, 14, Math.PI), ink); place(w, s * EX, EY - 0.03, Rh * 0.01); }
    else { place(disc(Rh * (glasses ? 0.07 : 0.085), ink, 0.85, 1.1, 0.45), s * EX, EY); place(disc(Rh * 0.025, white, 1, 1, 0.5), s * EX + 0.03, EY + 0.04, Rh * 0.03); }
  }
  // 안경: 동그란 테 두 개 + 다리
  if (glasses) {
    const frame = mat(0x3b2b22, 0.3);
    for (const s of [-1, 1]) place(new THREE.Mesh(new THREE.TorusGeometry(Rh * 0.17, Rh * 0.028, 8, 28), frame), s * EX, EY, Rh * 0.07);
    place(new THREE.Mesh(new THREE.CylinderGeometry(Rh * 0.022, Rh * 0.022, Rh * 0.2, 6), frame), 0, EY + 0.02, Rh * 0.08, Math.PI / 2);
  }
  // 눈썹
  if (face.brow) for (const s of [-1, 1]) {
    const thick = face.brow === 'browBushy' ? 1.6 : face.brow === 'browThin' ? 0.6 : 1;
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(Rh * 0.03 * thick, Rh * (face.brow === 'browUni' ? 0.26 : 0.14), 4, 8), ink);
    const roll = Math.PI / 2 + (face.brow === 'browAngry' ? s * 0.35 : -s * 0.12);
    place(b, s * (face.brow === 'browUni' ? 0.17 : EX), EY + (glasses ? 0.3 : 0.24), Rh * 0.01, roll);
  }
  // 코: 동글 감자코
  const nz = face.nose === 'noseLong' ? 1.7 : face.nose === 'noseUp' ? 0.8 : 1;
  place(disc(Rh * (face.nose === 'nosePotato' ? 0.15 : 0.12), mat(0xeaa98a, 0.55), 1.1, 0.9, 0.7 * nz), 0, -0.3, -Rh * 0.02);
  // 입
  const MY = -0.5;
  if (face.mouth === 'mouthO') place(disc(Rh * 0.08, lip, 0.9, 1.1, 0.3), 0, MY);
  else {
    const m = new THREE.Mesh(new THREE.SphereGeometry(Rh * 0.2, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lip); m.scale.set(1.2, 0.75, 0.3);
    place(m, 0, MY + 0.08, -Rh * 0.01);
    if (face.mouth === 'mouthBuck') for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(Rh * 0.075, Rh * 0.1, Rh * 0.04), white); place(t, s * 0.045, MY + 0.03, Rh * 0.015); }
    if (face.mouth === 'mouthGap') { const t = new THREE.Mesh(new THREE.BoxGeometry(Rh * 0.22, Rh * 0.05, Rh * 0.03), white); place(t, 0, MY + 0.06, Rh * 0.012); }
  }
  // 헬멧 없는 선수는 팀 색 야구모자 (돔 + 앞챙 + 꼭지 단추 + 앞 마크)
  if (!gear) {
    const cc = kind === 'home' ? 0xa8323a : kind === 'ump' ? 0x1c1d22 : 0x22335e;
    const cm = mat(cc, 0.55); if (kind !== 'ump') cm.userData.kindRole = 'cap'; const dome = new THREE.Mesh(new THREE.SphereGeometry(Rh * 1.05, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), cm);
    dome.scale.set(1.04, 0.86, 1.03); dome.position.set(hc.x, hc.y + Rh * 0.2, hc.z); g.add(dome);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(Rh * 1.1, Rh * 1.1, Rh * 0.05, 28, 1, false, -0.85, 1.7), cm);
    brim.position.set(hc.x, hc.y + Rh * 0.22, hc.z + Rh * 0.12); brim.rotation.x = 0.06; g.add(brim);
    const btn = new THREE.Mesh(new THREE.SphereGeometry(Rh * 0.08, 10, 8), cm); btn.position.set(hc.x, hc.y + Rh * 1.08, hc.z); g.add(btn);
    const logo = new THREE.Mesh(new THREE.CircleGeometry(Rh * 0.2, 16), mat(0xf1e2bf, 0.5));
    const lp = at(0, 0.68, Rh * 0.1); logo.position.copy(lp.p); logo.lookAt(lp.p.clone().add(lp.n)); g.add(logo);
  }
  // 중계진: 모자 대신 짧은 머리 + 헤드셋(머리띠·귀 덮개·입 앞 마이크)
  if (gear === 'headset') {
    const hm = mat(0x3a2618, 0.85), dark = mat(0x22252b, 0.35), pad = mat(0x3b3f47, 0.7), red = mat(0xa8323a, 0.5);
    const top = new THREE.Mesh(new THREE.SphereGeometry(Rh * 1.04, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), hm);
    top.scale.set(1.04, 0.96, 1.02); top.position.copy(hc); top.rotation.x = -0.18; g.add(top);
    const fr0 = new THREE.Mesh(new THREE.SphereGeometry(Rh * 0.32, 14, 10), hm); fr0.scale.set(1.6, 0.55, 0.7); place(fr0, 0.25, 0.42, -Rh * 0.08, -0.25);   // 앞머리
    const band = new THREE.Mesh(new THREE.TorusGeometry(Rh * 1.1, Rh * 0.05, 8, 30, Math.PI), dark); band.position.copy(hc); band.scale.set(1.0, 0.98, 1); g.add(band);
    for (const sd of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(Rh * 0.3, Rh * 0.3, Rh * 0.16, 20), pad); cup.rotation.z = Math.PI / 2; cup.position.set(hc.x + sd * Rh * 1.1, hc.y - Rh * 0.08, hc.z); g.add(cup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(Rh * 0.3, Rh * 0.04, 6, 20), red); ring.rotation.y = Math.PI / 2; ring.position.set(hc.x + sd * Rh * 1.19, hc.y - Rh * 0.08, hc.z); g.add(ring); }
    const boom = new THREE.Mesh(new THREE.TorusGeometry(Rh * 0.85, Rh * 0.03, 6, 20, Math.PI * 0.42), dark); boom.position.set(hc.x + Rh * 0.3, hc.y - Rh * 0.1, hc.z + Rh * 0.12); boom.rotation.set(Math.PI / 2, 0, -0.35); g.add(boom);
    const mic = new THREE.Mesh(new THREE.SphereGeometry(Rh * 0.12, 12, 10), mat(0x15171b, 0.9)); const mp = at(0.32, -0.52, Rh * 0.22); mic.position.copy(mp.p); g.add(mic);
  }
  // 포수·심판 마스크는 새 얼굴 바로 앞에
  if (gear === 'mask') buildMask(g, hc.x, hc.y - Rh * 0.22, hc.z + Rh * 1.1, Rh * 0.98, Rh * 1.08, Rh, kind);   // 얼굴에 바짝
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  model.updateMatrixWorld(true);
  for (const m of [...g.children]) B.head.attach(m);
  return { hc, Rh };
}

// 큰 손·발: 동그란 장갑 손(엄지 하나)과 큼직한 야구화를 손·발 뼈에 달아요 → 멀리서도 동작이 또렷하게 보여요
function bigHandsFeet(model, B, height, kind, glove) {
  model.updateMatrixWorld(true);
  const u = height, wp = (b) => b.getWorldPosition(V()), out = [];
  const skin = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.6 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x8a5228, roughness: 0.7 }), lace = new THREE.MeshStandardMaterial({ color: 0x4a2a14, roughness: 0.8 });
  const shoeC = new THREE.MeshStandardMaterial({ color: kind === 'home' ? 0x7a1f26 : kind === 'ump' ? 0x16171b : 0x1b2442, roughness: 0.45 }); if (kind !== 'ump') shoeC.userData.kindRole = 'shoe';
  const sole = new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.7 });
  const put = (bone, m) => { m.traverse((o) => { if (o.isMesh) o.castShadow = true; }); m.updateMatrix(); bone.attach(m); out.push(m); return m; };   // 부모 없는 상태의 자리 = 세상 자리로 보고 뼈에 붙여요
  let gloveMesh = null;
  for (const side of ['L', 'R']) {
    const hand = B['hand' + side], fore = B['fore' + side], h = wp(hand), dir = h.clone().sub(wp(fore)).normalize();
    const g = new THREE.Group(); g.position.copy(h).addScaledVector(dir, u * 0.035);
    g.quaternion.setFromUnitVectors(V(0, -1, 0), dir);
    if (glove && side === 'L') {
      // 야구 글러브: 큼직한 가죽 손바닥 + 손가락 덩어리 + 엄지, 끈
      const palm = new THREE.Mesh(new THREE.SphereGeometry(u * 0.085, 18, 14), leather); palm.scale.set(1.15, 1.3, 0.55); g.add(palm);
      const th = new THREE.Mesh(new THREE.SphereGeometry(u * 0.04, 12, 10), leather); th.scale.set(0.8, 1.4, 0.7); th.position.set(u * 0.09, u * 0.01, 0); th.rotation.z = -0.5; g.add(th);
      const web = new THREE.Mesh(new THREE.TorusGeometry(u * 0.06, u * 0.009, 6, 16, Math.PI), lace); web.position.set(0, -u * 0.08, 0); web.rotation.z = Math.PI; g.add(web);
      gloveMesh = g;
    } else {
      // 동그란 장갑 손: 주먹 하나 + 엄지
      const fist = new THREE.Mesh(new THREE.SphereGeometry(u * 0.058, 18, 14), skin); fist.scale.set(1, 1.08, 0.9); g.add(fist);
      const th = new THREE.Mesh(new THREE.SphereGeometry(u * 0.024, 10, 8), skin); th.scale.set(0.9, 1.35, 0.9); th.position.set((side === 'L' ? 1 : -1) * u * 0.05, u * 0.012, u * 0.02); g.add(th);
    }
    put(hand, g);
  }
  for (const side of ['L', 'R']) {
    const foot = B['foot' + side], toe = B['toe' + side], f = wp(foot), t = wp(toe);
    const fwd = t.clone().sub(f); fwd.y = 0; if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, 1); fwd.normalize();
    const g = new THREE.Group(); g.position.set((f.x + t.x) / 2, 0, (f.z + t.z) / 2).addScaledVector(fwd, u * 0.02);
    g.quaternion.setFromUnitVectors(V(0, 0, 1), fwd);
    const L = u * 0.15, W = u * 0.085, Hh = u * 0.07;
    const up = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), shoeC); up.scale.set(W, Hh, L); up.position.set(0, Hh * 0.75, 0); g.add(up);
    const so = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20), sole); so.scale.set(W * 1.02, Hh * 0.28, L * 1.02); so.position.set(0, Hh * 0.14, 0); g.add(so);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), sole); tip.scale.set(W * 0.7, Hh * 0.45, L * 0.32); tip.position.set(0, Hh * 0.55, L * 0.72); g.add(tip);
    put(foot, g);
  }
  return gloveMesh;
}
// 등판 글씨가 들어간 유니폼 그림 (구 모양 펼친 그림: 가로 0.25 = 앞, 0.75 = 등)
// 비율 비교용: 주소 ?hx=머리배율&bs=몸통배율 (기본은 고른 값)
const QS = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const MAINPS = +QS.get('pz') || 0.38, MAINHS = +QS.get('hz') || 0.76;
const HEADX = +QS.get('hx') || 1.7, BODYS = +QS.get('bs') || 0.7, LEGC = +QS.get('lc') || 0.72;
const UNI = { home: { body: '#f3ecdb', trim: '#b2343d', text: '매화', pants: '#efe7d4' }, away: { body: '#24335c', trim: '#e9dcc0', text: '갈매기', pants: '#9aa1ad' }, ump: { body: '#1d1f25', trim: '#6b6f7a', text: '', pants: '#3a3d45' } };
// 이어 하는 게임: 우리 구단 줄임 이름·상대 이름·메인 스폰서(유니폼 가슴 패치)를 바꿔 끼워요 (match.html 이 경기 전에 불러요)
export function setUniform({ home, away } = {}) { if (home) Object.assign(UNI.home, home); if (away) Object.assign(UNI.away, away); }
export function jerseyTex(kind, num) {
  const u = UNI[kind] || UNI.away, c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = u.body; g.fillRect(0, 0, 512, 256);
  g.fillStyle = u.trim; g.fillRect(0, 0, 512, 14);                 // 목둘레 띠
  g.fillRect(124, 120, 8, 136);                                     // 앞 단추줄
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (u.text) { g.font = 'bold 34px sans-serif'; g.fillStyle = u.trim; g.fillText(u.text, 128, 88); }
  if (u.sponsor) {   // 가슴 스폰서 패치: 구단 이름 아래 둥근 띠에 회사 이름
    let px = 24; g.font = `bold ${px}px sans-serif`; while (g.measureText(u.sponsor).width > 150 && px > 12) { px -= 2; g.font = `bold ${px}px sans-serif`; }
    const L = u.logoImg ? 30 : 0, w = Math.min(206, g.measureText(u.sponsor).width + 26 + L);
    g.fillStyle = u.trim; g.beginPath(); g.roundRect ? g.roundRect(128 - w / 2, 120, w, 36, 10) : g.rect(128 - w / 2, 120, w, 36); g.fill();
    if (L) g.drawImage(u.logoImg, 128 - w / 2 + 5, 123, 30, 30);   // 회사 로고 (진열장 명판과 같은 그림)
    g.fillStyle = u.body; g.fillText(u.sponsor, 128 + L / 2, 139);
  }
  if (num) { g.font = 'bold 64px sans-serif'; g.fillStyle = u.trim; g.fillText(String(num), 384, 120); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function floatBody(model, B, hi, height, kind, num) {
  model.updateMatrixWorld(true);
  const u = height, wp = (b) => b.getWorldPosition(V()), U = UNI[kind] || UNI.away;
  const hip = wp(B.hips), chest = wp(B.chest), sL = wp(B.armL), sR = wp(B.armR);
  const top = hi.hc.y - hi.Rh * 0.78, W = hi.Rh * 0.95 * Math.sqrt(BODYS), D = W * 0.86;   // 몸통은 작게 (머리가 주인공)
  const floor = Math.min(wp(B.toeL).y, wp(B.toeR).y);
  const cx = hi.hc.x, cz = (hip.z + chest.z) / 2;
  // 몸통은 머리 밑에서 발 조금 위까지 (신발 위로 손가락 하나 틈) — 허리띠는 그 사이 55% 지점
  const pantsBot = top - (top - (floor + u * 0.1)) * BODYS, waist = top - (top - pantsBot) * 0.56;   // 몸통이 작을수록 발과 사이가 벌어져 손·발이 둥 떠 보여요
  const put = (bone, m) => { m.traverse((o) => { if (o.isMesh) o.castShadow = true; }); m.updateMatrix(); bone.attach(m); return m; };
  // 윗도리: 알 모양 (가슴뼈를 따라 숙이고 돌아요)
  const jy = (top + waist) / 2, jh = (top - waist) / 2 * 1.12;
  const jm = new THREE.MeshStandardMaterial({ map: jerseyTex(kind, num), roughness: 0.75 }); if (kind !== 'ump') jm.userData = { kindRole: 'jersey', num };
  const jersey = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), jm); jersey.scale.set(W, jh, D); jersey.position.set(cx, jy, cz); put(B.chest, jersey);
  // 바지·허리띠: 엉덩이뼈 자리는 따라가되 똑바로 선 채 좌우로만 돌아요 (투구 때 깊이 숙여도 바지가 들려 보이지 않게)
  const low = new THREE.Group(); low.position.copy(hip);
  const pm = new THREE.MeshStandardMaterial({ color: U.pants, roughness: 0.8 }); if (kind !== 'ump') pm.userData.kindRole = 'pants';
  const ph = waist - pantsBot;
  const pants = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), pm); pants.scale.set(W * 0.98, ph, D * 0.98); pants.position.set(cx - hip.x, waist - hip.y, cz - hip.z); low.add(pants);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 8, 32), new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.6 }));
  belt.rotation.x = Math.PI / 2; belt.scale.set(W * 1.0, D * 1.0, 1); belt.position.copy(pants.position); low.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(W * 0.16, W * 0.1, W * 0.05), new THREE.MeshStandardMaterial({ color: 0xd8b25a, roughness: 0.3, metalness: 0.6 }));
  buckle.position.copy(pants.position).add(V(0, 0, D * 1.02)); low.add(buckle);
  low.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { low, q0: B.hips.getWorldQuaternion(new THREE.Quaternion()).invert() };
}
function makePlayer(src, { kind = 'home', glove = false, height = H, width = 1, face = null, atlas = null, bodyType = 'B', gear = null, bakeCache = null, bakeKey = null, bakeSize = 0, freshHead = false, floaty = false, num = 0 } = {}) {
  const model = skClone(src.scene);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.add(model);
  model.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(model), s = height / (bb.max.y - bb.min.y);
  model.scale.multiplyScalar(s); model.scale.x *= width; model.scale.z *= width; model.position.y = -bb.min.y * s;
  const maps = new Map();
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
    o.material = o.material.clone(); o.material.metalness = 0; o.material.roughness = 0.75;
    if (kind !== 'home' && o.material.map) { const m = o.material.map; if (!maps.has(m)) maps.set(m, recolor(m, kind)); o.material.map = maps.get(m); }
  });
  model.updateMatrixWorld(true);
  const bones = {}; model.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  const B = {}; for (const k in JN) B[k] = bones[JN[k]];
  if (!B.neck) B.neck = B.chest;   // 목뼈가 없는 모델이면 가슴으로
  B.handL = bones.LeftHand; B.handR = bones.RightHand; B.toeL = bones.LeftToeBase; B.toeR = bones.RightToeBase;
  const rest = new Map(), pw = new Map(), corr = new Map();
  const tmp = V(), tmp2 = V(), down = V(0, -1, 0);
  for (const k in JN) {
    const b = B[k]; rest.set(b, b.quaternion.clone());
    const q = new THREE.Quaternion(); b.parent.getWorldQuaternion(q); pw.set(b, q);
    if (k === 'armL' || k === 'armR') { b.getWorldPosition(tmp); B[k === 'armL' ? 'foreL' : 'foreR'].getWorldPosition(tmp2); corr.set(b, new THREE.Quaternion().setFromUnitVectors(tmp2.sub(tmp).normalize(), down)); }
  }
  let headInfo = null;
  if (face && atlas) {
    const fr = faceFrame(model, B, bodyType);   // 모델 정면은 +z
    if (!freshHead) rigidHead(model, B, fr);   // 새 머리는 newHead가 원래 뼈 묶음을 보고 직접 다시 묶어요
    const hit = bakeCache && bakeKey && bakeCache.get(bakeKey);
    if (freshHead) { const hg = gear && gear !== 'headset' ? addGear(model, B, fr, gear, kind, true) : headFrame(model, fr); if (!gear && !floaty) removeBrim(model, fr); /* 원래 모자 챙은 먼저 접어요 */ headInfo = newHead(model, B, fr, face, hg, gear, kind, floaty); }
    else if (hit) model.traverse((o) => { if (o.isMesh && hit.has(o.name)) o.material.map = hit.get(o.name); });
    else { const res = bakeFace(model, fr, face, atlas, bakeSize); if (bakeCache && bakeKey) { const m2 = new Map(); model.traverse((o) => { if (o.isMesh) m2.set(o.name, o.material.map); }); bakeCache.set(bakeKey, m2); } }
    if (gear && !freshHead) addGear(model, B, fr, gear, kind);
  }
  // 다리 긴 체형(C)은 팔다리 없는 몸에서 너무 길쭉해 보여서 다리뼈를 줄여요 (발은 그대로 크게)
  if (floaty && bodyType === 'C') { B.legL.scale.multiplyScalar(LEGC); B.legR.scale.multiplyScalar(LEGC); model.updateMatrixWorld(true); }
  const all = Object.values(bones), saveQ = all.map((b) => b.quaternion.clone()), saveP = all.map((b) => b.position.clone());
  const footRest = Math.min(B.toeL.getWorldPosition(V()).y, B.toeR.getWorldPosition(V()).y);
  const len = (a, b) => a.getWorldPosition(V()).distanceTo(b.getWorldPosition(V()));
  const L = { upL: len(B.armL, B.foreL), loL: len(B.foreL, B.handL), upR: len(B.armR, B.foreR), loR: len(B.foreR, B.handR) };
  // 모델에 든 동작(투구)을 직접 꺼내 써요 (AnimationMixer는 같은 값이면 다시 안 써서, 매 프레임 자세를 새로 잡는 이 방식과 안 맞아요)
  const clipTracks = (src.animations[0]?.tracks || []).map((tr) => {
    const dot = tr.name.lastIndexOf('.'), node = tr.name.slice(0, dot), prop = tr.name.slice(dot + 1);
    return { bone: bones[node], prop, it: tr.createInterpolant() };
  }).filter((x) => x.bone && (x.prop === 'quaternion' || x.prop === 'position'));
  const clipAct = clipTracks.length ? true : null;
  const sampleClip = (t) => { for (const c of clipTracks) { const v = c.it.evaluate(t); if (c.prop === 'quaternion') c.bone.quaternion.fromArray(v).normalize(); else c.bone.position.fromArray(v); } };
  const qd = new THREE.Quaternion(), qa = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), pq = new THREE.Quaternion(), bq = new THREE.Quaternion();
  const P = all.map(() => new THREE.Quaternion()), PP = V(), rw = V(), CQ = new THREE.Quaternion(), CP = V();
  function aim(b, child, want) {
    const bw = b.getWorldPosition(V()), cw = child.getWorldPosition(V());
    const q = new THREE.Quaternion().setFromUnitVectors(cw.sub(bw).normalize(), want.clone().sub(bw).normalize());
    b.getWorldQuaternion(bq); b.parent.getWorldQuaternion(pq);
    b.quaternion.copy(pq.invert().multiply(q.multiply(bq)));
    b.updateMatrixWorld(true);
  }
  const self = {
    root, model, B, L, clipW: 0, clipT: 0, ground: true, dropY: 0,
    // pose: { spine:[x,y,z], … } 각 마디를 세상 축 기준(선수가 +z를 볼 때)으로 돌려요. 팔은 아래로 내린 게 0
    pose(p) {
      all.forEach((b, i) => { b.quaternion.copy(saveQ[i]); b.position.copy(saveP[i]); });
      for (const k in JN) {
        let v = p[k]; const b = B[k];
        if (!v) { if (k !== 'armL' && k !== 'armR') continue; v = [0, 0, 0]; }
        e.set(v[0], v[1], v[2], 'YXZ'); qd.setFromEuler(e);
        const c = corr.get(b); if (c) qd.multiply(c);
        const w = pw.get(b); qa.copy(w).invert().multiply(qd).multiply(w);
        b.quaternion.copy(qa).multiply(rest.get(b));
      }
      if (clipAct && self.clipW > 0) {
        all.forEach((b, i) => P[i].copy(b.quaternion)); PP.copy(B.hips.position);
        sampleClip(self.clipT);
        const w = smooth(self.clipW);
        all.forEach((b, i) => { CQ.copy(b.quaternion); b.quaternion.copy(P[i]).slerp(CQ, w); });
        CP.copy(B.hips.position); B.hips.position.copy(PP).lerp(CP, w);
      }
      body.position.y = 0; root.updateMatrixWorld(true);
      if (self.ground) {
        root.getWorldPosition(rw);
        const sy = root.getWorldScale(tmp).y;
        const f = (Math.min(B.toeL.getWorldPosition(tmp).y, B.toeR.getWorldPosition(tmp2).y) - rw.y) / sy;
        body.position.y = footRest - f - self.dropY;
        root.updateMatrixWorld(true);
      }
      if (self.low) {
        // 바지: 엉덩이뼈 위치 + 좌우 돌림만, 숙임은 25%만
        const L0 = self.low; root.worldToLocal(B.hips.getWorldPosition(L0.low.position));
        root.getWorldQuaternion(qa).invert(); B.hips.getWorldQuaternion(qd); qa.multiply(qd).multiply(L0.q0);
        const fw = V(0, 0, 1).applyQuaternion(qa); e.set(0, Math.atan2(fw.x, fw.z), 0, 'YXZ'); bq.setFromEuler(e);
        L0.low.quaternion.copy(bq).slerp(qa, 0.25);
      }
    },
    // 팔 두 마디 IK: 손을 target(세상 좌표)으로, pole 쪽으로 팔꿈치
    reach(side, target, pole) {
      const up = B['arm' + side], lo = B['fore' + side], hd = B['hand' + side];
      const sc = root.getWorldScale(tmp).y, l1 = L['up' + side] * sc, l2 = L['lo' + side] * sc;
      const S = up.getWorldPosition(V()), d0 = target.clone().sub(S); let d = d0.length();
      d = Math.max(0.01, Math.min(d, (l1 + l2) * 0.999)); const u = d0.normalize();
      const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      const pv = pole.clone().sub(S); pv.sub(u.clone().multiplyScalar(pv.dot(u))).normalize();
      const E = S.clone().add(u.clone().multiplyScalar(a)).add(pv.multiplyScalar(h));
      const Tn = S.clone().add(u.clone().multiplyScalar(d));
      aim(up, lo, E); aim(lo, hd, Tn);
    },
  };
  if (glove && !freshHead) {
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshStandardMaterial({ color: 0x7a4a24, roughness: 0.8 }));
    gl.scale.set(1, 1.15, 0.6); gl.castShadow = true;
    const ws = B.handL.getWorldScale(V()); gl.scale.multiplyScalar(1 / ws.x);
    B.handL.add(gl); self.glove = gl;
  }
  if (freshHead) self.glove = bigHandsFeet(model, B, height, kind, glove);
  // 유니폼 갈아입기: 공격 팀(타자·주자)과 수비 팀(투수·포수·야수)이 바뀔 때
  self.kind = kind;
  self.setKind = (k) => {
    if (k === self.kind) return; self.kind = k;
    const KC = { cap: { home: 0xa8323a, away: 0x22335e }, shoe: { home: 0x7a1f26, away: 0x1b2442 } };
    root.traverse((o) => {
      const m = o.isMesh && o.material, role = m && m.userData && m.userData.kindRole; if (!role) return;
      if (role === 'jersey') { m.map?.dispose(); m.map = jerseyTex(k, m.userData.num); m.needsUpdate = true; }
      else if (role === 'pants') m.color.set(UNI[k].pants);
      else if (KC[role]) m.color.setHex(KC[role][k]);
    });
  };
  if (floaty && headInfo) {
    // 팔다리 없는 몸: 원래 몸(팔·다리 포함)은 숨기고, 뼈대는 그대로 움직여서 몸통·손·발·머리가 따라가요
    model.traverse((o) => { if (o.isSkinnedMesh) o.visible = false; });
    const fb = floatBody(model, B, headInfo, height, kind, num); root.add(fb.low); self.low = fb;
    B.head.scale.multiplyScalar(HEADX);   // 머리(얼굴·모자·마스크)를 목 위에서 통째로 키워요 — 자세는 회전·위치만 바꿔서 크기는 그대로 유지돼요
  }
  return self;
}

// 팔 아래로·다리 곧게 = 0. 자주 쓰는 자세들
const IDLE = (t, ph = 0) => ({ spine: [0.03 + Math.sin(t * 2 + ph) * 0.015, 0, 0], armL: [0, 0, 0.18], armR: [0, 0, -0.18], foreL: [-0.25, 0, 0], foreR: [-0.25, 0, 0], legL: [0, 0, 0.05], legR: [0, 0, -0.05] });
const READY = (t, ph = 0) => ({ spine: [0.42, 0, 0], head: [-0.3, 0, 0], legL: [-0.5, 0, 0.22], shinL: [0.75, 0, 0], legR: [-0.5, 0, -0.22], shinR: [0.75, 0, 0], armL: [-0.55, 0, 0.35], foreL: [-0.6, 0, 0], armR: [-0.55, 0, -0.35], foreR: [-0.6, 0, 0], hips: [0, Math.sin(t * 1.5 + ph) * 0.05, 0] });
function RUN(t, speed = 1) {
  const f = t * 2.3 * Math.PI * 2 * speed, s = Math.sin(f), c = Math.cos(f);
  return {
    spine: [0.3, -s * 0.12, 0], head: [-0.2, s * 0.1, 0],
    legL: [-0.95 * s - 0.15, 0, 0.06], shinL: [0.35 + 0.95 * Math.max(0, -Math.sin(f - 0.9)), 0, 0], footL: [-0.2, 0, 0],
    legR: [0.95 * s - 0.15, 0, -0.06], shinR: [0.35 + 0.95 * Math.max(0, Math.sin(f - 0.9)), 0, 0], footR: [-0.2, 0, 0],
    armL: [0.85 * s, 0, 0.2], foreL: [-1.45, 0, 0], armR: [-0.85 * s, 0, -0.2], foreR: [-1.45, 0, 0],
    hips: [0, s * 0.1, 0], _bob: Math.abs(c) * 0.12,
  };
}

// ── 타자 스윙 (타자 기준 좌표: 앞 +z, 투수 쪽 +x, 발바닥 0) — 0초 = 배트에 맞는 순간 ──
const SW = {
  grip: track([[-9, [-0.1, 1.17, -0.45]], [-0.42, [-0.1, 1.17, -0.45]], [-0.22, [-0.22, 1.24, -0.5]], [-0.1, [-0.14, 1.48, 0.5]], [0, [0.18, 1.12, 0.62]], [0.1, [0.4, 1.22, 0.36]], [0.28, [0.22, 1.58, 0.0]], [1.1, [0.2, 1.62, -0.02]], [1.7, [-0.1, 1.17, -0.45]], [9, [-0.1, 1.17, -0.45]]]),
  dir: track([[-9, [-0.04, 0.6, -0.8]], [-0.42, [-0.04, 0.6, -0.8]], [-0.22, [-0.25, 0.55, -0.8]], [-0.1, [-0.55, 0.28, -0.8]], [0, [0.15, 0.04, 1]], [0.1, [1, 0.12, -0.2]], [0.28, [0.25, 0.55, -0.8]], [1.1, [0.2, 0.6, -0.78]], [1.45, [0.1, 1, -0.4]], [1.7, [-0.04, 0.6, -0.8]], [9, [-0.04, 0.6, -0.8]]]),
  yaw: track([[-9, -0.32], [-0.42, -0.32], [-0.22, -0.45], [-0.08, -0.1], [0, 0.55], [0.12, 1.05], [0.3, 1.2], [1.1, 1.2], [1.7, -0.32], [9, -0.32]]),
  legL: track([[-9, [-0.62, 0, 0.16]], [-0.4, [-0.62, 0, 0.16]], [-0.26, [-0.6, 0, 0.12]], [-0.12, [-0.15, 0, 0.3]], [0, [-0.05, 0, 0.3]], [1.1, [-0.05, 0, 0.3]], [1.7, [-0.62, 0, 0.16]], [9, [-0.62, 0, 0.16]]]),
  shinL: track([[-9, 0.4], [-0.4, 0.4], [-0.26, 0.9], [-0.12, 0.25], [0, 0.1], [1.1, 0.1], [1.7, 0.4], [9, 0.4]]),
  legR: track([[-9, [0.36, 0, -0.16]], [-0.1, [0.36, 0, -0.16]], [0.05, [-0.1, 0.5, -0.25]], [0.3, [0.05, 0.9, -0.15]], [1.1, [0.05, 0.9, -0.15]], [1.7, [0.36, 0, -0.16]], [9, [0.36, 0, -0.16]]]),
  shinR: track([[-9, 0.45], [-0.1, 0.45], [0.05, 0.7], [0.3, 0.55], [1.1, 0.55], [1.7, 0.45], [9, 0.45]]),
  drop: track([[-9, 0.12], [-0.4, 0.12], [-0.12, 0.18], [0.1, 0.1], [1.1, 0.08], [1.7, 0.12], [9, 0.12]]),
};
const BATLEN = 1.3;
const QG = QS.get('bgrip')?.split(',').map(Number), QD = QS.get('bdir')?.split(',').map(Number);   // 준비 자세 시험용 (?bgrip=x,y,z&bdir=x,y,z)
function batterPose(t) {
  const y = SW.yaw(t);
  return {
    pose: { hips: [0, y * 0.55, 0], spine: [0.22, y * 0.25, 0], chest: [0, y * 0.25, 0], neck: [0, (1.35 - y * 0.9) * 0.45, 0], head: [-0.05, (1.35 - y * 0.9) * 0.55, 0], legL: SW.legL(t), shinL: [SW.shinL(t), 0, 0], legR: SW.legR(t), shinR: [SW.shinR(t), 0, 0] },
    grip: V(...((t <= -0.42 && QG) || SW.grip(t))), dir: V(...((t <= -0.42 && QD) || SW.dir(t))).normalize(), drop: SW.drop(t),
  };
}

// ── 장면 ──
// ── 구종: 속도(km/h)·날아가는 시간 배율·꺾임(x: +는 우타자 바깥쪽, y: 위아래)·꺾이는 때(클수록 홈 앞에서 늦게)·포물선 높이·꼬리 색 ──
export const PITCHES = {
  FB: { ko: '직구', v: [140, 152], arc: 0.07, brk: [0, 0.09], late: 1, col: 0xffffff, css: '#ffffff' },
  SI: { ko: '싱커', v: [134, 145], arc: 0.12, brk: [-0.38, -0.3], late: 2.4, col: 0xff9a3a, css: '#ff9a3a' },
  SL: { ko: '슬라이더', v: [128, 140], arc: 0.16, brk: [0.65, -0.15], late: 2.2, col: 0xffd23a, css: '#ffd23a' },
  CU: { ko: '커브', v: [110, 124], arc: 0.7, brk: [0.16, -0.55], late: 2.6, col: 0x6fd3ff, css: '#6fd3ff' },
  FK: { ko: '포크', v: [127, 138], arc: 0.14, brk: [0, -0.7], late: 4.2, col: 0xff6ad5, css: '#ff6ad5' },
  CH: { ko: '체인지업', v: [118, 131], arc: 0.2, brk: [-0.18, -0.42], late: 2.3, col: 0x7dff9a, css: '#7dff9a' },
};
export const GRADE = { S: 1, A: 0.8, B: 0.6, C: 0.4, D: 0.25 };
// 투수 한 명: { ab: 0~100 능력, rep: [{ p: 'FB', g: 'A' }, …] } → 공 하나의 구속·꺾임
export function pitchOf(pitcher, key) {
  const P = PITCHES[key] || PITCHES.FB, ab = (pitcher && pitcher.ab != null ? pitcher.ab : 65) / 100;
  const g = GRADE[((pitcher && pitcher.rep) || []).find((r) => r.p === key)?.g || 'B'] || 0.6;
  const v = Math.round(P.v[0] + (P.v[1] - P.v[0]) * (0.25 + 0.5 * ab + 0.25 * Math.random()) + (ab - 0.5) * 6);
  const mult = 0.65 + 0.55 * g + 0.2 * ab;     // 능력·구종 등급이 높을수록 더 휘어요
  return { key, ko: P.ko, v, fly: 0.46 * 145 / v, arc: P.arc, brk: [P.brk[0] * mult, P.brk[1] * (key === 'FB' ? 0.6 + 0.8 * ab : mult)], late: P.late, col: P.col, css: P.css };
}

export async function createAtBat(host, { crowdImg, modelUrl, bodies = null, faceUrl = null, say = () => {}, sfx = () => {}, at = () => {}, boothHost = null, teamName = '한강 매화', onScore = () => {}, onCount = () => {}, onSpeed = () => {}, onHR = () => {}, onCut = () => {}, onCall = () => {}, onPitch = () => {} }) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  r.outputColorSpace = THREE.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setClearColor(0x000000, 0);
  host.appendChild(r.domElement);
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 500);

  sc.add(new THREE.HemisphereLight(0xfff4e2, 0x7f8a58, 1.6));
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
  sc.add(sun, sun.target);
  const fillL = new THREE.DirectionalLight(0xffffff, 0.7); sc.add(fillL, fillL.target);
  const setSun = (cx, cz, span) => { sun.position.set(cx - 10, 26, cz - 14); sun.target.position.set(cx, 0, cz); Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 90 }); sun.shadow.camera.updateProjectionMatrix(); };

  // 체형 두 가지(B 통통 땅딸이, C 작고 다리 긴)가 있으면 선수마다 체형·키·폭·얼굴을 달리해요. 없으면 예전 한 가지 모델
  const ld = new GLTFLoader();
  const gltf = bodies ? null : await ld.loadAsync(modelUrl);
  const GB = bodies ? { B: await ld.loadAsync(bodies.B), C: await ld.loadAsync(bodies.C) } : null;
  let atlas = null;
  if (bodies && faceUrl) {
    const im = await new THREE.ImageLoader().loadAsync(faceUrl), c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0); atlas = { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data };
  }
  const bakeCache = new Map();
  // 역할별 체형: 파워·포수·1루·덩치 투수 = B, 발·컨택·수비 = C
  const CAST = { pitcher: ['B', 31], batter: ['B', 23], catcher: ['B', 20], ump: ['C', 38], runner1: ['C', 7], runner3: ['C', 1], '1B': ['B', 33], '2B': ['C', 12], SS: ['C', 37], '3B': ['B', 24], LF: ['C', 12], CF: ['C', 37], RF: ['B', 33] };
  const FAR = new Set(['1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF']);
  const mk = (role, opts) => {
    if (!GB) return makePlayer(gltf, opts);
    const [t, n] = CAST[role], j = ((n * 37) % 17) / 16 - 0.5;
    const far = FAR.has(role);   // 멀리 있는 수비수는 작은 그림을 같이 써요 (폰 메모리 아끼기)
    return makePlayer(GB[t], { ...opts, height: (t === 'B' ? 2.55 : 2.85) * (1 + j * 0.1), width: 1 + ((n * 53) % 13 / 12 - 0.5) * 0.14, face: faceFor(n), atlas, bodyType: t,
      gear: role === 'catcher' || role === 'ump' ? 'mask' : role === 'batter' ? 'helmet' : null, bakeCache: far ? bakeCache : null, bakeKey: far ? `${t}|${opts.kind}|${n}` : null, bakeSize: far ? 512 : 0, freshHead: true, floaty: !/[?&]limbs/.test(location.search), num: n });
  };
  const stadium = buildStadium(sc, crowdImg);
  const shadowGround = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.32 }));
  shadowGround.rotation.x = -Math.PI / 2; shadowGround.receiveShadow = true; sc.add(shadowGround);

  const add = (p, x, z, ry) => { p.root.position.set(x, 0, z); p.root.rotation.y = ry; sc.add(p.root); return p; };
  const pitcher = add(mk('pitcher', { kind: 'away', glove: true }), 0, 0, 0);
  const batter = add(mk('batter', { kind: 'home' }), -1.4, 0.05, Math.PI / 2);
  const catcher = add(mk('catcher', { kind: 'away', glove: true }), 0.05, 1.25, Math.PI);
  const ump = add(mk('ump', { kind: 'ump' }), 0.25, 2.25, Math.PI);
  const runner1 = add(mk('runner1', { kind: 'home' }), 0, 0, 0), runner3 = add(mk('runner3', { kind: 'home' }), 0, 0, 0);
  const { B1, B2, B3, HOME, D } = stadium;
  const FP = { '1B': [B1.x - 2.2, B1.z - 3.2], '2B': [6.5, -2 * D + 4.5], SS: [-7, -2 * D + 4.5], '3B': [B3.x + 2.2, B3.z - 3.2], LF: [-18, -37], CF: [0, -41], RF: [18, -37] };
  const fielders = Object.entries(FP).map(([k, [x, z]], i) => ({ k, i, p: add(mk(k, { kind: 'away', glove: true }), x, z, 0), home: V(x, 0, z) }));
  const everyone = [pitcher, batter, catcher, ump, runner1, runner3, ...fielders.map((f) => f.p)];
  // 배트 (타자 기준 좌표에 둬요)
  const bat = new THREE.Group();
  { const wood = new THREE.MeshStandardMaterial({ color: 0xd9b27a, roughness: 0.55 }), grip = new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.8 });
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.42, 10), grip); h.position.y = 0.21; bat.add(h);
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), grip); k.scale.y = 0.5; bat.add(k);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.036, BATLEN - 0.42, 14), wood); b.position.y = 0.42 + (BATLEN - 0.42) / 2; bat.add(b);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), wood); cap.position.y = BATLEN; bat.add(cap);
    bat.traverse((o) => { if (o.isMesh) o.castShadow = true; }); }
  batter.root.add(bat);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), new THREE.MeshStandardMaterial({ color: 0xfbfbf6, roughness: 0.4, emissive: 0x333333 }));
  ball.castShadow = true; sc.add(ball); ball.visible = false;
  const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.004, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }));
  sc.add(trail); trail.visible = false;
  const fx = fireworks(sc);

  // ── 카메라 컷 ── 중계(투수 뒤): 구장 그림의 홈·타석선에 맞춰 잰 카메라. 투수는 그림 속 투수판에 서도록 작게
  const RUBBER_MAIN = V(0.97, 0, -7.33), MOUND = V(0, 0.36, -14);
  let lefty = QS.has('lefty');   // 좌타자: 1루 쪽 타석에 서고 자세를 좌우로 뒤집어요
  const MAIN = { pos: V(-0.389, 0.862, -13.067), yaw: 6.298 * Math.PI / 180, pitch: -1.451 * Math.PI / 180, fov: 24.21 };
  let cutName = 'main';
  const look = V(), camPos = V();
  // 투구 동작은 모델의 +x 쪽으로 던져요 → 모델 +x가 홈을 보게
  const faceHome = (p, from) => { p.root.rotation.y = Math.atan2(-(0 - from.z), 0 - from.x); };
  function cut(n) {
    cutName = n; const main = n === 'main';
    stadium.group.visible = !main; shadowGround.visible = main;
    sc.background = main ? null : stadium.sky; sc.fog = main ? null : stadium.fog;
    fielders.forEach((f) => { f.p.root.visible = !main; }); runner1.root.visible = !main && !!runnerOn[0]; runner3.root.visible = !main && !!runnerOn[1];
    if (main) {
      cam.fov = MAIN.fov; cam.position.copy(MAIN.pos);
      const f = V(Math.sin(MAIN.yaw) * Math.cos(MAIN.pitch), Math.sin(MAIN.pitch), Math.cos(MAIN.yaw) * Math.cos(MAIN.pitch));
      look.copy(cam.position).add(f.multiplyScalar(14)); cam.lookAt(look); cam.updateProjectionMatrix();
      setSun(0, -3, 12);
      // 머리가 커진 만큼 중계 화면에선 조금 작게: 투수 머리가 타자·포수를 덮지 않게 (주소 ?pz= ?hz= 로 시험 조절)
      const cx = MAIN.pos.x * (1 - (RUBBER_MAIN.z - MAIN.pos.z) / -MAIN.pos.z), rub = lefty ? V(2 * cx - RUBBER_MAIN.x, 0, RUBBER_MAIN.z) : RUBBER_MAIN;   // 좌타자 땐 투수를 홈 플레이트 기준 반대쪽에 세워 타자·포수를 안 가리게
      pitcher.root.scale.setScalar(MAINPS); pitcher.root.position.copy(rub); faceHome(pitcher, rub);
      for (const q of [batter, catcher, ump]) q.root.scale.setScalar(MAINHS);
      ump.root.position.x = lefty ? 0.62 : -0.5;   // 중계 화면에선 심판이 포수와 타자 사이로 살짝 보이게 (판정 손동작이 안 가려지게)
    } else {
      setSun(0, -18, 46);
      pitcher.root.scale.setScalar(1); pitcher.root.position.copy(MOUND); faceHome(pitcher, MOUND);
      for (const q of [batter, catcher, ump]) q.root.scale.setScalar(1);
      ump.root.position.x = 0.25;
    }
    if (lefty) batter.root.scale.z *= -1;
    onCut(n);
  }
  function resize() {
    const w = host.clientWidth || 640, h = host.clientHeight || 360;
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }

  // ── 진행 ──
  const REL = 1.6, CLIP_MAX = 3.98;
  let FLY = 0.46, PIT = null;   // 지금 던지는 공 (구종·구속·꺾임)
  const ballBase = V(), lastPitch = { key: null, ko: '', v: 0 };  // 투구 동작: 1.6초에 공을 놓고, 4초에 처음 자세로 돌아와요
  const DEMO = [{ k: 'ball', p: 'SL' }, { k: 'miss', p: 'FK' }, { k: 'hr', p: 'FB' }];
  const DEMO_P = { ab: 70, rep: [{ p: 'FB', g: 'A' }, { p: 'SL', g: 'B' }, { p: 'FK', g: 'A' }, { p: 'CU', g: 'C' }] };
  let plan = DEMO, M = null, runnerOn = [1, 1], finished = false;   // M = 승부처 한 장면 설정 (없으면 예전처럼 같은 장면을 되풀이)
  const G = { home: 2, away: 3, b: 0, s: 0, o: 2 };
  let T = 0, ph = 'set', pt = 0, step = 0, swingAt = null, hit = null, trot = null, batDrop = null, cheer = 0, catchPop = 0;
  const ballFrom = V(), ballTo = V(), tmpV = V();
  // 심판 판정: 동작(스트라이크·삼진은 주먹 쭉, 홈런은 손 빙빙, 볼은 가만히) + 목소리·큰 글자는 화면 쪽에서
  let umpAct = null;
  function umpCall(k) { umpAct = { k, t: 0 }; onCall(k); }
  function setSides(att) {
    const def = att === 'home' ? 'away' : 'home';
    [batter, runner1, runner3].forEach((p) => p.setKind(att)); [pitcher, catcher, ...fielders.map((f) => f.p)].forEach((p) => p.setKind(def));
  }
  function reset() {
    finished = false;
    if (M) { G.home = M.score.home; G.away = M.score.away; G.o = M.outs; plan = M.plan.map((x) => (typeof x === 'string' ? { k: x } : x)); runnerOn = [M.bases[0] ? 1 : 0, M.bases[1] ? 1 : 0]; setSides(M.att); }
    else { G.home = 2; G.away = 3; G.o = 2; plan = DEMO; runnerOn = [1, 1]; setSides('home'); }
    G.b = 0; G.s = 0; onScore(G.home, G.away); onCount(G);
    step = 0; hit = null; trot = null; batDrop = null; swingAt = null; cheer = 0; umpAct = null; ball.visible = false; trail.visible = false; fx.reset();
    lefty = M ? !!M.lefty : QS.has('lefty');
    batter.root.position.set(lefty ? 1.4 : -1.4, 0, 0.05); batter.root.rotation.y = Math.PI / 2; batter.dropY = 0;
    if (bat.parent !== batter.root) batter.root.add(bat);
    runner1.root.position.set(B1.x - 1.2, 0, B1.z + 0.6); runner1.root.rotation.y = -Math.PI * 0.75;
    runner3.root.position.set(B3.x + 1.2, 0, B3.z + 0.6); runner3.root.rotation.y = Math.PI * 0.75;
    fielders.forEach((f) => { f.p.root.position.copy(f.home); f.p.root.rotation.y = 0; f.moved = false; });
    cut('main'); if (!M) say('7회말 2사 1, 3루! 한 점 뒤진 한강 매화, 타석엔 4번 타자예요.', 'start');
    ph = 'set'; pt = 0;
  }
  function trailOn(from, to) {
    const d = to.clone().sub(from); const len = Math.min(d.length(), 1.6); if (len < 0.05) { trail.visible = false; return; }
    trail.visible = true; trail.scale.set(1, len, 1); d.normalize();
    trail.position.copy(to).addScaledVector(d, -len / 2); trail.quaternion.setFromUnitVectors(V(0, 1, 0), d.negate());
  }

  function frame(dt, noRender) {
    dt = Math.min(dt, 1 / 20); T += dt; pt += dt;
    const cur = plan[Math.min(step, plan.length - 1)];
    // ─ 투수 ─
    if (ph === 'set') { pitcher.clipW = 1; pitcher.clipT = 0; if (pt > (step === 0 ? 2.6 : 1.3)) { ph = 'pitch'; pt = 0; swingAt = null; } }
    if (ph === 'pitch') {
      pitcher.clipW = 1; pitcher.clipT = Math.min(pt, CLIP_MAX);
      if (pt >= REL && !ball.visible && !hit) {
        pitcher.B.handR.getWorldPosition(ballFrom); ball.visible = true;
        // 구종 고르기: 계획에 있으면 그대로, 없으면 투수가 던질 줄 아는 공 중에서
        const pch = (M && M.pitcher) || DEMO_P, reps = (pch.rep || []).map((r) => r.p);
        let key = cur.p || (cur.k === 'ball' ? reps.filter((r) => r !== 'FB')[Math.floor(Math.random() * Math.max(1, reps.length - 1))] : null) || reps[Math.floor(Math.random() * reps.length)] || 'FB';
        PIT = pitchOf(pch, key); FLY = PIT.fly;
        catcher.root.localToWorld(ballBase.set(-0.05, 0.98, 0.62));
        // 꺾이기 전 겨냥점 + 꺾임 = 공이 도착하는 곳 (포수 미트가 따라가요)
        const bx = PIT.brk[0], by = PIT.brk[1];
        if (cur.k === 'ball') ballBase.x += 0.5 - Math.max(0, bx) * 0.3;          // 바깥쪽으로 빠지는 공
        if ((cur.k === 'miss' || cur.k === 'k') && key === 'FB') ballBase.y += 0.12;   // 높은 직구에 헛스윙
        if ((cur.k === 'miss' || cur.k === 'k') && by > -0.2 && key !== 'FB') ballBase.y -= 0.15;
        ballBase.y -= by * 0.35;       // 많이 떨어지는 공은 조금 높게 겨냥
        ballTo.copy(ballBase); ballTo.x += bx; ballTo.y += by;
        trail.material.color.setHex(PIT.col);
        Object.assign(lastPitch, { key, ko: PIT.ko, v: PIT.v });
        onSpeed(PIT.v); onPitch({ key, ko: PIT.ko, v: PIT.v, css: PIT.css });
        // 소리는 '맞는 순간·잡는 순간'에 맞춰 미리 예약해요 (늦지 않게)
        const cx = cur.k === 'hr' || cur.k === 'inplay';
        if (cx) at('bat', FLY * 0.86 - (pt - REL), 1); else at('mitt', FLY - (pt - REL), 0.75);
        if (cur.k !== 'ball') swingAt = T + FLY * (cx ? 0.86 : 0.93) - (pt - REL);
      }
      if (ball.visible && !hit) {
        const k = (pt - REL) / FLY;
        // 겨냥선 + 포물선 + 구종 꺾임(늦게 꺾일수록 홈 앞에서 확)
        const kk = Math.min(k, 1), bk = Math.pow(clamp01(k), PIT.late);
        ball.position.lerpVectors(ballFrom, ballBase, kk); ball.position.y += Math.sin(clamp01(k) * Math.PI) * PIT.arc;
        ball.position.x += (ballTo.x - ballBase.x) * bk; ball.position.y += (ballTo.y - ballBase.y) * bk;
        trailOn(ballFrom, ball.position);
        if ((cur.k === 'hr' || cur.k === 'inplay') && k >= 0.86) startHit(cur);
        else if (k >= 1) {
          ball.visible = false; trail.visible = false; catchPop = 0.18;
          if (cur.k === 'ball') { G.b++; say(`${PIT.ko}, 바깥쪽으로 빠졌어요. 볼!`, 'ball'); } else if (cur.k === 'k') { G.s = 3; say(`${PIT.ko}에 헛스윙 삼진!`, 'k'); } else { G.s++; say(`헛스윙! ${PIT.ko}에 배트가 나갔어요.`, 'miss'); }
          umpCall(cur.k === 'ball' ? (G.b >= 4 ? 'fourball' : 'ball') : cur.k === 'k' ? 'sanjin' : 'strike');
          onCount(G); ph = cur.k === 'k' || (M && step >= plan.length - 1) ? 'kdone' : 'after'; pt = 0;
        }
      }
    }
    if (ph === 'kdone') { pitcher.clipW = 1; pitcher.clipT = Math.min(REL + FLY + pt, CLIP_MAX); if (pt > 2.6) finish(); }
    if (ph === 'idle') { pitcher.clipW = 1; pitcher.clipT = 0; }
    if (ph === 'after') { pitcher.clipW = 1; pitcher.clipT = Math.min(REL + FLY + pt, CLIP_MAX); if (pt > 1.9) { step++; ph = 'set'; pt = 0; } }

    // ─ 타자 (배트를 먼저 정하고, 두 손이 손잡이를 잡게) — 준비 자세 손은 뒤쪽 어깨 높이라 얼굴을 안 가려요 ─
    if (!trot) {
      const sT = swingAt != null ? T - swingAt : -9;
      const bp = batterPose(sT);
      batter.dropY = bp.drop; batter.pose(bp.pose);
      const grip = bp.grip, dir = bp.dir;
      if (!batDrop) {
        bat.position.copy(grip).addScaledVector(dir, -0.16); bat.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
        const gL = batter.root.localToWorld(grip.clone().addScaledVector(dir, -0.05));
        const gR = batter.root.localToWorld(grip.clone().addScaledVector(dir, 0.08));
        const elb = batter.root.localToWorld(V(0, 0.5, 0.35));
        batter.reach('L', gL, elb); batter.reach('R', gR, elb);
      }
    }
    // ─ 포수 · 심판 ─
    catchPop = Math.max(0, catchPop - dt);
    catcher.pose({ spine: [0.38, 0, 0], head: [-0.32, 0, 0], legL: [-1.5, 0, 0.42], shinL: [2.35, 0, 0], footL: [-0.6, 0, 0], legR: [-1.5, 0, -0.42], shinR: [2.35, 0, 0], footR: [-0.6, 0, 0] });
    const mt = catcher.root.localToWorld(V(-0.05, 0.98, 0.62));
    if (ball.visible && !hit && ph === 'pitch') mt.lerp(ballTo, smooth((pt - REL) / FLY));
    if (catchPop > 0) mt.add(V(0, 0, 0.14 * catchPop / 0.18).applyQuaternion(catcher.root.quaternion));
    catcher.reach('L', mt, catcher.root.localToWorld(V(0.7, 0.5, 0.2)));
    catcher.reach('R', catcher.root.localToWorld(V(-0.38, 0.9, 0.25)), catcher.root.localToWorld(V(-0.8, 1.0, 0)));
    // 판정 땐 쪼그린 자세에서 벌떡 일어나 포수 머리 위로 보이게 (볼은 그대로 앉아 있어요)
    if (umpAct) umpAct.t += dt;
    const ua = umpAct ? umpAct.t : 0, up = umpAct && umpAct.k !== 'ball' && umpAct.k !== 'fourball' ? smooth(Math.min(1, ua / 0.18)) * (ua > 1.3 ? Math.max(0, 1 - (ua - 1.3) / 0.35) : 1) : 0;
    const cr = 1 - 0.85 * up;
    ump.pose({ spine: [0.55 * cr, 0, 0], head: [-0.45 * cr, 0, 0], legL: [-0.85 * cr, 0, 0.3], shinL: [1.3 * cr, 0, 0], legR: [-0.85 * cr, 0, -0.3], shinR: [1.3 * cr, 0, 0] });
    ump.reach('L', ump.root.localToWorld(V(0.3, 0.95 + 0.25 * up, 0.42)), ump.root.localToWorld(V(0.8, 1.2, 0)));
    let umpR = V(-0.3, 0.95, 0.42), umpElb = V(-0.8, 1.2, 0);
    if (umpAct) {
      const a = ua, k = umpAct.k;
      if (k === 'strike' || k === 'sanjin' || k === 'out') {   // 오른 주먹을 옆으로 쭉 (삼진은 크게 두 번)
        const big = k === 'sanjin' ? 1.25 : 1, pump = k === 'sanjin' ? Math.abs(Math.sin(a * 9)) * 0.25 : 0;
        umpR = V(-0.3 - (1.0 * big + pump) * up, 0.95 + 1.15 * big * up, 0.42 - 0.2 * up); umpElb = V(-0.9 - 0.4 * up, 1.4 + 0.5 * up, 0);
      } else if (k === 'homerun') {   // 손을 머리 위로 빙빙
        const c = a * 10; umpR = V(-0.3 + Math.cos(c) * 0.25 * up, 0.95 + 1.55 * up + Math.sin(c) * 0.25 * up, 0.42 - 0.3 * up); umpElb = V(-0.7, 1.6 + 0.4 * up, 0);
      }
      if (a > 1.8) umpAct = null;
    }
    ump.reach('R', ump.root.localToWorld(umpR), ump.root.localToWorld(umpElb));

    // ─ 타구 · 주루 ─
    if (hit) hitFrame(dt);
    if (hit) { pitcher.clipW = 1; pitcher.clipT = Math.min(REL + FLY * 0.86 + hit.t, CLIP_MAX); }
    pitcher.pose({});
    if (cutName !== 'main') {
      fielders.forEach((f) => { if (!f.moved) { f.p.pose(READY(T, f.i)); if (hit) f.p.root.lookAt(ball.position.x, 0, ball.position.z); } });
      if (!trot) for (const rr of [runner1, runner3]) rr.pose({ ...READY(T, 2), armL: [-0.3, 0, 0.5], armR: [-0.3, 0, -0.5] });
    }
    fx.update(dt);
    cheer = Math.max(0, cheer - dt * 0.12); stadium.update(T, cheer);
    fillL.position.copy(cam.position).add(V(0, 4, 0)); fillL.target.position.copy(look);
    if (!noRender) r.render(sc, cam);
  }

  // ── 홈런 ──
  function startHit(cur) {
    // 안타·범타: 타구 방향(angle 도, 왼쪽 -)·거리(1 = 담장 근처)대로 굴러가거나 떠서 가고, 홈런 연출(따라가는 카메라·베이스 돌기)은 없어요
    if (cur && cur.k === 'inplay') {
      const a = (cur.angle || 0) * Math.PI / 180, R = Math.max(8, (cur.dist || 0.6) * 46), kind = cur.kind || 'ld';
      hit = { t: 0, p0: ball.position.clone(), land: V(Math.sin(a) * R, 0.15, -Math.cos(a) * R), apex: kind === 'gb' ? 0.6 : kind === 'fb' ? 12 + R * 0.12 : 3.5, dur: kind === 'gb' ? 1.1 : kind === 'fb' ? 2.4 : 1.3, over: false, ip: cur };
      say(cur.txt0 || '쳤습니다!', 'hit'); if (cur.good) { cheer = 1; stadium.roar(); }
      ph = 'hit'; pt = 0; return;
    }
    hit = { t: 0, p0: ball.position.clone(), land: V(-21, 8.5, -60), apex: 24, dur: 2.8, over: false };
    say('쳤습니다! 크게, 크게~', 'hit'); cheer = 1; stadium.roar();
    ph = 'hit'; pt = 0;
  }
  function hitFrame(dt) {
    hit.t += dt; const t = hit.t;
    const k = Math.min(1, t / hit.dur);
    const p = V().lerpVectors(hit.p0, hit.land, k); p.y = hit.p0.y + (hit.land.y - hit.p0.y) * k + 4 * hit.apex * k * (1 - k);
    if (!hit.over) { trailOn(ball.position.clone(), p); ball.position.copy(p); }
    if (hit.ip) return ipFrame(dt, t, k);
    // 중계 화면으로 스윙 끝까지 0.45초 보여 주고 → 홈 뒤 높은 곳에서 공을 따라가요
    if (t > 0.45 && cutName === 'main') {
      cut('follow'); camPos.set(2.4, 3.4, 8); look.copy(ball.position); cam.fov = 40;
      batDrop = { t: 0 }; const wp = bat.getWorldPosition(V()), wq = bat.getWorldQuaternion(new THREE.Quaternion());
      sc.add(bat); bat.position.copy(wp); bat.quaternion.copy(wq);
      bat.userData.v = V(0, 2.2, 0).add(V(-1.5, 0, 0.5).applyQuaternion(batter.root.quaternion));
      trot = makeTrot();
      fielders.forEach((f) => { if (f.k === 'LF' || f.k === 'CF') f.moved = true; });
    }
    if (cutName === 'follow') {
      // 공을 따라가되, 하늘만 보이지 않게 관중석·외야가 늘 같이 보이도록 낮춰서 봐요
      look.lerp(V(ball.position.x * 0.9, Math.min(ball.position.y * 0.45 + 2.5, 11), ball.position.z), 1 - Math.exp(-dt * 5));
      camPos.lerp(V(4, 7 + Math.min(t, 2.5) * 1.6, 13), 1 - Math.exp(-dt * 1.1));
      cam.position.copy(camPos); cam.fov = THREE.MathUtils.lerp(cam.fov, 52, 1 - Math.exp(-dt * 2)); cam.lookAt(look); cam.updateProjectionMatrix();
      fielders.forEach((f) => {
        if (!f.moved) return;
        const tgt = V(hit.land.x * (f.k === 'LF' ? 0.78 : 0.45), 0, -47);
        const d = tgt.clone().sub(f.p.root.position);
        if (d.length() > 0.5 && !hit.over) { d.normalize(); f.p.root.position.addScaledVector(d, dt * 7.5); f.p.root.rotation.y = Math.atan2(d.x, d.z); f.p.pose(RUN(T, 1.1)); }
        else { f.p.root.lookAt(ball.position.x, 0, ball.position.z); f.p.pose({ ...IDLE(T, f.i), head: [-0.7, 0, 0] }); }
      });
    }
    if (!hit.over && k >= 1) {
      hit.over = true; ball.visible = false; trail.visible = false;
      onHR(); sfx('homerun', 0.9); cheer = 1;
      fx.burst(hit.land.clone().add(V(0, 10, 0))); fx.burst(V(16, 24, -62)); setTimeout(() => hit && fx.burst(V(-30, 22, -50)), 450); setTimeout(() => hit && fx.burst(V(2, 28, -66)), 900);
      say((M && M.hrTxt) || '넘어갑니다~! 역전 3점 홈런!', 'hr'); umpCall('homerun');
    }
    if (hit.over && cutName === 'follow' && t > hit.dur + 1.5) { cut('wide'); camPos.set(-8, 15, 20); look.set(0, 0, -12); cam.fov = 44; }
    if (cutName === 'wide') {
      camPos.lerp(V(-2, 13, 16), 1 - Math.exp(-dt * 0.35));
      look.lerp(V(trot.focus.x * 0.6, 0, trot.focus.z * 0.6 - 5), 1 - Math.exp(-dt * 1.5));
      cam.position.copy(camPos); cam.lookAt(look); cam.updateProjectionMatrix();
      fielders.forEach((f) => { if (f.moved) f.p.pose({ ...IDLE(T, f.i), spine: [0.3, 0, 0], head: [0.35, 0, 0] }); });
    }
    if (batDrop) {
      batDrop.t += dt; const v = bat.userData.v;
      if (bat.position.y > 0.06 || v.y > 0) { v.y -= 12 * dt; bat.position.addScaledVector(v, dt); bat.rotateX(dt * 7); }
      else { bat.position.y = 0.06; bat.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0.8)), 1 - Math.exp(-dt * 12)); }
    }
    if (trot) trotFrame(dt);
  }
  // 안타·범타 장면: 가까운 야수가 공 쪽으로 뛰고, 공이 떨어지면 심판 판정 → 잠깐 뒤 장면 끝
  function ipFrame(dt, t, k) {
    if (!hit.f) { let best = null, bd = 1e9; fielders.forEach((f) => { const d = f.p.root.position.distanceTo(hit.land); if (d < bd) { bd = d; best = f; } }); hit.f = best; if (best) best.moved = true; }
    if (t > 0.4 && cutName === 'main') { cut('follow'); camPos.set(2.4, 4.2, 9); look.copy(ball.position); cam.fov = 46; }
    if (cutName === 'follow') { look.lerp(V(hit.land.x * 0.8, 1.5, hit.land.z * 0.8), 1 - Math.exp(-dt * 4)); camPos.lerp(V(3, 8.5, 15), 1 - Math.exp(-dt * 1.2)); cam.position.copy(camPos); cam.lookAt(look); cam.updateProjectionMatrix(); }
    const f = hit.f;
    if (f) { const tgt = V(hit.land.x, 0, hit.land.z), d = tgt.clone().sub(f.p.root.position); d.y = 0;
      if (d.length() > 0.8 && k < 1) { d.normalize(); f.p.root.position.addScaledVector(d, dt * 8); f.p.root.rotation.y = Math.atan2(d.x, d.z); f.p.pose(RUN(T, 1.1)); }
      else { f.p.root.lookAt(hit.p0.x, 0, hit.p0.z); f.p.pose({ ...IDLE(T, f.i), armR: [-1.6, 0, -0.3] }); } }
    if (!hit.over && k >= 1) { hit.over = true; ball.visible = false; trail.visible = false; }
    if (!hit.called && t > hit.dur + 0.35) { hit.called = true; umpCall(hit.ip.res === 'out' ? 'out' : 'safe'); if (hit.ip.txt) say(hit.ip.txt, hit.ip.res === 'out' ? 'k' : 'hit'); if (hit.ip.good) cheer = 1; }
    if (t > hit.dur + 2.1) { fielders.forEach((x) => { if (x.moved) { x.moved = false; x.p.root.position.copy(x.home); } }); finish(); }
  }
  function makeTrot() {
    const path = (p, bases) => [p.root.position.clone(), ...bases];
    return {
      runners: [
        { p: batter, path: path(batter, [B1, B2, B3, HOME]), speed: 9.5, wait: 0.35, k: 0, i: 0 },
        runnerOn[0] && { p: runner1, path: path(runner1, [B2, B3, HOME]), speed: 9, wait: 0.15, k: 0, i: 0 },
        runnerOn[1] && { p: runner3, path: path(runner3, [HOME]), speed: 6.5, wait: 0.05, k: 0, i: 0 },
      ].filter(Boolean), focus: V(), done: false, t: 0,
    };
  }
  // 한 장면이 끝나면: 승부처 모드면 결과를 넘기고 멈춰요, 아니면 같은 장면을 처음부터
  function finish() {
    if (finished) return; finished = true;
    if (M) { const done = M.done; M = null; ph = 'idle'; done({ home: G.home, away: G.away, last: { ...lastPitch } }); }
    else reset();
  }
  // 승부처 한 장면 틀기: { att: 'home'|'away'(공격 팀), score: {home, away}, outs, bases: [1루, 3루], plan: ['ball','miss',…,'hr'|'k'] }
  function playMoment(cfg) { return new Promise((ok) => { M = { ...cfg, done: ok }; hit = null; trot = null; reset(); }); }
  function trotFrame(dt) {
    trot.t += dt; let all = true; const f = V(); let n = 0;
    for (const rr of trot.runners) {
      const root = rr.p.root;
      if (rr.i >= rr.path.length - 1) {
        rr.p.dropY = 0;
        rr.p.pose({ ...IDLE(T, 1), armL: [-2.7 + Math.sin(T * 8) * 0.2, 0, 0.3], armR: [-2.7 - Math.sin(T * 8) * 0.2, 0, -0.3], foreL: [-0.1, 0, 0], foreR: [-0.1, 0, 0] });
        continue;
      }
      all = false; f.add(root.position); n++;
      if (trot.t < rr.wait) { const rp = RUN(T, 0.5); rr.p.pose(rp); continue; }
      const a = rr.path[rr.i], b = rr.path[rr.i + 1], seg = Math.max(0.01, a.distanceTo(b));
      rr.k += dt * rr.speed / seg;
      root.position.lerpVectors(a, b, Math.min(1, rr.k));
      const yaw = Math.atan2(b.x - a.x, b.z - a.z); root.rotation.y += Math.atan2(Math.sin(yaw - root.rotation.y), Math.cos(yaw - root.rotation.y)) * Math.min(1, dt * 10);
      const rp = RUN(T, rr.speed / 8.5); rr.p.dropY = -rp._bob * 0.6; rr.p.pose(rp);
      if (rr.k >= 1) {
        rr.k = 0; rr.i++;
        if (b === HOME && M) { G[M.att]++; onScore(G.home, G.away); sfx('cheer', 0.6); cheer = 1; say('홈인!', 'score'); }
        else if (b === HOME) { G.home++; onScore(G.home, G.away); sfx('cheer', 0.6); cheer = 1; say(G.home === 3 ? '3루 주자 홈인! 동점이에요!' : G.home === 4 ? '1루 주자도 들어와요! 역전!' : '타자까지 홈인! 5대 3, 경기를 뒤집었어요!', 'score' + G.home); }
      }
    }
    if (n) trot.focus.copy(f.divideScalar(n));
    if (all && !trot.done) { trot.done = true; trot.end = trot.t; if (!M) say('', 'end'); }
    if (trot.done && trot.t - trot.end > 2.8) finish();
  }

  const booth = boothHost && GB ? makeBooth(boothHost, GB, atlas, crowdImg, teamName) : null;
  reset();
  return {
    frame, resize, reset, booth, playMoment, get lastPitch() { return { ...lastPitch }; },
    lowPower() { r.setPixelRatio(1); r.shadowMap.enabled = false; everyone.forEach((p) => p.model.traverse((o) => { if (o.isMesh) o.castShadow = false; })); resize(); },
    debug: { get ph() { return ph; }, get cut() { return cutName; }, get t() { return T; }, P: { pitcher, batter, catcher, ump }, cam, sc, r, everyone },
  };
}

// ── 중계석: 우리 팀 유니폼 입은 캐스터·해설위원 (같은 둥근 머리 선수 모델 + 헤드셋), 창밖엔 구장 ──
// 따로 작은 3D 화면(렌더러)을 써서 화면 구석 작은 창·전체 화면 둘 다에 그려요
function makeBooth(host, GB, atlas, crowdImg, teamName = '한강 매화') {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  Object.assign(r.domElement.style, { display: 'block', width: '100%', height: '100%' }); host.appendChild(r.domElement);
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x2b1d15);
  const cam = new THREE.PerspectiveCamera(26, 16 / 9, 0.1, 100);
  sc.add(new THREE.HemisphereLight(0xfff1dc, 0x5a4330, 1.5));
  const key = new THREE.DirectionalLight(0xfff0d6, 2.3); key.position.set(2.5, 6, 7); sc.add(key);
  const rim = new THREE.DirectionalLight(0xbfe0ff, 0.9); rim.position.set(-3, 4, -6); sc.add(rim);
  const M = (c, ro = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: ro, ...extra });
  const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); sc.add(o); return o; };
  // 창밖 구장 (중계 그림에서 관중석·광고판 쪽을 잘라서)
  const cw = document.createElement('canvas'); cw.width = 1024; cw.height = 420;
  cw.getContext('2d').drawImage(crowdImg, 0, crowdImg.height * 0.08, crowdImg.width, crowdImg.height * 0.5, 0, 0, 1024, 420);
  const wt = new THREE.CanvasTexture(cw); wt.colorSpace = THREE.SRGBColorSpace;
  const win = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.1), new THREE.MeshBasicMaterial({ map: wt, color: 0xe8eef5 })); win.position.set(0, 3.0, -2.6); sc.add(win);
  const wood = M(0x5a3a26, 0.55), dk = M(0x2a1c14, 0.7);
  box(10.6, 0.25, 0.3, wood, 0, 5.1, -2.5); box(10.6, 0.25, 0.3, wood, 0, 0.9, -2.5);
  for (const x of [-5.2, -1.75, 1.75, 5.2]) box(0.18, 4.4, 0.3, wood, x, 3.0, -2.5);
  box(14, 0.9, 0.3, dk, 0, 0.45, -2.5);
  // 책상: 위판 + 앞판(팀 현수막)
  const ban = document.createElement('canvas'); ban.width = 1024; ban.height = 160; const bg = ban.getContext('2d');
  bg.fillStyle = '#f3ecdb'; bg.fillRect(0, 0, 1024, 160); bg.fillStyle = '#b2343d'; bg.fillRect(0, 0, 1024, 18); bg.fillRect(0, 142, 1024, 18);
  bg.fillStyle = '#b2343d'; bg.font = 'bold 74px Jua, sans-serif'; bg.textAlign = 'center'; bg.textBaseline = 'middle'; bg.fillText(teamName === '한강 매화' ? '🌸 한강 매화 응원 중계석 🌸' : `${teamName} 응원 중계석`, 512, 84);
  const bt = new THREE.CanvasTexture(ban); bt.colorSpace = THREE.SRGBColorSpace;
  // 중계진: 캐스터(왼쪽)·해설위원(오른쪽, 안경)
  let glassN = 5; for (let n = 2; n < 80; n++) if (faceFor(n).eye === 'eyeGoggle') { glassN = n; break; }
  const people = [[11, -1.05, 'B'], [glassN, 1.05, 'B']].map(([n, x, t]) => {
    const p = makePlayer(GB[t], { kind: 'home', height: 2.55, face: faceFor(n), atlas, bodyType: t, gear: 'headset', freshHead: true, floaty: true, num: 0 });
    p.root.position.set(x, 0, 0); p.root.rotation.y = -Math.sign(x) * 0.18; sc.add(p.root); return p;
  });
  people.forEach((p) => p.pose({}));
  // 책상 높이 = 바지(허리띠) 높이 → 윗도리·손은 책상 위로, 바지·발은 책상 뒤로
  const lb = new THREE.Box3().setFromObject(people[0].low.low), deskY = (lb.min.y + lb.max.y) / 2 + 0.05;
  const topY = Math.max(...people.map((p) => new THREE.Box3().setFromObject(p.root).max.y));
  box(5.6, 0.1, 1.3, M(0x7a4e30, 0.45), 0, deskY, 0.75);
  const front = new THREE.Mesh(new THREE.BoxGeometry(5.6, deskY, 0.08), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: bt, roughness: 0.7 }), wood]); front.position.set(0, deskY / 2, 1.38); sc.add(front);
  for (const x of [-1.05, 1.05]) {   // 책상 위 마이크·기록지·물병
    box(0.06, 0.32, 0.06, M(0x22252b, 0.4), x * 0.8, deskY + 0.2, 1.1);
    const mh = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), M(0x15171b, 0.9)); mh.position.set(x * 0.8, deskY + 0.4, 1.1); sc.add(mh);
    const pap = box(0.5, 0.012, 0.36, M(0xfaf6ee, 0.9), x + 0.15 * Math.sign(x), deskY + 0.06, 0.95); pap.rotation.y = 0.2 * Math.sign(x);
    const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 12), M(0x8fd3ff, 0.15, { transparent: true, opacity: 0.7 })); bot.position.set(x * 1.9, deskY + 0.18, 0.7); sc.add(bot);
  }
  // 자세: 말할 땐 손짓·고개 끄덕, 기분에 따라 만세·머리 감싸기·팔짱
  let speaker = -1, mood = 'idle', moodT = 0, t = 0, w = 0, h = 0;
  function pose(p, i) {
    const on = speaker === i, ph = i * 1.7, s = Math.sin(t * 9 + ph);
    if (mood === 'hype') { const b = Math.abs(Math.sin(t * 7 + ph)); p.pose({ spine: [-0.05, 0, 0], head: [-0.2, 0, 0], armL: [-2.7 + b * 0.3, 0, 0.35], foreL: [-0.3, 0, 0], armR: [-2.7 + b * 0.3, 0, -0.35], foreR: [-0.3, 0, 0] }); p.root.position.y = b * 0.12; return; }
    p.root.position.y = 0;
    if (mood === 'sad') { p.pose({ spine: [0.12, 0, 0], head: [0.1, Math.sin(t * 3 + ph) * 0.22, 0], armL: [-2.55, 0, 0.95], foreL: [-1.9, 0, 0], armR: [-2.55, 0, -0.95], foreR: [-1.9, 0, 0] }); return; }   // 고개 절레절레 + 머리 감싸기
    if (mood === 'smug' && !on) { p.pose({ spine: [-0.08, 0, 0], head: [-0.1, Math.sin(t * 1.2 + ph) * 0.2, 0.1], armL: [-1.2, 0, 0.5], foreL: [-1.7, 0, 0], armR: [-1.2, 0, -0.5], foreR: [-1.7, 0, 0] }); return; }
    p.pose({ spine: [0.08, 0, 0], head: [on ? -0.05 + s * 0.07 : 0.03, on ? Math.sin(t * 2.3 + ph) * 0.16 : Math.sin(t * 0.6 + ph) * 0.08, 0],
      armL: [-0.95, 0, 0.3], foreL: [-0.55, 0, 0], armR: on ? [-1.35 - 0.35 * Math.max(0, s), 0, -0.35] : [-0.95, 0, -0.3], foreR: on ? [-0.95, 0, 0] : [-0.55, 0, 0] });
  }
  function resize() {
    const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return;
    if (W === w && H === h) return; w = W; h = H;
    r.setSize(W, H, false); cam.aspect = W / H;
    // 전체 화면: 머리 위부터 책상 현수막까지 / 작은 창: 얼굴과 책상 위만 바짝. 두 사람 폭(약 4.4)도 꼭 들어오게
    const wide = W / H, full = wide > 1.6 && H > 200, hi = topY + 0.2, lo0 = full ? deskY * 0.3 : deskY - 0.05;
    const lo = full ? lo0 - (hi - lo0) * 0.28 : lo0;   // 전체 화면은 아래 자막 자리만큼 비워 둬요 (현수막이 자막에 안 가리게)
    const tn = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), d = Math.max((hi - lo) / 2 / tn, 2.3 / (tn * wide)) * 1.04;
    cam.position.set(0, (hi + lo) / 2 + d * 0.12, d + 0.6); cam.lookAt(0, (hi + lo) / 2, 0.6); cam.updateProjectionMatrix();
  }
  return {
    host,
    speak(i) { speaker = i; },
    mood(m, sec = 2.5) { mood = m; moodT = sec; },
    render(dt) {
      if (!host.offsetWidth) return;
      t += dt; if (moodT > 0) { moodT -= dt; if (moodT <= 0) mood = 'idle'; }
      resize(); people.forEach(pose); r.render(sc, cam);
    },
  };
}

// ── 3D 구장 (타구 뒤 화면) ── 관중·광고판·전광판은 2안 구장 그림에서 잘라 붙여서 중계 화면과 같은 느낌으로
function buildStadium(sc, crowdImg) {
  const group = new THREE.Group(); sc.add(group);
  const tex = (w, h, fn, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
  const crop = (x, y, w, h) => tex(Math.round(w / 2), Math.round(h / 2), (g, cw, ch) => g.drawImage(crowdImg, x, y, w, h, 0, 0, cw, ch));
  const Lm = (c) => new THREE.MeshLambertMaterial({ color: c });
  const add = (m, x = 0, y = 0, z = 0, p = group) => { m.position.set(x, y, z); p.add(m); return m; };
  const box = (w, h, d, m, x, y, z, p) => { const b = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z, p); b.receiveShadow = true; return b; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const sky = tex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4d86c6'); gr.addColorStop(0.6, '#a7cbe8'); gr.addColorStop(1, '#eadfbe'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const fog = new THREE.Fog(0xcfd8d6, 120, 280);
  const grassT = tex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#4f8d3b' : '#5fa347'; g.fillRect(0, i * h / 8, w, h / 8); } for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(25,55,15,${rnd(0.04, 0.1)})`; g.fillRect(rnd(0, w), rnd(0, h), 1, 2); } }, [14, 14]);
  const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshLambertMaterial({ map: grassT })), 0, 0, -30); ground.rotation.x = -Math.PI / 2; ground.rotation.z = Math.PI / 4; ground.receiveShadow = true;
  const dirtT = tex(256, 256, (g, w, h) => { g.fillStyle = '#b5774a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rnd(80, 140)},${rnd(45, 80)},${rnd(25, 45)},${rnd(0.08, 0.22)})`; g.fillRect(rnd(0, w), rnd(0, h), 2, 2); } }, [5, 5]);
  const dirt = new THREE.MeshLambertMaterial({ map: dirtT });
  const flat = (geo, m, x, z, y = 0.01) => { const o = add(new THREE.Mesh(geo, m), x, y, z); o.rotation.x = -Math.PI / 2; o.receiveShadow = true; return o; };
  const MOUND = -14, BASE = 20.5, D = BASE / Math.SQRT2;
  const B1 = V(D, 0, -D), B2 = V(0, 0, -2 * D), B3 = V(-D, 0, -D), HOME = V(0, 0, 0);
  flat(new THREE.CircleGeometry(4.6, 48), dirt, 0, 0, 0.02);
  flat(new THREE.RingGeometry(2 * D * 0.86, 2 * D * 1.12, 64, 1, Math.PI * 1.25, Math.PI * 0.5), dirt, 0, 0, 0.012);
  for (const b of [B1, B2, B3]) flat(new THREE.CircleGeometry(2.4, 32), dirt, b.x, b.z, 0.015);
  for (const [a, b] of [[HOME, B1], [B1, B2], [B2, B3], [B3, HOME]]) { const m = flat(new THREE.PlaneGeometry(1.9, a.distanceTo(b)), dirt, (a.x + b.x) / 2, (a.z + b.z) / 2, 0.014); m.rotation.z = Math.atan2(-(b.x - a.x), -(b.z - a.z)); }
  const mound = add(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 0.36, 40), dirt), 0, 0.18, MOUND); mound.receiveShadow = true;
  const white = Lm(0xf7f4ea);
  box(0.7, 0.06, 0.18, white, 0, 0.39, MOUND + 0.2);
  for (const s of [1, -1]) flat(new THREE.PlaneGeometry(0.14, 120), white, s * 42.4, -42.4, 0.03).rotation.z = -s * Math.PI / 4;
  for (const s of [1, -1]) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.3, 2.3)), new THREE.LineBasicMaterial({ color: 0xffffff })); l.rotation.x = -Math.PI / 2; add(l, s * 1.35, 0.035, 0); }
  const plate = new THREE.Shape([[-0.32, 0], [0.32, 0], [0.32, -0.3], [0, -0.55], [-0.32, -0.3]].map(([x, y]) => new THREE.Vector2(x, y)));
  flat(new THREE.ShapeGeometry(plate), white, 0, -0.3, 0.04);
  for (const b of [B1, B2, B3]) box(0.55, 0.12, 0.55, white, b.x, 0.06, b.z).rotation.y = Math.PI / 4;
  // 관중석: 그림 속 관중을 띠로 잘라 계단 위에
  const crowdL = crop(0, 186, 1005, 252), crowdR = crop(1527, 186, 521, 252);
  const fans = [];
  const stand = (width, rows, t) => {
    const g = new THREE.Group();
    for (let i = 0; i < rows; i++) {
      const y = 2.6 + i * 1.6, z = -(i * 2.1 + 1.2);
      box(width, 0.3, 2.1, Lm(0x2f5a3e), 0, y - 0.15, z, g);
      const tt = t.clone(); tt.wrapS = THREE.RepeatWrapping; tt.repeat.set(width / 26, 1); tt.offset.x = Math.random(); tt.needsUpdate = true;
      const m = add(new THREE.Mesh(new THREE.PlaneGeometry(width, 2.2), new THREE.MeshBasicMaterial({ map: tt })), 0, y + 1.0, z + 0.4, g);
      fans.push({ m, y: y + 1.0, ph: rnd(0, 6) });
    }
    box(width, rows * 1.6 + 3, 0.6, Lm(0x355f45), 0, (rows * 1.6 + 3) / 2, -(rows * 2.1 + 1.6), g);
    return g;
  };
  const place = (g, x, z) => { g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, -z); group.add(g); };
  const FR = 54, wallM = Lm(0x2f5a3e);
  const adL = crop(19, 447, 642, 140), adR = crop(1704, 452, 344, 129);
  for (let a = -45; a < 45; a += 3) {
    const t = (a + 1.5) * Math.PI / 180, x = -Math.sin(t) * FR, z = -Math.cos(t) * FR;
    box(2.85, 3, 0.4, wallM, x, 1.5, z).rotation.y = t;
    box(2.85, 0.16, 0.5, Lm(0xe0a93a), x, 3.05, z).rotation.y = t;
  }
  [[-24, adL, 6.4], [-8, adR, 4], [10, adL, 6.4], [26, adR, 4]].forEach(([deg, m, w]) => { const t = deg * Math.PI / 180, x = -Math.sin(t) * (FR - 0.25), z = -Math.cos(t) * (FR - 0.25); add(new THREE.Mesh(new THREE.PlaneGeometry(w, 1.5), new THREE.MeshLambertMaterial({ map: m })), x, 1.4, z).rotation.y = t; });
  for (const s of [-1, 1]) box(0.3, 16, 0.3, Lm(0xe0a93a), s * FR * Math.SQRT1_2, 8, -FR * Math.SQRT1_2);
  for (const a of [-0.66, -0.22, 0.22, 0.66]) place(stand(30, 7, a < 0 ? crowdL : crowdR), -Math.sin(a) * (FR + 2), -Math.cos(a) * (FR + 2));
  for (const s of [-1, 1]) { const g = stand(34, 6, s < 0 ? crowdL : crowdR); g.position.set(s * 30, 0, 2); g.rotation.y = -s * Math.PI / 2 * 0.85; group.add(g); }
  // 전광판: 그림 속 '한강 매화 구장' 건물
  const sbT = crop(1015, 112, 512, 325);
  add(new THREE.Mesh(new THREE.PlaneGeometry(24, 15.2), new THREE.MeshBasicMaterial({ map: sbT, fog: false })), 0, 22, -FR - 22);
  box(24, 4, 1, Lm(0x2c4a38), 0, 13, -FR - 22.6);
  const lamp = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
  const tower = (x, z) => { const g = add(new THREE.Group(), x, 0, z); for (const dx of [-0.7, 0.7]) box(0.3, 32, 0.3, Lm(0x3d5a48), dx, 16, 0, g); for (let y = 2; y < 32; y += 2.4) box(1.6, 0.14, 0.14, Lm(0x3d5a48), 0, y, 0, g); box(5.4, 3, 0.6, Lm(0x2c3d33), 0, 33, 0, g); for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) add(new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), lamp), -1.8 + i * 1.2, 32.3 + k * 1.3, 0.32, g); g.rotation.y = Math.atan2(-x, -z); return g; };
  tower(-36, -52); tower(36, -52);
  const cloudT = tex(256, 128, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,0.95)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(40 + i * 22 + rnd(-6, 6), 70 + rnd(-18, 12), rnd(22, 38), 0, 7); g.fill(); } });
  for (let i = 0; i < 8; i++) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ map: cloudT, transparent: true, depthWrite: false, fog: false })), rnd(-140, 140), rnd(45, 80), -150 - rnd(0, 40)); m.lookAt(0, 0, 0); }
  let roar = 0;
  return {
    group, sky, fog, B1, B2, B3, HOME, D,
    roar() { roar = 1; },
    update(T, cheer) { roar = Math.max(roar - 0.004, 0); const c = Math.max(cheer, roar); fans.forEach((f) => { f.m.position.y = f.y + Math.abs(Math.sin(T * (4 + c * 7) + f.ph)) * (0.03 + c * 0.35); }); },
  };
}

// ── 불꽃놀이 ──
function fireworks(sc) {
  const N = 900, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.9, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  pts.frustumCulled = false; sc.add(pts);
  const palette = [[1, 0.85, 0.4], [1, 0.4, 0.35], [1, 1, 0.95], [0.55, 0.75, 1]];
  let next = 0;
  for (let i = 0; i < N; i++) pos[i * 3 + 1] = -999;
  return {
    reset() { for (let i = 0; i < N; i++) { life[i] = 0; pos[i * 3 + 1] = -999; } geo.attributes.position.needsUpdate = true; },
    burst(at) {
      const c = palette[Math.floor(Math.random() * palette.length)];
      for (let k = 0; k < 180; k++) {
        const i = next; next = (next + 1) % N;
        const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, s = 9 + Math.random() * 5, q = Math.sqrt(1 - u * u);
        pos.set([at.x, at.y, at.z], i * 3); vel.set([q * Math.cos(th) * s, u * s, q * Math.sin(th) * s], i * 3); col.set(c, i * 3); life[i] = 1.6 + Math.random() * 0.6;
      }
    },
    update(dt) {
      for (let i = 0; i < N; i++) {
        if (life[i] <= 0) continue; life[i] -= dt;
        vel[i * 3 + 1] -= 6 * dt; for (let a = 0; a < 3; a++) { vel[i * 3 + a] *= 1 - dt * 1.2; pos[i * 3 + a] += vel[i * 3 + a] * dt; }
        if (life[i] <= 0) pos[i * 3 + 1] = -999;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
