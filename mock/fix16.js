// 16곳 고친 모습 시안 (시험용 주입 — 레포 본 코드에는 안 들어감)
(() => {
  const A = '../../assets/ui/m16/', $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const img = (n, h = 18, st = '') => `<img src="${A}${n}.png" style="height:${h}px;vertical-align:-${Math.round(h * 0.22)}px;${st}">`;
  const css = (id, t) => { let s = document.getElementById(id); if (!s) { s = document.createElement('style'); s.id = id; document.head.appendChild(s); } s.textContent = t; };
  const M = (window.M16 = {});

  // ④ 사무실 위 남색 바 → 떠 있는 캡슐
  M.hqBar = () => {
    css('m16bar', `
    .bar{background:none!important;border:0!important;box-shadow:none!important}
    .bar .badge{background:linear-gradient(#fff8e6,#f1dfb6)!important;border:3px solid #3e2414!important;border-radius:22px!important;color:#3e2414!important;box-shadow:0 3px 0 #3e2414,0 5px 8px rgba(0,0,0,.35)!important}
    .bar .led{background:linear-gradient(#fff8e6,#f1dfb6)!important;border:3px solid #3e2414!important;border-radius:20px!important;color:#3e2414!important;text-shadow:none!important;box-shadow:0 3px 0 #3e2414,0 5px 8px rgba(0,0,0,.35)!important}
    .bar .tag{background:#1f2c4a!important;color:#ffd36b!important;border-radius:12px!important;border:2px solid #fff6e2!important}
    .bar .gearbox{border-radius:50%!important;border:3px solid #3e2414!important;background:linear-gradient(#fff8e6,#f1dfb6)!important;box-shadow:0 3px 0 #3e2414!important}`);
    $$('.bar .badge em').forEach((e) => (e.innerHTML = img('e_maehwa', 26, 'vertical-align:-7px')));
  };

  // ① 전국 지도 → 손그림 2.5D 지도 + 엠블럼 + 원정 버스 길
  const CITY = { maehwa: [41.9, 21.1, '서울', 5], beaver: [37.2, 23.5, '인천', 6], owl: [44.5, 28.5, '수원', 4], wolf: [53, 17.5, '춘천', 7], rocket: [46.3, 41.1, '대전', 8], phoenix: [61.9, 48.9, '대구', 1], fox: [39.8, 61.1, '광주', 2], bunny: [60.5, 63.5, '창원', 10], whale: [68.1, 58.9, '부산', 3], tanger: [35.6, 91.1, '제주', 9] };
  const P = (k) => [75 + CITY[k][0] / 100 * 693, CITY[k][1] / 100 * 390];
  M.hqMap = () => {
    $('#mapHost').style.visibility = 'hidden';
    const s = $('#s-map'); $('#m16map')?.remove();
    const d = document.createElement('div'); d.id = 'm16map';
    const [sx, sy] = P('maehwa'), [dx, dy] = P('phoenix');
    d.innerHTML = `<div style="position:absolute;inset:0;background:url(${A}map.jpg) center/auto 100% no-repeat, #3d9aa8"></div>
      <svg style="position:absolute;inset:0" width="844" height="390"><path d="M${sx},${sy + 6} Q${(sx + dx) / 2 + 34},${(sy + dy) / 2 - 6} ${dx},${dy + 4}" fill="none" stroke="#fff6e2" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 11" style="filter:drop-shadow(0 2px 1px rgba(0,0,0,.5))"/></svg>
      <div style="position:absolute;left:${(sx + dx) / 2 + 16}px;top:${(sy + dy) / 2 - 18}px;background:#1f2c4a;color:#ffd36b;font-size:11px;border-radius:9px;padding:3px 8px 1px;border:2px solid #fff6e2;box-shadow:0 2px 0 rgba(0,0,0,.4)">🚌 버스 4시간</div>
      ${Object.entries(CITY).map(([k, [, , c, r]]) => { const [x, y] = P(k), me = k === 'maehwa', sel = k === 'phoenix'; return `<div style="position:absolute;left:${x}px;top:${y}px;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;${sel ? 'filter:drop-shadow(0 0 6px #ffcf3d)' : ''}">
        <div style="display:flex;align-items:center;gap:3px;background:${me ? '#a8343a' : sel ? '#ffd75a' : '#fff8e6'};color:${me ? '#fff' : '#3e2414'};border:2.5px solid #3e2414;border-radius:16px;padding:1px 8px 0 1px;font-size:11px;box-shadow:0 3px 0 #3e2414;white-space:nowrap">${img('e_' + k, me ? 30 : 24)}${me ? '우리' : r + '위'}</div><div style="width:3px;height:8px;background:#3e2414"></div><div style="width:10px;height:5px;border-radius:50%;background:rgba(0,0,0,.35)"></div></div>`; }).join('')}`;
    d.style.cssText = 'position:absolute;inset:0;z-index:1';
    s.insertBefore(d, s.firstChild);
    $('#mapTeam').innerHTML = `<div style="background:#c8452e;color:#fff;padding:6px 12px 4px;display:flex;align-items:center;gap:8px;font-size:17px;text-shadow:0 1px 0 rgba(0,0,0,.3)">${img('e_phoenix', 34, 'vertical-align:0;margin:-4px 0')}대구 피닉스<span style="margin-left:auto;font-size:11px">1위</span></div>
      <div style="padding:8px 12px;font-size:12px;line-height:1.6;color:#3e2414">이번 주 원정 상대예요.<br>투수가 강하고 홈 관중이 뜨거워요.<div style="display:flex;gap:6px;margin-top:6px;align-items:center">${img('i_scout', 26)}<span style="font-size:11px">전력 분석 B · 에이스 S</span></div></div>`;
    $$('#s-map button').forEach((b) => { b.innerHTML = b.innerHTML.replace('🏫', img('r_hs', 18)).replace('🛒', img('i_foodcourt', 18)); });
    const h = $('#s-map .card h4'); if (h) h.innerHTML = h.innerHTML.replace('🌸', img('e_maehwa', 22));
  };

  // ② 홈 이벤트 → 장면 그림 카드 · ⑦ 스폰서 간판 · ⑥ 시설 목록 잘림
  const EV = [['ev1', '불꽃놀이 나이트', '관중 +15%', '3,000만'], ['ev2', '치맥 페스티벌', '굿즈 +45%', '1,200만'], ['ev3', '가족의 날', '팬이 늘어요', '1,500만'], ['ev4', '유니폼 증정', '관중 +20%', '5,000만']];
  M.hqMoney = (pick = 0) => {
    css('m16ev', `#mnyEv{gap:6px!important;padding:6px 8px!important}
      .m16e{position:relative;height:70px;border-radius:10px;background:center/cover;border:3px solid #fff3dc;box-shadow:0 0 0 2px #3e2414,0 4px 0 #3e2414;overflow:hidden}
      .m16e b{position:absolute;left:0;right:0;bottom:0;padding:12px 6px 3px;font-weight:normal;font-size:12px;line-height:1.15;color:#fff;text-shadow:0 1px 2px #000;background:linear-gradient(transparent,rgba(20,12,6,.88))}
      .m16e i{font-style:normal;position:absolute;right:4px;top:4px;background:#fff8e6;color:#a8343a;border-radius:8px;font-size:10px;padding:2px 6px 0;border:1.5px solid #3e2414}
      .m16e.on{box-shadow:0 0 0 3px #ffcf3d,0 0 12px #ffcf3d,0 4px 0 #3e2414}.m16e.on::after{content:'선택';position:absolute;left:4px;top:4px;background:#a8343a;color:#fff;font-size:10px;border-radius:8px;padding:2px 6px 0}
      #mnyFac{max-height:186px;overflow:hidden}
      .m16more{position:absolute;left:0;right:0;bottom:0;height:40px;display:flex;align-items:flex-end;justify-content:center;padding-bottom:5px;background:linear-gradient(transparent,#f6ecd4 60%);border-radius:0 0 12px 12px}
      .m16more span{background:#1f2c4a;color:#f6ecd4;font-size:11px;border-radius:9px;padding:3px 10px 1px}`);
    $('#mnyEv').innerHTML = EV.map(([f, n, d, c], i) => `<div class="m16e${i === pick ? ' on' : ''}" style="background-image:url(${A}${f}.jpg)"><i>${c}</i><b>${n}<br><span style="font-size:10px;color:#ffd36b">${d}</span></b></div>`).join('');
    const sp = $('#mnyEv').nextElementSibling;
    if (sp) sp.innerHTML = `<div style="display:flex;gap:6px;align-items:center;font-size:10px;line-height:1.2"><span style="color:#7a6a4a">스폰서<br>간판</span>${img('s_hanbit', 26, 'vertical-align:0')}<span>600만<br>2년</span>${img('s_daehan', 26, 'vertical-align:0')}<span>900만<br>1년</span><span style="flex:1;text-align:center;color:#7a6a4a;border:2px dashed #cdb588;border-radius:8px;padding:3px 2px">빈 자리</span></div>`;
    const fc = $('#mnyFac').parentElement; if (!fc.querySelector('.m16more')) fc.insertAdjacentHTML('beforeend', '<div class="m16more"><span>▼ 밀어서 더 보기 · 중계 방송사</span></div>');
  };
  M.hqEventOpen = (i = 0) => {
    $('#m16evo')?.remove(); const [f, n, d, c] = EV[i];
    const o = document.createElement('div'); o.id = 'm16evo';
    o.style.cssText = 'position:absolute;inset:0;z-index:40;background:rgba(10,8,6,.6);display:grid;place-items:center';
    o.innerHTML = `<div style="position:relative;width:580px;height:326px;border-radius:16px;background:url(${A}${f}.jpg) center/cover;border:4px solid #fff3dc;box-shadow:0 0 0 3px #3e2414,0 8px 0 #3e2414,0 14px 30px rgba(0,0,0,.6);overflow:hidden">
      <div style="position:absolute;left:0;right:0;top:0;padding:10px 16px 18px;background:linear-gradient(rgba(20,12,6,.8),transparent);color:#fff;font-size:22px;text-shadow:0 2px 2px #000">${n} <span style="font-size:13px;color:#ffd36b">이번 주 홈 경기에서 열어요</span></div>
      <div style="position:absolute;left:0;right:0;bottom:0;padding:24px 16px 12px;background:linear-gradient(transparent,rgba(20,12,6,.9));display:flex;align-items:center;gap:10px;color:#fff">
        <span style="background:#fff8e6;color:#3e2414;border-radius:12px;padding:4px 10px 2px;font-size:13px;border:2px solid #3e2414">${d}</span><span style="background:#fff8e6;color:#a8343a;border-radius:12px;padding:4px 10px 2px;font-size:13px;border:2px solid #3e2414">${c}</span>
        <button class="btn pri" style="margin-left:auto;height:40px">이 이벤트로 열기</button></div></div>`;
    $('#stage').appendChild(o);
  };

  // ⑤ 선수단 라인업 → 나무판 줄 + 날씨 컨디션 아이콘
  M.hqSquad = () => {
    css('m16sq', `#lineup{border-collapse:separate!important;border-spacing:0 3px!important}
      #lineup td{background:linear-gradient(#fbf0d6,#efdcb2)!important;border-bottom:0!important;border-top:1px solid #fff6e0!important}
      #lineup tr td:first-child{border-radius:9px 0 0 9px;background:linear-gradient(#c4474d,#a8343a)!important;color:#fff}#lineup tr td:last-child{border-radius:0 9px 9px 0}
      #lineup tr.us td{background:linear-gradient(#fff2b8,#ffd66b)!important}#lineup tr.us td:first-child{background:linear-gradient(#c4474d,#a8343a)!important}`);
    const W = { '😆': 'c_sun', '🙂': 'c_suncloud', '😐': 'c_cloud', '😣': 'c_rain' };
    $$('#lineup td').forEach((td) => { const t = td.textContent.trim(); if (W[t]) td.innerHTML = img(W[t], 20); });
  };
  // ⑧ 스카우트 지역 → 그림 아이콘
  M.hqScout = () => {
    const R = ['r_hs', 'r_country', 'r_univ', 'r_indie', 'r_latin', 'r_usaus', 'r_japan'];
    $$('#regs .reg').forEach((r, i) => { const s = r.querySelector('span'); if (s) s.innerHTML = img(R[i], 24, 'margin:-3px 2px -3px 0'); const sm = r.querySelector('small'); if (sm) sm.innerHTML = sm.innerHTML.replace('🔭', img('i_scout', 14)); });
  };
  // ⑭ 카드 뒷면 → 화면에 맞춰 조금 줄이기
  M.cardFit = () => css('m16cf', `#cbk .wrap{transform:scale(.84)}`);

  // ── 시설 화면 ──
  const IC = { scoreboard: 'i_scoreboard', foodcourt: 'i_foodcourt', teamstore: 'i_teamstore', cheer: 'i_cheer', bullpen: 'i_bullpen', kidszone: 'i_kidszone', skybox: 'i_skybox', roof: 'i_roof', weight: 'i_weight', cage: 'i_cage', pitchlab: 'i_pitchlab', medical: 'i_medical', agility: 'i_agility', recovery: 'i_recovery', dining: 'i_dining', lounge: 'i_lounge', video: 'i_video', dorm: 'i_dorm', academy: 'i_academy', rehab: 'i_rehab', lights: 'i_lights', scout: 'i_scout', act: 'i_scout', data: 'i_video', mental: 'i_lounge', desk: 'i_scout', shelf: 'i_trophy', window: 'i_video', phone: 'i_phone', field: 'i_cage', pen: 'i_bullpen', track: 'i_agility' };
  const PL = { stadium: 'i_scoreboard', clubhouse: 'i_weight', office: 'i_phone', futures: 'i_academy', camp: 'f_kr' };
  M.placeIcons = () => $$('.plc').forEach((e) => { const m = e.querySelector('em'); if (m && PL[e.dataset.k]) m.innerHTML = img(PL[e.dataset.k], 26, 'vertical-align:0'); });
  const FLAG = { '🇰🇷': 'f_kr', '🇯🇵': 'f_jp', '🇦🇺': 'f_au', '🇺🇸': 'f_us' };
  // ⑩ 깃발 아이콘·캠프 국기 → 그림
  M.stIcons = () => {
    css('m16ic', `.pn .flag .ic img{height:20px;margin:-5px 0 -5px -2px;filter:drop-shadow(0 1px 1px rgba(0,0,0,.4))}`);
    $$('#pins > *').forEach((p) => { const f = IC[p.dataset.k] || 'i_trophy', ic = p.querySelector('.ic'); if (ic) ic.innerHTML = `<img src="${A}${f}.png">`; });
    const walk = (n) => { for (const c of [...n.childNodes]) { if (c.nodeType === 3) { if (/[\u{1F1E6}-\u{1F1FF}]/u.test(c.nodeValue)) { const sp = document.createElement('span'); sp.innerHTML = c.nodeValue.replace(/🇰🇷|🇯🇵|🇦🇺|🇺🇸/g, (m) => img(FLAG[m], 18)); c.replaceWith(sp); } } else if (c.nodeType === 1 && c.tagName !== 'SCRIPT' && c.tagName !== 'STYLE') walk(c); } };
    walk(document.body);
  };
  // ⑪ 깃발 붐빔 → 동그란 아이콘 배지, 반짝이는 하나만 이름
  M.stDeclutter = (keep) => {
    css('m16dc', `.pn .flag{padding:3px!important;border-radius:50%!important;font-size:0!important;width:32px;height:32px;justify-content:center;clip-path:none!important;left:-15px!important;right:auto!important}.pn .flag .gem{display:none}.pn .flag .ic img{height:24px;margin:0}
      .pn.m16k .flag{font-size:12.5px!important;width:auto;height:auto;border-radius:6px!important;padding:3px 12px 2px 5px!important;left:1px!important}.pn .pole{height:14px}`);
    $$('#pins .pn').forEach((p) => p.classList.toggle('m16k', p.dataset.k === keep));
  };
  // ③ 증축 설계도 겹침 → 그림 살짝 작게, 혜택 줄 아래로 공사 줄을 따로
  M.stBp = () => css('m16bp', `.bp{height:338px!important;top:22px!important}.bp .pics{transform:scale(.8);transform-origin:50% 0;margin-bottom:-34px}
      .bp .gets{gap:5px!important;margin-top:6px!important;padding:0 36px!important}.bp .gets .chip{font-size:11.5px!important;height:26px!important}
      .bp .foot{position:static!important;margin:10px 90px 0;padding-top:9px;border-top:2px dashed rgba(255,255,255,.4)}`);
  // ⑫ 시설 판 그림
  const PIC = { scoreboard: 'p_scoreboard', cheer: 'p_cheer', roof: 'p_roof', lights: 'p_lights' };
  M.stSheetPic = (k) => { const p = $('#sheet .fcard .pic'); if (!p || !PIC[k]) return; p.style.backgroundImage = `url(${A}${PIC[k]}.jpg)`; p.style.backgroundSize = 'cover'; p.querySelector('.big')?.remove(); $$('#sheet .chip').forEach((c) => (c.innerHTML = c.innerHTML.replace('📺', img('i_scoreboard', 16)))); };
  // ⑬ 화면 양옆 검은 띠 → 지금 화면 그림을 흐리게 늘려 채우기
  M.sides = (bgSel) => {
    if ($('#blur')) { css('m16sd', `#blur{filter:blur(14px) brightness(.85) saturate(1.15)!important}`); return; }
    const e = bgSel && $(bgSel), src = e ? getComputedStyle(e).backgroundImage : `url(../../assets/office2c/plate.webp)`;
    css('m16sd', `body::before{display:none!important}#stage{z-index:1}`);
    let b = $('#m16side'); if (!b) { b = document.createElement('div'); b.id = 'm16side'; document.body.prepend(b); }
    b.style.cssText = `position:fixed;inset:-40px;z-index:0;background:${src} center/cover;filter:blur(14px) brightness(.85) saturate(1.15)`;
  };

  // ⑮ 경기 시작 → 아래쪽 티켓 카드(점수판은 보이게) · 빈 자막 칸 숨기기
  M.matchStart = () => {
    const st = $('#start'); if (!st) return; st.style.display = 'flex'; st.style.alignItems = 'flex-end'; st.style.paddingBottom = '3cqh'; st.style.background = 'linear-gradient(transparent 30%,rgba(12,18,14,.6))';
    const T = [['t_reg', '정규시즌', '승부처 1~2번'], ['t_open', '개막전', '승부처 3번'], ['t_po', '플레이오프', '밤 경기 · 3번'], ['t_ks', '한국시리즈', '우승을 걸고']];
    st.innerHTML = `<div style="text-align:center"><div style="display:inline-block;font-size:4cqh;color:#1f2c4a;background:#f4e7c9;border:.6cqh solid #a8343a;border-radius:1.6cqh;padding:1.2cqh 4cqh .9cqh;box-shadow:0 .8cqh 0 #6b2a24">어떤 경기 표를 뽑을까요?</div>
      <div style="display:flex;gap:2cqw;justify-content:center;margin-top:3cqh">${T.map(([f, n, d], i) => `<div style="position:relative;width:15cqw;transform:rotate(${[-4, 2, -2, 4][i]}deg)"><img src="${A}${f}.png" style="width:100%;display:block;filter:drop-shadow(0 1cqh 1cqh rgba(0,0,0,.5))"><div style="position:absolute;left:8%;right:8%;bottom:-1cqh;text-align:center;color:#fff;font-size:3.4cqh;line-height:1.15;text-shadow:0 1px 2px #000,0 0 6px #000">${n}<br><span style="font-size:2.3cqh;color:#ffd36b">${d}</span></div></div>`).join('')}</div></div>`;
    const sub = $('#sub'); if (sub && !$('#say')?.textContent.trim()) sub.style.display = 'none';
  };
  // ⑯ 계약실 잠긴 카드 → 자물쇠 명판
  M.newsLock = () => css('m16nl', `.ch.lock{filter:none!important}.ch.lock .im{filter:grayscale(.6) brightness(.75)}.ch.lock .im::after{content:''!important;background:url(${A}i_lock.png) center/36px no-repeat,rgba(0,0,0,.25)!important}
      .ch.lock .st{background:linear-gradient(#8a6a3a,#6a4c24)!important;color:#ffe9b0!important;border:2px solid #3e2414;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 2px 0 #3e2414}
      .ch.lock .st::before{content:'';display:inline-block;width:14px;height:14px;margin-right:4px;vertical-align:-2px;background:url(${A}i_lock.png) center/contain no-repeat}`);
})();
