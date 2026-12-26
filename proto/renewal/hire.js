// 선임 — 이어 하는 게임(rn.js)에서만 켜져요. 그림 방(2.5D) 안에 면접 온 사람이 서 있고, 이름표를 누르면 아래 판에서 계약해요.
//   프런트 사무실: 타격·투수·수비코치, 트레이너, 2군 감독 (책상 깃발 '우리 코치진'에서 지금 코치·해고)
//   구단 사무실:   감독 면접 (오고 싶어 하는 정도·조건·계약금), 감독이 있으면 감독 이름표 → 능력·관계·해임
//   스카우트 면담실: 스카우트 팀장 뽑기 + 지역 파견
// 효과는 본 게임 엔진 그대로: 코치 능력 → 그 분야 성장 속도, 감독 육성 → 1군 성장, 전술 → 작전, 리더십 → 선수 기분,
// 트레이너 → 부상·회복, 스카우트 팀장 → 잠재력이 보이는 정확도.
// 호출: stadium.html (저장이 있을 때) install(PLACES, RN, X)
import { STAFF_LOOKS, C, headShot, bodyShot } from './stadium.js';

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
// 엔진 계산과 같은 식(js/engine/club.js): 성장 배율 1 + (능력-50)/150, 코치가 없으면 능력 40으로 쳐요 / 부상 1 - (능력-50)/180
const grow = (v) => Math.round((Math.max(0.75, 1 + (v - 50) / 150) / (1 + (40 - 50) / 150) - 1) * 100);
const injCut = (v) => Math.round((1 - (1 - (v - 50) / 180) / (1 - (40 - 50) / 180)) * 100);
// 능력값: 엔진 계산처럼 그 분야 대표 능력 (후보 목록은 stats 가 [{k,v}] 배열, 지금 코치는 {k:v})
const AVG = ['hitCoach', 'pitchCoach', 'fieldCoach'];   // 분야 코치는 맡은 능력마다 따로 들어가서, 평균으로 보여 줘요
const mainV = (role, s) => {
  const st = s.stats, arr = Array.isArray(st) ? st : Object.entries(st || {}).map(([k, v]) => ({ k, v }));
  if (AVG.includes(role)) return arr.length ? arr.reduce((t, x) => t + x.v, 0) / arr.length : 40;
  const a = arr.find((x) => x.k === MAIN[role]); return a ? a.v : 50;
};
// 특기: 그 코치가 제일 잘 가르치는 능력 (엔진은 능력마다 따로 계산해서, 파워 특기 코치면 파워가 특히 빨리 커요)
const SPEC_KO = { contact: '컨택', power: '파워', eye: '선구안', velo: '구위', control: '제구', breaking: '변화구', stamina: '체력', fielding: '수비', speed: '주루', arm: '송구', tactics: '작전', develop: '육성', leadership: '리더십', pitching: '마운드 운용', prevention: '부상 예방', recovery: '재활' };
const specOf = (role, s) => {
  const st = s.stats, arr = (Array.isArray(st) ? st : Object.entries(st || {}).map(([k, v]) => ({ k, v }))).filter((x) => SPEC_KO[x.k]);
  if (arr.length < 2 || !['manager', 'hitCoach', 'pitchCoach', 'fieldCoach', 'trainer'].includes(role)) return '';
  const top = arr.slice().sort((a, b) => b.v - a.v)[0], low = arr.slice().sort((a, b) => a.v - b.v)[0];
  return `<span class="chip" style="border-color:#2c6aa0;color:#2c6aa0">특기 ${SPEC_KO[top.k]}${top.v - low.v >= 12 && SPEC_KO[low.k] ? ` · 약한 곳 ${SPEC_KO[low.k]}` : ''}</span>`;
};
const effNum = (role, s) => {
  const v = mainV(role, s);
  if (role === 'trainer') return `부상 ${injCut(v)}% 줄어요`;
  if (role === 'headScout') return `잠재력 정확도 ${v >= 70 ? '높음' : v >= 55 ? '보통' : '낮음'}`;
  const g = grow(v); return `성장 속도 ${g >= 0 ? '+' : ''}${g}%`;
};
export const faceOf = (name, role) => headShot(name, role === 'manager' ? { cap: C.navy, shirt: C.navy } : { hat: 'hair', male: 1, shirt: role === 'headScout' ? 0x3a3f55 : role === 'trainer' ? 0xe9e4d6 : C.navy });   // 감독은 모자, 코치·직원은 머리 모양이 보이게
const gr = (g) => `<span class="gr g${g}">${g}</span>`;
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };

export function install(PLACES, R, X) {
  const fmt = X.fmt;
  const st = { role: null, i: 0, mi: 0, si: 0 };
  { const q = new URLSearchParams(location.search).get('role'); if (q && COACHES.includes(q)) st.role = q; }   // 비서·감독이 '○○ 코치 뽑으러 가요'로 보낼 때
  const firstNeed = () => R.staffNeed().find((r) => r !== 'manager') || COACHES.find((r) => !R.staffOf(r)) || 'hitCoach';   // 비어 있는 분야부터 면접
  const chips = (stats) => stats.map((x) => `<span class="chip"${x.spec ? ' style="border-color:#c99a2a"' : ''}>${x.spec ? '★' : ''}${x.ko} ${x.v}</span>`).join('');
  const needLine = () => { const n = R.staffNeed(); return n.length ? `개막 전까지 <b>${n.map(R.roleKo).join('·')}</b>${jo(R.roleKo(n.at(-1)), '을', '를')} 더 뽑아야 해요.` : '이제 개막에 필요한 사람은 다 모였어요. 사무실 홈에서 <b>스프링캠프</b>로 출발해요!'; };
  const cer = (o) => import('./ceremony.js?v=2').then((m) => m.ceremony({ play: X.play, ...o })).catch(() => {});   // 계약 뒤 악수·기념사진 장면
  const done = (r, x, y) => { st.role = null; st.i = 0; X.refresh(); X.confetti(); X.play('applause', 0.5); X.close(); X.bubble(x, y - 52, '계약!'); X.tip(`${r.msg} ${needLine()}`); };
  const picCss = (name, role) => { const f = faceOf(name, role); return f ? `background-image:url(${f});background-size:118%;background-position:50% 30%` : `background-image:url(../../assets/ui/ch/${pic(role)}.webp);background-size:150%;background-position:50% 18%`; };
  const pic = (role) => (role === 'manager' ? 'cond' : role === 'trainer' ? 'clerk' : role === 'headScout' ? 'scout' : 'pcoach');

  const swCss = () => { if (!document.getElementById('swcss')) { const t = document.createElement('style'); t.id = 'swcss'; t.textContent = `.swm{display:flex;align-items:center;gap:7px;margin-top:6px;background:#fff6dc;border:2px solid #c9a46a;border-radius:10px;padding:3px 8px;font-size:12.5px;line-height:1.3;color:#3e2414}.swm i{flex:none;width:32px;height:32px;border-radius:50%;background:#e9cc90 center/118% no-repeat;background-position:50% 30%;border:2px solid #8a5a2c}.swm em{font-style:normal;color:#7a5a3a;font-size:11px}.swm .gr{width:15px;height:15px;font-size:9.5px}.swm.v1{border-color:#2f7d3a;background:#eaf6df}.swm.v-1{border-color:#c0392b;background:#ffe9e0}.fcard.swc .row .chip{height:24px;font-size:11.5px}.fcard.swc .row{gap:4px;margin-top:4px}.fcard.swc h3{font-size:16px}.swr .chip.bad{border-color:#c0392b;color:#c0392b}.swr .chip.warn{border-color:#b07a10;color:#8a5a10}.swr .chip.good{border-color:#2f7d3a;color:#2f7d3a}`; document.head.appendChild(t); } };
  // 후보 한 사람 판
  function candSheet(role, c, x, y, onNext) {
    const mgr = role === 'manager';
    const sw = mgr ? null : R.coachSwap(role, c.id), curS = sw ? R.staffOf(role) : null;
    const cost = mgr ? `계약금 ${fmt(c.sign)} · 연봉 ${fmt(c.yearly)}` : sw ? `계약금 ${fmt(sw.sign)} + 위약금 ${fmt(sw.pen)}` : `계약금 ${fmt(c.sign)} · 주급 ${fmt(c.weekly)}`;
    const need = mgr ? c.sign : sw ? sw.total : c.sign, cash = Math.round(R.me().cash), short = Math.max(0, need - cash);
    const shortLine = short ? ` 계약하려면 <b>${fmt(need)}</b>이 필요한데 지금 돈은 <b>${fmt(cash)}</b>이라 <b>${fmt(short)}</b> 모자라요.` : '';
    const talk = (mgr
      ? `<b>${c.name}</b> 후보예요(${c.age}세). ${c.voiceKo || ''} 성격이에요. ${c.condsKo?.length ? `조건은 <b>${c.condsKo.join(', ')}</b>. ` : ''}우리 구단에 오고 싶은 마음은 <b>${c.willKo}</b>이에요.`
      : sw ? `지금 ${R.roleKo(role)} <b>${sw.cur.name}</b>(${sw.cur.grade}급, 계약 ${sw.cur.years}년 남음)이 있어요. <b>${c.name}</b>${jo(c.name, '을', '를')} 뽑으면 ${sw.cur.name} 코치는 나가고 <b>위약금 ${fmt(sw.pen)}</b>이 나가요.`
      : `<b>${c.name}</b> ${R.roleKo(role)} 후보예요(${c.age}세). ${c.bg ? c.bg + '. ' : ''}${EFFECT[role]}.`) + shortLine;
    X.sheet('hire', x, y, talk, `<div class="pic" style="${picCss(c.name, role)}"><span class="lvtag">${R.roleKo(role)}</span></div>
      <h3 class="ol">${gr(c.grade)}${c.name} <span style="font-size:12px;color:#7a6a4a">${c.age}세${c.nat && c.nat !== 'KR' ? ' · 외국인' : ''}</span></h3>
      <div class="row">${chips(c.stats)}</div>
      <div class="row"><span class="chip" style="border-color:#2f7d3a;color:#2f7d3a">${effNum(role, c)}</span>${specOf(role, c)}<span class="chip"><span class="i coin"></span>${cost}</span>${mgr ? `<span class="chip" style="color:${c.willTone === 'good' ? '#2f7d3a' : c.willTone === 'bad' ? '#a8343a' : '#b07a10'}">${c.willKo}</span>` : ''}</div>
      ${sw ? `<div class="row"><span class="chip" style="border-color:#7a6a4a;color:#5a4a3a">지금 ${gr(sw.cur.grade)}${sw.cur.name} ${effNum(role, curS).replace('성장 속도 ', '')} → 바꾸면 ${effNum(role, c).replace('성장 속도 ', '')}</span></div>
        ${sw.mgr ? `<div class="swm v${sw.mgr.verdict}"><i style="background-image:url(${faceOf(sw.mgr.name, 'manager')})"></i><span><em>감독 ${sw.mgr.name} ${gr(sw.mgr.grade)}</em> ${sw.mgr.say}</span></div>` : '<div class="swm"><span><em>감독 자리 비어 있음</em> 코치 교체를 같이 판단해 줄 감독이 없어요.</span></div>'}
        <div class="row swr"><span class="chip ${short ? 'bad' : ''}">돈 · ${short ? `${fmt(short)} 모자라요` : `계약 뒤 ${fmt(sw.after)} 남아요`}</span>${sw.fans.length ? `<span class="chip warn">분위기 · 따르던 선수 ${sw.fans.length}명 2주 시무룩</span>` : ''}${sw.mgr && sw.mgr.verdict ? `<span class="chip ${sw.mgr.verdict < 0 ? 'bad' : 'good'}">감독 관계 · ${sw.mgr.verdict < 0 ? (sw.mgr.power ? '반대라 많이 서운' : '반대라 서운') : '찬성이라 좋아짐'}</span>` : ''}</div>` : ''}
      <div class="row b"><button class="cb ${short ? 'no' : ''}" id="hr_ok">${short ? '돈이 모자라요' : mgr ? '감독 제안' : sw ? '바꾸기' : '계약하기'}</button>${mgr && c.counter ? '<button class="cb" id="hr_up">연봉 25% 더 주고 제안</button>' : ''}<button class="cb or" id="hr_next">다른 후보</button></div>`);
    X.$('sheet').querySelector('.fcard').style.height = '158px'; if (sw) X.$('sheet').querySelector('.fcard').classList.add('swc');
    swCss();
    const offer = (raise) => {
      if (short) { const t = X.$('sheet').querySelector('.talk'); if (t) t.innerHTML = `<span class="nm">비서</span>지금 돈으로는 계약할 수 없어요.${shortLine} 경영실에서 스폰서 계약을 맺거나 다른 후보를 보세요.${sw ? ' 지금 코치를 그대로 두는 것도 방법이에요.' : ''}`; X.bubble(x, y - 52, '돈이 모자라요'); return; }
      const r = R.hire(role, c.id, { raise });
      if (r.ok) { done(r, x, y); cer({ kind: role, big: mgr, title: mgr ? '감독 취임' : `${R.roleKo ? R.roleKo(role) : '코치'} 계약`, sub: c.name, who: { role: mgr ? 'manager' : 'coach', name: c.name } }); if (r.swap) X.tip(`${r.msg} ${r.swap.mgr < 0 ? '감독이 반대했던 교체라 조금 서운해해요. ' : r.swap.mgr > 0 ? '감독도 반기는 교체예요. ' : ''}${r.swap.fans ? `전 코치를 따르던 선수 ${r.swap.fans}명은 2주쯤 기분이 가라앉아요.` : ''}`); X.repaint(); return; }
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
    const fr = R.fireRisk(role), mg = role === 'manager', neg = fr.after < 0;
    const riskTalk = mg ? ` 해임하면 <b>위약금 ${fmt(fr.pen)}</b>이 나가고, 1군 선수들 사기가 조금 떨어져요.${fr.live ? ' 시즌 중이라 새 감독을 뽑을 때까지 수석코치가 감독대행을 맡아요.' : ''}`
      : ` 내보내면 <b>위약금 ${fmt(fr.pen)}</b>이 나가요.${fr.need ? ' 꼭 있어야 하는 자리라 새로 뽑아야 해요.' : ''}`;
    X.sheet('hire', x, y, (mg ? `우리 감독 <b>${s.name}</b>${jo(s.name, '이에요', '예요')}. 구단과의 관계 <b>${Math.round(s.rel ?? 55)}</b>, 계약 ${s.years}년 남았어요.` : `우리 ${R.roleKo(role)} <b>${s.name}</b>${jo(s.name, '이에요', '예요')}. 계약 ${s.years}년 남았어요. ${EFFECT[role]}.`) + riskTalk + (neg ? ` 지금 돈은 <b>${fmt(fr.cash)}</b>이라 내보내면 <b>${fmt(-fr.after)}</b> 빚이 생겨요.` : ''),
      `<div class="pic" style="${picCss(s.name, role)}"><span class="lvtag">${R.roleKo(role)}</span></div>
      <h3 class="ol">${gr(s.grade)}${s.name} <span style="font-size:12px;color:#7a6a4a">${s.age}세</span></h3>
      <div class="row">${chips(b.stats)}</div>
      <div class="row"><span class="chip" style="border-color:#2f7d3a;color:#2f7d3a">${effNum(role, s)}</span>${specOf(role, s)}<span class="chip"><span class="i coin"></span>주급 ${fmt(b.weekly)}</span></div>
      ${!mg ? (fr.mgr ? `<div class="swm v${fr.mgr.verdict}"><i style="background-image:url(${faceOf(fr.mgr.name, 'manager')})"></i><span><em>감독 ${fr.mgr.name} ${gr(fr.mgr.grade)}</em> ${fr.mgr.say}</span></div>` : '<div class="swm"><span><em>감독 자리 비어 있음</em> 같이 판단해 줄 감독이 없어요.</span></div>') : ''}
      <div class="row swr"><span class="chip ${neg ? 'bad' : 'warn'}">돈 · 위약금 ${fmt(fr.pen)}${neg ? ', 빚 생겨요' : `, ${fmt(fr.after)} 남아요`}</span>${mg ? `<span class="chip warn">분위기 · 1군 사기 −${fr.morale}</span>${fr.rep ? '<span class="chip bad">평판 · 다음 감독 구하기 조금 어려워요</span>' : ''}` : `${fr.fans.length ? `<span class="chip warn">분위기 · 따르던 선수 ${fr.fans.length}명 2주 시무룩</span>` : ''}${fr.mgr && fr.mgr.verdict ? `<span class="chip ${fr.mgr.verdict < 0 ? 'bad' : 'good'}">감독 관계 · ${fr.mgr.verdict < 0 ? '반대라 서운' : '찬성이라 좋아짐'}</span>` : ''}`}${fr.need ? '<span class="chip bad">자리 · 비면 새로 뽑아야 해요</span>' : ''}</div>
      <div class="row b"><button class="cb or" id="hr_fire">${role === 'manager' ? '해임하기' : '내보내기'}</button></div>`);
    swCss(); X.$('sheet').querySelector('.fcard').style.height = mg ? '176px' : '196px'; X.$('sheet').querySelector('.fcard').classList.add('swc');
    X.$('hr_fire').onclick = () => {
      const bt = X.$('hr_fire');
      if (!bt.dataset.sure) { bt.dataset.sure = 1; bt.textContent = '한 번 더 누르면 내보내요 (위약금 있어요)'; return; }
      const p = R.fire(role); X.refresh(); X.close(); X.repaint(); X.tip(`${s.name}${jo(s.name, '과', '와')} 헤어졌어요${p ? `. 위약금 ${fmt(p)}이 나갔어요` : ''}. ${!mg && fr.mgr && fr.mgr.verdict < 0 ? '감독이 반대했던 일이라 조금 서운해해요. ' : ''}${!mg && fr.fans.length ? `따르던 선수 ${fr.fans.length}명은 2주쯤 기분이 가라앉아요. ` : ''}${R.NEED_ROLES.includes(role) ? (mg && fr.live ? '수석코치가 감독대행을 맡아요. 빨리 새 감독을 뽑아요!' : '새로 뽑아야 해요!') : ''}`);
    };
  }
  // ── 감독과의 관계: 이름표를 누르면 관계 판, 면담 요청이 있으면 면담 판 ──
  const MLOOK = { ...STAFF_LOOKS.pl1, cap: C.navy, shirt: C.navy };
  const asMgr = (name) => {   // 판 왼쪽 아래 말하는 사람을 감독으로
    const b = X.$('sheet').querySelector('.bust'), u = bodyShot(name, MLOOK), nm = X.$('sheet').querySelector('.talk .nm');
    if (b && u) { b.src = u; b.style.height = '132px'; } if (nm) nm.textContent = `감독 ${name}`;
  };
  const TONE = { good: '#2f7d3a', amber: '#b07a10', bad: '#a8343a', '': '#5a4a3a' };
  const relChip = (i, sm) => `<span class="chip" style="border-color:${TONE[i.tone]};color:${TONE[i.tone]}${sm ? ';height:22px;font-size:12px' : ''}">관계 ${i.rel} · ${i.lab}</span>`;
  const OPT_CSS = `<style>.mch{display:grid;gap:5px;margin:6px 0 0 0}.mch div{cursor:pointer;background:#fff6dc;border:2px solid #c9a46a;border-radius:10px;padding:4px 8px;font-size:13.5px;line-height:1.3;color:#3e2414}.mch div small{display:block;font-size:11px;color:#7a5a3a}.mch div.g{border-color:#2f7d3a;background:#eaf6df}.mch div.r{border-color:#c0392b;background:#ffe9e0}.mch div.no{filter:grayscale(.8);opacity:.6}.rlog{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}.rlog span{font-size:11.5px;border-radius:8px;padding:1px 7px;background:#fff6dc;border:1.5px solid #c9a46a;color:#3e2414}.rlog span.m{border-color:#c0392b;color:#a8343a}.rlog span.p{border-color:#2f7d3a;color:#2f7d3a}</style>`;
  const opts = (L) => `<div class="mch" style="grid-template-columns:repeat(${Math.min(3, L.length)},1fr)">${L.map((o, k) => `<div class="${o.cls || ''}" data-o="${k}"><b>${o.label}</b><small>${o.sub || ''}</small></div>`).join('')}</div>`;
  const after = (x, y, msg, short) => { X.refresh(); X.close(); X.repaint(); if (short) X.bubble(x, y - 52, short); X.tip(msg); };
  function mgrSheet(x, y) {
    const i = R.mgrInfo(); if (!i) return;
    if (i.mails.length || i.ask) { meetSheet(x, y); return; }
    const talk = i.rel < 28 ? '…요즘 솔직히 힘듭니다. 구단주님과 생각이 많이 다릅니다.' : i.rel < 45 ? '현장 일은 저한테 좀 더 맡겨 주셨으면 합니다.' : i.rel < 62 ? '네, 구단주님. 팀은 제가 잘 챙기고 있습니다.' : '구단주님 덕분에 일할 맛이 납니다!';
    const L = [
      { label: '믿는다고 말하기', sub: `관계 +5${i.talkLeft ? ` · ${i.talkLeft}주 뒤에 다시` : ''}`, cls: i.talkLeft ? 'no' : 'g', k: 'trust' },
      { label: '고민 들어 주기', sub: `관계 +2 · 감독 생각을 들어요`, cls: i.talkLeft ? 'no' : '', k: 'listen' },
      { label: '성적 압박하기', sub: '선수 컨디션 +3 · 관계 -4', cls: i.talkLeft ? 'no' : 'r', k: 'push' },
    ];
    X.sheet('hire', x, y, talk,
      `${OPT_CSS}<div class="pic" style="${picCss(i.name, 'manager')}"><span class="lvtag">감독</span></div>
      <h3 class="ol">${gr(i.grade)}${i.name}</h3>
      <div class="rlog">${relChip(i, 1)}${i.log.length ? i.log.slice(0, 4).map((l) => `<span class="${l.d < 0 ? 'm' : 'p'}">${l.d > 0 ? '+' : ''}${l.d} ${l.why}</span>`).join('') : '<span>아직 특별한 일은 없었어요</span>'}${i.req ? `<span>약속: ${i.req.goal}${i.req.off ? '' : ` · ${i.req.left}주 남음`}</span>` : ''}${i.hands ? '<span class="m">지금은 선수 기용을 감독에게 맡겼어요</span>' : ''}</div>
      ${opts(L)}<div class="row b" style="margin:6px 0 0 -104px"><button class="cb or" id="mg_info" style="height:32px;font-size:13px">능력·계약 보기</button></div>`);
    asMgr(i.name);
    X.$('sheet').querySelectorAll('[data-o]').forEach((el) => (el.onclick = () => {
      const o = L[+el.dataset.o]; if (i.talkLeft) { X.tip(`면담은 3주에 한 번만 할 수 있어요. <b>${i.talkLeft}주</b> 뒤에 다시 불러 주세요.`); return; }
      const r = R.mgrTalk(o.k); X.play('mitt', 0.35); after(x, y, r.msg, o.k === 'push' ? '…알겠습니다' : '감사합니다');
    }));
    X.$('mg_info').onclick = () => nowSheet('manager', x, y);
  }
  // 면담: 감독 편지(사임·이적 제의·재계약·요청)가 먼저, 없으면 서운한 일이 쌓여서 온 면담 요청
  const ORDER = { mgrQuit: 0, mgrPoach: 1, mgrRenew: 2, mgrReq: 3 };
  function meetSheet(x, y) {
    const i = R.mgrInfo(); if (!i) return;
    const mm = [...i.mails].sort((a, b) => ORDER[a.kind] - ORDER[b.kind])[0];
    if (mm) {
      const last = mm.kind === 'mgrRenew' ? 1 : mm.choices.length - 1;
      const L = mm.choices.map((c, k) => ({ ...c, cls: k === 0 ? 'g' : k === mm.choices.length - 1 && mm.kind !== 'mgrRenew' ? 'r' : '' }));
      X.sheet('hire', x, y, mm.body.replace(/\n+/g, ' '),
        `${OPT_CSS}<div class="pic" style="${picCss(i.name, 'manager')}"><span class="lvtag">${mm.kind === 'mgrQuit' ? '사퇴 의사' : '면담 요청'}</span></div>
        <h3 class="ol">${mm.subject}</h3>
        <div class="row">${relChip(i)}<span class="chip" style="color:#a8343a">${mm.left ? `${mm.left}주 안에 답하지 않으면 '${mm.choices[last].label}'로 돼요` : `이번 주에 답하지 않으면 '${mm.choices[last].label}'로 돼요`}</span></div>
        ${opts(L)}`);
      asMgr(i.name);
      X.$('sheet').querySelectorAll('[data-o]').forEach((el) => (el.onclick = () => {
        const msg = R.mgrMail(mm.id, +el.dataset.o); X.play('mitt', 0.35);
        const gone = !R.staffOf('manager');
        after(x, y, gone ? `${msg} 지금은 수석코치가 감독대행을 맡아요. 구단 사무실에서 새 감독 면접을 볼 수 있어요.` : msg, gone ? '떠났어요' : '알겠습니다');
      }));
      return;
    }
    const a = i.ask; if (!a) { mgrSheet(x, y); return; }
    const bonus = R.mgrBonus(), cash = R.me().cash;
    const said = (w) => { const m = /^요청 무산: (.+)$/.exec(w); if (m) return `${m[1]} 약속이 안 지켜진 일`; const T = { '요청을 거절함': '제 요청을 거절하신 일', '선수 기용 간섭': '작전판에 손대신 일', '구단주의 선수 기용 간섭': '작전판에 손대신 일', '맡긴다고 해 놓고 선수 기용 간섭': '맡긴다고 하시고 작전판을 바꾸신 일', '성적 압박': '성적으로 압박하신 일', '면담 요청을 미룸': '면담을 미루신 일', '징계 없이 넘어감': '사고 친 선수를 징계 없이 넘기신 일', '이적을 막음': '제 이적을 막으신 일', '단기 재계약': '1년만 재계약하신 일' }; return T[w] || (/사건$/.test(w) ? `${w} 처리` : `${w} 일`); };
    const why = a.why.length ? `${[...new Set(a.why.map(said))].join(', ')}… 이런 일이 쌓이니` : '요즘 여러 가지로';
    const L = [
      { label: '믿고 맡기겠다', sub: '관계 +7 · 4주 동안 선수 기용은 감독이', cls: 'g' },
      { label: '격려금을 준다', sub: `관계 +10 · ${fmt(bonus)}`, cls: cash >= bonus ? '' : 'no' },
      { label: '내 방식대로 간다', sub: '관계 -6 · 더 나빠지면 사퇴할 수도', cls: 'r' },
    ];
    X.sheet('hire', x, y, `구단주님, 솔직히 말씀드리겠습니다. ${why} 서운합니다. 이대로는 선수단을 끌고 가기 어렵습니다.`,
      `${OPT_CSS}<div class="pic" style="${picCss(i.name, 'manager')}"><span class="lvtag">면담 요청</span></div>
      <h3 class="ol">감독 ${i.name}${jo(i.name, '이', '가')} 면담을 요청했어요</h3>
      <div class="row">${relChip(i)}<span class="chip" style="color:#a8343a">미루면 더 서운해해요</span></div>
      ${opts(L)}`);
    asMgr(i.name);
    X.$('sheet').querySelectorAll('[data-o]').forEach((el) => (el.onclick = () => {
      const r = R.mgrMeet(+el.dataset.o); if (!r) return;
      if (!r.ok) { X.tip(r.msg); X.bubble(x, y - 52, '돈이 모자라요'); return; }
      X.play(+el.dataset.o === 2 ? 'mitt' : 'applause', 0.4); after(x, y, `${i.name} 감독: ${r.msg} <b>(관계 ${r.rel})</b>`, +el.dataset.o === 2 ? '…' : '감사합니다');
    }));
  }
  // 우리 코치진 한눈에: 사람마다 작은 얼굴, 빈 자리는 점선 칸('선임 필요', 개막 필수 자리는 빨갛게) — 누르면 그 분야 면접으로
  function boardSheet(x, y) {
    const rows = R.staffBoard(), empty = rows.filter((b) => !b.s), must = empty.filter((b) => b.need);
    const talk = must.length ? `<b>${must.map((b) => b.ko).join('·')}</b> 자리가 비어 있어요. 이 자리는 꼭 있어야 개막해요. 빈 칸을 누르면 바로 면접을 볼게요.`
      : empty.length ? `우리 코치진이에요. <b>${empty.map((b) => b.ko).join('·')}</b> 자리가 비어 있어서 그 분야 선수들이 느리게 커요. 빈 칸을 누르면 면접을 볼게요.`
      : '우리 코치진이 다 모였어요! 얼굴을 누르면 능력·계약을 자세히 봐요.';
    const cell = (b) => b.s
      ? `<div class="stf" data-r="${b.role}"><i style="background-image:url(${faceOf(b.s.name, b.role)})"></i><span>${gr(b.grade)}<em>${b.ko}</em><br>${b.s.name}</span></div>`
      : `<div class="stf no${b.need ? ' must' : ''}" data-r="${b.role}"><i></i><span><em>${b.ko}</em><br><b>${b.need ? '선임 필요 · 개막 필수' : '비어 있어요 · 선임하기'}</b></span></div>`;
    X.sheet('hire', x, y, talk,
      `<style>.stfs{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px 6px;margin:-2px 0 0 -104px}.stf{display:flex;align-items:center;gap:5px;cursor:pointer;background:#fff6dc;border:2px solid #c9a46a;border-radius:10px;padding:3px 5px;font-size:11.5px;line-height:1.25;color:#3e2414;min-width:0}
      .stf i{flex:none;width:34px;height:34px;border-radius:50%;background:#e9cc90 center/118% no-repeat;background-position:50% 30%;border:2px solid #8a5a2c}.stf span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.stf em{font-style:normal;color:#7a5a3a;font-size:10.5px}
      .stf.no{background:rgba(255,246,220,.55);border:2px dashed #8a6a4a}.stf.no i{background:rgba(0,0,0,.12);border:2px dashed #8a6a4a}.stf.no b{font-weight:normal;color:#2c6aa0}.stf.must{border-color:#c0392b;background:#ffe3d6}.stf.must i{border-color:#c0392b}.stf.must b{color:#c0392b}</style>
      <div class="stfs">${rows.map(cell).join('')}</div>
      <div class="row" style="margin:6px 0 0 -104px"><span class="chip"><span class="i coin"></span>코치진 주급 ${fmt(rows.reduce((a, b) => a + b.weekly, 0))}</span>${empty.length ? `<span class="chip" style="color:#a8343a">빈 자리 ${empty.length}</span>` : ''}</div>`);
    X.$('sheet').querySelectorAll('[data-r]').forEach((el) => (el.onclick = () => {
      const r = el.dataset.r;
      if (R.staffOf(r)) { nowSheet(r, x, y); return; }
      if (r === 'manager') { X.go('./stadium.html?k=office'); return; }
      if (r === 'headScout') { X.go('./stadium.html?k=office&room=scout'); return; }
      st.role = r; st.i = 0; X.close(); X.repaint(); X.tip(`<b>${R.roleKo(r)}</b> 후보 두 사람을 불렀어요. 이름표를 눌러 면접을 봐요.`);
    }));
  }

  // ── 프런트 사무실: 코치 면접 ──
  const F = PLACES.front, fPaint = F.paint;
  F.cast = ((c0) => (lv) => c0(lv).map((x) => (x.say === 'cd' ? { ...x, at: [x.at[0] < 50 ? 45 : 67, 77] } : x.say === 'gm' ? { ...x, act: 'readp', at: [20, 68], yaw: 0.3 } : x)))(F.cast);   // 면접 온 두 사람은 말풍선 위로 얼굴이 보이게
  F.infoPins = Object.fromEntries([1, 2, 3, 4, 5].map((lv) => [lv, { gm: [20, lv === 5 ? 58 : 60] }]));
  F.info = { gm: { ico: '📋', name: ['우리 코치진'], open: boardSheet } };
  F.paint = (c) => {
    const role = (st.role ||= firstNeed()), L = R.staffCands(role); if (!L.length) return fPaint(c);
    const a = L[st.i % L.length], b = L[(st.i + 1) % L.length];
    window.__RIGWHO = { ...(window.__RIGWHO || {}), cd: { names: [a.name, b && b !== a ? b.name : null], look: { hat: 'hair', male: 1 } } };   // 그림 사람 얼굴 = 이름표 사람 얼굴
    const H = X.heads('cd'), tg = (h, p, k, hot) => (h ? X.tapPx(h[0], h[1], `${gr(p.grade)}${p.name}<br><small>${fmt(p.sign)} · ${effNum(role, p).replace('성장 속도', '성장')}</small><span class="go">면접</span>`, 'tag2' + (hot ? ' hot' : ''), k) : '');
    return tg(H[0], a, 'a', R.NEED_ROLES.includes(role) && !R.staffOf(role)) + (b && b !== a ? tg(H[1], b, 'b') : '')
      + X.tapAt(c, 17, 27, `면접 분야 <b>${R.roleKo(role)}</b> ▸<br><small>${R.staffOf(role) ? `지금 ${R.staffOf(role).name} 코치 있음 · 뽑으면 교체` : '눌러서 다른 분야'}</small>`, 'tag2 wall' + (R.staffOf(role) ? ' swp' : ''), 'role');
  };
  F.tap = (k, c) => {
    const role = st.role || firstNeed(), L = R.staffCands(role);
    if (k === 'role') {
      const i = COACHES.indexOf(role); st.role = COACHES[(i + 1) % COACHES.length]; st.i = 0; X.repaint();
      const cur = R.staffOf(st.role), empty = R.emptyCoach().filter((r) => r !== st.role).map(R.roleKo);
      return [cur ? `이번엔 <b>${R.roleKo(st.role)}</b> 후보를 불렀어요. 그런데 이 자리는 지금 <b>${cur.name}</b> 코치가 맡고 있어요. 여기서 뽑으면 <b>바꾸는 거</b>라 위약금이 나가요.${empty.length ? ` 아직 빈 자리는 <b>${empty.join('·')}</b>이에요.` : ''}` : `이번엔 <b>${R.roleKo(st.role)}</b> 후보를 불렀어요. ${EFFECT[st.role]}.`, R.roleKo(st.role)];
    }
    const p = L[(st.i + (k === 'b' ? 1 : 0)) % L.length]; if (!p) return null;
    const h = X.heads('cd')[k === 'b' ? 1 : 0] || c.at(50, 60), x = h[0], y = h[1] + 20;
    candSheet(role, p, x, y, () => { st.i = (st.i + 2) % Math.max(1, L.length); X.repaint(); X.tip('다른 후보를 불렀어요.'); });
    return null;
  };
  const fTips = () => { const n = R.staffNeed().filter((r) => r !== 'manager'), g = R.staffGaps().filter((x) => !['manager', 'headScout'].includes(x.role)); return n.length ? `개막 전까지 <b>${n.map(R.roleKo).join('·')}</b>는 꼭 뽑아야 해요. 면접 온 사람 이름표를 눌러 보세요.` : g.length ? `아직 <b>${g.map((x) => x.ko).join('·')}</b> 자리가 비어 있어요. 그 분야 선수들이 느리게 커요. <b>면접 분야</b>를 눌러 바꿔 보세요.` : '코치가 좋을수록 그 분야 선수가 빨리 커요. <b>면접 분야</b>를 눌러 다른 코치도 볼 수 있어요.'; };
  F.tips = new Proxy({}, { get: () => [fTips()] });

  // ── 구단 사무실: 감독 면접 ──
  const O = PLACES.office, oCast = O.cast;
  const MGR_AT = [[46, 77], [67, 77]];   // 아래 말풍선에 얼굴이 가리지 않게 조금 뒤쪽에
  O.cast = (lv) => {
    const base = oCast(lv).filter((x) => x.act !== 'talk');
    const m = R.staffOf('manager');
    if (m) return [...base, { act: lv >= 4 ? 'report' : 'boss', at: lv >= 4 ? [61, 86] : [67, 77], fixed: 1, prop: lv >= 4 ? 'clip' : undefined, look: { ...STAFF_LOOKS.pl1, cap: C.navy, shirt: C.navy }, paint: 'mgr', yaw: -0.3, say: 'mgr' }];
    return [...base, { act: 'talk', at: MGR_AT[0], fixed: 1, look: { hat: 'hair', shirt: C.navy, shoe: C.black, hand: C.skin }, yaw: 0.4, say: 'cand' }, { act: 'talk', at: MGR_AT[1], fixed: 1, look: { hat: 'hair', hairC: 0x6a6a6a, shirt: 0x3a3a3a, shoe: C.black }, yaw: -0.4, say: 'cand' }];
  };
  O.lines = { ...O.lines, cand: ['감독 면접 보러 왔습니다!', '이 팀, 제가 키워 보겠습니다'] };
  // 감독이 있으면 사무실을 감독까지 그려 넣은 통그림으로 (12/26). 면접 중(감독 없음)이면 예전처럼 후보 두 사람을 세워요
  // 이름표는 감독 머리 위쪽(위 상태줄·이사 버튼에 안 가리게 머리 가운데 높이). 감독이 있으면 사무실을 감독까지 그려 넣은 통그림으로. 감독은 창가에서 구장을 보는 뒷모습이라, 누가 감독이 돼도 얼굴이 어긋나지 않아요 (12/26)
  // 2단계는 아직 예전 통그림(정면 감독). 면접 중(감독 없음)이면 예전처럼 후보 두 사람을 세워요
  const OSP = {
    1: { img: 'officeQ1', mgr: [65, 40], tags: [] },
    2: { img: 'officeR2', mgr: [80, 46], tags: [[49, 43, '사무 직원', ['네, 구단 사무실입니다!', '티켓 문의는 내일 다시 주세요~']]] },
    3: { img: 'officeQ3', mgr: [82, 55], tags: [[40, 52, '사무 직원', ['감독님, 기자 전화예요!', '오늘 전화만 서른 통째예요']]] },
    4: { img: 'officeR4', mgr: [67, 36], tags: [[22, 34, '스카우트', ['고교 대회 보고서 정리 중이에요', '이 선수, 눈여겨볼 만해요']]] },
    5: { img: 'officeR5', mgr: [79, 42], tags: [[23, 40, '스카우트', ['해외 리그 보고서도 왔어요', '다음 드래프트 1순위 후보예요']]] },
    x: { img: 'officeR5x', mgr: [81, 47], tags: [[19, 31, '스카우트', ['데이터 팀 보고서도 왔어요', '이번 지명은 숫자가 말해 줘요']]] },
  };
  O.scene = (lv, ctx, s) => {
    const o = OSP[s && s.ht ? 'x' : lv];
    if (!R.staffOf('manager') || !o) return null;
    return { img: o.img, ico: 'scout', heads: { mgr: [o.mgr] }, tags: o.tags.map(([x, y, name, says]) => ({ x, y, name, say: says[(R.S.rn?.week || 0) % says.length] })) };
  };
  Object.defineProperty(O.lines, 'mgr', { get: () => { if (R.mgrWaiting()) return ['구단주님, 잠깐 시간 좀 내 주십시오', '드릴 말씀이 있습니다']; const rl = R.mgrInfo()?.rel ?? 55; if (rl < 45) return ['요즘 구단주님과 생각이 좀 다릅니다', '현장 일은 저한테 맡겨 주십시오', '…선수들 앞에서 체면이 안 섭니다']; const g = R.staffGaps().filter((x) => x.role !== 'manager'); return g.length ? [`${g[0].ko} 좀 뽑아 주십시오!`, `${g[0].ko}가 없어서 애들이 안 큽니다`, '이번 주 선발은 제가 정했습니다'] : ['이번 주 선발은 제가 정했습니다', '선수들 분위기 좋습니다']; }, enumerable: true });
  O.paint = (c) => {
    const m = R.staffOf('manager');
    if (m) window.__RIGWHO = { ...(window.__RIGWHO || {}), mgr: { names: [m.name], look: MLOOK } };   // 우리 감독: 방의 그림 얼굴 = 얼굴 사진
    if (m) { const h = X.heads('mgr')[0], i = R.mgrInfo(), w = R.mgrWaiting(); return h ? X.tapPx(h[0], h[1], `${gr(m.grade)}감독 ${m.name}<br><small>관계 ${i.rel} · ${i.lab}</small>${w ? `<span class="go">${i.mails.some((x) => x.kind === 'mgrQuit') ? '사퇴 의사' : '면담 요청'}</span>` : ''}`, 'tag2' + (w ? ' hot' : ''), 'now') : ''; }
    const L = R.staffCands('manager').filter((x) => !x.refused); if (!L.length) return '';
    const a = L[st.mi % L.length], b = L[(st.mi + 1) % L.length];
    window.__RIGWHO = { ...(window.__RIGWHO || {}), cand: { names: [a.name, b && b !== a ? b.name : null], look: MLOOK } };
    const H = X.heads('cand'), tg = (h, p, k) => (h ? X.tapPx(h[0], h[1], `${gr(p.grade)}${p.name} ${p.age}세<br><small>${p.willKo} · ${fmt(p.sign)}</small><span class="go">감독 면접</span>`, 'tag2' + (k === 'a' ? ' hot' : ''), k) : '');
    return tg(H[0], a, 'a') + (b && b !== a ? tg(H[1], b, 'b') : '');
  };
  O.tap = (k, c) => {
    if (k === 'now') { const h = X.heads('mgr')[0] || c.at(63, 60); mgrSheet(h[0], h[1] + 20); return null; }
    const L = R.staffCands('manager').filter((x) => !x.refused), p = L[(st.mi + (k === 'b' ? 1 : 0)) % L.length]; if (!p) return null;
    const h = X.heads('cand')[k === 'b' ? 1 : 0] || c.at(50, 60), x = h[0], y = h[1] + 20;
    candSheet('manager', p, x, y, () => { st.mi = (st.mi + 2) % Math.max(1, L.length); X.repaint(); X.tip('다른 감독 후보를 모셨어요.'); });
    return null;
  };
  const oTips = O.tips;
  O.tips = new Proxy(oTips, { get: (t, k) => { if (!R.staffOf('manager')) return [R.S.phase === 'regular' || R.S.phase === 'post' ? '구단주님, 감독 자리가 비어서 지금은 <b>수석코치가 감독대행</b>을 하고 있어요. 면접 온 두 분 이름표를 눌러 새 감독을 모셔 주세요.' : '구단주님, <b>감독</b>을 먼저 모셔야 해요. 감독 없이는 개막을 못 해요. 면접 온 두 분 이름표를 눌러 보세요.']; if (R.mgrWaiting()) return [`구단주님, <b>${R.staffOf('manager').name} 감독님</b>이 면담을 기다리고 있어요. 감독님 이름표를 눌러 보세요. 오래 미루면 더 서운해하세요.`]; const g = R.gapNag((Date.now() / 6e4) | 0); return g ? [g.sec + (g.mgr ? ` ${g.mgr}` : ''), ...(t[k] || [])] : t[k]; } });

  // ── 스카우트 면담실: 스카우트 팀장 + 지역 파견 ──
  const SR = O.rooms?.scout;
  if (SR) {
    const sPaint = SR.paint;
    SR.paint = (c) => {
      const h = R.staffOf('headScout'), si = R.scoutInfo(), reg = si.regions.find((r) => r.k === si.assign[0]) || si.regions[0];
      let s = sPaint ? sPaint(c) : '';
      const s3 = /scoutP3/.test(c.bg || ''), TP = s3 ? [12, 66] : [19, 44], RP = s3 ? [72, 88] : [78, 42];   // 12/26 밤: 3단계 라운지 그림은 사람 머리가 이 높이라 이름표를 소파·바닥 쪽으로
      if (h) s += X.tapAt(c, TP[0], TP[1], `${gr(h.grade)}스카우트 팀장 ${h.name}`, 'tag2', 'now');
      else { const L = R.staffCands('headScout'), p = L[st.si % L.length]; if (p) s += X.tapAt(c, TP[0], TP[1], `${gr(p.grade)}${p.name}<br><small>${fmt(p.sign)} · ${effNum('headScout', p)}</small><span class="go">팀장 면접</span>`, 'tag2 hot', 'cand'); }
      s += X.tapAt(c, RP[0], RP[1], `파견 지역 <b>${reg.ko}</b> ▸<br><small>${si.slots}명 파견 · 리포트 ${Math.round(si.pts[reg.k] || 0)}</small>`, 'tag2', 'reg');
      return s;
    };
    SR.tap = (k, c) => {
      if (k === 'now') { const [x, y] = c.at(19, 50); nowSheet('headScout', x, y); return null; }
      if (k === 'cand') { const L = R.staffCands('headScout'), p = L[st.si % L.length]; const [x, y] = c.at(19, 50); candSheet('headScout', p, x, y, () => { st.si++; X.repaint(); }); return null; }
      if (k === 'reg') { const si = R.scoutInfo(), i = si.regions.findIndex((r) => r.k === si.assign[0]), n = si.regions[(i + 1) % si.regions.length]; R.setRegion(0, n.k); X.repaint(); return [`스카우트를 <b>${n.ko}</b>(${n.desc})로 보냈어요. 리포트가 쌓일수록 그 지역 선수의 잠재력이 정확하게 보여요.`, n.ko]; }
      return null;
    };
  }
}
