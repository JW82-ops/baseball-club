// 16곳 시안 보드 4장 (바뀐 모습 크게 + 왼쪽 아래 작은 "지금" 그림)
const { chromium } = require('playwright');
const H = process.env.HOME, F = H + '/f16/', S = H + '/sv/', A = H + '/bcst/assets/ui/m16/';
const css = `@font-face{font-family:C24;src:url('https://fastly.jsdelivr.net/gh/projectnoonnu/noonfonts_2105_2@1.0/Cafe24Ssurround.woff') format('woff')}
body{margin:0;background:#2b1d15;font-family:C24,sans-serif;color:#f6ecd4;width:1700px}
h1{margin:0;padding:22px 30px 8px;font-size:34px;font-weight:normal;color:#ffcf3d}
.sub{padding:0 30px 14px;font-size:18px;opacity:.85}
.g{display:grid;grid-template-columns:1fr 1fr;gap:18px;padding:0 30px 30px}
.t{background:#3a281c;border-radius:14px;overflow:hidden;border:3px solid #a8343a;position:relative}
.t>img{display:block;width:100%}.t div.c{padding:9px 14px 8px;font-size:19px;line-height:1.4}.t b{color:#ffcf3d;font-weight:normal}
.t .row{display:flex;gap:12px;align-items:center;padding:8px 12px 10px}.t .row div.c{padding:0;flex:1}
.t .was{position:relative;width:190px;flex:none;border:2px solid #fff3dc;border-radius:6px;overflow:hidden;background:#000}
.t .was img{display:block;width:100%;filter:saturate(.6) brightness(.85)}.t .was span{position:absolute;left:0;top:0;background:#1f2c4a;color:#fff;font-size:13px;padding:2px 7px 0;border-radius:0 0 6px 0}
i.n{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#ffcf3d;color:#3e2414;font-style:normal;font-size:17px;margin-right:4px;vertical-align:2px}
h1 i.n{width:36px;height:36px;font-size:22px;vertical-align:4px}
i.ar{display:inline-block;width:0;height:0;border-left:13px solid #ffcf3d;border-top:8px solid transparent;border-bottom:8px solid transparent;margin:0 8px;vertical-align:1px}
.art{display:flex;flex-wrap:wrap;gap:8px;padding:14px;background:#f4e7c9;justify-content:center}.art img{height:70px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.3))}`;
const T = (f, was, c) => `<div class="t"><img src="file://${F}${f}.png"><div class="row">${was ? `<div class="was"><img src="file://${S}${was}.png"><span>지금</span></div>` : ''}<div class="c">${c}</div></div></div>`;
const NUM = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯';
const fix = (h) => h.replace(/[①-⑯]/g, (m) => `<i class="n">${NUM.indexOf(m) + 1}</i>`).replace(/→/g, '<i class="ar"></i>').replace(/📺/g, 'TV');
const ic = ['e_maehwa', 'e_phoenix', 'e_fox', 'e_whale', 'e_owl', 'e_wolf', 'e_beaver', 'e_rocket', 'e_tanger', 'e_bunny', 'i_scoreboard', 'i_foodcourt', 'i_teamstore', 'i_cheer', 'i_bullpen', 'i_kidszone', 'i_skybox', 'i_roof', 'i_weight', 'i_cage', 'i_pitchlab', 'i_medical', 'i_agility', 'i_recovery', 'i_dining', 'i_lounge', 'i_video', 'i_dorm', 'i_academy', 'i_rehab', 'i_lights', 'i_scout', 'r_hs', 'r_country', 'r_univ', 'r_indie', 'r_latin', 'r_usaus', 'r_japan', 'c_sun', 'c_suncloud', 'c_cloud', 'c_rain', 'f_kr', 'f_jp', 'f_au', 'f_us', 'i_lock', 's_hanbit', 's_daehan'];
const boards = [
  ['fix16-1-office', '사무실 화면 ① ④ ⑤ ⑧', '큰 그림이 바뀐 모습, 아래 작은 그림이 지금 모습이에요.', [
    T('a1', 'hq-map', '<b>① 전국 지도</b> · 블록 지도 → 손그림 2.5D 지도, 구단 엠블럼과 순위, 이번 주 원정 버스 길'),
    T('a4', 'hq-home', '<b>④ 위쪽 남색 바</b> → 떠 있는 캡슐 (날짜·순위·돈)'),
    T('a5', 'hq-squad', '<b>⑤ 선수단</b> · 밋밋한 표 → 나무판 줄, 컨디션은 해·구름·비 아이콘'),
    T('a8', 'hq-scout', '<b>⑧ 스카우트 지역</b> · 이모티콘 → 그림 아이콘 7개')]],
  ['fix16-2-money', '경영 · 카드 · 시설 카드 ② ⑥ ⑦ ⑭ ⑨', '홈 이벤트는 장면 그림 카드, 누르면 크게 펼쳐져요.', [
    T('a2', 'hq-money', '<b>② 홈 이벤트</b> 그림 카드 4장 · <b>⑦ 스폰서</b> 간판 그림 · <b>⑥ 시설 목록</b> 끝이 잘리지 않게 "밀어서 더 보기"'),
    T('a2b', '', '<b>② 이벤트를 고르면</b> 장면이 크게 펼쳐지고 효과·비용 · "이 이벤트로 열기"'),
    T('a14', 'hq-cardback', '<b>⑭ 선수 카드 뒷면</b> · 짧은 화면에서 위아래가 꽉 차던 것 → 화면에 맞춰 조금 작게'),
    T('a9', 'hq-fac', '<b>⑨ 시설 카드 화면</b> · 비어 있던 예전 3D 화면은 없애고, 누르면 바로 이 장소 지도로')]],
  ['fix16-3-facility', '시설 화면 ③ ⑩ ⑪ ⑬', '깃발 아이콘은 그림으로, 많아지면 동그란 배지로 정리해요.', [
    T('a3', 'st-stadium1-bp', '<b>③ 증축 설계도</b> · 다섯 번째 혜택이 공사 버튼 밑에 깔리던 것 → 혜택 줄과 공사 줄을 따로'),
    T('a10', 'st-stadium3', '<b>⑩ 깃발 아이콘</b> 그림으로 · <b>⑬ 양옆 검은 띠</b> → 지금 그림을 흐리게 늘려 채움'),
    T('a11', 'st-clubhouse4', '<b>⑪ 깃발이 9~10개로 붐빌 때</b> → 동그란 아이콘 배지, 반짝이는 곳만 이름'),
    T('a10b', 'st-camp1', '<b>⑩ 캠프 현판</b> · 국기 이모티콘 → 그린 국기')]],
  ['fix16-4-more', '시설 판 · 경기 시작 · 계약실 ⑫ ⑮ ⑯', '새로 만든 아이콘·엠블럼도 같이 보여 드려요.', [
    T('a12', 'st-facsheet', '<b>⑫ 시설 판 그림</b> · 📺 이모티콘 → 전광판 그림 (응원단·지붕·조명도 그렸어요)'),
    T('a15', 'match-start', '<b>⑮ 경기 시작</b> · 점수판 팀 이름을 가리지 않게 아래쪽 티켓 4장, 빈 자막 칸은 숨김'),
    T('a16', 'news-contract', '<b>⑯ 중계 계약실</b> · 회색 "아직이에요" → 자물쇠 명판'),
    `<div class="t"><div class="art">${ic.map((n) => `<img src="file://${A}${n}.png">`).join('')}</div><div class="c"><b>새 그림</b> · 엠블럼 10 · 시설 아이콘 22 · 지역 7 · 날씨 4 · 국기 4 · 자물쇠 · 스폰서 간판 2 (이벤트 장면 4 · 지도 · 시설 그림 4 · 티켓 4 별도)</div></div>`]],
];
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1700, height: 800 } });
  for (const [name, title, sub, tiles] of boards) {
    const html = fix(`<style>${css}</style><h1>${title}</h1><div class="sub">${sub}</div><div class="g">${tiles.join('')}</div>`);
    require('fs').writeFileSync(F + name + '.html', html);
    await pg.goto('file://' + F + name + '.html'); await pg.waitForTimeout(1800);
    await pg.screenshot({ path: F + name + '.jpg', type: 'jpeg', quality: 80, fullPage: true });
    console.log(name);
  }
  await b.close();
})();
