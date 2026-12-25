// 시험 화면 공통 소리 — 아이폰에서도 크기가 맞게(Web Audio), 처음 화면을 누를 때 소리를 깨워요.
// 켜기·끄기는 모든 화면이 같이 써요 (저장 'rn_snd' = '1' | '0', 처음엔 켜짐).
// 쓰는 곳: play.html · hq.html · stadium.html · news.html (match.html 은 자기 소리를 쓰되 이 켜기·끄기를 따라요)
// 아이폰 무음 스위치를 켜 둬도 소리가 나요 (ringer).
(() => {
  const base = (document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : './') + '../../assets/sfx/';
  const AC = window.AudioContext || window.webkitAudioContext;
  let ac = null, master = null;
  const BUF = {}, LOAD = {}, LOOP = {};
  const isOn = () => { try { return localStorage.getItem('rn_snd') !== '0'; } catch (e) { return true; } };
  function ctx() {
    if (ac || !AC) return ac;
    try { ac = new AC({ latencyHint: 'interactive' }); master = ac.createGain(); master.gain.value = isOn() ? 1 : 0; master.connect(ac.destination); } catch (e) { ac = null; }
    return ac;
  }
  function load(k) {
    if (BUF[k] || LOAD[k] || !ctx()) return LOAD[k];
    LOAD[k] = fetch(base + k + '.mp3').then((r) => r.arrayBuffer()).then((ab) => new Promise((ok, no) => ac.decodeAudioData(ab, ok, no))).then((b) => { BUF[k] = b; return b; }).catch(() => null);
    return LOAD[k];
  }
  // 아이폰 무음 스위치를 켜 둬도 게임 소리가 나게: 사파리 17+ 는 audioSession 'playback', 그 전 버전은 소리 없는 오디오를 함께 틀어 미디어 소리로 바꿔요
  const ringer = (() => { let el = null, on = false; const silent = () => { const n = 4000, b = new Uint8Array(44 + n), v = new DataView(b.buffer); const w = (o, s) => [...s].forEach((c, i) => (b[o + i] = c.charCodeAt(0))); w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44); return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); };
    const go = () => { if (on) return; on = true; try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch (e) {} if (!/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return; try { el = new Audio(silent()); el.loop = true; el.setAttribute('playsinline', ''); el.play().catch(() => { on = false; }); } catch (e) {} };
    addEventListener('pagehide', () => { try { el && el.pause(); } catch (e) {} on = false; });
    return go; })();
  // 처음 누를 때 깨우기 (아이폰은 사람 손길이 있어야 소리가 나요)
  function wake() {
    if (isOn()) ringer();
    if (!ctx()) return;
    if (ac.state !== 'running') ac.resume().catch(() => {});
    try { const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0); } catch (e) {}
    for (const k in LOOP) if (LOOP[k].want && !LOOP[k].src) startLoop(k);
  }
  ['pointerdown', 'touchend', 'keydown'].forEach((ev) => addEventListener(ev, wake, { capture: true, passive: true }));
  function play(k, vol = 0.6) {
    if (!isOn() || !ctx()) return;
    const go = (b) => { if (!b || ac.state !== 'running') return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g).connect(master); s.start(); };
    if (BUF[k]) go(BUF[k]); else { const p = load(k); if (p) p.then(go); }
  }
  function startLoop(k) {
    const L = LOOP[k]; if (!L || L.src || !BUF[k] || !ac || ac.state !== 'running') return;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = BUF[k]; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(L.vol, ac.currentTime, 0.35); s.connect(g).connect(master); s.start(); L.src = s; L.g = g;   // 천천히 커지며 시작 (장소를 옮길 때 앞 곡과 부드럽게 겹쳐요)
  }
  function loop(k, vol = 0.1) {   // 깔리는 소리(관중 웅성웅성): 크기만 바꾸려면 다시 부르면 돼요
    if (!ctx()) return;
    const L = (LOOP[k] = LOOP[k] || {}); L.want = true; L.vol = vol;
    if (L.g) { L.g.gain.setTargetAtTime(vol, ac.currentTime, 0.2); return; }
    // 아직 화면을 한 번도 누르지 않았으면(소리가 날 수 없을 때) 음악 파일은 받지 않고 기다려요: 첫 로딩을 가볍게
    if (!BUF[k] && ac.state !== 'running') { if (!L.wait) { L.wait = 1; const go = () => { removeEventListener('pointerdown', go, true); removeEventListener('keydown', go, true); L.wait = 0; setTimeout(() => { if (L.want) { const q = load(k); if (q) q.then(() => { if (!L.want) return; if (ac.state === 'running') startLoop(k); else ac.resume().then(() => startLoop(k)).catch(() => {}); }); } }, 30); }; addEventListener('pointerdown', go, true); addEventListener('keydown', go, true); } return; }
    const p = load(k); if (BUF[k]) startLoop(k); else if (p) p.then(() => L.want && startLoop(k));
  }
  function stop(k) { const L = LOOP[k]; if (!L) return; L.want = false; if (L.src) { try { L.src.stop(); } catch (e) {} } L.src = null; L.g = null; }
  function set(on) {
    try { localStorage.setItem('rn_snd', on ? '1' : '0'); } catch (e) {}
    if (ctx() && master) master.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, 0.05);
  }
  addEventListener('pagehide', () => { try { ac && ac.suspend(); } catch (e) {} });
  addEventListener('pageshow', () => { try { ac && isOn() && ac.resume(); } catch (e) {} });
  // 배경음악: 장소마다 한 곡(assets/sfx/bgm_*.mp3, Higgsfield로 만든 45초 반복 곡). 소리 끄기를 따르고, 음악만 따로 끌 수도 있어요 ('rn_bgm' = '0')
  let curBgm = null;
  const musOn = () => { try { return localStorage.getItem('rn_bgm') !== '0'; } catch (e) { return true; } };
  function fadeStop(k) { const L = LOOP[k]; if (!L) return; L.want = false; if (L.g && ac) { L.g.gain.setTargetAtTime(0, ac.currentTime, 0.25); const s = L.src; setTimeout(() => { try { s && s.stop(); } catch (e) {} }, 1200); L.src = null; L.g = null; } else stop(k); }
  function bgm(k, vol = 0.2) {
    if (k === curBgm && LOOP[k] && LOOP[k].want) return;
    if (curBgm) fadeStop(curBgm);
    curBgm = k || null;
    if (k && musOn()) loop(k, vol);
  }
  function musToggle() { const n = !musOn(); try { localStorage.setItem('rn_bgm', n ? '1' : '0'); } catch (e) {} const k = curBgm; if (!n && k) { fadeStop(k); } else if (n && k) { curBgm = null; bgm(k); } return n; }
  window.RSND = { play, loop, stop, set, on: isOn, bgm, musOn, musToggle, toggle: () => { const n = !isOn(); set(n); return n; }, preload: (...ks) => ks.forEach(load) };
})();
// 화면 이동 표시: 어디서 어디로 가는지 잠깐 보여 줘요 (문으로 들어갈 때·옆으로 밀어 뒤로 갈 때·버튼으로 옮겨 갈 때 모두)
// 화면마다 RNAV.set('이름') 을 불러 두면, 떠날 때 이름을 기억했다가 다음 화면에서 '○○ ▸ △△' 띠를 띄워요
(() => {
  let here = '', pend = null;
  const take = () => { try { const v = sessionStorage.getItem('rn_last'); sessionStorage.removeItem('rn_last'); return v; } catch (e) { return null; } };
  function show(from, to) {
    if (!from || !to || from === to || to === '첫 화면') return;   // 첫 화면은 그림 한 장 그대로 (띠 안 띄움)
    if (!document.getElementById('rnav-css')) { const c = document.createElement('style'); c.id = 'rnav-css'; c.textContent = `.rnav{position:fixed;left:50%;top:22%;transform:translate(-50%,-8px);z-index:9999;display:flex;align-items:center;gap:8px;padding:7px 16px 6px;border-radius:22px;background:linear-gradient(#6b4426,#4a2c16);border:2px solid #d9a85a;box-shadow:0 6px 14px rgba(0,0,0,.5);color:#f3dcb0;font:15px 'Cafe24Ssurround','Jua',sans-serif;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .25s,transform .25s}.rnav.on{opacity:1;transform:translate(-50%,0)}.rnav b{font-weight:normal;color:#ffd36a}.rnav .to{color:#fff}`; document.head.appendChild(c); }
    const d = document.createElement('div'); d.className = 'rnav'; d.innerHTML = `<span>${from}</span><b>▸</b><span class="to">${to}</span>`; document.body.appendChild(d);
    requestAnimationFrame(() => d.classList.add('on')); setTimeout(() => d.classList.remove('on'), 1500); setTimeout(() => d.remove(), 1900);
  }
  function set(name, inner) { if (!name) return; if (inner && here && here !== name) show(here, name); else if (pend) { show(pend, name); pend = null; } here = name; }
  addEventListener('pageshow', () => { const v = take(); if (!v) return; if (here) show(v, here); else pend = v; });
  addEventListener('pagehide', () => { try { if (here) sessionStorage.setItem('rn_last', here); } catch (e) {} });
  window.RNAV = { set, show };
})();
