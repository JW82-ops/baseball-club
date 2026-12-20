// 시안 전용 (mock-v4): 빈 탭 4개(훈련·프런트·드래프트·FA)를 2.5D 장소로 미리 보기.
// 샌드박스에서만 proto/renewal/ 에 복사해 places.js 의 PLACES 에 붙여 캡처해요. 본 게임·시험 화면(main)엔 안 들어가요.
// 방 그림 위를 둥근 3D 캐릭터가 움직이고, 깃발은 물건에, 글자·사진은 칠판·스크린·책상·이름표 위에 직접 올려요.
import { C } from './stadium.js';

const TEAM = { cap: C.brick };
const COACH = { cap: C.navy, shirt: C.navy, hand: C.skin };
const TRAINER = { cap: C.teal, shirt: C.teal, hand: C.skin };
const SUIT = { hat: 'hair', hairC: 0x2a1a10, shirt: 0x3a3f55, hand: C.skin, shoe: C.black };
const SEC = { hat: 'hair', hairC: 0x3a2a1a, shirt: C.navy, hand: C.skin, shoe: C.black };
const HS = { cap: C.green, shirt: C.white };
const FOG = { cap: 0x55505a, shirt: 0x6a6570, hand: 0x8a8590, skin: 0x8a8590, shoe: 0x44404a };
const AGENT = { hat: 'hair', hairC: 0x111111, shirt: 0x1c1c28, hand: C.skin, shoe: C.black };

const CSS = `<style>
.pt.chalk { color: #f4f1e6; font-size: 12.5px; white-space: nowrap; text-shadow: 0 0 1px rgba(255,255,255,.6); letter-spacing: .3px; }
.pt.chalk.t { font-size: 14px; color: #ffe9a8; }
.pt.chalk .y { color: #ffd76a; } .pt.chalk .r { color: #ff9a8a; } .pt.chalk .g { color: #a8f0b0; }
.pt.say2 { transform: translate(-50%, -100%); background: #fffaf0; border: 2.5px solid #5a3a1e; border-radius: 14px; padding: 6px 9px 5px; box-shadow: 0 4px 0 rgba(60,30,10,.35); text-align: center; }
.pt.say2::after { content: ''; position: absolute; left: 50%; bottom: -11px; margin-left: -8px; border: 8px solid transparent; border-top: 10px solid #5a3a1e; border-bottom: 0; }
.pt.say2 .nm { font-size: 12px; color: #a8343a; }
.pt.say2 .ics { display: flex; gap: 4px; margin-top: 4px; } .pt.say2 .ics span { width: 34px; padding: 2px 0 0; border-radius: 8px; border: 2px solid #e2d3b0; font-size: 9.5px; color: #3e2414; background: #fff; } .pt.say2 .ics span.on { border-color: #a8343a; background: #ffe7a8; }
.pt.say2 .ics img { width: 22px; height: 22px; display: block; margin: 0 auto; }
.pt.say2 .pw { display: flex; align-items: center; gap: 4px; justify-content: center; margin-top: 5px; font-size: 10px; color: #6a5338; } .pt.say2 .pw i { width: 18px; height: 8px; border-radius: 4px; background: #e2d3b0; } .pt.say2 .pw i.on { background: linear-gradient(90deg, #f0c040, #d8665e); }
.pt.say2 .rk { font-size: 10px; margin-top: 3px; color: #3e2414; } .pt.say2 .rk b { font-weight: normal; color: #c0392b; } .pt.say2 .rk em { font-style: normal; color: #2f7d3a; }
.pt.tag2 { transform: translate(-50%, -100%); white-space: nowrap; background: #fff6d8; border: 2px solid #8a5a2c; border-radius: 9px; padding: 2px 8px 1px; font-size: 11.5px; color: #3e2414; box-shadow: 0 3px 0 rgba(60,30,10,.35); text-align: center; }
.pt.tag2::after { content: ''; position: absolute; left: 50%; bottom: -7px; margin-left: -5px; border: 5px solid transparent; border-top: 6px solid #8a5a2c; border-bottom: 0; }
.pt.tag2 .gr { display: inline-grid; place-items: center; width: 17px; height: 17px; border-radius: 50%; color: #fff; font-size: 10px; margin-right: 3px; vertical-align: -3px; }
.gS { background: #d4a017; } .gA { background: #c0392b; } .gB { background: #2c6aa0; } .gC { background: #2f7d3a; } .gD { background: #7a6a5a; }
.pt.tag2.hot { border-color: #a8343a; background: #fff0c8; box-shadow: 0 0 0 3px rgba(255,210,110,.8), 0 3px 0 rgba(60,30,10,.35); }
.pt.tag2 .go { display: block; margin: 3px auto 1px; width: max-content; background: linear-gradient(#e8574e, #a8343a); color: #fff; border-radius: 7px; padding: 2px 8px 0; font-size: 11px; }
.pt.tag2.fog { background: #e8e2d6; color: #6a6070; border-style: dashed; }
.pt.glow { width: 110px; height: 150px; margin: -150px 0 0 -55px; border-radius: 50% 50% 12px 12px; background: radial-gradient(ellipse at center 70%, rgba(255,235,160,.45), transparent 68%); }
.pt.scr { color: #1b2235; text-align: center; transform: translate(-50%, 0); white-space: nowrap; }
.pt.scr .t { font-size: 12px; color: #5a4a3a; } .pt.scr .b { font-size: 19px; color: #a8343a; }
.pt.scr .ord { display: flex; gap: 6px; justify-content: center; margin-top: 4px; font-size: 9.5px; } .pt.scr .ord div { opacity: .5; } .pt.scr .ord div.on { opacity: 1; transform: scale(1.15); } .pt.scr .ord img { width: 24px; height: 24px; display: block; margin: 0 auto; }
.pt.mini { width: 64px; background: #fffdf6; padding: 3px; font-size: 9.5px; color: #3e2414; box-shadow: 0 2px 4px rgba(0,0,0,.4); transform: rotate(var(--r)); text-align: center; line-height: 1.25; }
.pt.mini::before { content: ''; position: absolute; left: 50%; top: -4px; width: 8px; height: 8px; margin-left: -4px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #ff9a8a, #c0392b); }
.pt.mini b { display: block; font-weight: normal; font-size: 11px; } .pt.mini .x { color: #c0392b; }
.pt.paper2 { width: 300px; margin-left: -150px; transform: perspective(620px) rotateX(32deg); transform-origin: 50% 100%; background: #fbf6e8; border: 1px solid #c8b48a; padding: 8px 14px 10px; box-shadow: 0 10px 14px rgba(0,0,0,.45); color: #2a2a3a; }
.pt.paper2 .h { display: flex; align-items: center; gap: 6px; font-size: 15px; } .pt.paper2 .h small { font-size: 11px; color: #a8343a; }
.pt.paper2 .ln { display: flex; align-items: center; gap: 8px; margin-top: 6px; font-size: 13px; } .pt.paper2 .ln .bar { flex: 1; height: 8px; border-radius: 4px; background: #e2d3b0; position: relative; } .pt.paper2 .ln .bar i { position: absolute; left: 0; top: 0; bottom: 0; width: 72%; border-radius: 4px; background: #3f8e4f; } .pt.paper2 .ln .bar i::after { content: ''; position: absolute; right: -8px; top: -5px; width: 14px; height: 14px; border-radius: 50%; background: #fff; border: 3px solid #2f7d3a; }
.pt.paper2 .yr span { border: 2px solid #d8c29a; border-radius: 7px; padding: 0 7px; font-size: 12px; } .pt.paper2 .yr span.on { border-color: #a8343a; background: #ffe7a8; }
.pt.seal { width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #e8574e, #8a2228); color: #fff; display: grid; place-items: center; font-size: 11px; box-shadow: 0 3px 4px rgba(0,0,0,.45); transform: rotate(-10deg); }
.pt.env2 { width: 104px; margin-left: -52px; transform: perspective(400px) rotateX(45deg) rotate(var(--r)); transform-origin: 50% 100%; background: #f2e4c4; border: 1px solid #b89a62; padding: 6px 6px 7px; text-align: center; box-shadow: 0 6px 8px rgba(0,0,0,.4); font-size: 11.5px; color: #3e2414; }
.pt.env2 img { width: 26px; height: 26px; display: block; margin: 0 auto 1px; } .pt.env2 b { font-weight: normal; color: #c0392b; }
.pt.heart { transform: translate(-50%, -100%); background: #fffaf0; border: 2px solid #8a5a2c; border-radius: 12px; padding: 3px 8px 2px; font-size: 11px; white-space: nowrap; color: #3e2414; display: flex; align-items: center; gap: 5px; }
.pt.heart .m { width: 54px; height: 8px; border-radius: 4px; background: #eadbb8; overflow: hidden; } .pt.heart .m i { display: block; width: 58%; height: 100%; background: linear-gradient(90deg, #f0a0a8, #e8574e); }
</style>`;

const ink = (x, y, html, cls = '') => `<div class="pt ${cls}" style="left:${x}px;top:${y}px">${html}</div>`;
const one = (title) => [{ title, cost: 0, weeks: 0 }];
const mk = (o) => ({ subs: [], start: () => ({}), pins: {}, names: {}, buildCast: () => [], dir: 'mock18/', levels: one(o.title), img: () => o.pic, geo: () => ({ floor: o.floor }), tips: { 1: o.tipsList }, infoPins: { 1: o.flags }, ...o });

// ───── 1. 선수단 · 훈련장 ─────
const mtrain = mk({
  ko: '훈련장', icon: '🏋️', title: '클럽하우스 훈련장', pic: 'train1', floor: [64, 1.5, 92, 2.2], mgr: { img: 'scout', who: '투수 코치' },
  cast: () => [
    { act: 'swing', at: [15, 70], look: TEAM, prop: 'bat', yaw: 0.4, say: 'tr' },
    { act: 'swing', at: [24, 72], look: { cap: C.navy }, prop: 'bat', yaw: 0.3, say: 'tr' },
    { drill: 'catch', a: [30, 68], b: [37, 82], look: TEAM },
    { act: 'squat', at: [55, 72], look: TEAM, say: 'tr' },
    { act: 'squat', at: [62, 74], look: { cap: C.navy } },
    { act: 'run', path: [[68, 80], [88, 82]], speed: 3, look: TEAM, say: 'tr' },
    { act: 'lie', at: [86, 70], look: { hat: 'hair', shirt: 0x9aa3b5, hand: C.skin }, say: 'tr' },
    { act: 'coach', at: [46, 82], look: COACH, prop: 'clip', yaw: 0.3, say: 'co' },
  ],
  lines: { tr: ['하나만 더!', '오늘 몸이 가벼워요', '코치님 이거 맞아요?'], co: ['오태양, 오늘은 세게 간다!', '쉬는 것도 훈련이야'] },
  stat: () => ({ ico: '🏋️', txt: '16명 훈련 중', label: '훈련' }),
  info: {
    cage: { ico: '⚾', name: ['타격 · 4명'], quick: true, say: '배팅 케이지예요. 여기 선수들은 컨택·파워가 자라요.' },
    pitchlab: { ico: '⚾', name: ['투구 · 3명'], quick: true, say: '투수들이 그물에 던져요. 구속·제구가 자라요.' },
    agility: { ico: '🏃', name: ['수비 · 5명'], quick: true, say: '콘 사이에서 공을 받아요. 수비가 자라요.' },
    track: { ico: '🏃', name: ['주루 · 2명'], quick: true, say: '짧게 끊어 달려요. 주력이 자라요.' },
    recovery: { ico: '🩹', name: ['휴식 · 2명'], quick: true, say: '쉬면 컨디션이 돌아오고 부상 위험이 줄어요.' },
  },
  flags: { cage: [13, 50], pitchlab: [31, 52], agility: [58, 53], track: [76, 58], recovery: [89, 50] },
  tipsList: ['선수를 누르면 머리 위에 <b>무엇을 · 얼마나 세게</b> 할지 나와요.', '세게 시킬수록 빨리 크지만 부상도 늘어요.'],
  paint: (c) => {
    const [px, py] = c.at(37, 70.5);
    return CSS
      + ink(...c.at(41.5, 27), '이번 주 훈련표', 'chalk t')
      + ink(...c.at(41.5, 32), '오태양 · 투구 · <span class="r">세게</span>', 'chalk')
      + ink(...c.at(41.5, 35.6), '윤시우 · 타격 · <span class="y">보통</span>', 'chalk')
      + ink(...c.at(41.5, 39.2), '한결 · 주루 · <span class="g">가볍게</span>', 'chalk')
      + ink(...c.at(41.5, 42.4), '타격4 · 투구3 · 수비5 · 주루2 · 휴식2', 'chalk')
      + `<div class="pt say2" style="left:${px}px;top:${py}px"><div class="nm">오태양 #23 · 투수</div>
          <div class="ics">${[['i_cage', '타격'], ['i_pitchlab', '투구', 1], ['i_agility', '수비'], ['u_road', '주루'], ['i_recovery', '휴식']].map(([i, n, on]) => `<span class="tap${on ? ' on' : ''}" data-tap="d">` + `<img src="${c.M16}${i}.webp" alt="">${n}</span>`).join('')}</div>
          <div class="pw">가볍게<i class="on"></i><i class="on"></i><i class="on"></i>세게</div>
          <div class="rk"><em>성장 빠름</em> · 부상 <b>12%</b></div></div>`;
  },
  tap: () => ['투구 · 세게로 정했어요. 성장 그래프는 선수 카드 뒷면에 쌓여요.', '투구 · 세게'],
});

// ───── 2. 경영 · 프런트 ─────
const mfront = mk({
  ko: '프런트', icon: '👔', title: '프런트 사무실', pic: 'front1', floor: [64, 1.45, 92, 2.1], mgr: { img: 'sec', who: '비서' },
  cast: () => [
    { act: 'talk', at: [31, 73], look: SUIT, yaw: 0.4, say: 'gm' },
    { act: 'coach', at: [45, 66], look: COACH, prop: 'clip', yaw: 0.2, say: 'co' },
    { act: 'talk', at: [58, 66], look: TRAINER, yaw: -0.2, say: 'tn' },
    { act: 'talk', at: [80, 71], look: { ...COACH, cap: C.green }, prop: 'clip', yaw: -0.4, say: 'sc' },
    { act: 'talk', at: [39, 88], look: { ...SEC, shirt: C.sky }, yaw: Math.PI, say: 'cd' },
    { act: 'talk', at: [72, 88], look: { hat: 'hair', hairC: 0x5a3a1a, shirt: C.teal, hand: C.skin }, yaw: Math.PI, say: 'cd' },
  ],
  lines: { gm: ['예산은 제가 지킵니다'], co: ['훈련표 짜 놨습니다'], tn: ['저 아직 배우는 중이에요…'], sc: ['고교 대회 다녀왔습니다'], cd: ['면접 보러 왔습니다!', '회복 전문입니다'] },
  stat: () => ({ ico: '👔', txt: '인건비 연 4억 2천', label: '프런트' }),
  info: {
    gm: { ico: '👔', name: ['단장 한도윤 · A'], quick: true, say: '단장은 예산과 계약 협상을 맡아요. A라서 계약금을 잘 깎아요.' },
    coach: { ico: '📋', name: ['수석 코치 배정호 · B'], quick: true, say: '수석 코치 등급이 높을수록 훈련 효과가 커요.' },
    trainer: { ico: '🩹', name: ['트레이너 남궁지수 · C'], quick: true, say: '트레이너가 C라 회복이 느려요. 면접 온 두 사람 중에서 바꿀 수 있어요.' },
    scoutc: { ico: '🔍', name: ['스카우트 팀장 이건우 · B'], quick: true, say: '스카우트 팀장이 좋을수록 선수 가능성이 정확하게 보여요.' },
  },
  flags: { gm: [24, 58], coach: [44, 45], trainer: [58, 55], scoutc: [88, 46] },
  tipsList: ['사람을 누르면 그 자리에 누구를 둘지 정해요. 트레이너 자리에 <b>면접 온 사람</b>이 두 명 있어요!'],
  paint: (c) => {
    const [gx, gy] = c.at(58, 66), [ax, ay] = c.at(39, 79), [bx, by] = c.at(72, 79);
    return CSS + `<div class="pt glow" style="left:${gx}px;top:${gy}px"></div>`
      + `<div class="pt tag2 hot tap" data-tap="a" style="left:${ax}px;top:${ay}px"><span class="gr gA">A</span>서하람 · 연 1억 8천<br><small>회복 +20% · 부상 −30%</small><span class="go">트레이너로</span></div>`
      + `<div class="pt tag2 tap" data-tap="b" style="left:${bx}px;top:${by}px"><span class="gr gB">B</span>정우석 · 연 1억 1천<br><small>회복 +10% · 부상 −15%</small><span class="go">트레이너로</span></div>`;
  },
  tap: (k) => (k === 'a' ? ['서하람을 트레이너로 데려올까요? 연봉은 1억 8천이에요.', '서하람 A'] : ['정우석은 B예요. 연봉 1억 1천, 회복 +10%.', '정우석 B']),
});

// ───── 3. 스카우트 · 드래프트 ─────
const mdraft = mk({
  ko: '드래프트', icon: '📋', title: '신인 드래프트 회의실', pic: 'draft1', floor: [64, 1.45, 92, 2.1], mgr: { img: 'scout', who: '스카우트 팀장' },
  cast: () => [
    { act: 'talk', at: [22, 74], look: { ...COACH, cap: C.green }, prop: 'clip', yaw: 0.5, say: 'sc' },
    { act: 'phone', at: [74, 70], look: SEC, prop: 'phone', yaw: -0.4, say: 'as' },
    { act: 'talk', at: [30, 86], look: HS, yaw: Math.PI, say: 'hs' },
    { act: 'talk', at: [44, 88], look: { cap: C.orange, shirt: C.white }, yaw: Math.PI, say: 'hs' },
    { act: 'talk', at: [58, 86], look: FOG, yaw: Math.PI },
    { act: 'talk', at: [72, 88], look: { cap: C.sky, shirt: C.white }, yaw: Math.PI, say: 'hs' },
  ],
  lines: { sc: ['윤시우, 지금 안 잡으면 늦어요!', '저 친구는 아직 못 봤어요'], as: ['네, 3번 지명 준비 중입니다'], hs: ['뽑아 주세요!', '매화에서 뛰고 싶어요'] },
  stat: () => ({ ico: '🔍', txt: '스카우트 팀장 B', label: '드래프트' }),
  info: {
    order: { ico: '📋', name: ['지명 순서'], quick: true, say: '1라운드 3번째, 지금 우리 차례예요. 시계가 다 돌면 자동으로 넘어가요.' },
    picked: { ico: '📌', name: ['다른 구단 지명'], quick: true, say: '다른 구단이 먼저 데려간 선수 카드가 여기 붙어요.' },
  },
  flags: { order: [37, 52], picked: [63, 52] },
  tipsList: ['앞에 선 선수 이름표를 눌러 지명해요. 회색 선수는 <b>스카우트가 아직 못 본</b> 선수예요.'],
  paint: (c) => {
    const [sx, sy] = c.at(37.5, 33.5), tag = (px, py, html, cls = '') => { const [x, y] = c.at(px, py); return `<div class="pt tag2 ${cls}" style="left:${x}px;top:${y}px">${html}</div>`; };
    return CSS
      + `<div class="pt scr" style="left:${sx}px;top:${sy}px"><div class="t">1라운드</div><div class="b">우리 차례예요!</div><div class="ord">${[['e_fox', '1 끝'], ['e_owl', '2 끝'], ['e_maehwa', '3 지금', 1], ['e_gull', '4']].map(([e, t, on]) => `<div class="${on ? 'on' : ''}"><img src="${c.M16}${e}.webp" alt="">${t}</div>`).join('')}</div></div>`
      + ((x, y) => `<div class="pt chalk" style="left:${x}px;top:${y}px;color:#a8343a;font-size:13px;text-shadow:none">0:42</div>`)(...c.at(46.3, 46))
      + ((x, y) => `<div class="pt mini" style="left:${x}px;top:${y}px;--r:-3deg"><b>김태오</b>투수<br><span class="x">여우 지명</span></div>`)(...c.at(56, 37.5))
      + ((x, y) => `<div class="pt mini" style="left:${x}px;top:${y}px;--r:3deg"><b>이준서</b>포수<br><span class="x">부엉이 지명</span></div>`)(...c.at(64.5, 38.5))
      + tag(30, 76, '윤시우 · 유격수<br><span class="gr gB">B</span>~<span class="gr gS">S</span><span class="go">지명하기</span>', 'hot tap" data-tap="p')
      + tag(44, 79.5, '김도현 · 투수<br><span class="gr gC">C</span>~<span class="gr gA">A</span>', 'tap" data-tap="k')
      + tag(58, 77.5, '??? · 투수<br><small>못 봤어요</small>', 'fog tap" data-tap="f')
      + tag(72, 79.5, '한결 · 외야수<br><span class="gr gD">D</span>~<span class="gr gA">A</span>', 'tap" data-tap="h');
  },
  tap: (k) => (k === 'f' ? ['이 선수는 아직 못 봤어요. 스카우트 팀장을 A로 바꾸면 이런 선수가 줄어요.', '???'] : ['윤시우를 1라운드 3번으로 지명할까요? 계약금 1억이에요.', '지명!']),
});

// ───── 4. 스카우트 · FA 협상실 ─────
const mfa = mk({
  ko: 'FA 협상', icon: '🤝', title: 'FA 협상실', pic: 'fa1', floor: [60, 1.6, 92, 2.4], mgr: { img: 'scout', who: '에이전트' },
  cast: () => [
    { act: 'talk', at: [45, 63], look: AGENT, k: 1.25, yaw: 0.25, say: 'ag' },
    { act: 'talk', at: [55, 63], look: { cap: C.navy, shirt: C.white }, k: 1.25, yaw: -0.2, say: 'fa' },
  ],
  lines: { ag: ['산골여우는 8억 불렀어요~', '조금만 더 쓰시면 사인해요'], fa: ['집에서 가까운 팀이면 좋겠어요', '선발로 뛰고 싶어요'] },
  stat: () => ({ ico: '🪙', txt: '쓸 수 있는 돈 12억', label: 'FA' }),
  info: {
    rival: { ico: '✉️', name: ['다른 구단 봉투'], quick: true, say: '산골여우가 8억·3년, 부엉이가 7억 5천·2년을 냈어요.' },
  },
  flags: { rival: [23, 60] },
  tipsList: ['산골여우는 8억 불렀어요~ 그보다 나은 걸 기대할게요. 계약서 금액을 밀어 보세요.'],
  paint: (c) => {
    const [px, py] = c.at(50, 63.5), [hx, hy] = c.at(55, 52), [lx, ly] = c.at(23, 66), [rx, ry] = c.at(77, 66);
    return CSS
      + `<div class="pt heart" style="left:${hx + 40}px;top:${hy}px">선수 마음<div class="m"><i></i></div></div>`
      + `<div class="pt env2" style="left:${lx}px;top:${ly}px;--r:-8deg"><img src="${c.M16}e_fox.webp" alt="">산골여우<br><b>8억 · 3년</b></div>`
      + `<div class="pt env2" style="left:${rx}px;top:${ry}px;--r:7deg"><img src="${c.M16}e_owl.webp" alt="">부엉이<br><b>7억 5천 · 2년</b></div>`
      + `<div class="pt paper2" style="left:${px}px;top:${py}px"><div class="h">계약서 · 강민혁 <small>선발 투수 · 29살 · A</small></div>
          <div class="ln">연봉<div class="bar"><i></i></div>8억 5천</div>
          <div class="ln yr">기간 <span>1년</span><span>2년</span><span class="on">3년</span><span>4년</span></div></div>`
      + ink(...c.at(69, 78), '도장', 'seal tap" data-tap="s');
  },
  tap: () => ['8억 5천 · 3년으로 도장을 찍을까요? 에이전트 표정이 밝아졌어요.', '도장 쾅!'],
});

export const MOCKS = { mtrain, mfront, mdraft, mfa };
