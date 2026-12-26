// 오래 해도 긴장이 남게 — 이어 하는 게임(rn.js)에서만 써요. 본 게임 엔진(js/engine)은 그대로 두고, 엔진에 있는데 화면에 안 보이던 것을 살리고
// 엔진에 없는 것(다른 구단 따라오기·선수 해외 진출·시설 유지비)을 여기서 더해요.
//   1. 다른 구단이 따라와요: 우리 팀이 강하고 많이 이길수록 다른 구단도 그만큼 투자해서 주전들이 강해져요 (오프시즌마다)
//   2. 이사회 목표: 엔진 이사회(front.js board) 목표·만족도·지원금을 시즌 시작·중간·끝 편지로 (못 채우면 지원금 줄고 위기)
//   3. 해외 진출: 스타 선수가 일본·미국 진출을 부탁하면 보낼지(이적료) 붙잡을지(기분) 정하고, 몇 년 뒤 복귀 영입 · 우승하면 구단째 일본 리그로
//   4. 시설 유지비: 시즌이 끝나면 지은 시설 단계만큼 유지비가 나가요 (최첨단 6단계는 크게)
//   5. 명예의 전당·영구결번: 엔진 후보(hof.js)를 편지로 물어보고 헌액·영구결번
//   7. 매주 돌발 사건: 엔진 주간 사건(events.js) 13가지를 편지로 (답은 엔진 그대로)
// 편지 종류는 모두 'rn_' 로 시작하고, 답은 rn.js letterAnswer → answer() 로 와요.
import { pushMail, weekAbs } from '../../js/engine/mail.js';
import { resolveEvent } from '../../js/engine/events.js';
import * as FN from './fun.js';
import { induct, passHof, assignNumber } from '../../js/engine/hof.js';
import { calcOvr, resetSeasonStats, createPlayer } from '../../js/engine/player.js';
import * as TL from './talent.js';
import * as KB from './kbo.js';
import { addMoodEvent } from '../../js/engine/mood.js';
import { addNews } from '../../js/engine/league.js';
import { goalProgress, satLabel } from '../../js/engine/front.js';
import { LEAGUES } from '../../js/data/club.js';
import { NPB_TEAMS, MLB_TEAMS } from '../../js/data/teams.js';
import { formatMoney } from '../../js/core/util.js';

export const LR_KINDS = ['rn_arc', 'rn_ev', 'rn_hof', 'rn_post', 'rn_back', 'rn_promo', 'rn_info', 'rn_legend', 'rn_atm', 'rn_conv', 'rn_coach', 'rn_fan', ...KB.KB_KINDS];
const won = (n) => formatMoney(Math.round(n));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const R = () => Math.random();
export const lr = (S) => (S.rn.lr = S.rn.lr || { esc: [], abroad: [], asked: {}, ev: null, seen: {} });
const U = (S) => S.teams[S.userTeamId];
const mail = (S, m) => pushMail(S, { fromName: '구단 프런트', ...m });
const josa = (w, a, b) => { const c = String(w || '').charCodeAt(String(w || '').length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 ? a : b; };

// ── 7. 주간 사건: 엔진이 고른 사건(state.pendingEvent)을 구단주 책상 편지로 ──
export function bridgeEvent(S) {
  const ev = S.pendingEvent, L = lr(S), now = weekAbs(S), busy = L.evAt != null && now - L.evAt < 2 && now >= L.evAt;
  if (!busy && !(ev && L.ev === `${S.season}:${ev.id}:${ev.pid || ''}:${ev.title}`)) { try { if (FN.arcSlot(S)) { L.evAt = now; return; } } catch (e) { console.warn('arc', e); } }   // 이어지는 이야기가 이 자리를 쓰면 이번엔 사건 편지 없이
  if (!ev) { L.ev = null; return; }
  const key = `${S.season}:${ev.id}:${ev.pid || ''}:${ev.title}`; if (L.ev === key) return;
  if (busy) return;   // 사건 편지는 2주에 하나쯤 (그동안 엔진은 새 사건을 안 골라요)
  L.ev = key; L.evAt = now;
  const p = ev.pid && S.players[ev.pid];
  mail(S, { from: p && p.team === S.userTeamId ? p.id : null, fromName: p ? undefined : '구단 프런트', kind: 'rn_ev', subject: ev.title, body: ev.desc, choices: ev.choices.map((c) => ({ label: c.label, sub: c.sub || '' })), data: { key } });
}

// ── 편지 답 (rn.js letterAnswer에서 'rn_' 편지만 이리로) ──
export function answer(S, m, idx, ctx) {
  m.resolved = true; m.read = true; m.answer = idx;
  const L = lr(S), t = U(S), d = m.data || {};
  if (m.kind === 'rn_info') return '';
  if (m.kind === 'rn_arc') return FN.arcAnswer(S, m, idx);
  if (m.kind === 'rn_ev') {
    if (!S.pendingEvent || L.ev !== d.key) return '이미 지나간 일이라 그대로 넘어갔어요.';
    L.ev = null; return resolveEvent(S, idx) || '';
  }
  if (m.kind === 'rn_hof') {
    if (idx === 2) { passHof(S, d.id); return '이번에는 헌액하지 않았어요.'; }
    const e = induct(S, d.id, idx === 0); if (!e) return '';
    t.fans += idx === 0 ? 2500 : 1200;
    addNews(S, `🏛️ ${e.name} 명예의 전당 헌액${idx === 0 && e.num != null ? ` · 등번호 ${e.num}번 영구결번` : ''}`, 'big');
    L.hofShow = { name: e.name, pid: e.id, num: idx === 0 ? e.num : null, season: S.season };
    return idx === 0 && e.num != null ? `${e.name}의 ${e.num}번은 이제 아무도 달 수 없어요. 구단 역사관에 걸렸어요.` : `${e.name}${josa(e.name, '이', '가')} 명예의 전당에 올랐어요.`;
  }
  if (m.kind === 'rn_atm') return TL.atmAnswer(S, m, idx);
  if (m.kind === 'rn_conv') return TL.convAnswer(S, m, idx);
  if (m.kind === 'rn_coach') return TL.coachAnswer(S, m, idx);
  if (m.kind === 'rn_fan') return TL.fanAnswer(S, m, idx);
  if (m.kind === 'rn_mil') return KB.milAnswer(S, m, idx);
  if (m.kind === 'rn_win') return KB.winAnswer(S, m, idx);
  if (m.kind === 'rn_acad') return KB.acadAnswer(S, m, idx);
  if (m.kind === 'rn_acadg') return KB.acadGAnswer(S, m, idx, assignNumber, resetSeasonStats);
  if (m.kind === 'rn_press') return KB.pressAnswer(S, m, idx);
  if (m.kind === 'rn_life2') return KB.life2Answer(S, m, idx);
  if (m.kind === 'rn_chal') return KB.chalAnswer(S, m, idx);
  if (m.kind === 'rn_legend') return TL.legendAnswer(S, m, idx, ctx, createPlayer, assignNumber, resetSeasonStats);
  if (m.kind === 'rn_post') return postAnswer(S, m, idx, ctx);
  if (m.kind === 'rn_back') return backAnswer(S, m, idx, ctx);
  if (m.kind === 'rn_promo') {
    if (idx === 0 && S.promotionOffer) { S.pendingPromotion = S.promotionOffer; const lg = LEAGUES[S.pendingPromotion]; addNews(S, `${lg.flag} ${t.name}, ${lg.ko} 진출 결정!`, 'big'); return `다음 시즌부터 ${lg.ko}에서 뛰어요. 상대가 훨씬 강하지만 관중과 수입도 커져요. 캠프가 끝나면 새 리그예요.`; }
    S.pendingPromotion = null; return '한국에 남기로 했어요. 내년에 또 우승하면 다시 제의가 와요.';
  }
  return '';
}
// 2주 안에 답이 없으면 (엔진 자동 처리보다 먼저) 마지막 답으로
export function expire(S, ctx) {
  const now = weekAbs(S);
  for (const m of S.inbox || []) {
    if (!LR_KINDS.includes(m.kind)) continue;
    if (!m.resolved && now - m.week >= 2 && (m.choices || []).length) { answer(S, m, m.choices.length - 1, ctx); m.auto = true; }
  }
  // 엔진이 먼저 처리해 버린 사건 편지 (예전 저장 등): 사건도 같이 풀어 줘요
  const L = lr(S); if (S.pendingEvent && L.ev && (S.inbox || []).some((m) => m.kind === 'rn_ev' && m.data?.key === L.ev && m.resolved && m.answer == null)) { resolveEvent(S, (S.pendingEvent.choices || [1]).length - 1); L.ev = null; }
}

// ── 1. 다른 구단이 따라와요 ──
const topAvg = (S, tid, n = 15) => { const a = (S.teams[tid]?.roster || []).map((id) => S.players[id]).filter(Boolean).map(calcOvr).sort((x, y) => y - x).slice(0, n); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 50; };
export function catchUp(S) {
  const L = lr(S), uid = S.userTeamId, last = L.last || {}, diff = S.rn.diff || 'normal';
  const k = { easy: 0.55, normal: 1, hard: 1.3 }[diff] || 1, margin = { easy: 4, normal: 2, hard: 0 }[diff] ?? 2;
  const u = topAvg(S, uid), out = [];
  for (const tid of S.teamOrder) {
    if (tid === uid) continue;
    const a = topAvg(S, tid), rival = S.teams[tid].rivalId === uid || U(S).rivalId === tid;
    // 우리가 많이 이길수록(지난 시즌 승률) 다들 이를 갈고, 우리보다 약한 구단일수록 더 크게 투자해요
    const wp = last.wp ?? 0.5, push = (wp - 0.5 - margin * 0.01) * 34 + (last.champ ? 1.2 : 0) + clamp((u - a) * 0.25, -1, 2);
    // 우리가 너무 앞서면(승률 .620 넘게) 따라오는 힘도 더 커져요 — 6년차쯤 110승씩 하며 싱거워지던 것 막기 (12/25)
    const top = 4.5 + Math.max(0, wp - 0.62) * 25 + (last.champ && L.prevChamp ? 1 : 0);
    const d = clamp(push * k * (rival ? 1.25 : 1) + (R() - 0.5) * 0.8, 0, top);
    if (d < 0.6) continue;
    const ps = S.teams[tid].roster.map((id) => S.players[id]).filter((p) => p && !p.amateur).sort((x, y) => calcOvr(y) - calcOvr(x)).slice(0, 12);
    for (const p of ps) for (const key of Object.keys(p.r || {})) {
      const inc = d * (0.55 + R() * 0.8); p.r[key] = Math.min(99, Math.round((p.r[key] + inc) * 10) / 10);
      if (p.cap && p.cap[key] != null) p.cap[key] = Math.max(p.cap[key], p.r[key]);
    }
    out.push({ tid, d: Math.round(d * 10) / 10, name: S.teams[tid].name, short: S.teams[tid].short });
  }
  L.prevChamp = !!last.champ;
  out.sort((x, y) => y.d - x.d);
  L.esc = [...(L.esc || []), { s: S.season, u: Math.round(u * 10) / 10, teams: out.slice(0, 5) }].slice(-8);
  if (out.length) {
    const top = out.slice(0, 3), how = ['새 훈련 센터를 열었어요', '외국인 스카우트를 늘렸어요', '전력분석팀을 크게 키웠어요', '코치진을 통째로 바꿨어요', '2군 시설에 큰돈을 넣었어요'];
    mail(S, { fromName: '야구 기자단', kind: 'rn_info', subject: '다른 구단들이 이를 갈고 있어요', body: `${U(S).short} 구단이 강해지자 다른 구단도 지갑을 열었어요. ${top.map((x, i) => `${x.short}는 ${how[(i + S.season) % how.length]}`).join(', ')}. 올해는 주전들이 눈에 띄게 강해졌다는 평가예요.`, data: { esc: top } });
    addNews(S, `📈 ${top.map((x) => x.short).join('·')} 전력 보강 — 다른 구단도 따라와요`, 'info');
  }
  return out;
}

// ── 4. 시설 유지비 (지은 단계만큼, 최첨단은 크게) ──
// 장소별 단계 공사비 (places.js levels 와 같은 값 + 6단계 최첨단). 6단계 값은 places.js 에서도 이 표를 써요.
export const FAC_COST = { office: [0, 10000, 30000, 80000, 200000, 440000], money: [0, 8000, 25000, 70000, 180000, 400000], front: [0, 7000, 22000, 60000, 150000, 330000], stadium: [0, 30000, 80000, 180000, 400000, 900000], clubhouse: [0, 20000, 60000, 140000, 300000, 660000], train: [0, 6000, 18000, 50000, 130000, 290000], futures: [0, 20000, 50000, 120000, 260000, 570000], draft: [0, 5000, 16000, 45000, 120000, 260000], fa: [0, 6000, 20000, 55000, 140000, 310000] };
export function upkeepOf(facLv, htOn = () => false) { let sum = 0; for (const [k, costs] of Object.entries(FAC_COST)) { const lv = facLv(k) || 1; if (lv > 1) sum += costs.slice(1, lv).reduce((a, b) => a + b, 0) * 0.05; if (htOn(k)) sum += costs[5] * 0.12; } return Math.round(sum / 100) * 100; }
// 정규시즌 매주 조금씩 나가요 (시즌 끝에 한꺼번에 빼면 감독도 못 뽑을 만큼 돈이 바닥날 수 있어서)
export const UPKEEP_WEEKS = 24;
export function upkeepWeek(S, ctx) {
  if (S.phase !== 'regular' || !ctx.facLv) return 0;
  const sum = Math.round(upkeepOf(ctx.facLv, ctx.htOn) / UPKEEP_WEEKS / 10) * 10; if (sum <= 0) return 0;
  const t = U(S), L = lr(S); t.cash -= sum; t.ledger = t.ledger || {}; t.ledger.expense = (t.ledger.expense || 0) + sum; t.ledger.upkeep = (t.ledger.upkeep || 0) + sum;
  if ((L.upkeep?.s) !== S.season) L.upkeep = { s: S.season, sum: 0 }; L.upkeep.sum += sum;
  return sum;
}

// ── 시즌 끝 (오프시즌 시작 직전, 아직 지난 시즌 성적이 남아 있을 때) ──
export function seasonEnd(S, ctx) {
  const L = lr(S); if (L.endDone === S.season) return; L.endDone = S.season;
  const t = U(S), n = t.w + t.l, champ = S.post?.champion === S.userTeamId;
  const rows = ctx.standings ? ctx.standings() : [], rank = rows.find((x) => x.id === S.userTeamId)?.rank || null;
  L.last = { s: S.season, w: t.w, l: t.l, wp: n ? t.w / n : 0.5, champ, rank };
  if (champ) L.titles = [...(L.titles || []), { s: S.season, league: S.league || 'KBO' }];
  try { L.fun = { s: S.season, cup: FN.rivalCup(S) }; FN.legacySeason(S); L.fun.ach = FN.achNew(S, ctx); } catch (e) { console.warn('fun', e); }
  L.last.profit = (t.ledger?.income || 0) - (t.ledger?.expense || 0);
  judgeExtra(S, rank);
  L.pendingUpkeep = L.upkeep?.s === S.season ? L.upkeep.sum : 0;
  try { TL.growCap(S); } catch (e) { console.warn('grow', e); }   // 한 시즌 성장 폭 한도
  try { TL.dexSeason(S); } catch (e) { console.warn('dex', e); }   // 카드 도감: 상·대기록 특별판
}

// ── 오프시즌 시작 뒤 (은퇴·계약 정리가 끝난 다음) ──
export function offseasonStart(S, ctx) {
  const L = lr(S); if (L.offDone === S.season) return; L.offDone = S.season;
  const t = U(S), b = S.board;
  try { TL.wantNego(S, L); } catch (e) { console.warn('want', e); }   // 선수 성향에 따라 재계약 마음이 달라요
  // 2. 이사회 시즌 평가
  if (b && b.history?.length) {
    const h = b.history[b.history.length - 1], [lab] = satLabel(b.sat);
    const lines = (b.goals || []).map((g) => `${g.done ? '○' : '×'} ${g.ko}`).join(' · ');
    const up = L.pendingUpkeep ? ` 올해 시설 유지비로 모두 ${won(L.pendingUpkeep)}이 나갔어요.` : '';
    mail(S, { fromName: '모기업 이사회', kind: 'rn_info', subject: `${S.season} 시즌 이사회 평가: ${lab}`, body: `목표 ${h.ok}/${(b.goals || []).length}개를 채웠어요 (${lines}). 이사회 만족도는 ${b.sat}점, 내년 지원금은 ${won(b.support || 0)}이에요.${b.sat < 30 ? ' 이사회가 크게 실망했어요. 내년에도 목표를 못 채우면 지원금이 반으로 줄고 구단 매각 이야기까지 나올 수 있어요.' : ''}${up}` });
  }
  // 돈이 바닥나면 감독·코치를 못 뽑아 시즌을 못 열어요 → 모기업이 급히 메워 주지만 이사회 신뢰가 크게 깎여요
  if (t.cash < 30000) {
    const amt = Math.round((50000 - t.cash) / 1000) * 1000; t.cash += amt; t.ledger = t.ledger || {}; t.ledger.income = (t.ledger.income || 0) + amt;
    L.bailouts = (L.bailouts || 0) + 1; if (b) b.sat = clamp(b.sat - 18, 0, 100);
    mail(S, { fromName: '모기업 이사회', kind: 'rn_info', subject: '모기업이 급히 돈을 메워 줬어요', body: `구단 통장이 바닥나서 모기업이 ${won(amt)}을 급히 넣어 줬어요. 이사회 신뢰가 크게 떨어졌어요${b ? ` (만족도 ${b.sat}점)` : ''}. 시설 유지비와 연봉을 살펴 주세요.` });
  }
  // 1. 다른 구단 따라오기
  catchUp(S);
  // 5. 명예의 전당 후보
  for (const e of S.hofCandidates || []) {
    if (L.seen['hof' + e.id]) continue; L.seen['hof' + e.id] = 1;
    const car = e.car?.pit?.w ? `통산 ${e.car.pit.w}승${e.car.pit.sv ? ' ' + e.car.pit.sv + '세이브' : ''}` : e.car?.bat ? `통산 ${e.car.bat.h || 0}안타 ${e.car.bat.hr || 0}홈런` : '';
    mail(S, { fromName: '구단 역사위원회', kind: 'rn_hof', subject: `${e.name}, 명예의 전당에 올릴까요?`, body: `${e.name}${josa(e.name, '이', '가')} 은퇴했어요. 우리 팀에서 ${e.userSeasons || 0}시즌을 뛰었어요${car ? ` (${car})` : ''}. 명예의 전당에 올리고 등번호 ${e.num ?? '-'}번을 영구결번할 수 있어요.`, choices: [{ label: `헌액 + ${e.num ?? ''}번 영구결번`, sub: '팬이 크게 늘어요' }, { label: '헌액만', sub: '번호는 계속 써요' }, { label: '이번엔 넘기기', sub: '후보에서 빠져요' }], data: { id: e.id } });
  }
  // 전설 선수 소문·조건·협상
  try { TL.legendTick(S, ctx, (x) => mail(S, x), L); } catch (e) { console.warn('legend', e); }
  try { TL.agingNote(S); TL.convOffer(S, (x) => mail(S, x)); TL.starCoach(S, (x) => mail(S, x)); } catch (e) { console.warn('talent6', e); }   // 노쇠·전향·레전드 코치
  try { KB.offStart(S, (x) => mail(S, x)); } catch (e) { console.warn('kbo', e); }   // 군 입대·국가대표·윈터리그·아카데미·새 도전
  // 3. 해외 진출 부탁 · 복귀
  askPosting(S);
  backOffers(S);
  // 3. 구단째 일본·미국 리그로
  if (S.promotionOffer && !S.pendingPromotion && !L.seen['promo' + S.season]) {
    L.seen['promo' + S.season] = 1; const to = LEAGUES[S.promotionOffer], from = LEAGUES[S.league || 'KBO'];
    mail(S, { fromName: `${to.ko} 사무국`, kind: 'rn_promo', subject: `${to.flag} ${to.ko} 진출 제의`, body: `우승을 축하드려요. ${t.name}${josa(t.name, '을', '를')} 다음 시즌 ${to.ko}에 초대하고 싶어요. 상대 구단이 훨씬 강하지만 관중은 ${(to.fanMult / from.fanMult).toFixed(1)}배, 표값은 ${(to.ticketMult / from.ticketMult).toFixed(1)}배예요. 다른 구단은 모두 새 리그 구단으로 바뀌어요.`, choices: [{ label: `${to.ko} 진출`, sub: '새 리그에서 처음부터 다시 도전' }, { label: '한국에 남기', sub: '내년에 또 우승하면 다시 제의가 와요' }] });
  }
}

// ── 3. 선수 해외 진출 ──
const postFee = (o, age) => Math.round(Math.pow(Math.max(0, o - 62), 1.7) * 2000 * (age <= 28 ? 1.15 : 1) / 1000) * 1000;
function askPosting(S) {
  const L = lr(S), t = U(S);
  if ((S.league || 'KBO') === 'MLB') return;
  const cands = t.roster.map((id) => S.players[id]).filter((p) => p && !p.foreign && !p.amateur && p.age >= 24 && p.age <= 32 && (p.service || 0) >= 5 && calcOvr(p) >= 74 && !(L.asked[p.id] && S.season - L.asked[p.id].s < 2 && !L.asked[p.id].again))
    .sort((a, b) => calcOvr(b) - calcOvr(a));
  const again = cands.find((p) => L.asked[p.id]?.again);
  const p = again || (cands[0] && R() < 0.55 ? cands[0] : null); if (!p) return;
  const o = calcOvr(p), fee = postFee(o, p.age), mlb = o >= 82 || (S.league === 'NPB'), lg = mlb ? 'MLB' : 'NPB', pool = mlb ? MLB_TEAMS : NPB_TEAMS, dest = pool[(o + p.age + S.season) % pool.length];
  L.asked[p.id] = { s: S.season, again: false, dest: dest.name, lg, fee };
  mail(S, { from: p.id, kind: 'rn_post', subject: again ? '이번에는 꼭 가고 싶어요' : `${LEAGUES[lg].ko}에서 뛰어 보고 싶어요`, body: again ? `작년에 1년만 더 뛰겠다고 약속드렸죠. ${dest.name}에서 다시 연락이 왔어요. 이번에 못 가면 정말 힘들 것 같아요.` : `${p.name}입니다. ${dest.name}에서 저를 원한다는 연락을 받았어요. 꿈이었던 무대라서 구단주님께 꼭 허락을 받고 싶어요. 보내 주시면 이적료 ${won(fee)}을 구단이 받아요.`,
    choices: [{ label: '보내 준다', sub: `이적료 ${won(fee)}` }, ...(again ? [] : [{ label: '1년만 더 뛰어 줘', sub: '내년에 다시 물어봐요' }]), { label: '보낼 수 없다', sub: '크게 실망해요' }], data: { pid: p.id, fee, dest: dest.name, lg, again: !!again } });
}
function postAnswer(S, m, idx, ctx) {
  const L = lr(S), t = U(S), d = m.data, p = S.players[d.pid];
  if (!p || p.team !== S.userTeamId) return '이미 팀을 떠난 선수예요.';
  const n = m.choices.length;
  if (idx === 0) {
    t.roster = t.roster.filter((x) => x !== p.id);
    t.cash += d.fee; t.ledger = t.ledger || {}; t.ledger.income = (t.ledger.income || 0) + d.fee;
    t.fans = Math.round(t.fans * 1.03);
    const yrs = 2 + Math.floor(R() * 3);
    delete S.players[p.id]; p.team = null; p.level = 1;
    ctx.fixLineup?.();
    L.abroad = [...(L.abroad || []), { p, dest: d.dest, lg: d.lg, left: S.season, back: S.season + yrs, fee: d.fee }];
    addNews(S, `✈️ ${p.name}, ${d.dest} 이적 (${LEAGUES[d.lg].ko}) · 이적료 ${won(d.fee)}`, 'big');
    return `${p.name}${josa(p.name, '이', '가')} ${d.dest}로 떠났어요. 이적료 ${won(d.fee)}이 들어왔고, 팬들이 응원해요. 몇 년 뒤 돌아올 수도 있어요.`;
  }
  if (idx === 1 && n === 3) { addMoodEvent(p, '해외 진출 1년 미룸', -8, 8); L.asked[p.id] = { ...L.asked[p.id], again: true }; return `${p.name}${josa(p.name, '이', '가')} 1년 더 뛰기로 했어요. 아쉬운 눈치예요. 내년에 다시 이야기해요.`; }
  addMoodEvent(p, '해외 진출 거절', d.again ? -24 : -16, 12); p.loyalty = clamp((p.loyalty ?? 40) - (d.again ? 25 : 15), 0, 100);
  L.asked[p.id] = { ...L.asked[p.id], again: false };
  return `${p.name}${josa(p.name, '은', '는')} 크게 실망했어요. 한동안 마음을 잡기 어려울 거예요.`;
}
function backOffers(S) {
  const L = lr(S);
  for (const a of L.abroad || []) {
    if (a.offered || S.season < a.back) continue; a.offered = S.season;
    const p = a.p, yrs = S.season - a.left;
    // 해외에서 보낸 해만큼 나이 들고, 전성기면 조금 더 늘어서 와요
    p.age += yrs; for (const k of Object.keys(p.r || {})) { const g = p.age <= 30 ? 0.6 + R() * 1.6 : p.age <= 33 ? -0.4 + R() : -1.5 - R(); p.r[k] = clamp(Math.round((p.r[k] + g * yrs * 0.5) * 10) / 10, 20, 99); }
    const sal = Math.round(Math.max(30000, calcOvr(p) * 1600) / 1000) * 1000; a.sal = sal;
    mail(S, { from: p.id, fromName: p.name, kind: 'rn_back', subject: `${p.name}, 돌아오고 싶어요`, body: `${a.dest}에서 ${yrs}년을 뛰고 돌아오려고 해요. 처음 프로를 시작한 우리 팀에서 다시 뛰고 싶대요. 연봉 ${won(sal)}, 2년 계약을 원해요. 안 데려오면 다른 구단이 데려가요.`, choices: [{ label: '다시 데려온다', sub: `연봉 ${won(sal)} · 2년` }, { label: '양보한다', sub: '다른 구단으로 가요' }], data: { pid: p.id } });
  }
}
function backAnswer(S, m, idx, ctx) {
  const L = lr(S), t = U(S), i = (L.abroad || []).findIndex((a) => a.p.id === m.data.pid); if (i < 0) return '';
  const a = L.abroad[i], p = a.p;
  if (idx === 0 && ctx.roomLeft && ctx.roomLeft() <= 0) { m.resolved = false; m.answer = null; return '구단 정원(65명)이 꽉 찼어요. 한 명을 정리하고 다시 답해 주세요.'; }
  L.abroad.splice(i, 1);
  resetSeasonStats(p); p.injury = null; p.contract = { years: 2, type: 'multi' }; p.morale = 85;
  if (idx === 0) {
    p.team = t.id; p.level = 1; p.salary = a.sal; S.players[p.id] = p; t.roster.push(p.id); assignNumber(S, t, p);
    t.fans = Math.round(t.fans * 1.05); addNews(S, `🏠 ${p.name} ${a.dest}에서 복귀! 친정팀으로`, 'big');
    return `${p.name}${josa(p.name, '이', '가')} 돌아왔어요! 팬들이 들썩여요.`;
  }
  const others = S.teamOrder.filter((x) => x !== S.userTeamId), tid = (t.rivalId && others.includes(t.rivalId) && R() < 0.5) ? t.rivalId : others[Math.floor(R() * others.length)], o = S.teams[tid];
  p.team = tid; p.level = 1; p.salary = a.sal; S.players[p.id] = p; o.roster.push(p.id); assignNumber(S, o, p);
  addNews(S, `🏠 ${p.name} 복귀, ${o.short}${josa(o.short, '과', '와')} 계약`, 'info');
  return `${p.name}${josa(p.name, '은', '는')} ${o.name}${josa(o.name, '과', '와')} 계약했어요.`;
}

// ── 2. 새 시즌 시작: 이사회 목표 · 지원금 편지 (엔진 startBoardSeason 바로 뒤) ──
export function seasonStart(S) {
  try { if (!(S.rn.growS >= S.season)) TL.growSnap(S); else TL.growSnap(S, S.season, true); } catch (e) {}
  try { const K = KB.kb(S); if (K.ss !== S.season) { K.ss = S.season; KB.seasonStart(S, (x) => mail(S, x)); } } catch (e) { console.warn('kbo', e); }   // 전역·국가대표·윈터리그 결과
  const L = lr(S), b = S.board; if (!b || L.startDone === S.season) return; L.startDone = S.season;
  addExtra(S);
  const [lab] = satLabel(b.sat), sup = U(S).ledger?.support || 0;
  mail(S, { fromName: '모기업 이사회', kind: 'rn_info', subject: `${S.season} 시즌 이사회 목표`, body: `올해 목표는 ${(b.goals || []).map((g) => g.ko).join(', ')}예요. 지원금 ${won(sup)}을 보냈어요. 이사회 만족도는 ${b.sat}점(${lab})이에요. 목표를 채우면 만족도와 내년 지원금이 오르고, 못 채우면 줄어요.` });
  if (L.hofShow && L.hofShow.season < S.season) L.hofShow = null;
}
// 2. 이사회 기대치: 창단 3년째부터, 잘할수록 목표가 높아져요 (엔진 목표 3개에 하나 더)
function addExtra(S) {
  const L = lr(S), b = S.board, last = L.last; if (!b || !last || b.first || S.season - (S.rn.firstSeason ?? S.season) < 2) return;
  if (b.goals.some((g) => g.rn)) return;
  const lgM = LEAGUES[S.league || 'KBO'].ticketMult || 1;
  if (last.champ) b.goals.push({ id: 'rn_rank', rn: true, need: 1, ko: '정규시즌 1위 (우승 팀다운 성적)', done: null });
  else if (last.wp >= 0.55) b.goals.push({ id: 'rn_rank', rn: true, need: 2, ko: '정규시즌 2위 이내', done: null });
  else { const need = Math.max(Math.round(100000 * lgM), Math.round((last.profit || 0) * 1.1 / 10000) * 10000); b.goals.push({ id: 'rn_profit', rn: true, need, ko: `시즌 흑자 ${won(need)} 이상`, done: null }); }
}
// 엔진 이사회 평가(시즌 끝)는 처음 보는 목표를 '못 함'(-9)으로 쳐요 → 해냈으면 바로잡아요 (+21 = -9 취소 +12)
function judgeExtra(S, rank) {
  const b = S.board, t = U(S); if (!b) return;
  if (S.rn.ht?.office && b.history?.length && b.history[b.history.length - 1].s === S.season) { b.sat = clamp(b.sat + 4, 5, 100); b.history[b.history.length - 1].sat = b.sat; }   // 스마트 사옥 타워
  for (const g of b.goals || []) {
    if (!g.rn || g.judged) continue; g.judged = true;
    const ok = g.id === 'rn_rank' ? (rank != null && rank <= g.need) : g.id === 'rn_profit' ? ((t.ledger?.income || 0) - (t.ledger?.expense || 0)) >= g.need : false;
    g.done = ok;
    if (ok && b.history?.length && b.history[b.history.length - 1].s === S.season) {
      b.sat = clamp(b.sat + 21, 5, 100); const h = b.history[b.history.length - 1]; h.sat = b.sat; h.ok += 1;
      b.support = Math.round(120000 * (LEAGUES[S.league || 'KBO'].ticketMult || 1) * (0.45 + b.sat / 100) / 1000) * 1000;
    }
  }
}
export function extraProgress(S, g) {
  const t = U(S);
  if (g.id === 'rn_profit') { const v = (t.ledger?.income || 0) - (t.ledger?.expense || 0); return `${v >= 0 ? '+' : ''}${Math.round(v / 10000)}억`; }
  return '';
}
// 시즌 중간(12주차): 이사회 중간 점검 한 번
export function midSeason(S) {
  const L = lr(S), b = S.board; if (!b || S.phase !== 'regular' || (S.rn.weekNo || 0) !== 12 || L.midDone === S.season) return; L.midDone = S.season;
  const lines = (b.goals || []).map((g) => `${g.ko} (지금 ${(g.rn ? extraProgress(S, g) : goalProgress(S, g)) || '-'})`).join(', ');
  mail(S, { fromName: '모기업 이사회', kind: 'rn_info', subject: '이사회 중간 점검', body: `시즌 절반쯤 왔어요. ${lines}. 남은 시즌도 지켜보고 있어요.` });
}

// 사무실 벽 이사회 종이에 쓸 내용
export function boardView(S) {
  const b = S.board; if (!b) return null; const [lab] = satLabel(b.sat);
  return { sat: b.sat, lab, goals: (b.goals || []).map((g) => ({ ko: g.ko, now: (g.rn ? extraProgress(S, g) : goalProgress(S, g)) || '', done: g.done })), support: b.support || 0, crisis: S.crisis?.kind === 'board' };
}
// 구단 역사관에 쓸 내용
export function historyView(S) {
  const t = U(S), L = lr(S);
  return {
    titles: (L.titles || []).map((x) => ({ s: x.s, ko: LEAGUES[x.league || 'KBO']?.series || '한국시리즈' })),
    nums: (t.retiredNums || []).map((r) => ({ num: r.num, name: r.name, s: r.season })),
    hof: (S.hof || []).filter((e) => e.wasUser).slice(-8).map((e) => ({ name: e.name, id: e.id, num: e.num, pos: e.pos, s: e.inducted, seasons: e.userSeasons || 0 })),
    abroad: (L.abroad || []).map((a) => ({ name: a.p.name, dest: a.dest, back: a.back })),
    league: LEAGUES[S.league || 'KBO']?.ko || 'KBO 리그',
  };
}

// 꿈형 선수가 재계약을 거절하고 떠나면: 국내 FA 시장이 아니라 해외로 가요 (몇 년 뒤 돌아올 수도)
export function dreamAbroad(S) {
  const L = lr(S), out = [];
  for (const it of S.nego?.items || []) {
    if (!it.rnNo || !/큰 무대/.test(it.rnNo)) continue;
    const p = S.players[it.pid]; if (!p || p.team === S.userTeamId) continue;
    if (S.faPool) S.faPool = S.faPool.filter((id) => id !== p.id);
    const lg = calcOvr(p) >= 80 ? 'MLB' : 'NPB', pool = lg === 'MLB' ? MLB_TEAMS : NPB_TEAMS, dest = pool[Math.floor(Math.random() * pool.length)];
    delete S.players[p.id]; p.team = null;
    L.abroad = [...(L.abroad || []), { p, dest: dest.name, lg, left: S.season, back: S.season + 2 + Math.floor(Math.random() * 3), fee: 0 }];
    addNews(S, `✈️ ${p.name}, 꿈을 따라 ${dest.name}(${LEAGUES[lg].ko})으로`, 'big'); out.push(p.name);
  }
  return out;
}
