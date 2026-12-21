// 시험 화면 공통 소리 — 아이폰에서도 크기가 맞게(Web Audio), 처음 화면을 누를 때 소리를 깨워요.
// 켜기·끄기는 모든 화면이 같이 써요 (저장 'rn_snd' = '1' | '0', 처음엔 켜짐).
// 쓰는 곳: play.html · hq.html · stadium.html · news.html (match.html 은 자기 소리를 쓰되 이 켜기·끄기를 따라요)
// 아이폰은 옆의 무음 스위치를 켜 두면 게임 소리가 나지 않아요.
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
  // 처음 누를 때 깨우기 (아이폰은 사람 손길이 있어야 소리가 나요)
  function wake() {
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
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = BUF[k]; s.loop = true; g.gain.value = L.vol; s.connect(g).connect(master); s.start(); L.src = s; L.g = g;
  }
  function loop(k, vol = 0.1) {   // 깔리는 소리(관중 웅성웅성): 크기만 바꾸려면 다시 부르면 돼요
    if (!ctx()) return;
    const L = (LOOP[k] = LOOP[k] || {}); L.want = true; L.vol = vol;
    if (L.g) { L.g.gain.setTargetAtTime(vol, ac.currentTime, 0.2); return; }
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
