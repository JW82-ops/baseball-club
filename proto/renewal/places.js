// 시설 2.5D 시험 화면의 장소별 설정: 그림, 단계, 캐릭터(무엇을 하는지), 깃발 자리
// 호출: proto/renewal/stadium.html (?k=stadium|clubhouse|office|futures|camp)
// 좌표는 전부 그림(16:9) 위의 % 자리. 땅 위 연습은 다이아몬드 좌표(field: true)로 적어요 — stadium.js 맨 위 설명 참고.
// 비용·효과는 js/data/club.js 의 BUILDINGS·SUBS 를 그대로 읽어요 (사무실·캠프는 본 게임 데이터에 없어서 여기 시험값).
import { BUILDINGS } from '../../js/data/club.js';
import { C, sec, STAFF_LOOKS } from './stadium.js';

const gPct = (g) => (g > 1.004 ? `+${Math.round((g - 1) * 100)}%` : g < 0.996 ? `−${Math.round((1 - g) * 100)}%` : '보통');   // 성장 배율 1.08 → '+8%' (날 숫자 대신)
const NEAR = { home: [50, 73.1], first: [76.4, 53.2], second: [50, 45.4], third: [23.5, 53.2] };
const BIG = { home: [50, 79.8], first: [72.3, 61.7], second: [50, 53.5], third: [27.7, 61.7] };
const CAMPD = { home: [50, 87.2], first: [75.4, 66.2], second: [50, 53.2], third: [24.7, 66.2] };
const FUT3 = { home: [36.4, 59], first: [47.1, 54.4], second: [40.2, 49], third: [27.9, 52.5] };
const BASES = [[0, 0], [1.03, 0], [1.03, 1.03], [0, 1.03], [0, 0]];

// 옷차림
const TEAM = { cap: C.brick };
const GYM = { pl: 1, hat: 'hair', shirt: 0x9aa3b5, hand: C.skin, shoe: C.navy };
const GYM2 = { pl: 1, hat: 'hair', hairC: 0x1a1a1a, shirt: C.brick, hand: C.skin, shoe: C.navy };
const TRAINER = { wear: 'med', cap: C.teal, shirt: C.teal, hand: C.skin };
const COACH = { role: 'coach', cap: C.navy, shirt: C.navy, hand: C.skin };
const WORK = { hat: 'hard', shirt: C.orange, hand: C.white, shoe: 0x5a4636 };
const SEC = sec().look;   // 비서: 새 게임 때 고른 여성·남성 (stadium.js SECS)
const STAFF = { hat: 'hair', shirt: C.white, hand: C.skin, shoe: C.black };
const CAT = { skin: 0xf2a35e, hat: 'none', shirt: 0xf2a35e, hand: 0xf2a35e, shoe: 0xf2a35e, ears: true };
const KID = { role: 'kid', cap: C.orange, shirt: C.sky };
const FUT = { cap: C.green, shirt: 0xe9e4d6 };

// 공사 중 인부들 (땅 / 바닥 그림 공통)
const fieldWorkers = () => [
  { act: 'carry', field: true, path: [[-0.25, 0.3], [-0.25, 1.0]], look: WORK, prop: 'plank', speed: 0.06, say: 'worker' },
  { act: 'carry', field: true, path: [[0.3, -0.25], [1.0, -0.25]], look: WORK, prop: 'box', speed: 0.07, say: 'worker' },
  { act: 'carry', field: true, path: [[0.2, 0.2], [0.75, 0.75]], look: WORK, prop: 'plank', speed: 0.05, say: 'worker' },
  { act: 'carry', field: true, path: [[1.2, 0.3], [0.6, 1.25]], look: WORK, prop: 'box', speed: 0.06, say: 'worker' },
  { act: 'hammer', field: true, at: [0.55, 0.05], look: WORK, prop: 'hammer', say: 'worker' },
  { act: 'boss', field: true, at: [-0.3, -0.05], look: { ...WORK, shirt: C.yellow }, prop: 'clip', say: 'worker' },
];
const roomWorkers = (y0 = 74) => [
  { act: 'carry', path: [[18, y0 + 6], [70, y0 + 8]], look: WORK, prop: 'plank', speed: 3, say: 'worker' },
  { act: 'carry', path: [[78, y0 + 2], [40, y0]], look: WORK, prop: 'box', speed: 3.5, say: 'worker' },
  { act: 'hammer', at: [56, y0 + 10], look: WORK, prop: 'hammer', say: 'worker' },
  { act: 'boss', at: [28, y0 + 2], look: { ...WORK, shirt: C.yellow }, prop: 'clip', say: 'worker' },
];
const tinyWorkers = (k = 0.7) => [
  { act: 'carry', k, path: [[30, 66], [55, 70]], look: WORK, prop: 'box', speed: 2, say: 'worker' },
  { act: 'carry', k, path: [[60, 72], [80, 66]], look: WORK, prop: 'plank', speed: 2, say: 'worker' },
  { act: 'hammer', k, at: [46, 74], look: WORK, prop: 'hammer', say: 'worker' },
  { act: 'boss', k, at: [68, 76], look: { ...WORK, shirt: C.yellow }, prop: 'clip', say: 'worker' },
];

// ───────────────────────── 홈 구장 ─────────────────────────
const stadiumField = (lv) => {
  const f = [
    { drill: 'catch', field: true, a: [-0.12, 0.42], b: [-0.12, 0.86], look: TEAM },
    { act: 'run', field: true, path: BASES, loop: true, speed: 0.22 + lv * 0.01, look: { cap: C.navy } },
    { act: 'rake', field: true, path: [[0.35, 0.62], [0.62, 0.35]], speed: 0.023, look: { cap: C.green, shirt: 0x7aa36b }, prop: 'rake' },
  ];
  if (lv === 1) f.push({ act: 'wander', field: true, at: [1.3, 1.3], area: [1.1, 1.1, 1.45, 1.45], look: KID, say: 'kid' });
  if (lv >= 2) f.push({ drill: 'catch', field: true, a: [0.42, -0.12], b: [0.86, -0.12], look: TEAM }, { act: 'coach', field: true, at: [-0.2, 0.18], look: COACH, paint: 'camp', prop: 'clip' });
  if (lv >= 3) f.push({ act: 'dance', field: true, at: lv >= 4 ? [0.6, -0.2] : [0.55, -0.22] });
  return f;
};
const STANDS_FANS = {
  1: [[9, 63, 0.95], [14, 68, 1]],
  2: [[7, 55, 0.8], [11, 60, 0.85], [15, 64, 0.9], [90, 61, 0.85], [95, 57, 0.8]],
  3: [[6, 49, 0.7], [10, 54, 0.75], [4, 56, 0.75], [13, 59, 0.8], [92, 54, 0.75], [96, 50, 0.7], [88, 58, 0.8]],
  4: [[4, 62], [8, 68], [12, 74], [5, 75], [9, 81], [3, 69], [93, 62], [96, 69], [89, 74], [94, 77], [91, 68]].map(([x, y]) => [x, y, 0.7 + (y - 60) / 60]),
};
STANDS_FANS[5] = STANDS_FANS[4];
const FAN_SHIRTS = [C.brick, C.pink, C.white, C.navy, C.gold];

const stadium = {
  ko: '홈 구장', icon: '🏟️', dir: 'stadium/', mgr: { img: 'chp/keeper', who: '구장 관리인' },
  levels: BUILDINGS.stadium.levels,
  img: (lv) => `stad${lv}`, night: (lv) => `night${lv}`, build: (lv) => `build${lv}`,
  geo: (lv) => ({ diamond: lv >= 4 ? BIG : NEAR }),
  cast: (lv) => [
    ...stadiumField(lv),
    ...STANDS_FANS[lv].map(([x, y, k], i) => ({ act: 'fan', at: [x, y], k, look: { cap: i % 3 ? C.brick : C.navy, shirt: FAN_SHIRTS[i % FAN_SHIRTS.length], hat: i % 4 === 3 ? 'none' : 'cap', hand: C.skin } })),
    ...(lv >= 3 ? [{ act: 'vendor', path: lv >= 4 ? [[3, 72], [13, 82]] : [[4, 62], [16, 70]], k: lv >= 4 ? 0.95 : 0.85, speed: 0.6, look: { cap: C.orange, shirt: C.orange }, prop: 'tray' }] : []),
    ...(lv >= 4 ? [{ act: 'vendor', path: [[97, 66], [88, 79]], k: 0.9, speed: 0.6, look: { cap: C.orange, shirt: C.orange }, prop: 'tray' }] : []),
    ...(lv === 1 ? [{ act: 'cat', path: [[80, 86], [96, 82]], k: 0.7, speed: 0.8, look: CAT }] : []),
  ],
  buildCast: () => fieldWorkers(),
  stat: (lv, L) => ({ ico: '💺', txt: `${(L.cap / 10000).toFixed(L.cap % 10000 ? 1 : 0)}만석`, label: '관중석' }),
  subs: ['scoreboard', 'foodcourt', 'cheer', 'teamstore', 'bullpen', 'kidszone', 'skybox', 'roof'],
  start: (lv) => ({ scoreboard: lv >= 4 ? 3 : lv >= 3 ? 2 : 1, foodcourt: lv >= 4 ? 3 : lv >= 2 ? 2 : 1, ...(lv >= 2 ? { cheer: 1 } : {}), ...(lv >= 3 ? { bullpen: 1, teamstore: 1 } : {}), ...(lv >= 4 ? { kidszone: 1 } : {}) }),
  pins: {
    1: { scoreboard: [84, 27], foodcourt: [90, 47], cheer: [14, 57] },
    2: { scoreboard: [64, 25], foodcourt: [5, 42], cheer: [91, 57], teamstore: [21, 38], bullpen: [36, 36], kidszone: [77, 36] },
    3: { scoreboard: [37, 22], foodcourt: [94, 43], cheer: [88, 53], teamstore: [7, 43], bullpen: [22, 37], kidszone: [72, 38] },
    4: { scoreboard: [67, 25], foodcourt: [22, 33], teamstore: [79, 38], cheer: [91, 61], bullpen: [8, 58], kidszone: [38, 31], skybox: [29, 24] },
  },
  names: {
    scoreboard: ['손 점수판', 'LED 점수판', '대형 전광판'], foodcourt: ['천막 매점', '매점 부스', '푸드코트'], cheer: ['응원 의자', '응원 단상', '응원 무대'],
    teamstore: ['굿즈 매대', '팀 스토어', '플래그십 스토어'], bullpen: ['흙 불펜', '불펜', '최신 불펜'], kidszone: ['모래 놀이터', '키즈존', '키즈 파크'],
    skybox: ['VIP석', '스카이박스', '스카이 라운지'], roof: ['차양막', '반개폐 지붕', '개폐식 지붕'],
  },
  say: {
    scoreboard: ['점수를 손으로 넘기고 있어요. <b>전광판</b>이 생기면 팬들이 더 많이 와요.', '불이 들어오니까 확실히 사람들이 많이 봐요!', '대형 전광판! 리플레이 나올 때마다 함성이 두 배예요.'],
    foodcourt: ['천막 하나에 컵라면이 전부예요. 넓히면 <b>관중 1명당 매출</b>이 올라요.', '치킨이 제일 잘 팔려요. <b>푸드코트</b>로 넓히면 줄이 짧아져요.', '푸드코트 대박이에요. 경기보다 먹으러 오는 분도 있어요!'],
    cheer: ['응원단 자리를 만들면 <b>홈 경기 기세</b>가 올라요.', '응원 단상이 생기니 선수들 기분이 좋아요.', '응원 무대가 들썩들썩! 홈에선 질 것 같지가 않아요.'],
    teamstore: ['유니폼 몇 벌 걸어 둔 매대예요. <b>굿즈 매출</b>이 생겨요.', '팀 스토어 인기 최고! 모자가 제일 잘 나가요.', '플래그십 스토어 줄이 구장 밖까지 섰어요.'],
    bullpen: ['흙바닥 불펜이에요. 고치면 <b>투수 체력</b>이 빨리 돌아와요.', '불펜 마운드 새로 다졌어요!', '최신 불펜, 투수들이 다들 좋아해요.'],
    kidszone: ['아이들 놀 곳을 만들면 <b>가족 팬</b>이 늘어요.', '키즈존에 꼬마 팬들이 가득해요.', '키즈 파크 덕분에 주말마다 가족석이 꽉 차요.'],
    skybox: ['VIP 손님을 모실 자리예요. <b>홈 경기마다 수입</b>이 생겨요.', '스카이박스 예약이 다 찼어요.', '스카이 라운지는 기업 손님들이 줄 서요.'],
    roof: ['지붕이 있으면 <b>비 와도 관중</b>이 와요. 부상도 줄어요.', '반쯤 덮이니 한결 나아요.', '개폐식 지붕 완성! 날씨 걱정 끝이에요.'],
  },
  pic: (k, l) => (k === 'foodcourt' ? `food${Math.max(1, l)}` : null),
  tips: {
    1: ['아직은 <b>동네 야구장</b>이에요. 사람이나 깃발을 눌러 보세요!', '돈이 모이면 오른쪽 위 <b>증축하기</b>로 구장을 키울 수 있어요.', '저기 고양이가 이 구장 터줏대감이에요.'],
    2: ['관중석이 생기니 응원 소리가 들리네요!', '<b>주황 동그라미</b>는 새 시설을 지을 수 있는 자리예요.'],
    3: ['이제 제법 프로 구장 같죠? 마스코트 매화봉도 왔어요.', '밤 경기 조명을 켜 볼까요? 오른쪽 아래 <b>밤으로</b>!'],
    4: ['3만 관중의 함성! 관중석 팬들을 눌러 보세요.', '다음은 <b>돔구장</b>이에요. 꿈의 구장!'],
    5: ['스카이 돔구장 완성! 리그 최고의 구장이에요.', '지붕 자리에 <b>개폐식 지붕</b>을 올릴 수 있어요.'],
  },
  towers: { 1: [[30, 6]], 2: [[30, 5], [75, 5]], 3: [[30, 5], [76, 5]] },
  stands: { 2: [[3, 50, 16, 66], [86, 50, 98, 64]], 3: [[0, 10, 18, 38], [82, 10, 100, 38], [0, 45, 14, 62], [86, 45, 100, 60]], 4: [[0, 4, 30, 34], [70, 4, 100, 34], [0, 55, 14, 92], [86, 55, 100, 92]], 5: [[0, 4, 30, 34], [70, 4, 100, 34], [0, 55, 14, 92], [86, 55, 100, 92]] },
};
stadium.pins[5] = { ...stadium.pins[4], roof: [50, 8] };

// ───────────────────────── 클럽하우스 ─────────────────────────
const clubhouse = {
  ko: '클럽하우스', icon: '💪', dir: 'club/', mgr: { img: 'chp/cond', who: '컨디셔닝 코치' },
  levels: BUILDINGS.clubhouse.levels,
  img: (lv) => `club${lv}`, night: null, build: (lv) => `cbld${lv}`,
  geo: (lv) => ({ floor: lv === 1 ? [66, 2.15, 90, 2.7] : lv === 2 ? [66, 2.0, 90, 2.6] : [58, 1.45, 90, 2.45], size: lv === 1 ? [62, 18, 40] : lv === 2 ? [62, 17, 40] : [58, 15.5, 40] }),   // 키: 문 높이 절반·라커 높이 기준
  // 사람은 그림 속 물건을 써요 (use: 그 물건 바로 앞이 자리): 벤치·소파에 앉아 쉬기, 기구 앞에서 운동, 라커 앞에서 옷 갈아입기, 작전판 보기
  cast: (lv) => ({
    1: [
      { act: 'lift', at: [60, 80], use: 1, k: 2.4, look: GYM, prop: 'bar' },
      { act: 'rest', at: [24, 86], use: 1, yaw: 0.6, look: { ...GYM, shirt: C.navy }, prop: 'towel' },
      { act: 'swing', at: [42, 88], use: 1, look: { cap: C.navy, shirt: C.white }, prop: 'bat', yaw: 0.5 },
      { act: 'stretch', at: [80, 88], use: 1, look: GYM2 },
    ],
    2: [
      { act: 'curl', at: [67, 84], use: 1, k: 2.4, look: GYM, prop: 'dumb', yaw: -0.5 },
      { act: 'rest', at: [14, 86], use: 1, yaw: 0.6, look: { ...GYM2, shirt: C.navy }, prop: 'towel' },
      { act: 'sit', at: [43, 77], use: 1, yaw: 0.2, look: GYM },
      { act: 'read', at: [58, 74], use: 1, yaw: -0.8, look: COACH, paint: 'cond', prop: 'clip', say: 'coach' },
    ],
    3: [
      { act: 'rest', at: [32, 73], use: 1, yaw: 0.6, look: GYM, prop: 'towel' },
      { act: 'sit', at: [69, 73], use: 1, yaw: -0.6, look: { ...GYM2, shirt: C.navy } },
      { act: 'coach', at: [50, 80], use: 1, look: COACH, paint: 'cond', prop: 'clip' },
    ],
    4: [
      { act: 'rest', at: [24, 75], use: 1, yaw: 0.6, look: GYM2, prop: 'towel' },
      { act: 'sit', at: [76, 72], use: 1, yaw: -0.6, look: { ...GYM, shirt: C.navy } },
      { act: 'stretch', at: [40, 86], use: 1, look: GYM2 },
      { act: 'coach', at: [58, 81], use: 1, look: COACH, paint: 'cond', prop: 'clip' },
    ],
    5: [
      { act: 'rest', at: [24, 75], use: 1, yaw: 0.6, look: { ...GYM, shirt: C.navy }, prop: 'towel' },
      { act: 'sit', at: [76, 72], use: 1, yaw: -0.6, look: GYM2 },
      { act: 'squat', at: [38, 87], use: 1, k: 2.4, look: GYM },
      { act: 'coach', at: [60, 81], use: 1, look: COACH, paint: 'cond', prop: 'clip' },
    ],
  })[lv],
  buildCast: () => roomWorkers(74),
  stat: (lv, L) => ({ ico: '💪', txt: `성장 ${gPct(L.growth)}`, label: '1군 훈련 효율' }),
  subs: ['weight', 'cage', 'medical', 'dining', 'pitchlab', 'video', 'recovery', 'data', 'lounge', 'mental', 'agility'],
  start: (lv) => ({ weight: Math.min(3, lv), dining: 1, ...(lv >= 2 ? { medical: Math.min(3, lv - 1) } : {}), ...(lv >= 3 ? { video: 1, cage: 1 } : {}), ...(lv >= 4 ? { lounge: 1, pitchlab: 1 } : {}) }),
  pins: {
    1: { weight: [53, 60], cage: [10, 62], medical: [82, 72], dining: [28, 64] },
    2: { dining: [8.3, 48.4], weight: [72.7, 61.3], medical: [87.2, 48.4], cage: [88.5, 66.0], pitchlab: [35.9, 36.7], video: [58.3, 36.7], recovery: [5.6, 37.9], data: [76.7, 39.1] },
    3: { weight: [7, 42], cage: [93, 42], medical: [80, 60], dining: [22, 56], pitchlab: [33, 46], video: [64, 34], recovery: [89, 76], data: [50, 38], lounge: [63, 76], mental: [40, 74], agility: [12, 82] },
    4: { weight: [10.9, 43.8], pitchlab: [35.9, 42.6], dining: [35.9, 50.8], data: [51.7, 42.6], video: [68.8, 35.6], cage: [87.2, 41.4], medical: [70.1, 53.1], recovery: [92.5, 71.8], lounge: [20.1, 83.5], mental: [42.5, 83.5], agility: [59.6, 90.5] },
    5: { weight: [10.9, 43.8], pitchlab: [35.9, 39.1], dining: [53.0, 39.1], data: [70.1, 46.1], video: [35.9, 47.3], cage: [87.2, 41.4], medical: [87.2, 50.8], recovery: [87.2, 60.1], lounge: [8.3, 69.5], mental: [45.1, 83.5], agility: [60.9, 90.5] },
    x: { weight: [10.9, 42.6], pitchlab: [35.9, 41.4], dining: [53.0, 41.4], data: [70.1, 41.4], video: [35.9, 49.6], cage: [87.2, 41.4], medical: [87.2, 49.6], recovery: [71.4, 90.5], lounge: [24.0, 60.1], mental: [35.9, 83.5], agility: [53.0, 90.5] },   // 12/26 저녁: 2·4·5단계·최첨단은 사람까지 그린 그림이라, 깃발·'자리' 팻말을 사람을 피해 세워요
  },
  names: {
    weight: ['타이어 운동', '체력실', '퍼포먼스 짐'], cage: ['빈터 스윙', '실내 케이지', '배팅 랩'], medical: ['구급 상자', '치료실', '메디컬 센터'], dining: ['라면 식탁', '선수 식당', '셰프 식당'],
    pitchlab: ['그물 투구', '피칭 랩', '트래킹 피칭 랩'], video: ['작은 TV', '영상 분석실', '분석 센터'], recovery: ['얼음 통', '회복실', '회복 풀·사우나'], data: ['노트북 한 대', '데이터실', '데이터 센터'],
    lounge: ['소파 구석', '선수 라운지', '라운지 카페'], mental: ['조용한 방', '멘탈 코칭룸', '명상 센터'], agility: ['콘 몇 개', '민첩성 존', '스피드 센터'],
  },
  say: {
    weight: ['타이어로 운동하는 것도 지겨워요… <b>제대로 된 기구</b>가 있으면 파워가 붙어요.', '랙이 두 개뿐이라 순서를 기다려요. <b>퍼포먼스 짐</b>이면 더 잘 커요.', '퍼포먼스 짐! 선수들 몸이 달라졌어요.'],
    cage: ['공터에서 빈 스윙만 해요. <b>케이지</b>가 있으면 <b>컨택</b>이 늘어요.', '실내 케이지 덕분에 비 와도 쳐요.', '배팅 랩에서 타구 속도까지 재요!'],
    medical: ['구급 상자 하나뿐이에요. <b>치료실</b>이 있으면 부상이 줄어요.', '치료실 침대가 생겼어요. 회복이 빨라졌어요.', '메디컬 센터! 다친 선수가 금방 돌아와요.'],
    dining: ['라면만 먹어요… <b>식당</b>이 생기면 선수 <b>기분</b>이 좋아져요.', '밥이 맛있으니 다들 웃어요.', '셰프 식당 최고! 선수들이 일찍 출근해요.'],
    pitchlab: ['그물에 공만 던져요. <b>피칭 랩</b>이면 <b>제구·변화구</b>가 늘어요.', '피칭 랩에서 회전수를 재요.', '트래킹 장비로 공 하나하나 분석해요.'],
    video: ['작은 TV로 경기 다시 봐요. <b>분석실</b>이면 <b>선구안</b>이 늘어요.', '영상 분석실에서 상대 투수 공부 중!', '분석 센터 덕분에 약점이 다 보여요.'],
    recovery: ['얼음 통에 발 담그는 게 전부예요. <b>회복실</b>이면 컨디션이 빨리 돌아와요.', '회복실 덕분에 다음 날이 가뿐해요.', '회복 풀·사우나! 연전도 끄떡없어요.'],
    data: ['노트북 한 대로 기록해요. <b>데이터실</b>이면 <b>잠재력</b>을 더 정확히 봐요.', '데이터실에서 숨은 재능을 찾아요.', '데이터 센터가 유망주를 콕 집어요.'],
    lounge: ['쉴 곳이 소파 하나예요. <b>라운지</b>면 선수 사이가 좋아져요.', '라운지에서 다 같이 게임해요.', '라운지 카페가 팀 분위기 최고예요.'],
    mental: ['조용한 방이 필요해요. <b>멘탈 코칭</b>이면 기분이 덜 떨어져요.', '멘탈 코칭룸에서 마음을 다잡아요.', '명상 센터 덕분에 연패에도 흔들리지 않아요.'],
    agility: ['콘 몇 개 놓고 뛰어요. <b>민첩성 존</b>이면 <b>주력·수비</b>가 늘어요.', '민첩성 존에서 사다리 훈련 중!', '스피드 센터! 발이 빨라졌어요.'],
  },
  pic: (k, l) => (k === 'weight' ? `gym${Math.max(1, l)}` : k === 'medical' ? (l >= 3 ? 'med3' : 'med1') : k === 'dining' ? (l >= 3 ? 'din3' : 'din1') : null),
  tips: {
    1: ['컨테이너 라커룸이에요. 선수들이 <b>타이어 바벨</b>로 운동 중이에요!', '선수를 누르면 한마디 해요. 깃발을 누르면 시설 얘기를 해 드릴게요.'],
    2: ['체력실이 생겼어요! 덤벨 컬 하는 선수 보이세요?', '<b>주황 동그라미</b>에 새 시설을 들일 수 있어요.'],
    3: ['메디신볼 던지기, 스윙 연습, 치료까지 한곳에서 해요.', '트레이너가 선수 다리를 풀어 주고 있어요.'],
    4: ['퍼포먼스 센터! 소파에서 쉬는 선수도 있어요.', '다음은 <b>월드클래스 캠퍼스</b>예요.'],
    5: ['월드클래스 캠퍼스 완성! 실내 훈련장으로 뛰어가는 선수 보이세요?'],
  },
};

// ───────────────────────── 구단 사무실 ─────────────────────────
const OFFICE_LV = [
  { title: '임시 컨테이너', cost: 0, weeks: 0, staff: 1 },
  { title: '임대 사무실', cost: 10000, weeks: 1, staff: 2 },
  { title: '구단 사무실', cost: 30000, weeks: 2, staff: 4 },
  { title: '단장실', cost: 80000, weeks: 3, staff: 6 },
  { title: '구단 사옥', cost: 200000, weeks: 4, staff: 8 },
];
const office = {
  ko: '구단 사무실', icon: '🗂️', dir: 'office/', mgr: { img: 'sec', who: '비서' },
  levels: OFFICE_LV, buildWord: ['사무실 옮기기', '이사'],
  img: (lv) => `office${lv}`, night: (lv) => `onight${lv}`, build: (lv) => `obld${lv}`,
  geo: (lv) => ({ floor: [72, 2.3, 88, 2.7], size: lv >= 4 ? [80, 26, 46] : [78, 28, 46] }),   // 키: 의자 등받이·책상 기준
  // 구단주 책상에서 바라보는 그림이라, 사람은 책상 건너편에 서요. fore = 책상 윗면 선(그림 %) — 이 선 아래 그림을 사람 위에 한 번 더 그려서 허리 아래가 책상에 가려 보여요
  fore: {
    1: [[17, 74], [93, 72], [93, 100], [17, 100]], 2: [[25, 73.5], [76, 72], [76, 100], [25, 100]], 3: [[17, 70], [91, 68], [91, 100], [17, 100]],
    4: [[0, 76.6], [100, 76.2], [100, 100], [0, 100]], 5: [[0, 74], [100, 73], [100, 100], [0, 100]],
  },
  cast: (lv) => {
    const T = { 1: [[64, 82], [30, 0]], 2: [[34, 80.5], [65, 80]], 3: [[63, 77], [27, 77]], 4: [[21, 84], [31, 86]], 5: [[20, 82], [63, 82]] }[lv];
    const c = [{ act: 'talk', use: 1, at: T[0], yaw: -0.35, look: SEC, prop: 'papers', say: 'sec' }];   // 비서: 책상 건너편에서 결재 서류 들고
    if (lv === 1) c.push({ act: 'cat', path: [[62, 71.5], [86, 71.5]], k: 1.1, speed: 1.2, look: CAT });   // 고양이는 책상 위를 걸어 다녀요
    if (lv === 2 || lv === 3) c.push({ act: 'phone', use: 1, at: T[1], yaw: lv === 2 ? -0.4 : 0.4, look: STAFF, prop: 'phone' });
    if (lv >= 4) c.push({ act: 'read', use: 1, at: T[1], fixed: 1, yaw: 0.4, look: COACH, paint: 'scout', prop: 'clip', say: 'scout' });   // 스카우트 팀장이 보고서 들고 보고하러
    return c;
  },
  buildCast: () => [
    { act: 'carry', path: [[10, 80], [40, 82]], look: WORK, prop: 'box', speed: 3, say: 'mover' },
    { act: 'carry', path: [[92, 82], [60, 82]], look: WORK, prop: 'box', speed: 3.5, say: 'mover' },
    { act: 'boss', at: [50, 78], look: SEC, prop: 'clip', say: 'sec' },
  ],
  lines: { sec: ['구단주님, 결재 서류 가져왔어요!', '오늘 일정은 스카우트 보고, 스폰서 미팅이에요.', '이번 주도 화이팅이에요!'], scout: ['고교 대회에서 물건 하나 봤습니다!', '스카우트 리포트 두고 갈게요.'], mover: ['이삿짐 들어갑니다~', '이 상자는 어디에 둘까요?'] },
  stat: (lv, L) => ({ ico: '👔', txt: `직원 ${L.staff}명`, label: '프런트' }),
  // 스카우트 면담실 (컨테이너 → 면담실 → 데이터 라운지). 단계가 오르면 선수 카드 뒷면의 가능성 범위가 좁아져요
  subs: ['scout'],
  start: (lv) => ({ scout: lv >= 4 ? 2 : 1 }),
  pins: { 1: { scout: [44, 44] }, 2: { scout: [54, 36] }, 3: { scout: [62, 34] }, 4: { scout: [44, 46] }, 5: { scout: [50, 40] } },
  names: { scout: ['컨테이너 면담실', '스카우트 면담실', '스카우팅 라운지'] },
  say: { scout: ['컨테이너라 좁지만… 눈은 살아 있습니다! 오늘 고교생 하나 불렀어요.', '면담실이 생기니 부모님들 표정이 달라요. 계약이 훨씬 수월해졌습니다.', '데이터 화면으로 보니 <b>잠재력 범위</b>가 훨씬 좁게 보여요!'] },
  pic: (k, l) => (k === 'scout' && l ? `room/scout${l}` : null),
  info: {
    desk: { ico: '📝', name: ['접이식 책상', '중고 책상', '원목 책상', '마호가니 책상', '구단주 책상'], say: '결재 서류가 매주 여기 쌓여요. 계약·연봉 같은 큰일은 다 이 책상에서 정해요.' },
    shelf: { ico: '📚', name: ['박스 선반', '철제 책장', '진열장', '트로피장', '우승 트로피장'], say: '우승하면 트로피가 여기 하나씩 늘어요. 아직은 자리가 많이 비어 있죠?' },
    window: { ico: '🪟', name: ['논밭 창', '골목 창', '구장 보이는 창', '노을 창', '구장 전망'], say: '사무실이 클수록 창밖에 구장이 크게 보여요. 저기서 우리 선수들이 뛰어요!' },
    phone: { ico: '☎️', name: ['휴대폰', '사무실 전화', '사무실 전화', '다이얼 전화', '비서 직통'], say: '스카우트, 스폰서, 다른 구단 단장 전화가 다 여기로 와요.' },
  },
  infoPins: {
    1: { desk: [74, 74], shelf: [18, 32], window: [88, 51], phone: [36, 64] },   // 창 깃발은 창 아래쪽: 감독 이름표와 안 겹치게
    2: { desk: [40, 90], shelf: [14, 36], window: [82, 34], phone: [56, 72] },   // 12/26 통그림: 직원 얼굴·감독 몸 피해서
    3: { desk: [46, 66], shelf: [12, 46], window: [93, 42], phone: [86, 72] },
    4: { desk: [42, 73], shelf: [36, 38], window: [95, 58], phone: [93, 76] },   // 이름표가 감독 얼굴·현판·이사 버튼·구단 배지에 안 닿게
    5: { desk: [44, 72], shelf: [31, 60], window: [95, 30], phone: [74, 64] },
  },
  steam: { 1: [37.5, 54], 2: [61, 68], 3: [37.5, 72], 4: [29.5, 69], 5: [86, 70] },
  tips: {
    1: ['구단주님, 사무실이 좀 좁죠? 첫 시즌 잘 마치면 <b>제대로 된 사무실</b>로 옮겨요!', '고양이가 또 들어왔네요… 쫓아낼까요?'],
    2: ['임대 사무실로 왔어요! 전화 받는 직원도 생겼어요.'],
    3: ['창밖으로 우리 구장이 보여요. 직원이 넷이에요!'],
    4: ['단장실이에요. 스카우트도 직접 보고하러 와요.'],
    5: ['구단 사옥 꼭대기 층! 창밖 구장이 한눈에 보여요.'],
  },
};

// ───────────────────────── 2군 퓨처스 파크 ─────────────────────────
const futures = {
  ko: '2군 구장', icon: '🌱', dir: 'futures/', mgr: { img: 'chp/fut', who: '2군 감독' },
  levels: BUILDINGS.futures.levels,
  img: (lv) => `fut${lv}`, night: (lv) => `fnight${lv}`, build: (lv) => `fbld${lv}`,
  geo: (lv) => (lv <= 2 ? { diamond: NEAR } : lv === 3 ? { diamond: FUT3 } : {}),
  cast: (lv) => {
    if (lv <= 2) return [
      { drill: 'fungo', field: true, look: FUT },
      { drill: 'catch', field: true, a: [0.42, -0.14], b: [0.86, -0.14], look: FUT },
      { drill: 'line', field: true, path: [[-0.18, 0.25], [-0.18, 1.3]], loop: false, n: lv === 1 ? 2 : 3, speed: 0.16, look: FUT },
      ...(lv === 1 ? [{ act: 'cat', path: [[86, 84], [97, 80]], k: 0.7, speed: 0.8, look: CAT }] : [{ act: 'coach', field: true, at: [-0.28, 0.05], look: COACH, paint: 'fut', prop: 'clip' }]),
    ];
    if (lv === 3) return [
      { drill: 'bp', field: true, look: FUT },
      { drill: 'line', path: [[60, 74], [80, 70], [92, 66]], loop: false, n: 4, k: 0.75, speed: 2.4, look: FUT },
      { drill: 'catch', a: [62, 60], b: [70, 58], k: 0.6, look: FUT },
      { act: 'walk', path: [[82, 46], [86, 60]], k: 0.6, speed: 1.5, look: FUT, say: 'walk' },
    ];
    if (lv === 4) return [
      { drill: 'line', path: [[12, 56], [24, 50], [36, 56], [24, 62], [12, 56]], loop: true, n: 5, k: 0.5, speed: 2.4, gap: 2.6, look: FUT },
      { drill: 'catch', a: [62, 66], b: [72, 64], k: 0.6, look: FUT },
      { drill: 'catch', a: [20, 74], b: [30, 74], k: 0.7, look: FUT },
      { act: 'walk', path: [[44, 72], [58, 70]], k: 0.65, speed: 1.5, look: FUT, say: 'walk' },
      { act: 'walk', path: [[50, 50], [48, 62]], k: 0.55, speed: 1.2, look: COACH, paint: 'fut', say: 'coach' },
    ];
    return [
      { drill: 'line', path: [[34, 56], [45, 51], [56, 56], [45, 61], [34, 56]], loop: true, n: 6, k: 0.45, speed: 2.2, gap: 2.4, look: FUT },
      { drill: 'catch', a: [80, 72], b: [89, 72], k: 0.6, look: FUT },
      { drill: 'catch', a: [10, 64], b: [18, 66], k: 0.55, look: FUT },
      { act: 'walk', path: [[55, 70], [68, 66]], k: 0.6, speed: 1.4, look: FUT, say: 'walk' },
      { act: 'walk', path: [[30, 76], [44, 74]], k: 0.7, speed: 1.4, look: COACH, paint: 'fut', say: 'coach' },
    ];
  },
  buildCast: (lv) => (lv <= 2 ? fieldWorkers() : tinyWorkers(0.75)),
  stat: (lv, L) => ({ ico: '🌱', txt: `2군 성장 ${gPct(L.growth)}`, label: '2군 성장' }),
  subs: ['dorm', 'academy', 'rehab', 'lights'],
  start: (lv) => ({ dorm: Math.min(3, lv), ...(lv >= 3 ? { academy: 1 } : {}), ...(lv >= 4 ? { rehab: 1 } : {}) }),
  pins: {
    1: { dorm: [14, 50] },
    2: { dorm: [24, 32], academy: [68, 30], rehab: [8, 44] },
    3: { dorm: [82, 38], academy: [66, 40], rehab: [56, 64], lights: [30, 24] },
    4: { dorm: [80, 36], academy: [66, 40], rehab: [52, 62], lights: [28, 38] },
    5: { dorm: [94, 62], academy: [88, 46], rehab: [70, 62], lights: [40, 30] },
  },
  names: { dorm: ['컨테이너 숙소', '기숙사', '유망주 하우스'], academy: ['교실 하나', '육성 아카데미', '아카데미 캠퍼스'], rehab: ['얼음 찜질 의자', '재활 훈련장', '재활 센터'], lights: ['작업등', '야간 조명', '풀 라이트'] },
  say: {
    dorm: ['컨테이너에서 자요… <b>기숙사</b>가 생기면 어린 선수 <b>기분</b>이 좋아져요.', '기숙사 생기고 애들 얼굴이 폈어요.', '유망주 하우스! 집보다 좋대요.'],
    academy: ['교실 하나로 버텨요. <b>아카데미</b>면 2군이 <b>빨리 커요</b>.', '육성 아카데미에서 기본기를 다져요.', '아카데미 캠퍼스, 유망주 공장이에요!'],
    rehab: ['얼음 찜질이 전부예요. <b>재활장</b>이면 부상에서 <b>빨리 돌아와요</b>.', '재활 훈련장 덕분에 복귀가 빨라졌어요.', '재활 센터, 1군 못지않아요.'],
    lights: ['해 지면 연습 끝이에요. <b>야간 조명</b>이면 <b>실전 경험</b>이 늘어요.', '야간 조명 아래서 연습 경기 해요!', '풀 라이트! 밤에도 낮 같아요.'],
  },
  pic: () => null,
  tips: {
    1: ['논 옆 임대 구장이에요. 그래도 애들 눈빛은 살아 있어요! <b>펑고</b> 받는 거 보세요.', '공이 자꾸 논에 빠져요… 하하.'],
    2: ['우리 구장이 생겼어요! 펑고, 캐치볼, 러닝 다 여기서 해요.'],
    3: ['퓨처스 컴플렉스! 배팅 연습 소리가 들리세요?'],
    4: ['육성 캠퍼스예요. 실내 훈련장 옆으로 러닝 하는 줄 보이세요?'],
    5: ['유망주 사관학교! 여기서 미래의 스타가 나와요.'],
  },
};

// ───────────────────────── 스프링캠프 ─────────────────────────
export const CAMPS = [
  { id: 'home', title: '국내 고흥', flag: '🇰🇷', cost: 0, eff: '성장 기본', desc: '돈이 안 들어요. 날씨가 추워 부상 조금 조심' },
  { id: 'okinawa', title: '일본 오키나와', flag: '🇯🇵', cost: 5000, eff: '성장 +8%', desc: '따뜻하고 연습 경기 상대가 많아요' },
  { id: 'australia', title: '호주 멜버른', flag: '🇦🇺', cost: 6500, eff: '성장 +10%', desc: '한여름이라 몸이 빨리 올라와요' },
  { id: 'arizona', title: '미국 애리조나', flag: '🇺🇸', cost: 9500, eff: '성장 +16%', desc: '최고 시설. 멀어서 개막 컨디션 조금 떨어져요' },
];
const camp = {
  ko: '스프링캠프', icon: '🌴', dir: 'camp/', mgr: { img: 'chp/camp', who: '수석 코치' }, isCamp: true,
  levels: CAMPS,
  img: (lv) => CAMPS[lv - 1].id, night: null, build: null,
  geo: () => ({ diamond: CAMPD, fk: 1.7 }),   // 캠프 선수는 더 크게 (12/25 캐릭터 크게)
  cast: () => [
    // 12/25: 캠프 그림은 홈 플레이트가 화면 맨 아래(87%)라 타자·포수가 말풍선에 가려 잘렸어요 → 내야·외야에서 하는 훈련으로
    { drill: 'catch', field: true, a: [0.55, 1.0], b: [1.0, 0.55], look: TEAM },
    { drill: 'catch', field: true, a: [-0.16, 0.45], b: [-0.16, 0.92], look: TEAM },
    { drill: 'catch', field: true, a: [1.35, 1.05], b: [1.05, 1.35], look: TEAM },
    { drill: 'line', field: true, path: [[1.15, -0.18], [2.0, -0.18]], loop: false, n: 4, speed: 0.22, look: { cap: C.navy } },
    { act: 'coach', field: true, at: [0.2, 0.55], look: COACH, paint: 'camp', prop: 'clip' },
    { act: 'stretch', field: true, at: [0.25, -0.25], look: TEAM },
    { act: 'stretch', field: true, at: [0.38, -0.25], look: TEAM },
  ],
  stat: (lv, L) => ({ ico: '🌴', txt: L.eff, label: '캠프 효과' }),
  subs: [],
  info: {
    field: { ico: '⚾', name: ['캠프 구장'], say: '오전엔 수비 훈련, 오후엔 배팅이에요. 지금은 <b>캐치볼</b> 중!' },
    pen: { ico: '🎯', name: ['불펜'], say: '투수들이 하루 50개씩 던져요. 어깨는 천천히 올려야 해요.' },
    track: { ico: '🏃', name: ['러닝 코스'], say: '외야 파울 라인 따라 전력 질주 10번! 다들 헉헉대요.' },
    dorm: { ico: '🏨', name: ['숙소'], say: '저녁엔 숙소에서 영상 미팅을 해요.' },
  },
  infoPins: { all: { field: [30, 31], pen: [84, 56], track: [86, 76], dorm: [18, 30] } },
  tips: { all: ['스프링캠프예요! 배팅 연습, 캐치볼, 러닝까지 다 보이죠?', '오른쪽 위 <b>캠프지 바꾸기</b>로 다른 나라에 갈 수 있어요.'] },
};


// ───────────────────────── 시설 안 방 (깃발을 누르면 들어가는 곳) ─────────────────────────
// 그림: assets/ui/<장소>/room/<pre><단계 1~3>.webp — 사람 없는 방 그림 위에 캐릭터가 움직여요.
const FAN = { hat: 'hair', shirt: C.pink, hand: C.skin, shoe: C.navy };
const FAN2 = { cap: C.navy, shirt: C.brick, hand: C.skin };
const CHEF = { wear: 'apron', hat: 'hair', shirt: C.white, hand: C.skin, shoe: C.black };
const UP = Math.PI;   // 뒤돌아 앉기 (화면·칠판을 보는 자세)
const R = (pre, cast, tip, lines) => ({ pre, cast, tip, lines });
const ROOM_LINES = {
  gymr: ['하나… 둘… 으라차!', '오늘은 하체 하는 날!', '쉬는 시간 30초!'],
  cager: ['딱! 오늘 감 좋아요', '하나만 더 던져 주세요!', '밀어 치기 연습 중이에요'],
  medr: ['아야야… 살살요!', '여기 뭉쳤네요, 풀어 드릴게요', '얼음찜질 10분 더!'],
  dinr: ['오늘 반찬 최고예요!', '단백질 챙겨 먹어야죠', '한 그릇 더 주세요!'],
  vidr: ['이 투수는 몸쪽 승부를 좋아해요', '여기서 배트가 늦었네…', '다시 한번 돌려 볼게요'],
  lngr: ['오늘 게임 한 판?', '어제 경기 대박이었지!', '커피 한 잔 할래?'],
  acadr: ['오늘은 번트 수업이에요', '필기 잘 해 두세요!', '질문 있는 사람?'],
  dormr: ['엄마한테 전화 중이에요', '오늘 훈련 힘들었다…', '내일은 1군 가고 싶다!'],
  foodr: ['치킨 나왔습니다~', '맥주 한 잔이요!', '줄이 길어도 맛있어요'],
  shopr: ['이 모자 예쁘다!', '유니폼에 이름 새겨 주세요', '매화봉 인형 하나 주세요!'],
  penr: ['어깨 데우는 중이에요', '나이스 볼!', '다음 이닝 준비 끝!'],
  kidsr: ['미끄럼틀 또 탈래!', '매화봉이다~!', '나도 홈런 칠 거야!'],
  skyr: ['여기서 보니 구장이 한눈에!', '다음 시즌 스폰서 얘기 좀 하시죠', '음식 나왔습니다~'],
};
const roomCast = {
  gym: (l) => [
    { act: 'lift', at: [50, 75], look: GYM, prop: 'bar', say: 'gymr' },
    { act: 'squat', at: [30, 82], look: GYM2, say: 'gymr' },
    { act: 'stretch', at: [70, 83], look: GYM2 },
    ...(l >= 2 ? [{ act: 'curl', at: [24, 72], look: GYM, prop: 'dumb', yaw: 0.5, say: 'gymr' }, { act: 'coach', at: [62, 70], look: COACH, paint: 'cond', prop: 'clip' }] : []),
    ...(l >= 3 ? [{ act: 'lift', at: [80, 74], look: { ...GYM, shirt: C.navy }, prop: 'bar', say: 'gymr' }, { act: 'run', path: [[14, 88], [44, 88]], speed: 4, look: GYM2 }] : []),
  ],
  cage: (l) => [
    { act: 'swing', at: [42, 74], look: TEAM, prop: 'bat', yaw: -0.5, say: 'cager' },
    { act: 'coach', at: [24, 82], look: COACH, paint: 'camp', prop: 'clip', yaw: 0.6 },
    ...(l >= 2 ? [{ act: 'swing', at: [64, 76], look: { cap: C.navy }, prop: 'bat', yaw: -0.5, say: 'cager' }] : [{ act: 'sit', at: [66, 84], look: TEAM, prop: 'towel' }]),
    ...(l >= 3 ? [{ act: 'type', at: [80, 80], look: STAFF, yaw: -0.6, say: 'type' }] : []),
  ],
  pitch: (l) => [
    { drill: 'catch', a: [34, 84], b: [56, 68], look: TEAM },
    { act: 'coach', at: [18, 78], look: COACH, paint: 'pcoach', prop: 'clip', yaw: 0.6 },
    ...(l >= 2 ? [{ drill: 'catch', a: [66, 86], b: [78, 70], look: { cap: C.navy } }] : []),
  ],
  agil: (l) => [
    { drill: 'line', path: [[18, 86], [80, 80]], loop: false, n: 2 + l, speed: 3.5, gap: 6, look: GYM2 },
    { act: 'coach', at: [50, 70], look: COACH, paint: 'cond', prop: 'clip' },
    ...(l >= 2 ? [{ act: 'stretch', at: [26, 74], look: GYM }] : []),
    ...(l >= 3 ? [{ act: 'squat', at: [74, 72], look: GYM }] : []),
  ],
  med: (l) => [
    { act: 'lie', at: [[0, 17, 79, 78][l], [0, 70, 62, 64][l]], fixed: 1, look: GYM, say: 'lie' },   // 치료대 위에 엎드려 누워요 (그림 아래 끝 = 치료대 윗면)
    { act: 'treat', at: [[0, 31, 64, 66][l], [0, 77, 71, 73][l]], fixed: 1, yaw: l === 1 ? -1.2 : 1.2, look: TRAINER, paint: 'cond', say: 'medr' },   // 치료대 옆에서 두 손으로 눌러 주기
    { act: 'stretch', at: [l === 1 ? 56 : 24, 78], look: GYM2 },
    ...(l >= 2 ? [{ act: 'patient', at: [36, 82], look: { ...GYM2, shirt: C.white }, say: 'patient' }, { act: 'treat', at: [44, 81], yaw: -1.5, look: { ...TRAINER, cap: C.white }, say: 'medr' }] : []),
    ...(l >= 3 ? [{ act: 'walk', path: [[30, 70], [62, 70]], speed: 2.5, look: TRAINER, prop: 'clip', say: 'medr' }] : []),
  ],
  rec: (l) => [   // 앉는 사람은 그림 속 벤치·안마 의자·선베드 자리에만 (seat)
    { act: 'sit', at: [[0, 84, 18, 13][l], [0, 67, 69, 74][l]], seat: 1, fixed: 1, look: GYM, prop: 'towel', say: 'sit' },
    ...(l === 2 ? [] : [{ act: 'patient', at: [[0, 24, 56, 56][l], [0, 72, 72, 72][l]], fixed: 1, look: GYM2, say: 'patient' }]),   // 2단계는 안마 의자 둘에만 (방 한가운데 서 있지 않게)
    ...(l >= 2 ? [{ act: 'sit', at: l === 2 ? [75, 67] : [21, 67], seat: 1, fixed: 1, look: GYM, prop: 'towel', say: 'sit' }] : []),
  ],
  din: (l) => [   // 밥은 그림 속 벤치·식탁 의자에 앉아서 (seat)
    { act: 'eat', at: [[0, 85, 13, 12][l], [0, 80, 72, 72][l]], seat: 1, fixed: 1, look: TEAM, say: 'dinr' },
    l === 1 ? { act: 'talk', at: [46, 70], fixed: 1, look: { cap: C.navy }, yaw: 0.6, say: 'dinr' } : { act: 'eat', at: l === 2 ? [83, 72] : [81, 73], seat: 1, fixed: 1, look: { cap: C.navy }, say: 'dinr' },
    l === 1 ? { act: 'talk', at: [58, 70], fixed: 1, look: GYM2, yaw: -0.6, say: 'dinr' } : { act: 'eat', at: l === 2 ? [92, 73] : [93, 73], seat: 1, fixed: 1, look: GYM2, say: 'dinr' },
  ],
  lng: (l) => [
    { act: 'sit', at: [[0, 30, 24, 8][l], [0, 77, 68, 72][l]], seat: 1, fixed: 1, look: GYM, say: 'lngr' },
    { act: 'talk', at: [50, 76], look: TEAM, yaw: 0.8, say: 'lngr' },
    { act: 'talk', at: [58, 76], look: GYM2, yaw: -0.8, say: 'lngr' },
    ...(l >= 2 ? [{ act: 'eat', at: [72, 82], look: { cap: C.navy }, say: 'lngr' }] : []),
  ],
  vid: (l) => [
    { act: 'talk', at: [50, 68], look: COACH, paint: 'camp', prop: 'clip', say: 'vidr' },
    // 선수들은 의자에 앉아 화면을 보는 뒷모습 그림 한 줄 (stadium.html DECALS 'img')
    ...(l >= 3 ? [{ act: 'type', at: [22, 78], yaw: 0.6, look: STAFF, say: 'type' }] : []),
  ],
  dorm: (l) => [
    { act: 'sit', at: [[0, 24, 14, 70][l], [0, 74, 71, 72][l]], seat: 1, fixed: 1, look: FUT, say: 'dormr' },   // 침대·소파에 앉아서
    { act: 'phone', at: [56, 74], look: { ...FUT, cap: undefined, hat: 'hair', pl: 1 }, prop: 'phone', say: 'dormr' },
    { act: 'stretch', at: [70, 80], look: FUT },
    ...(l >= 2 ? [{ act: 'walk', path: [[20, 72], [50, 72]], speed: 2, look: FUT, prop: 'towel', say: 'dormr' }] : []),
  ],
  acad: (l) => [
    { act: 'talk', at: [50, 68], look: COACH, paint: 'fut', prop: 'clip', say: 'acadr' },
    // 학생들은 책상 의자에 앉아 칠판을 보는 뒷모습 그림 한 줄 (stadium.html DECALS 'img')
  ],
  rehab: (l) => [
    { act: 'patient', at: [[0, 12, 86, 84][l], [0, 74, 71, 66][l]], seat: 1, fixed: 1, look: FUT, say: 'patient' },   // 의자·치료대에 앉아서
    { act: 'treat', at: [[0, 22, 77, 75][l], [0, 74, 72, 68][l]], fixed: 1, yaw: l === 1 ? -1.4 : 1.4, look: TRAINER, paint: 'cond', say: 'medr' },
    { act: 'stretch', at: [52, 74], look: FUT },
    ...(l >= 2 ? [{ act: 'squat', at: [72, 80], look: FUT }, { act: 'walk', path: [[30, 70], [66, 70]], speed: 1.6, look: FUT, say: 'patient' }] : []),
  ],
  food: (l) => [
    l === 1 ? { act: 'vendor', path: [[24, 61], [46, 74]], speed: 0.8, look: CHEF, prop: 'tray', say: 'foodr' } : { act: 'talk', at: [l === 2 ? 88 : 89, l === 2 ? 64 : 65], fixed: 1, yaw: -0.5, look: CHEF, say: 'foodr' },   // 2·3단계: 오른쪽 매대 계산대 뒤에 서서 손님을 맞아요 (매대 앞판은 room fore가 다시 그려 가려요)
    { act: 'talk', at: l === 1 ? [30, 70] : [47, 71], fixed: 1, look: FAN, yaw: l === 1 ? -0.9 : 0.5, say: 'foodr' },   // 카운터 앞에 줄 선 손님 (앞사람·뒷사람)
    { act: 'phone', at: l === 1 ? [40, 73] : [56, 75], fixed: 1, look: FAN2, prop: 'phone', yaw: -0.9, say: 'foodr' },
    ...(l >= 2 ? [{ act: 'talk', at: [70, 72], fixed: 1, look: KID, yaw: -0.9, say: 'kid' }] : []),
  ],
  shop: (l) => [
    { act: 'talk', at: [54, 72], look: STAFF, say: 'shopr' },
    { act: 'talk', at: [36, 72], fixed: 1, look: FAN, yaw: -1.1, say: 'shopr' },   // 옷걸이·선반 앞에서 물건 고르는 손님
    { act: 'talk', at: [68, 74], fixed: 1, look: KID, yaw: 1.1, say: 'shopr' },
    ...(l >= 2 ? [{ act: 'phone', at: [24, 74], fixed: 1, look: FAN2, prop: 'phone', yaw: -0.6, say: 'shopr' }] : []),
  ],
  pen: (l) => [
    { drill: 'catch', a: [42, 72], b: [44, 90], look: TEAM },
    { act: 'coach', at: [22, 80], look: COACH, paint: 'pcoach', prop: 'clip', yaw: 0.6, say: 'penr' },
    ...(l >= 2 ? [{ drill: 'catch', a: [58, 72], b: [62, 90], look: { cap: C.navy } }] : []),
  ],
  kids: (l) => [
    { act: 'wander', at: [36, 80], area: [24, 74, 50, 88], k: 1.9, look: KID, say: 'kidsr' },
    { act: 'wander', at: [60, 82], area: [52, 76, 74, 90], k: 1.9, look: { cap: C.pink, shirt: C.gold }, say: 'kidsr' },
    { act: 'walk', path: [[20, 86], [44, 86]], speed: 1.2, look: FAN, say: 'fan' },
    ...(l >= 2 ? [{ act: 'dance', at: [50, 74] }, { act: 'run', path: [[60, 90], [82, 84]], speed: 3, k: 1.9, look: KID, say: 'kidsr' }] : []),
  ],
  sky: (l) => [
    { act: 'sit', at: [[0, 38, 72, 79][l], [0, 68, 65, 67][l]], seat: 1, fixed: 1, yaw: l === 1 ? UP : 0.4, look: FAN2, say: 'skyr' },   // 접이식 의자·소파에 앉아서
    { act: 'sit', at: [[0, 45, 85, 90][l], [0, 68, 71, 70][l]], seat: 1, fixed: 1, yaw: l === 1 ? UP : -0.4, look: FAN, say: 'skyr' },
    { act: 'carry', path: [[22, 86], [70, 86]], speed: 2, look: CHEF, prop: 'tray', say: 'skyr' },
    ...(l >= 2 ? [{ act: 'talk', at: [76, 74], look: { ...STAFF, shirt: C.navy }, yaw: -0.6, say: 'skyr' }] : []),
  ],
};
// 스카우트 면담실: 팀장 + 면담 온 고교생(+부모님) + 보조 스카우트
{
  const SC = { cap: C.navy, shirt: C.navy, hand: C.skin }, HS = { cap: C.green, shirt: C.white }, MOM = { hat: 'hair', hairC: 0x3a2a1a, shirt: C.pink, hand: C.skin, shoe: C.navy, fix: 's06' }, AS = { hat: 'hair', hairC: 0x5a3a1a, shirt: C.sky, hand: C.skin };
  roomCast.scout = (l) => [
    { act: 'talk', at: l === 1 ? [50, 72] : l === 2 ? [49, 75] : [52, 77], fixed: 1, look: SC, paint: 'scout', prop: 'clip', yaw: -0.55, say: 'scoutr' },
    { act: 'sit', at: l === 1 ? [36, 69] : l === 2 ? [64, 72] : [22, 73], seat: 1, fixed: 1, yaw: l === 2 ? -0.5 : 0.5, look: HS, say: 'hsr' },   // 의자·소파에 앉아서
    ...(l === 1 ? [{ act: 'cat', path: [[66, 74], [80, 72]], k: 1, speed: 1, look: { cap: 0xd9a066, shirt: 0xd9a066 } }] : []),
    ...(l >= 2 ? [{ act: 'sit', at: l === 2 ? [33, 73] : [72, 71], seat: 1, fixed: 1, yaw: l === 2 ? 0.5 : -0.5, look: MOM, say: 'momr' }] : []),
    ...(l === 2 ? [{ act: 'carry', path: [[88, 74], [76, 74]], speed: 1.2, look: AS, prop: 'papers', say: 'asr' }] : []),
    ...(l === 3 ? [{ act: 'type', at: [76, 70], look: AS, yaw: -0.6, say: 'asr' }, { act: 'phone', at: [88, 76], look: { ...AS, shirt: C.gold }, prop: 'phone', yaw: -0.5 }] : []),
  ];
  Object.assign(ROOM_LINES, { scoutr: ['직구가 살아 있어요!', '변화구 하나만 더 보죠', '부모님, 우리 팀 자랑 좀 할게요'], hsr: ['꼭 이 팀에서 뛰고 싶어요!', '커브 자신 있어요!', '떨려요…'], momr: ['우리 애 잘 부탁드려요', '계약금은 얼마나…?'], asr: ['리포트 정리했습니다', '영상 다시 돌려볼게요'] });
}
const room = (pre, tip) => R(pre, roomCast[pre], tip, ROOM_LINES);
clubhouse.rooms = {
  weight: room('gym', '파워·구위·체력이 자라는 곳이에요. 선수를 눌러 보세요!'),
  cage: room('cage', '배트 소리가 쉬지 않아요. <b>컨택</b>이 여기서 늘어요.'),
  pitchlab: room('pitch', '투수들이 그물에 공을 던져요. <b>제구·변화구</b> 연습 중!'),
  agility: room('agil', '사다리·콘 사이를 뛰어요. <b>주력·수비</b>가 좋아져요.'),
  medical: room('med', '트레이너가 마사지하고 치료 중이에요. 침대 위 선수를 눌러 보세요.'),
  recovery: room('rec', '얼음물에 몸 담그고 쉬는 곳이에요. <b>컨디션</b>이 돌아와요.'),
  dining: room('din', '밥 먹는 시간! 맛있게 먹으면 <b>기분</b>이 올라요.'),
  lounge: room('lng', '수다 떨고 쉬는 곳이에요. 친해지면 <b>팀 케미</b>가 좋아져요.'),
  video: room('vid', '코치가 영상을 보여 주며 설명해요. <b>선구안</b>이 늘어요.'),
};
// ── 사람까지 한 장에 통째로 그린 방 장면 (12/26: 체력실 시험판을 모든 방으로) — 인형 스티커 대신 그림 속 사람들, 머리 위 이름표 깃발 ──
//   키 = 단계 + 날마다 바뀌는 장면: a 평소 · n 슬럼프 선수가 남은 밤 · b 생일 · r 비 오는 날. 그 단계에 없는 장면이면 평소(a)로.
//   T(x, y, 누구, 한마디): x·y = 그림 가로·세로 %(머리 꼭대기), 누구 = 숫자면 우리 선수 이름 순번, 글자면 그대로 이름표.
const T = (x, y, who, say) => ({ x, y, who, say });
const SC = {
  gym: { ico: 'weight', c: '컨디셔닝 코치', k: {
    '1a': [T(27, 42, 0, '덤벨 컬 열 개만 더!'), T(44, 46, 1, '이 타이어… 왜 이렇게 무거워…'), T(64, 38, 2, '땀이 줄줄… 30초만 쉴게요'), T(81, 53, 3, '하체는 거짓말을 안 해요')],
    '2a': [T(17, 43, 0, '무릎은 발끝 방향으로!'), T(39, 53, 1, '하나 더… 으라차!'), T(61, 45, 'c', '좋아, 마지막 세트다!'), T(81, 49, 2, '팔뚝이 터질 것 같아요')],
    '3a': [T(15, 46, 0, '썰매 밀기 세 바퀴 남았어요'), T(35, 47, 1, '데드리프트 자세 봐 주세요'), T(50, 49, 2, '밴드 스트레칭으로 어깨 풀기'), T(67, 39, 'c', '기록 좋아졌다! 화면 봐 봐'), T(81, 47, 3, '케이블 당기기 20개!')],
    '1n': [T(44, 49, 0, '요즘 공이 안 맞아요… 혼자 좀 더 하다 갈게요'), T(82, 49, 'c', '너무 늦기 전에 들어가라. 불은 내가 끌게')],
    '2n': [T(50, 43, 0, '요즘 공이 안 맞아요… 혼자 좀 더 있다 갈게요')],
    '2b': [T(17, 43, 1, '생일인데 운동은 해야지!'), T(33, 43, 2, '생일 축하합니다~♪'), T(50, 39, 0, '오늘 제 생일이에요! 케이크 같이 먹어요'), T(67, 44, 3, '소원 빌어, 홈런 10개!'), T(80, 33, 'c', '케이크 먹고 내일 두 배로 뛰자!')],
    '3b': [T(15, 47, 1, '생일엔 썰매도 가볍네!'), T(26, 54, 2, '꽃가루 발사~!'), T(49, 41, 0, '후~ 소원은 비밀이에요'), T(64, 54, 'c', '생일 축하한다! 촛불 끄고 한 세트!'), T(80, 49, 3, '박수! 짝짝짝')],
    '2r': [T(17, 43, 0, '비 와서 오늘은 안에서!'), T(32, 44, 1, '허들 하나 더!'), T(46, 43, 2, '헤헤, 이거 재밌다'), T(63, 44, 3, '점프! …아 발 걸렸다'), T(80, 37, 'c', '삑! 무릎 높이!')],
  } },
  cage: { ico: 'cage', c: '타격 코치', k: {
    '1a': [T(40, 44, 0, '티 배팅부터! 공 끝까지 보고…'), T(70, 47, 'c', '힘 빼! 손목 말고 허리로'), T(88, 40, 1, '다음 제 차례죠? 배트 들고 대기!')],
    '2a': [T(43, 43, 0, '딱! 오늘 감 좋아요!'), T(64, 45, 'c', '방금 그거, 그 타이밍 기억해'), T(82, 49, 1, '기계 공 140으로 올려 주세요')],
    '3a': [T(13, 44, 0, '센서가 제 스윙을 다 재요'), T(41, 42, 'c', '그래프 봐, 발사각이 좋아졌다'), T(63, 46, 1, '어제 제 스윙이랑 비교 중…'), T(88, 36, '분석관', '배트 스피드 3km 늘었어요')],
    '2n': [T(40, 45, 0, '안 맞아도 될 때까지 친다…'), T(64, 45, 'c', '커피 한 잔 줄까? 오늘은 백 개만 더')],
  } },
  pitch: { ico: 'pitch', c: '투수 코치', k: {
    '1a': [T(20, 45, 'c', '팔 스윙 좋다, 하나 더'), T(46, 37, 0, '그물 정중앙! 보셨죠?'), T(81, 51, 1, '공 주워 올게요~')],
    '2a': [T(20, 37, 0, '커브 그립 이렇게 맞나요?'), T(50, 53, 2, '미트 소리 좋다!'), T(76, 44, 'c', '영상 찍었다, 이따 같이 보자'), T(88, 49, 1, '어깨 다 풀었어요!')],
    '3a': [T(19, 45, 'c', '태블릿 회전수 봐, 2500 넘었다'), T(45, 47, 0, '하나 더 던질게요!'), T(69, 53, '분석관', '이번 공 좋았어요'), T(88, 47, 1, '수건 챙겨 왔어요')],
    '2r': [T(21, 37, 0, '비 오는 날엔 그립 연습이지~'), T(60, 50, 1, '모자 다 젖었네…'), T(76, 44, 'c', '밖은 무리다, 오늘은 안에서')],
  } },
  agil: { ico: 'agility', c: '주루 코치', k: {
    '1a': [T(31, 30, 0, '사다리 끝까지 안 걸리기!'), T(52, 31, 'c', '삑! 발 더 빨리!'), T(68, 37, 1, '헉헉… 콘 하나만 더'), T(86, 38, 2, '제 차례 언제예요?')],
    '2a': [T(14, 45, 'c', '기록 쟀다, 0.2초 빨라졌어'), T(33, 51, 0, '콘 사이로 지그재그!'), T(58, 42, 1, '허들… 넘었다!'), T(76, 52, 2, '숨 좀 고르고요…')],
    '3a': [T(49, 36, 0, '전력 질주! 비켜요~'), T(74, 43, 'c', '10m 1.62초! 팀 신기록이다'), T(88, 39, 1, '저도 저만큼 뛸 수 있어요')],
    '2r': [T(14, 46, 'c', '비 와서 실내다. 무릎 높이!'), T(39, 40, 0, '하하, 비 맞고 뛰어 들어왔어요'), T(58, 42, 1, '허들 하나 더!'), T(76, 53, 2, '덤벨까지 들어야 돼요?')],
  } },
  med: { ico: 'medical', c: '트레이너', k: {
    '1a': [T(16, 39, 0, '아이스팩 시원하다~'), T(35, 35, 'c', '여기 뭉쳤네. 좀 아플 거야'), T(63, 50, 1, '아야야, 살살 해 주세요')],
    '2a': [T(58, 44, 'c', '오늘 몸 상태 적어 둘게'), T(81, 37, '마사지 트레이너', '등 근육 풀어 줄게'), T(92, 52, 0, '아~ 여기가 천국이다')],
    '3a': [T(17, 50, '팀 닥터', '붓기는 많이 빠졌어요'), T(30, 43, 0, '이제 던져도 되나요?'), T(49, 42, 1, '밴드 당기기 스무 번!'), T(61, 43, 'c', '천천히, 반동 없이'), T(89, 48, 2, '얼음 올려 놓고 한숨 잘게요')],
    '2n': [T(24, 45, 'c', '…오늘 기록 정리하고 갈게'), T(91, 48, 0, '이번 주엔 몸이 왜 이렇게 무겁지…')],
  } },
  rec: { ico: 'recovery', c: '트레이너', k: {
    '1a': [T(11, 42, 0, '으으, 얼음물 너무 차가워요!'), T(30, 48, 1, '수건 덮고 오 분만…'), T(51, 39, 'c', '부채질 서비스 들어간다~')],
    '2a': [T(14, 41, 0, '안마 의자… 일어나기 싫다…'), T(40, 42, 1, '냉탕 3분 버티기!'), T(65, 39, 'c', '2분 남았다, 참아!')],
    '3a': [T(10, 51, 0, '조명 따뜻하다, 잠 온다…'), T(41, 49, 1, '온탕 최고!'), T(71, 47, 'c', '주스 마시고 쉬어'), T(88, 45, 2, '가운 입으니 호텔 같아요')],
    '2b': [T(13, 41, 0, '생일이라고 안마 의자 독차지!'), T(35, 30, 1, '케이크 배달 왔습니다~'), T(50, 32, 2, '촛불 꺼, 얼른!'), T(66, 39, 'c', '뿌우~ 생일 축하한다!')],
  } },
  din: { ico: 'dining', c: '조리장', k: {
    '1a': [T(37, 37, 'c', '라면 불기 전에 먹어!'), T(67, 42, 0, '후루룩… 국물이 끝내줘요'), T(87, 44, 1, '뜨거워, 뜨거워!')],
    '2a': [T(34, 43, 'c', '밥 더 줄까? 많이 먹어야 커'), T(56, 45, 0, '오늘 메뉴 제육볶음!'), T(69, 40, '코치', '단백질 꼭 챙겨 먹어라'), T(83, 51, 1, '볼이 터지게 먹는 중…'), T(95, 47, 2, '냠냠')],
    '3a': [T(39, 40, 'c', '오늘은 갈비 구이다!'), T(44, 56, 0, '건배! 오늘 이긴 기념!'), T(60, 56, 1, '주스로 건배~'), T(76, 53, 2, '샐러드… 꼭 먹어야 돼요?')],
    '2b': [T(23, 30, 'c', '생일엔 미역국이지!'), T(51, 37, 0, '저 오늘 생일이에요, 헤헤'), T(62, 45, 1, '생일 축하해!'), T(71, 46, 2, '케이크 먼저 먹자!'), T(84, 53, 3, '와아아~!')],
  } },
  lng: { ico: 'lounge', c: '', k: {
    '1a': [T(24, 48, 0, '쿨쿨… 깨우지 마세요'), T(42, 44, 1, '이번 판은 내가 이긴다'), T(58, 45, 2, '카드 패가 영…'), T(68, 41, 3, '나도 끼워 줘!')],
    '2a': [T(26, 50, 0, '만화 한 권만 더 보고요'), T(48, 52, 1, '아 졌다! 한 판 더!'), T(61, 50, 2, '이겼다아아!')],
    '3a': [T(26, 48, 0, '음악 들으면서 쉬는 중'), T(37, 44, 1, '커피 내려 줄까?'), T(38, 59, 2, '여기 너무 좋다…'), T(66, 43, 3, '이 공 넣으면 내가 이겨'), T(84, 45, 4, '흐흐, 못 넣을걸?')],
  } },
  vid: { ico: 'video', c: '전력분석 코치', k: {
    '1a': [T(41, 40, 0, '메모 메모…'), T(56, 36, 'c', '여기 봐, 이 투수 버릇 있다'), T(80, 47, 1, '…졸린 거 아니에요')],
    '2a': [T(30, 48, 0, '헉, 제 스윙이 저랬어요?'), T(59, 41, 'c', '여기서 어깨가 먼저 열려'), T(72, 49, 1, '저도 봐 주세요!')],
    '3a': [T(12, 50, 0, '질문 있어요!'), T(24, 48, 1, '음료 마시면서 보는 중'), T(38, 42, 'c', '이 슬라이더 궤적을 보자'), T(89, 50, 2, '와, 저 공 어떻게 쳐요?')],
    '2n': [T(42, 42, 0, '삼진 장면만 몇 번째 보는지…'), T(63, 39, 'c', '괜찮아. 고칠 데가 보이면 반은 된 거야')],
  } },
  dorm: { ico: 'dorm', c: '', y: 1, k: {
    '1a': [T(22, 30, 0, '손전등 켜고 만화 보는 중'), T(17, 50, 1, '쿨쿨… 드르렁…'), T(68, 44, 2, '양치하고 잘게요~')],
    '2a': [T(16, 49, 0, '드르렁… 음냐…'), T(48, 47, 1, '자기 전 음악 한 곡만'), T(70, 44, 2, '알람 다섯 시! 맞춰 놨어요')],
    '3a': [T(12, 53, 0, '안대 끼고 꿀잠 중…'), T(31, 46, 1, '오늘 훈련 일지 쓰는 중'), T(60, 46, 2, '다들 잘 자요~')],
    '2b': [T(22, 27, 0, '어? 다들 왜 안 자?'), T(38, 46, 1, '쉿! 깜짝 파티야'), T(49, 44, 2, '생일 축하해~♪'), T(61, 44, 3, '촛불 불어!')],
  } },
  acad: { ico: 'academy', c: '2군 코치', y: 1, k: {
    '1a': [T(29, 50, 0, '땅볼 잡았다!'), T(60, 31, 'c', '자세 낮추고, 공 끝까지!'), T(76, 50, 1, '1루까지 전력으로!')],
    '2a': [T(44, 41, 'c', '번트는 배트로 공을 받는 거야'), T(56, 53, 0, '이렇게요? 혀가 자꾸 나와요'), T(68, 55, 1, '번트… 생각보다 어렵다')],
    '3a': [T(35, 38, 'c', '그립은 이렇게 잡아 봐'), T(57, 47, 0, '찍고 있죠? 지금 던져요!'), T(76, 56, 1, '영상 잘 나왔어!')],
  } },
  rehab: { ico: 'rehab', c: '재활 트레이너', y: 1, k: {
    '1a': [T(15, 39, 0, '팔 다 나으면 다시 던질 거예요'), T(47, 42, 'c', '테이프 감아 줄게, 손 펴 봐'), T(61, 39, 1, '조금씩 나아지고 있어요'), T(84, 42, 2, '선풍기 바람 최고')],
    '2a': [T(18, 36, 'c', '천천히 당겨, 무리하지 말고'), T(45, 35, 0, '으으… 하나만 더…'), T(82, 34, 1, '자전거 20분 째!')],
    '3a': [T(48, 61, 0, '물속에서 걸으니 안 아파요!'), T(66, 56, 'c', '좋아, 오늘 많이 걸었다'), T(29, 44, '재활 의사', '다음 주엔 공 잡아도 돼요')],
    '2n': [T(19, 37, 'c', '…늦었는데 아직 하고 있네'), T(46, 36, 0, '빨리 나아서 1군 갈 거예요…')],
  } },
  scout: { ico: 'scout', c: '스카우트', k: {
    '1a': [T(44, 36, 'c', '서류가 어디 갔더라…'), T(59, 47, '고교 유망주', '저… 프로 가고 싶습니다!'), T(82, 46, '스카우트', '쿨쿨…')],
    '2a': [T(39, 39, '스카우트 팀장', '이 영상 봐, 어깨가 좋지?'), T(61, 42, '고교 유망주', '열심히 하겠습니다!'), T(77, 51, '보호자', '잘 부탁드립니다~')],
    '3a': [T(32, 33, '스카우트 팀장', '수치를 보면 답이 나와요'), T(50, 36, '외국인 유망주', 'Nice to meet you! 반가워요!'), T(66, 36, '스카우트', '환영합니다!'), T(86, 43, '통역', '여기서 뛰고 싶대요')],
  } },
  food: { ico: 'food', c: '사장님', k: {
    '1a': [T(20, 33, 'c', '꼬치 나왔어요~'), T(35, 39, '팬', '핫도그 하나 주세요!'), T(51, 41, '팬', '오늘은 꼭 이긴다!'), T(67, 58, '꼬마 팬', '저것도 먹고 싶어요!')],
    '2a': [T(20, 54, '팬', '치킨엔 시원한 음료지!'), T(36, 56, '팬', '두 마리 샀어요, 헤헤'), T(49, 49, 'c', '양념 반 후라이드 반!'), T(68, 58, '할아버지 팬', '오십 년째 이 팀 응원해'), T(82, 48, '직원', '줄 서 주세요~')],
    '3a': [T(27, 39, 'c', '불쇼 들어갑니다!'), T(41, 47, '아빠 팬', '치킨 한 통 다 먹자!'), T(59, 49, '엄마 팬', '천천히 먹어~'), T(63, 61, '꼬마 팬', '양념이 볼에 묻었어요')],
  } },
  shop: { ico: 'shop', c: '점원', k: {
    '1a': [T(33, 29, 'c', '새 모자 들어왔어요'), T(60, 37, '팬', '어때요, 잘 어울려요?'), T(79, 47, '꼬마 팬', '이 인형 사 주세요!')],
    '2a': [T(16, 46, '꼬마 팬', '방망이 휘두르기!'), T(25, 40, '아빠 팬', '하나씩만 사자~'), T(57, 44, '팬', '이 유니폼 너무 예뻐!'), T(87, 36, 'c', '사이즈 다 있어요~')],
    '3a': [T(51, 39, 'c', '이름 새겨 드릴게요!'), T(25, 62, '꼬마 팬', '사인볼이다…!'), T(73, 48, '팬', '여기서 사진 한 장!')],
  } },
  pen: { ico: 'bullpen', c: '불펜 코치', k: {
    '1a': [T(16, 43, '불펜 포수', '좋아, 미트 소리 좋다!'), T(26, 37, 0, '나도 몸 풀어야지'), T(60, 26, 1, '하나 더 던지고 들어갈게요!'), T(84, 42, 'c', '네, 몸 다 풀었습니다!')],
    '2a': [T(26, 40, 0, '시속 148! 봤어요?'), T(44, 44, '불펜 포수', '나이스 볼!'), T(62, 37, 1, '어깨 다 풀었어요'), T(78, 44, 'c', '구속 좋다, 준비해')],
    '3a': [T(9, 45, 0, '물 마시고 대기 중~'), T(38, 43, 1, '마무리는 나야!'), T(51, 46, '불펜 포수', '들어와!'), T(68, 42, 'c', '오늘 9회는 네 차례다')],
  } },
  kids: { ico: 'kids', c: '진행 요원', k: {
    '1a': [T(19, 44, '꼬마 팬', '이랴, 이랴!'), T(46, 53, '꼬마 팬', '공 던진다~'), T(60, 52, '꼬마 팬', '잡았다!'), T(69, 32, 'c', '잘한다, 짝짝짝!')],
    '2a': [T(10, 47, '꼬마 팬', '볼풀 최고!'), T(20, 46, '꼬마 팬', '야호~!'), T(30, 48, 'c', '같이 놀자!'), T(75, 47, '꼬마 팬', '홈런 치는 중!')],
    '3a': [T(13, 59, '꼬마 팬', '회전목마 또 탈래'), T(24, 59, '꼬마 팬', '배고파요'), T(42, 54, '꼬마 팬', '저쪽 분수 가 보자!'), T(76, 57, 'c', '하이파이브!'), T(89, 60, '꼬마 팬', '야구 선수 될 거예요')],
  } },
  sky: { ico: 'skybox', c: '', k: {
    '1a': [T(23, 41, '관리인', '여기 자리 좁아도 명당이에요'), T(34, 40, '매점 아저씨', '간식 왔어요~'), T(58, 38, '팬', '이겨라, 이겨라!'), T(77, 37, '팬', '땅콩 먹으면서 응원 중'), T(88, 40, '팬', '와, 잘 보인다!')],
    '2a': [T(23, 42, '웨이터', '간식 내 왔습니다'), T(41, 39, '팬', '홈런이다아아!'), T(71, 43, '후원사 손님', '건배! 오늘 경기 좋네요')],
    '3a': [T(16, 50, '웨이터', '한 잔 더 따라 드릴게요'), T(29, 59, '꼬마 손님', '우와, 구장이 다 보여요!'), T(45, 42, 'VIP 손님', '이 팀, 요즘 잘하네요'), T(58, 42, 'VIP 손님', '건배!')],
  } },
};
const SCN = ['박배불', '강무서', '오말순', '김덥석', '이꾸벅'];
const sceneOf = (pre) => (l, c) => {
  const S = SC[pre], lv = Math.max(1, Math.min(3, l || 1)), key = S.k[lv + c.pick] ? lv + c.pick : lv + 'a', nm = S.y ? c.names2 || c.names : c.names;
  return { img: `room/${pre}P${key}`, ico: S.ico, tags: S.k[key].map((t) => ({ x: t.x, y: t.y, say: t.say, name: typeof t.who === 'number' ? nm[t.who] || SCN[t.who % 5] : t.who === 'c' ? S.c : t.who })) };
};
for (const [k, pre] of Object.entries({ weight: 'gym', cage: 'cage', pitchlab: 'pitch', agility: 'agil', medical: 'med', recovery: 'rec', dining: 'din', lounge: 'lng', video: 'vid' })) clubhouse.rooms[k].scene = sceneOf(pre);
futures.rooms = {
  dorm: room('dorm', '어린 선수들이 사는 곳이에요. 편할수록 <b>기분</b>이 좋아요.'),
  academy: room('acad', '기본기 수업 중이에요. 2군이 <b>빨리 커요</b>.'),
  rehab: room('rehab', '다친 선수가 재활 중이에요. 마사지 받고 조금씩 걸어요.'),
};
stadium.rooms = {
  foodcourt: room('food', '경기 날엔 여기가 제일 붐벼요. 관중이 쓰는 돈이 늘어요.'),
  teamstore: room('shop', '팬들이 모자랑 유니폼을 골라요. <b>굿즈 매출</b>!'),
  bullpen: room('pen', '불펜 투수들이 몸 푸는 중이에요.'),
  kidszone: room('kids', '꼬마 팬들이 신났어요. <b>가족 팬</b>이 늘어요.'),
  skybox: room('sky', 'VIP 손님들이 경기를 봐요. 홈 경기마다 수입이 생겨요.'),
};
office.rooms = { scout: room('scout', '스카우트가 데려온 선수를 직접 만나는 방이에요. <b>면담</b> 깃발을 눌러 보세요!') };
office.rooms.scout.mgr = { img: 'chp/scout', who: '스카우트 팀장' };
office.rooms.scout.act = { ico: '🤝', name: '오늘 면담', kind: 'interview', at: { 1: [32, 82], 2: [54, 80], 3: [44, 84] } };   // 통그림 장면의 빈 바닥
stadium.rooms.foodcourt.fore = { 2: [[80.4, 59.2], [96, 59.2], [96, 80], [80.4, 80]], 3: [[80.6, 60], [97.4, 60], [97.4, 76], [80.6, 76]] };   // 오른쪽 매대 계산대 (판매원 허리 아래를 가려요)
stadium.rooms.teamstore.mgr = { img: 'chp/shop', who: '굿즈샵 점장' };
stadium.rooms.teamstore.act = { ico: '🧸', name: '새 굿즈 만들기', kind: 'goods', at: { 1: [44, 74], 2: [42, 80], 3: [60, 82] } };
for (const P of [stadium, clubhouse, futures, office]) for (const r of Object.values(P.rooms)) r.dir = P.dir;
for (const [P, k, pre] of [[futures, 'dorm', 'dorm'], [futures, 'academy', 'acad'], [futures, 'rehab', 'rehab'], [stadium, 'foodcourt', 'food'], [stadium, 'teamstore', 'shop'], [stadium, 'bullpen', 'pen'], [stadium, 'kidszone', 'kids'], [stadium, 'skybox', 'sky'], [office, 'scout', 'scout']]) P.rooms[k].scene = sceneOf(pre);
// 클럽하우스 라커룸 → 선수단 명단 (사무실 홈의 선수단 화면으로)
clubhouse.info = { roster: { ico: '👕', name: ['라커룸 · 선수단'], say: '우리 선수들 라커예요. 선수 명단과 라인업은 여기서 봐요.', link: { txt: '선수 명단 보기', href: 'hq.html?go=squad' } } };
clubhouse.infoPins = { 1: { roster: [12, 44] }, 2: { roster: [30.0, 46.1] }, 3: { roster: [46, 54] }, 4: { roster: [35.9, 67.2] }, 5: { roster: [70.1, 62.5] }, x: { roster: [42.5, 67.2] } };

// ───────────────────────── 경영실 (돈·시설·이벤트·스폰서) ─────────────────────────
// 방 그림 위를 경리·비서·직원이 돌아다니고, 물건 깃발(장부·게시판·진열장)을 누르면 확대되며 그 물건 앞으로 들어가요.
// 들어간 방의 숫자·사진·간판은 그림 속 장부 종이·코르크판·선반 위에 직접 올려요 (paint). 떠 있는 판은 없어요.
const MONEY_LV = [
  { title: '컨테이너 경리 책상', cost: 0, weeks: 0, spon: 2 },
  { title: '경리 사무실', cost: 8000, weeks: 1, spon: 3 },
  { title: '재무실', cost: 25000, weeks: 2, spon: 4 },
  { title: '재무 본부', cost: 70000, weeks: 3, spon: 5 },
  { title: '사옥 재무실', cost: 180000, weeks: 4, spon: 6 },
];
const ACC = { hat: 'hair', shirt: 0xe9e4d6, hand: C.skin, shoe: C.black };
const MONEY_EV = [
  ['ev1', '불꽃놀이 나이트', 3000, '관중 +15%'], ['ev2', '치맥 페스티벌', 1200, '굿즈 +45%'],
  ['ev3', '가족의 날', 1500, '팬 +10%'], ['ev4', '유니폼 증정', 5000, '관중 +20%'],
];
const MONEY_SP = [['s_hanbit', '한빛음료', '600만', '2년'], ['s_daehan', '대한자동차', '900만', '1년']];
const MONEY_FAC = [['stadium', '홈 구장'], ['clubhouse', '클럽하우스'], ['futures', '2군 구장'], ['camp', '스프링캠프'], ['office', '구단 사무실']];
const evSt = () => { try { return JSON.parse(localStorage.getItem('proto-ev')) || {}; } catch { return {}; } };
const money = {
  ko: '경영실', icon: '💰', dir: 'money/', mgr: { img: 'chp/clerk', who: '경리 담당' },
  levels: MONEY_LV, buildWord: ['경영실 옮기기', '이사'],
  img: (lv) => `money${lv}`, build: (lv) => `../office/obld${lv}`,
  geo: (lv) => ({ floor: [64, 1.45, 92, 2.15], size: lv <= 2 ? [57, 20, 38] : lv === 3 ? [64, 25, 40] : [62, 21, 40] }),   // 키: 책상 높이의 약 1.6배
  // 경리는 책상에서 장부를 쓰고, 비서는 게시판을 보고, 직원은 선반·진열장을 정리하고, 창가에서 전화를 받아요
  // 경영실: 경리 담당(아래 배지와 같은 얼굴)은 책상에 앉아 장부를 쓰고, 직원은 게시판에 사진을 꽂고, 선반·진열장을 정리하고, 창가에서 휴대폰으로 통화해요.
  // 허름한 단계는 사람이 적고(경리 + 직원 하나), 올라갈수록 직원이 늘어요. 모두 그 자리에서 하는 일을 하는 그림 (걷지 않고 숨쉬기만)
  fore: { 1: [[4, 64.5], [34.5, 57.5], [34.5, 66], [4, 74]], 4: [[10.6, 61.4], [33.4, 60.4], [33.6, 80], [10.4, 80]], 5: [[20.5, 63.6], [40.6, 62], [40.8, 84], [20.4, 84]] },
  ground: {
    1: [[0, 72], [100, 72], [100, 100], [0, 100]], 2: [[0, 74], [10, 66], [80, 67], [100, 74], [100, 100], [0, 100]], 3: [[0, 76], [12, 66], [70, 66], [100, 76], [100, 100], [0, 100]],
    4: [[0, 66], [62, 66], [77, 65.6], [100, 80], [100, 100], [0, 100]], 5: [[0, 78], [14, 66], [76, 66], [100, 76], [100, 100], [0, 100]],
  },
  cast: (lv) => {
    const CL = STAFF_LOOKS.clerk;
    return [
      [{ act: 'deskw', at: [26, 63], fixed: 1, yaw: 0.2, look: CL, say: 'acc' }, { act: 'read', paint: 'w_pin', at: [44, 74], fixed: 1, yaw: 0, look: STAFF, say: 'sec' }, { act: 'cat', path: [[58, 86], [74, 86]], k: 1.1, speed: 1.1, look: CAT }],
      [{ act: 'deskw', at: [30, 79], fixed: 1, yaw: 0.3, look: CL, say: 'acc' }, { act: 'read', paint: 'w_pin', at: [52, 72], fixed: 1, yaw: 0, look: STAFF, say: 'sec' }, { act: 'shelf', paint: 'w_trophy', at: [71, 73], fixed: 1, yaw: 0, look: STAFF, say: 'staff' }],
      [{ act: 'ledger', at: [33, 74], fixed: 1, yaw: 0.3, look: CL, say: 'acc' }, { act: 'read', paint: 'w_pin', at: [43, 70], fixed: 1, yaw: 0, look: STAFF, say: 'sec' }, { act: 'shelf', paint: 'w_trophy', at: [70, 72], fixed: 1, yaw: 0, look: STAFF, say: 'staff' }, { act: 'phone', paint: 'w_phone', at: [84, 71], fixed: 1, yaw: 0, look: STAFF, say: 'staff' }],
      [{ act: 'deskw', at: [21, 70], fixed: 1, yaw: 0.2, look: CL, say: 'acc' }, { act: 'read', paint: 'w_pin', at: [46, 69], fixed: 1, yaw: 0, look: STAFF, say: 'sec' }, { act: 'shelf', paint: 'w_trophy', at: [69, 69], fixed: 1, yaw: 0, look: STAFF, say: 'staff' }, { act: 'phone', paint: 'w_phone', at: [80, 70.5], fixed: 1, yaw: 0, look: STAFF, say: 'staff' }],
      [{ act: 'deskw', at: [30, 73], fixed: 1, yaw: 0.2, look: CL, say: 'acc' }, { act: 'read', paint: 'w_pin', at: [52, 68], fixed: 1, yaw: 0, look: STAFF, say: 'sec' }, { act: 'shelf', paint: 'w_trophy', at: [79, 70], fixed: 1, yaw: 0, look: STAFF, say: 'staff' }, { act: 'talk', paint: 'u_hand', at: [47, 79], fixed: 1, yaw: -1, look: STAFF, say: 'spon' }],
    ][lv - 1];
  },
  buildCast: () => office.buildCast(),
  lines: {
    acc: ['이번 주 관중 수입 정리 중이에요', '계산기가 또 틀렸네…', '연봉 날짜 잊지 마세요!'],
    sec: ['게시판에 사진 붙이러 가요', '이벤트 신청서 왔어요!', '스폰서 미팅은 목요일이에요'],
    staff: ['네, 구단 경영실입니다!', '광고 문의요? 잠시만요', '단체 관람 예약 받았어요'],
    spon: ['우리 회사 간판, 더 크게 걸어 주세요!', '내년에도 함께해요'],
    mover: ['이삿짐 들어갑니다~', '금고는 조심조심!'], worker: ['조금만 기다려 주세요!'],
  },
  stat: (lv, L) => ({ ico: '🤝', txt: `스폰서 ${L.spon}칸`, label: '경영실' }),
  subs: [], start: () => ({}), pins: {}, names: {},
  info: {
    ledger: { ico: '📒', name: ['낡은 장부', '경리 장부', '재무 장부', '재무 장부', '금박 장부'], room: 'ledger', say: '남은 돈과 달마다 들어온 돈·나간 돈을 적어 둬요.' },
    board: { ico: '📌', name: ['작은 코르크판', '게시판', '구단 게시판', '구단 게시판', '황금 게시판'], room: 'board', say: '우리 시설 사진과 이번 주 홈 이벤트가 붙어 있어요.' },
    cabinet: { ico: '🏆', name: ['상자 선반', '철제 선반', '스폰서 진열장', '스폰서 진열장', '스폰서 전시벽'], room: 'sponsor', say: '스폰서 간판이 놓이는 곳이에요.' },
    frontdoor: { ico: '👔', name: ['프런트 사무실로'], go: './stadium.html?k=front', say: '직원을 뽑는 프런트 사무실로 가요.' },
    safe: { ico: '🪙', name: ['돈 상자', '작은 금고', '철제 금고', '대형 금고', '은행 금고'], quick: true, say: '이번 시즌 쓸 돈이 여기 들어 있어요. 이기고 관중이 늘수록 두둑해져요!' },
  },
  infoPins: {
    1: { ledger: [9, 64], safe: [6, 48], board: [43, 35], cabinet: [83, 52], frontdoor: [13, 35] },
    2: { ledger: [12, 62], safe: [9, 70], board: [50, 36], cabinet: [72, 44], frontdoor: [13, 35] },
    3: { ledger: [17, 56], safe: [8, 72], board: [44, 38], cabinet: [70, 44], frontdoor: [13, 35] },
    4: { ledger: [26, 63], safe: [6, 52], board: [50, 40], cabinet: [69, 46], frontdoor: [13, 35] },
    5: { ledger: [37, 57], safe: [10, 50], board: [50, 40], cabinet: [86, 44], frontdoor: [13, 35] },
  },
  tips: {
    1: ['컨테이너 한쪽이 경영실이에요. <b>장부</b> 깃발을 누르면 남은 돈을 볼 수 있어요.', '<b>게시판</b>에는 시설 사진과 홈 이벤트가, <b>선반</b>에는 스폰서 간판이 있어요.'],
    2: ['경리 사무실로 옮겼어요! 금고도 생겼어요.', '깃발을 눌러 장부·게시판·선반 앞으로 가 보세요.'],
    3: ['재무실이 제법 그럴듯해졌죠? 진열장에 스폰서 간판이 늘어요.'],
    4: ['재무 본부! 경리가 두 명이 됐어요.'],
    5: ['사옥 재무실 완성! 은행 금고에 스폰서 전시벽까지 있어요.'],
  },
  say: {
    ledger: ['구단주님, 이번 주 장부예요. 지난주보다 <b>3,100만</b> 늘었어요!'],
    board: ['사진을 누르면 그 시설로 가요. 이벤트 사진을 누르면 <b>이번 주 홈 이벤트</b>로 정해요.'],
    sponsor: ['간판을 누르면 계약 내용을, <b>빈 자리</b>를 누르면 스폰서 얘기를 해 드려요.'],
  },
};
// 경영실 안 방 세 곳: 그림 속 물건 위에 직접 그려요. ctx = { at, money, fmt, M16, url, lv, L, facLv, facImg, go, spend, confetti, repaint }
const ink = (x, y, html, cls = '') => `<div class="pt ${cls}" style="left:${x}px;top:${y}px">${html}</div>`;
money.rooms = {
  ledger: {
    pre: 'ledger', ko: '이번 주 장부', cast: () => [], tip: '숫자 옆 도장을 누르면 무슨 뜻인지 알려 드려요.',
    cap: () => '+3,100만',
    paint: (c) => {
      const A = (px, py) => c.at(px, py);
      const rows = [['관중 수입', '+4,200만', 'g'], ['굿즈 매출', '+1,300만', 'g'], ['스폰서', '+1,500만', 'g'], ['선수 연봉', '−3,900만', 'r']];
      const bars = [[4, 30, 20], [5, 52, 26], [6, 66, 34], [7, 74, 30], [8, 48, 28], [9, 0, 0], [10, 0, 0]];
      const [bx0, by0] = A(54, 66), [bx1] = A(77, 66), bw = (bx1 - bx0) / bars.length, k = 1.35;
      return ink(...A(24, 32), '이번 시즌 남은 돈', 'pg sm')
        + ink(...A(24, 37.5), `<img src="${c.M16}u_coin.webp" alt="">${c.fmt(c.money)}`, 'pg big')
        + ink(...A(24.5, 45), '지난주보다 +3,100만', 'pg up')
        + rows.map(([n, v, t], i) => ink(...A(24.5, 51 + i * 4.6), `${n}<span class="v ${t}">${v}</span>`, 'pg row')).join('')
        + ink(...A(53, 32), '달마다 들어온 돈 · 나간 돈', 'pg sm')
        + bars.map(([m, a, b], i) => `<div class="pt bars" style="left:${bx0 + i * bw}px;top:${by0 - 110}px;width:${bw}px;height:110px">${a ? `<i class="a" style="height:${a * k}px"></i><i class="b" style="height:${b * k}px"></i>` : '<i class="e"></i>'}<span>${m}월</span></div>`).join('')
        + ink(...A(53, 70.5), '<i class="lg a"></i>들어온 돈 <i class="lg b"></i>나간 돈', 'pg sm')
        + ink(...A(53, 76), '관중 8,400명', 'pg row s2') + ink(...A(72, 76.5), 'B', 'stamp tap" data-tap="crowd')
        + ink(...A(53, 82), '팬 4만 2천', 'pg row s2') + ink(...A(72, 82.5), 'C', 'stamp g tap" data-tap="fans');
    },
    tap: (k) => (k === 'crowd' ? ['관중 도장 <b>B</b>: 홈 경기마다 평균 8,400명이 와요. 불꽃놀이 같은 이벤트로 올릴 수 있어요.', 'B 도장!'] : ['팬 도장 <b>C</b>: 이기면 팬이 늘어요. 가족의 날 이벤트도 팬을 늘려요.', 'C 도장!']),
  },
  board: {
    pre: 'board', ko: '구단 게시판', cast: () => [], tip: '시설 사진을 누르면 그곳으로 바로 가요.',
    cap: () => '사진 6장',
    paint: (c) => {
      const RT = [-4, 3, -2, 3, -3, 2], ev = evSt();
      const pol = MONEY_FAC.map(([k, n], i) => {
        const [x, y] = c.at(19 + (i % 3) * 11, 25 + Math.floor(i / 3) * 27);
        return `<div class="pt pol tap" data-tap="fac:${k}" style="left:${x}px;top:${y}px;--r:${RT[i]}deg"><div class="ph" style="background-image:url(${c.url(k, c.facImg(k))})"></div><b>${n}</b><small class="dots">${k === 'camp' ? '캠프지' : [1, 2, 3, 4, 5].map((v) => `<i class="${v <= c.facLv(k) ? 'on' : ''}"></i>`).join('')}</small></div>`;
      }).join('');   // '새 시설 준비 중' 사진은 뺐어요 (준비 중 표시 금지)
      const evs = MONEY_EV.map(([img, n, cost, eff], i) => {
        const [x, y] = c.at(55 + (i % 2) * 14, 28 + Math.floor(i / 2) * 26);
        return `<div class="pt evp tap${ev.pick === i ? ' on' : ''}" data-tap="ev:${i}" style="left:${x}px;top:${y}px;--r:${[-2, 2, 1.5, -1.5][i]}deg"><i class="tape"></i><div class="ph" style="background-image:url(${c.M16}${img}.webp)"></div><b>${n}</b><small>${c.fmt(cost)} · ${eff}</small>${ev.pick === i ? '<span class="stamp sm">이번 주!</span>' : ''}</div>`;
      }).join('');
      return ink(...c.at(19, 19.5), '우리 시설', 'note') + pol + ink(...c.at(64, 19.5), '이번 주 홈 이벤트', 'note n2') + evs;
    },
    tap: (k, c) => {
      if (k === 'new') return ['새 시설은 준비 중이에요. 곧 지을 수 있어요!', '준비 중'];
      if (k.startsWith('fac:')) { c.go(`stadium.html?k=${k.slice(4)}`); return null; }
      const i = +k.slice(3), [, n, cost] = MONEY_EV[i], ev = evSt();
      if (ev.pick === i) return [`<b>${n}</b>는 이미 이번 주 이벤트예요.`, '이미 골랐어요'];
      if (c.money < cost) return ['돈이 조금 모자라요!', '돈 부족'];
      c.spend(cost); try { localStorage.setItem('proto-ev', JSON.stringify({ pick: i })); } catch {}
      c.confetti(); c.repaint();
      return [`이번 주 홈 이벤트는 <b>${n}</b>! 비서가 포스터를 붙였어요.`, `${n} 결정!`];
    },
  },
  sponsor: {
    pre: 'sponsor', ko: '스폰서 진열장', cast: () => [], tip: '간판을 누르면 계약 내용을 알려 드려요.',
    cap: (c) => `스폰서 ${MONEY_SP.length} / ${c.L.spon}`,
    paint: (c) => {
      const n = c.L.spon, slots = [[30, 49.5], [50, 49.5], [70, 49.5], [30, 66.5], [50, 66.5], [70, 66.5]].slice(0, n);
      const tro = Math.min(5, c.lv);
      return Array.from({ length: tro }, (_, i) => ink(...c.at(30 + i * 10, 30.5), `<img src="${c.M16}i_trophy.webp" alt="">`, 'tro')).join('')
        + slots.map(([px, py], i) => {
          const [x, y] = c.at(px, py), sp = MONEY_SP[i];
          return sp ? `<div class="pt spq tap" data-tap="sp:${i}" style="left:${x}px;top:${y}px"><img src="${c.M16}${sp[0]}.webp" alt=""><span class="brass">${sp[1]} · 연 ${sp[2]}</span></div>`
            : `<div class="pt spq empty tap" data-tap="empty" style="left:${x}px;top:${y}px"><span>빈 자리</span></div>`;
        }).join('');
    },
    tap: (k) => {
      if (k === 'empty') return ['빈 자리예요. 성적이 오르고 팬이 늘면 스폰서 제안이 와요. 경영실을 키우면 자리도 늘어요.', '빈 자리'];
      const [, n, p, y] = MONEY_SP[+k.slice(3)];
      return [`<b>${n}</b>: 해마다 ${p}을 받아요. 계약은 ${y} 남았어요.`, `${n} 연 ${p}`];
    },
  },
};
for (const r of Object.values(money.rooms)) r.dir = money.dir;

// 시험 화면 전용 시설 (본 게임 js/data/club.js 는 건드리지 않아요)

// ───────────── 빈 탭 4곳: 훈련장 · 프런트 사무실 · 드래프트 회의실 · FA 협상실 (12/20) ─────────────
// 다른 장소처럼 단계마다 방 그림이 바뀌고(허름 → 발전), 깃발은 물건에, 글자는 칠판·화이트보드·코르크판·이름표·계약서 위에만 써요.
// 그림: assets/ui/tabs/{train,front,draft,fa}{1..5}.webp (Higgsfield). 좌표는 그림 % 자리.
const SUIT = { hat: 'hair', shirt: 0x3a3f55, hand: C.skin, shoe: C.black };
const HS = { cap: C.green, shirt: C.white };
const FOG = { cap: 0x55505a, shirt: 0x6a6570, hand: 0x8a8590, skin: 0x8a8590, shoe: 0x44404a };
const AGENT = STAFF_LOOKS.agent;   // 방 안내 초상(ch/agent)과 같은 사람
export const at2 = (c, x, y, html, cls = '', st = '') => { const [px, py] = c.at(x, y); return `<div class="pt ${cls}" style="left:${px}px;top:${py}px;${st}">${html}</div>`; };
export const tapAt = (c, x, y, html, cls, key, st = '') => { const [px, py] = c.at(x, y); return `<div class="pt tap ${cls}" data-tap="${key}" style="left:${px}px;top:${py}px;${st}">${html}</div>`; };

// 1. 훈련장
const TRAIN_LV = [
  { title: '공터 연습장', cost: 0, weeks: 0, growth: 1.0 },
  { title: '동네 연습장', cost: 6000, weeks: 1, growth: 1.03 },
  { title: '천막 훈련장', cost: 18000, weeks: 2, growth: 1.06 },
  { title: '창고 실내 훈련장', cost: 50000, weeks: 3, growth: 1.1 },
  { title: '실내 훈련관', cost: 130000, weeks: 4, growth: 1.14 },
];
export const TR_BOARD = [
  { x: 46.2, y: [40.6, 44.6, 46.2], s: 0.62, short: true, px: 64, py: 43 },   // px·py: 칠판 오른쪽 강도 팻말 (train.js)
  { x: 41.5, y: [27.5, 32, 35.6, 39.2, 42.4], px: 71, py: 36 },
  { x: 41.5, y: [28.5, 33, 36.6, 40, 43], px: 71, py: 37 },
  { x: 41.5, y: [28.5, 33, 36.6, 40, 43], px: 71, py: 37 },
  { x: 41.5, y: [27.5, 32, 35.6, 39.2, 42.4], px: 71, py: 36 },
];
const train = {
  ko: '훈련장', icon: '🏋️', dir: 'tabs/', mgr: { img: 'chp/pcoach', who: '투수 코치' },
  levels: TRAIN_LV, buildWord: ['훈련장 짓기', '공사'],
  img: (lv) => `train${lv}`, build: (lv) => `../office/obld${lv}`,
  geo: () => ({ floor: [64, 1.3, 92, 1.9] }),
  cast: (lv) => [
    { act: 'swing', at: [11, lv <= 2 ? 66 : 68], look: TEAM, prop: 'bat', yaw: 0.4, say: 'tr' },
    { drill: 'catch', a: [30, 72], b: [47, 79], look: TEAM },   // 투구: 마운드에서 던지고 받기
    { act: 'catch', at: [62, lv === 1 ? 70 : 73], look: { cap: C.navy }, prop: 'mitt', yaw: -0.6, say: 'tr' },   // 수비: 글러브 내밀고 공 받는 자세
    { act: 'run', path: lv === 1 ? [[70, 78], [92, 86]] : lv === 2 ? [[72, 76], [94, 84]] : [[70, 75], [94, 85]], speed: 3, look: TEAM, say: 'tr' },
    { act: 'coach', at: [64, 84], look: COACH, paint: 'pcoach', prop: 'clip', yaw: -0.3, say: 'co' },
  ],
  buildCast: () => office.buildCast(),
  lines: {
    tr: ['하나만 더!', '오늘 몸이 가벼워요', '코치님 이거 맞아요?', '땀이 비 오듯 해요'],
    co: ['오태양, 오늘은 세게 간다!', '쉬는 것도 훈련이야', '자세부터 다시!'],
    mover: ['장비 들어갑니다~'], worker: ['조금만 기다려 주세요!'],
  },
  stat: (lv, L) => ({ ico: '💪', txt: `성장 ${gPct(L.growth)}`, label: '훈련 효율' }),
  subs: [], start: () => ({}), pins: {}, names: {},
  info: {
    cage: { ico: '⚾', name: ['타격 · 4명'], quick: true, say: '배팅 케이지예요. 여기 선수들은 컨택·파워가 자라요.' },
    pitchlab: { ico: '🎯', name: ['투구 · 3명'], quick: true, say: '투수들이 그물에 던져요. 구속·제구가 자라요.' },
    agility: { ico: '🏃', name: ['수비 · 5명'], quick: true, say: '콘 사이에서 공을 받아요. 수비가 자라요.' },
    track: { ico: '🏃', name: ['주루 · 2명'], quick: true, say: '짧게 끊어 달려요. 주력이 자라요.' },
    recovery: { ico: '🩹', name: ['휴식 · 2명'], quick: true, say: '쉬면 컨디션이 돌아오고 부상 위험이 줄어요.' },
  },
  infoPins: {
    1: { cage: [10, 30], pitchlab: [40, 61], agility: [63, 57], track: [80, 68], recovery: [90, 49] },
    // 12/26 저녁: 2단계부터는 사람까지 그린 그림이라, 깃발을 그림 속 사람·강도 팻말을 피한 빈 바닥·벽에 세워요 (x = 최첨단)
    2: { cage: [10, 30], pitchlab: [40, 58], agility: [61.7, 72.6], track: [84.4, 78.5], recovery: [86.1, 38] },
    3: { cage: [10, 33], pitchlab: [21.1, 76.5], agility: [57.8, 76.1], track: [69.4, 72.6], recovery: [84.4, 47.9] },
    4: { cage: [10, 33], pitchlab: [22.2, 76.5], agility: [57.8, 52.8], track: [76.7, 53.8], recovery: [82.8, 40] },
    5: { cage: [10, 33], pitchlab: [22.2, 76.5], agility: [48.9, 52.8], track: [78.9, 72.6], recovery: [83.3, 50.9] },
    x: { cage: [10, 33], pitchlab: [22.2, 76.5], agility: [57.8, 72.6], track: [67.8, 78.5], recovery: [84.4, 48.9] },
  },
  tips: {
    1: ['아직은 동네 공터예요. 그래도 선수를 누르면 머리 위에 <b>무엇을 · 얼마나 세게</b> 할지 나와요.', '세게 시킬수록 빨리 크지만 부상도 늘어요.'],
    2: ['지붕 있는 케이지와 인조 잔디가 생겼어요! 칠판에 이번 주 훈련표가 있어요.'],
    3: ['천막 훈련장! 비가 와도 훈련할 수 있어요.'],
    4: ['창고를 고쳐 실내 훈련장이 됐어요. 성장이 더 빨라요.'],
    5: ['실내 훈련관 완성! 선수들이 가장 빨리 커요.'],
  },
  paint: (c) => {
    const B = TR_BOARD[c.lv - 1], st = B.s ? `--s:${B.s}` : '';
    const rows = B.short
      ? [['이번 주 훈련', 'chalk t'], ['오태양 · 투구 <span class="r">세게</span>', 'chalk'], ['타4 · 투3 · 수5', 'chalk']]
      : [['이번 주 훈련표', 'chalk t'], ['오태양 · 투구 · <span class="r">세게</span>', 'chalk'], ['윤시우 · 타격 · <span class="y">보통</span>', 'chalk'], ['한결 · 주루 · <span class="g">가볍게</span>', 'chalk'], ['타4 · 투3 · 수5 · 주2 · 휴2', 'chalk']];
    const ICS = [['i_cage', '타격'], ['i_pitchlab', '투구', 1], ['i_agility', '수비'], ['u_road', '주루'], ['i_recovery', '휴식']];
    return rows.map(([h, cls], i) => at2(c, B.x, B.y[i], h, cls, st)).join('')
      + at2(c, 24, 50, `<div class="nm">오태양 #23 · 투수</div>
          <div class="ics">${ICS.map(([i, n, on]) => `<span class="tap${on ? ' on' : ''}" data-tap="d">` + `<img src="${c.M16}${i}.webp" alt="">${n}</span>`).join('')}</div>
          <div class="pw">가볍게<i class="on"></i><i class="on"></i><i class="on"></i>세게</div>
          <div class="rk"><em>성장 ${c.L.growth >= 1.25 ? '아주 빠름' : '빠름'}</em> · 부상 <b>${[14, 13, 12, 10, 8][c.lv - 1]}%</b></div>`, 'say2', 'transform:translate(-50%,-100%) scale(.84);transform-origin:50% 100%');
  },
  tap: () => ['투구 · 세게로 정했어요. 성장 그래프는 선수 카드 뒷면에 쌓여요.', '투구 · 세게'],
};

// 2. 프런트 사무실
const FRONT_LV = [
  { title: '컨테이너 사무실', cost: 0, weeks: 0, seats: 1 },
  { title: '작은 사무실', cost: 7000, weeks: 1, seats: 2 },
  { title: '팀 사무실', cost: 22000, weeks: 2, seats: 3 },
  { title: '프런트 사무실', cost: 60000, weeks: 3, seats: 4 },
  { title: '프런트 본부', cost: 150000, weeks: 4, seats: 4 },
];
const FR_DESK = [
  { gm: [20, 60] },
  { gm: [20, 60], coach: [46, 55] },
  { gm: [20, 60], coach: [46, 54], trainer: [67, 54] },
  { gm: [20, 60], coach: [46, 54], trainer: [67, 54], scoutc: [88, 56] },
  { gm: [20, 58], coach: [46, 52], trainer: [67, 52], scoutc: [90, 58] },
];
const FR_HIRE = [
  { role: '수석 코치', glow: [48, 80], a: ['배정호', 'B', '연 9천', '훈련 효과 +10%'], b: ['문태식', 'C', '연 5천', '훈련 효과 +5%'] },
  { role: '트레이너', glow: [64, 72], a: ['서하람', 'A', '연 1억 8천', '회복 +20%'], b: ['정우석', 'B', '연 1억 1천', '회복 +10%'] },
  { role: '스카우트 팀장', glow: [86, 72], a: ['이건우', 'B', '연 1억 2천', '가능성 더 정확'], b: ['오민재', 'C', '연 7천', '가능성 조금 정확'] },
  { role: '트레이너', glow: [67, 70], a: ['서하람', 'A', '연 1억 8천', '회복 +20%'], b: ['정우석', 'B', '연 1억 1천', '회복 +10%'] },
  { role: '트레이너', glow: [67, 68], a: ['서하람', 'A', '연 1억 8천', '회복 +20%'], b: ['정우석', 'B', '연 1억 1천', '회복 +10%'] },
];
const front = {
  ko: '프런트', icon: '👔', dir: 'tabs/', mgr: { img: 'sec', who: '비서' },
  levels: FRONT_LV, buildWord: ['사무실 넓히기', '이사'],
  img: (lv) => `front${lv}`, build: (lv) => `../office/obld${lv}`,
  geo: (lv) => ({ floor: [64, 1.3, 92, 1.9], size: lv === 1 ? [64, 22, 40, 28] : [68, 26, 40, 28] }),   // 키: 앞쪽 책상 높이의 약 1.6배
  // 단장은 왼쪽 책상 뒤에 앉아 서류를 읽어요 (책상 앞판이 허리 아래를 가려요). 면접 온 코치 둘은 책상 앞에 서서 손 모으고
  fore: { 1: [[9.5, 57.5], [30.5, 56], [30.5, 86], [9.5, 86]], 2: [[10, 57.5], [30, 54.5], [30, 84], [10, 84]], 3: [[9, 57.5], [30.5, 55.5], [30.5, 86], [9, 86]], 4: [[9, 57.5], [30.5, 55.5], [30.5, 86], [9, 86]], 5: [[9, 57.5], [30.5, 55], [30.5, 86], [9, 86]] },
  cast: (lv) => {
    const c = [
      { act: 'talk', at: [14, 85], fixed: 1, look: SUIT, yaw: 0.5, say: 'gm' },
      { act: 'talk', at: [35, 85], fixed: 1, look: { hat: 'hair', shirt: C.sky, shoe: C.black }, yaw: 0.3, say: 'cd' },
      { act: 'talk', at: [63, 85], fixed: 1, look: { hat: 'hair', hairC: 0x5a3a1a, shirt: C.teal, hand: C.skin }, yaw: -0.3, say: 'cd' },
    ];
    return c;   // 사람은 단장 + 면접 온 두 사람만 (직원은 책상 깃발로)
  },
  buildCast: () => office.buildCast(),
  lines: { gm: ['예산은 제가 지킵니다', '자리가 하나 비었어요'], co: ['훈련표 짜 놨습니다'], tn: ['저 아직 배우는 중이에요…'], cd: ['면접 보러 왔습니다!', '잘 부탁드립니다!'], mover: ['책상 들어갑니다~'], worker: ['조금만 기다려 주세요!'] },
  stat: (lv, L) => ({ ico: '👔', txt: `직원 자리 ${L.seats}개`, label: '프런트' }),
  subs: [], start: () => ({}), pins: {}, names: {},
  info: {
    gm: { ico: '👔', name: ['단장 한도윤 · A'], quick: true, say: '단장은 예산과 계약 협상을 맡아요. A라서 계약금을 잘 깎아요.' },
    coach: { ico: '📋', name: ['수석 코치 배정호 · B'], quick: true, say: '수석 코치 등급이 높을수록 훈련 효과가 커요.' },
    trainer: { ico: '🩹', name: ['트레이너 남궁지수 · C'], quick: true, say: '트레이너가 C라 회복이 느려요. 면접 온 두 사람 중에서 바꿀 수 있어요.' },
    scoutc: { ico: '🔍', name: ['스카우트 팀장 이건우 · B'], quick: true, say: '스카우트 팀장이 좋을수록 선수 가능성이 정확하게 보여요.' },
  },
  infoPins: Object.fromEntries(FR_DESK.map((d, i) => [i + 1, d])),
  tips: {
    1: ['컨테이너에 책상 하나뿐이에요. 바닥 테이프 자리에 <b>수석 코치</b> 책상이 들어올 거예요. 면접 온 두 사람 이름표를 눌러 보세요.'],
    2: ['책상이 두 개! 이번엔 <b>트레이너</b> 자리를 채울 차례예요.'],
    3: ['직원이 셋이 됐어요. 빈 자리엔 <b>스카우트 팀장</b>이 들어와요.'],
    4: ['자리가 다 찼어요. 트레이너가 C라서 더 좋은 사람으로 바꿀 수 있어요.'],
    5: ['프런트 본부 완성! 사람을 누르면 그 자리에 누구를 둘지 정해요.'],
  },
  paint: (c) => {
    const H = FR_HIRE[c.lv - 1], tg = (x, p, k, hot) => tapAt(c, x, 80, `<span class="gr g${p[1]}">${p[1]}</span>${p[0]} · ${p[2]}<br><small>${p[3]}</small><span class="go">${H.role}로</span>`, 'tag2' + (hot ? ' hot' : ''), k);
    return at2(c, ...H.glow, '', 'glow') + tg(48, H.a, 'a', 1) + tg(76, H.b, 'b');   // 이름표는 면접 온 사람 옆에
  },
  tap: (k, c) => { const H = FR_HIRE[c.lv - 1], p = k === 'a' ? H.a : H.b; const j = (p[0].charCodeAt(p[0].length - 1) - 0xAC00) % 28 ? '을' : '를'; return [`${p[0]}${j} ${H.role}로 데려올까요? 연봉은 ${p[2].replace('연 ', '')}이에요.`, `${p[0]} ${p[1]}`]; },
};

// 3. 드래프트 회의실
const DRAFT_LV = [
  { title: '접이식 탁자 방', cost: 0, weeks: 0, eye: 'C' },
  { title: '작은 회의실', cost: 5000, weeks: 1, eye: 'C+' },
  { title: '회의실', cost: 16000, weeks: 2, eye: 'B' },
  { title: '드래프트 회의실', cost: 45000, weeks: 3, eye: 'B+' },
  { title: '대형 드래프트 룸', cost: 120000, weeks: 4, eye: 'A' },
];
export const DR_SCR = [
  { x: 37, y: 39.5, s: 0.78 }, { x: 37.5, y: 39, s: 0.8 }, { x: 37, y: 34, s: 0.9 }, { x: 38, y: 39.5, s: 0.78, tv: 1 }, { x: 37.5, y: 33.5, s: 0.95 },
];
const draft = {
  ko: '드래프트', icon: '📋', dir: 'tabs/', mgr: { img: 'chp/scout', who: '스카우트 팀장', lv: { 1: 'chp/lead1', 2: 'chp/lead2', 3: 'chp/lead3', 4: 'chp/lead4', 5: 'chp/lead5' } },
  levels: DRAFT_LV, buildWord: ['회의실 넓히기', '공사'],
  img: (lv) => `draft${lv}`, build: (lv) => `../office/obld${lv}`,
  geo: () => ({ floor: [64, 1.25, 92, 1.8], size: [62, 17.5, 42] }),   // 키: 문 높이의 절반
  cast: (lv) => {
    const c = [
      { act: 'talk', at: [19, 80], look: { ...COACH, cap: C.green }, paint: 'scout', prop: 'clip', yaw: 0.5, say: 'sc' },
      { act: 'talk', at: [36, 86], fixed: 1, look: HS, yaw: 0.3, say: 'hs' },
      { act: 'talk', at: [52, 88], fixed: 1, look: FOG, yaw: 0 },
      { act: 'talk', at: [68, 86], fixed: 1, look: { cap: C.sky, shirt: C.white }, yaw: -0.3, say: 'hs' },
    ];
    if (lv >= 3) c.push({ act: 'phone', at: [84, 76], look: STAFF, prop: 'phone', yaw: -0.4, say: 'as' });
    return c;
  },
  buildCast: () => office.buildCast(),
  lines: { sc: ['윤시우, 지금 안 잡으면 늦어요!', '가운데 친구는 아직 못 봤어요'], as: ['네, 3번 지명 준비 중입니다'], hs: ['뽑아 주세요!', '이 팀에서 뛰고 싶어요'], mover: ['의자 들어갑니다~'], worker: ['조금만 기다려 주세요!'] },
  stat: (lv, L) => ({ ico: '🔍', txt: `보는 눈 ${L.eye}`, label: '드래프트' }),
  subs: [], start: () => ({}), pins: {}, names: {},
  info: {
    order: { ico: '📋', name: ['지명 순서'], quick: true, say: '1라운드 3번째, 지금 우리 차례예요. 시계가 다 돌면 자동으로 넘어가요.' },
    picked: { ico: '📌', name: ['다른 구단 지명'], quick: true, say: '다른 구단이 먼저 데려간 선수 카드가 여기 붙어요.' },
  },
  infoPins: {
    1: { order: [26, 58], picked: [72, 55] }, 2: { order: [26, 58], picked: [72, 56] }, 3: { order: [26, 57], picked: [72, 56] },
    4: { order: [26, 56], picked: [72, 57] }, 5: { order: [26, 57], picked: [72, 57] },
  },
  tips: {
    1: ['접이식 탁자뿐인 방이지만 드래프트는 해요! 앞에 선 선수 이름표를 눌러 지명해요.', '회색 선수는 <b>스카우트가 아직 못 본</b> 선수예요. 방이 좋아질수록 잘 보여요.'],
    2: ['작은 회의실로 옮겼어요. 보는 눈이 조금 좋아졌어요.'],
    3: ['스크린이 생겼어요! 전화 받는 직원도 왔어요.'],
    4: ['드래프트 회의실 완성. 다른 구단 지명도 한눈에 보여요.'],
    5: ['대형 드래프트 룸! 선수 가능성이 가장 정확하게 보여요.'],
  },
  paint: (c) => {
    const S2 = DR_SCR[c.lv - 1], tg = (x, h, cls, k) => tapAt(c, x, 67, h, 'tag2 ' + cls, k), cs = c.lv === 1 ? 0.8 : 1;
    return at2(c, S2.x, S2.y, `<div class="t">1라운드</div><div class="b">우리 차례예요!</div><div class="ord">${[['e_fox', '1 끝'], ['e_owl', '2 끝'], ['e_maehwa', '3 지금', 1], ['e_gull', '4']].map(([e, t, on]) => `<div class="${on ? 'on' : ''}"><img src="${c.M16}${e}.webp" alt="">${t}</div>`).join('')}</div>`, 'scr' + (S2.tv ? ' tv' : ''), `--s:${S2.s}`)
      + at2(c, 50, 42.4, '0:42', 'timer')
      + at2(c, c.lv === 1 ? 59.5 : 57, c.lv === 1 ? 40 : 38, '<b>김태오</b>투수<br><span class="x">여우 지명</span>', 'mini', `--r:-3deg;--s:${cs}`)
      + at2(c, c.lv === 1 ? 65.5 : 65, c.lv === 1 ? 40.5 : 39, '<b>이준서</b>포수<br><span class="x">부엉이 지명</span>', 'mini', `--r:3deg;--s:${cs}`)
      + tg(36, '윤시우 · 유격수<br><span class="gr gB">B</span>~<span class="gr gS">S</span><span class="go">지명하기</span>', 'hot', 'p')
      + tg(52, '??? · 투수<br><small>못 봤어요</small>', 'fog', 'f')
      + tg(68, '한결 · 외야수<br><span class="gr gD">D</span>~<span class="gr gA">A</span>', '', 'h');
  },
  tap: (k) => (k === 'f' ? ['이 선수는 아직 못 봤어요. 회의실이 좋아지고 스카우트 팀장이 좋을수록 이런 선수가 줄어요.', '???'] : k === 'h' ? ['한결은 D~A, 크게 될 수도 있고 그대로일 수도 있어요.', '한결'] : ['윤시우를 1라운드 3번으로 지명할까요? 계약금 1억이에요.', '지명!']),
};

// 4. FA 협상실
const FA_LV = [
  { title: '동네 다방', cost: 0, weeks: 0, heart: 0 },
  { title: '식당 별실', cost: 6000, weeks: 1, heart: 5 },
  { title: '호텔 라운지', cost: 20000, weeks: 2, heart: 10 },
  { title: '구단 회의실', cost: 55000, weeks: 3, heart: 15 },
  { title: '고층 협상실', cost: 140000, weeks: 4, heart: 20 },
];
export const FA_SET = [
  { ag: [31, 73], pl: [69, 73], sit: 1, ct: [50, 65, 0.62], env: [[13, 52], [86, 56], 0.95], seal: [58, 81, 0.8], rival: [13, 48] },
  { ag: [30, 74], pl: [66, 74], sit: 1, ct: [50, 63, 0.72], env: [[28, 62], [72, 62], 0.95], seal: [64, 75, 0.9], rival: [28, 58] },
  { ag: [32, 74], pl: [68, 74], sit: 1, ct: [50, 63, 0.62], env: [[14, 52], [86, 52], 0.95], seal: [57, 77, 0.85], rival: [14, 48] },
  { ag: [25, 74], pl: [75, 74], sit: 1, ct: [50, 64.5, 0.78], env: [[32, 65], [68, 65], 0.95], seal: [63, 77, 0.9], rival: [32, 61] },
  { ag: [35, 72], pl: [65, 72], sit: 1, yaw: [0.55, -0.55], ct: [50, 77, 0.8], env: [[20, 76], [80, 76], 0.85], seal: [57, 80, 0.85], rival: [20, 72] },   // 긴 탁자 건너편 의자에 둘이 앉아 협상 (탁자 앞쪽은 fore가 다시 그려 허리 아래를 가려요)
];
const fa = {
  ko: 'FA 협상', icon: '🤝', dir: 'tabs/', mgr: { img: 'chp/agent', who: '에이전트' },
  levels: FA_LV, buildWord: ['협상실 옮기기', '이사'],
  img: (lv) => `fa${lv}`, build: (lv) => `../office/obld${lv}`,
  geo: () => ({ floor: [60, 1.6, 92, 2.3], size: [62, 22, 42] }),   // 키: 책장·소파 기준
  cast: (lv) => { const F = FA_SET[lv - 1], act = F.sit ? 'meet' : 'talk'; return [   // 다방에선 둘 다 소파에 앉아 얘기 (정해진 얼굴 + 앉은 몸 그림)
    { act, at: F.ag, fixed: 1, look: AGENT, yaw: F.yaw ? F.yaw[0] : F.sit ? 1.2 : 0.25, say: 'ag' },
    { act, at: F.pl, fixed: 1, look: { cap: C.navy, shirt: C.white }, yaw: F.yaw ? F.yaw[1] : F.sit ? -1.2 : -0.2, say: 'fa' },
  ]; },
  fore: { 5: [[19.4, 70.4], [80.6, 70.4], [91.2, 80.4], [91.2, 83.4], [8.8, 83.4], [8.8, 80.4]] },   // 5단계 긴 탁자 윗면·앞판
  buildCast: () => office.buildCast(),
  lines: { ag: ['산골여우는 8억 불렀어요~', '조금만 더 쓰시면 사인해요', '여기 커피는 맛있네요'], fa: ['집에서 가까운 팀이면 좋겠어요', '선발로 뛰고 싶어요'], mover: ['소파 들어갑니다~'], worker: ['조금만 기다려 주세요!'] },
  stat: (lv, L) => ({ ico: '🤝', txt: `선수 마음 +${L.heart}%`, label: 'FA 협상' }),
  subs: [], start: () => ({}), pins: {}, names: {},
  info: { rival: { ico: '✉️', name: ['다른 구단 봉투'], quick: true, say: '산골여우가 8억·3년, 부엉이가 7억 5천·2년을 냈어요.' } },
  infoPins: Object.fromEntries(FA_SET.map((f, i) => [i + 1, { rival: f.rival }])),
  tips: {
    1: ['동네 다방에서 협상해요. 선수 마음이 잘 안 움직여요. 탁자 위 <b>계약서</b>와 <b>도장</b>을 보세요.'],
    2: ['식당 별실이라 조금 대접하는 느낌이 나요. 선수 마음 +5%.'],
    3: ['호텔 라운지! 선수 마음 +10%.'],
    4: ['구단 회의실에서 협상해요. 선수 마음 +15%.'],
    5: ['고층 협상실! 야경 덕분에 선수 마음 +20%. 산골여우보다 나은 조건을 내 보세요.'],
  },
  paint: (c) => {
    const F = FA_SET[c.lv - 1], h = 58 + c.L.heart, [hx, hy] = F.pl;
    const ch = Math.min(30, 22 * (hy - 42) / 20) * (F.sit ? 0.78 : 1);   // 선수 키(실내 키 맞춤과 같은 식) 위에 띄워요
    return at2(c, hx, hy - ch - 3, `선수 마음<div class="m"><i style="width:${h}%"></i></div>`, 'heart')
      + at2(c, ...F.env[0], `<img src="${c.M16}e_fox.webp" alt="">산골여우<br><b>8억 · 3년</b>`, 'env2', `--r:-8deg;--s:${F.env[2]}`)
      + at2(c, ...F.env[1], `<img src="${c.M16}e_owl.webp" alt="">부엉이<br><b>7억 5천 · 2년</b>`, 'env2', `--r:7deg;--s:${F.env[2]}`)
      + at2(c, F.ct[0], F.ct[1], `<div class="h">계약서 · 강민혁 <small>선발 투수 · 29살 · A</small></div>
          <div class="ln">연봉<div class="bar"><i></i></div>8억 5천</div>
          <div class="ln yr">기간 <span>1년</span><span>2년</span><span class="on">3년</span><span>4년</span></div>`, 'paper2', `--s:${F.ct[2]}`)
      + tapAt(c, F.seal[0], F.seal[1], '도장', 'seal', 's', `--s:${F.seal[2]}`);
  },
  tap: () => ['8억 5천 · 3년으로 도장을 찍을까요? 에이전트 표정이 밝아졌어요.', '도장 쾅!'],
};

export const EXTRA_SUBS = {
  scout: { b: 'office', minLv: 1, ko: '스카우트 면담실', icon: '🔍', desc: '선수 가능성을 더 정확하게', levels: [{ cost: 3000, weeks: 1, val: 1 }, { cost: 8000, weeks: 2, val: 2 }, { cost: 20000, weeks: 3, val: 3 }], fmt: (v) => `스카우트 눈썰미 ${'CBA'[v - 1]}` },
};
// ───────── 사람까지 통째로 그린 장소 그림 (12/26) ─────────
// 키 = 단계 (x = 최첨단). heads = 게임 속 사람(면접 후보·유망주·에이전트 등) 이름표가 붙을 머리 위 자리 (그림 %).
// 이 사람들은 뒷모습으로 그려서, 누가 와도 그림 얼굴이 사진 얼굴과 어긋나지 않아요. 표에 없는 단계는 예전처럼 움직이는 캐릭터
const FP = (pre, keys, heads = {}) => Object.fromEntries(keys.map((k) => [k, { img: `${pre}${k}`, heads: heads[k] || {} }]));
stadium.full = FP('stadP', [1, 2, 3, 4, 5]);
stadium.full.x = { img: 'stadRx', heads: {} };   // 12/26 저녁: AI 스마트 돔 연습 장면
// 12/26 저녁: 훈련장(2~5단계·최첨단)과 클럽하우스 큰 방(2·4·5단계·최첨단)도 사람까지 통째로 그린 그림. 1단계(훈련장·클럽하우스)·클럽하우스 3단계는 아직 움직이는 캐릭터
train.full = FP('trainR', [2, 3, 4, 5, 'x']);
clubhouse.full = FP('clubR', [2, 4, 5, 'x']);
futures.full = FP('futP', [1, 2, 3]);
camp.full = { 1: { img: 'P_home2', heads: {} }, 2: { img: 'P_okinawa2', heads: {} }, 3: { img: 'P_australia2', heads: {} }, 4: { img: 'P_arizona2', heads: {} } };
money.full = FP('moneyP', [1, 2, 3, 4, 5]);
front.full = FP('frontP', [1, 2, 3, 4, 5, 'x'], {
  1: { cd: [[45, 46], [61, 45]], gm: [[14, 39]] }, 2: { cd: [[41, 45], [60, 45]], gm: [[10, 39]] }, 3: { cd: [[45, 47], [61, 48]], gm: [[14, 38]] },
  4: { cd: [[37, 51], [74, 49]], gm: [[9, 40]] }, 5: { cd: [[44, 54], [61, 54]], gm: [[14, 42]] }, x: { cd: [[41, 52], [60, 55]], gm: [[12, 38]] },
});
draft.full = FP('draftP', [1, 2, 3, 4, 5, 'x'], {
  1: { hs: [[37, 43], [54, 43], [68, 43]], sc: [[23, 42]] }, 2: { hs: [[37, 59], [52, 59], [67, 59]], sc: [[21, 45]] },
  3: { hs: [[40, 49], [54, 49], [66, 49]], sc: [[22, 43]], as: [[83, 45]] }, 4: { hs: [[37, 51], [52, 51], [67, 51]], sc: [[21, 42]], as: [[91, 45]] },
  5: { hs: [[38, 45], [54, 45], [70, 45]], sc: [[20, 40]], as: [[86, 40]] }, x: { hs: [[38, 43], [53, 43], [68, 43]], sc: [[20, 42]], as: [[86, 43]] },
});
// 12/26 오후: 사람까지 방 빛·그림자 속에 그린 드래프트 방 2~5단계 (유망주 뒷모습 크게, 팀장·직원은 떠 있는 손)
Object.assign(draft.full, {
  1: { img: 'draftR1', heads: { hs: [[33, 74], [51, 74], [67, 74]], sc: [[55, 40]] } },
  2: { img: 'draftR2', heads: { hs: [[26, 56], [50, 57], [67, 57]], sc: [[54, 36]] } },
  3: { img: 'draftR3', heads: { hs: [[32, 74], [50, 74], [67, 74]], sc: [[22, 37]], as: [[88, 46]] } },
  4: { img: 'draftR4', heads: { hs: [[23, 55], [47, 55], [67, 57]], sc: [[31, 41]], as: [[91, 43]] } },
  5: { img: 'draftR5', heads: { hs: [[18, 74], [45, 74], [67, 74]], sc: [[35, 37]], as: [[65, 37]] } },
});
// FA: 에이전트와 우리 협상 담당이 마주 서요. 선수는 직접 안 오고, 선수 이름표는 두 사람 사이 탁자 위 허공에
fa.full = FP('faP', [1, 3, 4, 5, 'x'], {
  1: { ag: [[33, 39]], fa: [[50, 47]] }, 3: { ag: [[34, 39]], fa: [[50, 46]] }, 4: { ag: [[22, 36]], fa: [[48, 50]] }, 5: { ag: [[29, 37]], fa: [[50, 50]] }, x: { ag: [[32, 38]], fa: [[50, 50]] },
});
// 5단계·최첨단 통그림은 탁자가 아래 말풍선 자리라, 계약서·도장을 탁자 위쪽으로 올려요
fa.full[1] = { img: 'faR1', heads: { ag: [[33, 40]], fa: [[50, 50]] } };   // 12/26 저녁: 다방 협상도 사람까지 그린 그림
FA_SET[4].ct = [46, 63, 0.8]; FA_SET[4].seal = [61, 70, 0.85];

export const PLACES = { stadium, clubhouse, office, futures, camp, money, train, front, draft, fa };
export const ORDER = ['office', 'money', 'front', 'stadium', 'clubhouse', 'train', 'futures', 'camp', 'draft', 'fa'];

// ───────── 최첨단 증축 (5단계를 다 지은 뒤, 이어 하는 게임) ─────────
// 6단계처럼 하나 더 짓는 공사예요. 사람 자리·깃발·방은 5단계 그대로 쓰고, 그림만 최첨단으로 바뀐 그림(이름 끝 x)으로 바꿔요.
// 공사비가 크고, 해마다 유지비(공사비의 12%)가 나가요 (longrun.js FAC_COST 6번째 값과 같아요).
export const HT = {
  office: { title: '스마트 사옥 타워', cost: 440000, eff: '이사회 만족도 시즌마다 +4' },
  money: { title: '핀테크 재무 센터', cost: 400000, eff: '중계권 수입 +10%' },
  front: { title: '전력분석 데이터 본부', cost: 330000, eff: '스카우트 정확도 +' },
  stadium: { title: 'AI 스마트 돔', cost: 900000, eff: '관중석 +8,000석' },
  clubhouse: { title: '스포츠 사이언스 센터', cost: 660000, eff: '1군 훈련 효율 +6%' },
  train: { title: '모션 캡처 훈련관', cost: 290000, eff: '훈련 효율 +8%' },
  futures: { title: '퓨처스 데이터 아카데미', cost: 570000, eff: '선수 성장 +4%' },
  draft: { title: 'AI 드래프트 룸', cost: 260000, eff: '유망주 보는 눈 +' },
  fa: { title: '스카이 라운지 협상실', cost: 310000, eff: 'FA 마음 얻기 +8' },
};
export const htLevel = (k) => { const p = PLACES[k], h = HT[k]; if (!p || !h || p.isCamp) return null; const L5 = p.levels[4]; return { ...L5, title: h.title, cost: h.cost, weeks: 6, ht: 1, eff: h.eff }; };
export const htImg = (k, night) => { const p = PLACES[k]; const n = night && p.night ? p.night(5) : p.img(5); return n ? `${n}x` : null; };
