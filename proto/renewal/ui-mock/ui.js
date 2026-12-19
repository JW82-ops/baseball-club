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


// ── 남은 메뉴 시안 (경영·스카우트·전국 지도). 내용은 지금 게임에 있는 기능(시설·프런트 4부서·이벤트·스폰서·지역 활동·파견 7지역·순회·원정)을 새 옷으로 ──
const tabs = (back, list, on = 0) => `<div class="tabs"><div class="btn sm" style="margin-bottom:4px">${ic('back', 22)} ${back}</div><span style="width:6px"></span>${list.map((t, i) => `<div class="tab${i === on ? ' on' : ''}">${t}</div>`).join('')}</div>`;
const lvDots = (n, max = 5) => `<span style="letter-spacing:1px;color:var(--brick)">${'●'.repeat(n)}<span style="color:#d8c39a">${'●'.repeat(max - n)}</span></span>`;
Object.assign(screens, {
money: () => `<div class="frame"><div class="bgimg dim" style="background-image:url(${A}plate.webp)"></div>
 ${bar()}
 ${tabs('사무실', ['한눈에', '시설', '프런트', '이벤트·굿즈', '스폰서'])}
 <div class="card" style="left:10px;top:78px;width:262px;height:240px;border-radius:0 12px 12px 12px">
  <div style="padding:8px 12px 4px;font-size:13px;color:#6b5a3a">이번 시즌 남은 돈</div>
  <div style="padding:0 12px"><span class="led" style="font-size:22px">12억 4,300만</span><div style="font-size:11px;color:var(--green);margin-top:7px">지난주보다 +3,100만</div></div>
  <div style="display:flex;align-items:flex-end;gap:9px;height:86px;padding:4px 14px 0">
   ${[[4, 30, 20], [5, 52, 26], [6, 66, 34], [7, 74, 30], [8, 48, 28], [9, 0, 0], [10, 0, 0]].map(([m, a, b]) => `<div style="flex:1;text-align:center;font-size:10px;color:#7a6a4a"><div style="display:flex;gap:2px;align-items:flex-end;justify-content:center;height:70px">${a ? `<i style="display:block;width:9px;height:${a}px;background:var(--green);border-radius:3px 3px 0 0"></i><i style="display:block;width:9px;height:${b}px;background:var(--brick);border-radius:3px 3px 0 0"></i>` : '<i style="display:block;width:20px;height:6px;border:1.5px dashed #cdb588;border-radius:3px"></i>'}</div>${m}월</div>`).join('')}
  </div>
  <div style="padding:4px 12px;font-size:11px;color:#6b5a3a"><i style="display:inline-block;width:9px;height:9px;background:var(--green);border-radius:2px"></i> 들어온 돈 <i style="display:inline-block;width:9px;height:9px;background:var(--brick);border-radius:2px;margin-left:8px"></i> 나간 돈</div>
  <div style="margin:4px 10px 0;border-top:1px dashed #cdb588;padding-top:5px;font-size:12px;display:flex;justify-content:space-between"><span>관중 8,400명 ${g('B')}</span><span>팬 4만 2천 ${g('C')}</span><span>굿즈 ${g('B')}</span></div>
 </div>
 <div class="card" style="left:282px;top:78px;width:272px;height:240px"><h4>${ic('map', 22)} 시설 · 공사</h4>
  <div style="padding:4px 10px">
   ${[['🏟️', '홈 구장', '시민 야구장', 2, '관중석 1만 7천 · 다음 단계 8억', 'pri', '짓기'], ['🏠', '클럽하우스', '훈련장 Lv.1', 1, '1군 훈련 효율 · 다음 단계 3억', '', '짓기'], ['🌱', '2군 퓨처스 파크', '공사 60% · 2주 남음', 2, '2군 선수 성장 빨라짐', 'off', '공사 중']].map(([e, n, t, lv, d, c, b]) => `
   <div style="display:flex;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid #e3cfa5">
    <div style="width:40px;height:40px;border-radius:10px;background:#fff6dc;border:2px solid #d9bf8c;display:grid;place-items:center;font-size:24px;flex:none">${e}</div>
    <div style="flex:1;line-height:1.35"><div style="font-size:14px;color:var(--navy)">${n} ${lvDots(lv)}</div><div style="font-size:11px;color:#7a6a4a">${t}<br>${d}</div></div>
    <div class="btn sm ${c}" style="height:28px">${b}</div></div>`).join('')}
  </div></div>
 <div class="card" style="left:564px;top:52px;right:10px;height:266px"><h4>${ic('coin', 22)} 이번 주 홈 이벤트</h4>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;padding:6px 8px">
   ${[['🎆', '불꽃놀이 나이트', '3,000만', '관중 +15%', 1], ['🍗', '치킨 페스티벌', '1,200만', '굿즈 +45%', 0], ['🎈', '가족의 날', '1,500만', '팬 늘고 입장료 할인', 0], ['👕', '유니폼 증정', '5,000만', '관중 +20%', 0]].map(([e, n, c, d, on]) => `<div style="border:2px solid ${on ? 'var(--brick)' : '#d9bf8c'};background:${on ? '#ffe9a6' : '#fff8e6'};border-radius:10px;padding:3px 6px;text-align:center;position:relative"><div style="font-size:19px;line-height:1.1">${e}</div><div style="font-size:12px;color:var(--navy)">${n}</div><div style="font-size:10px;color:#7a6a4a">${d}</div><div style="font-size:11px;color:var(--brick)">${c}</div>${on ? '<span class="chip" style="position:absolute;right:-4px;top:-7px;background:var(--brick)">선택</span>' : ''}</div>`).join('')}
  </div>
  <div style="margin:0 8px;border-top:1px dashed #cdb588;padding-top:5px;font-size:11.5px;line-height:1.45"><div style="color:#7a6a4a;font-size:11px">스폰서 2/3칸</div><div>🥤 한빛음료 · 주 600만 · 2년</div><div>🚗 바람모터스 · 주 900만 · 1년 <span class="chip" style="background:var(--green)">재계약 제안</span></div></div>
 </div>
 <div class="talk" style="left:10px;right:10px;bottom:8px">${face('sec.png', 52)}<div class="say" style="flex:1;font-size:15px;padding:7px 26px 6px 18px"><span class="who">비서</span>이번 주 홈에서 <b>불꽃놀이 나이트</b>를 열면 관중이 15% 늘어요. 3,000만 원 쓸까요?</div></div>
</div>`,

scout: () => `<div class="frame"><div class="bgimg dim" style="background-image:url(${A}plate.webp)"></div>
 ${bar()}
 ${tabs('사무실', ['보고서', '드래프트', 'FA', '외국인', '트레이드'])}
 <div class="card" style="left:10px;top:78px;width:212px;height:240px;border-radius:0 12px 12px 12px"><div style="padding:5px 10px 2px;font-size:13px;color:var(--navy)">스카우트 파견 <span style="font-size:11px;color:#7a6a4a">2명 / 2명</span></div>
  ${[['🏫', '수도권 고교', 1, '리포트 2장'], ['🏞️', '지방 고교', 0, ''], ['🎓', '대학 리그', 0, ''], ['🧢', '독립리그', 0, ''], ['🌴', '중남미', 1, '3주째'], ['🇺🇸', '미국·호주', 0, ''], ['🗾', '일본·대만', 0, '']].map(([e, n, on, d]) => `<div style="display:flex;align-items:center;gap:6px;margin:1px 8px;padding:2px 7px 1px;border-radius:8px;background:${on ? '#ffe9a6' : 'transparent'};border:1.5px solid ${on ? 'var(--brick)' : 'transparent'};font-size:13px"><span style="font-size:16px">${e}</span>${n}<span style="margin-left:auto;font-size:10px;color:var(--brick)">${on ? '🔭 ' + d : ''}</span></div>`).join('')}
  <div class="btn sm" style="margin:4px 8px 0;justify-content:center;height:26px;font-size:12px">🚌 직접 순회 떠나기</div>
 </div>
 <div style="position:absolute;left:232px;top:80px;width:330px;height:240px;z-index:3">
  ${[['서도윤', '18세 · 투수 · 수도권 고교', 'A', ['B', '?', 'C'], '4,000만', 1, 3], ['Luis R.', '21세 · 유격수 · 도미니카', 'B', ['C', 'B', '?'], '6,500만', 0, 2], ['한결', '19세 · 포수 · 수도권 고교', 'C', ['?', 'C', 'D'], '1,800만', 0, 1]].map(([n, d, pot, st, fee, on, star]) => `
  <div class="card" style="position:relative;margin-bottom:6px;height:74px;display:flex;align-items:center;gap:10px;padding:0 10px;${on ? 'border-color:#d18a1a;box-shadow:0 5px 0 #8a5a12,0 0 0 3px #ffd36b,0 8px 12px rgba(0,0,0,.35)' : ''}">
   <div class="port" style="width:58px;height:62px;border-radius:9px;flex:none;position:relative;overflow:hidden;background:radial-gradient(circle at 50% 75%,#fff3cf,#d9b47a)"><img src="${A}${on ? 'p9.png' : 'pa.png'}" style="position:absolute;left:50%;transform:translateX(-50%);bottom:-2px;height:60px;${on ? '' : 'filter:brightness(0) opacity(.35)'}"></div>
   <div style="flex:1;line-height:1.35"><div style="font-size:15px;color:var(--navy)">${n} <span style="color:#e0901a">${'★'.repeat(star)}</span></div><div style="font-size:11px;color:#7a6a4a">${d}</div><div style="font-size:11px;margin-top:2px">${['공', '수', '체'].map((k, i) => `${k} ${st[i] === '?' ? '<span class="g" style="background:#b7a98c">?</span>' : g(st[i])}`).join(' ')}</div></div>
   <div style="text-align:center;font-size:10px;color:#7a6a4a">잠재력<br>${g(pot, 'width:30px;height:30px;font-size:19px;border-radius:8px')}<br>${fee}</div>
  </div>`).join('')}
 </div>
 <div class="card" style="left:572px;top:52px;right:10px;height:266px;overflow:hidden">
  <div style="height:92px;background:radial-gradient(circle at 50% 75%,#fff3cf,#e7b96b 60%,#b8763c);position:relative;overflow:hidden"><img src="${A}p9.png" style="position:absolute;left:50%;transform:translateX(-50%);bottom:-2px;height:90px"><span class="chip" style="position:absolute;left:6px;top:6px;background:#d18a1a">숨은 보석?</span></div>
  <div style="padding:6px 10px;font-size:12px;line-height:1.5"><div style="font-size:16px;color:var(--navy)">서도윤 <span style="font-size:11px;color:#7a6a4a">우투우타 · 최고 146km</span></div>
   <div>${stat('구속', 'B')}${stat('제구', 'C')}<div class="stat"><span>변화</span><div class="bar2" style="background:repeating-linear-gradient(45deg,#e3d1a8 0 5px,#d6c193 5px 10px)"></div><span class="g" style="background:#b7a98c">?</span></div></div>
   <div style="font-size:11px;color:#6b5a3a">"한 번 더 보면 변화구가 보여요"</div>
   <div style="display:flex;gap:5px;margin-top:6px"><div class="btn sm" style="height:28px;font-size:12px">더 지켜보기</div><div class="btn sm pri" style="height:28px;font-size:12px">⭐ 지명 후보</div></div></div>
 </div>
 <div class="talk" style="left:10px;right:10px;bottom:8px">${face('pa.png', 52)}<div class="say" style="flex:1;font-size:15px;padding:7px 26px 6px 18px"><span class="who" style="background:var(--navy)">스카우트 팀장</span>구단주님, 수도권 고교에서 <b>물건</b>을 하나 찾았습니다. 아직 다 보진 못했어요!</div></div>
</div>`,

map: () => {
  // 대한민국 윤곽 (경도·위도 → 화면). 시안용 손그림 수준
  const P = (lo, la) => [(lo - 125.6) * 46 + 280, (38.75 - la) * 46 * 1.22 + 52];
  const coast = [[126.1, 37.72], [126.55, 37.45], [126.8, 37.05], [126.15, 36.85], [126.5, 36.35], [126.65, 35.95], [126.4, 35.55], [126.25, 34.85], [126.5, 34.3], [127.05, 34.55], [127.7, 34.68], [128.1, 34.88], [128.45, 34.8], [128.75, 34.78], [129.1, 35.08], [129.42, 35.5], [129.58, 36.05], [129.42, 36.6], [129.42, 37.05], [128.92, 37.78], [128.6, 38.2], [128.38, 38.62], [127.9, 38.32], [127.2, 38.32], [126.68, 37.95]];
  const d = 'M' + coast.map(([a, b]) => P(a, b).map((v) => v.toFixed(1)).join(' ')).join(' L') + 'Z';
  const [jx, jy] = P(126.55, 33.38);
  const T = [['🌸', '한강 매화', 126.98, 37.57, '#a8343a', 1, 'U'], ['⚓', '인천 비버즈', 126.3, 37.5, '#7d879b', 0, 'L'], ['🌙', '수원 아울즈', 127.1, 37.05, '#3b3a78', 0, 'L'], ['🐺', '춘천 울브즈', 127.73, 37.88, '#5aa9d6', 0, 'R'], ['⚡', '대전 로켓츠', 127.38, 36.35, '#16a3a8', 0, 'R'], ['🔥', '대구 피닉스', 128.6, 35.87, '#d9342b', 2, 'R'], ['⭐', '광주 붉은여우', 126.85, 35.16, '#e8662f', 0, 'L'], ['🌊', '부산 웨일즈', 129.07, 35.12, '#2f7fd6', 0, 'R'], ['💗', '창원 버니즈', 128.55, 35.3, '#ff8fb1', 0, 'LU'], ['🍊', '제주 탠저린즈', 126.53, 33.42, '#ff9a1f', 0, 'R']];
  const [sx, sy] = P(126.98, 37.57), [dx, dy] = P(128.6, 35.87);
  const pins = T.map(([e, n, lo, la, c, k, side]) => { const [x, y] = P(lo, la); const w = n.length * 11 + 10, r = k === 1 ? 15 : k === 2 ? 14 : 11;
    const [lx, ly] = side === 'LU' ? [-r - w + 4, -r - 22] : side === 'L' ? [-r - 4 - w, -10] : side === 'R' ? [r + 4, -10] : side === 'U' ? [-w / 2, -r - 24] : [-w / 2, r + 4];
    return `<g transform="translate(${x.toFixed(0)},${y.toFixed(0)})"><circle r="${r}" fill="#fff" stroke="${c}" stroke-width="${k ? 4 : 3}"/>${k === 2 ? '<circle r="19" fill="none" stroke="#ffd36b" stroke-width="3" stroke-dasharray="4 3"/>' : ''}<text y="${k === 1 ? 6 : 5}" text-anchor="middle" font-size="${k === 1 ? 16 : 13}">${e}</text><rect x="${lx}" y="${ly}" width="${w}" height="19" rx="9" fill="${k === 1 ? '#a8343a' : 'rgba(31,44,74,.85)'}"/><text x="${lx + w / 2}" y="${ly + 14}" text-anchor="middle" font-size="11" fill="#fff">${n}</text></g>`; }).join('');
  return `<div class="frame" style="background:linear-gradient(#bfe3f0,#86c3dc)">
  <svg width="844" height="390" style="position:absolute;inset:0">
   <defs><pattern id="wv" width="40" height="18" patternUnits="userSpaceOnUse"><path d="M0 9 q10 -6 20 0 t20 0" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/></pattern>
   <filter id="sh"><feDropShadow dx="0" dy="5" stdDeviation="0" flood-color="#4f8f58" flood-opacity=".9"/></filter></defs>
   <rect width="844" height="390" fill="url(#wv)"/>
   <path d="${d}" fill="#a9d37a" stroke="#fff6dc" stroke-width="5" stroke-linejoin="round" filter="url(#sh)"/>
   <path d="${d}" fill="none" stroke="#6fa94e" stroke-width="1.5" stroke-dasharray="2 4" transform="translate(0,0)"/>
   <ellipse cx="${jx}" cy="${jy}" rx="20" ry="9" fill="#a9d37a" stroke="#fff6dc" stroke-width="4" filter="url(#sh)"/>
   ${[[127.9, 37.6], [128.3, 37.2], [127.6, 36.0], [128.2, 36.4], [127.4, 35.4]].map(([a, b]) => { const [x, y] = P(a, b); return `<text x="${x}" y="${y}" font-size="16" opacity=".75">⛰️</text>`; }).join('')}
   <path d="M${sx} ${sy} Q ${(sx + dx) / 2 + 60} ${(sy + dy) / 2 - 20} ${dx} ${dy}" fill="none" stroke="#a8343a" stroke-width="3.5" stroke-dasharray="8 6"/>
   <text x="${(sx + dx) / 2 + 30}" y="${(sy + dy) / 2 - 8}" font-size="20">🚌</text>
   ${pins}
  </svg>
  ${bar('1년차 5월 2주', '정규시즌 · 32경기째')}
  <div class="btn sm" style="position:absolute;left:10px;top:50px;z-index:6">${ic('back', 22)} 사무실</div>
  <div class="card" style="left:10px;top:92px;width:200px;height:158px"><h4>🌸 우리 동네 · 서울</h4>
   <div style="padding:5px 10px;font-size:12px;line-height:1.5"><div class="stat"><span style="width:44px">인기도</span><div class="bar2"><i style="width:58%"></i></div>${g('C')}</div><div class="stat"><span style="width:44px">신뢰</span><div class="bar2"><i style="width:40%"></i></div>${g('D')}</div>
   <div style="font-size:11px;color:#6b5a3a;margin-top:3px">이번 주 지역 활동 1번</div>
   <div style="display:flex;gap:4px;margin-top:4px"><div class="btn sm" style="height:26px;font-size:11px;padding:0 6px">🏫 일일 코치</div><div class="btn sm" style="height:26px;font-size:11px;padding:0 6px">🛒 시장 데이</div></div></div></div>
  <div style="position:absolute;left:10px;top:258px;width:200px;z-index:4;background:rgba(31,44,74,.88);color:var(--cream);border-radius:10px;padding:6px 10px;font-size:11px;line-height:1.6">이번 주 원정 · 금~일<br><span style="color:#ffd36b">서울에서 대구로</span> 버스 4시간 · 피로 조금</div>
  <div class="card" style="right:10px;top:52px;width:250px;height:226px;overflow:hidden">
   <div style="background:#d9342b;color:#fff;padding:6px 12px 4px;display:flex;align-items:center;gap:8px;font-size:18px"><span style="width:30px;height:30px;border-radius:50%;background:#fff;display:grid;place-items:center;font-size:17px">🔥</span>대구 피닉스<span style="margin-left:auto;font-size:11px;opacity:.9">2위</span></div>
   <div style="padding:7px 12px;font-size:12px;line-height:1.5">
    <div style="color:#6b5a3a;font-size:11px">"폭발하는 공격 야구" · 홈 대구 파크</div>
    ${stat('공격', 'A')}${stat('수비', 'B')}${stat('투수', 'B')}
    <div style="display:flex;justify-content:space-between;margin-top:3px"><span>올해 상대 전적</span><span style="color:var(--brick)">2승 3패</span></div>
    <div style="display:flex;align-items:center;gap:6px;margin-top:3px"><span>라이벌</span><span style="flex:1;height:9px;border-radius:5px;background:linear-gradient(90deg,#ffd36b,#e0571f);position:relative"><i style="position:absolute;left:72%;top:-4px;width:4px;height:17px;background:var(--ink);border-radius:2px"></i></span><span style="font-size:11px">🔥 뜨거움</span></div>
    <div style="display:flex;gap:6px;margin-top:6px"><div class="btn sm" style="height:30px">🏟️ 구장 구경</div><div class="btn sm pri" style="height:30px">${ic('next', 24)} 원정 준비</div></div>
   </div></div>
  <div class="talk" style="right:10px;width:330px;bottom:8px">${face('sec.png', 46)}<div class="say" style="flex:1;font-size:14px;padding:6px 24px 5px 16px"><span class="who">비서</span>금요일엔 <b>대구 원정</b>이에요. 피닉스가 요즘 방망이가 뜨거워요!</div></div>
 </div>`;
},
});


// 시설 3D 구성안 (코드 없이 구조만). 시설·등급·안의 공간은 지금 게임 데이터(BUILDINGS·SUBS·CAMP_LOCS) 그대로
function fac() {
  const col = (em, name, lvs, rooms, note, place) => `<div style="flex:1;background:linear-gradient(#fbf4e2,var(--paper));border:3px solid var(--brick);border-radius:14px;box-shadow:0 5px 0 rgba(0,0,0,.35);color:var(--navy);overflow:hidden">
   <div style="background:var(--brick);color:#fff;font-size:19px;padding:6px 12px 4px">${em} ${name}</div>
   <div style="padding:6px 12px;font-size:12px;color:#7a6a4a">누르면 뜨는 그림 카드 (${place ? '장소' : '등급'}마다 모습이 바뀜)</div>
   <div style="padding:0 12px;font-size:13px;line-height:1.55">${lvs.map((t, i) => `<div><span class="chip" style="margin:0 4px 0 0;background:${i === 1 ? 'var(--brick)' : 'var(--navy)'}">${place ? '장소' : 'Lv.' + (i + 1)}</span>${t}</div>`).join('')}</div>
   <div style="margin:8px 12px 0;border-top:1px dashed #cdb588;padding-top:6px;font-size:12px;color:#7a6a4a">들어가면 3D로 보이는 공간 (지으면 생김)</div>
   <div style="padding:4px 10px 8px;display:flex;flex-wrap:wrap;gap:4px">${rooms.map(([e, n, lv]) => `<span style="background:#fff8e6;border:1.5px solid #d9bf8c;border-radius:8px;padding:2px 6px 1px;font-size:12px">${e} ${n}${lv > 1 ? `<span style="color:var(--brick);font-size:10px"> Lv${lv}~</span>` : ''}</span>`).join('')}</div>
   ${note ? `<div style="padding:0 12px 8px;font-size:11px;color:#6b5a3a">${note}</div>` : ''}</div>`;
  const step = (n, t, sub, inner) => `<div style="flex:1;text-align:center;color:var(--cream)"><div style="font-size:18px;margin-bottom:6px"><span style="display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#ffd36b;color:var(--navy);margin-right:6px">${n}</span>${t}</div><div style="height:150px;border:3px dashed #ffd36b;border-radius:14px;background:rgba(0,0,0,.18);display:grid;place-items:center;font-size:13px;color:#c9d3e8;line-height:1.6;padding:8px"><div>${inner}</div></div><div style="font-size:12px;color:#c9d3e8;margin-top:5px">${sub}</div></div>`;
  return `<div style="width:1280px;height:720px;position:relative;background:linear-gradient(#2b3d63,#1a2440);overflow:hidden;padding:16px 24px">
  <div style="color:var(--cream);font-size:27px">시설은 눈으로 보이게 <span style="font-size:15px;color:#c9d3e8">· 누르면 그림 카드, 들어가면 둥근 장난감 3D</span></div>
  <div style="display:flex;gap:18px;align-items:flex-start;margin-top:12px">
   ${step(1, '경영 › 시설에서 누름', '지금 시안의 시설 줄을 누르면', `🏟️ 홈 구장 ●●○○○<br>[ 짓기 ] [ 들어가기 ]`)}
   <div style="color:#ffd36b;font-size:30px;margin-top:80px">›</div>
   ${step(2, '그림 카드', 'Higgsfield 그림 · 다음 등급 모습도 미리 보기', '🖼️ 시민 야구장 그림<br>관중석 1만 7천 · 다음: 프로 볼파크<br>(이 자리에 그림 1장)')}
   <div style="color:#ffd36b;font-size:30px;margin-top:80px">›</div>
   ${step(3, '들어가기 = 3D', '선수들이 돌아다니고, 공간을 누르면 가까이', '🧸 둥근 장난감 디오라마<br>지은 공간은 불이 켜지고, 안 지은 곳은 공사장<br>(이 자리에 구도 그림 1장)')}
  </div>
  <div style="display:flex;gap:12px;margin-top:16px">
   ${col('🏟️', '홈 구장', ['구립 야구장', '시민 야구장', '프로 볼파크', '메가 스타디움', '스카이 돔구장'], [['⚾', '그라운드', 1], ['💺', '관중석', 1], ['📺', '전광판', 1], ['🍗', '푸드코트', 1], ['📣', '응원 단상', 1], ['🧢', '팀 스토어', 2], ['⚾', '불펜', 2], ['🎠', '키즈존', 2], ['🥂', '스카이박스', 3], ['🌂', '개폐식 지붕', 5]])}
   ${col('🏠', '클럽하우스', ['컨테이너 라커룸', '구단 전용 라커룸', '프로 클럽하우스', '퍼포먼스 센터', '월드클래스 캠퍼스'], [['🚪', '라커룸', 1], ['🏋️', '웨이트장', 1], ['🏏', '배팅 케이지', 1], ['🏥', '메디컬', 1], ['🍱', '선수 식당', 1], ['🎯', '피칭 랩', 2], ['🎞️', '영상 분석실', 2], ['♨️', '회복실', 2], ['📊', '데이터 센터', 2], ['🛋️', '라운지', 3], ['🧘', '멘탈 룸', 3], ['👟', '민첩성 센터', 3]])}
   ${col('🌱', '2군 퓨처스 파크', ['임대 구장', '전용 2군 구장', '퓨처스 컴플렉스', '육성 캠퍼스', '유망주 사관학교'], [['⚾', '연습 구장', 1], ['🛏️', '기숙사', 1], ['📚', '육성 아카데미', 2], ['🩹', '재활 훈련장', 2], ['💡', '야간 조명', 3]])}
   ${col('🌴', '스프링캠프', ['국내 (고흥·제주)', '일본 오키나와', '호주 멜버른', '미국 애리조나'], [['⚾', '불펜', 1], ['🏏', '배팅 케이지', 1], ['🏃', '러닝 트랙', 1], ['🏨', '숙소', 1]], '등급 대신 장소마다 그림 1장 · 캠프 기간(2~3월)에만 열려요', 1)}
  </div>
  </div>`;
}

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
document.getElementById('root').innerHTML = (S === 'flow' ? flow() : S === 'style' ? style() : S === 'fac' ? fac() : screens[S]()).replace(/([▶●○★☆▾⇄›])/g, '<span class="sym">$1</span>');
(F ? document.fonts.load(`20px '${F[0]}'`, '가') : Promise.resolve()).then(() => document.fonts.ready).then(() => setTimeout(() => { window.UI_READY = true; }, 600));
