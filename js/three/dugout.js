// 더그아웃 3D 라인업 — 선수단 탭 위쪽 장면. 라인업 9명이 블록 몸으로 서 있고, 누르면 선수 카드가 열려요
import * as THREE from '../../lib/three/three.module.min.js';
import { makeChar, setExpr, pose, apply, SPECS, px } from './blockchar.js';

const spec = (jersey, cap) => ({
  ...SPECS.player, cap, bill: cap, capLogo: '#ffc531',
  top: jersey, sleeve: 3, sleeveColor: cap, pants: '#f6f6f2', socks: cap, belt: cap,
  frontTex: (g) => { px(g, 0, 0, jersey, 16, 14); px(g, 6, 0, cap, 4, 1); px(g, 7, 1, cap, 2, 1); px(g, 8, 2, cap, 1, 12); },
  backTex: (g) => { px(g, 0, 0, jersey, 16, 14); px(g, 5, 0, cap, 6, 1); },
});
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const M = (c) => new THREE.MeshLambertMaterial({ color: c });
const box = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };

// api: { players: [{id, n, num, pos, o, inj}], jersey, cap, onTap(id) }
export function createDugout(root, api) {
  root.classList.add('dgt');
  root.innerHTML = '<div class="dgt-cv"></div><div class="dgt-lb"></div>';
  const cvHost = root.querySelector('.dgt-cv'), lbHost = root.querySelector('.dgt-lb');
  let cw = 390, ch = 230;
  const W = () => cw, H = () => ch;
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x6fc1ee, 1);
  cvHost.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 80);
  cam.position.set(0, 6.5, 14); cam.lookAt(0, 1.6, 0);
  scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x5d7a3a, 1.25));
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.0);
  sun.position.set(-6, 12, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 8, bottom: -8, near: 1, far: 40 });
  scene.add(sun);

  // 땅 · 더그아웃 (뒷벽 · 지붕 · 벤치)
  const set = new THREE.Group(); scene.add(set);
  set.add(box(26, 0.6, 12, 0x7cc35c, 0, -0.3, 0));
  set.add(box(26, 0.62, 3.2, 0xe8d29c, 0, -0.3, 3.6));
  for (let i = -12; i <= 12; i += 2) set.add(box(1, 0.04, 1, i % 4 ? 0x72b955 : 0x86cf66, i, 0.02, -1.4 + (i % 3)));
  set.add(box(26, 3.4, 0.6, 0x1d2b53, 0, 1.7, -4.2));
  set.add(box(26, 0.35, 2.4, api.capHex || 0x1d2b53, 0, 3.55, -3.4));
  for (const x of [-12.5, -6.2, 0, 6.2, 12.5]) set.add(box(0.35, 3.3, 0.35, 0xf4f2ea, x, 1.65, -2.4));
  set.add(box(24, 0.35, 0.9, 0x9a6a3f, 0, 0.55, -3.5));
  set.add(box(24, 0.9, 0.18, 0x7d5230, 0, 0.9, -3.95));
  for (const x of [-6.5, 6.8]) set.add(box(0.9, 0.35, 0.4, 0xff7a2f, x, 0.2, 2.4));

  set.add(box(16, 0.8, 2.2, 0xcfc7b6, 0, 0.4, -1.6));
  const jersey = api.jersey || '#f6f6f2', cap = api.cap || '#1d2b53';
  const chars = [];
  const ps = api.players.slice(0, 9);
  const rows = [ps.slice(0, 5), ps.slice(5)];
  const SX = 1.9;
  rows.forEach((row, r) => {
    const z = r === 0 ? 1.5 : -1.6, y = r === 0 ? 0 : 0.8;
    row.forEach((p, i) => {
      const c = makeChar(spec(jersey, cap));
      c.scale.setScalar(0.95);
      c.position.set((i - (row.length - 1) / 2) * SX + (r ? 0 : 0), y, z);
      c.userData.pid = p.id; c.userData.ph = i * 1.7 + r;
      if (p.inj) setExpr(c, 'sad');
      scene.add(c);
      const lb = document.createElement('button');
      lb.className = 'dgt-l' + (p.inj ? ' inj' : ''); lb.dataset.id = p.id;
      lb.innerHTML = `<i>${esc(p.num)}</i><b>${esc(p.n)}</b><em>${esc(p.o)}</em>`;
      lb.setAttribute('aria-label', `${p.n} ${p.pos}`);
      lbHost.appendChild(lb);
      chars.push({ c, lb, p, hop: 0 });
    });
  });

  const ray = new THREE.Raycaster(), v = new THREE.Vector2();
  function hit(e) {
    const r = renderer.domElement.getBoundingClientRect();
    v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v, cam);
    const h = ray.intersectObjects(chars.map((x) => x.c), true)[0];
    if (!h) return null;
    let o = h.object; while (o && !o.userData.pid) o = o.parent;
    return chars.find((x) => x.c === o) || null;
  }
  renderer.domElement.addEventListener('click', (e) => { const x = hit(e); if (x) { x.hop = 0.0001; api.onTap?.(x.p.id); } });
  lbHost.addEventListener('click', (e) => {
    const b = e.target.closest('.dgt-l'); if (!b) return;
    const x = chars.find((q) => q.p.id === b.dataset.id); if (x) x.hop = 0.0001;
    api.onTap?.(b.dataset.id);
  });

  function frame() {
    cw = root.clientWidth || innerWidth; ch = root.clientHeight || 230;
    const w = cw, h = ch, a = w / h;
    const vw = 11.5, vh = vw / a;
    cam.left = -vw / 2; cam.right = vw / 2; cam.top = vh * 0.4; cam.bottom = -vh * 0.6;
    cam.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  frame();
  addEventListener('resize', frame);
  const tmp = new THREE.Vector3();
  const clock = new THREE.Clock();
  function loop() {
    const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
    for (const x of chars) {
      let p;
      if (x.hop > 0) { x.hop += dt; p = pose('cheer', x.hop * 3, x.c.userData.ph); if (x.hop > 1.1) x.hop = 0; }
      else p = pose('idle', t, x.c.userData.ph);
      apply(x.c, p, dt);
      tmp.set(x.c.position.x, x.c.position.y + 2.9, x.c.position.z).project(cam);
      x.lb.style.transform = `translate3d(${(tmp.x * 0.5 + 0.5) * cw}px, ${(-tmp.y * 0.5 + 0.5) * ch}px, 0) translate(-50%, -100%)`;
    }
    renderer.render(scene, cam);
  }
  renderer.setAnimationLoop(loop);
  return {
    resize: frame,
    pause: () => renderer.setAnimationLoop(null),
    resume: () => { clock.getDelta(); frame(); renderer.setAnimationLoop(loop); },
    refresh: (list) => { for (const q of list) { const x = chars.find((c) => c.p.id === q.id); if (!x) continue; const e = x.lb.querySelector('em'); if (e && e.textContent !== String(q.o)) e.textContent = q.o; x.lb.classList.toggle('inj', !!q.inj); setExpr(x.c, q.inj ? 'sad' : 'normal'); } },
    dispose: () => {
      renderer.setAnimationLoop(null); removeEventListener('resize', frame);
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) [].concat(m).forEach((q) => { q.map?.dispose(); q.dispose(); }); });
      renderer.dispose(); renderer.forceContextLoss?.(); root.innerHTML = '';
    },
  };
}
