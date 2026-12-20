// 작전판 — 클럽하우스 벽 칠판에 분필로 타순·수비 자리·선발 로테이션·마무리·셋업을 적어요. 이어 하는 게임(rn.js)에서만 켜져요.
// 두 사람을 차례로 누르면 자리가 바뀌어요. '감독 추천대로'를 누르면 감독(엔진 자동 배치)이 다시 짜요.
// 여기서 정한 기용은 본 게임 엔진이 경기마다 그대로 써요(다치거나 2군으로 간 선수 자리만 자동으로 메워요).
// 호출: stadium.html (저장이 있을 때) install(PLACES, RN, X)
const IMG = '../../assets/ui/club/board.webp';
const TABS = [['xi', '타순 · 수비'], ['rot', '선발 로테이션'], ['pen', '불펜']];
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };
const gr = (g) => `<em class="gr g${g}">${g}</em>`;

const CSS = `
.chalk { position: absolute; left: calc(-1 * var(--ox)); right: calc(-1 * var(--ox)); top: calc(-1 * var(--oy)); bottom: calc(-1 * var(--oy)); z-index: 27; display: none; overflow: hidden; background: #e9dcc2; }
.chalk.on { display: block; animation: fade .25s; }
.chalk .bd { position: absolute; left: 50%; top: 50%; width: 100%; aspect-ratio: 16 / 9; transform: translate(-50%, -50%); background: url(${IMG}) center / cover no-repeat; }
.chalk .bd * { box-sizing: border-box; }
.chalk .ck { color: #f6f3e8; text-shadow: 0 0 1px rgba(255,255,255,.7), 1px 1px 0 rgba(0,0,0,.18); }
.chalk .tabs { position: absolute; left: 19%; right: 22%; top: 12.6%; display: flex; justify-content: center; gap: 4%; font-size: 17px; }
.chalk .tabs span { cursor: pointer; opacity: .55; padding: 0 4px 3px; white-space: nowrap; }
.chalk .tabs span.on { opacity: 1; border-bottom: 2.5px solid rgba(255,250,225,.85); border-radius: 0 0 40% 30% / 0 0 6px 4px; }
.chalk .col { position: absolute; top: 20.5%; bottom: 21%; }
.chalk .cl { left: 19.8%; width: 30.4%; display: flex; flex-direction: column; justify-content: space-between; }
.chalk .cr { left: 51.4%; width: 27.6%; }
.chalk .hd { font-size: 12px; opacity: .8; margin-bottom: 4px; }
.chalk .rw { position: relative; display: flex; align-items: center; gap: 6px; height: 10.4%; padding: 0 6px 0 2px; border-radius: 14px; cursor: pointer; font-size: 14px; white-space: nowrap; }
.chalk .rot .rw, .chalk .pens .rw { height: 18%; }
.chalk .rw .mg { flex: none; width: 23px; height: 23px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: 12px; color: #fff;
  background: radial-gradient(circle at 35% 30%, #ff8a7a, #c63b2e 60%, #8a2219); box-shadow: 0 2px 2px rgba(0,0,0,.45), inset 0 -2px 2px rgba(0,0,0,.25); text-shadow: none; }
.chalk .rw:nth-child(even) .mg { background: radial-gradient(circle at 35% 30%, #9be39b, #3e9a4a 60%, #22622b); }
.chalk .rw .na { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; font-weight: normal; }
.chalk .rw .ps { color: #ffe58a; font-size: 13px; }
.chalk .rw .ps.off { color: #ff9b8c; }
.chalk .rw small { font-size: 11px; opacity: .8; width: 34px; text-align: right; }
.chalk .rw .lb { flex: none; font-size: 12px; color: #ffe58a; width: 40px; }
.chalk .rw .nx { position: absolute; right: 100%; margin-right: 4px; font-size: 12px; color: #ffe58a; animation: nx 1s ease-in-out infinite; }
@keyframes nx { 50% { transform: translateX(3px) } }
.chalk .gr { flex: none; display: inline-grid; place-items: center; width: 19px; height: 19px; border-radius: 50%; color: #fff; font-size: 11px; font-style: normal; text-shadow: none; box-shadow: 0 1px 2px rgba(0,0,0,.4); }
.chalk .sel { outline: 2.5px dashed rgba(255,250,220,.95); outline-offset: 1px; background: rgba(255,255,255,.08); }
.chalk .flash { animation: fl .6s; } @keyframes fl { 30% { background: rgba(255,240,170,.35) } }
.chalk .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 8px; max-height: calc(100% - 20px); overflow-y: auto; padding: 7px 3px 6px; scrollbar-width: none; }
.chalk .grid::-webkit-scrollbar { display: none; }
.chalk .pl { position: relative; background: #fbf5e1; border-radius: 3px; padding: 4px 22px 3px 6px; color: #3a2a16; font-size: 12.5px; line-height: 1.25; cursor: pointer; box-shadow: 1px 2px 3px rgba(0,0,0,.35); transform: rotate(-1.2deg); }
.chalk .pl:nth-child(even) { transform: rotate(1.4deg); }
.chalk .pl::before { content: ''; position: absolute; left: 50%; top: -6px; width: 9px; height: 9px; margin-left: -4px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #8fb5ff, #2c58b8 65%); box-shadow: 0 1px 2px rgba(0,0,0,.5); }
.chalk .pl b { font-weight: normal; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.chalk .pl span { font-size: 10.5px; color: #7a5a30; white-space: nowrap; }
.chalk .pl .gr { width: 16px; height: 16px; font-size: 10px; position: absolute; right: 4px; top: 4px; }
.chalk .pl.hurt { opacity: .5; filter: grayscale(.6); cursor: default; }
.chalk .pl.sel { outline-color: #ffe58a; }
.chalk .ft { position: absolute; left: 19%; right: 21.5%; top: 80.2%; display: flex; align-items: center; gap: 10px; font-size: 13px; }
.chalk .ft .sw { display: flex; border: 2px solid rgba(255,250,225,.75); border-radius: 14px; overflow: hidden; }
.chalk .ft .sw span { padding: 3px 9px 2px; cursor: pointer; opacity: .55; white-space: nowrap; }
.chalk .ft .sw span.on { opacity: 1; background: rgba(255,250,225,.18); }
.chalk .ft .st { flex: 1; text-align: center; font-size: 12px; opacity: .85; white-space: nowrap; }
.chalk .ft .rec { flex: none; cursor: pointer; white-space: nowrap; padding: 4px 12px 3px 26px; border-radius: 14px; position: relative; background: linear-gradient(#ffe27a, #e0a92a); color: #4a2a08; text-shadow: none; box-shadow: 0 3px 0 #8a5a10, 0 4px 5px rgba(0,0,0,.35); }
.chalk .ft .rec::before { content: ''; position: absolute; left: 7px; top: 50%; width: 13px; height: 13px; margin-top: -7px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #ff8a7a, #c63b2e 60%); }
.chalk .ft .rec:active { transform: translateY(2px); box-shadow: 0 1px 0 #8a5a10; }
.chalk .x { right: calc(12px + var(--ox)); top: calc(10px + var(--oy)); z-index: 3; }
.chalk .who { position: absolute; left: calc(6px + var(--ox)); bottom: calc(6px + var(--oy)); display: flex; align-items: flex-end; z-index: 3; pointer-events: none; }
.chalk .who img { flex: none; width: 64px; height: 64px; border-radius: 50%; object-fit: cover; object-position: 50% 8%; border: 3px solid #f2c14e; background: radial-gradient(circle at 50% 35%, #fff6dc, #d9b77a); box-shadow: 0 0 0 2px #3a2208, 0 4px 6px rgba(0,0,0,.45); }
.chalk .who .say { margin: 0 0 30px -4px; max-width: 330px; padding: 6px 12px 5px; border-radius: 14px; background: #fffdf5; border: 2.5px solid #3a2208; font-size: 12.5px; line-height: 1.4; box-shadow: 0 3px 0 rgba(58,34,8,.35); transition: opacity .35s; position: relative; }
.chalk .who .say b { font-weight: normal; color: var(--brick); }
.chalk .who .nm { position: absolute; left: 8px; top: -10px; font-size: 10px; }
.chalk .who.quiet .say { opacity: 0; }
`;

export function install(PLACES, R, X) {
  const st = { tab: 'xi', mode: 'order', sel: null };
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const ov = document.createElement('div'); ov.className = 'chalk'; ov.id = 'chalk'; X.$('stage').appendChild(ov);
  let quietT = 0, lastSay = '';
  const who = () => { const m = R.staffOf('manager'); return m ? { img: 'cond', nm: `감독 ${m.name}` } : { img: R.S.rn.sec === 'm' ? 'sec_m' : 'sec_f', nm: '비서' }; };
  const paintSay = () => {
    const w = who(), el = ov.querySelector('.who'); if (!el || !lastSay) return;
    el.innerHTML = `<img src="../../assets/ui/ch/${w.img}.webp" alt=""><div class="say"><span class="nm">${w.nm}</span>${lastSay}</div>`;
  };
  const say = (html) => {
    lastSay = html; paintSay(); const el = ov.querySelector('.who'); if (!el) return;
    el.classList.remove('quiet'); clearTimeout(quietT); quietT = setTimeout(() => el.classList.add('quiet'), 5200);
  };
  const TIP = {
    xi: () => '두 선수를 차례로 누르면 <b>타순</b>이 바뀌어요. 벤치 선수를 누르고 타순의 선수를 누르면 <b>교체</b>돼요.',
    rot: () => '선발 다섯 명이 차례로 던져요. <b>다음▶</b>이 다음 경기 선발이에요. 불펜 투수를 눌러 선발로 넣을 수도 있어요.',
    pen: () => '<b>마무리</b>는 이기는 9회, <b>셋업</b>은 7·8회에 나가요. 경기 중 마무리 투입도 여기서 정한 투수가 나가요.',
  };

  function rows(v) {
    if (st.tab === 'xi') {
      const L = v.lineup.map((p, i) => `<div class="rw ck" data-s="L:${i}"><i class="mg">${i + 1}</i><b class="na">${p.name}</b><span class="ps${p.off ? ' off' : ''}">${p.posKo}${p.off ? '!' : ''}</span>${gr(p.grade)}<small>${p.avg || ''}</small></div>`).join('');
      const B = v.bench.map((p) => `<div class="pl${p.hurt ? ' hurt' : ''}" data-s="B:${p.pid}"><b>${p.name}</b><span>${p.own}${p.hurt ? ' · 부상' : ` · 타격 ${p.hit} 힘 ${p.pow}`}</span>${gr(p.grade)}</div>`).join('');
      return `<div class="col cl">${L}</div><div class="col cr"><div class="hd ck">벤치 · 눌러서 타순에 넣기</div><div class="grid">${B || '<div class="ck" style="font-size:12px;opacity:.7">1군 벤치에 타자가 없어요</div>'}</div></div>`;
    }
    const plates = (list, tag) => list.map((p) => `<div class="pl${p.hurt ? ' hurt' : ''}" data-s="P:${p.pid}"><b>${p.name}</b><span>${tag ? tag + ' · ' : ''}${p.hurt ? '부상' : `구위 ${p.velo} 제구 ${p.ctl}`}</span>${gr(p.grade)}</div>`).join('');
    const line = (p, lb) => `<span class="lb">${lb}</span><b class="na">${p ? p.name : '비어 있음'}</b>${p ? `${gr(p.grade)}<small>${p.era || ''}</small>` : ''}`;
    if (st.tab === 'rot') {
      const L = v.rotation.map((p, i) => `<div class="rw ck" data-s="R:${i}">${i === v.next ? '<span class="nx">다음▶</span>' : ''}<i class="mg">${i + 1}</i>${line(p, '선발')}</div>`).join('');
      return `<div class="col cl rot">${L}</div><div class="col cr"><div class="hd ck">불펜 투수 · 눌러서 선발로</div><div class="grid">${plates(v.pen)}${v.closer ? plates([v.closer], '마무리') : ''}${plates(v.setup, '셋업')}</div></div>`;
    }
    const L = `<div class="rw ck" data-s="C"><i class="mg">S</i>${line(v.closer, '마무리')}</div>` + [0, 1].map((i) => `<div class="rw ck" data-s="S:${i}"><i class="mg">${i + 1}</i>${line(v.setup[i], '셋업')}</div>`).join('');
    return `<div class="col cl pens" style="justify-content:flex-start;gap:6%">${L}</div><div class="col cr"><div class="hd ck">남은 불펜 투수 · 눌러서 바꾸기</div><div class="grid">${plates(v.pen)}</div></div>`;
  }
  function draw(flash) {
    const v = R.lineupView();
    ov.innerHTML = `<div class="bd">
      <div class="tabs ck">${TABS.map(([k, t]) => `<span data-t="${k}" class="${st.tab === k ? 'on' : ''}">${t}</span>`).join('')}</div>
      ${rows(v)}
      <div class="ft ck">${st.tab === 'xi' ? `<div class="sw"><span data-m="order" class="${st.mode === 'order' ? 'on' : ''}">타순 바꾸기</span><span data-m="pos" class="${st.mode === 'pos' ? 'on' : ''}">수비 자리 바꾸기</span></div>` : ''}
        <span class="st">${v.mine ? '구단주님이 정한 기용' : `${v.mgr ? '감독' : '자동'} 추천 그대로`}</span><span class="rec" data-a="rec">감독 추천대로</span></div>
    </div><div class="x" data-a="x">✕</div><div class="who quiet"></div>`;
    paintSay();
    if (st.sel) ov.querySelector(`[data-s="${st.sel}"]`)?.classList.add('sel');
    if (flash) flash.forEach((s) => ov.querySelector(`[data-s="${s}"]`)?.classList.add('flash'));
  }
  const find = (v, s) => {
    const [k, a] = s.split(':');
    if (k === 'L') return v.lineup[+a]; if (k === 'R') return v.rotation[+a]; if (k === 'C') return v.closer; if (k === 'S') return v.setup[+a];
    return [...v.bench, ...v.pen, ...(v.closer ? [v.closer] : []), ...v.setup, ...v.rotation].find((p) => p.pid === a);
  };
  const hurtMsg = (p) => `<b>${p.name}</b>${jo(p.name, '은', '는')} 다쳐서 나을 때까지 못 나가요.`;
  function act(a, b) {
    const v = R.lineupView(), A = find(v, a), Bp = find(v, b), [ka, ia] = a.split(':'), [kb, ib] = b.split(':');
    let msg = null;
    if (st.tab === 'xi') {
      if (ka === 'L' && kb === 'L') {
        if (st.mode === 'pos') { R.swapPos(+ia, +ib); const w = R.lineupView().lineup; msg = `<b>${A.name}</b> ${w[+ia].posKo}, <b>${Bp.name}</b> ${w[+ib].posKo}. ${w[+ia].off || w[+ib].off ? '익숙한 자리가 아니라 수비가 불안할 수 있어요.' : '둘 다 해 본 자리예요.'}`; }
        else { R.swapOrder(+ia, +ib); msg = `<b>${A.name}</b> ${+ib + 1}번, <b>${Bp.name}</b> ${+ia + 1}번으로 바꿨어요.`; }
      } else if ((ka === 'L' && kb === 'B') || (ka === 'B' && kb === 'L')) {
        const i = ka === 'L' ? +ia : +ib, inP = ka === 'B' ? A : Bp, outP = ka === 'L' ? A : Bp;
        if (inP.hurt) { say(hurtMsg(inP)); return false; }
        R.benchIn(i, inP.pid); const w = R.lineupView().lineup[i];
        msg = `<b>${inP.name}</b>${jo(inP.name, '이', '가')} ${i + 1}번 ${w.posKo}로 나가고, <b>${outP.name}</b>${jo(outP.name, '은', '는')} 벤치로 가요.${w.off ? ` 원래 ${w.own}라 수비가 조금 불안해요.` : ''}`;
      } else return 'swap';
    } else if (st.tab === 'rot') {
      if (ka === 'R' && kb === 'R') { R.rotSwap(+ia, +ib); msg = `<b>${A.name}</b> ${+ib + 1}선발, <b>${Bp.name}</b> ${+ia + 1}선발로 바꿨어요.`; }
      else if ((ka === 'R' && kb === 'P') || (ka === 'P' && kb === 'R')) {
        const i = ka === 'R' ? +ia : +ib, inP = ka === 'P' ? A : Bp, outP = ka === 'R' ? A : Bp;
        if (inP.hurt) { say(hurtMsg(inP)); return false; }
        R.pitchIn(`rot:${i}`, inP.pid); msg = `<b>${inP.name}</b>${jo(inP.name, '이', '가')} ${i + 1}선발로 들어가고 <b>${outP.name}</b>${jo(outP.name, '은', '는')} 불펜으로 가요.${inP.sta === 'C' || inP.sta === 'D' ? ' 체력이 약해서 긴 이닝은 힘들 수 있어요.' : ''}`;
      } else return 'swap';
    } else {
      const slot = (k, i) => (k === 'C' ? 'closer' : `setup:${i}`), isSlot = (k) => k === 'C' || k === 'S';
      if ((isSlot(ka) && kb === 'P') || (isSlot(kb) && ka === 'P')) {
        const [sk, si] = ka === 'P' ? [kb, ib] : [ka, ia], inP = ka === 'P' ? A : Bp;
        if (inP.hurt) { say(hurtMsg(inP)); return false; }
        R.pitchIn(slot(sk, si), inP.pid); msg = `<b>${inP.name}</b>${jo(inP.name, '이', '가')} ${sk === 'C' ? '마무리' : '셋업'}를 맡아요.`;
      } else if (isSlot(ka) && isSlot(kb)) {
        if (!A || !Bp) return 'swap'; R.pitchIn(slot(ka, ia), Bp.pid); msg = `<b>${Bp.name}</b>${jo(Bp.name, '과', '와')} <b>${A.name}</b>의 역할을 바꿨어요.`;
      } else return 'swap';
    }
    const nag = R.takeMgrNag(); say(nag ? `${msg}<br>${nag}` : msg); X.play('mitt', 0.35);
    return true;
  }
  ov.addEventListener('click', (e) => {
    e.stopPropagation();
    const t = e.target.closest('[data-t]'), m = e.target.closest('[data-m]'), a = e.target.closest('[data-a]'), s = e.target.closest('[data-s]');
    if (a && a.dataset.a === 'x') { close(); return; }
    if (a && a.dataset.a === 'rec') { R.autoXI(); st.sel = null; draw(); say(R.staffOf('manager') ? '알겠습니다. 제가 짠 대로 다시 적어 둘게요.' : '감독이 없어서 지금 능력대로 자동으로 짰어요.'); X.play('mitt', 0.35); return; }
    if (t) { st.tab = t.dataset.t; st.sel = null; draw(); say(TIP[st.tab]()); return; }
    if (m) { st.mode = m.dataset.m; st.sel = null; draw(); say(st.mode === 'pos' ? '수비 자리 바꾸기예요. 타순은 그대로 두고 <b>두 사람의 수비 자리</b>만 바꿔요.' : '타순 바꾸기예요. 두 사람을 누르면 <b>치는 순서</b>가 바뀌어요.'); return; }
    if (!s) return;
    if (s.classList.contains('hurt') && !st.sel) { say('다친 선수는 나을 때까지 못 나가요.'); return; }
    const k = s.dataset.s;
    if (!st.sel) { st.sel = k; draw(); return; }
    if (st.sel === k) { st.sel = null; draw(); return; }
    const r = act(st.sel, k);
    if (r === 'swap') { st.sel = k; draw(); return; }
    const was = st.sel; st.sel = null; draw(r ? [was, k] : null);
  });
  function open() {
    st.sel = null; lastSay = ''; draw(); ov.classList.add('on'); X.play('mitt', 0.3);
    const m = R.staffOf('manager');
    say(m ? (m.conds?.includes('power') ? `선수 기용 전권을 조건으로 왔습니다. 바꾸시면 서운하지만… 구단주님 뜻이라면요. ${TIP.xi()}` : `${TIP.xi()} 정한 대로 경기에 그대로 나가요.`) : `아직 감독이 없어서 능력대로 자동으로 짜 두었어요. ${TIP.xi()}`);
  }
  function close() { ov.classList.remove('on'); X.repaint(); }

  // 클럽하우스 벽 작전판 깃발 (단계마다 벽 칠판·화이트보드 자리)
  const CH = PLACES.clubhouse;
  CH.info = { ...(CH.info || {}), board: { ico: '📋', name: ['작전판 · 라인업'], open } };
  const BOARD_AT = { 1: [47, 34], 2: [62, 34], 3: [30, 36], 4: [62, 36], 5: [62, 36] };
  const ip = CH.infoPins || {}; CH.infoPins = Object.fromEntries([1, 2, 3, 4, 5].map((lv) => [lv, { ...(ip[lv] || ip.all || {}), board: BOARD_AT[lv] }]));
  return { open, close };
}
