// 코치진·육성 — 이어 하는 게임(rn.js)에서만 켜져요.
//   캠프지(스프링캠프 장소): 개막 준비 때 장소·훈련 방향을 코치진 회의로 정하고 출발 → 6주를 한 주씩 넘기며 코치 보고·특별 지도 → 시범경기.
//   2군 구장: '승격 회의' 깃발 → 2군 감독이 올릴 선수를, 감독이 내릴 선수를 짚고, 코치가 한마디. 올리고 내리는 건 구단주가 정해요.
// 호출: stadium.html install(PLACES, RN, X)
import { faceOf } from './hire.js';
import { headShot, C } from './stadium.js';

const M16 = '../../assets/ui/m16/';
const gr = (g) => (g ? `<span class="gr g${g}">${g}</span>` : '');
const TH_ICO = { fitness: 'i_weight', skill: 'i_cage', defense: 'i_agility', team: 'i_cheer' };
const TH_POS = [[9, 31], [9, 45], [9, 59], [9, 73]];   // 왼쪽 울타리 쪽 팻말 4개 (판 그림 %)
const LOC_FLAG = { home: 'f_kr', okinawa: 'f_jp', australia: 'f_au', arizona: 'f_us' };
const won = (m) => { m = Math.round(m || 0); const e = Math.floor(m / 10000), r = m % 10000; return e ? `${e}억${r ? ` ${r.toLocaleString()}만` : ''}` : r ? `${r.toLocaleString()}만` : '무료'; };

// ── 전지훈련 사진 연출: 출발 → 도착 → 주차마다 훈련 사진이 겹쳐 지나가요 (assets/ui/trip, Higgsfield 실사 사진) ──
const TRIP = '../../assets/ui/trip/';
const LOC_KO = { home: '국내 고흥', okinawa: '일본 오키나와', australia: '호주 멜버른', arizona: '미국 애리조나' };
function tripCss() {
  if (document.getElementById('trip-css')) return;
  const c = document.createElement('style'); c.id = 'trip-css'; c.textContent = `
#trip{position:fixed;inset:0;z-index:95;background:#000;overflow:hidden;opacity:0;transition:opacity .45s;font-family:'Cafe24Ssurround','Jua',sans-serif}#trip.on{opacity:1}
#trip .tph{position:absolute;inset:-4%;background:center/cover no-repeat;opacity:0;transition:opacity 1.1s ease}#trip .tph.on{opacity:1;animation:kb 7s ease-out forwards}
#trip .tph.r.on{animation-name:kb2}@keyframes kb{from{transform:scale(1.02) translate(1.5%,0)}to{transform:scale(1.13) translate(-1.5%,-1%)}}@keyframes kb2{from{transform:scale(1.13) translate(-1%,1%)}to{transform:scale(1.03) translate(1.2%,0)}}
#trip:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.35) 0,rgba(0,0,0,0) 22%,rgba(0,0,0,0) 52%,rgba(0,0,0,.78) 100%);pointer-events:none}
#trip .tcap{position:absolute;left:max(28px,env(safe-area-inset-left));right:28px;bottom:max(22px,env(safe-area-inset-bottom));z-index:2;color:#fff3d8;text-shadow:0 2px 6px rgba(0,0,0,.6);transition:opacity .5s,transform .5s}#trip .tcap.out{opacity:0;transform:translateY(10px)}
#trip .tcap .ttg{display:inline-flex;align-items:center;gap:6px;font-size:13px;padding:4px 11px 3px 6px;border-radius:14px;background:rgba(168,52,58,.92);color:#fff;text-shadow:none;margin-bottom:6px}#trip .tcap .ttg img{width:22px;height:22px;border-radius:50%}
#trip .tcap h2{font-weight:normal;font-size:clamp(24px,5.2vh + 1vw,40px);line-height:1.15;margin:0}#trip .tcap p{font-size:clamp(12px,2.6vh + .3vw,17px);margin:4px 0 0;opacity:.95;max-width:70vw}
#trip .tsk{position:absolute;right:max(16px,env(safe-area-inset-right));top:14px;z-index:3;color:#fff;font-size:13px;padding:5px 12px 4px;border-radius:14px;background:rgba(0,0,0,.45);border:1.5px solid rgba(255,255,255,.5)}
#trip .tdots{position:absolute;left:50%;top:16px;z-index:3;transform:translateX(-50%);display:flex;gap:6px}#trip .tdots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.35)}#trip .tdots i.on{background:#ffcf3d}
#trip .tfilm{position:absolute;inset:0;z-index:1;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px);mix-blend-mode:overlay}`;
  document.head.appendChild(c);
}
export function tripPreload(list) { for (const f of list) { const i = new Image(); i.src = TRIP + f + '.webp'; } }
// slides: [{img, tag, flag, title, sub, ms}] — 누르면 다음 장, '건너뛰기'는 끝까지. 끝나면 done()
export function trip(slides, done, play) {
  tripCss(); document.getElementById('trip')?.remove();
  const el = document.createElement('div'); el.id = 'trip';
  el.innerHTML = `<div class="tph"></div><div class="tph r"></div><div class="tfilm"></div><div class="tdots">${slides.length > 1 ? slides.map(() => '<i></i>').join('') : ''}</div><b class="tsk">건너뛰기 ▸</b><div class="tcap out"></div>`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
  const ph = el.querySelectorAll('.tph'), cap = el.querySelector('.tcap'), dots = el.querySelectorAll('.tdots i');
  let i = -1, t = null, over = false, flip = 0;
  const end = () => { if (over) return; over = true; clearTimeout(t); el.classList.remove('on'); setTimeout(() => { el.remove(); done && done(); }, 480); };
  const next = () => {
    clearTimeout(t); i++; if (i >= slides.length) return end();
    const s = slides[i], cur = ph[flip], old = ph[1 - flip]; flip = 1 - flip;
    cur.style.backgroundImage = `url(${TRIP}${s.img}.webp)`; cur.classList.remove('on'); void cur.offsetWidth; cur.classList.add('on'); old.classList.remove('on');
    cap.classList.add('out');
    setTimeout(() => { cap.innerHTML = `${s.tag ? `<span class="ttg">${s.flag ? `<img src="${M16}${s.flag}.webp" alt="">` : ''}${s.tag}</span>` : ''}<h2>${s.title}</h2>${s.sub ? `<p>${s.sub}</p>` : ''}`; cap.classList.remove('out'); }, i ? 380 : 120);
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    if (s.sfx && play) play(s.sfx, 0.4);
    t = setTimeout(next, s.ms || 2800);
  };
  el.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('.tsk')) end(); else next(); });
  next();
}
const plain = (h) => String(h || '').replace(/<[^>]+>/g, '');
function tripGo(loc, theme, team, paid) {
  const air = loc !== 'home', L = LOC_KO[loc] || loc, f = LOC_FLAG[loc];
  return [
    air ? { img: 'dep_air', tag: '출국', flag: 'f_kr', title: `${team} 스프링캠프 출발`, sub: `인천국제공항 ▸ ${L} · 6주 동안 ${theme}${paid ? ` · 비용 ${won(paid)}` : ''}`, ms: 3000, sfx: 'cheer' }
      : { img: 'dep_bus', tag: '출발', flag: 'f_kr', title: `${team} 스프링캠프 출발`, sub: `구단 버스로 ${L}까지 · 6주 동안 ${theme}`, ms: 3000, sfx: 'cheer' },
    { img: `arr_${loc}`, tag: '도착', flag: f, title: `${L} 도착!`, sub: { home: '바닷바람이 차지만 집중하기 좋은 곳이에요.', okinawa: '따뜻한 날씨, 연습 경기 상대도 많아요.', australia: '한여름이에요. 몸이 빨리 올라와요.', arizona: '최고의 시설이 기다리고 있어요.' }[loc] || '', ms: 3000 },
  ];
}
function tripWeek(loc, w, n, theme, note) {
  const L = LOC_KO[loc] || loc;
  return { img: `tr_${loc}_${(w - 1) % 3}`, tag: `${L} · ${w}/${n}주`, flag: LOC_FLAG[loc], title: `${w}주차 훈련 · ${theme}`, sub: note ? plain(note) : '', ms: 2600, sfx: 'mitt' };
}

export function install(PLACES, R, X) {
  const st = { ops: false, jr: true, meet: false, up: null, down: undefined, msg: '' };
  if (!document.getElementById('cp-css')) { const css = document.createElement('style'); css.id = 'cp-css'; css.textContent = `
#paint .pt.thsign{transform:translate(-50%,-50%) rotate(var(--r,-2deg));display:flex;align-items:center;gap:5px;padding:4px 9px 3px 5px;border-radius:7px;background:linear-gradient(#c58c52,#9a6634);border:2px solid #6e4420;box-shadow:0 3px 0 #5a3618,0 5px 6px rgba(0,0,0,.4);color:#fff3d8;font-size:12.5px;white-space:nowrap;text-shadow:0 1px 0 #4a2a10}
#paint .pt.thsign img{width:22px;height:22px}#paint .pt.thsign.on{background:linear-gradient(#ffd86a,#f0a830);color:#3e2414;text-shadow:none;border-color:#a8701c;box-shadow:0 0 0 3px rgba(255,220,120,.55),0 3px 0 #8a5a1c}
#paint .pt.thsign.on:after{content:'이걸로';position:absolute;right:-8px;top:-10px;font-size:9.5px;color:#fff;background:#c0392b;border-radius:8px;padding:1px 5px}
#paint .pt.cpclip{transform:translate(-50%,-100%) rotate(-3deg);width:96px;padding:16px 6px 6px;background:linear-gradient(#e9d6a6,#d8bf86);border:1.5px solid #9a7a40;border-radius:4px 4px 6px 6px;box-shadow:0 4px 5px rgba(0,0,0,.4);text-align:center;color:#3e2414;font-size:11px;line-height:1.2}
#paint .pt.cpclip:before{content:'';position:absolute;top:-6px;left:50%;width:34px;height:12px;margin-left:-17px;border-radius:4px;background:linear-gradient(#cfcfcf,#8a8a8a)}
#paint .pt.cpclip b{display:block;font-weight:normal;font-size:12.5px;color:#1b2a52}
.pt.letter.cp{top:208px!important;max-height:238px!important;padding-bottom:10px!important}.pt.letter.cp .ttl{display:flex;align-items:baseline;gap:8px}.pt.letter.cp .ttl small{font-size:10.5px;color:#8a6a3a}
.pt.letter.cp .ops{max-height:136px}.pt.letter.cp.wk .ops{max-height:98px}.pt.letter.cp .op .pk{display:block;position:static;z-index:auto;flex:none;align-self:center;font-size:10.5px;color:#2c6aa0;border:1.5px solid #2c6aa0;border-radius:8px;padding:2px 6px 1px;background:#fff;white-space:nowrap}
.pt.letter.cp .op .tg{display:inline-flex;align-items:center;gap:2px;font-size:10px;color:#5a4a3a;background:#f3e6c4;border-radius:6px;padding:0 4px;margin-left:3px}.pt.letter.cp .op .tg img{width:12px;height:12px}
.pt.letter.cp .fc{display:flex;align-items:center;gap:6px;font-size:11px;background:rgba(255,255,255,.8);border:1.5px dashed #c9a46a;border-radius:8px;padding:2px 6px;margin:2px 0;white-space:nowrap}.pt.letter.cp .fc i{flex:none;width:22px;height:22px;border-radius:50%;background:#e9cc90 center/118% no-repeat;background-position:50% 30%;border:1.5px solid #8a5a2c}.pt.letter.cp .fc span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}.pt.letter.cp .fc em{font-style:normal;font-size:10px;color:#7a5a3a}.pt.letter.cp .fc b{font-weight:normal;color:#1b2a52}
.pt.letter.cp .fc u{flex:none;text-decoration:none;font-size:10.5px;color:#2c6aa0;border:1.5px solid #2c6aa0;border-radius:8px;padding:2px 6px 1px;background:#fff}
.pt.letter.cp .bt{display:flex;gap:8px;justify-content:flex-end;margin-top:6px}.pt.letter.cp .bt b{font-weight:normal;font-size:12.5px;padding:4px 12px 3px;border-radius:9px;border:2px solid #c9a24a;background:linear-gradient(#fff3d0,#f0d8a0);color:#3e2414;box-shadow:0 2px 0 #8a6a2a}.pt.letter.cp .bt b.hot{background:linear-gradient(#ffd86a,#f0a830)}.pt.letter.cp .bt b.dim{background:#eee5cf;border-color:#cbb68a;color:#7a6a4a;box-shadow:none}
.pt.letter.cp .pl{display:flex;flex-direction:column;gap:3px;max-height:118px;overflow:auto;margin:3px 0}.pt.letter.cp .pr{display:flex;align-items:center;gap:6px;font-size:11.5px;line-height:1.25;background:rgba(255,255,255,.8);border:1.5px solid #c9b48a;border-radius:8px;padding:2px 6px}
.pt.letter.cp .pr.sel{border-color:#c0392b;background:#fff0e6;box-shadow:0 0 0 2px rgba(192,57,43,.2)}.pt.letter.cp .pr .gr{flex:none}.pt.letter.cp .pr span{flex:1;min-width:0}.pt.letter.cp .pr small{color:#7a6a4a;font-size:10px}.pt.letter.cp .pr em{flex:none;font-style:normal;font-size:10.5px;color:#5a4a3a;max-width:46%;text-align:right}
.pt.letter.cp .sub{font-size:10.5px;color:#8a6a3a;margin:2px 0 0}.pt.letter.cp .note{font-size:11.5px;color:#8b2431;margin:3px 0}`; document.head.appendChild(css); }
  const pface = (n) => headShot(n, { cap: C.brick });
  const opRow = (o, extra = '') => `<div class="op${o.empty ? ' no' : ''} v${o.verdict ?? 0}">${o.empty ? '<i class="nf"></i>' : `<img src="${faceOf(o.name, o.role)}" alt="">`}<span><em>${o.ko}${o.empty ? '' : ` ${o.name} ${gr(o.grade)}`}${extra}</em><br>${o.say}</span>`;

  // ── 캠프지 ──
  const CP = PLACES.camp;
  if (CP) {
    CP.infoPins = { all: { field: [50, 46], pen: [68, 60], track: [86, 80], dorm: [30, 24] } };
    const p0 = CP.paint, t0 = CP.tap, tips0 = CP.tips;
    const live = () => ['hire', 'camp'].includes(R.pre());
    CP.paint = (c) => {
      let s = p0 ? p0(c) : '';
      const I = R.campInfo(), run = I.run;
      if (I.pre === 'hire') {
        if (st.pre !== I.loc) { st.pre = I.loc; tripPreload([I.loc === 'home' ? 'dep_bus' : 'dep_air', `arr_${I.loc}`]); }
        const L = I.locs.find((x) => x.k === I.loc), T = I.themes.find((x) => x.k === I.theme);
        s += I.themes.map((t, i) => { const [x, y] = c.at(...TH_POS[i]); return `<div class="pt thsign tap${t.k === I.theme ? ' on' : ''}" data-tap="th:${t.k}" style="left:${x}px;top:${y}px;--r:${[-3, 2, -1, 3][i]}deg"><img src="${M16}${TH_ICO[t.k]}.webp" alt="">${t.ko}</div>`; }).join('');
        const short = I.cash < L.cost;
        s += `<div class="pt offnav"><div class="st"><i class="ok">✓ 장소</i><i class="ok">✓ 훈련</i><i class="on">3 출발</i></div>
          <b class="tap" data-tap="cloc">캠프지 바꾸기 ▸</b><b class="tap" data-tap="cops">코치진 의견 듣기 ▸</b>
          ${I.need.length ? `<b class="tap hot" data-tap="gohire">${I.need.join('·')} 뽑으러 ▸</b><small>감독·타격·투수코치가 있어야 떠나요</small>` : `<b class="tap hot" data-tap="cgo">캠프 출발 ▸</b><small>${L.ko.split(' (')[0]} · ${T.ko} · ${won(L.cost)}${short ? ' · 돈이 모자라 국내로 가요' : ''}</small>`}</div>`;
        if (st.ops) {
          document.body.classList.add('reading');
          const O = R.campOps();
          s += `<div class="pt letter cp"><div class="ttl">스프링캠프 코치진 회의<small>능력이 높을수록 팀 약점을 잘 맞혀요</small></div>
            <div class="ops">${O.map((o, i) => opRow(o, o.empty ? '' : `<span class="tg"><img src="${M16}${LOC_FLAG[o.loc]}.webp" alt="">${I.locs.find((x) => x.k === o.loc).ko.split(' (')[0]}</span><span class="tg"><img src="${M16}${TH_ICO[o.theme]}.webp" alt="">${I.themes.find((x) => x.k === o.theme).ko}</span>`) + (o.empty ? '</div>' : `<b class="pk tap" data-tap="cpick:${i}">이대로</b></div>`)).join('')}</div>
            <div class="bt"><b class="tap" data-tap="cx">덮기</b></div></div>`;
        }
      } else if (I.pre === 'camp' && run) {
        const n = run.weeks.length, done = run.w >= n;
        s += `<div class="pt offnav"><div class="st">${run.weeks.map((_, i) => `<i class="${i < run.w ? 'ok' : i === run.w ? 'on' : ''}">${i + 1}주</i>`).join('')}</div>
          ${done ? '<b class="tap hot" data-tap="cend">캠프 마치기 ▸</b>' : `<b class="tap hot" data-tap="cwk">${run.w + 1}주차 훈련 ▸</b><b class="tap" data-tap="cwall">남은 주 한 번에 ▸</b>`}
          <small>${I.locs.find((x) => x.k === run.loc)?.ko.split(' (')[0]} · ${I.themes.find((x) => x.k === run.theme)?.ko}</small></div>`;
        if (st.jr) { s += journal(run, done); document.body.classList.add('reading'); }
        else { const [x, y] = c.at(62, 86); s += `<div class="pt cpclip tap" data-tap="cjr" style="left:${x}px;top:${y}px"><b>캠프 일지</b>${run.w}/${n}주</div>`; }
      }
      return s;
    };
    function journal(run, done) {
      const last = run.notes[run.notes.length - 1], n = run.weeks.length;
      const fc = (role, ko) => { const L = R.campFocusList(role), p = L.find((x) => x.pid === run.focus[role]) || L[0], who = R.S.teams[R.S.userTeamId].staff?.[role];
        if (!p || !who) return `<div class="fc"><i></i><span><em>${ko}</em><br>${who ? '지도할 선수가 없어요' : `${ko} 자리가 비었어요`}</span></div>`;
        return `<div class="fc"><i style="background-image:url(${pface(p.name)})"></i><span><em>${ko} 특별 지도</em> <b>${p.name}</b> ${p.age}세 · 지금 ${p.grade} · 잠재력 ${p.pot}</span>${done ? '' : `<u class="tap" data-tap="cf:${role}">다른 선수 ▸</u>`}</div>`; };
      const body = done
        ? `<div class="sub">6주 캠프가 끝났어요. 마치면 결과를 정리하고 시범경기로 가요.</div>${last ? `<div class="ops">${last.lines.map((x) => opRow({ ...x, role: x.who, verdict: x.v, say: x.t }) + '</div>').join('')}</div>` : ''}`
        : last ? `<div class="sub">${last.w}주차 보고</div><div class="ops">${last.lines.map((x) => opRow({ ...x, role: x.who, verdict: x.v, say: x.t }) + '</div>').join('')}</div>`
          : `<div class="sub">캠프에 도착했어요. 코치마다 이번 캠프에서 붙잡고 가르칠 선수를 한 명씩 골라 주세요. 코치 능력이 높을수록 많이 커요.</div>`;
      return `<div class="pt letter cp${done ? '' : ' wk'}"><div class="ttl">캠프 일지<small>${run.w}/${n}주 · ${R.campInfo().locs.find((x) => x.k === run.loc)?.ko.split(' (')[0]}</small></div>
        ${body}${done ? '' : fc('hitCoach', '타격코치') + fc('pitchCoach', '투수코치')}
        <div class="bt">${done ? '<b class="tap hot" data-tap="cend">캠프 마치기 ▸</b>' : `<b class="tap hot" data-tap="cwk">${run.w + 1}주차 훈련 ▸</b>`}<b class="tap" data-tap="cjx">덮기</b></div></div>`;
    }
    CP.tap = (k, c) => {
      const I = R.campInfo();
      if (k === 'cloc') { if (I.pre === 'camp') return ['캠프 중에는 장소를 못 바꿔요.', '이미 왔어요!']; X.openCamp(); return null; }
      if (k === 'cops') { st.ops = true; X.repaint(); return null; }
      if (k === 'cx') { st.ops = false; X.repaint(); return null; }
      if (k.startsWith('th:')) { R.campSet({ theme: k.slice(3) }); X.repaint(); const T = I.themes.find((x) => x.k === k.slice(3)); X.play('mitt', 0.4); return [`훈련 방향을 <b>${T.ko}</b>(으)로 정했어요. ${T.desc}.`, T.ko + '!']; }
      if (k.startsWith('cpick:')) { const o = R.campOps()[+k.slice(6)]; R.campSet({ loc: o.loc, theme: o.theme }); st.ops = false; X.setLoc(o.loc); return [`${o.ko} ${o.name} 의견대로 정했어요: <b>${I.locs.find((x) => x.k === o.loc).ko}</b> · <b>${I.themes.find((x) => x.k === o.theme).ko}</b>.`, '좋습니다!']; }
      if (k === 'gohire') { X.go(R.staffNeed().includes('manager') ? './stadium.html?k=office' : './stadium.html?k=front'); return null; }
      if (k === 'cgo') { const r = R.campBegin(); if (!r.ok) return [r.need ? `<b>${r.need.join('·')}</b>${'가'} 없어서 못 떠나요.` : '지금은 캠프를 떠날 때가 아니에요.', '아직이에요']; st.jr = true; const run = R.S.rn.campRun, T = I.themes.find((x) => x.k === run.theme); X.repaint(); tripPreload([`tr_${run.loc}_0`]); trip(tripGo(run.loc, T?.ko || '', R.me().short || R.me().name, run.paid), () => { X.confetti && X.confetti(); }, X.play); return [`${LOC_KO[run.loc] || ''}에 도착했어요! 코치마다 특별 지도할 선수를 고른 뒤 <b>1주차 훈련</b>을 눌러요.`, '도착!']; }
      if (k.startsWith('cf:')) { const role = k.slice(3), L = R.campFocusList(role), run = R.S.rn.campRun, i = L.findIndex((x) => x.pid === run.focus[role]); const nx = L[(i + 1) % L.length]; if (nx) R.campFocus(role, nx.pid); X.repaint(); return null; }
      if (k === 'cwk') { const nt = R.campWeek(); st.jr = true; X.repaint(); const run = R.S.rn.campRun; if (nt && run) { const T = I.themes.find((x) => x.k === run.theme); trip([tripWeek(run.loc, nt.w, run.weeks.length, T?.ko || '', (nt.lines?.find((x) => /제일 좋아진/.test(x.t)) || nt.lines?.[0])?.t)], null, X.play); tripPreload([`tr_${run.loc}_${nt.w % 3}`]); } return nt ? [`${nt.w}주차 훈련 끝! 일지에 코치들 보고가 올라왔어요.`, `${nt.w}주차 끝`] : null; }
      if (k === 'cwall') { let nt; const run = R.S.rn.campRun, sl = [], T = I.themes.find((x) => x.k === run?.theme); while (run && run.w < run.weeks.length) { nt = R.campWeek(); if (nt) sl.push({ ...tripWeek(run.loc, nt.w, run.weeks.length, T?.ko || '', (nt.lines?.find((x) => /제일 좋아진/.test(x.t)) || nt.lines?.[0])?.t), ms: 1500, sfx: null }); } st.jr = true; X.repaint(); if (sl.length) trip(sl, null, X.play); return ['남은 주를 한 번에 훈련했어요. 마지막 주 보고만 보여 드려요.', '캠프 끝!']; }
      if (k === 'cjr') { st.jr = true; X.repaint(); return null; }
      if (k === 'cjx') { st.jr = false; X.repaint(); return null; }
      if (k === 'cend') { const loc = R.S.rn.campRun?.loc || 'home'; const r = R.campEnd(); if (r) { X.play('homerun', 0.5); trip([{ img: loc === 'home' ? 'dep_bus' : 'ret_air', tag: '귀국', flag: 'f_kr', title: '스프링캠프 끝! 돌아왔어요', sub: `팀 평균 +${r.avg}${r.mvp ? ` · 캠프 MVP ${r.mvp}` : ''} · 이제 시범경기예요`, ms: 3200, sfx: 'cheer' }], () => X.go('./hq.html'), X.play); return [`캠프 끝! 팀 평균 <b>+${r.avg}</b>. 사무실로 돌아가 시범경기를 준비해요.`, '수고했어요!']; } return null; }
      return t0 ? t0(k, c) : null;
    };
    CP.tips = new Proxy(tips0 || {}, { get: (o, key) => {
      const pr = R.pre(), run = R.S.rn.campRun;
      if (pr === 'hire') return [R.staffNeed().length ? `캠프를 떠나려면 <b>${R.staffNeed().map(R.roleKo).join('·')}</b>부터 뽑아야 해요.` : '스프링캠프 준비예요. 왼쪽 <b>팻말</b>로 훈련 방향을 고르고, 오른쪽 <b>코치진 의견</b>을 들어 본 뒤 <b>캠프 출발</b>을 눌러요.', '장소는 <b>캠프지 바꾸기</b>로 골라요. 비용은 출발할 때 내요.'];
      if (pr === 'camp' && run) return [run.w >= run.weeks.length ? '6주 캠프가 끝났어요. <b>캠프 마치기</b>를 누르면 결과를 정리하고 시범경기로 가요.' : `캠프 ${run.w + 1}주차예요. 일지에서 <b>특별 지도</b>할 선수를 고르고 <b>훈련</b>을 눌러요.`];
      return o[key] || o.all;
    } });
  }

  // ── 2군 구장: 승격 회의 ──
  const FU = PLACES.futures;
  if (FU) {
    const at = { 1: [62, 30], 2: [70, 34], 3: [64, 32], 4: [66, 30], 5: [68, 32] }, fip = FU.infoPins || {};
    FU.info = { ...(FU.info || {}), meet: { ico: '📋', name: ['승격 회의'], open: () => { if (['resign', 'draft', 'fa', 'hire', 'camp'].includes(R.pre())) { X.tip('승격 회의는 캠프가 끝난 뒤부터 열 수 있어요.'); return; } st.meet = true; st.up = null; st.down = undefined; st.msg = ''; X.closeFac && X.closeFac(); X.repaint(); } } };
    FU.infoPins = Object.fromEntries([1, 2, 3, 4, 5].map((lv) => [lv, { ...(fip[lv] || fip.all || {}), meet: at[lv] }]));
    if (new URLSearchParams(location.search).get('meet') && !['resign', 'draft', 'fa', 'hire', 'camp'].includes(R.pre())) st.meet = true;
    const p0 = FU.paint, t0 = FU.tap;
    FU.paint = (c) => {
      let s = p0 ? p0(c) : '';
      if (!st.meet) return s;
      document.body.classList.add('reading');
      const B = R.promoBoard();
      const row = (p, key, sel, right) => `<div class="pr tap${sel ? ' sel' : ''}" data-tap="${key}">${gr(p.grade)}<span><b style="font-weight:normal">${p.name}</b> <small>${p.pos} ${p.age}세${p.line ? ` · ${p.line}` : ''}</small></span><em>${right || ''}</em></div>`;
      let body;
      if (!st.up) {
        body = `<div class="sub">2군 감독${B.fm ? ` ${B.fm.name}` : ''}이 올릴 만하다고 본 선수예요. 한 명을 고르세요.</div>
          <div class="pl">${B.cands.map((p) => row(p, `pu:${p.pid}`, false, p.wait ? `${p.wait}일 뒤 가능` : p.say)).join('') || '<div class="sub">올릴 만한 선수가 없어요.</div>'}</div>`;
      } else {
        const u = B.cands.find((p) => p.pid === st.up) || { pid: st.up, name: R.S.players[st.up]?.name };
        const L = R.S.players[st.up]?.type === 'P' ? B.lowP : B.lowB;
        if (st.down === undefined) {
          body = `<div class="sub"><b style="font-weight:normal;color:#1b2a52">${u.name}</b> 대신 누구를 2군으로 보낼까요? 맨 위가 감독이 짚은 선수예요.</div>
            <div class="pl">${L.map((p, i) => row(p, `pd:${p.pid}`, false, i === 0 ? '감독 추천' : '')).join('')}${B.room ? row({ name: '아무도 안 내리기', pos: `1군 ${B.n1}/${B.max}명`, age: '', grade: null, line: '자리가 있어요' }, 'pd:-', false, '') .replace(' 세', '') : ''}</div>`;
        } else {
          const O = R.promoTalk(st.up, st.down || null), d = st.down ? L.find((p) => p.pid === st.down) || { name: R.S.players[st.down]?.name } : null;
          body = `<div class="sub">올리기 <b style="font-weight:normal;color:#2f7d3a">${u.name}</b>${d ? ` · 내리기 <b style="font-weight:normal;color:#c0392b">${d.name}</b>` : ''} — 코치진 의견이에요.</div>
            <div class="ops">${O.map((o) => opRow(o) + '</div>').join('')}</div>`;
        }
      }
      const btn = !st.up ? '<b class="tap" data-tap="px">덮기</b>'
        : st.down === undefined ? '<b class="tap" data-tap="pback">다시 고르기</b><b class="tap" data-tap="px">덮기</b>'
          : `<b class="tap hot" data-tap="pgo">${st.down ? '올리고 내리기' : '1군으로 올리기'}</b><b class="tap" data-tap="pback">다시 고르기</b>`;
      return s + `<div class="pt letter cp"><div class="ttl">2군 ▸ 1군 승격 회의<small>1군 ${B.n1}/${B.max}명 · 감독${B.mg ? ` ${B.mg.name}` : ' 없음'}</small></div>${st.msg ? `<div class="note">${st.msg}</div>` : ''}${body}<div class="bt">${btn}</div></div>`;
    };
    FU.tap = (k, c) => {
      if (k === 'px') { st.meet = false; st.msg = ''; X.repaint(); return null; }
      if (k === 'pback') { st.up = null; st.down = undefined; st.msg = ''; X.repaint(); return null; }
      if (k.startsWith('pu:')) { st.up = k.slice(3); st.down = undefined; st.msg = ''; X.repaint(); return null; }
      if (k.startsWith('pd:')) { st.down = k.slice(3) === '-' ? null : k.slice(3); X.repaint(); return null; }
      if (k === 'pgo') {
        const r = R.promoDo(st.up, st.down || null);
        if (!r.ok) { st.msg = r.msg || '지금은 못 바꿔요.'; X.repaint(); return null; }
        const up = R.S.players[st.up]?.name, dn = st.down ? R.S.players[st.down]?.name : null;
        st.up = null; st.down = undefined; st.msg = `${up} 1군 등록${dn ? `, ${dn} 2군행` : ''}.${r.mgr < 0 ? ' 감독이 서운해해요.' : r.mgr > 0 ? ' 감독도 고개를 끄덕여요.' : ''}`;
        X.play('cheer', 0.4); X.repaint();
        return [`<b>${up}</b> 1군 등록!${dn ? ` <b>${dn}</b>은(는) 2군에서 다시 준비해요.` : ''}${r.mgr < 0 ? ' 감독은 반대했던 결정이라 관계가 조금 나빠졌어요.' : ''}`, '1군 간다!'];
      }
      return t0 ? t0(k, c) : null;
    };
  }
  return { meet: () => { st.meet = true; X.repaint(); } };
}
