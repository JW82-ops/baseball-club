// FA 입찰 전쟁: 경쟁이 붙은 FA는 협상 대신 실시간 경매로 결판내요.
// 화면(js/ui/screens/auction.js)이 시간을 재고, 여기는 규칙만 가져요.
import { chance, pick } from '../core/rng.js';
import { calcOvr } from './player.js';
import { fairSalary } from './contracts.js';
import { regCount } from './roster.js';
import { compensateFA } from './kborules.js';
import { RIVAL_STYLES, rivalOf, rivalSigned, rivalWonAuction } from './rivals.js';

const r100 = (n) => Math.round(n / 100) * 100;
export const isContested = (p) => !!(p && p.market === 'fa' && !p.team && (p.rivalBid || p.hotBid));
export const auctionFee = (a, price = a.price) => r100(price * a.years * 0.2);
const AI_LINES = ['저희도 이 선수는 놓칠 수 없어요.', '조금 더 얹겠습니다.', '우리 팬들이 기다리는 선수예요.', '이 정도는 감당할 수 있죠.', '끝까지 가 봅시다.'];

export function auctionStart(state, pid) {
  const p = state.players[pid];
  if (!isContested(p)) return null;
  const ask = p.askSalary || fairSalary(state, p);
  const years = p.askYears || 2;
  const ovr = calcOvr(p);
  const bidders = [];
  const add = (tid) => {
    if (!tid || tid === state.userTeamId || bidders.some((b) => b.tid === tid) || !state.teams[tid]) return;
    const r = rivalOf(state, tid);
    const spender = r?.style === 'spender';
    // 상대가 낼 수 있는 최고액 (화면엔 안 보여요). 큰손·앙숙일수록 높아요
    const mult = (spender ? 1.22 + Math.random() * 0.28 : r ? 1.1 + Math.random() * 0.22 : 1.04 + Math.random() * 0.2) + (r ? Math.max(0, r.grudge) / 500 : 0) + (ovr >= 75 ? 0.05 : 0);
    bidders.push({ tid, max: r100(ask * mult), rival: r ? { name: r.name, style: r.style } : null });
  };
  add(p.rivalBid); add(p.hotBid);
  if (ovr >= 72 && chance(0.5)) add(pick(state.teamOrder.filter((id) => id !== state.userTeamId)));
  if (!bidders.length) return null;
  const open = r100(ask * 0.95);
  return { pid, ask, years, price: open, lead: bidders[0].tid, bidders, log: [{ tid: bidders[0].tid, price: open }], rounds: 0, done: false };
}

// 상대 중 한 팀이 값을 올려요. 올릴 수 있는 팀이 없으면 null
export function aiRaise(state, a) {
  if (a.done) return null;
  const can = a.bidders.filter((b) => b.tid !== a.lead && b.max >= r100(a.price * 1.03));
  if (!can.length) return null;
  const b = pick(can);
  const price = Math.min(b.max, r100(a.price * (1.03 + Math.random() * 0.04)));
  a.price = Math.max(price, a.price + 100);
  a.lead = b.tid;
  a.rounds++;
  a.log.push({ tid: b.tid, price: a.price });
  const line = b.rival ? pick(RIVAL_STYLES[b.rival.style].quote) : pick(AI_LINES);
  return { tid: b.tid, price: a.price, line, who: b.rival ? `${state.teams[b.tid].short} ${b.rival.name} 단장` : `${state.teams[b.tid].short} 단장` };
}
// 다음 입찰 때 올라갈 금액
export const nextBid = (a, pct) => Math.max(a.price + 100, r100(a.price * (1 + pct)));
export function userBid(state, a, pct) {
  if (a.done) return { ok: false, msg: '' };
  const t = state.teams[state.userTeamId];
  const price = nextBid(a, pct);
  if (regCount(state, t) >= 65) return { ok: false, msg: '구단 정원(65명)이 꽉 찼어요' };
  if (t.cash < auctionFee(a, price)) return { ok: false, msg: `계약금 ${auctionFee(a, price).toLocaleString()}만이 없어요` };
  a.price = price; a.lead = 'me'; a.rounds++;
  a.log.push({ tid: 'me', price });
  return { ok: true, price };
}

// 시간이 끝났을 때 최고가를 부른 쪽이 데려가요
export function auctionResolve(state, a) {
  if (a.done) return a.result;
  a.done = true;
  const p = state.players[a.pid];
  const t = state.teams[state.userTeamId];
  state.faPool = (state.faPool || []).filter((x) => x !== p.id);
  p.market = null;
  const rivalTid = p.rivalBid;
  if (a.lead === 'me') {
    const fee = auctionFee(a);
    t.cash -= fee; t.ledger.expense += fee; t.ledger.signing = (t.ledger.signing || 0) + fee;
    p.salary = a.price; p.contract = { years: a.years, type: 'fa' };
    let comp = '';
    if (p.prevTeam && p.prevTeam !== t.id && state.teams[p.prevTeam]) {
      p.team = t.id; // 보상 계산 때 우리 선수로 보지 않게 먼저 표시
      const c = compensateFA(state, p.prevTeam, t.id, p);
      if (c) comp = ` · ${c.grade}등급 FA 보상: ${state.teams[p.prevTeam].short || state.teams[p.prevTeam].name}에 ${c.player ? `보상선수 ${c.player.name} + ` : ''}보상금 ${c.cash.toLocaleString()}만`;
    }
    const rv = rivalSigned(state, p);
    for (const b of a.bidders) if (b.rival && b.tid !== rivalTid) rivalWonAuction(state, b.tid, p, false);
    p.hotBid = null; p.rivalBid = null;
    p.team = t.id; p.level = 2; t.roster.push(p.id);
    a.result = { win: true, fee, msg: `⚔️ ${p.name} 입찰 전쟁 승리!${rv} ${a.years}년 · 연봉 ${p.salary.toLocaleString()}만 · 계약금 ${fee.toLocaleString()}만${comp}` };
    return a.result;
  }
  const o = state.teams[a.lead];
  p.team = o.id; p.level = 1; p.salary = a.price; p.contract = { years: a.years, type: 'fa' };
  o.roster.push(p.id);
  p.rivalBid = null; p.hotBid = null;
  rivalWonAuction(state, o.id, p, true);
  a.result = { win: false, msg: `${p.name}은(는) ${o.short}와(과) 연봉 ${a.price.toLocaleString()}만에 계약했어요` };
  return a.result;
}
