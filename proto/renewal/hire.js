// 선임 — 이어 하는 게임(rn.js)에서만 켜져요. 그림 방(2.5D) 안에 면접 온 사람이 서 있고, 이름표를 누르면 아래 판에서 계약해요.
//   프런트 사무실: 타격·투수·수비코치, 트레이너, 2군 감독 (책상 깃발 '우리 코치진'에서 지금 코치·해고)
//   구단 사무실:   감독 면접 (오고 싶어 하는 정도·조건·계약금), 감독이 있으면 감독 이름표 → 능력·관계·해임
//   스카우트 면담실: 스카우트 팀장 뽑기 + 지역 파견
// 효과는 본 게임 엔진 그대로: 코치 능력 → 그 분야 성장 속도, 감독 육성 → 1군 성장, 전술 → 작전, 리더십 → 선수 기분,
// 트레이너 → 부상·회복, 스카우트 팀장 → 잠재력이 보이는 정확도.
// 호출: stadium.html (저장이 있을 때) install(PLACES, RN, X)
import { STAFF_LOOKS, C } from './stadium.js';

const COACHES = ['hitCoach', 'pitchCoach', 'fieldCoach', 'trainer', 'futuresMgr'];
const EFFECT = {
  manager: '육성은 1군 성장, 전술은 작전 성공, 리더십은 선수 기분, 마운드 운용은 투수 교체에 그대로 들어가요',
  hitCoach: '타자들의 컨택·파워·선구안이 크는 속도가 이 코치 능력만큼 빨라져요',
  pitchCoach: '투수들의 구위·제구·변화구·체력이 크는 속도가 빨라져요',
  fieldCoach: '수비·주루·송구가 크는 속도가 빨라져요',
  trainer: '부상이 덜 나고, 다친 선수가 빨리 돌아와요',
  futuresMgr: '2군 유망주가 크는 속도와 기분이 좋아져요',
  headScout: '드래프트·외국인·FA 후보의 잠재력이 더 정확하게 보여요',
};
const MAIN = { manager: 'develop', hitCoach: 'contact', pitchCoach: 'control', fieldCoach: 'fielding', trainer: 'prevention', futuresMgr: 'develop', headScout: 'highschool' };
// 엔진 계산과 같은 식: 성장 배율 1 + (능력-50)/220, 코치가 없으면 능력 40으로 쳐요 / 부상 1 - (능력-50)/250
const grow = (v) => Math.round(((1 + (v - 50) / 220) / (1 + (40 - 50) / 220) - 1) * 100);
const injCut = (v) => Math.round((1 - (1 - (v - 50) / 250) / (1 - (40 - 50) / 250)) * 100);
const effNum = (role, s) => {
  const v = s.stats?.[MAIN[role]] ?? 50;
  if (role === 'trainer') return `부상 ${injCut(v)}% 줄어요`;
  if (role === 'headScout') return `잠재력 정확도 ${v >= 70 ? '높음' : v >= 55 ? '보통' : '낮음'}`;
  const g = grow(v); return `성장 속도 ${g >= 0 ? '+' : ''}${g}%`;
};
const gr = (g) => `<span class="gr g${g}">${g}</span>`;
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };

export function install(PLACES, R, X) {
  const fmt = X.fmt;
  const st = { role: null, i: 0, mi: 0, si: 0 };
  const firstNeed = () => R.staffNeed().find((r) => r !== 'manager') || COACHES.find((r) => !R.staffOf(r)) || 'hitCoach';
  const chips = (stats) => stats.map((x) => `<span class="chip"${x.spec ? ' style="border-color:#c99a2a"' : ''}>${x.spec ? '★' : ''}${x.ko} ${x.v}</span>`).join('');
  const needLine = () => { const n = R.staffNeed(); return n.length ? `개막 전까지 <b>${n.map(R.roleKo).join('·')}</b>${jo(R.roleKo(n.at(-1)), '을', '를')} 더 뽑아야 해요.` : '이제 개막에 필요한 사람은 다 모였어요. 사무실 홈에서 <b>스프링캠프</b>로 출발해요!'; };
  const done = (r, x, y) => { st.role = null; st.i = 0; X.refresh(); X.confetti(); X.play('applause', 0.5); X.close(); X.bubble(x, y - 52, '계약!'); X.tip(`${r.msg} ${needLine()}`); };
  const pic = (role) => (role === 'manager' ? 'cond' : role === 'trainer' ? 'clerk' : role === 'headScout' ? 'scout' : 'pcoach');

  // 후보 한 사람 판
  function candSheet(role, c, x, y, onNext) {
    const mgr = role === 'manager';
    const talk = mgr
      ? `<b>${c.name}</b> 후보예요(${c.age}세). ${c.voiceKo || ''} 성격이에요. ${c.condsKo?.length ? `조건은 <b>${c.condsKo.join(', ')}</b>. ` : ''}우리 구단에 오고 싶은 마음은 <b>${c.willKo}</b>이에요.`
      : `<b>${c.name}</b> ${R.roleKo(role)} 후보예요(${c.age}세). ${c.bg ? c.bg + '. ' : ''}${EFFECT[role]}.`;
    const cost = mgr ? `계약금 ${fmt(c.sign)} · 연봉 ${fmt(c.yearly)}` : `계약금 ${fmt(c.sign)} · 주급 ${fmt(c.weekly)}${c.pen ? ` (위약금 ${fmt(c.pen)} 포함)` : ''}`;
    X.sheet('hire', x, y, talk, `<div class="pic" style="background-image:url(../../assets/ui/ch/${pic(role)}.webp);background-size:150%;background-position:50% 18%"><span class="lvtag">${R.roleKo(role)}</span></div>
      <h3 class="ol">${gr(c.grade)}${c.name} <span style="font-size:12px;color:#7a6a4a">${c.age}세${c.nat && c.nat !== 'KR' ? ' · 외국인' : ''}</span></h3>
      <div class="row">${chips(c.stats)}</div>
      <div class="row"><span class="chip" style="border-color:#2f7d3a;color:#2f7d3a">${effNum(role, c)}</span><span class="chip"><span class="i coin"></span>${cost}</span>${mgr ? `<span class="chip" style="color:${c.willTone === 'good' ? '#2f7d3a' : c.willTone === 'bad' ? '#a8343a' : '#b07a10'}">${c.willKo}</span>` : ''}</div>
      <div class="row b"><button class="cb ${R.me().cash >= c.sign ? '' : 'no'}" id="hr_ok">${mgr ? '감독 제안' : '계약하기'}</button>${mgr && c.counter ? '<button class="cb" id="hr_up">연봉 25% 더 주고 제안</button>' : ''}<button class="cb or" id="hr_next">다른 후보</button></div>`);
    X.$('sheet').querySelector('.fcard').style.height = '158px';
    const offer = (raise) => {
      const r = R.hire(role, c.id, { raise });
      if (r.ok) { done(r, x, y); X.repaint(); return; }
      if (r.counter) { c.counter = true; candSheet(role, c, x, y, onNext); X.tip(r.msg); return; }
      X.tip(r.msg); X.bubble(x, y - 52, r.refused ? '거절했어요' : '돈이 모자라요'); if (r.refused) { X.close(); X.repaint(); }
    };
    X.$('hr_ok').onclick = () => offer(false);
    if (X.$('hr_up')) X.$('hr_up').onclick = () => offer(true);
    X.$('hr_next').onclick = () => { X.close(); onNext(); };
  }
  // 지금 있는 사람 판 (해고·해임)
  function nowSheet(role, x, y) {
    const b = R.staffBoard().find((z) => z.role === role), s = b && b.s; if (!s) return;
    X.sheet('hire', x, y, role === 'manager' ? `우리 감독 <b>${s.name}</b>이에요. 구단과의 관계 <b>${Math.round(s.rel ?? 55)}</b>, 계약 ${s.years}년 남았어요. ${EFFECT.manager}.` : `우리 ${R.roleKo(role)} <b>${s.name}</b>이에요. 계약 ${s.years}년 남았어요. ${EFFECT[role]}.`,
      `<div class="pic" style="background-image:url(../../assets/ui/ch/${pic(role)}.webp);background-size:150%;background-position:50% 18%"><span class="lvtag">${R.roleKo(role)}</span></div>
      <h3 class="ol">${gr(s.grade)}${s.name} <span style="font-size:12px;color:#7a6a4a">${s.age}세</span></h3>
      <div class="row">${chips(b.stats)}</div>
      <div class="row"><span class="chip" style="border-color:#2f7d3a;color:#2f7d3a">${effNum(role, s)}</span><span class="chip"><span class="i coin"></span>주급 ${fmt(b.weekly)}</span></div>
      <div class="row b"><button class="cb or" id="hr_fire">${role === 'manager' ? '해임하기' : '내보내기'}</button></div>`);
    X.$('sheet').querySelector('.fcard').style.height = '150px';
    X.$('hr_fire').onclick = () => {
      const bt = X.$('hr_fire');
      if (!bt.dataset.sure) { bt.dataset.sure = 1; bt.textContent = '한 번 더 누르면 내보내요 (위약금 있어요)'; return; }
      const p = R.fire(role); X.refresh(); X.close(); X.repaint(); X.tip(`${s.name}${jo(s.name, '과', '와')} 헤어졌어요${p ? `. 위약금 ${fmt(p)}이 나갔어요` : ''}. ${R.NEED_ROLES.includes(role) ? '개막 전까지 새로 뽑아야 해요!' : ''}`);
    };
  }
  // 우리 코치진 한눈에
  function boardSheet(x, y) {
    const rows = R.staffBoard();
    X.sheet('hire', x, y, `우리 코치진이에요. <b>감독·타격코치·투수코치</b>는 꼭 있어야 개막해요. 빈 자리가 있으면 그 분야 선수가 느리게 커요. 이름을 누르면 자세히 봐요.`,
      `<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;font-size:12.5px;line-height:1.35;margin-top:2px">${rows.map((b) => `<div data-r="${b.role}" style="cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${b.s ? gr(b.grade) : '<span class="gr" style="background:#bbb">-</span>'}<b>${b.ko}</b> ${b.s ? b.s.name : `<span style="color:${b.need ? '#a8343a' : '#8a7a5a'}">${b.need ? '꼭 뽑아야 해요' : '비어 있어요'}</span>`}</div>`).join('')}</div>
      <div class="row b" style="margin-top:6px"><span class="chip"><span class="i coin"></span>코치진 주급 ${fmt(rows.reduce((a, b) => a + b.weekly, 0))}</span></div>`);
    X.$('sheet').querySelector('.fcard').style.height = '150px';
    X.$('sheet').querySelectorAll('[data-r]').forEach((el) => (el.onclick = () => {
      const r = el.dataset.r;
      if (R.staffOf(r)) { nowSheet(r, x, y); return; }
      if (r === 'manager') { X.go('./stadium.html?k=office'); return; }
      if (r === 'headScout') { X.go('./stadium.html?k=office&room=scout'); return; }
      st.role = r; st.i = 0; X.close(); X.repaint(); X.tip(`${R.roleKo(r)} 후보 두 사람을 불렀어요. 이름표를 눌러 보세요.`);
    }));
  }

  // ── 프런트 사무실: 코치 면접 ──
  const F = PLACES.front, fPaint = F.paint;
  F.cast = ((c0) => (lv) => c0(lv).map((x) => (x.say === 'cd' ? { ...x, at: [x.at[0] < 50 ? 45 : 67, 77] } : x.say === 'gm' ? { ...x, at: [24, 78] } : x)))(F.cast);   // 면접 온 두 사람은 말풍선 위로 얼굴이 보이게
  F.infoPins = Object.fromEntries([1, 2, 3, 4, 5].map((lv) => [lv, { gm: [20, lv === 5 ? 58 : 60] }]));
  F.info = { gm: { ico: '📋', name: ['우리 코치진'], open: boardSheet } };
  F.paint = (c) => {
    const role = (st.role ||= firstNeed()), L = R.staffCands(role); if (!L.length) return fPaint(c);
    const a = L[st.i % L.length], b = L[(st.i + 1) % L.length];
    const H = X.heads('cd'), tg = (h, p, k, hot) => (h ? X.tapPx(h[0], h[1], `${gr(p.grade)}${p.name} · ${fmt(p.sign)}<br><small>${effNum(role, p)}</small><span class="go">${R.roleKo(role)} 면접</span>`, 'tag2' + (hot ? ' hot' : ''), k) : '');
    return tg(H[0], a, 'a', R.NEED_ROLES.includes(role) && !R.staffOf(role)) + (b && b !== a ? tg(H[1], b, 'b') : '')
      + X.tapAt(c, 50, 30, `면접 분야 <b>${R.roleKo(role)}</b> ▸<br><small>눌러서 다른 분야</small>`, 'tag2', 'role');
  };
  F.tap = (k, c) => {
    const role = st.role || firstNeed(), L = R.staffCands(role);
    if (k === 'role') { const i = COACHES.indexOf(role); st.role = COACHES[(i + 1) % COACHES.length]; st.i = 0; X.repaint(); return [`이번엔 <b>${R.roleKo(st.role)}</b> 후보를 불렀어요. ${EFFECT[st.role]}.`, R.roleKo(st.role)]; }
    const p = L[(st.i + (k === 'b' ? 1 : 0)) % L.length]; if (!p) return null;
    const h = X.heads('cd')[k === 'b' ? 1 : 0] || c.at(50, 60), x = h[0], y = h[1] + 20;
    candSheet(role, p, x, y, () => { st.i = (st.i + 2) % Math.max(1, L.length); X.repaint(); X.tip('다른 후보를 불렀어요.'); });
    return null;
  };
  const fTips = () => { const n = R.staffNeed().filter((r) => r !== 'manager'); return n.length ? `개막 전까지 <b>${n.map(R.roleKo).join('·')}</b>는 꼭 뽑아야 해요. 면접 온 사람 이름표를 눌러 보세요.` : '코치가 좋을수록 그 분야 선수가 빨리 커요. 위 <b>면접 분야</b>를 눌러 다른 코치도 뽑을 수 있어요.'; };
  F.tips = new Proxy({}, { get: () => [fTips()] });

  // ── 구단 사무실: 감독 면접 ──
  const O = PLACES.office, oCast = O.cast;
  const MGR_AT = [[46, 77], [67, 77]];   // 아래 말풍선에 얼굴이 가리지 않게 조금 뒤쪽에
  O.cast = (lv) => {
    const base = oCast(lv).filter((x) => x.act !== 'talk');
    const m = R.staffOf('manager');
    if (m) return [...base, { act: 'boss', at: [67, 77], fixed: 1, look: { ...STAFF_LOOKS.pl1, cap: C.navy, shirt: C.navy }, yaw: -0.3, say: 'mgr' }];
    return [...base, { act: 'talk', at: MGR_AT[0], fixed: 1, look: { hat: 'hair', shirt: C.navy, shoe: C.black, hand: C.skin }, yaw: 0.4, say: 'cand' }, { act: 'talk', at: MGR_AT[1], fixed: 1, look: { hat: 'hair', hairC: 0x6a6a6a, shirt: 0x3a3a3a, shoe: C.black }, yaw: -0.4, say: 'cand' }];
  };
  O.lines = { ...O.lines, cand: ['감독 면접 보러 왔습니다!', '이 팀, 제가 키워 보겠습니다'], mgr: ['이번 주 선발은 제가 정했습니다', '선수들 분위기 좋습니다'] };
  O.paint = (c) => {
    const m = R.staffOf('manager');
    if (m) { const h = X.heads('mgr')[0]; return h ? X.tapPx(h[0], h[1], `${gr(m.grade)}감독 ${m.name}<br><small>관계 ${Math.round(m.rel ?? 55)}</small>`, 'tag2', 'now') : ''; }
    const L = R.staffCands('manager').filter((x) => !x.refused); if (!L.length) return '';
    const a = L[st.mi % L.length], b = L[(st.mi + 1) % L.length];
    const H = X.heads('cand'), tg = (h, p, k) => (h ? X.tapPx(h[0], h[1], `${gr(p.grade)}${p.name} · ${p.age}세<br><small>${p.willKo} · 계약금 ${fmt(p.sign)}</small><span class="go">감독 면접</span>`, 'tag2' + (k === 'a' ? ' hot' : ''), k) : '');
    return tg(H[0], a, 'a') + (b && b !== a ? tg(H[1], b, 'b') : '');
  };
  O.tap = (k, c) => {
    if (k === 'now') { const h = X.heads('mgr')[0] || c.at(63, 60); nowSheet('manager', h[0], h[1] + 20); return null; }
    const L = R.staffCands('manager').filter((x) => !x.refused), p = L[(st.mi + (k === 'b' ? 1 : 0)) % L.length]; if (!p) return null;
    const h = X.heads('cand')[k === 'b' ? 1 : 0] || c.at(50, 60), x = h[0], y = h[1] + 20;
    candSheet('manager', p, x, y, () => { st.mi = (st.mi + 2) % Math.max(1, L.length); X.repaint(); X.tip('다른 감독 후보를 모셨어요.'); });
    return null;
  };
  const oTips = O.tips;
  O.tips = new Proxy(oTips, { get: (t, k) => (R.staffOf('manager') ? t[k] : ['구단주님, <b>감독</b>을 먼저 모셔야 해요. 감독 없이는 개막을 못 해요. 면접 온 두 분 이름표를 눌러 보세요.']) });

  // ── 스카우트 면담실: 스카우트 팀장 + 지역 파견 ──
  const SR = O.rooms?.scout;
  if (SR) {
    const sPaint = SR.paint;
    SR.paint = (c) => {
      const h = R.staffOf('headScout'), si = R.scoutInfo(), reg = si.regions.find((r) => r.k === si.assign[0]) || si.regions[0];
      let s = sPaint ? sPaint(c) : '';
      if (h) s += X.tapAt(c, 24, 40, `${gr(h.grade)}스카우트 팀장 ${h.name}`, 'tag2', 'now');
      else { const L = R.staffCands('headScout'), p = L[st.si % L.length]; if (p) s += X.tapAt(c, 24, 40, `${gr(p.grade)}${p.name} · ${fmt(p.sign)}<br><small>${effNum('headScout', p)}</small><span class="go">팀장 면접</span>`, 'tag2 hot', 'cand'); }
      s += X.tapAt(c, 78, 42, `파견 지역 <b>${reg.ko}</b> ▸<br><small>${si.slots}명 파견 · 리포트 ${Math.round(si.pts[reg.k] || 0)}</small>`, 'tag2', 'reg');
      return s;
    };
    SR.tap = (k, c) => {
      if (k === 'now') { const [x, y] = c.at(24, 46); nowSheet('headScout', x, y); return null; }
      if (k === 'cand') { const L = R.staffCands('headScout'), p = L[st.si % L.length]; const [x, y] = c.at(24, 46); candSheet('headScout', p, x, y, () => { st.si++; X.repaint(); }); return null; }
      if (k === 'reg') { const si = R.scoutInfo(), i = si.regions.findIndex((r) => r.k === si.assign[0]), n = si.regions[(i + 1) % si.regions.length]; R.setRegion(0, n.k); X.repaint(); return [`스카우트를 <b>${n.ko}</b>(${n.desc})로 보냈어요. 리포트가 쌓일수록 그 지역 선수의 잠재력이 정확하게 보여요.`, n.ko]; }
      return null;
    };
  }
}
