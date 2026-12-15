// 뼈대 있는 3D 모델(GLB)을 blockchar와 같은 뼈대 이름으로 감싸는 어댑터
// stadium.js / blockchar.js의 pose()·apply()가 j.body·head·armL·armR·legL·legR 회전을 정하면,
// 그 회전을 '세상 기준 축'으로 해석해서 실제 뼈(Hips/Spine/Head/LeftArm…)에 옮겨 줘요.
// 호출: proto/renewal/index.html (loadRigged로 불러 makeChar 대신 넘김)
import * as THREE from '../../lib/three/three.module.min.js';
import { GLTFLoader } from '../../lib/three/addons/GLTFLoader.js';
import { clone as skClone } from '../../lib/three/addons/SkeletonUtils.js';

const U = 1 / 8;
const TARGET_H = 22 * U; // blockchar와 같은 키
const PICK = {
  body: [/^spine$/i, /spine0?1?$/i, /spine/i],
  head: [/^head$/i, /head/i],
  armL: [/^left_?arm$/i, /left.*upper.*arm/i, /l.*upperarm/i, /leftarm/i],
  armR: [/^right_?arm$/i, /right.*upper.*arm/i, /r.*upperarm/i, /rightarm/i],
  legL: [/^left_?up_?leg$/i, /left.*thigh/i, /leftupleg/i, /l.*thigh/i],
  legR: [/^right_?up_?leg$/i, /right.*thigh/i, /rightupleg/i, /r.*thigh/i],
  handL: [/^left_?hand$/i, /lefthand/i, /l.*hand$/i],
  handR: [/^right_?hand$/i, /righthand/i, /r.*hand$/i],
  foreL: [/^left_?fore_?arm$/i, /leftforearm/i, /l.*forearm/i],
  foreR: [/^right_?fore_?arm$/i, /rightforearm/i, /r.*forearm/i],
};
function findBone(bones, key) {
  for (const re of PICK[key]) { const b = bones.find((x) => re.test(x.name)); if (b) return b; }
  return null;
}

export async function loadRigged(url) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const proto = gltf.scene;
  proto.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material.metalness = 0; o.material.roughness = Math.max(0.55, o.material.roughness ?? 0.6); } } });
  const bones = []; proto.traverse((o) => { if (o.isBone) bones.push(o.name); });
  const clips = gltf.animations || [];
  const make = (spec = {}, role = 'fielder') => build(skClone(proto), role, spec, clips);
  make.boneNames = bones;
  return make;
}

// 원정 유니폼: 텍스처의 크림색 옷감은 회청색, 진한 빨강(글씨·양말)은 남색으로 바꿔요. 피부·볼터치는 그대로
const awayCache = new WeakMap();
function awayMap(map) {
  if (awayCache.has(map)) return awayCache.get(map);
  const img = map.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    const r = a[i], gg = a[i + 1], b = a[i + 2];
    if (r > 150 && r - b < 55 && gg > r * 0.86) { const k = (r + gg + b) / 3 / 235; a[i] = 168 * k; a[i + 1] = 182 * k; a[i + 2] = 206 * k; }
    else if (r < 205 && r > gg + 55 && r > b + 45) { const k = r / 180; a[i] = 34 * k; a[i + 1] = 52 * k; a[i + 2] = 96 * k; }
  }
  g.putImageData(d, 0, 0);
  const t = map.clone(); t.image = c; t.needsUpdate = true; awayCache.set(map, t); return t;
}

function build(model, role, spec, clips = []) {
  const root = new THREE.Group();
  const wrap = new THREE.Group(); root.add(wrap); // apply()가 wrap.position.y = rootY*U 로 써요
  wrap.add(model);
  model.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(model); const h = bb.max.y - bb.min.y || 1;
  const s = TARGET_H / h; model.scale.multiplyScalar(s); model.position.y = -bb.min.y * s;
  model.updateMatrixWorld(true);
  const bones = []; model.traverse((o) => { if (o.isBone) bones.push(o); });
  const B = {}; for (const k of Object.keys(PICK)) B[k] = findBone(bones, k);
  // 쉬는 자세를 기억하고, 팔은 아래로 내린 자세를 0으로 삼아요
  const rest = new Map(), parentW = new Map(), corr = new Map();
  const down = new THREE.Vector3(0, -1, 0), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  for (const k of ['body', 'head', 'armL', 'armR', 'legL', 'legR']) {
    const b = B[k]; if (!b) continue;
    rest.set(b, b.quaternion.clone());
    const pw = new THREE.Quaternion(); b.parent.getWorldQuaternion(pw); parentW.set(b, pw);
    const fore = B[k === 'armL' ? 'foreL' : 'foreR'];
    if ((k === 'armL' || k === 'armR') && fore) {
      b.getWorldPosition(tmp); fore.getWorldPosition(tmp2);
      corr.set(b, new THREE.Quaternion().setFromUnitVectors(tmp2.sub(tmp).normalize(), down));
    }
  }
  const j = {};
  for (const k of ['body', 'head', 'armL', 'armR', 'legL', 'legR']) j[k] = new THREE.Group();
  j.handL = B.handL || new THREE.Group(); j.handR = B.handR || new THREE.Group();
  const qd = new THREE.Quaternion(), qa = new THREE.Quaternion(), qpInv = new THREE.Quaternion();
  // 모델에 들어 있는 동작(환호·손 흔들기)을 틀 때는 pose() 대신 그 동작이 뼈를 움직여요
  const allRest = bones.map((b) => [b, b.position.clone(), b.quaternion.clone(), b.scale.clone()]);
  const mixer = new THREE.AnimationMixer(model); let act = null;
  const clip = { on: false };
  function sync() {
    if (clip.on) return;
    for (const k of ['body', 'head', 'armL', 'armR', 'legL', 'legR']) {
      const b = B[k]; if (!b) continue;
      qd.setFromEuler(j[k].rotation);
      const c = corr.get(b); if (c) qd.multiply(c);
      const pw = parentW.get(b); qpInv.copy(pw).invert();
      qa.copy(qpInv).multiply(qd).multiply(pw);
      b.quaternion.copy(qa).multiply(rest.get(b));
    }
  }
  model.traverse((o) => { if (o.isSkinnedMesh) o.onBeforeRender = sync; });
  // 원정팀(상대) 유니폼: 아직 전용 색 모델이 없어 살짝 푸른빛으로만 구분 (시제품)
  if (spec.tint) model.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color(spec.tint)); } });
  if (spec.away) model.traverse((o) => { if (o.isMesh && o.material?.map) { o.material = o.material.clone(); o.material.map = awayMap(o.material.map); } });
  // 손뼈에 붙이는 소품: 뼈의 크기·방향을 되돌려서 몸 기준 크기·방향으로 달아요
  const items = {};
  const M = (c) => new THREE.MeshToonMaterial({ color: c });
  const attach = (bone, obj, dir) => {
    const ws = new THREE.Vector3(); bone.getWorldScale(ws); obj.scale.multiplyScalar(1 / (ws.x || 1));
    const wq = new THREE.Quaternion(); bone.getWorldQuaternion(wq);
    const want = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    obj.quaternion.copy(wq.invert().multiply(want)); bone.add(obj);
  };
  if (role === 'batter' && B.handR) {
    const bat = new THREE.Group();
    const g1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.38, 10), M(0x3b2a1a)); g1.position.y = 0.05; bat.add(g1);
    const g2 = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.045, 0.95, 12), M(0xd8b27a)); g2.position.y = 0.7; bat.add(g2);
    attach(B.handR, bat, new THREE.Vector3(0.15, 0.35, 1)); items.bat = bat;
  }
  if ((role === 'fielder' || role === 'pitcher' || role === 'catcher') && B.handL) {
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), M(0x8b5a2b)); glove.scale.set(1, 1.1, 0.7); attach(B.handL, glove, new THREE.Vector3(0, -1, 0)); items.glove = glove;
  }
  const play = (i = 0, once = false) => {
    const c = clips[i]; if (!c) return 0;
    if (act) act.stop();
    act = mixer.clipAction(c); act.reset(); act.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); act.clampWhenFinished = true; act.play();
    clip.on = true; return c.duration;
  };
  const stop = () => { if (act) act.stop(); act = null; clip.on = false; for (const [b, p, q, sc] of allRest) { b.position.copy(p); b.quaternion.copy(q); b.scale.copy(sc); } };
  const tick = (dt) => { if (clip.on) mixer.update(dt); };
  root.userData = { play, stop, tick, clipNames: clips.map((c) => c.name), s: spec, j, faces: { normal: null }, faceMat: { map: null, needsUpdate: false }, items, expr: 'normal', role, rigged: true, bones: B };
  return root;
}
