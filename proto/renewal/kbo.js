// 한국 야구만의 고민거리 — 이어 하는 게임(rn.js)에서만. 본 게임 엔진(js/engine)의 병역·국가대표·윈터리그는 그대로 쓰고, 고르는 편지와 결과를 여기서 더해요.
//   ① 군 입대 시기 고르기(상무·현역·1년 미루기)  ② 국가대표 예비 명단·결과 편지·태극마크 카드·금메달 병역 특례
//   ③ 윈터리그 파견 편지  ④ 중남미 아카데미(원석을 직접 키워 데려오거나 해외 구단에 넘기기)  ⑤ 기자회견(연패·연승 때 한마디)
//   ⑥ 선수 인생 사건이 그해 성적에(결혼·첫아이·부모님 시구 → 기분·컨디션 몇 주)  ⑦ 새 도전(왕조 뒤 꼴찌 구단, 구단주 명성 이어 가기)
// 상태는 S.rn.kb 하나에 모아요 (예전 저장엔 없으면 새로 만들어요).
import { calcOvr, potOvr, createPlayer } from '../../js/engine/player.js';
import { addNews } from '../../js/engine/league.js';
import { applyEnlist, sangmuChance, milLabel, ensureMil, MIL_AGE_LIMIT } from '../../js/engine/military.js';
import { selectRoster, EVENTS as NAT, eventFor } from '../../js/engine/national.js';
import { sendWinter, WINTER } from '../../js/engine/dev2.js';
import { foreignCount, foreignMax } from '../../js/engine/market.js';
import { nameFor } from '../../js/data/nations.js';
import { formatMoney } from '../../js/core/util.js';

const R = () => Math.random();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const jo = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00; return w + (c >= 0 && c <= 11171 && c % 28 ? a : b); };
const eok = (v) => (v >= 10000 ? `${Math.round(v / 1000) / 10}억` : `${Math.round(v / 1000) * 1000 / 1000}천만`);
const GX = (v) => (v >= 93 ? 'SS' : v >= 89 ? 'S+' : v >= 85 ? 'S' : v >= 75 ? 'A' : v >= 65 ? 'B' : v >= 55 ? 'C' : 'D');
export const kb = (S) => (S.rn.kb = S.rn.kb || { natSeen: (S.international || []).length });
const U = (S) => S.teams[S.userTeamId];
const ours = (S) => U(S).roster.map((id) => S.players[id]).filter(Boolean);
const story = (S, p, icon, text) => { if (!p) return; p.story = [...(p.story || []), { s: S.season, date: `${S.season}`, icon, text }].slice(-24); };
const pay = (t, v) => { t.cash -= v; t.ledger = t.ledger || {}; t.ledger.expense = (t.ledger.expense || 0) + v; };
const open = (S, kind) => (S.inbox || []).some((m) => m.kind === kind && !m.resolved);
let edition = () => {};   // talent.js addEdition (rn.js가 넣어 줘요)
export const setEdition = (f) => { edition = f; };

// ── ① 군 입대: 미필 24~27세 선수가 시기를 상의해요 (28세가 되면 엔진이 현역으로 보내요) ──
export function milOffer(S, mail) {
  const K = kb(S), asked = (K.milAsk = K.milAsk || {});
  const c = ours(S).filter((p) => !p.foreign && (ensureMil(p), p.mil === 'none') && p.age >= 24 && p.age < MIL_AGE_LIMIT && (asked[p.id] ?? -9) < S.season)
    .sort((a, b) => b.age - a.age || calcOvr(b) - calcOvr(a)).filter((p, i, A) => p.age + 1 >= MIL_AGE_LIMIT || A.slice(0, i).filter((q) => q.age + 1 < MIL_AGE_LIMIT).length < 1).slice(0, 3);
  for (const p of c) {
    asked[p.id] = S.season; const last = p.age + 1 >= MIL_AGE_LIMIT, ch = Math.round(sangmuChance(p) * 100);
    mail({ from: p.id, kind: 'rn_mil', data: { pid: p.id }, subject: `${p.name}, 군대 문제로 상의드려요`,
      body: `${p.name}입니다. 내년이면 ${p.age + 1}세예요.${last ? ' 올해가 고를 수 있는 마지막 해예요.' : ''} 상무는 경기를 뛰며 다녀오고, 현역은 2년 동안 감각이 떨어져요.`,
      choices: [{ label: '상무에 지원한다', sub: `합격 ${ch}% · 2년 뒤 복귀` }, { label: '현역으로 간다', sub: '2년 · 감각 떨어짐' }, { label: last ? '1년 더 (마지막)' : '1년 더 뛴다', sub: last ? '내년엔 현역' : '나이만 한 살 더' }] });
  }
}
export function milAnswer(S, m, idx) {
  const p = S.players[m.data?.pid]; if (!p || p.mil !== 'none') return '이미 정리된 이야기예요.';
  if (idx === 2) { p.morale = clamp((p.morale ?? 60) + 3, 0, 100); return `${p.name} 선수는 1년 더 뛰기로 했어요.${p.age + 1 >= MIL_AGE_LIMIT ? ' 내년엔 꼭 가야 해요.' : ''}`; }
  const it = (S.nego?.items || []).find((x) => x.pid === p.id && x.status === 'pending'); if (it) it.status = 'mil';
  const r = applyEnlist(S, p.id, idx === 0 ? 'sangmu' : 'active');
  if (r.ok) story(S, p, '🪖', idx === 0 ? '국군체육부대(상무)에 입대했어요' : '현역으로 입대했어요');
  return r.msg;
}
export function milLine(S, p) {
  if (p.foreign) return ''; ensureMil(p);
  if (p.mil === 'none') return `미필 · ${MIL_AGE_LIMIT}세 전에 입대`;
  if (p.mil === 'exempt' && p.exemptBy === 'asian') return '병역 특례 · 아시안게임 금메달';
  return milLabel(p);
}
// 전역: 시즌 시작에 돌아온 우리 선수
function milReturn(S, mail) {
  const back = ours(S).filter((p) => p.mil === 'done' && p.returnSeason === S.season && !p.rnBack);
  for (const p of back) { p.rnBack = 1; story(S, p, '🎖️', `${p.milType === 'sangmu' ? '상무' : '군 복무'}를 마치고 돌아왔어요`); }
  if (!back.length) return;
  const top = back.slice().sort((a, b) => calcOvr(b) - calcOvr(a)), more = top.length > 3 ? ` 외 ${top.length - 3}명` : '';
  mail({ fromName: '감독실', kind: 'rn_info', subject: `전역 복귀: ${top.slice(0, 3).map((p) => p.name).join(', ')}${more}`, body: `${top.slice(0, 3).map((p) => `${p.name}(${p.milType === 'sangmu' ? '상무' : '현역'}, 지금 ${GX(calcOvr(p))}급)`).join(', ')}${more ? `${more}` : ''} 선수가 군 복무를 마치고 돌아왔어요. 상무에 다녀온 선수는 경기 감각이 살아 있어요. 다들 2군에서 몸을 만들고 있어요.` });
}
// 감독 보고서 한 줄: 지금 군에 있는 우리 선수
export function milReport(S) {
  const L = (U(S).military || []).map((id) => S.players[id]).filter(Boolean);
  return L.length ? `${L.map((p) => `${p.name}(${p.milType === 'sangmu' ? '상무' : '현역'}, ${p.returnSeason} 복귀)`).join(', ')} 선수가 군에 있어요.` : '';
}

// ── ② 국가대표: 대회 전 예비 명단, 대회 뒤 결과 편지 · 태극마크 카드 · 금메달 병역 특례 ──
function natPre(S, mail, ev) {
  const K = kb(S), key = `${S.season}${ev}`; if ((K.natPre || []).includes(key)) return; K.natPre = [...(K.natPre || []), key].slice(-8);
  const uid = S.userTeamId, mine = selectRoster(S, ev).filter((p) => p.team === uid), E = NAT[ev];
  const mil = mine.filter((p) => p.mil === 'none');
  mail({ fromName: 'KBO 기술위원회', kind: 'rn_info', subject: `${E.short} 대표팀 예비 명단에 우리 선수 ${mine.length}명`,
    body: mine.length ? `${mine.map((p) => p.name).join(', ')} 선수가 예비 명단에 들었어요. 대회에 다녀오면 컨디션이 떨어지고 드물게 다치기도 해요.${ev === 'asian' && mil.length ? ` 금메달을 따면 미필인 ${mil.map((p) => p.name).join(', ')} 선수는 병역 특례를 받아요.` : ''}` : '이번엔 우리 선수가 예비 명단에 없어요. 국가대표가 나오면 팬도 늘고 선수도 커요.' });
}
function natWatch(S, mail) {
  const K = kb(S), L = S.international || []; if (K.natSeen == null || K.natSeen > L.length) K.natSeen = L.length;
  for (const r of L.slice(K.natSeen)) {
    const E = NAT[r.ev] || { short: r.ev }, mine = ours(S).filter((p) => (p.national || []).some((x) => x.season === r.season && x.ev === r.ev));
    const medal = { gold: '금메달', silver: '은메달', bronze: '동메달' }[r.medal] || '';
    const exempt = r.ev === 'asian' && r.medal === 'gold' ? mine.filter((p) => p.exemptBy === 'asian') : [];
    for (const p of mine) { try { edition(S, p, r.medal === 'gold' ? 'natGold' : 'nat'); } catch (e) {} story(S, p, '🇰🇷', `${E.short} 국가대표${medal ? ` · ${medal}` : ''}`); }
    for (const p of exempt) story(S, p, '🎖️', '아시안게임 금메달로 병역 특례를 받았어요');
    const w = r.log.filter((g) => g.win).length, l = r.log.length - w;
    mail({ fromName: 'KBO 기술위원회', kind: 'rn_info', subject: `${E.short} ${medal || '탈락'}${mine.length ? ` · 우리 선수 ${mine.length}명` : ''}`,
      body: `대표팀이 ${w}승 ${l}패로 ${medal ? medal + '을 땄어요' : '일찍 짐을 쌌어요'}.${mine.length ? ` 우리 ${mine.map((p) => p.name).join(', ')} 선수가 태극마크를 달았어요.` : ''}${exempt.length ? ` 그리고 ${exempt.map((p) => p.name).join(', ')} 선수는 병역 특례예요! 군 걱정 없이 뛸 수 있어요.` : ''}` });
  }
  K.natSeen = L.length;
}

// ── ③ 윈터리그 파견: 오프시즌에 2군 감독이 유망주 한 명을 추천해요 ──
function winterOffer(S, mail) {
  const K = kb(S); if (open(S, 'rn_win') || (K.winAsk ?? -9) >= S.season) return;
  const c = ours(S).filter((p) => p.age <= 25 && !p.injury && !p.foreign && p.mil !== 'serving' && potOvr(p) - calcOvr(p) >= 10).sort((a, b) => (potOvr(b) - calcOvr(b)) - (potOvr(a) - calcOvr(a)))[0];
  if (!c) return; K.winAsk = S.season;
  const A = WINTER.abl, D = WINTER.lidom;
  mail({ fromName: '2군 감독', kind: 'rn_win', data: { pid: c.id }, subject: `${c.name}, 겨울에 해외 리그 보내 볼까요`,
    body: `${c.name} 선수가 겨울 동안 실전을 더 하면 한 단계 클 것 같아요. 호주는 안전하고, 도미니카는 수준이 높아 크게 클 수 있지만 다칠 위험도 커요. 다녀오면 캠프 때 결과를 알려 드릴게요.`,
    choices: [{ label: '호주 ABL로', sub: `${formatMoney(A.cost)} · 부상 ${Math.round(A.inj * 100)}%` }, { label: '도미니카로', sub: `${formatMoney(D.cost)} · 부상 ${Math.round(D.inj * 100)}%` }, { label: '쉬게 한다', sub: '돈 안 들어요' }] });
}
export function winAnswer(S, m, idx) {
  const p = S.players[m.data?.pid]; if (!p) return ''; if (idx === 2) return `${p.name} 선수는 겨울에 쉬기로 했어요.`;
  const lg = idx === 0 ? 'abl' : 'lidom', err = sendWinter(S, p.id, lg);
  if (err) { m.resolved = false; m.answer = null; return err; }
  const K = kb(S); K.win = [...(K.win || []).filter((w) => w.pid !== p.id), { pid: p.id, lg, o0: calcOvr(p), s: S.season }];
  return `${p.name} 선수가 ${WINTER[lg].ko}로 떠나요. 캠프 때 돌아와요.`;
}
// 캠프 뒤: 엔진이 낸 윈터리그 소식을 편지로 · 윈터리그에서 큰 만큼은 한 해 성장 한도에서 빼 줘요
function winterResult(S, mail) {
  const K = kb(S), W = (K.win || []).filter((w) => w.s === S.season - 1); if (!W.length) return;
  const lines = [];
  for (const w of W) {
    const p = S.players[w.pid]; if (!p) continue;
    const n = (S.news || []).find((x) => (x.text || '').includes(`✈️ ${p.name}`)), t = n ? n.text : '';
    const txt = n ? t.replace(/^✈️\s*/, '').replace(/\p{Extended_Pictographic}\uFE0F?/gu, '').replace(/\s+/g, ' ').trim() : `${p.name} 선수가 ${WINTER[w.lg]?.ko || '해외 리그'}에서 돌아왔어요.`;
    const g = Math.max(0, calcOvr(p) - w.o0); if (p.rnO0 != null) p.rnO0 += Math.min(g, /대박/.test(t) ? 4 : 2);
    story(S, p, '✈️', `${WINTER[w.lg]?.ko || '해외 리그'} 파견${/대박/.test(t) ? ' · 대박' : /실패/.test(t) ? ' · 적응 실패' : ''}`);
    lines.push(txt);
  }
  K.win = (K.win || []).filter((w) => w.s >= S.season);
  if (lines.length) mail({ fromName: '2군 감독', kind: 'rn_info', subject: '윈터리그에 보낸 선수가 돌아왔어요', body: lines.join(' ') });
}

// ── ④ 중남미 아카데미: 원석을 직접 키워요. 18세가 되면 데려오거나(외국인 자리), 해외 구단에 넘겨 이적료를 받아요 ──
const NATS = ['DO', 'DO', 'DO', 'VE', 'VE', 'CU', 'PR', 'MX'];
const POS = ['SS', 'CF', '2B', 'C', 'RF', 'P', 'P', 'P'];
const ACAD_COST = 200000, ACAD_UP = 10000;   // 20억, 한 해 1억
function newKid(S) {
  const nat = NATS[Math.floor(R() * NATS.length)], pos = POS[Math.floor(R() * POS.length)], r = R();
  const pot = r < 0.03 ? 85 + Math.floor(R() * 5) : r < 0.13 ? 75 + Math.floor(R() * 10) : 55 + Math.floor(R() * 20);
  const K = kb(S); K.kidN = (K.kidN || 0) + 1;
  const used = new Set([...(K.acad?.kids || []).map((k) => k.name), ...Object.values(S.players).map((p) => p.name)]); let nm = nameFor(nat, R); for (let i = 0; i < 12 && used.has(nm); i++) nm = nameFor(nat, R);
  return { id: `ak${S.season}_${K.kidN}`, name: nm, nat, pos, age: 16 + (R() < 0.4 ? 1 : 0), cur: 28 + Math.floor(R() * 10), pot, s0: S.season };
}
export const kidEst = (S, k) => { const e = Math.max(4, Math.round(12 - (U(S).draftEye || 0) * 2)); return { lo: GX(k.pot - e), hi: GX(k.pot + Math.round(e / 2)) }; };
function acadOffer(S, mail) {
  const K = kb(S); if (K.acad || open(S, 'rn_acad') || S.season < (S.rn.firstSeason || S.season) + 2 || (K.acadAsk ?? -9) > S.season - 2) return;
  K.acadAsk = S.season;
  mail({ fromName: '스카우트 팀장', kind: 'rn_acad', subject: '도미니카에 우리 야구 학교를 세울까요?', body: `중남미 아이들은 15~16세부터 프로 구단 학교에서 커요. 우리도 도미니카에 아카데미를 세우면 해마다 원석 두 명씩 키울 수 있어요. 대부분은 평범하지만, 가끔 크게 될 아이가 나와요. 18세가 되면 우리 외국인 자리로 데려오거나, 미국 구단에 넘겨 이적료를 받을 수 있어요.`,
    choices: [{ label: '아카데미를 세운다', sub: `${formatMoney(ACAD_COST)} · 해마다 ${formatMoney(ACAD_UP)}` }, { label: '나중에 생각한다', sub: '2년 뒤 다시' }] });
}
export function acadAnswer(S, m, idx) {
  const K = kb(S), t = U(S); if (idx !== 0) return '아카데미는 나중에 생각하기로 했어요.'; if (K.acad) return '이미 세웠어요.';
  if (t.cash < ACAD_COST) { m.resolved = false; m.answer = null; return `${formatMoney(ACAD_COST)}이 필요해요. 돈이 모이면 다시 답해 주세요.`; }
  pay(t, ACAD_COST); K.acad = { s: S.season, tick: S.season, kids: [newKid(S), newKid(S), newKid(S)] };
  addNews(S, `🏫 ${t.short || '우리 구단'}, 도미니카 아카데미 문 열어`, 'good');
  return '도미니카 아카데미 문을 열었어요! 첫 아이 세 명이 들어왔어요. 사무실 구단 역사관에서 볼 수 있어요.';
}
const kidFee = (k) => Math.round((k.pot >= 85 ? 200000 : k.pot >= 75 ? 60000 : 15000) * clamp(k.cur / 60, 0.5, 1.3) / 1000) * 1000;
function sellKid(S, k, f = 1) { const v = Math.round(kidFee(k) * f / 1000) * 1000, t = U(S); t.cash += v; t.ledger = t.ledger || {}; t.ledger.income = (t.ledger.income || 0) + v; addNews(S, `🏫 아카데미 출신 ${k.name}, 해외 구단과 계약 (이적료 ${formatMoney(v)})`, 'info'); return v; }
function acadTick(S, mail) {
  const K = kb(S), A = K.acad; if (!A || A.tick === S.season) return; A.tick = S.season;
  pay(U(S), ACAD_UP);
  for (const k of A.kids) { k.age++; k.cur = Math.min(k.pot, k.cur + 4 + Math.floor(R() * 6) + (k.age <= 18 ? 2 : 0)); }
  if (A.kids.length < 8) A.kids.push(newKid(S), newKid(S));
  for (const k of A.kids.filter((x) => x.age >= 21)) sellKid(S, k, 0.5);   // 21세가 되면 해외 구단으로 (이적료 절반)
  A.kids = A.kids.filter((x) => x.age < 21);
  const g = A.kids.filter((x) => x.age >= 18 && x.asked !== S.season).sort((a, b) => b.pot - a.pot)[0];
  if (g && !open(S, 'rn_acadg')) {
    g.asked = S.season; const e = kidEst(S, g), fee = kidFee(g);
    mail({ fromName: '아카데미 코치', kind: 'rn_acadg', data: { id: g.id }, subject: `아카데미 졸업생 ${g.name}, 어디로 보낼까요`,
      body: `${g.name}(${g.age}세, ${g.pos === 'P' ? '투수' : '야수'}) 선수가 졸업할 때가 됐어요. 지금은 ${GX(g.cur)}급이고, 스카우트는 ${e.lo}~${e.hi}까지 클 거래요. 데려오면 외국인 자리 하나를 써요. 미국 구단은 이적료 ${formatMoney(fee)}을 제시했어요.`,
      choices: [{ label: '우리 팀으로', sub: '외국인 자리' }, { label: '미국 구단에', sub: `이적료 ${eok(fee)}` }, { label: '1년 더 키운다', sub: '21세까지' }] });
  }
}
export function acadGAnswer(S, m, idx, assignNumber, resetSeasonStats) {
  const K = kb(S), A = K.acad, k = A && A.kids.find((x) => x.id === m.data?.id); if (!k) return '이미 정리된 이야기예요.';
  if (idx === 2) return `${jo(k.name, '은', '는')} 1년 더 아카데미에서 키워요.`;
  if (idx === 1) { const v = sellKid(S, k); A.kids = A.kids.filter((x) => x !== k); return `${jo(k.name, '을', '를')} 미국 구단에 보냈어요. 이적료 ${formatMoney(v)}이 들어왔어요.`; }
  const t = U(S); if (foreignCount(S, t) >= foreignMax(S)) { m.resolved = false; m.answer = null; return `외국인 자리(${foreignMax(S)}명)가 꽉 찼어요. 한 명을 정리하고 다시 답해 주세요.`; }
  if (t.roster.length >= 65) { m.resolved = false; m.answer = null; return '구단 정원(65명)이 꽉 찼어요. 한 명을 정리하고 다시 답해 주세요.'; }
  const p = createPlayer({ type: k.pos === 'P' ? 'P' : 'B', pos: k.pos === 'P' ? (R() < 0.5 ? 'SP' : 'RP') : k.pos, age: k.age, ovr: k.cur, pot: k.pot, nat: k.nat, name: k.name });
  p.foreign = true; p.origin = '우리 도미니카 아카데미'; p.team = t.id; p.level = 2; p.salary = 5000; p.contract = { years: 3, type: 'multi' }; p.morale = 85; p.service = 0; p.loyalty = 80; p.rnAcad = 1;
  resetSeasonStats(p); S.players[p.id] = p; t.roster.push(p.id); assignNumber(S, t, p);
  story(S, p, '🏫', '우리 도미니카 아카데미를 졸업하고 입단했어요');
  A.kids = A.kids.filter((x) => x !== k);
  return `${jo(k.name, '이', '가')} 우리 팀에 왔어요! 2군에서 시작해요.`;
}
export function acadView(S) { const A = kb(S).acad; return A ? { since: A.s, kids: A.kids.map((k) => ({ id: k.id, name: k.name, nat: k.nat, age: k.age, pos: k.pos, est: kidEst(S, k), grade: GX(k.cur) })) } : null; }

// ── ⑤ 기자회견: 5연패·7연승이면 홍보팀이 기자회견 답을 물어요 ──
function pressWeek(S, mail) {
  const K = kb(S), G = S.rn.last?.games || [], wk = S.rn.weekNo || 0;
  for (const g of G) { const w = g.us > g.them, l = g.us < g.them; K.st = w ? Math.max(0, K.st || 0) + 1 : l ? Math.min(0, K.st || 0) - 1 : K.st || 0; }
  if (K.boast && K.boast.s === S.season && K.st <= -4 && !K.boast.hit) { K.boast.hit = 1; const t = U(S); t.fans = Math.round(t.fans * 0.95); addNews(S, '📰 "큰소리치더니…" 연패에 팬들이 등을 돌렸어요', 'bad'); }
  // 12/25: 엔진도 연승·연패 때 기자회견 편지(press)를 보내서 겹쳤어요 → 이쪽 편지는 그만 보내고, 위의 큰소리 뒤 역풍만 남겨요
  if (S.rn) return;
  if (open(S, 'rn_press') || (K.prS === S.season && (K.prWk ?? -9) > wk - 4)) return;
  const lose = K.st <= -5, win = K.st >= 7; if (!lose && !win) return;
  K.prWk = wk; K.prS = S.season; const n = Math.abs(K.st);
  mail({ fromName: '홍보팀', kind: 'rn_press', data: { win, n }, subject: win ? `${n}연승! 기자회견에서 한마디 해 주세요` : `${n}연패… 기자들이 몰려왔어요`,
    body: win ? '기자들이 "이 기세면 우승도 노려볼 만한가요?"라고 물어요. 구단주님 말이 그대로 기사에 나가요.' : '기자들이 "연패 원인이 뭐라고 보세요?"라고 물어요. 한마디가 팬과 선수 기분을 바꿔요.',
    choices: win ? [{ label: '"아직 갈 길이 멀어요"', sub: '이사회 만족' }, { label: '"올해는 우승입니다"', sub: '팬·사기 크게 · 역풍 위험' }, { label: '말을 아낀다', sub: '그대로' }]
      : [{ label: '"선수들을 믿습니다"', sub: '선수 기분 오름' }, { label: '"정신 차려야 합니다"', sub: '기분 내려감 · 가끔 반등' }, { label: '"제 책임입니다"', sub: '팬·이사회 조금' }] });
}
export function pressAnswer(S, m, idx) {
  const t = U(S), first = ours(S).filter((p) => p.level === 1), d = m.data || {}, b = S.board, K = kb(S);
  const mood = (v) => first.forEach((p) => { p.morale = clamp((p.morale ?? 60) + v, 0, 100); });
  if (d.win) {
    if (idx === 0) { if (b) b.sat = clamp((b.sat ?? 50) + 3, 0, 100); addNews(S, '📰 구단주 "아직 갈 길이 멀어요" — 겸손한 선두', 'info'); return '겸손하게 답했어요. 이사회가 흐뭇해해요.'; }
    if (idx === 1) { t.fans = Math.round(t.fans * 1.04); mood(5); K.boast = { s: S.season }; addNews(S, '📰 구단주 "올해는 우승입니다" 선언!', 'big'); return '우승을 선언했어요! 팬들이 들썩여요. 대신 연패하면 역풍이 불 수 있어요.'; }
    return '말을 아꼈어요.';
  }
  if (idx === 0) { mood(6); t.fans = Math.round(t.fans * 0.99); addNews(S, '📰 구단주 "선수들을 믿습니다"', 'info'); return '선수들을 감쌌어요. 라커룸 분위기가 조금 풀렸어요.'; }
  if (idx === 1) { const up = R() < 0.4; mood(up ? 8 : -6); addNews(S, `📰 구단주 "정신 차려야 합니다"${up ? ' — 선수들 오기 발동' : ' — 라커룸 술렁'}`, up ? 'good' : 'bad'); return up ? '쓴소리에 선수들이 오기가 생겼어요!' : '쓴소리에 선수들이 풀이 죽었어요.'; }
  t.fans = Math.round(t.fans * 1.01); if (b) b.sat = clamp((b.sat ?? 50) + 2, 0, 100); mood(2); addNews(S, '📰 구단주 "제 책임입니다"', 'info');
  return '책임을 지겠다고 했어요. 팬들이 조금 마음을 열었어요.';
}

// ── ⑥ 인생 사건이 성적에: 엔진 인생 편지(결혼·출산·부모님 시구)에 답하면 몇 주 동안 기분·컨디션이 따라가요 + 새 사건 두 가지 ──
const BUFF = { marry: [4, 1, '신혼'], baby: [4, 1, '아빠 힘'], parents: [2, 1, '부모님 앞에서'], babyNo: [3, -1, '출산 때 곁에 없었음'], fam: [3, -1, '집안 걱정'], famOk: [2, 1, '마음 정리'] };
function lifeFx(S, mail) {
  const wk = S.rn.weekNo || 0;
  for (const m of S.inbox || []) {
    if (m.kind !== 'life' || !m.resolved || m.rnFx || m.answer == null) continue; m.rnFx = 1;
    const p = S.players[m.from], ev = m.data?.ev; if (!p) continue;
    const k = ev === 'baby' && m.answer !== 0 ? 'babyNo' : ev === 'parents' && m.answer !== 0 ? null : BUFF[ev] ? ev : null;
    if (k) p.rnLife = { k, s: S.season, until: wk + BUFF[k][0] };
  }
  for (const p of ours(S)) {
    const L = p.rnLife; if (!L) continue; if (L.s !== S.season || wk > L.until) { delete p.rnLife; continue; }
    if (BUFF[L.k][1] > 0) { p.morale = Math.max(p.morale ?? 60, 82); p.cond = Math.min(100, (p.cond ?? 90) + 6); }
    else p.morale = Math.min(p.morale ?? 60, 42);
  }
  // 새 사건: 가족이 아파요(휴가 주면 마음 정리, 안 주면 몇 주 걱정) · 팬 영상이 화제(팬 늘어요)
  if (open(S, 'rn_life2') || open(S, 'life') || R() > 0.06) return;
  const L1 = ours(S).filter((p) => p.level === 1 && !p.injury && !p.rnLife), p = L1[Math.floor(R() * L1.length)]; if (!p) return;
  if (R() < 0.55) mail({ from: p.id, kind: 'rn_life2', data: { pid: p.id, ev: 'fam' }, subject: '집에 걱정거리가 생겼어요', body: `${p.name}입니다. 어머니가 편찮으셔서 병원에 계세요. 며칠만 곁에 있어 드리고 싶은데 괜찮을까요?`, choices: [{ label: '다녀오라고 한다', sub: '1주 빠짐 · 마음 정리' }, { label: '경기에 집중해 달래요', sub: '몇 주 걱정' }] });
  else mail({ from: p.id, kind: 'rn_life2', data: { pid: p.id, ev: 'viral' }, subject: `${p.name} 선수 팬 서비스 영상이 화제예요`, body: `${p.name} 선수가 비 오는 날 끝까지 사인해 주는 영상이 퍼졌어요. 구단 계정에도 올릴까요?`, choices: [{ label: '구단 계정에 올린다', sub: '팬 +2%' }, { label: '조용히 넘어간다', sub: '그대로' }] });
}
export function life2Answer(S, m, idx) {
  const p = S.players[m.data?.pid], wk = S.rn.weekNo || 0, t = U(S); if (!p) return '';
  if (m.data.ev === 'fam') {
    if (idx === 0) { if (!p.injury) p.injury = { name: '가족 간호 휴가', weeks: 1, cause: 'leave' }; p.rnLife = { k: 'famOk', s: S.season, until: wk + 3 }; p.loyalty = clamp((p.loyalty ?? 40) + 8, 0, 100); story(S, p, '🏠', '어머니 곁을 지키고 돌아왔어요'); return `${p.name} 선수가 1주 다녀와요. 고마워해요.`; }
    p.rnLife = { k: 'fam', s: S.season, until: wk + BUFF.fam[0] }; return `${p.name} 선수가 남았지만 마음은 집에 가 있어요.`;
  }
  if (idx === 0) { t.fans = Math.round(t.fans * 1.02); story(S, p, '📱', '팬 서비스 영상이 화제가 됐어요'); return '영상이 퍼져서 팬이 늘었어요.'; }
  return '조용히 넘어갔어요.';
}
export const lifeLine = (S, p) => (p.rnLife && p.rnLife.s === S.season ? `${BUFF[p.rnLife.k]?.[2] || ''}${BUFF[p.rnLife.k]?.[1] > 0 ? ' · 기분 최고' : ' · 마음이 무거워요'}` : '');

// ── ⑦ 새 도전: 우승 세 번 뒤 꼴찌 구단에서 연락 (지금 구단은 따로 보관, 구단주 명성은 이어 가요) ──
export function fameOf(S) {
  const L = S.rn.lr || {}, titles = (L.titles || []).length + (S.rn.legacy?.titles || 0), prev = S.rn.legacy?.lv || 0;
  return { titles, lv: clamp(Math.max(prev, 1 + Math.floor(titles / 3)), 1, 3), name: `${U(S).name || ''}` };
}
function chalOffer(S, mail) {
  const K = kb(S), mine = ((S.rn.lr || {}).titles || []).length, f = fameOf(S); if (mine < 3 || open(S, 'rn_chal') || (K.chalAsk ?? -9) > S.season - 2) return;
  K.chalAsk = S.season;
  mail({ fromName: '꼴찌 구단 모기업', kind: 'rn_chal', subject: '저희 구단을 맡아 주실 수 있을까요?', body: `우승을 ${mine}번 한 구단주님께 부탁드려요. 저희는 몇 년째 꼴찌라 선수도 시설도 허름해요. 구단주님 명성(별 ${f.lv}개)은 그대로 따라가서 선수와 스폰서가 먼저 알아봐요. 지금 구단은 따로 보관돼서 언제든 돌아올 수 있어요.`,
    choices: [{ label: '새 도전을 받아들인다', sub: '꼴찌 구단 · 명성 이어 감' }, { label: '지금 구단에 남는다', sub: '2년 뒤 다시' }] });
}
export function chalAnswer(S, m, idx) {
  if (idx !== 0) return '지금 구단에 남기로 했어요.';
  const f = fameOf(S); S.rn.chalGo = { lv: f.lv, titles: f.titles, from: f.name, s: S.season };
  return '새 도전을 받아들였어요! 새로 맡을 구단 이름을 정하러 가요.';
}
// 새 도전 시작 뒤 (rn.js startChallenge가 부름): 명성만큼 첫 지원
export function fameStart(S, lg) {
  const t = U(S); S.rn.legacy = { ...lg }; S.trait = lg.lv >= 2 ? 'negotiator' : 'scout';
  t.cash += lg.lv * 50000; t.fans = Math.round(t.fans * (1 + 0.1 * lg.lv)); if (S.board) S.board.sat = Math.min(100, (S.board.sat ?? 35) + 10 * lg.lv);
  addNews(S, `⭐ 우승 ${lg.titles}번의 구단주가 꼴찌 구단을 맡았어요 (명성 별 ${lg.lv}개)`, 'big');
}

// ── 한데 묶어 부르기 ──
export function offStart(S, mail) {
  try { milOffer(S, mail); } catch (e) { console.warn('mil', e); }
  try { const ev = eventFor(S.season + 1, 'camp'); if (ev) natPre(S, mail, ev); natWatch(S, mail); } catch (e) { console.warn('nat', e); }
  try { winterOffer(S, mail); } catch (e) { console.warn('win', e); }
  try { acadTick(S, mail); acadOffer(S, mail); } catch (e) { console.warn('acad', e); }
  try { chalOffer(S, mail); } catch (e) { console.warn('chal', e); }
}
export function seasonStart(S, mail) {
  try { milReturn(S, mail); natWatch(S, mail); winterResult(S, mail); } catch (e) { console.warn('kb start', e); }
}
export function week(S, mail) {
  if (S.phase !== 'regular') return;
  const wk = S.rn.weekNo || 0;
  try { const m = eventFor(S.season, 'mid'), o = eventFor(S.season, 'off'); if (wk === 8 && m) natPre(S, mail, m); if (wk === 20 && o) natPre(S, mail, o); natWatch(S, mail); } catch (e) { console.warn('nat', e); }
  try { pressWeek(S, mail); } catch (e) { console.warn('press', e); }
  try { lifeFx(S, mail); } catch (e) { console.warn('life', e); }
}
export const KB_KINDS = ['rn_mil', 'rn_win', 'rn_acad', 'rn_acadg', 'rn_press', 'rn_life2', 'rn_chal'];

// ── ⑧ 이번 주 작은 목표 (12/25 전체 점검: 한 주 한 주 붙잡을 거리) ──
// 정규시즌 매주 하나. 이루면 작은 보상, 못 이뤄도 벌은 없어요. 세 주 연속 이루면 덤 보상.
// 상태: S.rn.wg = { s, n(이 목표가 걸린 주 번호 = 그 주를 치른 뒤의 weekNo), k, need, ko, rw, rko }
// 보상은 이번 시즌 목표(이사회)와 이어져요: 팬·기분·이사회 만족 (12/25 목표 정리 — 돈 보상이 여기저기 겹쳐 가벼워져서 돈은 세 주 연속 덤에만)
const WG_RW = [['fan', 0.015, '팬 +1.5%'], ['trust', 2, '이사회 만족 +2'], ['mood', 3, '선수단 기분 +3']];
export function wgEnsure(S) {
  if (S.phase !== 'regular') return null;
  const n = (S.rn.weekNo || 0) + 1, g = S.rn.wg;
  if (g && g.s === S.season && g.n === n) return g;
  const t = S.teams[S.userTeamId], gp = t.w + t.l, wp = gp ? t.w / gp : 0.5, last = S.rn.last;
  const lostBig = last && last.l >= 4 && last.phase === 'regular' && R() < 0.5;
  const pool = lostBig ? ['bounce'] : ['win', 'win', 'run', 'def', 'big'];
  const k = pool[Math.floor(R() * pool.length)];
  const need = { win: wp >= 0.56 ? 4 : 3, bounce: 3, run: 28, def: 24, big: 5 }[k];
  const ko = { win: `이번 주 ${need}승 이상`, bounce: `지난주 아픔 털기: ${need}승 이상`, run: `이번 주 ${need}점 이상 뽑기`, def: `이번 주 ${need}점 이하로 막기`, big: `한 경기 ${need}점 차 이상으로 크게 이기기` }[k];
  const rw = WG_RW[(n + S.season) % WG_RW.length];
  return (S.rn.wg = { s: S.season, n, k, need, ko, rw: [rw[0], rw[1]], rko: rw[2] });
}
export function wgCheck(S, last) {
  const g = S.rn.wg; if (!g || g.s !== S.season || g.n !== S.rn.weekNo || !last?.games?.length) return null;
  const G = last.games, sc = G.reduce((a, x) => a + x.us, 0), al = G.reduce((a, x) => a + x.them, 0);
  // 한 주에 6경기가 안 되면(시즌 끝 주 등) 점수 목표는 경기 수만큼 줄여요
  const f = Math.min(1, G.length / 6);
  const ok = { win: last.w >= g.need, bounce: last.w >= g.need, run: sc >= Math.round(g.need * f), def: al <= Math.round(g.need * f), big: G.some((x) => x.us - x.them >= g.need) }[g.k];
  const t = S.teams[S.userTeamId];
  let bonus = '';
  if (ok) {
    const [k, v] = g.rw;
    if (k === 'fan') t.fans = Math.round(t.fans * (1 + v));
    if (k === 'trust' && S.board) S.board.sat = clamp((S.board.sat ?? 50) + v, 0, 100);
    if (k === 'cash') { t.cash += v; t.ledger = t.ledger || {}; t.ledger.income = (t.ledger.income || 0) + v; }   // 예전 저장에 걸려 있던 돈 보상
    if (k === 'mood') for (const id of t.roster) { const p = S.players[id]; if (p && p.level === 1) p.morale = clamp((p.morale ?? 60) + v, 0, 100); }
    S.rn.wgRun = (S.rn.wgRun || 0) + 1;
    if (S.rn.wgRun % 3 === 0) { t.cash += 5000; t.ledger = t.ledger || {}; t.ledger.income = (t.ledger.income || 0) + 5000; bonus = '세 주 연속 성공! 덤으로 5천만'; }
  } else S.rn.wgRun = 0;
  const now = { win: `${last.w}승`, bounce: `${last.w}승`, run: `${sc}점`, def: `${al}점 내줌`, big: `가장 큰 차이 ${Math.max(...G.map((x) => x.us - x.them))}점` }[g.k];
  return { ok, ko: g.ko, rko: g.rko, now, bonus, run: S.rn.wgRun || 0 };
}
