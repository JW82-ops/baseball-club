// 선수 하나하나가 다르게 — 이어 하는 게임(rn.js)에서만. 본 게임 엔진(js/engine)은 그대로 두고 여기서 더해요.
//   ① S급 희귀화: 드래프트 한 해 리그 전체 S급 잠재력 0~2명 (가끔 '황금 세대' 3~4명), S급 유망주 일부는 해외 직행
//   등급 눈금(카드·스카우트 리포트·드래프트 공통): SS 93+ · S+ 89+ · S 85+ · A 75+ · B 65+ · C 55+ · D
import { calcOvr, potOvr } from '../../js/engine/player.js';
import { addNews } from '../../js/engine/league.js';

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
  p.legend = x.k; p.nick = x.nick; resetSeasonStats(p);
  S.players[p.id] = p; t.roster.push(p.id); assignNumber(S, t, p);
  t.fans = Math.round(t.fans * 1.12); g.st = 'signed'; g.pid = p.id; S.rn.lgSigned = p.id;
  addNews(S, `🌟 전설이 왔다! '${x.nick}' ${x.name} 입단`, 'big');
  return `'${x.nick}' ${jo(x.name, '이', '가')} 우리 유니폼을 입어요! 팬이 크게 늘었어요.`;
}
