// 훈련장 — 이어 하는 게임(rn.js)에서만 켜져요. 그림 속 칠판에 이번 주 훈련표, 코치 옆 말풍선 카드에서 선수 한 명씩 훈련을 골라요.
//   기본은 '감독에게 맡기기'(담당 코치 눈으로 고름). 직접 고른 선수만 그 훈련으로 가고, 칠판 강도 줄을 누르면 팀 전체 강도가 바뀌어요.
//   훈련은 본 게임 엔진(p.focus·settings.intensity)이 그대로 써서 성장·피로·부상에 실제로 반영돼요.
// 호출: stadium.html install(PLACES, R, X)  X = { play, tip, repaint }
import { at2, tapAt, TR_BOARD } from './places.js';
import { headShot, C } from './stadium.js';

export function install(PLACES, R, X) {
  const T = PLACES.train; if (!T || !R.trView) return;
  if (!document.getElementById('tr-css')) { const css = document.createElement('style'); css.id = 'tr-css'; css.textContent = `
.pt.trc{transform:translate(-50%,-100%);width:252px;background:#fffaf0;border:2.5px solid #5a3a1e;border-radius:14px;padding:6px 8px 7px;box-shadow:0 4px 0 rgba(60,30,10,.35);color:#3e2414;font-size:11px;line-height:1.25}
.pt.trc::after{content:'';position:absolute;left:62%;bottom:-11px;border:8px solid transparent;border-top:10px solid #5a3a1e;border-bottom:0}
.pt.trc .trh{display:flex;align-items:center;gap:5px}
.pt.trc .nv{flex:none;width:40px;height:40px;border-radius:12px;background:#f1e2bf;border:2px solid #c9a86a;display:grid;place-items:center;position:relative}
.pt.trc .nv svg{width:16px;height:16px}
.pt.trc .fc{flex:none;width:38px;height:38px;border-radius:50%;background:#f4e7c9 center/cover;border:2px solid #c9a86a}
.pt.trc .trn{flex:1;min-width:0;text-align:left}.pt.trc .trn b{font-size:13.5px;color:#a8343a;font-weight:normal}.pt.trc .trn small{font-size:10.5px;color:#6a5338}
.pt.trc .trn em{display:block;font-style:normal;font-size:10px;color:#8a6a3a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pt.trc .rc{margin:5px 1px 4px;font-size:10.5px;color:#5a4028;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pt.trc .rc b{color:#2f6a9a;font-weight:normal}.pt.trc .rc.own b{color:#a8343a}
.pt.trc .ops{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
.pt.trc .op{height:40px;border-radius:10px;border:2px solid #e2d3b0;background:#fff;display:grid;place-items:center;font-size:12px;position:relative}
.pt.trc .op.on{border-color:#a8343a;background:#ffe9d6;color:#a8343a}.pt.trc .op.rec::before{content:'추천';position:absolute;top:-6px;right:-3px;font-size:8.5px;background:#2f6a9a;color:#fff;border-radius:6px;padding:1px 4px 0}
.pt.trc .op.no{opacity:.4}
.pt.trc .ft{display:flex;align-items:center;gap:6px;margin-top:6px}
.pt.trc .au{flex:none;height:36px;padding:0 10px;border-radius:18px;border:2px solid #2f6a9a;color:#2f6a9a;background:#fff;display:grid;place-items:center;font-size:11.5px;position:relative}
.pt.trc .au.on{background:#2f6a9a;color:#fff}
.pt.trc .au::after,.pt.trc .nv::after{content:'';position:absolute;inset:-4px}
.pt.trc .rk{flex:1;font-size:10px;color:#6a5338;text-align:right}.pt.trc .rk b{font-weight:normal;color:#c0392b}.pt.trc .rk i{font-style:normal;color:#2f7d3a}
.pt.trc .sp{margin:6px 0 2px;padding:8px 6px;border-radius:10px;background:#f1e2bf;font-size:11.5px}
.pt.chalk.tap.int{padding:5px 8px;margin:-5px -8px;border-radius:8px;border:1.5px dashed rgba(255,255,255,.45)}
.pt.chalk.tap.int::after{content:'';position:absolute;inset:-12px -8px}
.pt.chalk .on{color:#ffe58a;text-decoration:underline}`; document.head.appendChild(css); }
  T.lines = { ...T.lines, co: ['이번 주 훈련표 붙였어요', '쉬는 것도 훈련이야', '자세부터 다시!'] };
  let cur = null;
  const esc = (s) => String(s ?? '').replace(/</g, '&lt;');
  const arrow = (d) => `<svg viewBox="0 0 16 16"><path d="${d < 0 ? 'M11 2 4 8l7 6z' : 'M5 2l7 6-7 6z'}" fill="#7a4a1e"/></svg>`;
  const STN = { cage: '타격', pitchlab: '투구', agility: '수비', track: '주루·체력', recovery: '휴식' };
  const names = () => { const b = R.trBoard(); for (const k of Object.keys(STN)) if (T.info[k]) T.info[k].name = [`${STN[k]} · ${b.cnt[k]}명`]; return b; };
  names();
  const refresh = () => { names(); X.repaint(); };
  T.tips = Object.fromEntries([1, 2, 3, 4, 5].map((lv) => [lv, [
    '코치 옆 카드에서 선수마다 이번 주 훈련을 고를 수 있어요. 고르지 않은 선수는 감독이 알아서 정해요.',
    '칠판의 강도 줄을 누르면 팀 전체 훈련 강도가 바뀌어요. 세게 하면 빨리 크지만 지치고 다치기 쉬워요.',
    ...(T.tips?.[lv] || []).slice(lv === 1 ? 1 : 0),
  ]]));
  T.paint = (c) => {
    const B = TR_BOARD[c.lv - 1], st = B.s ? `--s:${B.s}` : '', b = names(), n = b.cnt;
    const ints = [['light', '가볍게'], ['normal', '보통'], ['hard', '세게']].map(([k, ko]) => (k === b.it ? `<span class="on">${ko}</span>` : ko)).join(' · ');
    const cnt = `타${n.cage} · 투${n.pitchlab} · 수${n.agility} · 주${n.track} · 휴${n.recovery}`;
    let out = B.short
      ? at2(c, B.x, B.y[0], '이번 주 훈련', 'chalk t', st) + tapAt(c, B.x, B.y[1], ints, 'chalk int', 'tr:int', st) + at2(c, B.x, B.y[2], cnt, 'chalk', st)
      : at2(c, B.x, B.y[0], '이번 주 훈련표', 'chalk t', st) + tapAt(c, B.x, B.y[1], `강도 ${ints}`, 'chalk int', 'tr:int', st)
        + [0, 1].map((i) => at2(c, B.x, B.y[2 + i], b.rows[i] ? `${esc(b.rows[i].name)} · <span class="y">${b.rows[i].ko}</span>` : i === 0 ? (b.own ? '' : '나머지는 감독이 정해요') : '', 'chalk', st)).join('')
        + at2(c, B.x, B.y[4], cnt, 'chalk', st);
    const v = R.trView(cur); if (!v) return out; cur = v.pid;
    const face = headShot(v.name, { cap: C.brick });
    const lvKo = v.level === 2 ? '2군' : '1군', sub = `#${v.num} · ${esc(v.pos)} · ${lvKo} · ${v.age}세`;
    const state = v.inj ? `부상 ${esc(v.inj.n)} ${v.inj.w}주` : `컨디션 ${v.cond}`;
    let body;
    if (v.special) body = `<div class="sp">지금은 <b>${v.special}</b>이라 그 훈련을 이어 가요.</div>`;
    else if (v.inj) body = `<div class="sp">다친 몸부터 고쳐요. 나으면 다시 고를 수 있어요.</div>`;
    else {
      const rc = v.own ? `<div class="rc own">직접 고름 <b>${R.TR_KO[v.own]}</b> · 감독 추천은 ${R.TR_KO[v.rec.f]}</div>` : `<div class="rc">감독 추천 <b>${R.TR_KO[v.rec.f]}</b> · ${esc(v.rec.why)}</div>`;
      body = rc + `<div class="ops">${v.opts.map((o) => `<span class="tap op${v.now === o.k ? ' on' : ''}${!v.own && v.rec.f === o.k ? '' : v.rec.f === o.k ? ' rec' : ''}" data-tap="tr:f:${o.k}">${o.ko}</span>`).join('')}</div>`
        + `<div class="ft"><span class="tap au${v.own ? '' : ' on'}" data-tap="tr:auto">감독에게 맡기기</span><span class="rk">성장 <i>${v.speed}</i> · 한 달 부상 <b>${v.risk}</b></span></div>`;
    }
    out += at2(c, 21, 73, `<div class="trh"><span class="tap nv" data-tap="tr:prev">${arrow(-1)}</span><span class="fc"${face ? ` style="background-image:url(${face})"` : ''}></span><div class="trn"><b>${esc(v.name)}</b> <small>${sub}</small><em>${v.i + 1}/${v.n} · ${state} · ${esc(v.coach)}</em></div><span class="tap nv" data-tap="tr:next">${arrow(1)}</span></div>${body}`, 'trc');
    return out;
  };
  T.tap = (k) => {
    if (!k.startsWith('tr:')) return null;
    const L = R.trList(), i = Math.max(0, L.indexOf(cur));
    if (k === 'tr:prev' || k === 'tr:next') { cur = L[(i + (k === 'tr:next' ? 1 : -1) + L.length) % L.length]; X.repaint(); return null; }
    if (k === 'tr:int') { const o = ['light', 'normal', 'hard'], nx = o[(o.indexOf(R.trBoard().it) + 1) % 3]; R.trSetInt(nx); X.play?.('mitt', 0.3); refresh();
      X.tip(nx === 'hard' ? '이번 주부터 <b>세게</b> 해요. 빨리 크지만 많이 지치고 다치기 쉬워요.' : nx === 'light' ? '이번 주부터 <b>가볍게</b> 해요. 덜 크지만 덜 지치고 잘 안 다쳐요.' : '이번 주부터 <b>보통</b> 강도로 해요.'); return null; }
    const v = R.trView(cur); if (!v || v.special || v.inj) return null;
    if (k === 'tr:auto') { const w = R.trSet(cur, 'auto'); refresh(); X.tip(`<b>${esc(w.name)}</b> 훈련은 감독에게 맡겼어요. 이번 주는 <b>${R.TR_KO[w.now]}</b>이에요.`); return null; }
    const f = k.slice(5), w = R.trSet(cur, f); refresh();
    X.tip(f === 'rest' ? `<b>${esc(w.name)}</b>, 이번 주는 쉬어요. 컨디션이 돌아와요.` : `<b>${esc(w.name)}</b>, 이번 주는 <b>${R.TR_KO[f]}</b> 훈련이에요.${f !== w.rec.f ? ` 감독은 ${R.TR_KO[w.rec.f]}을(를) 권했어요.` : ''}`);
    return null;
  };
}
