// 그림 선수: 선수 id마다 얼굴(그린 머리 그림)과 체격이 정해지고, 팀 색은 코드로 칠함
// 머리 그림은 모자·헬멧을 초록으로 그려 두고, 초록 부분만 팀 색으로 바꿈. 몸통은 남색(원정)·빨강(홈) 부분을 팀 색으로 바꿈
const PLR = '../../assets/ui/pl/', PLV = 5;
const TEAMS_PL = {   // js/data/teams.js 의 팀 색 그대로 (가상 구단)
  phoenix: { name: '대구 피닉스', c: '#d9342b', c2: '#222222' }, fox: { name: '광주 붉은여우', c: '#e8662f', c2: '#fff1dc' },
  whale: { name: '부산 블루웨일즈', c: '#2f7fd6', c2: '#ffffff' }, owl: { name: '수원 미드나잇아울즈', c: '#3b3a78', c2: '#c0c6cf' },
  wolf: { name: '춘천 아이스울브즈', c: '#5aa9d6', c2: '#c0c6cf' }, beaver: { name: '인천 아이언비버즈', c: '#7d879b', c2: '#ff7a2f' },
  rocket: { name: '대전 로켓츠', c: '#16a3a8', c2: '#ffffff' }, tanger: { name: '제주 탠저린즈', c: '#ff9a1f', c2: '#2f8a3c' },
  bunny: { name: '창원 블로섬버니즈', c: '#ff8fb1', c2: '#ffffff' }, user: { name: '한강 두꺼비', c: '#c8302a', c2: '#1d2a44' },
};
const hexRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const PLIMG = {};   // 파일 이름 → Image
function plImg(name) { if (!PLIMG[name]) { const im = new Image(); im.src = PLR + name + '.webp?v=' + PLV; PLIMG[name] = im; } return PLIMG[name]; }
const TINT = new Map();
// kind: 'green' = 머리의 초록 모자·헬멧, 'body' = 몸통의 남색·빨강 / aspect: 그림 비율 맞추기(빈칸 채움)
function tinted(img, hex, kind = 'green', aspect = 0) {
  if (!img || !img.complete || !img.width) return null;
  const key = img.src + '|' + hex + '|' + kind + '|' + aspect;
  if (TINT.has(key)) return TINT.get(key);
  let W = img.width, H = img.height, ox = 0, oy = 0;
  if (aspect) { if (W / H > aspect) { const h2 = Math.round(W / aspect); oy = h2 - H; H = h2; } else { const w2 = Math.round(H * aspect); ox = (w2 - W) / 2 | 0; W = w2; } }
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, ox, oy);
  const d = g.getImageData(0, 0, W, H), p = d.data, [tr, tg, tb] = hexRGB(hex), n = W * H;
  const M = new Float32Array(n), L = new Float32Array(n), hist = new Uint32Array(256); let cnt = 0;
  for (let i = 0; i < n; i++) {
    const r = p[i * 4], gg = p[i * 4 + 1], b = p[i * 4 + 2], a = p[i * 4 + 3]; if (a < 8) continue;
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = (mx - mn) / Math.max(mx, 1);
    let m = 0, l = 0;
    if (kind === 'green') {
      const d0 = gg - Math.max(r, b);
      const q = (gg - r) / Math.max(gg, 1); if (gg > r + 18 && b < gg + 24) m = Math.min(1, Math.max(0, (q - 0.06) / 0.08));   // 초록·청록 반사까지 (피부·머리는 초록이 빨강보다 크지 않음)   // 초록 비율로: 밝은 반사·어두운 그늘까지
      l = gg * 0.75 + r * 0.125 + b * 0.125;
    } else {   // 몸통: 남색 천과 빨간 줄
      const nv = Math.min(1, Math.max(0, (b - r - 4) / 14)) * Math.min(1, Math.max(0, (sat - 0.12) / 0.12)) * (mx < 185 ? 1 : 0) * (b >= gg - 6 ? 1 : 0);
      const rd = Math.min(1, Math.max(0, (r - gg - 70) / 30)) * Math.min(1, Math.max(0, (r - b - 50) / 30)) * (gg < 135 ? 1 : 0);
      if (nv >= rd) { m = nv; l = (r + gg + b) / 3 * 2.2; } else { m = rd; l = r * 0.75 + gg * 0.25; }
    }
    M[i] = m; L[i] = l; if (m > 0.6) { hist[Math.min(255, l | 0)]++; cnt++; }
  }
  if (kind === 'green') {   // 모자 가장자리 연두 점: 주변이 모자면 같이 칠함 (피부처럼 빨강이 큰 곳은 빼고)
    const M2 = M.slice();
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (M[i] > 0.9) continue; const r = p[i * 4], gg = p[i * 4 + 1]; if (gg < r - 4 || p[i * 4 + 3] < 8) continue; let mx = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) mx = Math.max(mx, M[i + dy * W + dx]); if (mx > 0.6) { M2[i] = Math.max(M[i], mx * 0.9); L[i] = L[i] || (gg * 0.75 + r * 0.125 + p[i * 4 + 2] * 0.125); } }
    M.set(M2);
  }
  let med = 150; if (cnt > 30) { let s = 0; for (let k = 0; k < 256; k++) { s += hist[k]; if (s >= cnt / 2) { med = k || 1; break; } } }
  if (kind === 'body') med = Math.max(med, 60);
  for (let i = 0; i < n; i++) {
    const m = M[i]; if (!m) continue;
    const rel = L[i] / med; let cr, cg, cb;
    if (rel < 1) { const k = Math.max(0.1, rel); cr = tr * k; cg = tg * k; cb = tb * k; }
    else { const k = Math.min(1, (rel - 1) * 1.1); cr = tr + (255 - tr) * k; cg = tg + (255 - tg) * k; cb = tb + (255 - tb) * k; }
    p[i * 4] = p[i * 4] * (1 - m) + cr * m; p[i * 4 + 1] = p[i * 4 + 1] * (1 - m) + cg * m; p[i * 4 + 2] = p[i * 4 + 2] * (1 - m) + cb * m;
  }
  g.putImageData(d, 0, 0); TINT.set(key, c); return c;
}
// 손 색을 얼굴 피부색에 맞춤: 머리 그림 아래쪽의 살색 중간값
const SKIN = new Map();
function skinOf(img) {
  if (!img || !img.complete || !img.width) return null;
  if (SKIN.has(img.src)) return SKIN.get(img.src);
  const W = Math.min(160, img.width), H = Math.round(img.height * W / img.width), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H); const p = g.getImageData(0, 0, W, H).data, R = [], G = [], B = [];
  for (let y = H * 0.45 | 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, r = p[i], gg = p[i + 1], b = p[i + 2]; if (p[i + 3] < 200) continue; if (r > gg && gg > b - 6 && r - b > 25 && r - b < 160 && r > 70 && gg - Math.max(r, b) < 0) { R.push(r); G.push(gg); B.push(b); } }
  const md = a => { a.sort((x, y) => x - y); return a[a.length >> 1] || 0; };
  const v = R.length > 30 ? [md(R), md(G), md(B)] : null; SKIN.set(img.src, v); return v;
}
function skinHand(handImg, headImg) {
  const t = skinOf(headImg), h = skinOf(handImg); if (!t || !h || !handImg.complete) return handImg;
  const key = handImg.src + '|' + t.join(','); if (TINT.has(key)) return TINT.get(key);
  const c = document.createElement('canvas'); c.width = handImg.width; c.height = handImg.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(handImg, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, k = [t[0] / h[0], t[1] / h[1], t[2] / h[2]];
  for (let i = 0; i < p.length; i += 4) { p[i] = Math.min(255, p[i] * k[0]); p[i + 1] = Math.min(255, p[i + 1] * k[1]); p[i + 2] = Math.min(255, p[i + 2] * k[2]); }
  g.putImageData(d, 0, 0); TINT.set(key, c); return c;
}
// 얼굴 목록: id → 그림 이름(gear c=모자, h=헬멧, 표정 0 노려봄 1 이악묾 2 기쁨 3 실망 4 놀람), 체격, 나이 등
// FACES 는 pl/faces.json 이 정함 (없는 표정은 있는 표정으로)
let FACES = [];
const facePick = (f, gear, e) => { const L = f[gear] || f[gear === 'c' ? 'h' : 'c'] || []; return L[e] || L.find(Boolean); };
// 선수 id → 얼굴: 같은 id는 늘 같은 얼굴 (엔진 선수 id를 그대로 넣으면 됨)
function hashId(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function faceOf(pid) { const f = FACES.find(x => x.pid === pid); if (f) return f; const P = FACES.filter(x => (x.c || x.h) && !x.coach && !x.kid); return P[hashId(pid) % P.length]; }
function playerHead(pid, team, gear, e) { const f = faceOf(pid); if (!f) return null; const nm = facePick(f, gear, e); return tinted(plImg(nm), (TEAMS_PL[team] || TEAMS_PL.user).c, 'green', 86 / 80); }
window.PL = { TEAMS_PL, tinted, skinHand, skinOf, faceOf, playerHead, plImg, get FACES() { return FACES; } };
fetch(PLR + 'faces.json?v=' + PLV).then(r => r.json()).then(j => { FACES = j; if (window.__rosterInit) window.__rosterInit(); realTeams().catch(() => {}); }).catch(() => { window.__REALDONE = 1; });
// ── 진짜 두 팀 (저장된 게임이 있을 때): 우리 팀 1군(공격)과 다음 상대 1군(수비)의 얼굴·팀 색으로 사람 그림을 바꿔 끼움 (?real=0 이면 시안 그대로)
// 같은 사람은 표정이 바뀌는 장면에서도 같은 얼굴(새 얼굴은 표정 그림이 하나), 상대와 얼굴이 같으면 이 경기에서만 다른 얼굴로 (rig.js matchFaces)
async function realTeams() { try { await realTeams0(); } finally { window.__REALDONE = 1; } }
async function realTeams0() {
  if (/[?&](real=0|roster=1)/.test(location.search)) return;
  let S; try { if (!localStorage.getItem('rn_save')) return; const m = await import('./rn.js'); if (!m.load()) return; S = window.RN && window.RN.S; } catch (e) { return; }
  if (!S || !S.teams || !S.userTeamId) return;
  const RG = await import('./rig.js?v=4'); await RG.rigReady;
  const uid = S.userTeamId, games = (S.schedule || []).flatMap((g) => (g && g.games) ? g.games : [g]);
  const gm = games.find((g) => g && !g.played && (g.home === uid || g.away === uid));
  const oid0 = gm ? (gm.home === uid ? gm.away : gm.home) : (S.teamOrder || []).find((x) => x !== uid);
  // 본 게임 승부처(?embed=1&bt=공격팀&ft=수비팀&b=타자&p=투수): 그 타석의 진짜 타자·투수, 공격·수비 팀 색
  const Q = new URLSearchParams(location.search), qbt = Q.get('bt'), qft = Q.get('ft');
  const atk = qbt && S.teams[qbt] ? qbt : uid, oid = qft && S.teams[qft] ? qft : (atk === uid ? oid0 : uid);
  if (!oid || !S.teams[oid]) return;
  const first = (tid) => (S.teams[tid].roster || []).map((id) => S.players[id]).filter((p) => p && p.level === 1);
  const hit = (tid) => { const T = S.teams[tid], L = (T.lineup || []).map((x) => S.players[x.pid || x]).filter(Boolean); const H = first(tid).filter((p) => p.type !== 'P'); return L.length >= 3 ? L : H; };
  const U = first(atk), O = first(oid), bat = hit(atk), def = hit(oid);
  const qb = S.players[Q.get('b')], qp = S.players[Q.get('p')];
  if (qb) { const i = bat.indexOf(qb); if (i > 0) bat.splice(i, 1); if (i !== 0) bat.unshift(qb); if (!U.includes(qb)) U.push(qb); }
  let sp = O.filter((p) => p.type === 'P').sort((a, b) => (b.pos === 'SP') - (a.pos === 'SP'))[0] || O[0];
  if (qp) { sp = qp; if (!O.includes(qp)) O.push(qp); }
  const FM = RG.matchFaces(U, O), uc = S.teams[atk].color || (atk === uid ? TEAMS_PL.user.c : '#24345c');
  window.__UC = uc;   // 덕아웃 응원 수건 색
  const dist = (a, b) => { const x = hexRGB(a), y = hexRGB(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); }, lum = (h) => { const x = hexRGB(h); return x[0] * 0.3 + x[1] * 0.59 + x[2] * 0.11; };
  let oc = S.teams[oid].color || '#24345c';   // 두 팀 색이 비슷하면 상대는 둘째 색 원정복 (흰색에 가까우면 남색)
  if (dist(uc, oc) < 130) { const c2 = S.teams[oid].color2; oc = c2 && lum(c2) < 200 && dist(uc, c2) >= 130 ? c2 : '#24345c'; }
  // kind: 'c' 모자(투수·수비) | 'h' 헬멧(타자) | 'j' 헬멧 쓰고 활짝 웃는 얼굴(안타·홈런 뒤). 헬멧 그림이 없는 얼굴은 모자 그대로
  const faceImg = (p, kind = 'c') => { const id = FM.get(p.id) || RG.faceForPlayer(p), f = id && FACES.find((x) => x.pid === id); if (!f || !((f.c && f.c[0]) || f.bare)) return null; if (kind !== 'c' && f.hb) return plImg(id + (kind === 'j' && f.hj ? '_hj' : '_h')); return plImg((f.c && f.c[0]) || f.bare); };
  const flip = (c) => { if (!c) return c; const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const g = k.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return k; };
  const IMG = MP.IMG, orig = {};
  const want = [];   // [그림 이름들, 선수, 팀 색, 뒤집기]
  want.push([['bh0', 'bh1', 'bh2', 'bh4', 'bh5', 'bh6', 'bf0', 'bf1', 'bf2', 'bf3', 'cbH0', 'cbH1'], bat[0], uc, 1, 'h']);
  want.push([['bh3', 'bh7', 'cbH2'], bat[0], uc, 1, 'j']);   // 웃는 장면(안타·홈런·맞은 뒤)
  want.push([['ph0', 'ph1', 'ph2', 'ph3', 'ph4', 'ph5', 'ph6', 'ph7'], sp, oc, 1]);
  want.push([['cpH0', 'cpH1', 'cpH2'], sp, oc, 0]);
  want.push([['f1a', 'f1b'], def[0], oc, 1]); want.push([['f2a', 'f2b'], def[1], oc, 1]); want.push([['f3a', 'f3b'], def[2], oc, 1]);
  const bodyU = ['bt0', 'bt1', 'btL', 'cbT', 'dbt0', 'dbt1', 'dbt2'], bodyO = ['pt0', 'pt1', 'ptL', 'cpT', 'pkt', 'pkt5', 'pkt8', 'pkt9', 'pkt24', 'pkt33', 'pkt6', 'pkt11', 'pk0', 'pk1', 'pk2', 'pkh'];
  const ready = (im) => new Promise((ok) => { if (!im || (im.complete && im.width)) return ok(); im.addEventListener('load', () => ok(), { once: true }); im.addEventListener('error', () => ok(), { once: true }); setTimeout(ok, 8000); });   // 그림의 원래 onload(장면 시작 신호)는 그대로 두고 듣기만
  const heads = want.filter((w) => w[1]).map((w) => [w, faceImg(w[1], w[4])]);
  await Promise.all([...heads.map((h) => ready(h[1])), ...[...bodyU, ...bodyO].map((n) => ready(IMG[n]))]);
  const put = {};
  for (const [[keys, p, col, fl], im] of heads) {
    if (!im || !im.width) continue;
    for (const k of keys) { const o = IMG[k]; const asp = o && o.width ? o.width / o.height : 0; const t = tinted(im, col, 'green', asp); put[k] = fl ? flip(t) : t; }
  }
  for (const k of bodyU) if (IMG[k] && IMG[k].width) put[k] = tinted(IMG[k], uc, 'body');
  for (const k of bodyO) if (IMG[k] && IMG[k].width) put[k] = tinted(IMG[k], oc, 'body');
  for (const k in put) if (put[k]) { orig[k] = IMG[k]; IMG[k] = put[k]; }
  window.__REAL = { us: S.teams[atk].name, them: S.teams[oid].name, batter: bat[0] && bat[0].name, pitcher: sp && sp.name, fielders: def.slice(0, 3).map((p) => p.name), faces: [...FM.values()].length };
  const cmpOn = () => { const b = document.getElementById('bCmp'); return b && b.classList.contains('on'); };
  setInterval(() => { if (cmpOn()) return; for (const k in put) if (put[k] && IMG[k] !== put[k]) IMG[k] = put[k]; }, 500);   // 2.5D 보기에서 돌아오면 다시 끼움
  const tag = document.createElement('div'); tag.id = 'vs';
  tag.style.cssText = 'position:fixed;left:50%;bottom:max(8px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:5;padding:4px 12px;border-radius:999px;background:rgba(58,40,22,.72);color:#ffe9bf;font-size:11px;pointer-events:none;white-space:nowrap';
  tag.textContent = `${S.teams[atk].name} 공격 · ${S.teams[oid].name} 수비`; document.body.appendChild(tag);
  const NM = [['박한방', bat[0] && bat[0].name], ['최강속', sp && sp.name]].filter((x) => x[1]);   // 자막 속 시안 이름을 진짜 타자·투수 이름으로
  if (NM.length) { const fix = (el) => { if (!el) return; let h = el.innerHTML, ch = false; for (const [a, b] of NM) if (h.includes(a)) { h = h.split(a).join(b); ch = true; } if (ch) el.innerHTML = h; }; for (const id of ['cap', 'ltag']) { const el = document.getElementById(id); if (el) { fix(el); new MutationObserver(() => fix(el)).observe(el, { childList: true, characterData: true, subtree: true }); } } }
}
// ── 인물 시안 화면 (?roster=1): 실제 게임과 같은 부위·같은 그리기로 선수 20명을 세움
const MP = window.__MP, ctx = MP.ctx, { part, shadow, Yq, SQ, HQ, IMG } = MP;
function standPlayer(f, x, y, k, t, e = 0) {
  const tm = (TEAMS_PL[f.team] || TEAMS_PL.user).c, bw = f.bw || 1, bh = f.bh || 1, bat = f.pos === 'b';
  const gear = bat ? 'h' : 'c', head = tinted(plImg(facePick(f, gear, e)), tm, 'green', 86 / 80);
  const bodyImg = tinted(f.pos === 'c' ? IMG.ct : bat ? IMG.bt0 : IMG.pt0, tm, 'body');
  const shoe = tinted(bat ? IMG.bsh : IMG.psh, tm, 'body'), hand = skinHand(IMG.phand, plImg(facePick(f, gear, 0))), glove = IMG.pglove;
  const br = Math.sin(t * 2.2 + f.n) * 1.2;   // 숨쉬기
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  shadow(0, 2, 44 * bw, 1);
  const by = Yq(-38, -14) - (bh - 1) * 10, hy = Yq(-44, -14) - (bh - 1) * 6, L = f.lefty ? -1 : 1;
  part(shoe, -13 * bw, -9, 29, 18);
  if (!bat) part(hand, -24 * bw * L, hy + 2 + br * 0.5, 18, 18);
  part(bodyImg, 4, by + br * 0.4, 40 * bw, 48 * SQ * bh);
  part(shoe, 13 * bw, -9, 29, 18);
  if (bat) part(IMG.bat, -4 * bw, by - 40, 76, 14, 58);   // 어깨에 멘 배트 (머리 뒤로)
  part(head, 10, by - 50 * HQ * bh + 4 * (1 - bw) + br, 86, 80, Math.sin(t * 1.3 + f.n) * 2);
  if (bat) { part(hand, 14 * bw, hy + 4 + br * 0.5, 18, 18); part(hand, 20 * bw, hy - 2 + br * 0.5, 18, 18); }
  else part(glove, 24 * bw * L, hy + 6 + br * 0.5, 30, 31, -10 * L, -L, 1);
  ctx.restore();
}
function drawRoster(t) {
  const W = MP.VW, H = MP.VH, DPR = MP.DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#f3e7cf'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#3b2a18'; ctx.font = "26px 'Cafe24Ssurround', sans-serif"; ctx.textAlign = 'center';
  ctx.fillText('인물 시안 · 선수 20명 (게임과 같은 그림 부위로 세움)', W / 2, 46);
  ctx.font = "15px 'Cafe24Ssurround', sans-serif"; ctx.fillStyle = '#6b5236';
  ctx.fillText('얼굴은 선수마다 하나로 고정 · 모자·헬멧·유니폼 색은 팀 색으로 칠함 · 글러브는 던지는 손 반대쪽', W / 2, 74);
  const cols = 3, cw = W / cols, ch = 400, top = 100;
  FACES.slice(0, 20).forEach((f, i) => {
    const cx = (i % cols) * cw + cw / 2, cy = top + Math.floor(i / cols) * ch;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const tm = TEAMS_PL[f.team] || TEAMS_PL.user;
    ctx.fillStyle = 'rgba(255,255,255,.55)'; roundRect(cx - cw / 2 + 10, cy + 6, cw - 20, ch - 14, 18); ctx.fill();
    ctx.fillStyle = tm.c; roundRect(cx - cw / 2 + 22, cy + 18, 54, 40, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = "26px 'Cafe24Ssurround', sans-serif"; ctx.textAlign = 'center'; ctx.fillText(f.n, cx - cw / 2 + 49, cy + 48);
    ctx.textAlign = 'left'; ctx.fillStyle = '#2e2014'; ctx.font = "21px 'Cafe24Ssurround', sans-serif"; ctx.fillText(f.name, cx - cw / 2 + 86, cy + 38);
    ctx.font = "13px 'Cafe24Ssurround', sans-serif"; ctx.fillStyle = '#6b5236'; ctx.fillText(tm.name + ' · ' + f.role, cx - cw / 2 + 86, cy + 58);
    ctx.textAlign = 'center'; ctx.font = "15px 'Cafe24Ssurround', sans-serif"; ctx.fillStyle = '#4a3420'; ctx.fillText(f.type, cx, cy + ch - 24);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); standPlayer(f, cx - 8, cy + ch - 52, 2.25, t);
  });
  // 같은 사람 표정 (모자 / 헬멧) — 표정 그림이 있는 선수만
  const ex = FACES.filter(f => (f.c || []).length >= 4 || (f.h || []).length >= 4).slice(0, 2), lab = ['노려봄', '이 악묾', '기쁨', '실망', '놀람'];
  let y0 = top + Math.ceil(Math.min(20, FACES.length) / cols) * ch + 20;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (ex.length) { ctx.fillStyle = '#3b2a18'; ctx.textAlign = 'center'; ctx.font = "24px 'Cafe24Ssurround', sans-serif"; ctx.fillText('같은 사람, 표정 다섯 가지 (위: 수비 모자 · 아래: 타석 헬멧, 팀 색만 바꿈)', W / 2, y0 + 10); y0 += 30; }
  for (const f of ex) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = '#2e2014'; ctx.textAlign = 'left'; ctx.font = "20px 'Cafe24Ssurround', sans-serif"; ctx.fillText(f.n + '. ' + f.name, 24, y0 + 24);
    const teams = [f.team, 'tanger'];
    ['c', 'h'].forEach((g, r) => lab.forEach((lb, e) => {
      const im = tinted(plImg(facePick(f, g, e)), TEAMS_PL[teams[r]].c, 'green');
      const bx = 30 + e * (W - 60) / 5, by = y0 + 36 + r * 200, s = 176;
      if (im) { const a = im.width / im.height; ctx.drawImage(im, bx + (s - s * Math.min(1, a)) / 2, by, s * Math.min(1, a), s / Math.max(1, a)); }
      if (r === 0) { ctx.fillStyle = '#6b5236'; ctx.textAlign = 'center'; ctx.font = "15px 'Cafe24Ssurround', sans-serif"; ctx.fillText(lb, bx + s / 2, by + s + 18); }
    }));
    y0 += 440;
  }
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
if (/[?&]roster=1/.test(location.search)) {
  document.body.classList.add('roster'); MP.pause(true);
  const st = document.createElement('style'); st.textContent = 'body.roster #top,body.roster #cap,body.roster #ltag,body.roster #rep,body.roster #pip,body.roster button,body.roster #scn{display:none!important}'; document.head.appendChild(st);
  let t0 = performance.now();
  const loop = now => { MP.sizeCheck(); if (FACES.length && MP.left === 0) drawRoster((now - t0) / 1000); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
