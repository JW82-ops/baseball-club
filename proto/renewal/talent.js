// 선수 하나하나가 다르게 — 이어 하는 게임(rn.js)에서만. 본 게임 엔진(js/engine)은 그대로 두고 여기서 더해요.
//   ① S급 희귀화: 드래프트 한 해 리그 전체 S급 잠재력 0~2명 (가끔 '황금 세대' 3~4명), S급 유망주 일부는 해외 직행
//   등급 눈금(카드·스카우트 리포트·드래프트 공통): SS 93+ · S+ 89+ · S 85+ · A 75+ · B 65+ · C 55+ · D
import { calcOvr, potOvr, createPlayer } from '../../js/engine/player.js';
import { genStaff, hireStaff, staffSignOf } from '../../js/engine/club.js';
import { addNews } from '../../js/engine/league.js';
import { formatMoney } from '../../js/core/util.js';

export const GX = (v) => (v >= 93 ? 'SS' : v >= 89 ? 'S+' : v >= 85 ? 'S' : v >= 75 ? 'A' : v >= 65 ? 'B' : v >= 55 ? 'C' : 'D');
const R = () => Math.random();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const jo = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00; return w + (c >= 0 && c <= 11171 && c % 28 ? a : b); };

// 잠재력(능력 상한으로 계산한 종합)을 target 근처로 맞춰요: 지금 능력은 그대로, 상한까지 남은 폭만 늘리고 줄여요
export function setPot(p, target) {
  if (!p.cap || !p.r) return;
  const base = { ...p.cap };
  let lo = 0, hi = 3;
  for (let i = 0; i < 22; i++) {
    const f = (lo + hi) / 2;
    for (const k of Object.keys(base)) { const cur = p.r[k] ?? base[k]; p.cap[k] = clamp(Math.round((cur + (base[k] - cur) * f) * 10) / 10, cur, 99); }
    if (potOvr(p) < target) lo = f; else hi = f;
  }
}

// 지금 능력(종합)을 target 근처로: 모든 능력을 같은 만큼 올리고 내려요 (상한도 같이)
export function setOvr(p, target) {
  for (let i = 0; i < 12; i++) { const d = target - calcOvr(p); if (Math.abs(d) < 0.6) break; for (const k of Object.keys(p.r)) { p.r[k] = clamp(Math.round((p.r[k] + d * 0.9) * 10) / 10, 20, 99); if (p.cap) p.cap[k] = Math.max(p.cap[k] ?? 0, p.r[k]); } }
}
// 드래프트 후보 한 해를 한 번만 다듬어요 (시즌 중 스카우트 리포트·드래프트 시작 때 같은 결과)
export function tuneClass(S, pre) {
  if (!pre || pre.rnT) return pre;
  pre.rnT = 1;
  const r = R(), kind = r < 0.16 ? 'none' : r > 0.88 ? 'gold' : 'normal';
  const nS = kind === 'none' ? 0 : kind === 'gold' ? 3 + (R() < 0.5 ? 1 : 0) : 1 + (R() < 0.4 ? 1 : 0);
  const ps = Object.values(pre.players).sort((a, b) => potOvr(b) - potOvr(a));
  ps.forEach((p, i) => {
    if (i < nS) { setPot(p, 85 + Math.round(R() * (kind === 'gold' ? 5 : 4))); p.rnS = 1; }
    else if (potOvr(p) >= 84) setPot(p, 78 + Math.round(R() * 5));
  });
  pre.rnKind = kind; pre.rnS = ps.slice(0, nS).map((p) => p.id);
  // S급 유망주 넷 중 하나쯤은 미국·일본 직행을 고민해요 (드래프트 날 떠나요)
  for (const p of ps.slice(0, nS)) if (R() < 0.25) p.rnAbroad = R() < 0.7 ? 'MLB' : 'NPB';
  if (kind === 'gold') addNews(S, `🌟 올해 고교·대학 야구는 '황금 세대' — S급 유망주가 ${nS}명이나 나왔어요`, 'big');
  else if (kind === 'none') addNews(S, '올해 드래프트는 확실한 대어가 없다는 평가예요', 'info');
  return pre;
}
// 드래프트가 열리기 직전: 해외 직행을 고른 S급 유망주는 후보에서 빠져요
export function abroadLeave(S, pre) {
  if (!pre || pre.rnLeft) return []; pre.rnLeft = 1;
  const out = [];
  for (const p of Object.values(pre.players)) if (p.rnAbroad) { delete pre.players[p.id]; out.push(p.name); addNews(S, `✈️ 고교 최대어 ${p.name}, 드래프트 대신 ${p.rnAbroad === 'MLB' ? '미국' : '일본'} 직행`, 'big'); }
  return out;
}

// ── ② 전설 선수: 해외에서 뛰는 한국인 레전드. 돈만으로는 안 오고, 몇 시즌에 걸쳐 조건을 채워야 협상 테이블이 열려요 ──
// 이름은 새로 지은 가상 인물이에요 (실제 선수가 떠오르지 않게, 투구·타격 스타일과 별명으로만 느낌을 살려요)
export const LEGENDS = [
  { k: 'ice', name: '하태준', nick: '얼음송곳', type: 'P', pos: 'SP', throws: 'L', age: 33, ovr: 91, from: '미국', style: '제구가 송곳 같은 왼손 선발. 큰 경기일수록 차가워져요.' },
  { k: 'cannon', name: '강도윤', nick: '대포', type: 'B', pos: '1B', age: 32, ovr: 90, from: '미국', style: '한 시즌 40홈런을 넘긴 거포 1루수.' },
  { k: 'fox', name: '서진혁', nick: '여우', type: 'B', pos: 'SS', age: 31, ovr: 89, from: '일본', style: '수비 범위가 넓고 발이 빠른 유격수.' },
  { k: 'iron', name: '백현수', nick: '철완', type: 'P', pos: 'SP', throws: 'R', age: 34, ovr: 90, from: '일본', style: '한 해 200이닝을 버티는 오른손 에이스.' },
  { k: 'closer', name: '모재원', nick: '끝판왕', type: 'P', pos: 'RP', throws: 'R', age: 33, ovr: 92, from: '일본', style: '9회에 올라오면 경기가 끝나는 마무리.' },
  { k: 'clutch', name: '윤태호', nick: '해결사', type: 'B', pos: '3B', age: 32, ovr: 89, from: '미국', style: '찬스에 유난히 강한 3루수.' },
  { k: 'wall', name: '구민혁', nick: '안방마님', type: 'B', pos: 'C', age: 33, ovr: 88, from: '미국', style: '투수를 편하게 해 주는 베테랑 포수.' },
  { k: 'bolt', name: '진우람', nick: '번개', type: 'B', pos: 'CF', age: 31, ovr: 90, from: '미국', style: '도루왕 출신 중견수, 타구 판단이 빨라요.' },
];
const CONDS = {
  champ: { ko: '우승 한 번', ok: (S, c, L) => (L.titles || []).some((x) => x.s >= c.since) },
  stad4: { ko: '홈 구장 4단계 이상', ok: (S, c, L, ctx) => ctx.facLv('stadium') >= 4 },
  train4: { ko: '훈련장 4단계 이상', ok: (S, c, L, ctx) => ctx.facLv('train') >= 4 },
  mgrA: { ko: 'A급 이상 감독', ok: (S, c, L, ctx) => ['A', 'S'].includes(ctx.staffOf('manager')?.grade) },
  sat80: { ko: '이사회 만족도 80점 이상', ok: (S) => (S.board?.sat || 0) >= 80 },
  wp55: { ko: '지난 시즌 승률 5할 5푼 이상', ok: (S, c, L) => (L.last?.wp || 0) >= 0.55 },
  fans: { ko: '팬 30% 늘리기', ok: (S, c) => S.teams[S.userTeamId].fans >= (c.fans0 || 0) * 1.3 },
  post: { ko: '가을야구 진출', ok: (S, c, L) => (L.last?.rank || 99) <= 5 },
};
export const lgState = (S) => (S.rn.lg = S.rn.lg || { list: LEGENDS.map((x) => ({ k: x.k, st: 'hidden' })), last: null });
const legOf = (k) => LEGENDS.find((x) => x.k === k);
export const legendSal = (x) => Math.round((150000 + (x.ovr - 88) * 30000) / 1000) * 1000;   // 15억~27억
// 오프시즌마다: 소문 하나 열기 → 조건 진행 알림 → 다 채우면 협상 편지 / 기한이 지나면 다른 구단으로
export function legendTick(S, ctx, mail, L) {
  const G = lgState(S), t = S.teams[S.userTeamId];
  if (S.season - (S.rn.firstSeason ?? S.season) < 2) return;
  for (const g of G.list) {
    const x = legOf(g.k);
    if (g.st === 'rumor') {
      const done = g.conds.map((c) => !!CONDS[c.id].ok(S, c, L, ctx));
      const n = done.filter(Boolean).length;
      if (n === g.conds.length) {
        g.st = 'open';
        mail({ fromName: '해외 스카우트팀', kind: 'rn_legend', subject: `'${x.nick}' ${x.name}, 협상 테이블이 열렸어요`, body: `${x.from}에서 뛰는 ${x.name}(${x.age + (S.season - g.since)}세) 측이 조건이 다 채워졌다며 우리와 만나고 싶대요. ${x.style} 연봉 ${Math.round(legendSal(x) / 10000)}억, 3년 계약을 원해요. 이번 겨울을 넘기면 다른 구단이 데려갈 수 있어요.`, choices: [{ label: '계약한다', sub: `연봉 ${Math.round(legendSal(x) / 10000)}억 · 3년` }, { label: '이번엔 보낸다', sub: '다른 구단으로 가요' }], data: { k: x.k } });
      } else if (S.season - g.since >= 3) {
        g.st = 'gone'; rivalTake(S, x);
      } else {
        mail({ fromName: '해외 스카우트팀', kind: 'rn_info', subject: `'${x.nick}' ${x.name} 영입 조건 ${n}/${g.conds.length}`, body: `${x.name} 측이 우리 구단을 지켜보고 있어요. ${g.conds.map((c, i) => `${done[i] ? '○' : '×'} ${CONDS[c.id].ko}`).join(' · ')}. ${3 - (S.season - g.since)}년 안에 다 채우면 협상 테이블이 열려요.` });
      }
    } else if (g.st === 'open' && g.openAt != null && S.season > g.openAt) { g.st = 'gone'; rivalTake(S, x); }
    if (g.st === 'open' && g.openAt == null) g.openAt = S.season;
  }
  // 새 소문: 진행 중인 전설이 없고, 운 좋으면 (해마다 40%)
  if (!G.list.some((g) => g.st === 'rumor' || g.st === 'open') && Math.random() < 0.35 + 0.3 * (S.season - (G.lastRumor ?? S.season - 1) - 1)) {
    const pool = G.list.filter((g) => g.st === 'hidden'); if (!pool.length) return;
    const g = pool[Math.floor(Math.random() * pool.length)], x = legOf(g.k);
    const ids = Object.keys(CONDS).sort(() => Math.random() - 0.5).slice(0, 3);
    g.st = 'rumor'; g.since = S.season; G.lastRumor = S.season; g.conds = ids.map((id) => ({ id, since: S.season, fans0: t.fans }));
    mail({ fromName: '해외 스카우트팀', kind: 'rn_info', subject: `전설의 소문: '${x.nick}' ${x.name}`, body: `${x.from}에서 뛰는 ${jo(x.name, '이', '가')} 한국 복귀를 고민한대요. ${x.style} 돈만으로는 안 와요. ${ids.map((id) => CONDS[id].ko).join(', ')}. 이 세 가지를 3년 안에 해내면 협상 테이블이 열려요.` });
    addNews(S, `🔥 '${x.nick}' ${x.name} 한국 복귀설 — 어느 구단으로 갈까?`, 'big');
  }
}
function rivalTake(S, x) {
  const others = S.teamOrder.filter((id) => id !== S.userTeamId), tid = others[Math.floor(Math.random() * others.length)];
  addNews(S, `😱 '${x.nick}' ${x.name}, ${S.teams[tid].short}${(S.teams[tid].short.charCodeAt(S.teams[tid].short.length - 1) - 0xac00) % 28 ? '과' : '와'} 계약`, 'big');
  S.rn.lg.lostTo = { k: x.k, tid, s: S.season };
}
export function legendAnswer(S, m, idx, ctx, createPlayer, assignNumber, resetSeasonStats) {
  const G = lgState(S), g = G.list.find((y) => y.k === m.data?.k), x = legOf(m.data?.k), t = S.teams[S.userTeamId];
  if (!g || g.st !== 'open') return '이미 지나간 이야기예요.';
  if (idx !== 0) { g.st = 'gone'; rivalTake(S, x); return `${jo(x.name, '은', '는')} 다른 구단으로 갔어요.`; }
  if (ctx.roomLeft && ctx.roomLeft() <= 0) { m.resolved = false; m.answer = null; return '구단 정원(65명)이 꽉 찼어요. 한 명을 정리하고 다시 답해 주세요.'; }
  const age = x.age + (S.season - g.since);
  const p = createPlayer({ type: x.type, pos: x.pos, age, ovr: x.ovr - Math.max(0, age - 34) * 2, pot: x.ovr + 1, name: x.name });
  setOvr(p, x.ovr - Math.max(0, age - 34) * 2); setPot(p, x.ovr + 1);
  if (x.throws) p.throws = x.throws;
  p.team = t.id; p.level = 1; p.salary = legendSal(x); p.contract = { years: 3, type: 'multi' }; p.morale = 90; p.service = 10; p.origin = `${x.from} 복귀`;
  p.legend = x.k; p.nick = x.nick; resetSeasonStats(p); try { addEdition(S, p, 'legend'); } catch (e) {}
  S.players[p.id] = p; t.roster.push(p.id); assignNumber(S, t, p);
  t.fans = Math.round(t.fans * 1.12); g.st = 'signed'; g.pid = p.id; S.rn.lgSigned = p.id;
  addNews(S, `🌟 전설이 왔다! '${x.nick}' ${x.name} 입단`, 'big');
  return `'${x.nick}' ${jo(x.name, '이', '가')} 우리 유니폼을 입어요! 팬이 크게 늘었어요.`;
}

// ── ③ 선수 성향: 왜 우리 팀에 남는지가 선수마다 달라요 ──
//   돈형: 많이 주면 남아요 · 우승형: 약한 팀이면 돈을 줘도 떠나요 · 꿈형: 큰 무대가 목표라 때가 되면 떠나요 · 의리형: 덜 받아도 남지만 마음이 상하면 한순간에 떠나요
// 진짜 속마음은 처음엔 안 보여요. 감독 월간 보고서에서 한 명씩 알게 되고, 우리 팀에서 3년을 넘기면 다 보여요.
export const WANT = { money: { ko: '돈형', say: '많이 주면 남아요' }, win: { ko: '우승형', say: '우승할 팀에서 뛰고 싶어 해요' }, dream: { ko: '꿈형', say: '큰 무대가 꿈이라 때가 되면 떠나요' }, loyal: { ko: '의리형', say: '덜 받아도 남지만, 마음이 상하면 떠나요' } };
const hs = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
export function wantOf(p) {
  if (!p) return null; if (p.rnWant) return p.rnWant;
  const x = hs(p.id + 'want'); p.rnWant = p.foreign ? (x < 0.6 ? 'money' : 'win') : x < 0.36 ? 'money' : x < 0.6 ? 'win' : x < 0.76 ? 'dream' : 'loyal';
  return p.rnWant;
}
export const wantKnown = (S, p) => !!(p && (S.rn.wk?.[p.id] || (p.service || 0) >= 6 || p.legend));
export function wantLine(S, p) { const w = WANT[wantOf(p)]; return wantKnown(S, p) ? `${w.ko} · ${w.say}` : '속마음은 아직 몰라요'; }
// 감독 월간 보고서: 아직 모르는 주전 한 명의 속마음 (감독 실력이 낮으면 가끔 헛짚어요)
export function revealWant(S, ps, mgr) {
  const c = ps.filter((p) => !wantKnown(S, p) && !p.foreign).sort((a, b) => hs(a.id + S.rn.weekNo) - hs(b.id + S.rn.weekNo))[0]; if (!c) return null;
  S.rn.wk = { ...(S.rn.wk || {}), [c.id]: 1 };
  const w = WANT[wantOf(c)], nm = `<b>${c.name}</b>`, eun = jo(c.name, '은', '는').slice(c.name.length);
  return { money: `${nm}${eun} 결국 돈이 제일 중요한 선수예요. 재계약 때 넉넉히 준비해야 해요.`, win: `${nm}${eun} 우승 반지가 목표래요. 팀이 처지면 떠날 수 있어요.`, dream: `${nm}${eun} 언젠가 해외 무대에 서는 게 꿈이에요. 억만금을 줘도 붙잡기 어려울 수 있어요.`, loyal: `${nm}${eun} 우리 팀에 의리가 있어요. 대신 서운하게 하면 한순간에 마음이 떠나요.` }[wantOf(c)] + ` (${w.ko})`;
}
// 재계약 협상 직전(오프시즌 시작): 성향에 따라 요구액과 마음을 바꿔요
export function wantNego(S, L) {
  if (!S.nego || S.nego.rnW) return; S.nego.rnW = 1;
  const rank = L.last?.rank || 6, champ = !!L.last?.champ;
  for (const it of S.nego.items) {
    const p = S.players[it.pid]; if (!p || it.status !== 'pending' || it.kind === 'annual') continue;
    const w = wantOf(p);
    if (w === 'money') it.demand = Math.round(it.demand * 1.15 / 100) * 100;
    if (w === 'win') { if (champ || rank <= 2) { it.kind = 'stay'; it.demand = Math.round(it.demand * 0.95 / 100) * 100; } else if (rank > 5) { it.kind = 'fa'; it.rnNo = '우승할 수 있는 팀에서 뛰고 싶어요. 돈 문제가 아니에요.'; } }
    if (w === 'dream' && !p.foreign && p.age <= 32 && it.kind !== 'foreign') { it.kind = 'fa'; it.rnNo = '돈 문제가 아니에요. 큰 무대에 꼭 서 보고 싶어요.'; }
    if (w === 'loyal') { if ((p.morale ?? 60) < 35) { it.kind = 'fa'; it.rnNo = '구단에 서운한 게 많아요. 마음이 떠났어요.'; } else { it.kind = 'stay'; it.demand = Math.round(it.demand * 0.88 / 100) * 100; } }
  }
}

// ── ④ 성격·멘탈 · 팀 분위기 ──
// 멘탈: 성격과 특성으로 정해져요 (카드 뒷면에 보여요)
export function mentalOf(p) {
  const t = p.traits || [];
  if (t.includes('clutch') || p.personality === 'leader') return '큰 경기에 강해요';
  if (p.personality === 'timid') return '슬럼프가 길게 가요';
  if (p.personality === 'hothead') return '기복이 커요';
  if (p.personality === 'diligent') return '꾸준해요';
  if (p.personality === 'ambitious') return '기회가 오면 불타요';
  return '무난해요';
}
// 팀 분위기 -10 ~ +10: 고참 리더, 불만 많은 다혈질, 1군 평균 기분, 최근 연승·연패
export function atmosphere(S, first, lastW) {
  const lead = first.filter((p) => p.personality === 'leader' && p.age >= 27).sort((a, b) => calcOvr(b) - calcOvr(a)).slice(0, 2);
  const grumps = first.filter((p) => (p.personality === 'hothead' || p.personality === 'ambitious') && (p.morale ?? 60) < 40).slice(0, 3);
  const avgM = first.length ? first.reduce((a, p) => a + (p.morale ?? 60), 0) / first.length : 60;
  let v = lead.length * 2 - grumps.length * 2 + clamp((avgM - 60) / 5, -4, 4) + clamp(((lastW?.w || 0) - (lastW?.l || 0)) * 0.5, -2, 2) + (first.some((p) => p.legend) ? 1 : 0);
  v = clamp(Math.round(v), -10, 10);
  return { v, lead: lead.map((p) => p.name), grumps: grumps.map((p) => ({ id: p.id, name: p.name })), avgM: Math.round(avgM) };
}
export const atmKo = (v) => (v >= 6 ? '최고' : v >= 2 ? '좋아요' : v > -2 ? '보통' : v > -6 ? '가라앉았어요' : '험악해요');
// 매주: 분위기를 다시 재고, 어린 선수 성장과 선수 기분에 반영 · 험악하면 감독이 편지를 보내요
export function atmosphereWeek(S, first, lastW, mail) {
  const A = (S.rn.atm = { ...atmosphere(S, first, lastW), wk: S.rn.weekNo || 0 });
  for (const p of first) p.morale = clamp((p.morale ?? 60) + A.v * 0.15, 0, 100);
  if (A.v <= -5 && A.grumps.length && !(S.inbox || []).some((m) => m.kind === 'rn_atm' && !m.resolved) && (S.rn.atmMail ?? -9) < (S.rn.weekNo || 0) - 5) {
    S.rn.atmMail = S.rn.weekNo || 0; const g = A.grumps[0];
    mail({ fromName: '감독실', kind: 'rn_atm', subject: '라커룸 분위기가 험악해요', body: `${g.name} 선수가 불만을 숨기지 않아서 라커룸이 가라앉았어요. 어린 선수들까지 눈치를 봐요. 어떻게 할까요?`, choices: [{ label: '구단주가 직접 면담', sub: '그 선수 기분이 꽤 풀려요' }, { label: '2군으로 보낸다', sub: '분위기는 좋아지지만 그 선수는 크게 서운해해요' }, { label: '그냥 둔다', sub: '시간이 해결해 주길 바라요' }], data: { pid: g.id } });
  }
  return A;
}
export function atmAnswer(S, m, idx) {
  const p = S.players[m.data?.pid]; if (!p) return '';
  if (idx === 0) { p.morale = clamp((p.morale ?? 60) + 22, 0, 100); return `${p.name} 선수와 이야기를 나눴어요. 표정이 한결 밝아졌어요.`; }
  if (idx === 1) { p.level = 2; p.morale = clamp((p.morale ?? 60) - 15, 0, 100); p.loyalty = clamp((p.loyalty ?? 40) - 10, 0, 100); for (const q of S.teams[S.userTeamId].roster.map((id) => S.players[id]).filter((x) => x && x.level === 1)) q.morale = clamp((q.morale ?? 60) + 5, 0, 100); return `${p.name} 선수를 2군으로 보냈어요. 라커룸이 조용해졌어요.`; }
  return '그냥 지켜보기로 했어요.';
}

// ── ⑤ 카드 도감 · 특별판(반짝이는 홀로) 카드 · 기록 한정 카드 ──
// 우리 팀을 거쳐 간 선수는 도감에 남아요(가장 높았던 등급). 각성·MVP·신인왕·골든글러브·올스타·전설·대기록은 특별판으로 하나씩 더 붙어요.
export const EDS = { awaken: '각성', mvp: 'MVP', roy: '신인왕', gg: '골든글러브', allstar: '올스타', legend: '전설', hr30: '30홈런', w15: '15승', sv30: '30세이브', avg350: '타율 3할 5푼', k200: '탈삼진 200', gold: '전설의 원석', nat: '태극마크', natGold: '국가대표 금메달' };
export const dex = (S) => (S.rn.dex = S.rn.dex || {});
const GR6 = (v) => (v >= 93 ? 'SS' : v >= 89 ? 'S+' : v >= 85 ? 'S' : v >= 75 ? 'A' : v >= 65 ? 'B' : v >= 55 ? 'C' : v >= 45 ? 'D' : 'E');
const RANK = { SS: 8, 'S+': 7, S: 6, A: 5, B: 4, C: 3, D: 2, E: 1 };
export function dexSee(S, p) {
  if (!p) return; const D = dex(S), g = GR6(calcOvr(p)), e = (D[p.id] = D[p.id] || { name: p.name, pos: p.pos, type: p.type, best: g, ed: [], s0: S.season });
  if ((RANK[g] || 0) > (RANK[e.best] || 0)) e.best = g; e.name = p.name; e.last = S.season; e.peak = Math.max(e.peak || 0, Math.round(calcOvr(p))); if (p.legend) e.lg = 1;
  return e;
}
export function addEdition(S, p, k, year) {
  const e = dexSee(S, p); if (!e) return false; const id = `${k}${year ?? S.season}`;
  if (e.ed.some((x) => x.id === id)) return false;
  e.ed.push({ id, k, s: year ?? S.season }); S.rn.dexNew = (S.rn.dexNew || 0) + 1;
  if (p.team === S.userTeamId && k !== 'gold') p.story = [...(p.story || []), { s: year ?? S.season, date: `${year ?? S.season}`, icon: '✨', text: k === 'legend' ? `해외 생활을 마치고 우리 팀에 왔어요` : `특별판 카드 '${EDS[k]}'` }].slice(-24);
  addNews(S, `✨ 특별판 카드: ${p.name} '${EDS[k]}' ${year ?? S.season}`, 'info');
  return true;
}
// 시즌 끝: 상과 대기록으로 특별판
export function dexSeason(S) {
  const uid = S.userTeamId, h = (S.history || []).at(-1);
  for (const id of S.teams[uid].roster) dexSee(S, S.players[id]);
  if (h && h.season === S.season) for (const a of h.awards || []) { const p = S.players[a.pid]; if (!p || p.team !== uid) continue; if (a.award === '정규시즌 MVP') addEdition(S, p, 'mvp'); else if (a.award === '신인왕') addEdition(S, p, 'roy'); else if (/골든글러브/.test(a.award)) addEdition(S, p, 'gg'); }
  for (const id of S.teams[uid].roster) {
    const p = S.players[id], b = p?.cur?.bat, q = p?.cur?.pit; if (!p) continue;
    if (b && (b.hr || 0) >= 30) addEdition(S, p, 'hr30');
    if (b && (b.ab || 0) >= 400 && (b.h || 0) / b.ab >= 0.35) addEdition(S, p, 'avg350');
    if (q && (q.w || 0) >= 15) addEdition(S, p, 'w15');
    if (q && (q.sv || 0) >= 30) addEdition(S, p, 'sv30');
    if (q && (q.so || 0) >= 200) addEdition(S, p, 'k200');
  }
}
export function dexView(S) {
  const D = dex(S), all = Object.entries(D).map(([id, e]) => ({ id, ...e })).sort((a, b) => (RANK[b.best] || 0) - (RANK[a.best] || 0) || b.ed.length - a.ed.length);
  const by = {}; for (const e of all) by[e.best] = (by[e.best] || 0) + 1;
  return { total: all.length, special: all.reduce((a, e) => a + e.ed.length, 0), by, top: all.slice(0, 24) };
}

// ── S급 잠재력이어도 바로 S는 아니에요: 한 시즌에 클 수 있는 폭을 정해요 ──
// 시즌 시작(캠프 뒤)에 능력을 적어 두고, 시즌이 끝나면 한 시즌 성장 폭이 한도를 넘은 만큼 줄여요 (리그 전체 똑같이)
// 한도: 종합 +7 (22세 이하 +8), 가끔(12%) '폭풍 성장'이면 +12
export function growSnap(S, season = S.season, onlyMissing = false) {
  for (const id in S.players) { const p = S.players[id]; if (!p.team || !p.r) continue; if (onlyMissing && p.rnR0) continue; if (potOvr(p) - calcOvr(p) < 8) { delete p.rnR0; delete p.rnO0; delete p.rnBm; continue; } p.rnR0 = Object.fromEntries(Object.entries(p.r).map(([k, v]) => [k, Math.round(v * 10) / 10])); p.rnO0 = Math.round(calcOvr(p) * 10) / 10; if (Math.random() < 0.12) p.rnBm = 1; else delete p.rnBm; }
  S.rn.growS = season;
}
// 한 해(시즌 끝 → 다음 시즌 끝: 오프시즌·캠프·시즌 전부) 성장 폭 한도: 종합 +8 (23세 이하 +9), 그해 '폭풍 성장' 선수(12%)는 +13
// 매주·캠프 뒤에 바로 맞춰서, 시즌 중에 올랐다가 시즌 끝에 깎이는 일이 없어요
export function capApply(S) {
  if (S.rn.growS !== S.season) return;
  for (const id in S.players) {
    const p = S.players[id]; if (!p.rnR0 || p.rnO0 == null) continue;
    const gain = calcOvr(p) - p.rnO0, lim = p.rnBm ? 13 : p.age <= 23 ? 9 : 8;
    if (gain > lim) { const f = lim / gain; for (const k of Object.keys(p.r)) if (p.rnR0[k] != null && p.r[k] > p.rnR0[k]) p.r[k] = Math.round((p.rnR0[k] + (p.r[k] - p.rnR0[k]) * f) * 10) / 10; }
  }
}
export function growCap(S) {
  if (S.rn.growS !== S.season || S.rn.growDone === S.season) return; S.rn.growDone = S.season;
  capApply(S);
  const uid = S.userTeamId, booms = S.teams[uid].roster.map((id) => S.players[id]).filter((p) => p && p.rnBm && p.rnO0 != null && calcOvr(p) - p.rnO0 > 9).map((p) => p.name);
  growSnap(S, S.season + 1);   // 다음 한 해의 기준
  if (booms.length) addNews(S, `🚀 폭풍 성장: ${booms.slice(0, 3).join(', ')}`, 'good');
}

// ── ⑥ 포지션 전향 · 노쇠 · 은퇴 스타 코치 복귀 · 선수 연대기 ──
const story = (S, p, icon, text) => { if (!p) return; p.story = [...(p.story || []), { s: S.season, date: `${S.season}`, icon, text }].slice(-24); };
// 투수 ↔ 타자 전향: 2군에서 막힌 25세 이하 선수, 코치가 "다른 쪽 재능이 보여요"라고 편지 (한 오프시즌에 한 통, 자주는 아니게)
export function convOffer(S, mail) {
  if ((S.inbox || []).some((m) => m.kind === 'rn_conv' && !m.resolved) || Math.random() > 0.45) return;
  const t = S.teams[S.userTeamId], L = t.roster.map((id) => S.players[id]).filter((p) => p && p.age <= 25 && !p.foreign && !p.legend && !p.rnConv && calcOvr(p) < 62 && potOvr(p) < 78 && (p.level === 2 || calcOvr(p) < 55));
  const p = L.sort(() => Math.random() - 0.5)[0]; if (!p) return;
  const toP = p.type === 'B', pot = Math.round(clamp(potOvr(p) + (Math.random() < 0.3 ? 6 + Math.random() * 8 : -4 + Math.random() * 8), 50, 86));
  const coach = toP ? '투수코치' : '타격코치', lo = GX(pot - 6), hi = GX(pot + 4);
  p.rnConvPot = pot;
  mail({ from: p.id, fromName: coach, kind: 'rn_conv', subject: toP ? `${p.name}, 마운드에 세워 보면 어떨까요` : `${p.name}, 방망이를 잡혀 보면 어떨까요`, data: { pid: p.id, toP },
    body: toP ? `${p.name} 선수 어깨가 남달라요. 불펜에서 몇 개 던져 보게 했더니 공 끝이 살아 있어요. 지금 자리에선 막혀 있으니 투수로 바꿔 보면 어떨까요? 처음 1~2년은 고생할 거예요.` : `${p.name} 선수가 배팅 연습 때 치는 타구가 예사롭지 않아요. 마운드에선 막혀 있으니 타자로 바꿔 보면 어떨까요? 처음 1~2년은 고생할 거예요.`,
    choices: [{ label: toP ? '투수로 바꾼다' : '타자로 바꾼다', sub: `잠재력 ${lo}~${hi} · 처음엔 약해요` }, { label: '지금 자리에서 버텨 본다', sub: '그대로' }] });
}
export function convAnswer(S, m, idx) {
  const p = S.players[m.data?.pid]; if (!p) return '';
  if (idx !== 0) { p.rnConv = 'no'; return `${p.name} 선수는 지금 자리에서 더 해 보기로 했어요.`; }
  const toP = m.data.toP, now = Math.round(Math.max(35, calcOvr(p) - 10)), pot = p.rnConvPot || potOvr(p);
  const q = createPlayer({ type: toP ? 'P' : 'B', pos: toP ? (Math.random() < 0.5 ? 'RP' : 'SP') : ['1B', 'LF', 'RF', '3B'][Math.floor(Math.random() * 4)], age: p.age, ovr: now, pot });
  const from = p.type === 'P' ? '투수' : '타자';
  for (const k of ['type', 'pos', 'bats', 'throws', 'arch', 'archKo', 'r', 'cap', 'traits']) p[k] = q[k];
  if (toP) p.pitches = q.pitches; else delete p.pitches;
  p.rnConv = S.season; p.level = 2; p.morale = clamp((p.morale ?? 60) + 10, 0, 100);
  story(S, p, '🔄', `${from}에서 ${toP ? '투수' : '타자'}로 전향했어요`);
  return `${p.name} 선수가 ${toP ? '투수' : '타자'}로 새 출발해요. 2군에서 기초부터 다시 시작해요.`;
}
// 노쇠: 시즌이 끝나고 한 살 더 먹을 때, 33세 이상 주전이 작년보다 많이 떨어지면 코치가 알려줘요 (감독 보고서와 카드에)
export function agingNote(S) {
  const t = S.teams[S.userTeamId], out = [];
  for (const id of t.roster) {
    const p = S.players[id]; if (!p || p.age < 33) continue;
    const h = (p.history || []).slice(-2); if (h.length < 2 || h[0].o == null || h[1].o == null) continue;
    const d = Math.round(h[1].o - h[0].o); if (d > -3) continue;
    p.rnAge = { s: S.season, d }; out.push(p);
    story(S, p, '🍂', `나이가 들며 능력이 ${-d} 떨어졌어요`);
  }
  if (out.length) addNews(S, `🍂 노쇠: ${out.slice(0, 3).map((p) => `${p.name}(${p.age})`).join(', ')} 작년보다 눈에 띄게 떨어졌어요`, 'info');
  return out;
}
export const ageLine = (S, p) => (p.rnAge && p.rnAge.s >= S.season - 1 ? `노쇠 · 작년보다 ${-p.rnAge.d}` : p.age >= 34 ? '노장 · 은퇴가 가까워요' : '');
// 은퇴한 우리 팀 스타가 1~3년 쉬고 코치로 돌아오고 싶어해요
const ROLE = (e) => (e.type === 'P' ? 'pitchCoach' : Math.random() < 0.3 ? 'futuresMgr' : 'hitCoach');
const ROLE_KO = { pitchCoach: '투수코치', hitCoach: '타격코치', futuresMgr: '2군 감독' };
export function starCoach(S, mail) {
  if ((S.inbox || []).some((m) => m.kind === 'rn_coach' && !m.resolved)) return;
  const D = dex(S), ask = (S.rn.coachAsk = S.rn.coachAsk || {});
  const c = (S.retired || []).filter((r) => D[r.id] && !ask[r.id] && r.retiredSeason <= S.season - 1 && r.retiredSeason >= S.season - 3 && ((D[r.id].peak || 0) >= 80 || D[r.id].lg || D[r.id].ed.length >= 2));
  const r = c.sort((a, b) => (D[b.id].peak || 0) - (D[a.id].peak || 0))[0]; if (!r || Math.random() > 0.55) return;
  ask[r.id] = S.season; const e = D[r.id], role = ROLE(e), grade = e.lg || (e.peak || 0) >= 88 ? 'S' : (e.peak || 0) >= 83 ? 'A' : 'B';
  mail({ fromName: r.name, kind: 'rn_coach', subject: `${r.name}, 코치로 돌아오고 싶어요`, data: { id: r.id, role, grade, name: r.name, ret: r.retiredSeason },
    body: `${r.name}입니다. ${r.retiredSeason}년에 은퇴하고 ${S.season - r.retiredSeason}년 쉬어 보니 야구장이 그립더라고요. 제가 뛰던 우리 팀에서 ${ROLE_KO[role]}로 후배들을 키워 보고 싶어요. 모시면 지금 ${ROLE_KO[role]} 자리를 맡게 돼요.`,
    choices: [{ label: `${ROLE_KO[role]}로 모신다`, sub: `${grade}급 · 팬 +5%` }, { label: '마음만 받는다', sub: '언젠가 다시 연락이 올 수도' }] });
}
export function coachAnswer(S, m, idx) {
  const d = m.data || {}; if (idx !== 0) return `${d.name} 님께 고마운 마음만 전했어요.`;
  const t = S.teams[S.userTeamId], c = genStaff(d.role, d.grade, S.league || 'KBO');
  c.name = d.name; c.bg = `우리 구단 레전드 · ${d.ret} 은퇴`; c.age = 38 + Math.floor(Math.random() * 6); c.exPlayer = true; c.rnStar = 1;
  for (const k in c.stats) c.stats[k] = Math.min(99, c.stats[k] + 3);
  S.staffMarket = [c, ...(S.staffMarket || [])];
  const r = hireStaff(S, t, c.id);
  if (!r.ok) { S.staffMarket = S.staffMarket.filter((x) => x.id !== c.id); m.resolved = false; m.answer = null; return `${r.msg}. 계약금 ${formatMoney(staffSignOf(c))}이 모이면 다시 답해 주세요.`; }
  t.fans = Math.round(t.fans * 1.05);
  addNews(S, `🧢 레전드 ${d.name}, ${ROLE_KO[d.role]}로 친정 복귀`, 'good');
  return `${d.name} ${ROLE_KO[d.role]} 선임! 팬들이 반가워해요.`;
}
// 연대기: 우리 선수의 굵직한 순간을 카드 뒷면에 (엔진 이야기 + 새로 생긴 순간들)
export function chronOf(S, p) {
  const L = (p.story || []).slice(-6).map((x) => `${x.s} ${x.text}`);
  return L;
}
// 재활로 빨리 돌아온 선수는 복귀 뒤 몇 주 안에 다시 다칠 수 있어요 (30%) · 만성 부상은 카드에 남아요
export function rehabWeek(S) {
  const t = S.teams[S.userTeamId], wk = S.rn.weekNo || 0;
  for (const id of t.roster) {
    const p = S.players[id]; if (!p) continue;
    if (p.injury && p.injury.decided === 1 && !p.rnRehab) p.rnRehab = { n: p.injury.name, re: null };
    else if (!p.injury && p.rnRehab && p.rnRehab.re == null) p.rnRehab.re = Math.random() < 0.3 ? wk + 1 + Math.floor(Math.random() * 6) : -1;
    else if (!p.injury && p.rnRehab && p.rnRehab.re === wk) {
      const w = 3 + Math.floor(Math.random() * 4); p.injury = { name: `${p.rnRehab.n} 재발`, weeks: w, cause: 'relapse' };
      delete p.rnRehab;
      story(S, p, '🩹', `${p.injury.name}으로 다시 ${w}주 쉬었어요`);
      addNews(S, `🩹 ${p.name}, ${p.injury.name} · ${w}주 이탈`, 'bad');
    } else if (!p.injury && p.rnRehab && p.rnRehab.re === -1) delete p.rnRehab;
  }
}
export const injLine = (p) => ((p.chronic || []).length ? `만성 부상 · ${p.chronic.join('·')}` : '');

// ── ⑦ 시즌 중 재미: 올스타 · 신인왕 레이스 · 트레이드 마감 보강 요청 · 팬 이벤트 ──
const posKo2 = { SP: '선발 투수', RP: '불펜', C: '포수', '1B': '1루수', '2B': '2루수', '3B': '3루수', SS: '유격수', LF: '외야수', CF: '외야수', RF: '외야수', DH: '지명타자' };
const isRookie = (p) => (p.history || []).length === 0 && p.age <= 24;
const royVal = (p) => p.type === 'P' ? (p.cur?.pit ? p.cur.pit.so * 0.4 + p.cur.pit.w * 4 + p.cur.pit.sv * 2 + p.cur.pit.outs / 9 - p.cur.pit.er * 0.9 : 0) : (p.cur?.bat ? p.cur.bat.h + p.cur.bat.hr * 2.5 + p.cur.bat.rbi * 0.6 + p.cur.bat.sb * 0.6 : 0);
export function seasonFun(S, mail) {
  if (S.phase !== 'regular') return;
  const uid = S.userTeamId, t = S.teams[uid], wk = S.rn.weekNo || 0, F = (S.rn.fun = S.rn.fun?.s === S.season ? S.rn.fun : { s: S.season });
  // 올스타: 엔진이 뽑은 우리 올스타에게 특별판 카드 · 편지 · 팬 늘어요 (홈런더비 안내 소식은 이 게임에 없어서 빼요)
  if (S.allStar?.season === S.season && !F.as) {
    F.as = 1; S.news = (S.news || []).filter((n) => !/홈런더비에 우리 구단도 초대/.test(n.text || n.t || ''));
    const mine = (S.allStar.mine || []).map((id) => S.players[id]).filter(Boolean), mvp = S.players[S.allStar.mvp];
    for (const p of mine) { addEdition(S, p, 'allstar'); p.morale = clamp((p.morale ?? 60) + 6, 0, 100); }
    if (mine.length) t.fans = Math.round(t.fans * (1 + 0.015 * mine.length));
    mail({ fromName: 'KBO 올스타 사무국', kind: 'rn_info', subject: `${S.season} 올스타전: 우리 선수 ${mine.length}명`, body: mine.length ? `${mine.map((p) => p.name).join(', ')} 선수가 올스타로 뽑혔어요.${mvp && mvp.team === uid ? ` 그리고 ${mvp.name} 선수가 올스타 MVP예요!` : ''} 팬들 사이에서 우리 구단 이야기가 늘었어요.` : `올해는 우리 선수가 한 명도 못 뽑혔어요. 팬 투표에서 밀렸대요. 내년엔 스타를 키워 봐요.` });
  }
  // 신인왕 레이스: 시즌 3분의 1 지점과 3분의 2 지점에 기자단이 중간 순위를 알려줘요
  const all = Object.values(S.players).filter((p) => p.team && p.level === 1 && isRookie(p)), n = S.schedule?.length || 144, d = S.day || 0;
  for (const [k, at] of [['roy1', 0.33], ['roy2', 0.66]]) if (!F[k] && d >= n * at && all.length) {
    F[k] = 1; const top = all.map((p) => ({ p, v: royVal(p) })).sort((a, b) => b.v - a.v).slice(0, 3);
    const ours = top.find((x) => x.p.team === uid);
    mail({ fromName: '야구 기자단', kind: 'rn_info', subject: `신인왕 레이스 ${k === 'roy1' ? '첫' : '두 번째'} 중간 점검`, body: `지금 앞서가는 신인은 ${top.map((x, i) => `${i + 1}위 ${x.p.name}(${S.teams[x.p.team]?.short || ''}, ${posKo2[x.p.pos] || x.p.pos})`).join(', ')}예요.${ours ? ` 우리 ${ours.p.name} 선수가 후보에 있어요. 꾸준히 내보내면 신인왕을 노려볼 만해요.` : ' 우리 팀 신인은 아직 이름이 없어요.'}` });
  }
  // 트레이드 마감: 문이 열리는 주에 감독이 가장 약한 자리 보강을 부탁해요
  if (S.dl?.season === S.season && S.dl.opened && !F.dl) {
    F.dl = 1; const L = t.roster.map((id) => S.players[id]).filter((p) => p && p.level === 1);
    const grp = { SP: L.filter((p) => p.pos === 'SP'), RP: L.filter((p) => p.pos === 'RP'), C: L.filter((p) => p.pos === 'C'), IF: L.filter((p) => ['1B', '2B', '3B', 'SS'].includes(p.pos)), OF: L.filter((p) => ['LF', 'CF', 'RF'].includes(p.pos)) };
    const ko = { SP: '선발 투수', RP: '불펜', C: '포수', IF: '내야수', OF: '외야수' };
    const w = Object.entries(grp).filter(([, a]) => a.length).map(([k, a]) => [k, a.reduce((s, p) => s + calcOvr(p), 0) / a.length]).sort((a, b) => a[1] - b[1])[0];
    if (w) mail({ fromName: '감독실', kind: 'rn_info', subject: '트레이드 마감 전에 부탁이 있어요', body: `마감까지 일주일쯤 남았어요. 지금 우리 팀에서 제일 아쉬운 자리는 ${ko[w[0]]}예요 (1군 평균 ${Math.round(w[1])}). 들어오는 트레이드 제안 중에 ${ko[w[0]]}가 있으면 꼭 봐 주세요. 마감이 지나면 시즌 끝까지 선수를 못 데려와요.` });
  }
  // 팬 이벤트: 시즌 중 5~7주마다 마케팅팀이 행사를 제안해요
  if ((F.fanNext ?? 4) <= wk && !(S.inbox || []).some((m) => m.kind === 'rn_fan' && !m.resolved)) {
    F.fanNext = wk + 5 + Math.floor(Math.random() * 3);
    const star = t.roster.map((id) => S.players[id]).filter((p) => p && p.level === 1).sort((a, b) => calcOvr(b) - calcOvr(a))[0];
    const EV = [
      { k: 'sign', ko: `${star?.name || '주장'} 팬 사인회`, cost: 2000, sub: '2천만 · 팬 +3%' },
      { k: 'chimac', ko: '치맥 데이', cost: 5000, sub: '5천만 · 팬 +5%' },
      { k: 'kids', ko: '어린이 야구 교실', cost: 3000, sub: '3천만 · 팬 +4%' },
      { k: 'retro', ko: '옛 유니폼 데이', cost: 4000, sub: '4천만 · 팬 +3%' },
    ].sort(() => Math.random() - 0.5).slice(0, 2);
    mail({ fromName: '마케팅팀', kind: 'rn_fan', subject: '이번 홈 경기 주간, 팬 행사 하나 할까요?', data: { ev: EV, star: star?.id }, body: `팬들이 구장에 오는 재미를 늘려 볼까 해요. 두 가지를 준비했어요. 돈이 들지만 팬이 늘면 관중과 굿즈로 돌아와요. 치맥 데이와 옛 유니폼 데이는 매출이 조금 돌아오고, 사인회는 비가 오면 반쯤만 효과가 있어요.`, choices: [...EV.map((e) => ({ label: e.ko, sub: e.sub })), { label: '이번엔 쉬어요', sub: '돈 안 들어요' }] });
  }
}
export function fanAnswer(S, m, idx) {
  const t = S.teams[S.userTeamId], e = (m.data?.ev || [])[idx]; if (!e) return '이번엔 쉬어 가기로 했어요.';
  if (t.cash < e.cost) { m.resolved = false; m.answer = null; return '돈이 모자라요. 다른 걸 고르거나 쉬어 가요.'; }
  t.cash -= e.cost; t.ledger.expense += e.cost;
  const rain = e.k === 'sign' && Math.random() < 0.25, star = S.players[m.data?.star];
  const up = { sign: 0.03, chimac: 0.05, kids: 0.04, retro: 0.03 }[e.k] * (rain ? 0.5 : 1);
  t.fans = Math.round(t.fans * (1 + up));
  let back = 0;
  if (e.k === 'chimac') back = Math.round(e.cost * (0.6 + Math.random() * 0.6) / 100) * 100;
  if (e.k === 'retro') back = Math.round(e.cost * (0.5 + Math.random() * 0.9) / 100) * 100;
  if (back) { t.cash += back; t.ledger.income = (t.ledger.income || 0) + back; }
  if (e.k === 'kids' && t.region) t.region.trust = Math.min(100, (t.region.trust || 50) + 3);
  if (e.k === 'sign' && star) { star.morale = clamp((star.morale ?? 60) + (star.personality === 'timid' ? -3 : 5), 0, 100); }
  const backKo = back ? ` 매출로 ${formatMoney(back)}이 돌아왔어요.` : '';
  return rain ? `${e.ko}! 비가 와서 팬이 절반만 왔어요. 그래도 팬이 조금 늘었어요.` : `${e.ko} 대성공! 팬이 ${Math.round(up * 100)}% 늘었어요.${backKo}`;
}
