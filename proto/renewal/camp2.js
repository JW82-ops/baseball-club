// 코치진·육성 — 이어 하는 게임(rn.js)에서만 켜져요.
//   캠프지(스프링캠프 장소): 개막 준비 때 장소·훈련 방향을 코치진 회의로 정하고 출발 → 6주를 한 주씩 넘기며 코치 보고·특별 지도 → 시범경기.
//   2군 구장: '승격 회의' 깃발 → 2군 감독이 올릴 선수를, 감독이 내릴 선수를 짚고, 코치가 한마디. 올리고 내리는 건 구단주가 정해요.
// 호출: stadium.html install(PLACES, RN, X)
import { faceOf } from './hire.js';
import { headShot, C, createLife, STAGE } from './stadium.js';
import { CAMP_ACT, preload as sprPreload } from './spr.js';

const M16 = '../../assets/ui/m16/';
const gr = (g) => (g ? `<span class="gr g${g}">${g}</span>` : '');
const TH_ICO = { fitness: 'i_weight', skill: 'i_cage', defense: 'i_agility', team: 'i_cheer' };
const TH_POS = [[9, 31], [9, 45], [9, 59], [9, 73]];   // 왼쪽 울타리 쪽 팻말 4개 (판 그림 %)
const LOC_FLAG = { home: 'f_kr', okinawa: 'f_jp', australia: 'f_au', arizona: 'f_us' };
const won = (m) => { m = Math.round(m || 0); const e = Math.floor(m / 10000), r = m % 10000; return e ? `${e}억${r ? ` ${r.toLocaleString()}만` : ''}` : r ? `${r.toLocaleString()}만` : '무료'; };

// ── 전지훈련 연출: 출발 → 도착 → 주차마다 그 나라 훈련 장면이 겹쳐 지나가요 ──
//    그림(assets/ui/camptrip, Higgsfield, 게임 배경과 같은 그림체) 위에 그림 캐릭터(spr.js, 동작 그림 2~3장을 번갈아)가 걷고·뛰고·던지고·쳐요.
const TRIP = '../../assets/ui/camptrip/';
const LOC_KO = { home: '국내 고흥', okinawa: '일본 오키나와', australia: '호주 멜버른', arizona: '미국 애리조나' };
const TM = { cap: C.brick }, SUIT = { hat: 'hair', shirt: C.navy, pants: C.navy }, CO = { cap: C.navy, shirt: C.navy, hand: C.skin };
// 장면마다 사람 배치 (그림 %): 걷는 줄·캐치볼·스윙·러닝·스트레칭… floor = [위 y, 크기, 아래 y, 크기]
// 걷는 사람은 줄마다 따로(서로·서 있는 사람과 겹치면 엔진이 빼요), 서 있는 사람은 걷는 줄보다 뒤(y 62 이하)에
const walkers = (n, look = SUIT, act = 'carry') => Array.from({ length: n }, (_, i) => ({ act, prop: act === 'carry' ? 'box' : null, path: [[18 + i * 15, 74 + i * 4.5], [46 + i * 15, 74 + i * 4.5]], loop: false, speed: 4, look }));
const FL = [55, 0.8, 92, 1.3];
const SCN = {
  dep_air: { floor: FL, cast: [...walkers(4), { act: 'talk', at: [82, 60], look: CO, yaw: -0.5 }] },
  dep_bus: { floor: FL, cast: [...walkers(3), { act: 'coach', at: [78, 60], look: CO, prop: 'clip' }] },
  arr_home: { floor: FL, cast: [...walkers(4), { act: 'stretch', at: [84, 60], look: TM }] },
  arr_okinawa: { floor: FL, cast: [...walkers(4), { act: 'talk', at: [84, 60], look: CO, yaw: -0.6 }] },
  arr_australia: { floor: FL, cast: [...walkers(4), { act: 'stretch', at: [84, 62], look: TM }] },
  arr_arizona: { floor: FL, cast: [...walkers(4), { act: 'talk', at: [84, 60], look: CO, yaw: -0.6 }] },
  ret_air: { floor: FL, cast: [...walkers(3), { act: 'fan', at: [70, 60], look: { cap: C.gold, shirt: C.white } }, { act: 'fan', at: [80, 61], look: { cap: C.brick, shirt: C.white } }, { act: 'fan', at: [90, 60], look: { cap: C.gold, shirt: C.white } }] },
};
const PEN = { floor: FL, cast: [{ drill: 'catch', a: [36, 70], b: [70, 74], look: TM }, { drill: 'catch', a: [44, 86], b: [80, 88], look: TM }, { act: 'coach', at: [88, 60], look: CO, prop: 'clip' }] };
const RUN = { floor: FL, cast: [{ drill: 'line', path: [[30, 86], [112, 87]], n: 4, gap: 8, speed: 9, look: TM }, { act: 'stretch', at: [58, 62], look: TM }, { act: 'coach', at: [80, 60], look: CO, prop: 'clip' }] };
const BAT = { floor: FL, cast: [{ act: 'swing', at: [52, 76], look: TM, prop: 'bat', yaw: -0.6 }, { act: 'swing', at: [76, 84], look: TM, prop: 'bat', yaw: -0.6 }, { act: 'coach', at: [64, 60], look: CO, prop: 'clip' }, { act: 'stretch', at: [86, 62], look: TM }] };
const FIT = { floor: FL, cast: [{ act: 'squat', at: [46, 80], look: TM }, { act: 'lift', at: [62, 86], look: TM, prop: 'bar' }, { act: 'curl', at: [80, 80], look: TM, prop: 'dumb' }, { act: 'coach', at: [58, 60], look: CO, prop: 'clip' }] };
const FLD = { floor: FL, cast: [{ drill: 'catch', a: [38, 76], b: [76, 78], look: TM }, { act: 'stretch', at: [56, 88], look: TM }, { act: 'coach', at: [66, 60], look: CO, prop: 'clip' }, { act: 'stretch', at: [86, 62], look: TM }] };
Object.assign(SCN, { tr_home_0: PEN, tr_home_1: RUN, tr_home_2: BAT, tr_okinawa_0: BAT, tr_okinawa_1: FLD, tr_okinawa_2: RUN, tr_australia_0: FIT, tr_australia_1: PEN, tr_australia_2: BAT, tr_arizona_0: FLD, tr_arizona_1: PEN, tr_arizona_2: BAT });
function tripCss() {
  if (document.getElementById('trip-css')) return;
  const c = document.createElement('style'); c.id = 'trip-css'; c.textContent = `
body.tripping #mgr,body.tripping #stage>*:not(#wfill),body.tripping #paint,body.tripping #pins{visibility:hidden!important}
#tripW{position:absolute;inset:0;z-index:90;overflow:hidden;opacity:0;transition:opacity .45s;background:#1c120b}#tripW.on{opacity:1}
#tripW .tbg{position:absolute;left:0;width:${STAGE.w}px;top:${STAGE.top}px;height:${STAGE.imgH}px;background:center/cover no-repeat;opacity:0;transition:opacity .9s ease}#tripW .tbg.on{opacity:1;animation:tkb 8s ease-out forwards}
@keyframes tkb{from{transform:scale(1.0)}to{transform:scale(1.06)}}
#tripW .tlife{position:absolute;inset:0;pointer-events:none;transition:opacity .35s}#tripW .tlife.fade{opacity:0}
#trip{position:fixed;inset:0;z-index:95;opacity:0;transition:opacity .45s;font-family:'Cafe24Ssurround','Jua',sans-serif;background:linear-gradient(180deg,rgba(0,0,0,.25) 0,rgba(0,0,0,0) 20%,rgba(0,0,0,0) 62%,rgba(0,0,0,.6) 100%)}#trip.on{opacity:1}
#trip .tcap{position:absolute;left:max(26px,env(safe-area-inset-left));bottom:max(18px,env(safe-area-inset-bottom));max-width:52vw;z-index:2;color:#fff3d8;text-shadow:0 2px 0 #3e2414,0 3px 8px rgba(0,0,0,.6);transition:opacity .5s,transform .5s}#trip .tcap.out{opacity:0;transform:translateY(10px)}
#trip .tcap .ttg{display:inline-flex;align-items:center;gap:6px;font-size:13px;padding:4px 11px 3px 6px;border-radius:14px;background:linear-gradient(#c0453f,#962f2c);border:2px solid #f0c060;color:#fff;text-shadow:none;margin-bottom:6px;box-shadow:0 2px 0 #5a1c18}#trip .tcap .ttg img{width:22px;height:22px;border-radius:50%}
#trip .tcap h2{font-weight:normal;font-size:clamp(24px,5.2vh + 1vw,38px);line-height:1.15;margin:0}#trip .tcap p{font-size:clamp(12px,2.6vh + .3vw,16px);margin:4px 0 0}
#trip .tsk{position:absolute;right:max(16px,env(safe-area-inset-right));top:14px;z-index:3;color:#3e2414;font-size:13px;padding:5px 12px 4px;border-radius:14px;background:linear-gradient(#fff3d0,#f0d8a0);border:2px solid #c9a24a;box-shadow:0 2px 0 #8a6a2a}
#trip .tdots{position:absolute;left:50%;top:16px;z-index:3;transform:translateX(-50%);display:flex;gap:6px}#trip .tdots i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.45);box-shadow:0 1px 2px rgba(0,0,0,.4)}#trip .tdots i.on{background:#ffcf3d}`;
  document.head.appendChild(c);
}
export function tripPreload(list) { for (const f of list) { const i = new Image(); i.src = TRIP + f + '.webp'; } }
let TL = null;   // 연출용 3D 그림판은 한 번만 만들어 다시 써요 (폰 WebGL 개수 아끼기)
// slides: [{img, tag, flag, title, sub, ms}] — 누르면 다음 장, '건너뛰기'는 끝까지. 끝나면 done()
export function trip(slides, done, play) {
  tripCss(); document.getElementById('trip')?.remove();
  const host = document.getElementById('wfill') || document.body;
  let W = document.getElementById('tripW');
  if (!W) { W = document.createElement('div'); W.id = 'tripW'; W.innerHTML = '<div class="tbg"></div><div class="tbg"></div><div class="tlife"></div>'; host.appendChild(W); }
  sprPreload(['walkA', 'walkB', 'run', 'fan', 'swing', 'catch', 'stretch', 'curl', 'camp']);   // 그림 캐릭터 (spr.js)
  W.style.display = ''; document.body.classList.add('tripping'); requestAnimationFrame(() => W.classList.add('on'));
  const lifeEl = W.querySelector('.tlife');
  try { if (!TL) TL = createLife(lifeEl, { scale: 2.3, maxS: 96, minS: 34, maxCast: 9, lineMax: 4 }); } catch (e) { TL = null; }
  const el = document.createElement('div'); el.id = 'trip';
  el.innerHTML = `<div class="tdots">${slides.length > 1 ? slides.map(() => '<i></i>').join('') : ''}</div><b class="tsk">건너뛰기 ▸</b><div class="tcap out"></div>`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
  const bgs = W.querySelectorAll('.tbg'), cap = el.querySelector('.tcap'), dots = el.querySelectorAll('.tdots i');
  let i = -1, t = null, over = false, flip = 0;
  const end = () => { if (over) return; over = true; clearTimeout(t); el.classList.remove('on'); W.classList.remove('on'); setTimeout(() => { el.remove(); W.style.display = 'none'; document.body.classList.remove('tripping'); TL && TL.setScene({ cast: [] }); done && done(); }, 480); };
  const next = () => {
    clearTimeout(t); i++; if (i >= slides.length) return end();
    const s = slides[i], cur = bgs[flip], old = bgs[1 - flip]; flip = 1 - flip;
    cur.style.backgroundImage = `url(${TRIP}${s.img}.webp)`; cur.classList.remove('on'); void cur.offsetWidth; cur.classList.add('on'); old.classList.remove('on');
    if (TL) { lifeEl.classList.add('fade'); setTimeout(() => { if (over) return; TL.setScene({ front: true, paintAct: CAMP_ACT, ...(SCN[s.img] || { cast: [] }) }); lifeEl.classList.remove('fade'); }, i ? 330 : 0); }
    cap.classList.add('out');
    setTimeout(() => { cap.innerHTML = `${s.tag ? `<span class="ttg">${s.flag ? `<img src="${M16}${s.flag}.webp" alt="">` : ''}${s.tag}</span>` : ''}<h2>${s.title}</h2>${s.sub ? `<p>${s.sub}</p>` : ''}`; cap.classList.remove('out'); }, i ? 380 : 120);
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    if (s.sfx && play) play(s.sfx, 0.4);
    t = setTimeout(next, s.ms || 3000);
  };
  el.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('.tsk')) end(); else next(); });
  next();
}
const plain = (h) => String(h || '').replace(/<[^>]+>/g, '');
function tripGo(loc, theme, team, paid) {
  const air = loc !== 'home', L = LOC_KO[loc] || loc, f = LOC_FLAG[loc];
  return [
    air ? { img: 'dep_air', tag: '출국', flag: 'f_kr', title: `${team} 스프링캠프 출발`, sub: `인천국제공항 ▸ ${L} · 6주 동안 ${theme}${paid ? ` · 비용 ${won(paid)}` : ''}`, ms: 3400, sfx: 'cheer' }
      : { img: 'dep_bus', tag: '출발', flag: 'f_kr', title: `${team} 스프링캠프 출발`, sub: `구단 버스로 ${L}까지 · 6주 동안 ${theme}`, ms: 3400, sfx: 'cheer' },
    { img: `arr_${loc}`, tag: '도착', flag: f, title: `${L} 도착!`, sub: { home: '바닷바람이 차지만 집중하기 좋은 곳이에요.', okinawa: '따뜻한 날씨, 연습 경기 상대도 많아요.', australia: '한여름이에요. 몸이 빨리 올라와요.', arizona: '최고의 시설이 기다리고 있어요.' }[loc] || '', ms: 3400 },
  ];
}
function tripWeek(loc, w, n, theme, note) {
  const L = LOC_KO[loc] || loc;
  return { img: `tr_${loc}_${(w - 1) % 3}`, tag: `${L} · ${w}/${n}주`, flag: LOC_FLAG[loc], title: `${w}주차 훈련 · ${theme}`, sub: note ? plain(note) : '', ms: 3000, sfx: 'mitt' };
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
.pt.letter.cp .sub{font-size:10.5px;color:#8a6a3a;margin:2px 0 0}.pt.letter.cp .note{font-size:11.5px;color:#8b2431;margin:3px 0}
.pt.letter.cp{width:458px!important;top:214px!important;max-height:278px!important;padding:12px 18px 12px!important;background:repeating-linear-gradient(#fffaf0 0 25px,#e6dcc4 25px 26px)!important}.pt.letter.cp .ttl{font-size:17px}.pt.letter.cp .ttl small{font-size:12px}.pt.letter.cp .ops{max-height:158px!important;gap:5px}.pt.letter.cp.wk .ops{max-height:104px!important;margin-top:8px}.pt.letter.cp.mt .ops{max-height:170px!important}.pt.letter.cp .op{font-size:13px;line-height:1.4;padding:4px 8px;gap:8px}.pt.letter.cp .op img,.pt.letter.cp .op .nf{width:34px;height:34px}.pt.letter.cp .op em{font-size:12px}.pt.letter.cp .op .pk{font-size:12px;padding:3px 8px 2px}.pt.letter.cp .op .tg{font-size:11.5px}.pt.letter.cp .op .tg img{width:14px;height:14px}.pt.letter.cp .fc{font-size:12.5px;padding:4px 8px;margin:4px 0;gap:8px}.pt.letter.cp .fc i{width:28px;height:28px}.pt.letter.cp .fc em{font-size:11.5px}.pt.letter.cp .fc u{font-size:12px;padding:3px 8px 2px}.pt.letter.cp .pl{gap:5px;max-height:150px}.pt.letter.cp .pr{font-size:13px;line-height:1.35;padding:4px 8px;gap:8px}.pt.letter.cp .pr small{font-size:11.5px}.pt.letter.cp .pr em{font-size:12px}.pt.letter.cp .sub{font-size:12.5px;line-height:1.45;margin:4px 0 2px}.pt.letter.cp .note{font-size:13px}.pt.letter.cp .bt{margin-top:8px}.pt.letter.cp .bt b{font-size:14px;padding:5px 14px 4px}`; document.head.appendChild(css); }
  const pface = (n, pid) => headShot(n, { cap: C.brick, pid });
  const opRow = (o, extra = '') => `<div class="op${o.empty ? ' no' : ''} v${o.verdict ?? 0}">${o.empty ? '<i class="nf"></i>' : `<img src="${faceOf(o.name, o.role)}" alt="">`}<span><em>${o.ko}${o.empty ? '' : ` ${o.name} ${gr(o.grade)}`}${extra}</em><br>${o.say}</span>`;

  // ── 캠프지 ──
  const CP = PLACES.camp;
  if (CP) {
    CP.infoPins = { all: { field: [30, 31], pen: [68, 60], track: [86, 80], dorm: [30, 24] } };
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
          ${st.jr ? '' : done ? '<b class="tap hot" data-tap="cend">캠프 마치기 ▸</b>' : `<b class="tap hot" data-tap="cwk">${run.w + 1}주차 훈련 ▸</b><b class="tap" data-tap="cwall">남은 주 한 번에 ▸</b>`}
          <small>${I.locs.find((x) => x.k === run.loc)?.ko.split(' (')[0]} · ${I.themes.find((x) => x.k === run.theme)?.ko}</small></div>`;
        if (st.jr) { s += journal(run, done); document.body.classList.add('reading'); }
        else { const [x, y] = c.at(62, 86); s += `<div class="pt cpclip tap" data-tap="cjr" style="left:${x}px;top:${y}px"><b>캠프 일지</b>${run.w}/${n}주</div>`; }
      }
      return s;
    };
    function journal(run, done) {
      const jrows = (L) => { const m = new Map(); L.forEach((x) => { if (x.who === 'trainer' && x.v > 0) return; const o = m.get(x.who); if (o) { o.t += ' ' + x.t; o.v = Math.min(o.v, x.v); } else m.set(x.who, { ...x }); }); return [...m.values()]; };
      const last = run.notes[run.notes.length - 1], n = run.weeks.length;
      const fc = (role, ko) => { const L = R.campFocusList(role), p = L.find((x) => x.pid === run.focus[role]) || L[0], who = R.S.teams[R.S.userTeamId].staff?.[role];
        if (!p || !who) return `<div class="fc"><i></i><span><em>${ko}</em><br>${who ? '지도할 선수가 없어요' : `${ko} 자리가 비었어요`}</span></div>`;
        return `<div class="fc"><i style="background-image:url(${pface(p.name, p.pid)})"></i><span><em>${ko} 특별 지도</em> <b>${p.name}</b> ${p.age}세 · 지금 ${p.grade} · 잠재력 ${p.pot}</span>${done ? '' : `<u class="tap" data-tap="cf:${role}">다른 선수 ▸</u>`}</div>`; };
      const body = done
        ? `<div class="sub">6주 캠프가 끝났어요. 마치면 결과를 정리하고 시범경기로 가요.</div>${last ? `<div class="ops">${jrows(last.lines).map((x) => opRow({ ...x, role: x.who, verdict: x.v, say: x.t }) + '</div>').join('')}</div>` : ''}`
        : last ? `<div class="ops">${jrows(last.lines).map((x) => opRow({ ...x, role: x.who, verdict: x.v, say: x.t }) + '</div>').join('')}</div>`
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
    const at = { 1: [62, 30], 2: [70, 34], 3: [64, 32], 4: [66, 30], 5: [46, 46] }, fip = FU.infoPins || {};
    FU.info = { ...(FU.info || {}), meet: { ico: '📋', name: ['승격 회의'], open: () => { if (['resign', 'draft', 'fa', 'hire', 'camp'].includes(R.pre())) { X.tip('승격 회의는 캠프가 끝난 뒤부터 열 수 있어요.'); return; } st.meet = true; st.up = null; st.down = undefined; st.msg = ''; X.closeFac && X.closeFac(); X.repaint(); } } };
    FU.info.cull = { ico: '📝', name: ['정리 추천'], open: () => { X.closeFac && X.closeFac(); const go = () => window.openCull(() => X.repaint()); if (window.openCull) go(); else import('./release.js').then(go).catch(() => {}); } };   // 2군 감독이 '정리해도 될 선수'를 짚어 줘요
    const cat = { 1: [80, 44], 2: [82, 46], 3: [80, 46], 4: [82, 44], 5: [80, 46] };
    FU.infoPins = Object.fromEntries([1, 2, 3, 4, 5].map((lv) => [lv, { ...(fip[lv] || fip.all || {}), meet: at[lv], cull: cat[lv] }]));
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
  // ── 2군 구장: 3군(육성군) 판 (12/25 끊긴 연결 채우기) — 아카데미 아이 → 3군 → 2군 → 1군 승격 회의
  if (FU) {
    const tp = { 1: [30, 64], 2: [20, 36], 3: [8, 38], 4: [16, 60], 5: [20, 62] };   // 2·3단계는 통그림 속 선수 얼굴을 안 가리게 하늘·관중석 쪽
    FU.info.third = { ico: '🌱', name: ['3군 · 육성군'], open: () => { X.closeFac && X.closeFac(); st.third = true; st.tmsg = ''; X.repaint(); } };
    for (const lv of [1, 2, 3, 4, 5]) FU.infoPins[lv] = { ...(FU.infoPins[lv] || {}), third: tp[lv] };
    const p1 = FU.paint, t1 = FU.tap;
    FU.paint = (c) => {
      let s = p1 ? p1(c) : '';
      if (!st.third || st.meet) return s;
      document.body.classList.add('reading');
      const V = R.thirdView();
      // 2군 구장 게시판에 핀으로 꽂은 선수 쪽지 — 뒤에 깔린 큰 판 없이 (12/25)
      const sh = (p) => headShot(p.name, { cap: C.brick, pid: p.pid });
      const note = (p, key, stamp) => `<div class="ev${key ? ' tap' : ''}"${key ? ` data-tap="${key}"` : ''}><img src="${sh(p)}" alt=""><span><b>${gr(p.grade)} ${p.name}</b><small>${p.pos} ${p.age}세${p.pot ? ` · 잠재 ${p.pot}` : ''}${p.what ? ` · ${p.what} ${p.weeks}주` : ''}${p.say ? ` · ${p.say}` : ''}</small></span>${stamp ? `<em>${stamp}</em>` : ''}</div>`;
      const tabs = [['dev', `육성선수 ${V.dev.length}/${V.devMax}`], ['young', '유망주'], ['cand', '계약 후보'], ['rehab', `재활 ${V.rehab.length}`]];
      const tab = st.ttab || 'dev';
      let list = [], empty = '';
      if (tab === 'dev') { list = V.dev.map((p) => note(p, p.canUp ? `tu:${p.pid}` : '', p.canUp ? '정식 등록' : '5월부터')); empty = '육성선수가 없어요. 계약 후보 쪽지에서 데려올 수 있어요.'; }
      if (tab === 'young') { list = V.young.map((p) => note(p, '', '')); empty = '21세 이하 2군 선수가 없어요.'; }
      if (tab === 'cand') { list = V.cands.map((p) => note(p, `ts:${p.pid}`, '계약 1천만')); empty = '드래프트에서 안 뽑힌 선수가 지금은 없어요. 드래프트가 끝나면 생겨요.'; }
      if (tab === 'rehab') { list = V.rehab.map((p) => note(p, '', '')); empty = '재활 중인 2군 선수가 없어요.'; }
      const pages = Math.max(1, Math.ceil(list.length / 6)); st.tpg = Math.min(st.tpg || 0, pages - 1);
      const tb = tabs.map(([k, ko]) => `<b class="tap${k === tab ? ' hot' : ''}" data-tap="tt:${k}">${ko}</b>`).join('');
      const who = V.fm ? `2군 감독 ${V.fm.name}이 같이 봐요` : '2군 감독이 없으면 평가가 흐려요';
      const memo = st.tmsg || (tab === 'dev' ? '육성선수는 5월부터 정식 선수로 올릴 수 있어요' : tab === 'young' && V.acad ? `해외 아카데미 아이 ${V.acad}명이 크면 여기로 와요` : '');
      return s + `<div class="pt lspread th3"><div class="lsh"><b>3군 · 육성군</b><small>${who}</small></div><div class="ttab">${tb}</div>
        ${list.length ? `<div class="lsg">${list.slice(st.tpg * 6, st.tpg * 6 + 6).join('')}</div>` : `<div class="lsg"><div class="ev emp"><span><small>${empty}</small></span></div></div>`}
        ${memo ? `<div class="stk">${memo}</div>` : ''}
        ${pages > 1 ? `<span class="lp tap" data-tap="tpg">${st.tpg + 1} / ${pages} · 다음 장 ▸</span>` : ''}<span class="lx tap" data-tap="tx">게시판 닫기</span></div>`;
    };
    FU.tap = (k, c) => {
      if (k === 'tx') { st.third = false; st.tmsg = ''; X.repaint(); return null; }
      if (k === 'tpg') { st.tpg = (st.tpg || 0) + 1; X.repaint(); return null; }
      if (k.startsWith('tt:')) { st.ttab = k.slice(3); st.tpg = 0; st.tmsg = ''; X.repaint(); return null; }
      if (k.startsWith('ts:')) { const id = k.slice(3), nm = R.S.players[id]?.name, e = R.thirdSign(id); st.tmsg = e || `${nm}과 육성 계약을 맺었어요. 3군에서 키워요.`; if (!e) { st.ttab = 'dev'; X.play('mitt', 0.5); } X.repaint(); return null; }
      if (k.startsWith('tu:')) { const id = k.slice(3), nm = R.S.players[id]?.name, e = R.thirdUp(id); st.tmsg = e || `${nm}을 정식 선수로 올렸어요. 이제 2군 경기에 나가고 승격 회의 후보가 돼요.`; if (!e) X.play('cheer', 0.4); X.repaint(); return null; }
      return t1 ? t1(k, c) : null;
    };
  }
  return { meet: () => { st.meet = true; X.repaint(); } };
}
