import { FP } from './facepool.js?v=2';
// 그림 조립 캐릭터 — 2.5D 장소의 3D 사람을 그림으로 바꿔요.
// 3D 몸(머리·몸통·손·발)은 그대로 움직이되 숨겨 두고, 매 장면 그 부위들의 화면 자리를 읽어 그림 부위(Higgsfield)를 그 자리에 그려요.
// 그래서 훈련·치료·식사 등 장소마다 하던 동작이 그대로 그림으로 움직여요.
// 얼굴: assets/ui/pl (선수는 모자 얼굴, 직원·시민은 맨머리 얼굴). 모자·옷 색은 코드로 칠해요.
const PL = '../../assets/ui/pl/', RIG = '../../assets/ui/rig/', V = 5;
const IM = {};
const img = (src) => IM[src] || (IM[src] = Object.assign(new Image(), { src, decoding: 'async' }));
const pl = (n) => img(PL + n + '.webp?v=' + V);
const rg = (n) => img(RIG + n + '.webp?v=11');

// ── 얼굴 목록 (faces.json): g = 그룹(k 한국·jp 아시아 / w·blk·lat 외국), c = 모자 얼굴, bare = 맨머리 얼굴, coach = 코치 얼굴
let FACES = [];
const ready = fetch(PL + 'faces.json?v=' + V).then((r) => r.json()).then((j) => { FACES = j; }).catch(() => {});
const pool = (f) => FACES.filter(f);
const KCAP = () => pool((x) => (x.g === 'k' || x.g === 'jp') && !x.coach && !x.kid && !x.staff && x.c && x.c.length);
const KIDF = () => pool((x) => x.kid);
const COACHF = () => pool((x) => x.coach && x.c && x.c.length);
const BARE = () => pool((x) => x.bare && !x.staff);
function hashStr(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export const rigReady = ready;
// 이름 → 얼굴 (얼굴 사진 headShot·전신 bodyShot과 장소의 그림 사람이 같은 얼굴): 한글 이름은 한국 얼굴, 그 밖은 외국 얼굴,
// 맨머리(직원)는 직원 얼굴, 남색 모자·옷(감독·코치)은 코치 얼굴 (외국 이름 코치는 외국 얼굴에 남색 모자)
const rng = (p, a, b, skip = []) => Array.from({ length: b - a + 1 }, (_, i) => p + String(a + i).padStart(2, '0')).filter((x) => !skip.includes(x));
// 얼굴 무리 (facepool.js = faces.json에서 뽑은 목록): K 한국 프로, H 고교, U 대학, F 외국인(그룹별), C 코치(한국), CF 코치(외국), S 맨머리
const HS_K = FP.K, HS_F = [...FP.F.lat, ...FP.F.w, ...FP.F.blk, ...FP.F.jp];
const HS_C = FP.C, HS_S = rng('s', 1, 12), HS_SM = HS_S.filter((x) => !['s01', 's04', 's06', 's10'].includes(x));   // 코치·스카우트 후보는 남자 얼굴
// 진짜 선수 → 얼굴: 한 번 정하면 그 게임 내내 그대로 (localStorage 'rn_face'). 고교·대학 아마추어는 고교·대학 얼굴 → 프로에 와도 같은 얼굴.
// 같은 팀 안에서는 겹치지 않게, 여러 팀에 걸쳐서는 가장 덜 쓴 얼굴부터.
const GRP = { KR: 'k', JP: 'jp', TW: 'jp' };
const grpOf = (p) => { if (!p.foreign && (!p.nat || p.nat === 'KR')) return 'k'; if (GRP[p.nat]) return GRP[p.nat]; if (p.eth === 'b') return 'blk'; if (p.nat === 'US' || p.nat === 'CA' || p.nat === 'AU') return 'w'; return 'lat'; };
let FM = null, FMkey = '', FMt = 0;
function fmap(S) {
  // 게임마다 얼굴 목록 열쇠: 예전엔 '맨 처음 선수 이름'이라 그 선수가 은퇴해 지워지면 열쇠가 바뀌어 모든 얼굴이 새로 정해졌어요(3~4년차 얼굴 바뀜).
  // 이제 처음 정한 열쇠를 세이브(S.rn.fkey)에 남겨 두고 계속 써요.
  const tag = (S.rn && S.rn.fkey) || (Object.values(S.players || {})[0]?.name || ''); if (S.rn && !S.rn.fkey && tag) S.rn.fkey = tag;
  const key = (S.teamOrder || []).join() + '|' + tag;
  if (!FM || FMkey !== key) { FMkey = key; try { const j = JSON.parse(localStorage.getItem('rn_face') || '{}'); FM = j.k === key ? j.m : {}; } catch (e) { FM = {}; } }
  return FM;
}
// 계약 전 후보(스카우트 면담 유망주처럼 아직 선수 명단에 없는 사람)에게 보여 준 얼굴을 이름으로 약속해 두고,
// 계약해서 진짜 선수가 생기면 그 얼굴을 그대로 줘요 → 면담 카드·계약 장면·명단 카드가 같은 얼굴 (localStorage 'rn_face_n')
let PM = null, PMkey = '';
function pmap(S) { fmap(S); if (!PM || PMkey !== FMkey) { PMkey = FMkey; try { const j = JSON.parse(localStorage.getItem('rn_face_n') || '{}'); PM = j.k === FMkey ? j.m : {}; } catch (e) { PM = {}; } } return PM; }
const psave = () => { try { localStorage.setItem('rn_face_n', JSON.stringify({ k: PMkey, m: PM })); } catch (e) {} };
export function promiseFace(name, age = 18) {
  const S = typeof window !== 'undefined' && window.RN && window.RN.S; const nm = String(name || ''), pool = age <= 19 ? FP.H : FP.U;
  if (!S) return pool[hashStr(nm) % pool.length];
  const P = pmap(S); if (!P[nm]) { const used = new Set(Object.values(fmap(S))); let f = null; for (let i = 0; i < pool.length && !f; i++) { const c = pool[(hashStr(nm) + i) % pool.length]; if (!used.has(c)) f = c; } P[nm] = f || pool[hashStr(nm) % pool.length]; psave(); }
  return P[nm];
}
function pickFace(S, M, q, mates, use1, cnt) {   // 약속한 얼굴이 있으면 그걸, 없으면 평소대로 고르기
  const P = pmap(S), f = P[q.name]; if (f && !mates.has(f)) { delete P[q.name]; psave(); return f; }
  return choose(S, M, q, mates, use1, cnt);
}
const fsave = () => { clearTimeout(FMt); FMt = setTimeout(() => { try { localStorage.setItem('rn_face', JSON.stringify({ k: FMkey, m: FM })); } catch (e) {} }, 400); };
function poolOf(p) {
  const g = grpOf(p);
  if (p.amateur) return (p.age || 18) <= 19 ? FP.H : FP.U;
  if (g === 'k') return [...FP.K, ...FP.U];
  return g === 'jp' ? [...FP.F.jp, ...FP.K] : FP.F[g] || HS_F;
}
// 얼굴 고르기: 같은 팀 안 겹침은 피하고, 1군 선수는 리그 1군 전체에서 안 겹치게, 2군·아마추어는 1군이 안 쓰는 얼굴부터 (다시 쓰는 얼굴은 2군끼리)
function choose(S, M, p, mates, use1, cnt) {
  const pool = poolOf(p), h = hashStr(p.id), one = p.level === 1 && !p.amateur;
  let best = null, bs = 1e12;
  for (let i = 0; i < pool.length; i++) {
    const f = pool[(h + i) % pool.length]; if (mates.has(f)) continue;
    const sc = one ? (use1[f] || 0) * 1e6 + (cnt[f] || 0) : (cnt[f] || 0) * 10 + (use1[f] || 0);   // 2군은 고르게 나눠 써요
    if (sc < bs) { bs = sc; best = f; }
  }
  return best || pool[h % pool.length];
}
function tally(S, M) {
  const use1 = {}, cnt = {};
  for (const [id, f] of Object.entries(M)) { cnt[f] = (cnt[f] || 0) + 1; const q = S.players[id]; if (q && q.level === 1 && !q.amateur) use1[f] = (use1[f] || 0) + 1; }
  return { use1, cnt };
}
const matesOf = (S, M, p) => { const s = new Set(), t = p.team && S.teams && S.teams[p.team]; if (t) for (const id of t.roster || []) if (M[id] && id !== p.id) s.add(M[id]); return s; };
let ALLK = '';
function assignAll(S, M) {   // 게임마다 한 번: 아직 얼굴 없는 선수를 1군 먼저(우리 팀부터), 그다음 2군·아마추어 순으로
  if (ALLK === FMkey) return; ALLK = FMkey;
  const order = [S.userTeamId, ...(S.teamOrder || []).filter((x) => x !== S.userTeamId)];
  const all = order.flatMap((tid) => (S.teams[tid]?.roster || []).map((id) => S.players[id]).filter(Boolean));
  const free = Object.values(S.players).filter((q) => !q.team);
  const { use1, cnt } = tally(S, M); let n = 0;
  for (const pass of [1, 2]) for (const q of pass === 1 ? all.filter((x) => x.level === 1) : [...all.filter((x) => x.level !== 1), ...free]) {
    if (M[q.id]) continue;
    const f = pickFace(S, M, q, matesOf(S, M, q), use1, cnt); M[q.id] = f; cnt[f] = (cnt[f] || 0) + 1; if (q.level === 1 && !q.amateur) use1[f] = (use1[f] || 0) + 1; n++;
  }
  if (n) fsave();
}
export function faceForPlayer(p) {
  const S = typeof window !== 'undefined' && window.RN && window.RN.S; if (!S || !p || !p.id) return null;
  const M = fmap(S); if (S.players && S.teams) assignAll(S, M); if (M[p.id]) return M[p.id];
  const { use1, cnt } = tally(S, M); M[p.id] = pickFace(S, M, p, matesOf(S, M, p), use1, cnt); fsave(); return M[p.id];
}
let NIDX = null, NN = 0;
const byName = (nm) => { const S = typeof window !== 'undefined' && window.RN && window.RN.S; if (!S || !S.players) return null; const P = S.players, n = Object.keys(P).length; if (!NIDX || NN !== n) { NIDX = new Map(); NN = n; for (const x of Object.values(P)) if (!NIDX.has(x.name)) NIDX.set(x.name, x); } return NIDX.get(nm) || null; };
export function hsPick(name, look = {}) {
  const nm = String(name || ''), h = hashStr(nm), kr = /[가-힣]/.test(nm), staff = look.hat === 'hair' || look.hat === 'none', coach = look.cap === 0x24345c && look.shirt === 0x24345c;
  if ((staff || coach) && !kr && nm) return { id: FP.CF[h % FP.CF.length], coach: 1 };
  if (staff) { const P = look.male ? HS_SM : HS_S; return { id: P[h % P.length], staff: 1 }; }
  if (coach) return { id: HS_C[h % HS_C.length], coach: 1 };
  if (look.foreign) { const P = look.foreign === 'lat' && FP.F.lat?.length ? FP.F.lat : HS_F; return { id: P[h % P.length] }; }   // 아카데미 아이들처럼 선수 명단에 없는 외국인
  const S = typeof window !== 'undefined' && window.RN && window.RN.S, byPid = look.pid && S && ((S.players && S.players[look.pid]) || (S.rn?.lr?.abroad || []).find((a) => a.p.id === look.pid)?.p);   // 해외에 나가 있는 선수도 원래 얼굴
  const pl = byPid || (nm && byName(nm)), fid = pl && faceForPlayer(pl); if (fid) return { id: fid };
  return { id: (kr || !nm ? HS_K : HS_F)[h % (kr || !nm ? HS_K : HS_F).length] };
}

// ── 색 칠하기 (players.js 와 같은 방법): 초록 모자·옷 → 정한 색, 유니폼 남색 줄 → 팀 색
const hexS = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
const rgbOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const TINT = new Map();
function tinted(im, hex, kind) {
  if (!im || !im.complete || !im.naturalWidth) return null;
  const key = im.src + '|' + hex + '|' + kind; if (TINT.has(key)) return TINT.get(key);
  const W = im.naturalWidth, H = im.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, W, H), p = d.data, [tr, tg, tb] = rgbOf(hex), n = W * H, M = new Float32Array(n), L = new Float32Array(n), hist = new Uint32Array(256); let cnt = 0;
  for (let i = 0; i < n; i++) {
    const r = p[i * 4], gg = p[i * 4 + 1], b = p[i * 4 + 2]; if (p[i * 4 + 3] < 8) continue;
    let m = 0, l = 0;
    if (kind === 'green') { const q = (gg - r) / Math.max(gg, 1); if (gg > r + 18 && b < gg + 24) m = Math.min(1, Math.max(0, (q - 0.06) / 0.08)); l = gg * 0.75 + r * 0.125 + b * 0.125; }
    else { const mx = Math.max(r, gg, b), sat = (mx - Math.min(r, gg, b)) / Math.max(mx, 1); m = Math.min(1, Math.max(0, (b - r - 4) / 14)) * Math.min(1, Math.max(0, (sat - 0.12) / 0.12)) * (mx < 185 ? 1 : 0) * (b >= gg - 6 ? 1 : 0); l = (r + gg + b) / 3 * 2.2; }
    M[i] = m; L[i] = l; if (m > 0.6) { hist[Math.min(255, l | 0)]++; cnt++; }
  }
  let med = 150; if (cnt > 30) { let s = 0; for (let k = 0; k < 256; k++) { s += hist[k]; if (s >= cnt / 2) { med = k || 1; break; } } }
  if (kind !== 'green') med = Math.max(med, 60);
  for (let i = 0; i < n; i++) {
    const m = M[i]; if (!m) continue; const rel = L[i] / med; let cr, cg, cb;
    if (rel < 1) { const k = Math.max(0.1, rel); cr = tr * k; cg = tg * k; cb = tb * k; } else { const k = Math.min(1, (rel - 1) * 1.1); cr = tr + (255 - tr) * k; cg = tg + (255 - tg) * k; cb = tb + (255 - tb) * k; }
    p[i * 4] = p[i * 4] * (1 - m) + cr * m; p[i * 4 + 1] = p[i * 4 + 1] * (1 - m) + cg * m; p[i * 4 + 2] = p[i * 4 + 2] * (1 - m) + cb * m;
  }
  g.putImageData(d, 0, 0); TINT.set(key, c); return c;
}
// 손을 얼굴 피부색으로
const SK = new Map();
function skinOf(im) {
  if (!im || !im.complete || !im.naturalWidth) return null; if (SK.has(im.src)) return SK.get(im.src);
  const W = 120, H = Math.round(im.naturalHeight * W / im.naturalWidth), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H); const p = g.getImageData(0, 0, W, H).data, R = [], G = [], B = [];
  for (let y = H * 0.45 | 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, r = p[i], gg = p[i + 1], b = p[i + 2]; if (p[i + 3] < 200) continue; if (r > gg && gg > b - 6 && r - b > 25 && r - b < 160 && r > 70) { R.push(r); G.push(gg); B.push(b); } }
  const md = (a) => { a.sort((x, y) => x - y); return a[a.length >> 1] || 0; };
  const v = R.length > 30 ? [md(R), md(G), md(B)] : null; SK.set(im.src, v); return v;
}
function skinHand(hand, head) {
  if (!hand.complete || !hand.naturalWidth) return null;
  const t = skinOf(head), h = skinOf(hand); if (!t || !h) return hand;
  const key = hand.src + '|' + t.join(','); if (TINT.has(key)) return TINT.get(key);
  const c = document.createElement('canvas'); c.width = hand.naturalWidth; c.height = hand.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(hand, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, k = [t[0] / h[0], t[1] / h[1], t[2] / h[2]];
  for (let i = 0; i < p.length; i += 4) { p[i] = Math.min(255, p[i] * k[0]); p[i + 1] = Math.min(255, p[i + 1] * k[1]); p[i + 2] = Math.min(255, p[i + 2] * k[2]); }
  g.putImageData(d, 0, 0); TINT.set(key, c); return c;
}

// ── 옷: places.js 의 look.wear 가 있으면 그것, 없으면 모자·옷 색으로 짐작
const WEAR = { tee: 't_tee', hood: 't_hood', med: 't_med', suit: 't_suit', cardi: 't_cardi', vest: 't_vest', apron: 't_apron', jack: 't_jack' };
const TINTABLE = { tee: 1, hood: 1, jack: 1 };   // 초록으로 그린 옷 (색을 칠함)
function dress(look) {
  const L = look || {}, sh = L.shirt;
  if (L.wear) return L.wear;
  if (L.hat === 'hard') return 'vest';
  if (sh === 0x3a3f55) return 'suit';
  if (L.hat === 'hair' || L.hat === 'none') return L.pl ? 'tee' : sh === 0xf4a6c0 ? 'hood' : 'cardi';
  if (sh == null || sh === 0xf7f3ea || sh === 0xe9e4d6) return 'uni';   // 모자 + 흰 옷 = 유니폼
  return 'tee';
}

// ── 우리 팀 명단: 한국 얼굴 중 28명을 늘 같은 순서로 (어느 장소에서든 같은 선수는 같은 얼굴)
let ROSTER = null, ROSTER0 = null;
function roster() {
  if (ROSTER && ROSTER.length) return ROSTER;
  const K = KCAP(); if (!K.length) return [];
  if (ROSTER0) { const S0 = typeof window !== 'undefined' && window.RN && window.RN.S; if (!(S0 && S0.teams)) return ROSTER0; }
  // 게임 중이면 진짜 우리 1군 선수들의 얼굴 (얼굴 사진과 같은 얼굴), 아니면 정해 둔 28명
  const S = typeof window !== 'undefined' && window.RN && window.RN.S, T = S && S.teams && S.teams[S.userTeamId];
  if (T && T.roster && T.roster.length) {
    const P = T.roster.map((id) => S.players[id]).filter(Boolean), one = P.filter((x) => x.level === 1);
    const L = (one.length >= 9 ? one : P).slice(0, 28).map((pl) => FACES.find((x) => x.pid === faceForPlayer(pl))).filter((f) => f && f.c);
    if (L.length >= 9) { ROSTER = L; return ROSTER; }
  }
  const ord = (L) => L.slice().sort((a, b) => hashStr('두꺼비' + a.pid) - hashStr('두꺼비' + b.pid));
  const FOR = ['f01', 'p19', 'p07'].map((id) => FACES.find((x) => x.pid === id)).filter(Boolean);   // 외국인 선수 3명 (KBO 한도)
  ROSTER0 = [...ord(K).slice(0, 28 - FOR.length), ...FOR]; return ROSTER0;   // 게임 밖(시험 화면): 정해 둔 28명
}

// ── 실내 자세: 방·사무실 사람은 그 자리에서 하는 일에 맞는 자세 하나로 거의 가만히 있어요 (3D 동작을 따라 손이 허공에 뜨지 않게)
// 손 자리는 몸통 가운데 기준, 바라보는 쪽이 +x (단위 U = 경기 화면 선수 1/80 키). 손은 늘 무언가를 쥐거나 몸 가까이에.
// hold: 들고 있는 물건 [그림, x, y, 폭, 높이, 기울기], tilt: 고개 숙임(일하는 쪽으로), sit: 앉은 자세 (몸이 내려앉음)
const P_CLIP = { hands: [[-1, 10, 'f'], [27, -6, 'f']], hold: ['o_clip', 13, 0, 28, 32, 0.06], tilt: 0.1 };
const POSE = {
  read: P_CLIP,                                                                          // 서류·보고서 들고 읽기 (스카우트 보고)
  ledger: { hands: [[-2, 12, 'f'], [21, -2, 'f']], hold: ['o_clip', 12, 2, 28, 32, 0.12], pen: [22, -6], tilt: 0.16 },   // 장부에 적기 (한 손은 받치고 한 손은 펜)
  report: P_CLIP,                                                                        // 보고서 들고 보고하기 (감독·비서)
  talk: { hands: [[5, 15, 'f'], [15, 13, 'f']] },                                       // 두 손 모으고 얘기 듣기
  coach: { hands: [[-21, 7, 'b'], [-13, 11, 'b']] },                                    // 뒷짐 지고 지켜보기
  boss: { hands: [[-21, 7, 'b'], [-13, 11, 'b']] },
  phone: { hands: [[-25, 6, 'b'], ['ear']], hold: ['o_phone', 'ear'], tilt: -0.04 },    // 수화기·휴대폰 귀에 대고, 다른 손은 허리
  type: { hands: [[24, 10, 'f'], [36, 8, 'f']], hold: ['o_laptop', 30, 16, 40, 28, 0], tilt: 0.12 },   // 노트북 받쳐 들고 치기
  shelf: { hands: [[30, -30, 'f'], [16, 8, 'f']], hold: ['o_box', 34, -36, 26, 22, 0], tilt: -0.1 },  // 선반에 상자 올리기
  sit: { hands: [[8, 17, 'f'], [20, 17, 'f']], sit: 1 },                                 // 앉아서 무릎에 손
  rest: { hands: [[2, 9, 'f'], [12, 7, 'f']], sit: 1, tilt: -0.06 },                      // 등 기대고 배 위에 손
  patient: { hands: [[8, 17, 'f'], [20, 17, 'f']], sit: 1 },
  write: { hands: [[-2, 12, 'f'], [21, -2, 'f']], hold: ['o_clip', 12, 2, 28, 32, 0.12], pen: [22, -6], tilt: 0.16, sit: 1 },
  eat: { hands: [[22, 4, 'f'], [34, 2, 'f']], hold: ['o_tray', 30, 10, 46, 28, 0], sit: 1, tilt: 0.1 },
  treat: { hands: [[30, 10, 'f'], [42, 8, 'f']], tilt: 0.14 },                            // 치료: 두 손으로 다리를 누름
  change: { hands: [[16, -8, 'f'], [30, -12, 'f']], hold: ['o_towel', 24, -4, 42, 20, 0.1] },   // 라커 앞에서 수건 챙기기
  // 몸 그림 + 정해진 얼굴: 담당자·감독처럼 얼굴이 정해진 사람이 앉아서 일하는 자세 (몸은 그림 한 장, 머리는 그 사람 얼굴 그림)
  // bm: 몸 그림 크기(bw·bh)와 머리 자리(hx = 가로 비율, hy = 몸 그림 위 끝에서 몸 높이 비율, 위는 음수, hr = 머리 반지름 / 몸 너비)
  deskw: { body: 'b_write', sit: 1, bm: { bw: 492, bh: 348, hx: 0.508, hy: -0.368, hr: 0.343 } },    // 책상에 앉아 장부에 쓰기
  meet: { body: 'b_sit', sit: 1, bm: { bw: 465, bh: 338, hx: 0.495, hy: -0.447, hr: 0.368 } },      // 탁자에 앉아 손 모으고 얘기
  readp: { body: 'b_read', sit: 1, bm: { bw: 443, bh: 365, hx: 0.508, hy: -0.342, hr: 0.393 } },    // 앉아서 서류 읽기
  sitj: { body: 'b_sitj', sit: 1, bm: { bw: 458, bh: 328, hx: 0.525, hy: -0.479, hr: 0.401 } },
  // 실내 선수 일하는 자세: 몸 그림(머리 뗀 것) + 그 선수의 명단 얼굴 (어느 장소에서나 같은 얼굴)
  wbat: { body: 'bp_bat', bm: { bw: 409, bh: 440, hx: 0.495, hy: 0.287, hr: 0.3 } },                 // 배트 메고 서 있기
  wcurl: { body: 'bp_curl', bm: { bw: 355, bh: 440, hx: 0.646, hy: 0.304, hr: 0.366 } },              // 아령 들기
  weat: { body: 'bp_eat', sit: 1, bm: { bw: 338, bh: 440, hx: 0.566, hy: 0.313, hr: 0.407 } },        // 앉아서 밥그릇 들고 먹기
  wgrip: { body: 'bp_grip', bm: { bw: 258, bh: 440, hx: 0.504, hy: 0.296, hr: 0.474 } },              // 공 쥐고 서서 얘기
  wphone: { body: 'bp_phone', sit: 1, bm: { bw: 261, bh: 440, hx: 0.491, hy: 0.283, hr: 0.46 } },     // 앉아서 휴대폰 보기
  wsquat: { body: 'bp_squat', bm: { bw: 548, bh: 440, hx: 0.5, hy: 0.34, hr: 0.25 } },               // 바벨 스쿼트
  wstretch: { body: 'bp_stretch', sit: 1, bm: { bw: 365, bh: 440, hx: 0.351, hy: 0.313, hr: 0.367 } }, // 바닥에 앉아 스트레칭
  wtowel: { body: 'bp_towel', sit: 1, bm: { bw: 461, bh: 440, hx: 0.668, hy: 0.302, hr: 0.31 } },    // 앉아서 수건 걸고 쉬기     // 점퍼 입고 앉아 무릎에 손 (감독·코치)
};
const BODY = '../../assets/ui/spr/';
function bodyItems(a, r, put, o, P) {
  const { B0, HD, U, dir, tz, headIm } = o, m = P.bm;
  const bi = img(BODY + P.body + '.webp?v=2'); if (!bi.complete || !bi.naturalWidth) return;
  const T = performance.now() / 1000 + (a.ph || 0), br = Math.sin(T * 1.5) * 0.008;
  const BW = 74 / (2 * m.hr), BH = BW * m.bh / m.bw;          // 머리(얼굴 공) 지름을 74로 맞춰요 (서 있는 사람 얼굴과 같은 크기)
  const fy = Math.max(o.FL[1], o.FR[1]) + 6 * U, top = fy - BH * U;
  put(bi, [B0[0], top + BH * U / 2, tz], BW, BH * (1 + br), 0, dir, tz);
  let hw = 84, hh = 84; if (headIm) { const ar = (headIm.width || headIm.naturalWidth) / (headIm.height || headIm.naturalHeight); if (ar > 1) hh = 84 / ar; else hw = 84 * ar; }
  const hx = B0[0] + dir * (m.hx - 0.5) * BW * U, hy = top + m.hy * BH * U - BH * U * br;
  put(headIm, [hx, hy], hw, hh, (P.tilt || 0) * dir, dir, HD[2] + 2000);
}
const STAFFW = new Set(['suit', 'cardi', 'vest', 'apron']);   // 사무실 옷 = 구두 (야구화는 선수만)
const SHOEC = new Map();
function dressShoe(hex) {   // 구두: 둥근 앞코·광택·굽 (그림 신발과 같은 29×18 비율)
  const key = hex || 'd'; if (SHOEC.has(key)) return SHOEC.get(key);
  const c = document.createElement('canvas'); c.width = 116; c.height = 72; const g = c.getContext('2d');
  const base = hex && hex !== '#24345c' && hex !== '#b2423f' ? hex : '#2b211c';
  g.fillStyle = '#1a1410'; g.beginPath(); g.moveTo(10, 58); g.lineTo(106, 58); g.quadraticCurveTo(112, 58, 112, 64); g.lineTo(10, 64); g.quadraticCurveTo(4, 64, 6, 60); g.fill();   // 밑창
  g.fillRect(12, 58, 22, 12);   // 굽
  const gr = g.createLinearGradient(0, 18, 0, 60); gr.addColorStop(0, '#5a4638'); gr.addColorStop(0.35, base); gr.addColorStop(1, '#120d0a');
  g.fillStyle = gr; g.beginPath(); g.moveTo(10, 58); g.bezierCurveTo(6, 34, 18, 20, 40, 22); g.bezierCurveTo(56, 23, 66, 32, 82, 36); g.bezierCurveTo(104, 40, 114, 48, 110, 58); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 3; g.stroke();
  g.strokeStyle = 'rgba(255,240,220,.55)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(66, 36); g.quadraticCurveTo(90, 40, 102, 48); g.stroke();   // 앞코 광택
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(40, 26); g.quadraticCurveTo(50, 36, 62, 34); g.stroke();   // 발등 줄
  SHOEC.set(key, c); return c;
}
function poseItems(a, r, put, o) {
  if (POSE[a.act].body) return bodyItems(a, r, put, o, POSE[a.act]);
  const P = POSE[a.act], { B0, HD, U, dir, tz, headIm, torso, hand } = o;
  const T = performance.now() / 1000 + (a.ph || 0), br = Math.sin(T * 1.5) * 0.012;   // 아주 약한 숨
  const sx = (x) => B0[0] + dir * x * U, sy = (y) => B0[1] + y * U;
  const FZ = HD[2] + 2500, BZ = tz - 1;   // 몸 앞 손 · 몸 뒤 손
  const props = o.props;
  // 발: 바닥에 두 발 (앉으면 앞으로 모아 내민 발), 그림자는 3D 그림자 그대로
  const fy = Math.max(o.FL[1], o.FR[1]);
  if (P.sit) { put(o.shoe, [sx(6), fy + 3 * U], 29, 18, 0, dir, tz + 1); put(o.shoe, [sx(18), fy + 5 * U], 29, 18, 0, dir, tz + 2); }
  else { put(o.shoe, [sx(-9), fy + 5 * U], 29, 18, 0, dir, tz - 5000); put(o.shoe, [sx(9), fy + 5 * U], 29, 18, 0, dir, tz + 1); }
  put(torso, [B0[0], B0[1] + 2 * U - 52 * U * br / 2, tz], 52, 52 * (1 + br), 0, dir, tz);
  const SP = window.__RIGSP;
  if (SP && r.wear === 'uni' && r.cap === '#b2423f' && SP.main) { const li = img(SP.main); if (li.complete && li.naturalWidth) { const ar = li.naturalWidth / li.naturalHeight; put(li, [B0[0] + dir * 2 * U, B0[1] - 3 * U], Math.min(22, 13 * ar), Math.min(22, 13 * ar) / ar, 0, 1, tz + 0.5); } }
  let hw = 82, hh = 82; if (headIm) { const ar = (headIm.width || headIm.naturalWidth) / (headIm.height || headIm.naturalHeight); if (ar > 1) hh = 82 / ar; else hw = 82 * ar; hh = Math.min(hh, 88); }
  const tilt = (P.tilt || 0) * dir;
  const hx = HD[0] + dir * 2 * U, hy = HD[1] - 2 * U - (hh - 76) * U * 0.5 - 52 * U * br;
  put(headIm, [hx, hy], hw, hh, tilt, dir, HD[2] + 2000);
  const ear = [HD[0] + dir * 40 * U, HD[1] + 10 * U];
  // 들고 있는 물건 (place의 prop 이 있으면 그 물건으로: 서류철·휴대폰)
  let hold = P.hold;
  if (props.includes('clip') || props.includes('papers')) hold = hold && hold[0] === 'o_clip' ? hold : P_CLIP.hold;
  if (hold) {
    if (hold[1] === 'ear') put(pl('o_phone'), [ear[0], ear[1] - 8 * U], 12, 20, 0.2 * dir, 1, HD[2] + 3001);
    else put(pl(hold[0]), [sx(hold[1]), sy(hold[2])], hold[3], hold[4], (hold[5] || 0) * dir, 1, FZ - 1);
  }
  const hands = hold && hold[0] === 'o_clip' && !P.hold ? P_CLIP.hands : P.hands;
  for (const h of hands) {
    if (h[0] === 'ear') { put(hand, ear, 20, 20, 0, dir, HD[2] + 3000); continue; }
    put(hand, [sx(h[0]), sy(h[1])], 20, 20, 0, dir, h[2] === 'b' ? BZ : FZ);
  }
  if (P.pen) { const pen = penImg(); put(pen, [sx(P.pen[0] + 6), sy(P.pen[1] - 6)], 6, 26, 0.5 * dir, 1, FZ + 1); }
  if (props.includes('towel') && a.act !== 'change') put(pl('o_towel'), [B0[0], B0[1] - 18 * U, 0], 42, 20, 0.15, dir, tz + 1);
}
let PEN = null;
function penImg() { if (PEN) return PEN; const c = document.createElement('canvas'); c.width = 12; c.height = 52; const g = c.getContext('2d'); g.fillStyle = '#23324f'; g.beginPath(); g.roundRect ? g.roundRect(2, 0, 8, 44, 3) : g.rect(2, 0, 8, 44); g.fill(); g.fillStyle = '#d9b45a'; g.fillRect(2, 8, 8, 3); g.fillStyle = '#3b3b3b'; g.beginPath(); g.moveTo(2, 44); g.lineTo(10, 44); g.lineTo(6, 52); g.fill(); PEN = c; return c; }

let FOGC = null;
export function rigLayer(L, stage) {
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0';
  L.appendChild(cv);
  const g = cv.getContext('2d');
  const live = new Map(), used = new Set();
  let V3 = null;
  const W = (o, x, y, z) => { const v = new V3(x, y, z); o.localToWorld(v); return [v.x, -v.y, v.z]; };   // 3D 자리 → 판 좌표 (직교 카메라: x = 판 x, y = -판 y)

  const from = (P, seed) => { if (!P.length) return null; let i = seed % P.length; for (let k = 0; k < P.length && used.has(P[i].pid); k++) i = (i + 1) % P.length; return P[i]; };
  function pick(look, seed, act) {
    const L = look || {}, wear = dress(L);
    const staff = !L.pl && (L.hat === 'hair' || L.hat === 'hard' || L.hat === 'none');
    let f = null;
    if (L.fix) f = FACES.find((x) => x.pid === L.fix) || null;   // 담당자: 정해진 얼굴
    else if (L.role === 'kid') f = from(KIDF(), seed);
    else if (act === 'fan' || act === 'vendor') { const R = new Set(roster().map((x) => x.pid)); f = from(staff ? BARE() : KCAP().filter((x) => !R.has(x.pid)), seed); }   // 관중·상인은 우리 선수 얼굴 말고
    else if (staff) { const B = BARE(); if (B.length) { let i = seed % B.length; for (let k = 0; k < B.length && used.has(B[i].pid); k++) i = (i + 1) % B.length; f = B[i]; } }
    else if (L.role === 'coach' || (L.cap === 0x24345c && L.shirt === 0x24345c)) { const Cf = COACHF(); if (Cf.length) { let i = seed % Cf.length; for (let k = 0; k < Cf.length && used.has(Cf[i].pid); k++) i = (i + 1) % Cf.length; f = Cf[i]; } }
    if (!f) { const R = roster(); if (R.length) { let i = seed % R.length; for (let k = 0; k < R.length && used.has(R[i].pid); k++) i = (i + 1) % R.length; f = R[i]; } }
    if (f && !L.fix) used.add(f.pid);
    return { f, wear, staff, fog: L.skin != null && !L.ears, cap: hexS(L.cap ?? 0xb2423f), shirt: hexS(L.shirt ?? 0xf7f3ea), shoe: hexS(L.shoe ?? 0x24345c) };
  }
  return {
    add(a, look, seed) {
      if (!V3) V3 = a.t.position.constructor;
      live.set(a, { look, seed: seed >>> 0, act: a.act, f: null }); return true;   // 얼굴 목록이 늦게 와도 자리만 잡아 두고, 오면 그때 얼굴을 정해요
    },
    drop(a) { const r = live.get(a); if (r && r.f) used.delete(r.f.pid); live.delete(a); },
    clear() { live.clear(); used.clear(); },
    has(a) { return live.has(a); },
    sync() {
      const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(stage.w * dpr), h = Math.round(stage.h * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
      if (!live.size) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      [...live.entries()].sort((p, q) => p[0].sy - q[0].sy).forEach(([a, r]) => { try { draw(a, r); } catch (e) {} });
    },
  };

  function draw(a, r0) {
    let r = r0;
    if (!r.f) { if (!FACES.length) return; Object.assign(r, pick(r.look, r.seed, r.act)); if (!r.f) return; }
    const WHO = window.__RIGWHO && a.say && window.__RIGWHO[a.say];   // 이름표가 붙은 사람(면접 후보 등): 이름표 이름과 같은 얼굴로
    if (WHO && WHO.names) {
      const same = [...live.keys()].filter((b) => b.say === a.say).sort((p, q) => p.sx - q.sx), nm = WHO.names[same.indexOf(a)];
      if (nm && nm !== r.who) { const hp = hsPick(nm, WHO.look || {}), f2 = FACES.find((x) => x.pid === hp.id); if (f2) { r.who = nm; r.f = f2; r.cap = '#24345c'; r.wear = hp.staff ? (r.wear === 'uni' ? 'suit' : r.wear) : 'jack'; r.shirt = '#24345c'; } }
    }
    const u = a.t.userData, k = a.s * (1 + (a.pop > 0 ? a.pop * 0.2 : 0));
    a.t.updateMatrixWorld(true);
    const B0 = W(u.body, 0, 0.42, 0), BU = W(u.body, 0, 0.9, 0), HD = W(u.head, 0, 0.06, 0), HL = W(u.hL, 0, 0, 0), HR = W(u.hR, 0, 0, 0), FL = W(u.fL, 0, 0, 0), FR = W(u.fR, 0, 0, 0), FW = W(u.body, 0, 0.42, 1);
    const up = Math.atan2(BU[0] - B0[0], -(BU[1] - B0[1]));   // 몸 기울기 (눕기·스트레칭)
    const fx = FW[0] - B0[0], fz = FW[2] - B0[2];
    if (Math.abs(fx) > k * 0.12) r.dir = fx > 0 ? 1 : -1; else if (r.dir == null) r.dir = 1;
    const back = fz < -k * 0.55 && Math.abs(fx) < k * 0.5;   // 등을 보일 때
    const dir = r.dir, f = r.f;
    const headRaw = f.bare ? pl(f.bare) : pl(f.c[0]);
    const headIm = f.bare ? (headRaw.complete && headRaw.naturalWidth ? headRaw : null) : tinted(headRaw, r.cap, 'green');
    let torso;
    if (r.wear === 'uni') torso = tinted(rg('pt0'), r.cap, 'body');
    else { const nm = r.wear === 'tee' && back ? 't_teeB' : WEAR[r.wear] || 't_tee', im0 = pl(nm); torso = TINTABLE[r.wear] ? tinted(im0, r.shirt, 'green') : (im0.complete && im0.naturalWidth ? im0 : null); }
    const hand = skinHand(rg('phand'), headRaw), shoe = tinted(rg('psh'), r.shoe, 'body');
    const props = [].concat(a.prop || []);
    const mitt = props.includes('mitt');
    // 크기: 경기 화면 선수와 같은 비율 (머리 88 · 몸 44×46 · 손 18 · 신발 29×18), 3D 몸 키 1.5 ≈ 그림 110
    const U = k / 80;
    const items = [];
    if (a.act === 'lie') {   // 침대에 누운 사람: 옆으로 눕혀 그려요 (머리는 베개 쪽, 얼굴은 위로)
      const T = performance.now() / 1000 + (a.ph || 0), br = Math.sin(T * 1.4) * 1.2 * U, cx = B0[0], cy = B0[1];
      const one = (im, x, y, w, h, rot) => { if (im && (im.naturalWidth || im.width)) { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(im, -w * U / 2, -h * U / 2, w * U, h * U); g.restore(); } };
      one(shoe, cx + 46 * U, cy - 6 * U, 29, 18, -Math.PI / 2); one(shoe, cx + 50 * U, cy + 4 * U, 29, 18, -Math.PI / 2);
      one(torso, cx + 8 * U, cy - br, 52, 52, -Math.PI / 2);
      one(headIm, cx - 42 * U, cy - 22 * U, 70, 70 * ((headIm && (headIm.height || headIm.naturalHeight)) || 1) / ((headIm && (headIm.width || headIm.naturalWidth)) || 1), -0.5 + Math.sin(T * 0.7) * 0.04);   // 베개에 기댄 머리 (얼굴은 보이게)
      one(hand, cx + 4 * U, cy - 22 * U - br, 20, 20, 0); one(hand, cx + 18 * U, cy - 20 * U - br, 20, 20, 0);
      return;
    }
    const ok = (im) => im && (im.naturalWidth || im.width);
    const put = (im, p, wv, hv, rot = 0, flip = dir, z = p[2]) => { if (ok(im)) items.push({ im, x: p[0], y: p[1], w: wv * U, h: hv * U, rot, flip, z }); };
    const tz = B0[2];
    if (a.indoor && POSE[a.act] && !a.pts) { poseItems(a, r, put, { B0, HD, FL, FR, U, k, dir, tz, headIm, torso, hand, shoe: STAFFW.has(r.wear) ? dressShoe(r.shoe) : shoe, props }); return paintItems(items, r); }
    // 걷기·달리기: 3D 발은 앞뒤로만 움직여 그림에선 서 있는 듯 보여서, 앞으로 나간 발을 들어 올리고 몸을 앞으로 기울여요
    const mv = !!a.pts && /run|walk|carry|vendor|rake|wander/.test(a.act || ''), lift = (f) => (mv ? Math.max(0, f.position.z - 0.05) * k * (a.act === 'run' ? 1.6 : 1.1) : 0);
    const lean = mv ? dir * (a.act === 'run' ? 0.16 : 0.06) : 0;
    const LF = [FL[0] + (mv ? dir * (u.fL.position.z - 0.05) * k * 0.6 : 0), FL[1] - lift(u.fL), FL[2]], RF = [FR[0] + (mv ? dir * (u.fR.position.z - 0.05) * k * 0.6 : 0), FR[1] - lift(u.fR), FR[2]];
    const fb = LF[2] < RF[2] ? [LF, RF] : [RF, LF];   // 뒤 발은 몸 뒤, 앞 발은 몸 앞 (발이 몸통 밑으로 보이게)
    put(shoe, [fb[0][0], fb[0][1] + 5 * U], 29, 18, mv ? -lean : 0, dir, tz - 5000);
    put(shoe, [fb[1][0], fb[1][1] + 5 * U], 29, 18, mv ? -lean : 0, dir, tz + 1);
    put(torso, [B0[0], B0[1] + 2 * U, tz], 52, 52, up + lean, dir, tz);
    const SP = window.__RIGSP;   // 우리 팀(빨간 모자) 유니폼에 스폰서 로고: 가슴 한가운데, 소매 동그란 패치
    if (SP && r.wear === 'uni' && r.cap === '#b2423f' && !back) {
      if (SP.main) { const li = img(SP.main); if (ok(li)) { const ar = li.naturalWidth / li.naturalHeight; put(li, [B0[0] + dir * 2 * U, B0[1] - 3 * U], Math.min(22, 13 * ar), Math.min(22, 13 * ar) / ar, up, 1, tz + 0.5); } }
      if (SP.sleeve) { const li = img(SP.sleeve); if (ok(li)) put(li, [B0[0] - dir * 17 * U, B0[1] - 10 * U], 9, 9, up, 1, tz + 0.6); }
    }
    if (props.includes('towel')) put(pl('o_towel'), [B0[0], B0[1] - 18 * U, 0], 42, 20, up + 0.15, dir, tz + 1);
    let hw = 82, hh = 82; if (headIm) { const ar = (headIm.width || headIm.naturalWidth) / (headIm.height || headIm.naturalHeight); if (ar > 1) hh = 82 / ar; else hw = 82 * ar; hh = Math.min(hh, 88); }   // 얼굴 비율 그대로, 82 상자 안에
    put(headIm, [HD[0] + dir * 2 * U + lean * 30 * U, HD[1] - 2 * U - (hh - 76) * U * 0.5], hw, hh, up * 0.9 + lean * 0.8, dir, HD[2] + 2000);   // 머리는 몸 위 (턱 자리는 그대로)
    const handZ = (p) => (p[1] > HD[1] + 30 * U || a.act === 'phone' || a.act === 'eat' ? Math.max(p[2], tz + 1) + (p[1] > HD[1] + 30 * U ? 0 : 3000) : Math.min(p[2], HD[2] + 1000));   // 손은 얼굴을 가리지 않게 (턱 아래에 있을 때만 몸 앞, 전화·먹기는 얼굴 옆)
    put(mitt ? rg('pglove') : hand, HL, mitt ? 30 : 20, mitt ? 31 : 20, 0, dir, handZ(HL));
    const HRp = a.act === 'phone' ? [HD[0] + dir * 40 * U, HD[1] + 10 * U, HR[2]] : HR;   // 전화: 귀 옆에 (얼굴 가리지 않게)
    put(hand, HRp, 20, 20, 0, dir, a.act === 'phone' ? HD[2] + 3000 : handZ(HR));
    const mid = [(HL[0] + HR[0]) / 2, (HL[1] + HR[1]) / 2, Math.max(HL[2], HR[2]) + 1];
    for (const pk of props) {
      if (pk === 'bar') { const span = Math.max(80, Math.abs(HL[0] - HR[0]) / U * 1.6); put(pl('o_bar'), mid, span, span * 0.34, 0, 1, mid[1] > HD[1] + 30 * U ? HD[2] + 3500 : HD[2] + 1000); }   // 턱 아래면 앞, 머리 높이면 머리 뒤
      else if (pk === 'dumb') { put(pl('o_dumb'), [HL[0], HL[1], 0], 30, 17, 0.2, 1, handZ(HL) + 1); put(pl('o_dumb'), [HR[0], HR[1], 0], 30, 17, -0.2, 1, handZ(HR) + 1); }
      else if (pk === 'bat' && u.bat) { const b0 = W(u.bat, 0, 0, 0), b1 = W(u.bat, 0, 0.95, 0), len = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]); const bi = rg('bat'); if (ok(bi)) items.push({ im: bi, x: (b0[0] + b1[0]) / 2, y: (b0[1] + b1[1]) / 2, w: Math.max(len, 50 * U), h: 12 * U, rot: Math.atan2(b1[1] - b0[1], b1[0] - b0[0]), flip: 1, z: Math.min(b0[1], b1[1]) > HD[1] + 36 * U ? HD[2] + 2500 : HD[2] + 1000 }); }   // 배트가 얼굴 높이에 걸치면 머리 뒤로
      else if (pk === 'clip') put(pl('o_clip'), [B0[0] + dir * 22 * U, B0[1] - 4 * U, 0], 30, 34, -0.15 * dir, 1, tz + 1);
      else if (pk === 'papers') put(pl('o_clip'), [HL[0], HL[1] - 6 * U, 0], 26, 30, 0.1, 1, handZ(HL) + 1);
      else if (pk === 'box') put(pl('o_box'), [B0[0], B0[1] - 4 * U, 0], 54, 48, 0, 1, HD[2] + 2500);
      else if (pk === 'plank') put(pl('o_plank'), [B0[0], B0[1] - 6 * U, 0], 120, 30, 0, 1, HD[2] + 2500);
      else if (pk === 'hammer') put(pl('o_hammer'), [HR[0] + dir * 8 * U, HR[1] - 12 * U, 0], 26, 38, 0.4 * dir, 1, handZ(HR) + 1);
      else if (pk === 'tray') put(pl('o_tray'), [HD[0], HD[1] - 50 * U, 0], 64, 40, 0, 1, HD[2] + 4000);
      else if (pk === 'rake') put(pl('o_rake'), [B0[0] + dir * 30 * U, B0[1] + 4 * U, 0], 44, 64, 0, dir, tz - 1);
      else if (pk === 'phone') put(pl('o_phone'), [HRp[0], HRp[1] - 8 * U, 0], 12, 20, 0.2 * dir, 1, a.act === 'phone' ? HD[2] + 3001 : handZ(HR) + 1);
    }
    paintItems(items, r);
  }
  function paintItems(items, r) {
    items.sort((p, q) => p.z - q.z);
    let G = g, off = null;
    if (r.fog) {   // 아직 모르는 선수(드래프트 '???'): 같은 모양을 어두운 그림자로
      off = FOGC || (FOGC = document.createElement('canvas')); const w = cv.width, h = cv.height; if (off.width !== w || off.height !== h) { off.width = w; off.height = h; }
      G = off.getContext('2d'); G.setTransform(1, 0, 0, 1, 0, 0); G.clearRect(0, 0, w, h); G.setTransform(g.getTransform());
    }
    for (const it of items) {
      G.save(); G.translate(it.x, it.y); if (it.rot) G.rotate(it.rot); if (it.flip < 0) G.scale(-1, 1);
      G.drawImage(it.im, -it.w / 2, -it.h / 2, it.w, it.h); G.restore();
    }
    if (off) { G.save(); G.setTransform(1, 0, 0, 1, 0, 0); G.globalCompositeOperation = 'source-atop'; G.fillStyle = 'rgba(58,54,66,0.94)'; G.fillRect(0, 0, off.width, off.height); G.restore(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(off, 0, 0); g.restore(); }
  }
}

// 한 경기 두 팀의 얼굴: 승격한 선수 등으로 상대 팀 선수와 얼굴이 같으면, 그 경기에서만 두 팀 모두 안 쓰는 얼굴로 바꿔 보여 줘요 (저장된 얼굴은 그대로)
export function matchFaces(pa, pb) {
  const out = new Map(), used = new Set();
  for (const p of pa) { const f = faceForPlayer(p); if (f) { out.set(p.id, f); used.add(f); } }
  const usedB = new Set();
  for (const p of pb) {
    let f = faceForPlayer(p); if (!f) continue;
    if (used.has(f) || usedB.has(f)) { const pool = poolOf(p), h = hashStr(p.id + 'm'); for (let i = 0; i < pool.length; i++) { const g = pool[(h + i) % pool.length]; if (!used.has(g) && !usedB.has(g)) { f = g; break; } } }
    out.set(p.id, f); usedB.add(f);
  }
  return out;
}
