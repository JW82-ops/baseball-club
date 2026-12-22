// 시범경기 하이라이트 — 이어 하는 게임(rn.js)에서만. 홈 구장에서 10경기를 한 경기씩:
//   '직접 보기'(경기 화면, 승부처 3D) 또는 '결과만' → 경기마다 하이라이트 종이(득점 장면·캠프에서 키운 선수·코치 한마디)
//   → 10경기 뒤 '개막 엔트리 회의'(감독 제안: 올릴 선수·내릴 선수, 하나씩 빼거나 그대로) → 개막 준비. 순위·기록엔 안 들어가요.
// 호출: stadium.html install(PLACES, RN, X)  (camp2.js의 .pt.letter.cp 종이 모양을 같이 써요)
import { faceOf } from './hire.js';

const gr = (g) => (g ? `<span class="gr g${g}">${g}</span>` : '');
export function install(PLACES, R, X) {
  const st = { open: null, plan: false };
  try { st.seen = +sessionStorage.getItem('rn_exh_seen') || 0; } catch (e) { st.seen = 0; }
  if (!document.getElementById('xh-css')) { const css = document.createElement('style'); css.id = 'xh-css'; css.textContent = `
#paint .offnav .st.x10 i{font-size:9px;padding:2px 0 1px}#paint .offnav .st.x10 i.w{background:#2f7d3a;color:#fff}#paint .offnav .st.x10 i.l{background:#7a2a2a;color:#f3c8c0}#paint .offnav .st.x10 i.d{background:#7a6a4a;color:#fff}
.pt.letter.cp .sc{display:flex;align-items:center;justify-content:center;gap:10px;font-size:15px;margin:2px 0 4px;color:#1b2a52}.pt.letter.cp .sc b{font-weight:normal;font-size:22px;color:#3e2414}.pt.letter.cp .sc em{font-style:normal;font-size:12px;color:#fff;border-radius:8px;padding:2px 8px 1px;background:#7a6a4a}.pt.letter.cp .sc em.w{background:#2f7d3a}.pt.letter.cp .sc em.l{background:#a8343a}
.pt.letter.cp .hl{display:flex;flex-direction:column;gap:2px;margin:2px 0 4px}.pt.letter.cp .hl div{display:flex;gap:6px;align-items:baseline;font-size:11.5px;line-height:1.3;color:#3e2414}.pt.letter.cp .hl i{flex:none;font-style:normal;font-size:10px;color:#fff;background:#3d5a8a;border-radius:6px;padding:1px 5px 0;min-width:34px;text-align:center}.pt.letter.cp .hl div.them i{background:#8a7a6a}.pt.letter.cp .hl div.hr span{color:#8b2431}
.pt.letter.cp .mv{display:flex;align-items:center;gap:6px;font-size:11.5px;background:rgba(255,255,255,.85);border:1.5px solid #c9b48a;border-radius:8px;padding:3px 7px;margin:3px 0}.pt.letter.cp .mv.off{opacity:.55;text-decoration:line-through;border-style:dashed}.pt.letter.cp .mv .u{color:#2f7d3a}.pt.letter.cp .mv .d{color:#a8343a}.pt.letter.cp .mv small{margin-left:auto;font-size:10px;color:#7a6a4a;white-space:nowrap}.pt.letter.cp .mv u{text-decoration:none;font-size:10px;color:#2c6aa0;border:1.5px solid #2c6aa0;border-radius:8px;padding:1px 6px 0;background:#fff;white-space:nowrap}`; document.head.appendChild(css); }
  const opRow = (o) => `<div class="op v${o.verdict ?? 0}"><img src="${faceOf(o.name, o.role)}" alt=""><span><em>${o.ko} ${o.name} ${gr(o.grade)}${o.pname ? ` · ${o.pname} ${o.line}` : ''}</em><br>${o.say}</span></div>`;
  const resK = (g) => (g.us > g.them ? 'w' : g.us < g.them ? 'l' : 'd');
  const SP = PLACES.stadium; if (!SP) return;
  const p0 = SP.paint, t0 = SP.tap, tips0 = SP.tips;
  SP.paint = (c) => {
    let s = p0 ? p0(c) : '';
    const I = R.exhInfo(); if (!I) return s;
    const done = I.res.filter(Boolean).length;
    if (st.open == null && done > st.seen) { st.open = done - 1; st.seen = done; try { sessionStorage.setItem('rn_exh_seen', done); } catch (e) {} }
    const nx = I.sched[I.next];
    s += `<div class="pt offnav"><div class="st x10">${I.sched.map((_, i) => { const g = I.res[i]; return `<i class="${g ? resK(g) : i === I.next ? 'on' : ''}">${g ? { w: '승', l: '패', d: '무' }[resK(g)] : i + 1}</i>`; }).join('')}</div>
      ${I.next < I.n ? `<b class="tap hot" data-tap="xlive">${I.next + 1}차전 직접 보기 ▸</b><b class="tap" data-tap="xsim">결과만 보기 ▸</b><b class="tap" data-tap="xall">남은 경기 결과만 ▸</b>
      <small>vs ${nx.opp.short} · ${nx.home ? '우리 구장' : '원정'} · ${I.w}승 ${I.l}패${I.d ? ` ${I.d}무` : ''}</small>`
      : `<b class="tap hot" data-tap="xplan">개막 엔트리 회의 ▸</b><small>시범경기 ${I.w}승 ${I.l}패${I.d ? ` ${I.d}무` : ''} · 순위엔 안 들어가요</small>`}</div>`;
    if (st.plan && I.next >= I.n) { document.body.classList.add('reading'); return s + planPaper(I); }
    const g = st.open != null ? I.res[st.open] : null;
    if (g) { document.body.classList.add('reading'); s += gamePaper(I, g); }
    else if (done) { const [x, y] = c.at(64, 86); s += `<div class="pt cpclip tap" data-tap="xopen" style="left:${x}px;top:${y}px"><b>시범경기 기록</b>${done}/${I.n}경기</div>`; }
    return s;
  };
  function gamePaper(I, g) {
    const me = R.me(), k = resK(g), more = I.next < I.n;
    const hl = g.hl.length ? `<div class="hl">${g.hl.map((h) => `<div class="${h.us ? '' : 'them'}${h.hr ? ' hr' : ''}"><i>${h.inn || (h.k ? '투구' : '')}</i><span>${h.t}</span></div>`).join('')}</div>` : '<div class="sub">큰 장면 없이 조용한 경기였어요.</div>';
    return `<div class="pt letter cp"><div class="ttl">시범경기 ${g.i + 1}차전<small>vs ${g.opp.name} · ${g.home ? '우리 구장' : '원정'}${I.focus.bat || I.focus.pit ? ` · 캠프 특별 지도 ${[I.focus.bat, I.focus.pit].filter(Boolean).join('·')}` : ''}</small></div>
      <div class="sc">${me.short} <b>${g.us} : ${g.them}</b> ${g.opp.short} <em class="${k}">${{ w: '승', l: '패', d: '무' }[k]}</em></div>
      ${hl}<div class="ops">${g.notes.map(opRow).join('')}</div>
      <div class="bt">${more ? '<b class="tap hot" data-tap="xlive">다음 경기 직접 보기 ▸</b><b class="tap" data-tap="xsim">결과만 ▸</b>' : '<b class="tap hot" data-tap="xplan">개막 엔트리 회의 ▸</b>'}<b class="tap" data-tap="xx">덮기</b></div></div>`;
  }
  function planPaper(I) {
    const P = R.exhPlan(); if (!P) return '';
    const M = P.mgr, rows = P.moves.map((m, i) => `<div class="mv tap${m.keep ? '' : ' off'}" data-tap="xt:${i}"><span class="u">▲ ${m.upN} ${gr(m.upG)} ${m.upPos}</span><span class="d">▼ ${m.downN} ${gr(m.downG)}</span><small>${m.why}</small><u>${m.keep ? '빼기' : '넣기'}</u></div>`).join('');
    return `<div class="pt letter cp"><div class="ttl">개막 엔트리 회의<small>${M ? `감독 ${M.name} · 보는 눈 ${M.eye}${M.eye < 58 ? ' (틀릴 수 있어요)' : ''}` : '감독 없음'} · 시범경기 ${I.w}승 ${I.l}패</small></div>
      ${M ? `<div class="sub">${P.moves.length ? `감독이 시범경기와 캠프를 보고 엔트리를 이렇게 바꾸자고 해요. 줄을 누르면 빼거나 다시 넣어요.` : '감독: "지금 엔트리 그대로 개막하겠습니다."'}</div>` : '<div class="sub">감독이 없어서 지금 엔트리 그대로 가요.</div>'}
      <div class="pl">${rows}</div>
      <div class="bt"><b class="tap hot" data-tap="xok">이대로 개막 엔트리 확정 ▸</b><b class="tap" data-tap="xpx">덮기</b></div></div>`;
  }
  SP.tap = (k, c) => {
    const I = R.exhInfo();
    if (I) {
      if (k === 'xlive') { X.go('./match.html?rn=1&type=exh&from=hq'); return null; }
      if (k === 'xsim') { const g = R.exhSim(); if (g) { st.open = g.i; st.seen = g.i + 1; try { sessionStorage.setItem('rn_exh_seen', st.seen); } catch (e) {} } X.play(g && g.us > g.them ? 'cheer' : 'mitt', 0.4); X.repaint(); return g ? [`시범경기 ${g.i + 1}차전 ${g.us} : ${g.them}. 하이라이트 종이를 펼쳤어요.`, g.us > g.them ? '이겼다!' : '다음엔!'] : null; }
      if (k === 'xall') { let g, n = 0; while ((g = R.exhSim())) { n++; st.open = g.i; } st.seen = st.open + 1; try { sessionStorage.setItem('rn_exh_seen', st.seen); } catch (e) {} X.repaint(); return [`남은 ${n}경기를 결과만 봤어요. 마지막 경기 하이라이트예요.`, '시범경기 끝!']; }
      if (k === 'xopen') { st.open = I.res.filter(Boolean).length - 1; X.repaint(); return null; }
      if (k === 'xx') { st.open = -1; X.repaint(); return null; }
      if (k === 'xplan') { st.plan = true; st.open = -1; X.repaint(); return null; }
      if (k === 'xpx') { st.plan = false; X.repaint(); return null; }
      if (k.startsWith('xt:')) { R.exhToggle(+k.slice(3)); X.repaint(); return null; }
      if (k === 'xok') { const e = R.exhConfirm(); if (e) { X.play('homerun', 0.5); setTimeout(() => X.go('./hq.html'), 700); return [`개막 엔트리 확정! ${e.moved.length ? e.moved.map((x) => `<b>${x.up}</b> 1군`).join(', ') + '.' : '엔트리는 그대로예요.'} 사무실로 돌아가 개막을 준비해요.`, '개막이다!']; } return null; }
    }
    return t0 ? t0(k, c) : null;
  };
  SP.tips = new Proxy(tips0 || {}, { get: (o, key) => {
    const I = R.exhInfo();
    if (I) return I.next < I.n ? [`시범경기 ${I.next + 1}차전이에요. <b>직접 보기</b>는 경기 화면에서 승부처만 3D로, <b>결과만</b>은 바로 하이라이트 종이로 봐요. 순위엔 안 들어가요.`, '캠프에서 특별 지도한 선수도 감독이 기회를 줘요. 하이라이트 종이에 코치 한마디가 있어요.'] : ['10경기 끝! 오른쪽 <b>개막 엔트리 회의</b>에서 감독 제안을 보고 정해요.'];
    return o[key] || o.all;
  } });
}
