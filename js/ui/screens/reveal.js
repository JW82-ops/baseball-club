// 카드 개봉 연출: 드래프트 지명·영입한 선수를 봉인된 카드로 보여주고, 눌러서 열면 정체가 드러나요
// 호출: js/main.js의 doDraft() (이후 FA·영입에서도 재사용)
import { state } from '../../core/store.js';
import { esc, gradeTag, posShort } from '../components.js';
import { calcOvr, potentialEstimate, batLine } from '../../engine/player.js';
import { scoutLevelOf } from '../../engine/club.js';
import { playerImg, bodyHtml } from '../portraits.js';
import { openModal, closeModal, registerActions } from '../dom.js';
import { sfx } from '../sound.js';

const tierOf = (g) => (g === 'SS' ? 'ss' : String(g)[0].toLowerCase());
const RARITY = (hiG) => {
  const t = tierOf(hiG);
  return t === 'ss' ? { k: 'ss', ko: '전설의 원석', line: '역사에 남을 재목이에요!' }
    : t === 's' ? { k: 's', ko: '특급 유망주', line: '이 선수는 구단의 얼굴이 될 수 있어요.' }
      : t === 'a' ? { k: 'a', ko: '유망주', line: '키워 볼 만한 좋은 재목이에요.' }
        : { k: 'n', ko: '새 식구', line: '꾸준히 키우면 쓸모 있는 선수가 될 거예요.' };
};

// ───────── 블록 상자 언박싱 ─────────
// 상자를 3번 두드려 열어요. 두드릴수록 틈새 빛이 등급 색으로 바뀌고(드래프트 '색 변화' 긴장감),
// 마지막에 뚜껑이 날아가며 빛기둥·블록 조각이 터지고 카드가 솟아올라요.
// opts: { title, sub, btn, onDone }   여러 명은 showRevealQueue([{ p, title, sub, btn }], onDone)
const RCOL = { n: '#fff6d8', a: '#5fd0ff', s: '#c58bff', ss: '#ffd23f' };
let queue = [];
let queueTotal = 0;
let queueDone = null;
export function showRevealQueue(items, onDone) {
  queue = (items || []).filter((x) => x && x.p);
  queueTotal = queue.length;
  queueDone = onDone || null;
  nextInQueue();
}
function nextInQueue() {
  const it = queue.shift();
  if (!it) { const cb = queueDone; queueDone = null; queueTotal = 0; if (cb) setTimeout(cb, 60); return; }
  showReveal(it.p, { title: it.title, sub: it.sub, btn: it.btn, _q: true });
}
const cubeBurst = (n, col) => Array.from({ length: n }, (_, i) => {
  const ang = (i / n) * Math.PI * 2 + Math.random() * 0.5;
  const d = 70 + Math.random() * 80;
  const c = i % 3 === 0 ? col : i % 3 === 1 ? '#ffffff' : 'var(--tc)';
  return `<i style="--dx:${Math.round(Math.cos(ang) * d)}px;--dy:${Math.round(Math.sin(ang) * d - 60)}px;--rz:${Math.round(Math.random() * 540 - 270)}deg;--dl:${(Math.random() * 0.12).toFixed(2)}s;background:${c}"></i>`;
}).join('');
export function showReveal(p, opts = {}) {
  if (!p) return;
  if (!opts._q) { queue = []; queueTotal = 0; queueDone = opts.onDone || null; }
  const lv = scoutLevelOf(state);
  const est = potentialEstimate(p, lv);
  const r = RARITY(est.hiG);
  const color = (p.team && state.teams[p.team]?.color) || state.teams[state.userTeamId]?.color || '#2f7fd6';
  const potTxt = est.loG === est.hiG ? est.loG : `${est.loG}~${est.hiG}`;
  const idx = queueTotal ? queueTotal - queue.length : 0;
  const more = queue.length > 0;
  openModal(`<div class="rv rv-${r.k}" style="--tc:${color};--rc:${RCOL[r.k]}" data-taps="0">
    <div class="rv-head"><b>${esc(opts.title || '새 선수 영입')}</b><small>${esc(opts.sub || '')}${queueTotal > 1 ? ` · ${idx}/${queueTotal}` : ''}</small></div>
    <div class="rv-stage">
      <span class="rv-beam"></span>
      <span class="rv-burst">${cubeBurst(18, RCOL[r.k])}</span>
      <button class="bx" data-act="revealTap" aria-label="상자 두드리기">
        <span class="bx-glow"></span>
        <span class="bx-lid"><i></i><i></i><i></i></span>
        <span class="bx-body"><span class="bx-band"></span><span class="bx-lock">⚾</span><span class="bx-crack c1"></span><span class="bx-crack c2"></span><span class="bx-crack c3"></span></span>
      </button>
      <div class="rv-card">
        <span class="rv-face rv-front">
          <em class="rv-rar">${r.ko}</em>
          ${bodyHtml(playerImg(p), color, 'rv-body')}
          <span class="rv-name">${esc(p.name)}</span>
          <span class="rv-meta">${posShort(p)} · ${p.age}세 · ${esc(p.origin || '')}</span>
          <span class="rv-stats">${gradeTag(calcOvr(p))}<span class="pot">잠재 ${potTxt}</span></span>
          ${p.archKo ? `<span class="rv-arch">${esc(p.archKo)}</span>` : ''}
        </span>
      </div>
    </div>
    <p class="rv-line" aria-live="polite">상자를 <b>3번</b> 두드려 열어요</p>
    <div class="rv-pips"><i></i><i></i><i></i></div>
    <button class="linkish tiny rv-skip" data-act="revealSkip">바로 열기</button>
    <button class="btn primary block rv-go" data-act="revealClose" data-line="${esc(r.line)}" hidden>${esc(opts.btn || '구단에 합류')}${more ? ' · 다음 상자 ›' : ''}</button>
  </div>`, { sheet: false, onClose: afterReveal });
}
// 닫기(×)로 닫아도 다음 상자로 이어가요
function afterReveal() {
  if (queue.length) { setTimeout(nextInQueue, 120); return; }
  const cb = queueDone;
  queueDone = null; queueTotal = 0;
  if (cb) setTimeout(cb, 60);
}

function openBox(rv) {
  const k = ['ss', 's', 'a'].find((x) => rv.classList.contains(`rv-${x}`)) || 'n';
  rv.classList.add('opening');
  setTimeout(() => {
    rv.classList.add('open');
    if (k === 'ss') { sfx.win(); setTimeout(() => sfx.applause?.(1.4), 350); } else if (k === 's') sfx.levelup(); else if (k === 'a') sfx.coin(); else sfx.run?.();
    navigator.vibrate?.(k === 'ss' ? [40, 60, 120] : k === 's' ? [30, 40, 60] : 20);
  }, 260);
  setTimeout(() => {
    rv.classList.add('lit');
    const go = rv.querySelector('.rv-go');
    rv.querySelector('.rv-line').textContent = go.dataset.line || '';
    rv.querySelector('.rv-skip')?.remove();
    go.hidden = false;
  }, 1100);
}
registerActions({
  revealTap: () => {
    const rv = document.querySelector('.rv');
    if (!rv || rv.classList.contains('opening')) return;
    const n = Number(rv.dataset.taps || 0) + 1;
    rv.dataset.taps = String(n);
    rv.classList.remove('hit1', 'hit2', 'hit3'); void rv.offsetWidth; rv.classList.add(`hit${n}`, `t${n}`);
    rv.querySelectorAll('.rv-pips i').forEach((el, i) => el.classList.toggle('on', i < n));
    // 두드릴 때마다 음이 올라가요
    [() => sfx.mitt(), () => { sfx.mitt(); sfx.click(); }, () => sfx.bat()][Math.min(2, n - 1)]();
    navigator.vibrate?.(12 * n);
    const line = rv.querySelector('.rv-line');
    if (n === 1) line.innerHTML = '틈새로 빛이 새어 나와요… <b>2번</b> 더!';
    else if (n === 2) line.innerHTML = rv.classList.contains('rv-n') ? '조금만 더! <b>1번</b> 남았어요' : '어? 빛 색깔이 달라요… <b>1번</b> 더!';
    if (n >= 3) openBox(rv);
  },
  revealSkip: () => { const rv = document.querySelector('.rv'); if (rv && !rv.classList.contains('opening')) { rv.classList.add('t1', 't2', 't3'); openBox(rv); } },
  revealClose: () => closeModal(),

});

// 은퇴 세레모니: 스포트라이트 아래 통산 기록·한마디·영구결번을 차례로 보여줘요
function retireLine(e) {
  const c = e.car || {};
  if (e.type === 'P') return c.pit?.outs ? `통산 ${c.pit.w}승 ${c.pit.l}패${c.pit.sv ? ` ${c.pit.sv}세이브` : ''}` : '';
  return c.bat?.pa ? `통산 ${c.bat.h}안타 ${c.bat.hr}홈런 · 타율 ${batLine(c.bat).avg.toFixed(3).replace(/^0/, '')}` : '';
}
export function showRetireCeremony(list, onDone) {
  const q = (list || []).slice();
  const next = () => {
    const e = q.shift();
    if (!e) { if (onDone) onDone(); return; }
    const team = state.teams[state.userTeamId];
    const color = team?.color || '#2f7fd6';
    const numRet = e.num != null && (team?.retiredNums || []).some((r) => r.num === e.num);
    window.__retireNext = next;
    openModal(`<div class="rt" style="--tc:${color}">
      <div class="rt-beam"></div>
      <b class="rt-t">🎗️ 은퇴식</b>
      <div class="rt-stage">${bodyHtml(playerImg({ ...e, age: 36 }), color, 'rt-body')}</div>
      <h2 class="disp rt-name">${esc(e.name)}${e.num != null ? ` <span class="num">#${e.num}</span>` : ''}</h2>
      <p class="rt-sub">우리 팀에서 ${e.userSeasons}시즌 · ${e.age}세${e.awards?.length ? ` · 수상 ${e.awards.length}회` : ''}</p>
      ${retireLine(e) ? `<p class="rt-stat">${retireLine(e)}</p>` : ''}
      <p class="rt-q">“${esc(e.quote || '고마웠습니다.')}”</p>
      ${numRet ? `<p class="rt-num">🔢 ${e.num}번 영구결번</p>` : ''}
      <button class="btn primary block" data-act="retireNext">${q.length ? `다음 은퇴 선수 (${q.length}명 남음)` : '고마웠어요'}</button>
    </div>`, { sheet: false });
    setTimeout(() => sfx.levelup(), 300);
  };
  next();
}
registerActions({
  retireNext: () => { const n = window.__retireNext; window.__retireNext = null; closeModal(); if (n) setTimeout(n, 80); },
});

// 시상식: 주요 타이틀을 한 장씩 호명해요 (우리 선수는 강조)
const MAIN_AWARDS = ['정규시즌 MVP', '신인왕', '홈런왕', '타격왕', '다승왕', '평균자책점왕', '세이브왕'];
export function showAwardsCeremony(entry, onDone) {
  const list = MAIN_AWARDS.map((k) => (entry?.awards || []).find((a) => a.award.startsWith(k))).filter((a) => a && state.players[a.pid]);
  if (!list.length) { if (onDone) onDone(); return; }
  const total = list.length;
  const next = () => {
    const a = list.shift();
    if (!a) { if (onDone) onDone(); return; }
    const pl = state.players[a.pid];
    const mine = pl.team === state.userTeamId;
    const tm = state.teams[pl.team];
    const color = tm?.color || '#2f7fd6';
    window.__awardNext = next;
    const idx = total - list.length;
    openModal(`<div class="rt aw ${mine ? 'mine' : ''}" style="--tc:${color}">
      <div class="rt-beam"></div>
      <b class="rt-t">🏆 ${entry.season || ''} 시상식 · ${idx}/${total}</b>
      <h2 class="disp aw-title">${esc(a.award)}</h2>
      <div class="rt-stage">${bodyHtml(playerImg(pl), color, 'rt-body')}</div>
      <h2 class="disp rt-name">${esc(a.name || pl.name)}</h2>
      <p class="rt-sub">${esc(tm?.name || a.team || '')}</p>
      ${mine ? '<p class="rt-num">⭐ 우리 구단 선수!</p>' : ''}
      <button class="btn primary block" data-act="awardNext">${list.length ? '다음 수상자' : '시상식 마치기'}</button>
      <button class="btn ghost sm block mt" data-act="awardSkip">건너뛰기</button>
    </div>`, { sheet: false });
    setTimeout(() => (mine ? sfx.win() : sfx.coin()), 300);
  };
  window.__awardDone = onDone || null;
  next();
}
registerActions({
  awardNext: () => { const n = window.__awardNext; closeModal(); if (n) setTimeout(n, 80); },
  awardSkip: () => { window.__awardNext = null; const cb = window.__awardDone; window.__awardDone = null; closeModal(); if (cb) setTimeout(cb, 80); },
});
