// 경영실 진짜 숫자 — 이어 하는 게임(rn.js)에서만 켜져요. 시험 화면(저장 없음)은 places.js 의 예시 숫자 그대로.
//   스폰서 진열장: 진열장 선반 위에 계약한 회사 간판(법랑 명판), 온 제안(봉투 명판 — 두 번 누르면 계약), 빈 자리,
//                  위 칸엔 구단 브랜드 인증서·우승 트로피·다음 단계 황동 게이지, 아래 칸엔 주간 스폰서 수입 클립보드.
//   장부 방: 남은 돈·지난주 증감·이번 시즌 관중·굿즈·스폰서·연봉, 주마다 들어온 돈·나간 돈 막대, 브랜드·팬 도장.
// 효과·숫자는 본 게임 엔진 그대로 (js/engine/sponsor.js: 제안·계약·매주 지급·시즌 끝 보너스/만료)
// 호출: stadium.html install(PLACES, RN, X)  X = { fmt, tip, confetti, play, repaint, hud }
import { spLogo, spSlotImg, SP_WHERE } from './splogo.js';
import { faceOf } from './hire.js';
export function install(PLACES, R, X) {
  const money = PLACES.money; if (!money || !money.rooms) return;
  const fmt = X.fmt, TIER = ['t0', 't1', 't2', 't3'];
  let sel = null;   // 한 번 누른 제안 (한 번 더 누르면 계약)
  let kick = null;  // 진열장이 꽉 찼을 때 내보내려고 한 번 누른 간판 (한 번 더 누르면 바꿔요)
  const SL = [[30, 49.5], [50, 49.5], [70, 49.5], [30, 71.5], [50, 71.5], [70, 71.5]];   // 가운데 선반 · 아래 선반
  const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c <= 11171 && c % 28 ? a : b); };   // 받침 따라 과/와, 을/를
  const cer = (o) => import('./ceremony.js?v=1').then((m) => m.ceremony({ play: X.play, ...o })).catch(() => {});   // 계약 뒤 악수·기념사진 장면
  const man = (n) => (Math.abs(n) >= 10000 ? `${(n / 10000).toFixed(n % 10000 ? 1 : 0)}억` : `${Math.round(n).toLocaleString()}만`);
  // 계약 장면: 계약서 종이가 책상 위로 미끄러져 와서 우리 도장·회사 도장이 쾅쾅 찍히고 날아가요 (2.6초, 눌러도 닫혀요)
  const contractScene = (d) => {
    try {
      const host = document.getElementById('stage'); if (!host || !d) return;
      if (!document.getElementById('ctrCss')) { const st = document.createElement('style'); st.id = 'ctrCss'; st.textContent = `
.ctr { position: absolute; inset: 0; z-index: 34; display: grid; justify-items: center; align-items: start; padding-top: 44px; pointer-events: auto; }
.ctr-p { position: relative; width: 250px; padding: 14px 18px 22px; transform: rotate(-3deg); background: repeating-linear-gradient(#fffdf3 0 19px, #e9e1c8 19px 20px); border: 1px solid #b9a77f; border-radius: 3px; box-shadow: 0 10px 22px rgba(30,15,5,.45); font-family: 'Jua', sans-serif; color: #3a2208; text-align: center; animation: ctrIn .45s cubic-bezier(.2,1.3,.4,1) both; }
.ctr-p h4 { margin: 0 0 6px; font-weight: normal; font-size: 17px; letter-spacing: 2px; }
.ctr-p .lg { width: 58px; height: 58px; display: block; margin: 0 auto 4px; }
.ctr-p p { margin: 0; font-size: 12px; line-height: 1.5; } .ctr-p p b { font-weight: normal; font-size: 15px; color: #a8343a; }
.ctr-p .sig { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; font-size: 12px; color: #7a6a50; }
.ctr-p .sig span { display: flex; align-items: center; gap: 6px; }
.ctr-p .seal { position: relative; width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; border: 2.5px solid rgba(190,40,40,.85); color: rgba(190,40,40,.9); font-size: 11px; font-style: normal; transform: scale(2.4) rotate(-14deg); opacity: 0; animation: ctrSeal .25s ease-in forwards; }
.ctr-p .seal.us { animation-delay: .7s; } .ctr-p .seal.them { animation-delay: 1.15s; border-color: rgba(40,70,160,.85); color: rgba(40,70,160,.9); }
.ctr-p .seal img { width: 28px; height: 28px; border-radius: 50%; }
.ctr.out .ctr-p { animation: ctrOut .4s ease-in forwards; }
@keyframes ctrIn { from { transform: translate(0, 220px) rotate(8deg); opacity: 0 } to { transform: rotate(-3deg); opacity: 1 } }
@keyframes ctrSeal { to { transform: scale(1) rotate(-14deg); opacity: 1 } }
@keyframes ctrOut { to { transform: translate(260px, -160px) rotate(18deg) scale(.6); opacity: 0 } }`; document.head.appendChild(st); }
      const me = (R.me && R.me()) || {}, short = me.short || me.name || '우리';
      const el = document.createElement('div'); el.className = 'ctr';
      el.innerHTML = `<div class="ctr-p"><h4>스폰서 계약서</h4><img class="lg" src="${spLogo(d.name)}" alt=""><p><b>${d.name}</b><br>${d.slotKo || ''} · 해마다 ${man(d.per || 0)} × ${d.years || 1}년</p><div class="sig"><span>구단 <i class="seal us">${String(short).slice(0, 3)}</i></span><span><i class="seal them"><img src="${spLogo(d.name)}" alt=""></i> 회사</span></div></div>`;
      host.appendChild(el);
      if (X.play) { setTimeout(() => X.play('mitt', 0.45), 850); setTimeout(() => X.play('mitt', 0.45), 1300); }
      const bye = () => { if (!el.isConnected || el.classList.contains('out')) return; el.classList.add('out'); setTimeout(() => el.remove(), 420); };
      el.addEventListener('pointerdown', bye); setTimeout(bye, 1900);
    } catch (e) {}
  };
  const fans = (n) => (n >= 10000 ? `${(n / 10000).toFixed(1)}만 명` : `${Math.round(n).toLocaleString()}명`);
  const pt = (c, x, y, html, cls, key, st = '') => { const [px, py] = c.at(x, y); return `<div class="pt ${cls}${key ? ' tap' : ''}"${key ? ` data-tap="${key}"` : ''} style="left:${px}px;top:${py}px;${st}">${html}</div>`; };

  // 방에 들어갈 때 경리 담당 첫마디도 진짜 숫자로
  Object.defineProperty(money.say, 'ledger', { configurable: true, get: () => { const L = R.ledgerInfo(); return [L.week == null ? '구단주님, 장부예요. 첫 경기 주가 지나면 주마다 적어 드릴게요.' : `구단주님, 이번 주 장부예요. 지난주보다 <b>${man(Math.abs(L.week))}</b> ${L.week >= 0 ? '늘었어요!' : '줄었어요.'}`]; } });
  Object.defineProperty(money.say, 'sponsor', { configurable: true, get: () => { const s = R.sponsorInfo(money._lim || [2, 3, 4, 5, 6][R.facLv("money") - 1] || 2); return [!s.offers.length ? '간판을 누르면 계약 내용을 보여 드려요. 이기고 팬이 늘면 제안이 와요.' : s.used >= s.limit ? `스폰서 제안이 <b>${s.offers.length}곳</b>에서 와 있어요. 진열장이 꽉 차서 아래 칸에 두었어요. 봉투를 누르면 조건을 보고 <b>바꿀 수도</b> 있어요.` : `스폰서 제안이 <b>${s.offers.length}곳</b>에서 와 있어요. 봉투를 눌러 조건을 보세요!`]; } });
  money.stat = (lv, L) => { const s = R.sponsorInfo(L.spon); return { ico: '🤝', txt: `스폰서 ${s.used}/${L.spon}`, label: '경영실' }; };

  const sp = money.rooms.sponsor;
  sp.tip = '간판을 누르면 계약 내용을, <b>제안</b> 봉투를 누르면 조건을 보여 드려요. 한 번 더 누르면 계약해요. 계약한 회사는 <b>경기장 광고판</b>에, 메인 스폰서는 <b>유니폼 가슴</b>에도 이름이 들어가요.';
  sp.cap = (c) => { const s = R.sponsorInfo(c.L.spon); return `스폰서 ${s.used} / ${s.limit}`; };
  // 명판 한 장: 회사 로고 + 이름 + 광고 자리 그림(유니폼 가슴·소매·중계 카메라 등, 금색으로 자리 표시)
  const face = (d, ofr) => `<img class="lg" src="${spLogo(d.name)}" alt=""><span class="tx">${ofr ? `<i class="ofr">${ofr}</i>` : ''}<b${d.name.replace(' ', '').length > 5 && !d.name.includes(' ') ? ' class="long"' : ''}>${d.name.replace(' ', '<br>')}</b><small>${d.slotKo}</small></span><img class="si" src="${spSlotImg(d.slot)}" alt="">`;
  sp.paint = (c) => {
    money._lim = c.L.spon;
    const s = R.sponsorInfo(c.L.spon), full = s.used >= s.limit;
    if (sel && !s.offers.some((o) => o.id === sel)) sel = null;
    if (!sel) kick = null;
    const items = [...s.deals.map((d) => ({ k: 'd', d }))];
    while (items.length < s.limit) items.push({ k: 'e' });
    // 온 제안: 빈 자리에 먼저, 꽉 찼으면 아래 칸(남은 자리)에 봉투로
    let oi = 0; for (let i = 0; i < items.length && oi < s.offers.length; i++) if (items[i].k === 'e') items[i] = { k: 'o', d: s.offers[oi++] };
    while (oi < s.offers.length && items.length < 6) items.push({ k: 'o', d: s.offers[oi++], over: true });
    const more = s.offers.length - oi;
    const plaques = items.slice(0, 6).map((it, i) => {
      const [x, y] = SL[i], d = it.d;
      if (it.k === 'd') {
        const risk = d.condV && R.rank() > d.condV, swap = full && sel;
        const tag = swap ? `<em class="sign${kick === d.slot ? '' : ' out'}">${kick === d.slot ? '한 번 더 누르면 바꿔요' : '이 간판 내보내기'}</em>` : risk ? `<em class="sign" style="background:#c0392b;color:#fff;border-color:#7a1a12">${d.condV}위 안 조건 · 지금 ${R.rank()}위</em>` : '';
        return pt(c, x, y, `${face(d)}<span class="brass">연 ${man(d.per)} · ${d.left}년 남음</span>${tag}`, `sq spx ${TIER[d.tier] || 't0'}${swap ? ' swap' : ''}${kick === d.slot ? ' on' : ''}`, `d:${d.slot}`);
      }
      if (it.k === 'o') return pt(c, x, y, `${face(d, full ? '제안 · 바꾸기' : '제안 왔어요')}<span class="brass">연 ${man(d.per)} · ${d.years}년</span>${sel === d.id && !full ? '<em class="sign">한 번 더 누르면 계약</em>' : ''}`, `sq spx offer${sel === d.id ? ' on' : ''}`, `o:${d.id}`);
      return pt(c, x, y, '<span>빈 자리</span>', 'spq empty', 'empty');
    }).join('') + (more > 0 ? pt(c, 89.4, 70, `<i style="--k:0"></i><i style="--k:1"></i><b>제안 ${more}곳 더</b>`, 'envs calm', 'more') : '');
    // 진열장 양쪽 유리문 안쪽에 붙인 종이: 왼쪽 = 이번 시즌 쌓인 스폰서 돈(한 해 계약 합계까지 차오르는 막대), 오른쪽 = 구단 브랜드·다음 단계 게이지
    const nx = s.next, g = nx ? Math.max(0.04, Math.min(1, (s.brand - nx.from) / Math.max(1, nx.need - nx.from))) : 1;
    let cum = 0; const cl = s.log.map((w) => (cum += w.v)), step = Math.max(1, Math.ceil(cl.length / 10)), pick = cl.filter((_, i) => (cl.length - 1 - i) % step === 0);
    const top0 = Math.max(1, s.perSum, cum), H = 40;
    const bars = pick.length ? pick.map((v, i) => `<i style="height:${Math.max(3, Math.round(v / top0 * H))}px"${i === pick.length - 1 ? ' class="now"' : ''}></i>`).join('') : '<em>첫 경기 주가 지나면 그려져요</em>';
    const top = pt(c, 10.6, 30, `<i class="tape"></i><small>이번 시즌 쌓인<br>스폰서 돈</small><div class="sbars"><u></u>${bars}</div><span class="goal">한 해 계약 ${man(s.perSum)}까지</span><span>지금까지<br><b>${man(s.season)}</b></span>`, 'doorp', 'chart')
      + pt(c, 89.4, 30, `<i class="tape"></i><small>구단 브랜드</small><b class="tier ${TIER[s.tier]}">${s.tierKo}급</b><span>${s.brand}점</span>${nx ? `<i class="gauge"><i style="width:${Math.round(g * 100)}%"></i></i><span class="nx">다음 ${nx.ko}급까지</span><span><b>+${nx.gap}점</b></span>` : '<span>최고 단계</span>'}`, 'doorp r', 'brand');
    const clip = Array.from({ length: Math.min(5, s.titles) }, (_, i) => pt(c, 30 + i * 9, 33, `<img src="${c.M16}i_trophy.webp" alt="">`, 'tro')).join('');
    return top + plaques + clip;
  };
  sp.tap = (k, c) => {
    const s = R.sponsorInfo(c.L.spon);
    if (k === 'empty') return [s.offers.length ? '빈 자리예요. 옆 <b>제안</b> 봉투를 눌러 보세요.' : '빈 자리예요. 이기고 팬이 늘어 <b>브랜드 점수</b>가 오르면 제안이 와요. 경영실을 키우면 진열장 자리도 늘어요.', '빈 자리'].map((t, i) => (i ? t : t + (s.used ? '' : ' 지금 경기장 광고판은 <b>광고 모집 중</b>이에요.')));
    if (k === 'brand') return [`구단 브랜드 <b>${s.brand}점</b> (${s.tierKo}급). 팬 수, 이번·지난 시즌 순위, 우승, 80점 넘는 스타 선수, 홈 구장 단계가 점수를 올려요. 점수가 높을수록 큰 회사가 제안해요.${s.next ? ` <b>${s.next.need}점</b>이 되면 <b>${s.next.ko}급</b> 회사가 와요.` : ''}`, `${s.tierKo}급`];
    if (k === 'next') return [s.next ? `브랜드가 <b>${s.next.need}점</b>이 되면 <b>${s.next.ko}급</b> 회사들이 훨씬 큰 금액으로 제안해요. 지금 ${s.brand}점이에요.` : '최고 단계예요. 글로벌 기업들이 제안해요.', s.next ? `+${s.next.gap}점` : '최고'];
    if (k === 'chart') return [`스폰서 돈은 계약 금액을 시즌 주 수로 나눠 <b>매주</b> 들어와요. 이번 시즌 지금까지 <b>${man(s.season)}</b>, 계약 ${s.used}곳 한 해 합계 <b>${man(s.perSum)}</b>이에요. 계약이 끝나면 시즌 끝에 진열장에서 빠져요.`, man(s.season)];
    if (k === 'sum') return [`계약한 회사 ${s.used}곳, 한 해 합계 <b>${man(s.perSum)}</b>이에요. 계약이 끝나면 시즌 끝에 진열장에서 빠져요.`, `연 ${man(s.perSum)}`];
    if (k === 'more') return [`제안이 ${s.offers.length}곳에서 왔는데 진열장에 다 못 놓았어요. 진열장 자리를 늘리려면 경영실을 키워요. 지금 보이는 봉투부터 골라 보세요.`, `제안 ${s.offers.length}곳`];
    if (k.startsWith('d:') && s.used >= s.limit && sel) {   // 꽉 찬 진열장: 제안을 받으려고 내보낼 간판 고르기
      const d = s.deals.find((x) => x.slot === k.slice(2)), o = s.offers.find((x) => x.id === sel); if (!d || !o) return null;
      const fee = Math.round(d.per * 0.3);
      if (kick !== d.slot) { kick = d.slot; X.repaint(); return [`<b>${d.name}</b>(${d.slotKo}) 계약을 끝내고 <b>${jo(o.name, '과', '와')}</b>(${o.slotKo}, 연 ${man(o.per)} × ${o.years}년) 새로 계약할까요? 계약을 중간에 끝내면 위약금 <b>${man(fee)}</b>이 나가요. <b>한 번 더 누르면 바꿔요.</b>`, '한 번 더!']; }
      const r = R.sponsorSwap(d.slot, sel); sel = null; kick = null;
      if (r.ok) { X.confetti(); if (X.play) X.play('cheer', 0.4); contractScene(o); setTimeout(() => cer({ kind: 'sponsor', big: o.tier >= 2 || /메인|유니폼/.test(o.slotKo || ''), title: '스폰서 계약', sub: o.name, who: { role: 'sponsor', name: o.name, logo: spLogo(o.name) } }), 1750); }
      X.repaint(); X.hud(); return [r.ok ? `<b>${d.name}</b> 간판을 내리고 <b>${o.name}</b>${jo(o.name, '과', '와').slice(-1)} 계약했어요! 위약금 ${man(r.fee)}이 나갔어요.` : r.msg, r.ok ? '바꿨어요!' : '못 바꿨어요'];
    }
    if (k.startsWith('d:')) {
      const d = s.deals.find((x) => x.slot === k.slice(2)); if (!d) return null;
      return [`${SP_WHERE[d.slot] ? SP_WHERE[d.slot] + '. ' : ''}`+`<b>${d.name}</b> (${d.tierKo}급) · ${d.slotKo}. 해마다 <b>${man(d.per)}</b>, 계약 ${d.left}년 남았어요. 가을야구 가면 +${man(d.post)}, 우승하면 +${man(d.title)} 더 줘요.${d.cond ? ` 조건: ${d.cond}, 못 하면 시즌 끝에 계약이 끝나요.${d.condV ? ` 지금 <b>${R.rank()}위</b>${R.rank() > d.condV ? '라 이대로면 계약이 끝나요.' : '라 지금은 괜찮아요.'}` : ''}` : ''}`, `연 ${man(d.per)}`];
    }
    if (k.startsWith('o:')) {
      const id = k.slice(2), d = s.offers.find((x) => x.id === id); if (!d) return null;
      const full = s.used >= s.limit, info = `<b>${d.name}</b> (${d.tierKo}급)이 <b>${d.slotKo}</b> 자리를 원해요. ${SP_WHERE[d.slot] || ''}. 해마다 <b>${man(d.per)}</b> × ${d.years}년${d.post ? `, 가을야구 +${man(d.post)}` : ''}${d.title ? `, 우승 +${man(d.title)}` : ''}.${d.cond ? ` 조건: ${d.cond}.` : ''}${d.hype ? ' 창단 기대감 덕에 온 큰 회사라 짧게 계약해요.' : ''}`;
      if (full) {   // 꽉 찬 진열장: 받으려면 간판 하나를 내보내야 해요
        if (sel === id) { sel = null; kick = null; X.repaint(); return ['바꾸지 않을게요. 제안 봉투는 그대로 두었어요.', '그대로']; }
        sel = id; kick = null; X.repaint(); return [`${info} 진열장이 꽉 찼어요(${s.used}/${s.limit}). 받으려면 <b>내보낼 간판</b>을 하나 누르세요. 계약을 중간에 끝내면 그 계약 1년 금액의 30%가 위약금으로 나가요.`, '간판 고르기'];
      }
      if (sel !== id) { sel = id; X.repaint(); return [`${info} <b>한 번 더 누르면 계약</b>해요.`, '한 번 더!'];
      }
      sel = null; const r = R.sponsorSign(id, s.limit);
      if (r.ok) { X.confetti(); if (X.play) X.play('cheer', 0.4); contractScene(d); setTimeout(() => cer({ kind: 'sponsor', big: d.tier >= 2 || /메인|유니폼/.test(d.slotKo || ''), title: '스폰서 계약', sub: d.name, who: { role: 'sponsor', name: d.name, logo: spLogo(d.name) } }), 1750); }
      X.repaint(); X.hud(); return [r.msg, r.ok ? '계약!' : '자리 없음'];
    }
    return null;
  };

  const lg = money.rooms.ledger;
  lg.tip = '숫자 옆 도장을 누르면 무슨 뜻인지 알려 드려요.';
  lg.cap = () => { const L = R.ledgerInfo(); return L.week == null ? '시즌 전' : `${L.week >= 0 ? '+' : '−'}${man(Math.abs(L.week))}`; };
  // 장부: 왼쪽 = 남은 돈·이번 시즌 들어온 돈(관중·굿즈·스폰서·중계권)·나간 돈(연봉·코치진·시설 유지·기타)
  //       오른쪽 = 주마다 막대, 아래 입장권 가격표(− / +)와 지난 홈경기 관중. 책 귀퉁이 노란 쪽지 = 예산 회의
  let meet = false, mmsg = '';
  lg.paint = (c) => {
    const L = R.ledgerInfo(), F = R.finInfo(), A = (px, py) => c.at(px, py);
    const ink = (x, y, html, cls) => `<div class="pt ${cls}" style="left:${x}px;top:${y}px">${html}</div>`;
    if (meet) return budgetPaper();
    const rin = [['관중', F.inc.ticket], ['굿즈', F.inc.merch], ['스폰서', F.inc.sp], ['중계권', F.inc.tv], ...(F.inc.comp ? [['보상금', F.inc.comp]] : [])], rout = [['연봉', F.exp.sal], ['코치진', F.exp.staff], ['시설 유지', F.exp.upkeep], ...(F.exp.rel ? [['방출 연봉', F.exp.rel]] : []), ['기타', F.exp.etc]];
    const wk = L.weeks.slice(-7), mx = Math.max(1, ...wk.map((w) => Math.max(w.inc, w.exp))), HH = 74;
    const bars = Array.from({ length: 7 }, (_, i) => wk[i] || null);
    const [bx0, by0] = A(54, 60), [bx1] = A(77, 60), bw = (bx1 - bx0) / 7;
    const st = (x, y, t, cls, key) => { const [px, py] = A(x, y); return `<div class="pt stamp ${cls} tap" data-tap="${key}" style="left:${px}px;top:${py}px">${t}</div>`; };
    const last = F.last ? `지난 홈경기 ${F.last.att.toLocaleString()}명 / ${F.cap.toLocaleString()}석${F.last.sell ? ' 매진!' : ''}` : '첫 홈경기가 지나면 관중을 적어요';
    return ink(...A(24, 31), '이번 시즌 남은 돈', 'pg sm')
      + ink(...A(24, 36), `<img src="${c.M16}u_coin.webp" alt="">${fmt(L.cash)}`, 'pg big')
      + ink(...A(24.5, 42.5), L.week == null ? '첫 경기 주가 지나면 적어요' : `지난주보다 ${L.week >= 0 ? '+' : '−'}${man(Math.abs(L.week))}`, `pg ${L.week == null || L.week >= 0 ? 'up' : 'dn'}`)
      + ink(...A(24.5, 46.5), '올해 들어온 돈', 'pg sm') + ink(...A(37, 46.5), '나간 돈', 'pg sm')
      + rin.map(([n, v], i) => ink(...A(24.5, 50.5 + i * 3.9), `${n}<span class="v g">+${man(v)}</span>`, 'pg row xs')).join('')
      + rout.map(([n, v], i) => ink(...A(37, 50.5 + i * 3.9), `${n}<span class="v r">−${man(v)}</span>`, 'pg row xs')).join('')
      + ink(...A(53, 31), '주마다 들어온 돈 · 나간 돈', 'pg sm')
      + bars.map((w, i) => `<div class="pt bars" style="left:${bx0 + i * bw}px;top:${by0 - 88}px;width:${bw}px;height:88px">${w ? `<i class="a" style="height:${Math.max(2, Math.round(w.inc / mx * HH))}px"></i><i class="b" style="height:${Math.max(2, Math.round(w.exp / mx * HH))}px"></i><span>${w.n}주</span>` : ''}</div>`).join('')
      + ink(...A(53, 64.5), '<i class="lg a"></i>들어온 돈 <i class="lg b"></i>나간 돈', 'pg sm')
      + ink(...A(53, 71), `입장권&nbsp;<b style="font-weight:normal;color:#1b2a52">${F.won.toLocaleString()}원</b>`, 'pg row s2') + st(69, 71.5, '내림', 'r sm', 'tk-') + st(75, 71.5, '올림', 'g sm', 'tk+')
      + ink(...A(53, 76.5), last, 'pg sm')
      + ink(...A(53, 81), `팬 ${fans(L.fans)} · 브랜드 ${L.brand}점`, 'pg sm')
      + st(77.5, 34, '예산<br>회의', 'memo', 'bmeet');
  };
  function budgetPaper() {
    const M = R.budgetMeet(); document.body.classList.add('reading', 'mtg');
    const face = (o) => (o.face === 'clerk' ? '../../assets/ui/chp/clerk.webp?v=2' : faceOf(o.name, 'headScout'));
    const rows = M.ops.map((o) => `<div class="op v${o.act ? 1 : 0}"><img src="${face(o)}" alt=""><span><em>${o.ko} ${o.name} <span class="gr g${o.grade}">${o.grade}</span></em><br>${o.say}</span>${o.act ? `<b class="pk tap" data-tap="${o.act.key}">${o.act.label}</b>` : ''}</div>`).join('');
    return `<div class="pt letter cp mt"><div class="ttl">구단 예산 회의<small>입장권 ${M.F.won.toLocaleString()}원 · 남은 돈 ${man(M.F.cash)}</small></div>${mmsg ? `<div class="note">${mmsg}</div>` : ''}
      <div class="ops">${rows}</div><div class="bt"><b class="tap" data-tap="bx">장부로 돌아가기</b></div></div>`;
  }
  lg.tap = (k) => {
    const L = R.ledgerInfo();
    if (k === 'bmeet') { meet = true; mmsg = ''; X.repaint(); return null; }
    if (k === 'bx') { meet = false; X.repaint(); return ['장부로 돌아왔어요. 노란 쪽지를 누르면 예산 회의를 다시 열어요.', null]; }
    if (k === 'tk+' || k === 'tk-') {
      const r = R.setTicket(k === 'tk+' ? 0.1 : -0.1); if (!r) return ['더는 바꿀 수 없어요. 입장권은 5,000원에서 5만 원 사이예요.', null];
      mmsg = `입장권을 ${r.won.toLocaleString()}원으로 바꿨어요. 다음 홈경기 예상 관중 ${r.est.toLocaleString()}명.`; X.repaint(); if (X.hud) X.hud();
      return [`입장권 <b>${r.won.toLocaleString()}원</b>, 다음 홈경기 예상 <b>${r.est.toLocaleString()}명</b>이에요.`, `${r.won.toLocaleString()}원`];
    }
    if (k.startsWith('go:')) { location.href = `./stadium.html?k=${k.slice(3)}`; return null; }
    if (k === 'brand') return [`브랜드 도장 <b>${L.tierKo}</b>: 구단 브랜드 ${L.brand}점이에요. 점수가 오르면 더 큰 스폰서가 와요. 스폰서 진열장에서 자세히 볼 수 있어요.`, `${L.tierKo} 도장`];
    return [`팬 <b>${fans(L.fans)}</b>: 이기면 팬이 늘고, 팬이 많을수록 관중·굿즈 수입과 브랜드 점수가 올라요.`, '팬 도장'];
  };

  // 경영실 게시판 '이번 주 홈 이벤트': 예시 칸 대신 엔진의 이번 주 이벤트(PROMOS)를 정해요. 비용은 홈 경기 날 장부에서 나가요
  const bd = money.rooms.board, EVK = ['fireworks', 'chimaek', 'family', 'jersey'], EVN = ['불꽃놀이 나이트', '치맥 페스티벌', '가족의 날', '유니폼 증정'];
  const sync = () => { const k = R.promoNow(), i = EVK.indexOf(k); try { localStorage.setItem('proto-ev', JSON.stringify(i >= 0 ? { pick: i } : {})); } catch {} };
  const bp = bd.paint, bt = bd.tap;
  bd.paint = (c) => { sync(); return bp(c); };
  bd.tap = (k, c) => {
    if (!k.startsWith('ev:')) return bt(k, c);
    const i = +k.slice(3), cur = R.promoNow();
    if (cur === EVK[i]) return [`<b>${EVN[i]}</b>는 이미 이번 주 이벤트예요.`, '이미 골랐어요'];
    const err = R.promo(EVK[i]); if (err) return [err, '안 돼요'];
    X.confetti(); X.repaint();
    return [`이번 주 홈 이벤트는 <b>${EVN[i]}</b>! 비서가 포스터를 붙였어요. 비용은 홈 경기 날 장부에 적혀요.`, `${EVN[i]} 결정!`];
  };
}
