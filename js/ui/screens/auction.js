// FA 입찰 전쟁 화면: 전광판 가격 + 입찰 구단 블록 + 카운트다운(하나… 둘… 낙찰!)
// 진입: js/main.js의 faSheet (경쟁 FA면 협상 대신 여기로)
import { state, save } from '../../core/store.js';
import { rerender } from '../ui-state.js';
import { esc, emblem, gradeTag, posShort } from '../components.js';
import { calcOvr } from '../../engine/player.js';
import { formatMoney } from '../../core/util.js';
import { capInfo } from '../../engine/kborules.js';
import { playerImg, bodyHtml } from '../portraits.js';
import { openModal, closeModal, registerActions, toast } from '../dom.js';
import { sfx } from '../sound.js';
import { auctionStart, aiRaise, userBid, auctionResolve, auctionFee, nextBid } from '../../engine/auction.js';
import { assignNumber } from '../../engine/hof.js';
import { showReveal } from './reveal.js';

const ROUND = 8; // 마지막 입찰 뒤 이만큼(초) 아무도 안 올리면 낙찰
let A = null; // 진행 중인 경매
let timer = null;

const nameOf = (tid) => (tid === 'me' ? state.teams[state.userTeamId].short : state.teams[tid]?.short || '');
function bidderRow() {
  const me = state.teams[state.userTeamId];
  const all = [{ tid: 'me', team: me }, ...A.bidders.map((b) => ({ tid: b.tid, team: state.teams[b.tid], b }))];
  return all.map(({ tid, team, b }) => `<div class="ab-b ${A.lead === tid ? 'lead' : ''} ${tid === 'me' ? 'me' : ''}" data-tid="${tid}">
    ${A.lead === tid ? '<i class="ab-crown">👑</i>' : ''}${emblem(team, 34)}<b>${tid === 'me' ? '우리' : esc(team.short)}</b><small>${b?.rival ? `${esc(b.rival.name)} 단장` : tid === 'me' ? '구단주' : '단장'}</small></div>`).join('');
}
function html() {
  const p = state.players[A.pid];
  const t = state.teams[state.userTeamId];
  const ci = capInfo(state);
  const n3 = nextBid(A, 0.03), n8 = nextBid(A, 0.08);
  const leadMe = A.lead === 'me';
  return `<div class="ab">
    <div class="ab-top">${bodyHtml(playerImg(p), state.teams[p.prevTeam]?.color || '#31488a', 'ab-body')}
      <div class="grow"><small class="ab-k">⚔️ FA 입찰 전쟁</small><b class="ab-name">${esc(p.name)}</b><span class="tiny muted">${posShort(p)} · ${p.age}세${p.prevTeam ? ` · 전 ${esc(state.teams[p.prevTeam]?.short || '')}` : ''}</span><span class="row gap mt">${gradeTag(calcOvr(p))}<span class="tiny faint">요구 ${formatMoney(A.ask)} · ${A.years}년</span></span></div></div>
    <div class="ab-board ${leadMe ? 'me' : ''}"><small>현재 최고가 · <b class="ab-leader">${esc(nameOf(A.lead))}</b></small><b class="ab-price disp">${formatMoney(A.price)}</b><span class="ab-call"></span>
      <div class="ab-time"><i></i></div></div>
    <div class="ab-bids">${bidderRow()}</div>
    <p class="ab-talk small"></p>
    ${A.done ? '' : `<div class="ab-btns">
      <button class="btn ab-bid" data-act="aucBid" data-pct="0.03" ${leadMe ? 'disabled' : ''}>따라가기<small>${formatMoney(n3)}</small></button>
      <button class="btn primary ab-bid" data-act="aucBid" data-pct="0.08" ${leadMe ? 'disabled' : ''}>크게 지르기<small>${formatMoney(n8)}</small></button>
    </div>
    <p class="tiny faint center">이기면 계약금 ${formatMoney(auctionFee(A, leadMe ? A.price : n3))}(연봉×${A.years}년×20%) · 보유 ${formatMoney(t.cash)} · 캡 ${formatMoney(ci.used)} / ${formatMoney(ci.limit)}</p>
    <button class="linkish tiny ab-quit" data-act="aucQuit">포기하기 (창을 닫아도 포기예요)</button>`}
  </div>`;
}
function paint(keepScroll = true) { openModal(html(), { sheet: false, keepScroll, onClose: onClosed }); }
function say(text, cls = '') { const el = document.querySelector('.ab-talk'); if (el) { el.className = `ab-talk small ${cls}`; el.textContent = text; } }
function stamp(win) {
  const b = document.querySelector('.ab-board');
  if (!b) return;
  b.insertAdjacentHTML('beforeend', `<span class="ab-stamp ${win ? 'win' : 'lose'}">${win ? '낙찰!' : '패배'}</span>`);
}

function startTimer(first = false) {
  clearInterval(timer);
  const total = first ? ROUND + 4 : ROUND; // 처음엔 상황 파악할 시간을 조금 더 줘요
  let left = total;
  // 상대가 언제 받아칠지: 보통 1~3초, 가끔 마지막 순간에 가로채기
  let aiAt = A.lead === 'me' ? (Math.random() < 0.3 ? ROUND - 1.2 - Math.random() * 1.2 : 1 + Math.random() * 2.4) : null;
  const tick = 0.1;
  timer = setInterval(() => {
    if (!A || A.done) { clearInterval(timer); return; }
    left -= tick;
    const bar = document.querySelector('.ab-time i');
    if (bar) bar.style.width = `${Math.max(0, (left / total) * 100)}%`;
    const call = document.querySelector('.ab-call');
    const ph = left <= 0 ? '' : left <= 2.4 ? '둘…!' : left <= 4.8 ? '하나…' : '';
    if (call && call.textContent !== ph) { call.textContent = ph; if (ph) sfx.click(); }
    if (aiAt != null && total - left >= aiAt) {
      aiAt = null;
      const r = aiRaise(state, A);
      if (r) { sfx.mitt(); paint(); say(`${r.who}: "${r.line}"`, 'bad'); navigator.vibrate?.(30); startTimer(); return; }
    }
    if (left <= 0) { clearInterval(timer); finish(); }
  }, tick * 1000);
}
function finish() {
  const res = auctionResolve(state, A);
  const p = state.players[A.pid];
  if (res.win) assignNumber(state, state.teams[state.userTeamId], p);
  save();
  paint();
  stamp(res.win);
  say(res.win ? '망치 소리가 울렸어요. 우리 구단이 따냈어요!' : `${p.name}은(는) ${nameOf(A.lead)}(으)로 가요. 다음 기회를 노려요.`, res.win ? 'good' : 'bad');
  if (res.win) { sfx.win(); sfx.applause?.(1.2); } else sfx.boo?.(1.0);
  const btn = `<button class="btn primary block mt" data-act="aucDone">${res.win ? '선수 만나러 가기' : '확인'}</button>`;
  document.querySelector('.ab')?.insertAdjacentHTML('beforeend', btn);
  toast(res.msg, res.win ? 'good' : 'bad');
}
function onClosed() {
  clearInterval(timer);
  const a = A;
  A = null;
  if (a && !a.done) { a.lead = a.lead === 'me' ? a.bidders[0].tid : a.lead; const r = auctionResolve(state, a); save(); toast(`입찰을 포기했어요 — ${r.msg}`, 'bad'); }
  rerender();
  if (a?.result?.win && a._reveal) setTimeout(() => showReveal(state.players[a.pid], { title: '⚔️ 입찰 전쟁 승리', sub: `${formatMoney(a.price)} · ${a.years}년 계약` }), 120);
}

export function openAuction(pid) {
  const a = auctionStart(state, pid);
  if (!a) return false;
  A = a;
  paint(false);
  const first = A.bidders[0];
  say(`${first.rival ? `${state.teams[first.tid].short} ${first.rival.name} 단장` : `${state.teams[first.tid].short} 단장`}이 먼저 ${formatMoney(A.price)}을 불렀어요. 받아칠까요?`, 'bad');
  sfx.whistle?.(1);
  startTimer(true);
  return true;
}

registerActions({
  aucBid: (d) => {
    if (!A || A.done) return;
    const r = userBid(state, A, Number(d.pct));
    if (!r.ok) { if (r.msg) toast(r.msg, 'bad'); return; }
    sfx.coin();
    paint();
    say(Number(d.pct) > 0.05 ? '크게 질렀어요! 상대가 움찔해요.' : '따라붙었어요.', 'good');
    startTimer();
  },
  aucQuit: () => closeModal(),
  aucDone: () => { if (A) A._reveal = true; closeModal(); },
});
