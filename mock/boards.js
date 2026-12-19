// 시안 보드 3장 만들기 (캡처들을 한 장에 묶음)
const { chromium } = require('playwright');
const H = process.env.HOME, M = H + '/mock/';
const css = `@font-face{font-family:C24;src:url('https://fastly.jsdelivr.net/gh/projectnoonnu/noonfonts_2105_2@1.0/Cafe24Ssurround.woff') format('woff')}
body{margin:0;background:#2b1d15;font-family:C24,sans-serif;color:#f6ecd4;width:1700px}
h1{margin:0;padding:22px 30px 10px;font-size:34px;font-weight:normal;color:#ffcf3d}
.sub{padding:0 30px 16px;font-size:18px;opacity:.85;line-height:1.5}
.g{display:grid;grid-template-columns:1fr 1fr;gap:18px;padding:0 30px 30px}
.t{background:#3a281c;border-radius:14px;overflow:hidden;border:3px solid #a8343a}
.t img{display:block;width:100%}.t div{padding:9px 14px 7px;font-size:19px}.t b{color:#ffcf3d;font-weight:normal}
.t.w{grid-column:span 2}`;
const boards = [
  ['next-1-card-back', '① 선수 카드 뒷면 — 누르면 뒤집혀요', '앞면은 지금 모습, 뒷면은 스카우트 리포트. 지금 등급 + 스카우트가 본 가능성(빗금 범위) + 성장 그래프 + 봉인된 진짜 한계 + 코치 한마디.',
    [['c1', '<b>앞면</b> · 지금 능력과 상태, 아래 "카드를 누르면 뒤집혀요"'], ['c3', '<b>뒷면 · 젊은 유망주</b> · 범위가 넓고 진짜 한계는 봉인'], ['c4', '<b>뒷면 · 9년차</b> · 입단 땐 S라 했지만 B에서 멈춤 (봉인 열림)'], ['c2', '<b>뒤집히는 중</b> · 카드가 빙글 돌아요']]],
  ['next-2-stadium-3d', '② 승부처 3D 구장 — 홈 구장 단계에 따라 바뀌어요', '전광판처럼 3D 승부처 뒤 구장도 단계마다 달라져요. 1 동네 → 2 시민 → 3 프로 → 4 지금 구장 → 5 돔. 관중 수도 같이 늘어요.',
    [['s1_3', '<b>1단계 동네 구장</b> · 흙바닥, 철망, 나무 벤치 몇 개'], ['s2_3', '<b>2단계 시민 야구장</b> · 낮은 콘크리트 관중석'], ['s3_3', '<b>3단계 프로 볼파크</b> · 벽돌 관중석, 주황 전광판'], ['s4_3', '<b>4단계</b> · 지금 쓰는 구장 그대로'], ['s5_3', '<b>5단계 돔구장</b> · 지붕, 대형 화면, 꽉 찬 관중'], ['plates', '<b>구장 그림 4장</b> (새로 만든 것)']]],
  ['next-3-scout-goods', '③ 스카우트 면담실 · 굿즈샵 (그림 배경 + 둥근 캐릭터)', '시설 화면과 같은 방식: 단계별 그림 위를 캐릭터가 움직이고, 누르면 아래에 담당자 말풍선과 카드가 떠요.',
    [['r1', '<b>면담실 1단계</b> · 컨테이너 사무실, 고교생 한 명 면담'], ['r2', '<b>면담실 2단계</b> · 선수 카드 + 계약 제안 / 더 보기'], ['r3', '<b>면담실 3단계</b> · 데이터 라운지 (가능성 범위가 좁게 보여요)'], ['g1', '<b>굿즈샵 1단계</b> · 천막 매대'], ['g3', '<b>굿즈샵 3단계</b> · 새 굿즈 만들기 · 가격 정하기'], ['r2b', '<b>스카우트 팀장</b> · 새 캐릭터']]],
];
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1700, height: 800 } });
  for (const [name, title, sub, tiles] of boards) {
    const html = `<style>${css}</style><h1>${title}</h1><div class="sub">${sub}</div><div class="g">${tiles.map(([f, c]) => `<div class="t"><img src="file://${M}${f}.png"><div>${c}</div></div>`).join('')}</div>`;
    require('fs').writeFileSync(M + name + '.html', html);
    await pg.goto('file://' + M + name + '.html'); await pg.waitForTimeout(1500);
    await pg.screenshot({ path: M + name + '.png', fullPage: true });
    console.log(name);
  }
  await b.close();
})();
