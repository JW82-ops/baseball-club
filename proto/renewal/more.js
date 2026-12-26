// 선수 성격·주장(클럽하우스 '선수 수첩' 깃발)과 우리가 먼저 거는 트레이드(구단 사무실 휴대폰 → 먼저 전화 걸기)
// 이어 하는 게임(rn.js)에서만 켜져요. 종이 모양은 캠프 회의 종이(.pt.letter.cp)와 같아요. 효과는 본 게임 엔진 그대로.
// 호출: stadium.html install(PLACES, R, X)  X = { play, tip, confetti, repaint, go }
import { headShot, C } from './stadium.js';
import { faceOf } from './hire.js';
const gr = (g) => (g ? `<span class="gr g${g}">${g}</span>` : '');
const pface = (n, pid) => headShot(n, { cap: C.brick, pid });
const man = (n) => (Math.abs(n) >= 10000 ? `${(n / 10000).toFixed(n % 10000 ? 1 : 0)}억` : `${Math.round(n).toLocaleString()}만`);
export function install(PLACES, R, X) {
  // ── 클럽하우스: 선수 수첩 · 주장 회의 ──
  const CH = PLACES.clubhouse;
  const ps = { on: false, msg: '' };
  if (CH) {
    const at = { 1: [70, 40], 2: [42.5, 39.1], 3: [76, 48], 4: [35.9, 59.0], 5: [70.1, 54.3], x: [42.5, 59.0] }, ip = CH.infoPins || {};
    CH.info = { ...(CH.info || {}), pnote: { ico: '📒', name: ['선수 수첩 · 주장'], open: () => { ps.on = true; ps.msg = ''; X.closeFac && X.closeFac(); X.repaint(); } } };
    CH.infoPins = Object.fromEntries([1, 2, 3, 4, 5, 'x'].map((lv) => [lv, { ...(ip[lv] || ip.all || {}), pnote: at[lv] }]));
    const p0 = CH.paint, t0 = CH.tap;
    CH.paint = (c) => {
      if (ps.on) document.body.classList.add('reading', 'mtg');
      const s = p0 ? p0(c) : '';
      if (!ps.on) return s;
      document.body.classList.add('reading', 'mtg');
      const B = R.persBoard();
      const rec = B.rec ? `<div class="op v1"><img src="${faceOf(B.rec.by, 'manager')}" alt=""><span><em>감독 ${B.rec.by} · 주장 추천 ▸ <b style="font-weight:normal;color:#1b2a52">${B.rec.name}</b></em><br>"${B.rec.say}"</span>${B.cap && B.cap.pid === B.rec.pid ? '<b class="pk" style="opacity:.6">지금 주장</b>' : `<b class="pk tap" data-tap="pc:${B.rec.pid}">주장으로</b>`}</div>`
        : '<div class="op no"><i class="nf"></i><span><em>감독</em><br>감독 자리가 비어 있어서 주장을 추천할 사람이 없어요.</span></div>';
      const row = (p) => {
        const btn = p.vice ? (p.talked ? '<b class="pk" style="opacity:.55">면담함</b>' : `<b class="pk tap" data-tap="pt:${p.pid}">면담</b>`)
          : p.cap ? '<b class="pk" style="opacity:.6;color:#c0392b;border-color:#c0392b">주장</b>' : p.mood < 45 && !p.talked ? `<b class="pk tap" data-tap="pt:${p.pid}">격려</b>` : `<b class="pk tap" data-tap="pc:${p.pid}">주장으로</b>`;
        return `<div class="op v${p.vice ? -1 : p.tone === 'good' ? 1 : 0}"><img src="${pface(p.name, p.pid)}" alt=""><span><em>${gr(p.grade)} ${p.name} ${p.pos} ${p.age}세 · <b>${p.pers}</b> · ${p.ethic}${p.vice ? ` · <b style="color:#c0392b">버릇: ${p.vice}</b>` : ''}</em><br>${p.persSay}${p.mood < 45 ? ' · 요즘 기분이 처져 있어요' : ''}</span>${btn}</div>`;
      };
      return s + `<div class="pt letter cp mt"><div class="ttl">선수 수첩 · 주장 회의<small>주장 ${B.cap ? B.cap.name : '없음'} · 1군 성격과 버릇</small></div>${ps.msg ? `<div class="note">${ps.msg}</div>` : ''}
        <div class="ops">${rec}${B.rows.map(row).join('')}</div><div class="bt"><b class="tap" data-tap="px">덮기</b></div></div>`;
    };
    CH.tap = (k, c) => {
      if (ps.on && k === 'px') { ps.on = false; X.repaint(); return ['수첩을 덮었어요. <b>선수 수첩</b> 깃발로 다시 열어요.', null]; }
      if (ps.on && k.startsWith('pc:')) { const r = R.setCaptain(k.slice(3)); if (!r) return null; ps.msg = `${r.name} 주장 임명!${r.leader ? ' 리더형이라 라커룸이 단단해져요.' : ''} ${r.line}`; X.play && X.play('cheer', 0.4); X.confetti && X.confetti(); X.repaint(); return [`<b>${r.name}</b>${r.name ? '' : ''} 주장 임명! ${r.line}`, '주장!']; }
      if (ps.on && k.startsWith('pt:')) { const r = R.persTalk(k.slice(3)); if (!r) return null; ps.msg = r.msg; X.repaint(); return [r.msg, r.again ? '다음에' : '면담']; }
      return t0 ? t0(k, c) : null;
    };
  }

  // ── 구단 사무실: 우리가 먼저 거는 트레이드 ──
  const O = PLACES.office;
  const tp = { on: false, step: 'team', team: null, get: null, give: [], msg: '', talk: null };
  window.addEventListener('rn-trade-propose', () => { Object.assign(tp, { on: true, step: 'team', team: null, get: null, give: [], msg: '', talk: null }); X.repaint(); });
  if (O) {
    const p0 = O.paint, t0 = O.tap;
    O.paint = (c) => {
      if (tp.on) document.body.classList.add('reading', 'mtg');
      const s = p0 ? p0(c) : '';
      if (!tp.on) return s;
      document.body.classList.add('reading', 'mtg');
      let ttl = '먼저 거는 트레이드', sub = '', body = '', btn = '<b class="tap" data-tap="tx">덮기</b>';
      if (!R.tradeCanPropose()) { body = '<div class="sub">지금은 트레이드 마감 뒤예요. 시즌 앞쪽 70%와 오프시즌에만 전화할 수 있어요.</div>'; }
      else if (tp.step === 'team') {
        sub = '어느 구단에 전화할까요?';
        body = `<div class="pl tgrid">${R.tradeTeams().map((t) => `<div class="pr tap" data-tap="tt:${t.id}"><img src="../../assets/ui/m16/e_${t.emblem}.webp" alt="" style="width:22px;height:22px"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><b style="font-weight:normal">${t.name}</b> <small>${t.rank}위</small></span></div>`).join('')}</div>`;
      } else if (tp.step === 'target') {
        const T = R.tradeTeams().find((t) => t.id === tp.team);
        ttl = `${T?.name || ''}에 전화`; sub = '데려오고 싶은 선수를 골라요. 상위 3명은 더 비싸요.';
        body = `<div class="pl">${R.tradeTargets(tp.team).map((p) => `<div class="pr tap" data-tap="tg:${p.pid}">${gr(p.grade)}<span><b style="font-weight:normal">${p.name}</b> <small>${p.pos} ${p.age}세 · 연봉 ${man(p.salary)}${p.key ? ` · ${p.key}` : ''}</small></span><em>데려오기</em></div>`).join('')}</div>`;
        btn = '<b class="tap" data-tap="tb">다른 구단</b><b class="tap" data-tap="tx">덮기</b>';
      } else {
        const P = R.tradePack(tp.team, tp.get); if (!P) { tp.step = 'team'; return O.paint(c); }
        if (!tp.give.length && P.sug.length && !tp.touched) tp.give = P.sug.slice();
        const guess = R.tradeGuess(tp.team, tp.give, [tp.get]);
        ttl = `${P.get.name} 데려오기`; sub = P.sug.length ? `줄 선수를 골라요(최대 2명). 처음엔 감독이 짜 온 묶음이에요.${P.core ? ' 상대 핵심 선수라 비싸요.' : ''}` : `감독: "우리 선수 둘로는 값이 안 맞습니다${P.core ? '. 상대 핵심 선수라 더 비싸요' : ''}." 그래도 골라서 제안해 볼 수 있어요.`;
        body = `<div class="pl">${P.cands.map((p) => { const on = tp.give.includes(p.pid); return `<div class="pr tap${on ? ' sel' : ''}" data-tap="tk:${p.pid}">${gr(p.grade)}<span><b style="font-weight:normal">${p.name}</b> <small>${p.pos} ${p.age}세 · 연봉 ${man(p.salary)}${P.sug.includes(p.pid) ? ' · 감독 묶음' : ''}</small></span><em>${on ? '보낼게요' : '넣기'}</em></div>`; }).join('')}</div>
          <div class="sub">단장 눈짐작: <b style="font-weight:normal;color:#8b2431">${guess || '줄 선수를 골라요'}</b></div>
          ${tp.talk ? `<div class="ops">${tp.talk.map((o) => `<div class="op v${o.verdict ?? 0}">${o.empty || o.info ? '<i class="nf"></i>' : `<img src="${faceOf(o.name, o.role)}" alt="">`}<span><em>${o.ko}${o.name ? ` ${o.name}` : ''}</em> ${o.say}</span></div>`).join('')}</div>` : ''}`;
        btn = `${tp.give.length ? '<b class="tap hot" data-tap="tgo">제안하기</b>' : '<b class="dim">제안하기</b>'}<b class="tap" data-tap="tops">코치진 의견</b><b class="tap" data-tap="tb2">다른 선수</b><b class="tap" data-tap="tx">덮기</b>`;
      }
      return s + `<div class="pt letter cp mt tpp${tp.talk ? ' tk' : ''}"><div class="ttl">${ttl}</div>${sub ? `<div class="sub">${sub}</div>` : ''}${tp.msg ? `<div class="note">${tp.msg}</div>` : ''}${body}<div class="bt">${btn}</div></div>`;
    };
    O.tap = (k, c) => {
      if (!tp.on) return t0 ? t0(k, c) : null;
      if (k === 'tx') { tp.on = false; X.repaint(); return ['휴대폰을 내려놓았어요. 휴대폰의 <b>먼저 전화 걸기</b>로 다시 제안할 수 있어요.', null]; }
      if (k === 'tb') { Object.assign(tp, { step: 'team', team: null, get: null, give: [], msg: '', talk: null }); X.repaint(); return null; }
      if (k === 'tb2') { Object.assign(tp, { step: 'target', get: null, give: [], msg: '', talk: null, touched: false }); X.repaint(); return null; }
      if (k.startsWith('tt:')) { Object.assign(tp, { step: 'target', team: k.slice(3), msg: '' }); X.repaint(); return null; }
      if (k.startsWith('tg:')) { Object.assign(tp, { step: 'pack', get: k.slice(3), give: [], msg: '', talk: null, touched: false }); X.repaint(); return null; }
      if (k.startsWith('tk:')) { const id = k.slice(3); tp.touched = true; tp.talk = null; tp.give = tp.give.includes(id) ? tp.give.filter((x) => x !== id) : [...tp.give, id].slice(-2); tp.msg = ''; X.repaint(); return null; }
      if (k === 'tops') { tp.talk = R.tradeTalk(tp.give, [tp.get]); X.repaint(); return null; }
      if (k === 'tgo') {
        const r = R.tradePropose(tp.team, tp.give, [tp.get]);
        if (r.ok) { tp.on = false; X.play && X.play('applause', 0.5); X.confetti && X.confetti(); X.repaint(); return [r.msg, '트레이드!']; }
        tp.msg = `${r.msg}${r.left != null ? ` (오늘 ${r.left}번 더 제안할 수 있어요)` : ''}`; X.repaint(); return [tp.msg, '거절…'];
      }
      return null;
    };
  }
  if (!document.getElementById('more-css')) { const css = document.createElement('style'); css.id = 'more-css'; css.textContent = `.pt.letter.cp.tpp .pl{max-height:120px}.pt.letter.cp.tpp.tk .pl{max-height:50px}.pt.letter.cp.tpp.tk .ops{max-height:64px!important}.pt.letter.cp .pl.tgrid{display:grid;grid-template-columns:1fr 1fr;gap:3px 6px}.pt.letter.cp .pr img{flex:none}`; document.head.appendChild(css); }
}
