// 인터페이스 시안 전용 (게임 코드 아님). ?s=home|squad|vs|match|settle|flow|style
const S = new URLSearchParams(location.search).get('s') || 'home';
// 글꼴 비교: ?f=maple|ssurround|dongle (없으면 주아)
const FONTS = {
  maple: ['Maplestory', "url('https://fastly.jsdelivr.net/gh/projectnoonnu/noonfonts_20-04@2.1/MaplestoryOTFBold.woff') format('woff')", ''],
  ssurround: ['Cafe24Ssurround', "url('https://fastly.jsdelivr.net/gh/projectnoonnu/noonfonts_2105_2@1.0/Cafe24Ssurround.woff') format('woff')", ''],
  dongle: ['Dongle', null, 'font-size-adjust:0.56;'],
};
const F = FONTS[new URLSearchParams(location.search).get('f') || 'ssurround'];   // 기본: 준우님이 고른 카페24 써라운드 (?f=jua 면 예전 주아)
if (F) {
  const st = document.createElement('style');
  st.textContent = (F[1] ? `@font-face{font-family:'${F[0]}';src:${F[1]};font-weight:normal}` : `@import url('https://fonts.googleapis.com/css2?family=Dongle:wght@700&display=swap');`) + `body,.btn,.led,.tab,.chip{font-family:'${F[0]}','Jua',sans-serif !important;${F[2]}}`;
  document.head.appendChild(st);
}
const A = './a/';
const bar = (when = '1년차 5월 2주', sub = '정규시즌 · 32경기째') => `<div class="bar"><div class="badge"><i>🌸</i>한강 매화</div><span class="sp"></span><span class="tag">${sub}</span>${ic('calendar', 34)}<div class="led">${when}</div><span class="sp"></span>${ic('medal', 34)}<div class="led">3위</div>${ic('coin', 32)}<div class="led">12억 4,300만</div><div class="gear">${ic('gear', 30)}</div></div>`;
const ic = (n, sz = 30, st = '') => `<img src="${A}ic/${n}.png" style="width:${sz}px;height:${sz}px;object-fit:contain;vertical-align:middle;${st}">`;
const g = (x, st = '') => `<span class="g g${x}" style="${st}">${x}</span>`;
const pct = { S: 95, A: 80, B: 64, C: 48, D: 32, E: 18 };
const stat = (n, x) => `<div class="stat"><span>${n}</span><div class="bar2"><i style="width:${pct[x]}%"></i></div>${g(x)}</div>`;
const face = (img, w = 62) => `<div class="face" style="width:${w}px;height:${w}px;background-image:url(${A}${img})"></div>`;

const screens = {
home: () => `<div class="frame"><div class="bgimg" style="background-image:url(${A}plate.webp)"></div>
 <img src="${A}sec.png" style="position:absolute;left:50%;transform:translateX(-44%);top:128px;height:172px;z-index:2">
 ${bar()}
 <div style="position:absolute;left:12px;top:52px;display:flex;flex-direction:column;gap:8px;z-index:4;width:160px">
  <div class="btn pri" style="height:44px;font-size:19px"><span class="ic">${ic('next', 46)}</span>다음 주로 ▶</div>
  <div class="btn" style="height:38px"><span class="ic">${ic('squad', 44)}</span>선수단</div>
  <div class="btn" style="height:38px"><span class="ic">${ic('money', 44)}</span>경영</div>
  <div class="btn" style="height:38px"><span class="ic">${ic('scout', 44)}</span>스카우트<span class="badgeN">1</span></div>
  <div class="btn" style="height:38px"><span class="ic">${ic('map', 44)}</span>전국 지도</div>
  <div class="btn" style="height:38px"><span class="ic">${ic('trophy', 44)}</span>기록</div>
 </div>
 <div class="card" style="right:12px;top:52px;width:200px"><h4>${ic('calendar', 24)} 이번 주 일정</h4>
  <div style="padding:6px 9px 8px;font-size:13px;line-height:1.6">
   <div>화·수·목 <span style="color:var(--brick)">홈</span> vs 🌊 바닷갈매기</div>
   <div>금·토·일 원정 @ 🔥 대구 피닉스</div>
   <div style="border-top:1px dashed #cdb588;margin-top:5px;padding-top:4px;font-size:12px;color:#6b5a3a">${ic('letter', 24)} 스카우트 보고서 1장<br>${ic('money', 24)} 굿즈 신상품 완성</div>
  </div></div>
 <div class="talk" style="left:186px;right:14px;bottom:10px">${face('sec.png')}<div class="say" style="flex:1"><span class="who">비서</span>구단주님, 이번 주는 <b>바닷갈매기와 홈 3연전</b>이에요!</div></div>
</div>`,

squad: () => `<div class="frame"><div class="bgimg dim" style="background-image:url(${A}plate.webp)"></div>
 ${bar()}
 <div class="tabs"><div class="btn sm" style="margin-bottom:4px">${ic('back', 22)} 사무실</div><span style="width:6px"></span><div class="tab on">라인업</div><div class="tab">선수 카드</div><div class="tab">훈련</div><div class="tab">부상·컨디션</div></div>
 <div class="card" style="left:10px;top:78px;width:478px;height:302px;border-radius:0 12px 12px 12px;padding:4px 8px">
  <table class="tbl"><tr><th>타순</th><th>위치</th><th class="l">선수</th><th>타격</th><th>파워</th><th>주루</th><th>수비</th><th>컨디션</th></tr>
  ${[['1','중견','윤하람','B','D','S','A','😆'],['2','2루','차은수','B','C','A','B','🙂'],['3','유격','백도겸','A','B','B','A','🙂'],['4','1루','오태양','A','S','C','B','😆'],['5','지명','마준혁','B','A','D','E','😐'],['6','3루','류시온','C','B','C','B','🙂'],['7','좌익','표건우','C','C','B','C','😣'],['8','포수','남궁찬','D','C','E','A','🙂'],['9','우익','한도윤','C','D','B','B','🙂']].map((r, i) => `<tr class="${i === 3 ? 'us' : ''}"><td>${r[0]}</td><td><span class="chip" style="margin:0">${r[1]}</span></td><td class="l">${r[2]}</td><td>${g(r[3])}</td><td>${g(r[4])}</td><td>${g(r[5])}</td><td>${g(r[6])}</td><td>${r[7]}</td></tr>`).join('')}
  </table>
  <div style="font-size:11px;color:#7a6a4a;margin-top:5px">선발 투수: 한서진 ${g('B')} · 불펜 6명 · 선수를 끌어서 타순 바꾸기</div>
 </div>
 <div class="card" style="left:500px;top:52px;right:10px;height:328px;overflow:hidden">
  <div style="height:134px;background:radial-gradient(circle at 50% 75%,#fff3cf,#e7b96b 60%,#b8763c);position:relative;overflow:hidden;border-radius:9px 9px 0 0">
   <img src="${A}p4.png" style="position:absolute;left:50%;transform:translateX(-50%);bottom:-2px;height:128px">
   <div style="position:absolute;left:8px;top:8px">${g('A', 'width:40px;height:40px;font-size:26px;border-radius:9px')}</div>
   <div style="position:absolute;right:8px;top:8px" class="chip">#44</div>
  </div>
  <div style="padding:6px 12px">
   <div style="font-size:18px;color:var(--navy)">오태양 <span style="font-size:12px;color:#7a6a4a">4번 · 1루수 · 27세 · 우투우타</span></div>
   ${stat('타격', 'A')}${stat('파워', 'S')}${stat('주루', 'C')}${stat('수비', 'B')}
   <div><span class="chip">홈런 타자</span><span class="chip">찬스에 강함</span></div>
   <div style="display:flex;gap:6px;margin-top:9px"><div class="btn sm">훈련</div><div class="btn sm">계약</div><div class="btn sm pri">${ic('medal', 22)} 주장</div></div>
  </div></div>
</div>`,

vs: () => `<div class="frame"><div class="bgimg dim" style="background-image:url(${A}plateA.webp)"></div>
 ${bar('1년차 5월 2주 화', '정규시즌 · 33경기째')}
 <div class="ribbon" style="top:50px">오늘의 경기 · 한강 매화 구장</div>
 ${[['left', '🌸', '한강 매화', '12승 9패 · 3위', 'var(--brick)', 'p9.png', '한서진', 'B', ['A', 'B', 'B'], '최근 5경기 ●●○●● · 4번 오태양 컨디션 최고'], ['right', '🌊', '바닷갈매기', '14승 7패 · 1위', 'var(--navy)', 'pa.png', '도해솔', 'A', ['B', 'A', 'A'], '최근 5경기 ●●●○● · 올해 상대 전적 1승 2패']].map(([side, em, nm, rec, col, img, pit, pg, tm, foot]) => `
 <div class="card" style="${side}:22px;top:90px;width:300px;height:212px;border-color:${col};overflow:hidden">
  <div style="background:${col};color:#fff;padding:6px 12px 4px;display:flex;align-items:center;gap:8px;font-size:20px"><span style="width:30px;height:30px;border-radius:50%;background:#fff;display:grid;place-items:center;font-size:17px">${em}</span>${nm}<span style="margin-left:auto;font-size:12px;opacity:.85">${rec}</span></div>
  <div style="display:flex;padding:8px 10px;gap:10px">
   <div style="width:112px;height:122px;border-radius:10px;background:radial-gradient(circle at 50% 75%,#fff3cf,#d9b47a);position:relative;overflow:hidden;flex:none"><img src="${A}${img}" style="position:absolute;left:50%;transform:translateX(-50%);bottom:-2px;height:118px"></div>
   <div style="flex:1;font-size:13px"><div style="color:#7a6a4a;font-size:11px">선발 투수</div><div style="font-size:17px;color:var(--navy);margin-bottom:2px">${pit} ${g(pg)}</div>
    ${stat('공격', tm[0])}${stat('수비', tm[1])}${stat('투수', tm[2])}
   </div></div>
  <div style="padding:0 10px;font-size:11px;color:#6b5a3a">${foot}</div>
 </div>`).join('')}
 <div style="position:absolute;left:50%;top:146px;transform:translateX(-50%);z-index:5;font-size:66px;color:#ffe9a6;-webkit-text-stroke:3px var(--brick-d);text-shadow:0 5px 0 var(--brick-d),0 0 18px rgba(255,200,80,.7)">VS</div>
 <div style="position:absolute;left:50%;top:236px;transform:translateX(-50%);z-index:5;font-size:11px;color:#fff;text-align:center;line-height:1.6">이길 확률<br><span class="led" style="font-size:15px">43 : 57</span></div>
 <div style="position:absolute;left:160px;right:22px;bottom:14px;display:flex;gap:10px;justify-content:flex-end;z-index:6;align-items:center">
  <div style="color:#fff;font-size:11px;margin-right:auto;background:rgba(31,44,74,.85);border-radius:6px;padding:4px 8px 2px;line-height:1.4">승부처만 3D로 보고<br>나머지는 빠르게 지나가요</div>
  <div class="btn sm" style="height:38px">${ic('squad', 28)} 라인업</div><div class="btn sm" style="height:38px">결과만 보기</div><div class="btn pri" style="height:44px;font-size:20px;padding:0 20px">▶ 경기 시작</div></div>
 <div class="mini" style="background-image:url(${A}booth.jpg)"></div>
</div>`,

match: () => `<div class="frame"><img src="${A}match.jpg" style="width:100%;height:100%;object-fit:cover"></div>`,

settle: () => `<div class="frame"><div class="bgimg dim" style="background-image:url(${A}plate.webp)"></div>
 ${bar('1년차 시즌 끝', '144경기 · 78승 62패 4무')}
 <div class="ribbon" style="top:48px">1년차 시즌 결산</div>
 <div class="card" style="left:12px;top:84px;width:250px;height:244px"><h4>${ic('trophy', 20)} 최종 순위</h4>
  <table class="tbl" style="font-size:12px"><tr><th>순위</th><th class="l">구단</th><th>승</th><th>패</th></tr>
  ${[['1', '🌊 바닷갈매기', 85, 56], ['2', '🔥 대구 피닉스', 81, 60], ['3', '🌸 한강 매화', 78, 62], ['4', '🦊 광주 붉은여우', 74, 67], ['5', '🦉 수원 아울즈', 72, 69], ['6', '🚀 대전 로켓츠', 69, 72], ['7', '🍊 제주 탠저린즈', 66, 75]].map((r, i) => `<tr class="${i === 2 ? 'us' : ''}"><td>${r[0]}</td><td class="l">${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')}
  <tr><td colspan="4" style="font-size:10px;color:#9a8a6a;border:none">8~10위 더 보기 ▾</td></tr></table>
  <div class="stamp" style="right:10px;bottom:10px;font-size:15px">가을야구 진출!</div>
 </div>
 <div class="card" style="left:274px;top:84px;width:272px;height:244px;background:repeating-linear-gradient(#fffaf0 0 21px,#efe3c8 21px 22px)"><h4>${ic('money', 20)} 올해 돈 결산</h4>
  <div style="padding:6px 14px;font-size:14px;line-height:22px">
   ${[['관중 수입', '+38억'], ['굿즈샵', '+9억 2천'], ['방송·스폰서', '+21억'], ['선수 연봉', '−41억'], ['시설·운영', '−15억']].map(([a, b]) => `<div style="display:flex"><span>${a}</span><span style="margin-left:auto;color:${b[0] === '+' ? 'var(--green)' : 'var(--brick)'}">${b}</span></div>`).join('')}
   <div style="border-top:2px solid var(--ink);margin-top:4px;padding-top:2px;display:flex;font-size:17px"><span>올해 이익</span><span style="margin-left:auto;color:var(--green)">+12억 2천</span></div>
  </div><div class="stamp" style="right:16px;bottom:12px;color:var(--green);border-color:var(--green)">흑자</div></div>
 <div class="card" style="left:558px;top:84px;right:12px;height:244px;overflow:hidden"><h4>${ic('medal', 20)} 올해의 선수 · 구단주 평가</h4>
  <div style="height:112px;background:radial-gradient(circle at 50% 75%,#fff6cf,#f1c463 55%,#c8862f);position:relative;overflow:hidden"><img src="${A}p4.png" style="position:absolute;left:50%;transform:translateX(-50%);bottom:-2px;height:108px"><span class="chip" style="position:absolute;left:6px;top:6px">MVP</span></div>
  <div style="padding:5px 10px;font-size:13px"><div style="font-size:16px;color:var(--navy)">오태양 <span style="font-size:11px;color:#7a6a4a">타율 .318 · 홈런 34</span></div>
   <div style="display:flex;align-items:center;gap:10px;margin-top:6px">${g('A', 'width:46px;height:46px;font-size:30px;border-radius:12px')}<div style="font-size:12px;line-height:1.5">구단주 평가<br>팬 만족 ★★★★☆</div></div></div>
 </div>
 <div class="talk" style="left:12px;right:200px;bottom:8px">${face('sec.png', 50)}<div class="say" style="flex:1;font-size:15px;padding:7px 26px 6px 18px"><span class="who">비서</span>첫 해에 가을야구라니! 내년엔 <b>우승</b> 가요, 구단주님!</div></div>
 <div class="btn pri" style="position:absolute;right:12px;bottom:12px;height:44px;font-size:18px;z-index:6">▶ 오프시즌으로</div>
</div>`,
};

function flow() {
  const box = (x, y, w, t, sub, kind = '') => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;${kind === 'hub' ? 'background:linear-gradient(#c4474d,var(--brick));color:#fff;border-color:#ffe9a6' : kind === 'game' ? 'background:linear-gradient(#2f4470,var(--navy));color:var(--cream);border-color:#ffb627' : 'background:linear-gradient(#fbf4e2,var(--paper));color:var(--navy)'};border:3px solid var(--brick);border-radius:12px;box-shadow:0 4px 0 rgba(0,0,0,.35);padding:7px 10px 6px;text-align:center;font-size:18px;z-index:2">${t}${sub ? `<div style="font-size:12px;opacity:.88;margin-top:3px;line-height:1.35">${sub}</div>` : ''}</div>`;
  const arrows = (d) => `<svg width="1280" height="720" style="position:absolute;inset:0;z-index:1"><defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ffd36b"/></marker></defs><g stroke="#ffd36b" stroke-width="3" fill="none" marker-end="url(#ar)">${d.map((p) => `<path d="${p}"/>`).join('')}</g></svg>`;
  return `<div style="width:1280px;height:720px;position:relative;background:linear-gradient(#2b3d63,#1a2440);overflow:hidden">
  <div style="position:absolute;left:24px;top:14px;color:var(--cream);font-size:28px">화면 흐름 지도 <span style="font-size:15px;color:#c9d3e8">· 모든 길은 사무실(비서)로 돌아와요</span></div>
  ${arrows(['M560 300 L330 300', 'M720 300 L950 300', 'M600 340 C560 380 420 380 380 405', 'M640 345 L640 405', 'M680 340 C720 380 860 380 900 405', 'M600 255 C560 220 260 230 220 205', 'M330 145 L405 145', 'M640 145 L705 145', 'M930 145 L985 145', 'M1090 190 C1100 250 800 270 730 262'])}
  ${box(540, 255, 200, '🏢 사무실 홈', '비서 말풍선 · 위 상태줄<br>(년·월·주·순위·자금)<br>왼쪽 메뉴 6개', 'hub')}
  ${box(110, 105, 220, `${ic('next', 30)} 다음 주로`, '이번 주 일정<br>경기 3~6개')}
  ${box(410, 105, 230, '🆚 경기 전 VS 카드', '선발 투수 · 전력 비교<br>라인업 확인')}
  ${box(710, 105, 220, '🏟️ 경기', '점수판 + 편파 중계 한 줄<br>승부처만 3D · 직전 감독 선택', 'game')}
  ${box(990, 105, 200, '📰 경기 결과', '하이라이트 한 줄<br>지역 방송국 뉴스')}
  ${box(110, 262, 220, `${ic('squad', 30)} 선수단`, '라인업 · 선수 카드(S~E)<br>훈련 · 부상·컨디션')}
  ${box(950, 262, 240, `${ic('money', 30)} 경영`, '재정 · 시설(구장·그라운드·<br>용품 개발실) · 굿즈샵 · 스폰서')}
  ${box(250, 405, 230, `${ic('scout', 30)} 스카우트`, '스카우트 면담실 · 드래프트<br>FA · 트레이드')}
  ${box(525, 405, 230, `${ic('map', 30)} 전국 지도`, '순위 · 원정 · 다른 구단 정보')}
  ${box(800, 405, 230, `${ic('trophy', 30)} 기록`, '시즌 결산 · 선수 기록<br>명예의 전당')}
  <div style="position:absolute;left:24px;right:24px;top:538px;height:160px;background:rgba(0,0,0,.22);border:2px dashed #5b6f99;border-radius:14px;z-index:1"></div>
  <div style="position:absolute;left:44px;top:548px;color:#c9d3e8;font-size:15px;z-index:2">한 해의 흐름 · 사무실의 색·소품·비서 말이 계절마다 바뀌어요</div>
  ${[['🌱 스프링캠프', '2~3월 · 훈련 고르기'], ['☀️ 정규시즌', '4~9월 · 사무실↔경기'], ['⭐ 올스타전', '7월 · 3D 1장면'], ['🍂 가을야구', 'PO·KS · 3D 최대 3장면'], ['📊 시즌 결산', '순위·돈·MVP·평가'], ['❄️ 오프시즌', 'FA·드래프트·연봉']].map(([t, s], i) => box(44 + i * 203, 584, 180, t, s, i === 3 ? 'game' : '')).join('')}
  <svg width="1280" height="720" style="position:absolute;inset:0;z-index:3"><g stroke="#ffd36b" stroke-width="3" fill="none">${[0, 1, 2, 3, 4].map((i) => `<path d="M${226 + i * 203} 622 L${245 + i * 203} 622"/>`).join('')}<path d="M1150 668 C1200 712 110 712 70 670" stroke-dasharray="7 6"/></g></svg>
  </div>`;
}

function style() {
  const sw = (c, n, u) => `<div style="text-align:center;font-size:13px;color:var(--cream)"><div style="width:86px;height:52px;border-radius:10px;background:${c};border:2px solid rgba(255,255,255,.35);margin:0 auto 4px"></div>${n}<br><span style="font-size:11px;color:#c9d3e8">${u}</span></div>`;
  return `<div style="width:1280px;height:720px;position:relative;background:linear-gradient(#2b3d63,#1a2440);overflow:hidden;padding:18px 28px;color:var(--cream)">
  <div style="font-size:28px">버튼 · 글꼴 · 색 규칙 <span style="font-size:15px;color:#c9d3e8">· 뼈대만 옛 구단 경영 게임 오마주, 색·재질·버튼은 우리 것</span></div>
  <div style="display:flex;gap:40px;margin-top:14px">
   <div style="width:620px">
    <div style="font-size:19px;margin-bottom:8px">🎨 색은 6가지만</div>
    <div style="display:flex;gap:12px">${sw('#a8343a', '벽돌 빨강', '우리 팀 · 중요 버튼')}${sw('#1f2c4a', '밤 남색', '상태줄 · 상대 팀')}${sw('#f4e7c9', '크림 종이', '카드 · 말풍선')}${sw('#ffb627', '전광판 호박', '숫자 (LED)')}${sw('#4f8d3b', '잔디 초록', '이익 · 좋은 일')}${sw('#5a3a26', '나무 갈색', '사무실 · 책상')}</div>
    <div style="font-size:19px;margin:18px 0 8px">✍️ 글꼴은 카페24 써라운드 하나 (기호만 주아로)</div>
    <div style="background:var(--paper);color:var(--navy);border-radius:12px;padding:10px 16px;border:3px solid var(--brick);line-height:1.45">
     <div style="font-size:30px">제목 30 · 시즌 결산</div><div style="font-size:20px">버튼 20 · 다음 주로 ▶</div><div style="font-size:16px">말풍선 · 본문 16 · 구단주님, 이번 주는 홈 3연전이에요!</div><div style="font-size:12px;color:#6b5a3a">작은 설명 12 · 최근 5경기 ●●○●●</div>
     <div style="margin-top:6px"><span class="led" style="font-size:20px">12억 4,300만</span> <span style="font-size:12px;color:#6b5a3a">← 돈 · 날짜 · 점수는 전광판 숫자로</span></div></div>
    <div style="font-size:19px;margin:18px 0 8px">🏅 능력은 숫자 대신 글자 등급 + 막대</div>
    <div style="display:flex;gap:8px;align-items:center">${['S', 'A', 'B', 'C', 'D', 'E'].map((x) => g(x, 'width:42px;height:42px;font-size:25px;border-radius:9px')).join('')}<span style="font-size:13px;color:#c9d3e8;margin-left:8px">S가 최고, 금색으로 반짝</span></div>
   </div>
   <div style="flex:1">
    <div style="font-size:19px;margin-bottom:10px">🔘 버튼 4종 · 아이콘은 둥근 3D 장난감</div>
    <div style="display:flex;flex-direction:column;gap:15px;width:330px">
     <div class="btn pri" style="height:50px;font-size:21px"><span class="ic">${ic('next', 46)}</span>다음 주로 ▶<span style="margin-left:auto;font-size:11px;opacity:.85">화면마다 1개</span></div>
     <div class="btn" style="height:44px"><span class="ic">${ic('squad', 44)}</span>선수단<span class="badgeN">1</span><span style="font-size:11px;color:#7a6a4a">메뉴</span></div>
     <div style="display:flex;gap:8px;align-items:center"><div class="btn sm">${ic('back', 22)} 사무실</div><div class="btn sm">⇄ 타순 자동</div><span style="font-size:12px;color:#c9d3e8">작은 버튼</span></div>
     <div class="btn off" style="height:44px"><span class="ic">🔒</span>아직 못 씀</div>
    </div>
    <div style="font-size:13px;color:#c9d3e8;margin-top:10px;line-height:1.6">· 누르면 아래 그림자만큼 쑥 들어가고 “톡” 소리<br>· 새 소식은 빨간 숫자 동그라미<br>· 아이콘 12개: 메뉴 6 + 날짜·자금·순위·알림·설정·뒤로</div>
    <div style="font-size:19px;margin:14px 0 8px">💬 안내는 전부 사람이 말풍선으로</div>
    <div class="talk" style="position:relative">${face('sec.png', 54)}<div class="say" style="font-size:15px"><span class="who">비서</span>메뉴 설명도 제가 말로 해 드려요.</div></div>
    <div style="font-size:13px;color:#c9d3e8;margin-top:10px;line-height:1.6">· 가로 폰 기준. 위 상태줄과 아래 말풍선은 모든 화면 같은 자리<br>· 버튼은 노치·홈 바 안쪽, 남는 곳은 배경으로 채움</div>
   </div></div></div>`;
}
// 카페24 써라운드에 없는 기호(▶ ● 등)는 주아로
document.getElementById('root').innerHTML = (S === 'flow' ? flow() : S === 'style' ? style() : screens[S]()).replace(/([▶●○★☆▾⇄])/g, '<span class="sym">$1</span>');
(F ? document.fonts.load(`20px '${F[0]}'`, '가') : Promise.resolve()).then(() => document.fonts.ready).then(() => setTimeout(() => { window.UI_READY = true; }, 600));
