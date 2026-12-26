// 작전판 — 클럽하우스 벽 칠판에 분필로 타순·수비 자리·선발 로테이션·마무리·셋업을 적어요. 이어 하는 게임(rn.js)에서만 켜져요.
// 두 사람을 차례로 누르면 자리가 바뀌어요. '감독 추천대로'를 누르면 감독(엔진 자동 배치)이 다시 짜요.
// 여기서 정한 기용은 본 게임 엔진이 경기마다 그대로 써요(다치거나 2군으로 간 선수 자리만 자동으로 메워요).
// 호출: stadium.html (저장이 있을 때) install(PLACES, RN, X)
import { headShot, bodyShot, C } from './stadium.js';
import { faceOf } from './hire.js';
const IMG = '../../assets/ui/club/board.webp';
const face = (n, pid) => headShot(n, { cap: C.brick, pid });   // 방 안 캐릭터와 같은 얼굴(이름마다 고정)
const fc = (n, pid) => { const u = face(n, pid); return `<i class="fc"${pid ? ` data-card="${pid}"` : ''}${u ? ` style="background-image:url(${u})"` : ''}></i>`; };   // 얼굴을 누르면 선수 카드
const TABS = [['xi', '타순 · 수비'], ['rot', '선발 로테이션'], ['pen', '불펜'], ['ent', '1군 · 2군']];
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };
const gr = (g) => `<em class="gr g${g}">${g}</em>`;
// 칠판 야구장 위 수비 자리 (칠판 야구장 칸 %): 홈 = 아래 가운데
const FPOS = { '포수': [50, 93], '투수': [50, 61], '1루수': [81, 63], '2루수': [68, 27], '유격수': [32, 27], '3루수': [19, 63], '좌익수': [11, 3], '중견수': [50, 0], '우익수': [89, 3], '지명타자': [86, 92] };   // 이름표끼리 안 겹치게 가로·세로 간격을 벌림 (칩 높이 ≈ 운동장 26%)
const FIELD_SVG = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path class="grass" d="M50 98 L4 52 Q50 -8 96 52 Z"/><path d="M50 98 L20 62 L50 30 L80 62 Z"/><path d="M50 98 L2 50 M50 98 L98 50"/><path d="M4 52 Q50 -8 96 52"/><circle cx="50" cy="64" r="3.2"/><path d="M40 75 Q50 58 60 75" style="stroke-dasharray:3 3"/></svg>`;

const CSS = `
#chalk { position: absolute; left: calc(-1 * var(--ox)); right: calc(-1 * var(--ox)); top: calc(-1 * var(--oy)); bottom: calc(-1 * var(--oy)); z-index: 27; display: none; overflow: hidden; background: #e9dcc2; }
#chalk.on { display: block; animation: fade .25s; }
/* 칠판은 화면 높이에 꼭 맞춰요(위 탭·아래 버튼이 어떤 브라우저 높이에서도 안 잘리게). 가로는 화면이 넓으면 조금만 늘려요 */
#chalk::before { content: ''; position: absolute; inset: -30px; background: url(${IMG}) center / cover; filter: blur(12px) brightness(.7); }
.chalk .bd { position: absolute; left: 50%; top: 0; bottom: 0; width: min(100%, calc((390px + 2 * var(--oy)) * 2.05)); transform: translateX(-50%); background: url(${IMG}) center / 100% 100% no-repeat; }
.chalk .fc { flex: none; width: 24px; height: 24px; border-radius: 50%; background: radial-gradient(circle at 50% 35%, #fff6dc, #d9b77a) center / 120% no-repeat; background-position: 50% 30%; border: 1.5px solid rgba(255,250,225,.8); box-shadow: 0 1px 2px rgba(0,0,0,.4); }
.chalk .pl .fc { position: absolute; left: 3px; top: 50%; margin-top: -12px; width: 25px; height: 25px; border-color: #c9a46a; }
.chalk .pl.f { display: flex; align-items: center; gap: 6px; min-height: 34px; padding: 3px 26px 2px 33px; min-width: 0; }   /* 벤치·불펜 카드: 한 줄에 얼굴·이름·정보 (칠판이 좁아도 안 잘리게) */
.chalk .pl.f b { flex: none; } .chalk .pl.f span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.chalk .pl.f, .chalk .pl.f:nth-child(even) { transform: rotate(-.6deg); } .chalk .pl.f:nth-child(even) { transform: rotate(.7deg); }
.chalk .bd * { box-sizing: border-box; }
.chalk .ck { color: #f6f3e8; text-shadow: 0 0 1px rgba(255,255,255,.7), 1px 1px 0 rgba(0,0,0,.18); }
.chalk .tabs { position: absolute; left: 19%; right: 22%; top: 12.6%; display: flex; justify-content: center; gap: 4%; font-size: 17px; }
.chalk .tabs span { cursor: pointer; opacity: .55; padding: 0 4px 3px; white-space: nowrap; position: relative; } .chalk .tabs span::after { content: ''; position: absolute; inset: -10px -6px -6px; }   /* 탭 글씨는 그대로, 누르는 자리는 위아래로 넓게 */
.chalk .tabs span.on { opacity: 1; border-bottom: 2.5px solid rgba(255,250,225,.85); border-radius: 0 0 40% 30% / 0 0 6px 4px; }
.chalk .col { position: absolute; top: 20.5%; bottom: 26%; }
.chalk .cl { left: 19.8%; width: 30.4%; display: grid; grid-template-rows: repeat(9, minmax(0, 1fr)); align-items: center; }
.chalk .cl.rot { grid-template-rows: repeat(5, minmax(0, 1fr)); }
.chalk .cl.pens { grid-template-rows: repeat(3, minmax(0, 1fr)); bottom: 44%; }
.chalk .cr { left: 51.4%; width: 27.6%; }
.chalk .hd { font-size: 12px; opacity: .8; margin-bottom: 4px; }
.chalk .rw { position: relative; display: flex; align-items: center; gap: 6px; height: 92%; min-height: 0; padding: 0 6px 0 2px; border-radius: 14px; cursor: pointer; font-size: 14px; white-space: nowrap; }
.chalk .rot .rw, .chalk .pens .rw { height: 78%; }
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
.chalk .lit { animation: fl .6s; } @keyframes fl { 30% { background: rgba(255,240,170,.35) } }
.chalk .grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px 8px; max-height: calc(100% - 20px); overflow-y: auto; padding: 7px 3px 6px; scrollbar-width: none; }
.chalk .grid::-webkit-scrollbar { display: none; }
.chalk .pl { position: relative; background: #fbf5e1; border-radius: 3px; padding: 4px 22px 3px 6px; color: #3a2a16; font-size: 12.5px; line-height: 1.25; cursor: pointer; box-shadow: 1px 2px 3px rgba(0,0,0,.35); transform: rotate(-1.2deg); }
.chalk .pl:nth-child(even) { transform: rotate(1.4deg); }
.chalk .pl::before { content: ''; position: absolute; left: 50%; top: -6px; width: 9px; height: 9px; margin-left: -4px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #8fb5ff, #2c58b8 65%); box-shadow: 0 1px 2px rgba(0,0,0,.5); }
.chalk .pl b { font-weight: normal; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.chalk .pl span { font-size: 10.5px; color: #7a5a30; white-space: nowrap; }
.chalk .pl .gr { width: 16px; height: 16px; font-size: 10px; position: absolute; right: 4px; top: 4px; }
.chalk .pl.hurt { opacity: .5; filter: grayscale(.6); cursor: default; }
.chalk .pl.sel { outline-color: #ffe58a; }
.chalk .ft { position: absolute; left: 19%; right: 21.5%; top: 82%; display: flex; align-items: center; gap: 10px; font-size: 13px; }
.chalk .ft .sw { display: flex; border: 2px solid rgba(255,250,225,.75); border-radius: 14px; overflow: hidden; }
.chalk .ft .sw span { padding: 3px 9px 2px; cursor: pointer; opacity: .55; white-space: nowrap; }
.chalk .ft .sw span.on { opacity: 1; background: rgba(255,250,225,.18); }
.chalk .ft .st { flex: 1; text-align: center; font-size: 12px; opacity: .85; white-space: nowrap; }
.chalk .ft .rec { flex: none; cursor: pointer; white-space: nowrap; padding: 4px 12px 3px 26px; border-radius: 14px; position: relative; background: linear-gradient(#ffe27a, #e0a92a); color: #4a2a08; text-shadow: none; box-shadow: 0 3px 0 #8a5a10, 0 4px 5px rgba(0,0,0,.35); }
.chalk .ft .rec::before { content: ''; position: absolute; left: 7px; top: 50%; width: 13px; height: 13px; margin-top: -7px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #ff8a7a, #c63b2e 60%); }
.chalk .ft .rec:active { transform: translateY(2px); box-shadow: 0 1px 0 #8a5a10; }
.chalk .backsign { left: calc(8px + var(--ox)); top: calc(8px + var(--oy)); z-index: 3; }   /* 닫기 = 다른 장소와 같은 왼쪽 위 뒤로 가기 */
.chalk .pl::after { content: ''; position: absolute; inset: -4px -3px; }   /* 카드 사이 틈까지 눌리게 */
.chalk .more { position: absolute; left: 0; right: 0; bottom: -2px; height: 26px; display: flex; align-items: flex-end; justify-content: center; font-size: 11.5px; color: #ffe58a; pointer-events: none; background: linear-gradient(transparent, rgba(30,48,36,.85)); border-radius: 0 0 8px 8px; padding-bottom: 2px; }
.dg-ghost { position: fixed; z-index: 99; pointer-events: none; opacity: .94; box-shadow: 0 8px 14px rgba(0,0,0,.45); }
.chalk .drop { outline: 2.5px solid #ffe58a; outline-offset: 2px; }
.chalk .lift { opacity: .35; }
.chalk .fp, .chalk .rw { touch-action: none; } .chalk .pl { touch-action: pan-y; }   /* 운동장·선발 줄은 바로 끌고, 목록 카드는 옆으로 끌면 잡히고 위아래로 밀면 목록이 움직여요 */
.chalk .msg { position: absolute; left: 19.8%; right: 21.5%; top: 73.6%; height: 7.9%; display: flex; align-items: center; gap: 6px; font-size: 11.5px; line-height: 1.22; }
.chalk .msg b { font-weight: normal; color: #ffe58a; }
.chalk .msg .by { flex: none; color: #9fd8ff; }
.chalk .msg .tx { overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.chalk .msg.new .tx { animation: wr .5s steps(8); } @keyframes wr { from { clip-path: inset(0 100% 0 0) } }
.chalk .who { position: absolute; left: calc(8px + var(--ox)); bottom: calc(8px + var(--oy)); z-index: 3; pointer-events: none; }
.chalk .who img { flex: none; width: 58px; height: 58px; border-radius: 50%; object-fit: cover; object-position: 50% 8%; border: 3px solid #f2c14e; background: radial-gradient(circle at 50% 35%, #fff6dc, #d9b77a); box-shadow: 0 0 0 2px #3a2208, 0 4px 6px rgba(0,0,0,.45); }

/* 타순·수비: 칠판에 분필로 그린 야구장 위에 선수가 자기 수비 자리에 서 있어요 (두 손가락으로 칠판 확대·축소, 두 번 누르면 원래대로) */
.chalk .fld { position: absolute; left: 17.5%; width: 44.5%; top: 26%; bottom: 30%; }
.chalk .fld svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.chalk .fld svg path, .chalk .fld svg circle { fill: none; stroke: rgba(250,247,232,.55); stroke-width: 1.6; stroke-linecap: round; filter: drop-shadow(0 0 .6px rgba(255,255,255,.6)); }
.chalk .fld svg .grass { fill: rgba(120,190,120,.10); stroke: rgba(250,247,232,.35); stroke-dasharray: 5 4; }
.chalk .fp { position: absolute; transform: translate(-50%, -62%); display: flex; flex-direction: column; align-items: center; gap: 1px; cursor: pointer; padding: 2px 4px 1px; border-radius: 12px; min-width: 64px; }
.chalk .fp .fc { position: static; width: 27px; height: 27px; margin: 0; border: 2px solid rgba(255,250,225,.9); }
.chalk .fp .mg { position: absolute; left: 6px; top: -2px; width: 19px; height: 19px; font-size: 11px; }
.chalk .fp .nm { all: unset; display: block; font-size: 12px; white-space: nowrap; line-height: 1.1; color: #f6f3e8; padding: 0 3px; border-radius: 5px; background: rgba(28,48,38,.72); }
.chalk .fp .ps { font-size: 9.5px; line-height: 1.05; white-space: nowrap; opacity: .95; padding: 0 3px; border-radius: 4px; background: rgba(28,48,38,.72); }
.chalk .fp .gr { position: absolute; right: 6px; top: -2px; width: 17px; height: 17px; font-size: 10px; }
.chalk .fp .av { font-size: 10px; opacity: .75; line-height: 1; }
.chalk .fp:nth-child(odd) .mg { background: radial-gradient(circle at 35% 30%, #9be39b, #3e9a4a 60%, #22622b); }
.chalk .fp.sel { outline: 2.5px dashed rgba(255,250,220,.95); background: rgba(255,255,255,.1); }
.chalk .cr.wide { left: 63%; width: 17%; }
.chalk .cr.wide .pl.f { padding-right: 20px; } .chalk .cr.wide .pl.f span { display: none; } .chalk .cr.wide .pl.f b { font-size: 12.5px; }
.chalk .bd { transform-origin: 0 0; will-change: transform; }
.chalk .zm { position: absolute; left: 50%; bottom: calc(10px + var(--oy)); transform: translateX(-50%); z-index: 3; font-size: 11px; color: #fff6dc; background: rgba(40,28,14,.6); border-radius: 10px; padding: 2px 8px 1px; pointer-events: none; opacity: 0; transition: opacity .4s; }
.chalk.zoomed .zm { opacity: 1; }
`;

export function install(PLACES, R, X) {
  const st = { tab: 'xi', mode: 'order', sel: null, side: 'P' };
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const ov = document.createElement('div'); ov.className = 'chalk'; ov.id = 'chalk'; X.$('stage').appendChild(ov);
  addEventListener('rn-released', () => { if (ov.classList.contains('on')) { st.sel = null; draw(); } });   // 카드 아래 '방출' 뒤 칠판 다시 그리기
  // 두 손가락으로 칠판 확대·축소(1~2.4배), 확대한 채 한 손가락으로 끌어 옮기기, 두 번 누르면 원래 크기
  const Z = { k: 1, x: 0, y: 0, p0: null, last: 0, drag: null };
  const zApply = () => { const bd = ov.querySelector('.bd'); if (!bd) return; const r = ov.getBoundingClientRect(), b0 = bd.offsetWidth, h0 = bd.offsetHeight;
    Z.x = Math.min(0, Math.max(b0 - b0 * Z.k, Z.x)); Z.y = Math.min(0, Math.max(h0 - h0 * Z.k, Z.y)); if (Z.k <= 1.01) { Z.k = 1; Z.x = Z.y = 0; }
    bd.style.transform = Z.k === 1 ? '' : `translate(calc(-50% + ${Z.x}px), ${Z.y}px) scale(${Z.k})`; if (Z.k === 1) bd.style.transform = ''; ov.classList.toggle('zoomed', Z.k > 1); void r; };
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const sc = () => { const st0 = getComputedStyle(X.$('stage')).transform; const m = st0 && st0 !== 'none' ? new DOMMatrix(st0) : null; return m ? m.a : 1; };
  ov.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) { const bd = ov.querySelector('.bd').getBoundingClientRect(), cx = (e.touches[0].clientX + e.touches[1].clientX) / 2, cy = (e.touches[0].clientY + e.touches[1].clientY) / 2; Z.p0 = { d: dist(e.touches), k: Z.k, x: Z.x, y: Z.y, cx: (cx - bd.left) / sc(), cy: (cy - bd.top) / sc() }; Z.drag = null; e.preventDefault(); }
    else if (e.touches.length === 1 && Z.k > 1) Z.drag = { sx: e.touches[0].clientX, sy: e.touches[0].clientY, x: Z.x, y: Z.y, moved: false };
  }, { passive: false });
  ov.addEventListener('touchmove', (e) => {
    if (Z.p0 && e.touches.length === 2) { const k = Math.min(2.4, Math.max(1, Z.p0.k * dist(e.touches) / Z.p0.d)), f = k / Z.p0.k; Z.k = k; Z.x = Z.p0.x - (Z.p0.cx * (f - 1)); Z.y = Z.p0.y - (Z.p0.cy * (f - 1)); zApply(); e.preventDefault(); }
    else if (Z.drag && e.touches.length === 1) { const dx = (e.touches[0].clientX - Z.drag.sx) / sc(), dy = (e.touches[0].clientY - Z.drag.sy) / sc(); if (Math.abs(dx) + Math.abs(dy) > 6) Z.drag.moved = true; Z.x = Z.drag.x + dx; Z.y = Z.drag.y + dy; zApply(); e.preventDefault(); }
  }, { passive: false });
  ov.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) Z.p0 = null;
    if (!e.touches.length) { const now = Date.now(); if (Z.drag?.moved) { Z.drag = null; ov.__noTap = now; return; } Z.drag = null; if (now - Z.last < 300 && Z.k > 1) { Z.k = 1; zApply(); ov.__noTap = now; } Z.last = now; }
  });
  let lastSay = '';
  const who = () => { const m = R.staffOf('manager'); return m ? { img: 'cond', nm: `감독 ${m.name}` } : { img: R.S.rn.sec === 'm' ? 'sec_m' : 'sec_f', nm: '비서' }; };
  // 감독(없으면 비서)은 칠판 왼쪽 아래 벽에 붙은 사진, 한마디는 칠판 아래쪽에 분필로 (선수 줄을 가리지 않게)
  const paintSay = (fresh) => {
    const w = who(), el = ov.querySelector('.who'), m = ov.querySelector('.msg'); if (!el || !m) return;
    const m0 = R.staffOf('manager'), u = m0 ? headShot(m0.name, { cap: C.navy, shirt: C.navy }) : '';
    el.innerHTML = `<img src="${u || `../../assets/ui/chp/${w.img}.webp?v=2`}" alt="">`;
    m.innerHTML = lastSay ? `<span class="by">${w.nm}:</span><span class="tx">${lastSay}</span>` : '';
    m.classList.toggle('new', !!fresh); if (fresh) { void m.offsetWidth; }
  };
  const say = (html) => { lastSay = html.replace(/<br>/g, ' '); paintSay(true); };
  const TIP = {
    xi: () => '<b>끌어다 놓거나</b> 두 선수를 차례로 누르면 <b>타순</b>이 바뀌고, 벤치 선수를 고르면 <b>교체</b>돼요.',
    rot: () => '다섯 명이 차례로 선발로 나가요. <b>다음▶︎</b>이 다음 경기 선발이고, 불펜 투수를 넣을 수도 있어요.',
    pen: () => '<b>마무리</b>는 이기는 9회, <b>셋업</b>은 7·8회에 나가요. 경기 중 마무리 투입도 이 투수예요.',
    ent: () => '1군 선수를 누르고 2군 선수를 누르면 <b>자리를 바꿔요</b>. 2군으로 내리면 <b>열흘</b> 뒤에 다시 올릴 수 있어요.',
  };

  function rows(v) {
    if (st.tab === 'ent') {
      const e = R.entryView(), f = e.first.filter((p) => p.type === st.side), d = e.fut.filter((p) => p.type === st.side);
      const pl = (p, k) => `<div class="pl f${p.hurt || p.wait ? ' hurt' : ''}" data-s="${k}:${p.pid}">${fc(p.name, p.pid)}<b>${p.name}</b><span>${p.pos} ${p.age}세${p.hurt ? ' · 부상' : p.wait ? ` · ${p.wait}일 뒤` : p.role ? ` · ${p.role}` : ` · 최대 ${p.pot}`}</span>${gr(p.grade)}</div>`;
      return `<div class="col" style="left:19.8%;width:30.4%"><div class="hd ck">1군 ${e.first.length}/${e.max} (투수 ${e.nP} · 야수 ${e.nB})</div><div class="grid">${f.map((p) => pl(p, 'F')).join('')}</div></div>
        <div class="col cr"><div class="hd ck">2군 · 눌러서 바꾸기</div><div class="grid">${d.map((p) => pl(p, 'U')).join('')}</div></div>`;
    }
    if (st.tab === 'xi') {
      // 야구장 모양: 포수는 아래, 외야는 위. 지명타자는 오른쪽 아래 더그아웃 쪽에
      const L = v.lineup.map((p, i) => { const [x, y] = FPOS[p.posKo] || [88, 90]; return `<div class="fp ck" data-s="L:${i}" style="left:${x}%;top:${y}%"><i class="mg">${i + 1}</i>${gr(p.grade)}${fc(p.name, p.pid)}<b class="nm">${p.name}</b><span class="ps${p.off ? ' off' : ''}">${p.posKo}${p.off ? '!' : ''}${p.avg ? ` ${p.avg}` : ''}</span></div>`; }).join('');
      const B = v.bench.map((p) => `<div class="pl f${p.hurt ? ' hurt' : ''}" data-s="B:${p.pid}">${fc(p.name, p.pid)}<b>${p.name}</b><span>${p.own}${p.hurt ? ' · 부상' : ''}</span>${gr(p.grade)}</div>`).join('');
      return `<div class="fld">${FIELD_SVG}${L}</div><div class="col cr wide"><div class="hd ck">벤치 · 눌러서 넣기</div><div class="grid">${B || '<div class="ck" style="font-size:12px;opacity:.7">1군 벤치에 타자가 없어요</div>'}</div></div>`;
    }
    const plates = (list, tag) => list.map((p) => `<div class="pl f${p.hurt ? ' hurt' : ''}" data-s="P:${p.pid}">${fc(p.name, p.pid)}<b>${p.name}</b><span>${tag ? tag + ' · ' : ''}${p.hurt ? '부상' : `구위 ${p.velo} 제구 ${p.ctl}`}</span>${gr(p.grade)}</div>`).join('');
    const line = (p, lb) => `<span class="lb">${lb}</span>${p ? fc(p.name, p.pid) : ''}<b class="na">${p ? p.name : '비어 있음'}</b>${p ? `${gr(p.grade)}<small>${p.era || ''}</small>` : ''}`;
    if (st.tab === 'rot') {
      const L = v.rotation.map((p, i) => `<div class="rw ck" data-s="R:${i}">${i === v.next ? '<span class="nx">다음▶︎</span>' : ''}<i class="mg">${i + 1}</i>${line(p, '선발')}</div>`).join('');
      return `<div class="col cl rot">${L}</div><div class="col cr"><div class="hd ck">불펜 투수 · 눌러서 선발로</div><div class="grid">${plates(v.pen)}${v.closer ? plates([v.closer], '마무리') : ''}${plates(v.setup, '셋업')}</div></div>`;
    }
    const L = `<div class="rw ck" data-s="C"><i class="mg">S</i>${line(v.closer, '마무리')}</div>` + [0, 1].map((i) => `<div class="rw ck" data-s="S:${i}"><i class="mg">${i + 1}</i>${line(v.setup[i], '셋업')}</div>`).join('');
    return `<div class="col cl pens">${L}</div><div class="col cr"><div class="hd ck">남은 불펜 투수 · 눌러서 바꾸기</div><div class="grid">${plates(v.pen)}</div></div>`;
  }
  function draw(flash) {
    const v = R.lineupView();
    ov.innerHTML = `<div class="bd">
      <div class="tabs ck">${TABS.map(([k, t]) => `<span data-t="${k}" class="${st.tab === k ? 'on' : ''}">${t}</span>`).join('')}</div>
      ${rows(v)}
      <div class="msg ck"></div>
      <div class="ft ck">${st.tab === 'ent' ? `<div class="sw"><span data-side="P" class="${st.side === 'P' ? 'on' : ''}">투수</span><span data-side="B" class="${st.side === 'B' ? 'on' : ''}">야수</span></div>` : ''}${st.tab === 'xi' ? `<div class="sw"><span data-m="order" class="${st.mode === 'order' ? 'on' : ''}">타순 바꾸기</span><span data-m="pos" class="${st.mode === 'pos' ? 'on' : ''}">수비 자리 바꾸기</span></div>` : ''}
        <span class="st">${v.mine ? '구단주님이 정한 기용' : `${v.mgr ? '감독' : '자동'} 추천 그대로`}</span><span class="rec" data-a="${st.tab === 'ent' ? 'recE' : 'rec'}">감독 추천대로</span></div>
    </div><div class="hud backsign" data-a="x" title="뒤로"><span class="i back"></span></div><div class="who"></div><div class="zm">두 번 누르면 원래 크기</div>`;
    paintSay(); zApply(); moreHints();
    if (st.sel) ov.querySelector(`[data-s="${st.sel}"]`)?.classList.add('sel');
    if (flash) flash.forEach((s) => ov.querySelector(`[data-s="${s}"]`)?.classList.add('lit'));
  }
  // 목록이 칠판보다 길면 아래에 '▼ n명 더' (밀어서 보기). 끝까지 내리면 사라져요
  function moreHints() {
    for (const g of ov.querySelectorAll('.grid')) {
      const col = g.parentElement; let m = col.querySelector('.more');
      const upd = () => { const items = [...g.children], gb = g.getBoundingClientRect().bottom, hid = items.filter((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2 > gb; }).length;
        if (hid > 0 && g.scrollHeight > g.clientHeight + 4) { if (!m) { m = document.createElement('div'); m.className = 'more ck'; col.appendChild(m); } m.textContent = `▼ ${hid}명 더 · 밀어서 보기`; } else if (m) { m.remove(); m = null; } };
      upd(); g.addEventListener('scroll', upd, { passive: true });
    }
  }
  // 끌어서 바꾸기: 선수를 꾹 잡고 다른 선수 위에 놓으면, 차례로 누른 것과 똑같이 바뀌어요 (누르기 두 번도 그대로 돼요)
  const DG = { el: null, s: null, x0: 0, y0: 0, ghost: null, over: null, id: null };
  ov.addEventListener('pointerdown', (e) => {
    const s = e.target.closest('[data-s]'); if (!s || !e.isPrimary || Z.k > 1) return;
    DG.el = s; DG.s = s.dataset.s; DG.x0 = e.clientX; DG.y0 = e.clientY; DG.ghost = null; DG.id = e.pointerId;
  });
  ov.addEventListener('pointermove', (e) => {
    if (!DG.el || e.pointerId !== DG.id) return;
    if (!DG.ghost) { if (Math.hypot(e.clientX - DG.x0, e.clientY - DG.y0) < 10) return; if (DG.el.classList.contains('hurt')) { DG.el = null; return; }
      const r = DG.el.getBoundingClientRect(); const k = sc(); DG.ghost = document.createElement('div'); DG.ghost.className = 'chalk dg-ghost'; DG.ghost.style.cssText = `display:block;position:fixed;left:0;top:0;width:${r.width / k}px;background:none;overflow:visible;transform-origin:0 0;transform:translate(-50%,-50%) scale(${k * 1.06}) rotate(-3deg);`;
      const cl = DG.el.cloneNode(true); cl.classList.remove('sel', 'lift'); cl.style.position = 'relative'; cl.style.left = cl.style.top = '0'; cl.style.transform = 'none'; DG.ghost.appendChild(cl); document.body.appendChild(DG.ghost); DG.el.classList.add('lift'); try { DG.el.releasePointerCapture?.(e.pointerId); } catch (x) {} }
    e.preventDefault(); DG.ghost.style.left = e.clientX + 'px'; DG.ghost.style.top = e.clientY + 'px'; DG.ghost.style.transformOrigin = '0 0';
    const t = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-s]'); const o = t && t !== DG.el && !t.classList.contains('hurt') ? t : null;
    if (o !== DG.over) { DG.over?.classList.remove('drop'); DG.over = o; o?.classList.add('drop'); }
  }, { passive: false });
  const dgEnd = (e) => {
    if (!DG.el || (e && e.pointerId !== DG.id)) return;
    const was = DG.s, to = DG.over?.dataset.s, moved = !!DG.ghost;
    DG.ghost?.remove(); DG.el.classList.remove('lift'); DG.over?.classList.remove('drop'); DG.el = DG.ghost = DG.over = null;
    if (!moved) return; ov.__noTap = Date.now();
    if (!to) return;
    st.sel = null; const r = act(was, to);
    if (r === 'swap') { st.sel = null; draw(); say(st.tab === 'xi' ? '벤치 선수끼리는 바꿀 게 없어요. 운동장 선수 위에 놓아 주세요.' : '그 둘은 서로 바꿀 수 없어요.'); return; }
    draw(r ? [was, to] : null);
  };
  ov.addEventListener('pointerup', dgEnd); ov.addEventListener('pointercancel', (e) => { if (DG.ghost) dgEnd(e); else DG.el = null; });
  const find = (v, s) => {
    const [k, a] = s.split(':');
    if (k === 'L') return v.lineup[+a]; if (k === 'R') return v.rotation[+a]; if (k === 'C') return v.closer; if (k === 'S') return v.setup[+a];
    return [...v.bench, ...v.pen, ...(v.closer ? [v.closer] : []), ...v.setup, ...v.rotation].find((p) => p.pid === a);
  };
  const hurtMsg = (p) => `<b>${p.name}</b>${jo(p.name, '은', '는')} 다쳐서 나을 때까지 못 나가요.`;
  function act(a, b) {
    const v = R.lineupView(), A = find(v, a), Bp = find(v, b), [ka, ia] = a.split(':'), [kb, ib] = b.split(':');
    let msg = null;
    if (st.tab === 'ent') {
      const [, pa] = a.split(':'), [, pb] = b.split(':');
      if (ka === kb) return 'swap';
      const dn = ka === 'F' ? pa : pb, upP = ka === 'U' ? pa : pb, r = R.entrySwap(dn, upP);
      if (!r.ok) { say(r.msg || '바꿀 수 없어요.'); return false; }
      say(`<b>${r.up}</b>${jo(r.up, '이', '가')} 1군으로 올라오고 <b>${r.down}</b>${jo(r.down, '은', '는')} 2군으로 내려가요.`); X.play('mitt', 0.35); return true;
    }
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
    const nag = R.takeMgrNag(); say(nag || msg); X.play('mitt', 0.35);
    return true;
  }
  ov.addEventListener('click', (e) => {
    e.stopPropagation(); if (ov.__noTap && Date.now() - ov.__noTap < 350) return;
    const cd = e.target.closest('[data-card]'); if (cd) { const c = R.cardOf(cd.dataset.card); if (c && window.openCardBack) { c.imgUrl = bodyShot(c.name, { cap: C.brick }); c.real.coachImg = R.staffOf(c.role) ? faceOf(R.staffOf(c.role).name, c.role) : ''; window.openCardBack(c, document.getElementById('stage') || document.body, false); X.play('mitt', 0.3); } return; }
    const t = e.target.closest('[data-t]'), m = e.target.closest('[data-m]'), a = e.target.closest('[data-a]'), s = e.target.closest('[data-s]');
    if (a && a.dataset.a === 'x') { close(); return; }
    if (a && a.dataset.a === 'recE') { R.entryAuto(); st.sel = null; draw(); say('능력과 몸 상태대로 1군 28명을 다시 짰어요. 타순·로테이션도 새로 짰어요.'); X.play('mitt', 0.35); return; }
    const sd = e.target.closest('[data-side]'); if (sd) { st.side = sd.dataset.side; st.sel = null; draw(); return; }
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
  function open(tab) {
    if (typeof tab === 'string' && TABS.some((x) => x[0] === tab)) st.tab = tab;
    st.sel = null; lastSay = ''; Z.k = 1; draw(); ov.classList.add('on'); requestAnimationFrame(moreHints); X.play('mitt', 0.3);
    const m = R.staffOf('manager');
    if (st.tab !== 'xi') { say(TIP[st.tab]()); return; }
    say(m ? (m.conds?.includes('power') ? '기용 전권을 조건으로 왔어요. 바꾸시면 서운하지만 따를게요.' : TIP.xi()) : `감독이 없어 능력대로 짜 뒀어요. <b>끌어다 놓으면</b> 타순이 바뀌어요.`);
  }
  function close() { const bk = new URLSearchParams(location.search).get('back'); if (bk === 'vs' || bk === 'squad') { location.href = `./hq.html?go=${bk}`; return; } ov.classList.remove('on'); X.repaint(); }   // VS 화면에서 왔으면 다시 VS로

  // 클럽하우스 '라커룸' 깃발 → 작전판 (깃발을 더 늘리지 않고, 선수단이 있는 라커룸에서 바로 칠판으로)
  const CH = PLACES.clubhouse;
  CH.info = { ...(CH.info || {}), roster: { ico: '📋', name: ['라커룸 · 작전판'], open } };
  // 2군 구장: 1군·2군 엔트리 깃발 → 같은 작전판의 '1군 · 2군' 칸
  const FU = PLACES.futures, at = { 1: [40, 30], 2: [14, 66], 3: [26, 82], 4: [12, 52], 5: [26, 58] }, fip = FU.infoPins || {};
  FU.info = { ...(FU.info || {}), entry: { ico: '📋', name: ['1군 · 2군 엔트리'], open: () => open('ent') } };
  FU.infoPins = Object.fromEntries([1, 2, 3, 4, 5].map((lv) => [lv, { ...(fip[lv] || fip.all || {}), entry: at[lv] }]));
  return { open, close };
}
