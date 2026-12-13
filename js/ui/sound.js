// Web Audio 효과음: 경기장 소리는 진짜 녹음(assets/sfx), 나머지는 합성
// 녹음 파일을 못 불러오면 예전 합성 소리로 자동으로 대신해요
let ctx = null;
let enabled = true;
try { enabled = localStorage.getItem('bc_sound') !== 'off'; } catch { /* noop */ }

export function soundOn() { return enabled; }
// 중계 음성(영어 외침): 브라우저 내장 음성 합성 사용
let voice = true;
try { voice = localStorage.getItem('bc_voice') !== 'off'; } catch { /* noop */ }
export function voiceOn() { return voice; }
export function toggleVoice() {
  voice = !voice;
  try { localStorage.setItem('bc_voice', voice ? 'on' : 'off'); } catch { /* noop */ }
  if (!voice) { try { window.speechSynthesis?.cancel(); } catch { /* noop */ } }
  return voice;
}
// ───────── 블록 목소리: 마크 주민 / 동숲처럼 삑삑대는 합성 말소리 ─────────
// 한 음절 = 사각파 + 입모양 필터(포먼트). 음높이 곡선으로 기쁨·실망·놀람을 표현해요.
let vbus = null;
function voiceBus(c) {
  if (vbus && vbus.ctx === c) return vbus.in;
  const g = c.createGain(); g.gain.value = 3.5;
  const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.knee.value = 8; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.12;
  g.connect(lim); lim.connect(c.destination); vbus = { ctx: c, in: g };
  return g;
}
function syl(f0, dur, when, o = {}) {
  const c = ensure(); if (!c) return;
  const { type = 'square', glide = 1, vib = 0, gain = 0.07, formant = 900, q = 3.5 } = o;
  const t = c.currentTime + when;
  const osc = c.createOscillator(); osc.type = type;
  osc.frequency.setValueAtTime(f0, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(60, f0 * glide), t + dur);
  if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 9 + Math.random() * 3; lg.gain.value = f0 * vib; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + 0.05); }
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(formant, t); f.frequency.linearRampToValueAtTime(formant * 1.5, t + dur * 0.6); f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.012); g.gain.setValueAtTime(gain, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(f); f.connect(g); g.connect(voiceBus(c)); osc.start(t); osc.stop(t + dur + 0.06);
}
const rnd = (a, b) => a + Math.random() * (b - a);
// 여러 블록이 한꺼번에 외치는 소리 (음높이를 조금씩 다르게)
function chorus(n, f0, dur, glide, spread = 0.18, o = {}) {
  for (let i = 0; i < n; i++) syl(f0 * rnd(1 - spread, 1 + spread * 1.6), dur * rnd(0.85, 1.2), rnd(0, 0.18), { glide, vib: 0.02, gain: 0.045, ...o });
}
const VOICES = {
  strike: () => { syl(520, 0.09, 0, { glide: 0.78, gain: 0.08, formant: 1200 }); syl(430, 0.13, 0.1, { glide: 0.7, gain: 0.07, formant: 800 }); },
  strikeout: () => { [0, 0.15, 0.3].forEach((w, i) => syl(560 - i * 70, 0.1, w, { glide: 0.8, gain: 0.08, formant: 1100 })); syl(300, 0.3, 0.46, { glide: 0.5, gain: 0.08, formant: 700 }); },
  homerun: () => { syl(330, 0.32, 0, { glide: 2.1, vib: 0.03, gain: 0.085, formant: 1000 }); syl(760, 0.5, 0.3, { glide: 1.25, vib: 0.04, gain: 0.085, formant: 1500 }); chorus(5, 620, 0.45, 1.3, 0.25, { formant: 1400 }); },
  hit: () => { syl(500, 0.1, 0, { glide: 1.3, formant: 1300 }); syl(680, 0.16, 0.11, { glide: 1.2, formant: 1500 }); chorus(2, 640, 0.2, 1.2); },
  double: () => { [0, 0.1, 0.2].forEach((w, i) => syl(480 + i * 120, 0.1, w, { glide: 1.2, formant: 1400 })); chorus(3, 700, 0.25, 1.2); },
  out: () => { syl(420, 0.34, 0, { glide: 0.52, vib: 0.02, gain: 0.075, formant: 700 }); },
  error: () => { syl(380, 0.12, 0, { glide: 1.4, formant: 1000 }); syl(380, 0.4, 0.16, { glide: 0.6, vib: 0.06, formant: 700 }); },
  safe: () => { syl(600, 0.1, 0, { glide: 1.4, formant: 1400 }); syl(520, 0.2, 0.12, { glide: 1.1, formant: 1200 }); },
  walk: () => { syl(300, 0.14, 0, { glide: 1.1, formant: 650 }); syl(330, 0.18, 0.18, { glide: 0.9, formant: 650 }); },
  cheer: () => { chorus(7, 600, 0.42, 1.25, 0.35, { formant: 1400 }); },
  boo: () => { chorus(6, 190, 0.9, 0.72, 0.22, { type: 'sawtooth', formant: 420, q: 2, gain: 0.04 }); },
};
const KIND = [[/strike three/i, 'strikeout'], [/strike/i, 'strike'], [/home run/i, 'homerun'], [/double play|out/i, 'out'], [/double|triple/i, 'double'], [/hit/i, 'hit'], [/error/i, 'error'], [/safe/i, 'safe'], [/ball four|walk/i, 'walk']];
export function say(text, { force = false } = {}) {
  if (!force && (!enabled || !voice)) return false;
  const k = (KIND.find(([r]) => r.test(String(text))) || [])[1] || String(text);
  const fn = VOICES[k]; if (!fn) return false;
  try { fn(); return true; } catch { return false; }
}
export function blockVoice(kind) { return say(kind); }
export function toggleSound() {
  enabled = !enabled;
  try { localStorage.setItem('bc_sound', enabled ? 'on' : 'off'); } catch { /* noop */ }
  if (enabled) ensure();
  return enabled;
}

function ensure() {
  if (!enabled) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    loadSamples(ctx);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, type, dur, gain = 0.1, when = 0, slideTo = null) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.1, freq = 1200, q = 0.8, when = 0, attack = 0.005) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + when;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(c.destination);
  src.start(t); src.stop(t + dur + 0.02);
}

// ───────── 진짜 효과음: Higgsfield로 만든 경기장 녹음 8개 (assets/sfx) ─────────
const SAMPLE_NAMES = ['bat', 'mitt', 'crowd', 'cheer', 'homerun', 'boo', 'applause', 'chant'];
const SBASE = new URL('../../assets/sfx/', import.meta.url);
const samples = {};
let sampleLoad = null;
function decode(c, ab) {
  return new Promise((ok, no) => { const p = c.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); });
}
function loadSamples(c) {
  if (sampleLoad || typeof fetch !== 'function') return sampleLoad;
  sampleLoad = Promise.all(SAMPLE_NAMES.map(async (n) => {
    try {
      const r = await fetch(new URL(`${n}.mp3`, SBASE));
      if (!r.ok) return;
      samples[n] = await decode(c, await r.arrayBuffer());
    } catch { /* 합성 소리로 대신 */ }
  })).then(() => {
    // 녹음이 늦게 도착했으면 이미 깔린 합성 관중 소리를 진짜 녹음으로 바꿔요
    if (crowd && !crowd.real && samples.crowd) {
      const lvl = crowd.level; const mult = crowd.g.gain.value / crowd.base;
      stopCrowd(); startCrowd(lvl); setCrowd(mult);
    }
  });
  return sampleLoad;
}
export function samplesReady() { return SAMPLE_NAMES.filter((n) => samples[n]).length; }
// 녹음 재생: 없으면 null을 돌려줘서 합성 소리로 대신하게 해요
function sample(name, gain = 1, { when = 0, rate = 1, dur = 0, loop = false } = {}) {
  const c = ensure(); const b = samples[name];
  if (!c || !b) return null;
  const t = c.currentTime + when;
  const src = c.createBufferSource(); src.buffer = b; src.loop = loop; src.playbackRate.value = rate;
  const g = c.createGain(); g.gain.setValueAtTime(gain, t);
  if (dur && !loop && dur < b.duration / rate) {
    g.gain.setValueAtTime(gain, t + Math.max(0, dur - 0.45));
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    src.stop(t + dur + 0.05);
  }
  src.connect(g); g.connect(c.destination); src.start(t);
  return { src, g };
}

// 관중 함성 배경음: 낮게 깔리는 웅성거림 + 가끔 파도처럼 커지는 소리
let crowd = null;
export function startCrowd(level = 0.025) {
  const c = ensure();
  if (!c || crowd) return;
  if (samples.crowd) {
    // 진짜 관중 웅성거림을 계속 반복하고, 가끔 작은 환호가 파도처럼 지나가요
    const base = level * 12;
    const s = sample('crowd', base, { loop: true });
    crowd = { src: s.src, g: s.g, base, level, real: true, swell: setInterval(() => { if (Math.random() < 0.22) sample('cheer', level * 4, { dur: 1.8, rate: 0.9 + Math.random() * 0.2 }); }, 3200) };
    return;
  }
  const len = c.sampleRate * 3;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = last * 6; }
  const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.5;
  const g = c.createGain(); g.gain.value = level;
  src.connect(f); f.connect(g); g.connect(c.destination); src.start();
  crowd = { src, g, base: level, level, real: false, swell: setInterval(() => { if (Math.random() < 0.35) noise(1.6, level * 1.6, 1300, 0.5, 0, 0.5); }, 2600) };
}
export function setCrowd(mult = 1) {
  if (!crowd || !ctx) return;
  crowd.g.gain.setTargetAtTime(crowd.base * mult, ctx.currentTime, 0.4);
}
export function stopCrowd() {
  if (!crowd) return;
  try { crowd.src.stop(); } catch { /* noop */ }
  clearInterval(crowd.swell);
  crowd = null;
}

export const sfx = {
  click: () => tone(720, 'sine', 0.05, 0.04),
  pitch: () => noise(0.12, 0.05, 2400, 1.2),
  mitt: () => { if (sample('mitt', 0.85)) return; noise(0.06, 0.18, 900, 1.5); tone(140, 'sine', 0.08, 0.12); },
  ball: () => tone(320, 'triangle', 0.07, 0.05),
  foul: () => { noise(0.05, 0.12, 2000, 2); tone(400, 'triangle', 0.06, 0.05); },
  bat: () => { if (sample('bat', 0.95)) return; noise(0.05, 0.35, 3000, 2); tone(180, 'triangle', 0.12, 0.18, 0, 80); },
  out: () => tone(200, 'sawtooth', 0.14, 0.05, 0, 120),
  cheer: (gain = 0.08, dur = 1.4) => { if (sample('cheer', Math.min(0.9, gain * 9), { dur: dur + 0.6 })) return; noise(dur, gain, 1100, 0.4, 0, 0.15); noise(dur * 0.8, gain * 0.6, 2600, 0.6, 0.1, 0.2); },
  homerun: () => {
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 'triangle', 0.3, 0.12, i * 0.09));
    if (!sample('homerun', 0.9, { when: 0.05 })) noise(2.2, 0.12, 1100, 0.35, 0.05, 0.25);
  },
  run: () => { tone(660, 'square', 0.08, 0.04); tone(880, 'square', 0.1, 0.04, 0.08); },
  strikeout: () => { tone(260, 'sawtooth', 0.12, 0.06); tone(180, 'sawtooth', 0.2, 0.06, 0.1); },
  win: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 'sine', 0.35, 0.12, i * 0.12)),
  loss: () => [400, 350, 300, 240].forEach((f, i) => tone(f, 'triangle', 0.3, 0.08, i * 0.13)),
  levelup: () => [659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 'triangle', 0.18, 0.08, i * 0.07)),
  chant: () => { if (sample('chant', 0.8)) return; [0, 0.18, 0.36, 0.7, 0.88].forEach((w) => noise(0.06, 0.12, 1800, 1.2, w)); },
  boo: (dur = 1.6) => { if (voice) VOICES.boo(); if (sample('boo', 0.7, { dur: dur + 0.4 })) return; noise(dur, 0.1, 280, 0.6, 0, 0.35); noise(dur * 0.9, 0.06, 520, 0.8, 0.1, 0.4); tone(170, 'sawtooth', dur * 0.8, 0.035, 0, 110); },
  applause: (dur = 1.6) => { if (voice) VOICES.cheer(); if (sample('applause', 0.75, { dur: dur + 0.4 })) return; for (let i = 0; i < 14; i++) noise(0.05, 0.07, 2600 + Math.random() * 1400, 1.1, (i / 14) * dur * 0.9 + Math.random() * 0.06); noise(dur, 0.05, 2200, 0.5, 0, 0.3); },
  whistle: (n = 1) => { for (let i = 0; i < n; i++) { const w = i * 0.42; tone(2950, 'sine', 0.3, 0.09, w, 3150); tone(3050, 'sine', 0.3, 0.05, w, 3250); noise(0.3, 0.025, 4500, 1.5, w); } },
  coin: () => { tone(988, 'square', 0.07, 0.04); tone(1319, 'square', 0.2, 0.04, 0.07); },
};

// ───────── BGM: 외부 파일 없이 합성하는 두 곡 ─────────
// home: 느긋한 로파이 (C–G–Am–F, 85bpm) / game: 응원 오르간 (C–F–G–F, 118bpm)
let music = null;
const N = (n, o = 4) => 440 * Math.pow(2, (n - 9 + (o - 4) * 12) / 12); // C=0 … B=11
const PENTA = [0, 2, 4, 7, 9];
const CH = { home: [[0, 4, 7], [7, 11, 2], [9, 0, 4], [5, 9, 0]], game: [[0, 4, 7], [5, 9, 0], [7, 11, 2], [5, 9, 0]] };
const ROOT = { home: [0, 7, 9, 5], game: [0, 5, 7, 5] };
const TRACKS = {
  home: { bpm: 85, vol: 0.55 },
  game: { bpm: 118, vol: 0.62 },
};
function mtone(freq, type, dur, gain, t, att = 0.01) {
  const c = ctx; if (!c || !music) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(music.out); o.start(t); o.stop(t + dur + 0.05);
}
function mnoise(dur, gain, freq, type, t) {
  const c = ctx; if (!c || !music) return;
  const len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(music.out); src.start(t); src.stop(t + dur + 0.02);
}
function scheduleStep(name, step, t, spb) {
  const bar = Math.floor(step / 16) % 4, k = step % 16, ch = CH[name][bar], root = ROOT[name][bar];
  if (name === 'home') {
    if (k === 0) { ch.forEach((n) => mtone(N(n, 3), 'triangle', spb * 15, 0.05, t, 0.35)); }
    if (k === 0 || k === 8 || k === 11) mtone(N(root, 2), 'sine', spb * 3.2, 0.2, t);
    if (k === 0 || k === 8) { mtone(110, 'sine', 0.16, 0.22, t); }
    if (k % 4 === 2) mnoise(0.04, 0.05, 7000, 'highpass', t);
    if (k === 4 || k === 12) mnoise(0.11, 0.07, 1800, 'bandpass', t);
    // 느린 펜타토닉 멜로디: 마디마다 다른 모양
    const mel = [[0, 3, 0, 0, 2, 0, 0, 4], [4, 0, 0, 2, 0, 0, 3, 0], [2, 0, 4, 0, 0, 3, 0, 1], [3, 0, 0, 1, 0, 0, 2, 0]][bar];
    if (k % 2 === 0 && mel[k / 2] !== undefined && (mel[k / 2] !== 0 || (k === 0))) { const nn = PENTA[mel[k / 2] % 5] + 12; mtone(N(nn, 4), 'triangle', spb * 2.2, 0.075, t, 0.005); }
  } else {
    if (k % 4 === 0) { mtone(120, 'sine', 0.14, 0.3, t); mtone(N(root, 2), 'square', spb * 1.6, 0.06, t); }
    if (k === 4 || k === 12) { mnoise(0.12, 0.18, 1900, 'bandpass', t); mnoise(0.08, 0.1, 400, 'lowpass', t); }
    if (k % 2 === 1) mnoise(0.03, 0.045, 8000, 'highpass', t);
    // 오르간 아르페지오
    if (k % 2 === 0) { const n = ch[(k / 2) % 3] + 12; mtone(N(n, 4), 'square', spb * 1.5, 0.035, t); mtone(N(n, 4) * 2.005, 'sine', spb * 1.5, 0.02, t); }
    // 마디 끝 돌격 나팔(타-다-다-다-다!)
    if (bar === 3) { const m = { 8: 0, 10: 4, 12: 7 }[k]; if (m !== undefined) mtone(N(m + 12, 4), 'sawtooth', spb * 1.8, 0.07, t, 0.005); if (k === 14) { mtone(N(7 + 12, 4), 'sawtooth', spb * 2, 0.08, t); mtone(N(0 + 24, 4), 'sawtooth', spb * 2, 0.07, t); } }
  }
}
export const bgm = {
  play(name = 'home') {
    const c = ensure(); if (!c) return;
    if (music && music.name === name) return;
    bgm.stop();
    const tr = TRACKS[name]; if (!tr) return;
    const out = c.createGain(); out.gain.value = 0.0001; out.connect(c.destination);
    out.gain.setTargetAtTime(tr.vol * 0.5, c.currentTime, 0.8);
    music = { name, out, step: 0, next: c.currentTime + 0.15, spb: 60 / tr.bpm / 4, vol: tr.vol, timer: null };
    music.timer = setInterval(() => {
      if (!music || !ctx || !enabled || musicOff) return;
      while (music.next < ctx.currentTime + 0.4) { scheduleStep(music.name, music.step, music.next, music.spb); music.step++; music.next += music.spb; }
    }, 120);
  },
  stop() {
    if (!music) return;
    clearInterval(music.timer);
    try { const m = music; m.out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25); setTimeout(() => { try { m.out.disconnect(); } catch { /* noop */ } }, 1200); } catch { /* noop */ }
    music = null;
  },
  duck(on) { if (music && ctx) music.out.gain.setTargetAtTime(music.vol * (on ? 0.22 : 0.5), ctx.currentTime, 0.4); },
  name() { return music?.name || null; },
};
let musicOff = false;
try { musicOff = localStorage.getItem('bc_music') === 'off'; } catch { /* noop */ }
export function musicOn() { return !musicOff; }
export function toggleMusic() {
  musicOff = !musicOff;
  try { localStorage.setItem('bc_music', musicOff ? 'off' : 'on'); } catch { /* noop */ }
  if (musicOff) bgm.stop(); 
  return !musicOff;
}
