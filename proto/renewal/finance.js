// 경영실 진짜 숫자 — 이어 하는 게임(rn.js)에서만 켜져요. 시험 화면(저장 없음)은 places.js 의 예시 숫자 그대로.
//   스폰서 진열장: 진열장 선반 위에 계약한 회사 간판(법랑 명판), 온 제안(봉투 명판 — 두 번 누르면 계약), 빈 자리,
//                  위 칸엔 구단 브랜드 인증서·우승 트로피·다음 단계 황동 게이지, 아래 칸엔 주간 스폰서 수입 클립보드.
//   장부 방: 남은 돈·지난주 증감·이번 시즌 관중·굿즈·스폰서·연봉, 주마다 들어온 돈·나간 돈 막대, 브랜드·팬 도장.
// 효과·숫자는 본 게임 엔진 그대로 (js/engine/sponsor.js: 제안·계약·매주 지급·시즌 끝 보너스/만료)
// 호출: stadium.html install(PLACES, RN, X)  X = { fmt, tip, confetti, play, repaint, hud }
export function install(PLACES, R, X) {
  const money = PLACES.money; if (!money || !money.rooms) return;
  const fmt = X.fmt, TIER = ['t0', 't1', 't2', 't3'];
  let sel = null;   // 한 번 누른 제안 (한 번 더 누르면 계약)
  const SL = [[30, 49.5], [50, 49.5], [70, 49.5], [30, 66.5], [50, 66.5], [70, 66.5]];
  const man = (n) => (Math.abs(n) >= 10000 ? `${(n / 10000).toFixed(n % 10000 ? 1 : 0)}억` : `${Math.round(n).toLocaleString()}만`);
  const fans = (n) => (n >= 10000 ? `${(n / 10000).toFixed(1)}만 명` : `${Math.round(n).toLocaleString()}명`);
  const pt = (c, x, y, html, cls, key, st = '') => { const [px, py] = c.at(x, y); return `<div class="pt ${cls}${key ? ' tap' : ''}"${key ? ` data-tap="${key}"` : ''} style="left:${px}px;top:${py}px;${st}">${html}</div>`; };

  // 방에 들어갈 때 경리 담당 첫마디도 진짜 숫자로
  Object.defineProperty(money.say, 'ledger', { configurable: true, get: () => { const L = R.ledgerInfo(); return [L.week == null ? '구단주님, 장부예요. 첫 경기 주가 지나면 주마다 적어 드릴게요.' : `구단주님, 이번 주 장부예요. 지난주보다 <b>${man(Math.abs(L.week))}</b> ${L.week >= 0 ? '늘었어요!' : '줄었어요.'}`]; } });
  Object.defineProperty(money.say, 'sponsor', { configurable: true, get: () => { const s = R.sponsorInfo(2); return [s.offers.length ? `스폰서 제안이 <b>${s.offers.length}곳</b>에서 와 있어요. 봉투를 눌러 조건을 보세요!` : '간판을 누르면 계약 내용을 보여 드려요. 이기고 팬이 늘면 제안이 와요.']; } });
  money.stat = (lv, L) => { const s = R.sponsorInfo(L.spon); return { ico: '🤝', txt: `스폰서 ${s.used}/${L.spon}`, label: '경영실' }; };

  const sp = money.rooms.sponsor;
  sp.tip = '간판을 누르면 계약 내용을, <b>제안</b> 봉투를 누르면 조건을 보여 드려요. 한 번 더 누르면 계약해요. 계약한 회사는 <b>경기장 광고판</b>에, 메인 스폰서는 <b>유니폼 가슴</b>에도 이름이 들어가요.';
  sp.cap = (c) => { const s = R.sponsorInfo(c.L.spon); return `스폰서 ${s.used} / ${s.limit}`; };
  sp.paint = (c) => {
    const s = R.sponsorInfo(c.L.spon), free = s.limit - s.used;
    const items = [...s.deals.map((d) => ({ k: 'd', d })), ...s.offers.slice(0, Math.max(0, free)).map((d) => ({ k: 'o', d }))];
    while (items.length < s.limit) items.push({ k: 'e' });
    const plaques = items.slice(0, 6).map((it, i) => {
      const [x, y] = SL[i], d = it.d;
      if (it.k === 'd') return pt(c, x, y, `<b>${d.name}</b><small>${d.slotKo}</small><span class="brass">연 ${man(d.per)} · ${d.left}년 남음</span>${d.condV && R.rank() > d.condV ? `<em class="sign" style="background:#c0392b;color:#fff;border-color:#7a1a12">${d.condV}위 안 조건 · 지금 ${R.rank()}위</em>` : ''}`, `sq ${TIER[d.tier] || 't0'}`, `d:${d.slot}`);
      if (it.k === 'o') return pt(c, x, y, `<i class="env">제안 왔어요</i><b>${d.name}</b><small>${d.slotKo} · ${d.tierKo}</small><span class="brass">연 ${man(d.per)} · ${d.years}년</span>${sel === d.id ? '<em class="sign">한 번 더 누르면 계약</em>' : ''}`, `sq offer${sel === d.id ? ' on' : ''}`, `o:${d.id}`);
      return pt(c, x, y, '<span>빈 자리</span>', 'spq empty', 'empty');
    }).join('');
    // 위 칸: 브랜드 인증서 · 우승 트로피 · 다음 단계 게이지
    const nx = s.next, g = nx ? Math.max(0.04, Math.min(1, (s.brand - nx.from) / Math.max(1, nx.need - nx.from))) : 1;
    const log = s.log.slice(-12), mx = Math.max(1, ...log.map((w) => w.v)), H = 44;
    const bars = log.length ? log.map((w) => `<i style="height:${Math.max(2, Math.round(w.v / mx * H))}px"></i>`).join('') : '<em>첫 주가 지나면 그려져요</em>';
    // 진열장 양쪽 유리문 안쪽에 붙인 종이(화면 어느 높이에서도 보여요): 왼쪽 = 주간 스폰서 수입 그래프, 오른쪽 = 구단 브랜드·다음 단계 게이지
    const top = pt(c, 10.6, 30, `<i class="tape"></i><small>주마다 들어온<br>스폰서 돈</small><div class="sbars">${bars}</div><span>이번 시즌<br><b>${man(s.season)}</b></span><span>계약 합계<br><b>연 ${man(s.perSum)}</b></span>`, 'doorp', 'chart')
      + pt(c, 89.4, 30, `<i class="tape"></i><small>구단 브랜드</small><b class="tier ${TIER[s.tier]}">${s.tierKo}급</b><span>${s.brand}점</span>${nx ? `<i class="gauge"><i style="width:${Math.round(g * 100)}%"></i></i><span>다음 ${nx.ko}급까지<br><b>+${nx.gap}점</b></span>` : '<span>최고 단계</span>'}`, 'doorp r', 'brand');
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
    if (k.startsWith('d:')) {
      const d = s.deals.find((x) => x.slot === k.slice(2)); if (!d) return null;
      return [`<b>${d.name}</b> (${d.tierKo}급) · ${d.slotKo}. 해마다 <b>${man(d.per)}</b>, 계약 ${d.left}년 남았어요. 가을야구 가면 +${man(d.post)}, 우승하면 +${man(d.title)} 더 줘요.${d.cond ? ` 조건: ${d.cond}, 못 하면 시즌 끝에 계약이 끝나요.${d.condV ? ` 지금 <b>${R.rank()}위</b>${R.rank() > d.condV ? '라 이대로면 계약이 끝나요.' : '라 지금은 괜찮아요.'}` : ''}` : ''}`, `연 ${man(d.per)}`];
    }
    if (k.startsWith('o:')) {
      const id = k.slice(2), d = s.offers.find((x) => x.id === id); if (!d) return null;
      if (sel !== id) { sel = id; X.repaint(); return [`<b>${d.name}</b> (${d.tierKo}급)이 <b>${d.slotKo}</b> 자리를 원해요. 해마다 <b>${man(d.per)}</b> × ${d.years}년, 가을야구 +${man(d.post)}, 우승 +${man(d.title)}.${d.cond ? ` 조건: ${d.cond}.` : ''}${d.hype ? ' 창단 기대감 덕에 온 큰 회사라 짧게 계약해요.' : ''} <b>한 번 더 누르면 계약</b>해요.`, '한 번 더!'];
      }
      sel = null; const r = R.sponsorSign(id, s.limit);
      if (r.ok) { X.confetti(); if (X.play) X.play('cheer', 0.4); }
      X.repaint(); X.hud(); return [r.msg, r.ok ? '계약!' : '자리 없음'];
    }
    return null;
  };

  const lg = money.rooms.ledger;
  lg.tip = '숫자 옆 도장을 누르면 무슨 뜻인지 알려 드려요.';
  lg.cap = () => { const L = R.ledgerInfo(); return L.week == null ? '시즌 전' : `${L.week >= 0 ? '+' : '−'}${man(Math.abs(L.week))}`; };
  lg.paint = (c) => {
    const L = R.ledgerInfo(), A = (px, py) => c.at(px, py), s = L.season;
    const ink = (x, y, html, cls) => `<div class="pt ${cls}" style="left:${x}px;top:${y}px">${html}</div>`;
    const rows = [['관중 수입', s.ticket, 'g'], ['굿즈 매출', s.merch, 'g'], ['스폰서', s.sp, 'g'], ['선수 연봉', -s.sal, 'r']];
    const wk = L.weeks.slice(-7), mx = Math.max(1, ...wk.map((w) => Math.max(w.inc, w.exp))), HH = 92;
    const bars = Array.from({ length: 7 }, (_, i) => wk[i] || null);
    const [bx0, by0] = A(54, 66), [bx1] = A(77, 66), bw = (bx1 - bx0) / 7;
    const st = (x, y, t, cls, key) => { const [px, py] = A(x, y); return `<div class="pt stamp ${cls} tap" data-tap="${key}" style="left:${px}px;top:${py}px">${t}</div>`; };
    return ink(...A(24, 32), '이번 시즌 남은 돈', 'pg sm')
      + ink(...A(24, 37.5), `<img src="${c.M16}u_coin.webp" alt="">${fmt(L.cash)}`, 'pg big')
      + ink(...A(24.5, 45), L.week == null ? '첫 경기 주가 지나면 적어요' : `지난주보다 ${L.week >= 0 ? '+' : '−'}${man(Math.abs(L.week))}`, `pg ${L.week == null || L.week >= 0 ? 'up' : 'dn'}`)
      + ink(...A(24.5, 49), '이번 시즌 합계', 'pg sm')
      + rows.map(([n, v, t], i) => ink(...A(24.5, 53 + i * 4.6), `${n}<span class="v ${t}">${v < 0 ? '−' : '+'}${man(Math.abs(v))}</span>`, 'pg row')).join('')
      + ink(...A(53, 32), '주마다 들어온 돈 · 나간 돈', 'pg sm')
      + bars.map((w, i) => `<div class="pt bars" style="left:${bx0 + i * bw}px;top:${by0 - 110}px;width:${bw}px;height:110px">${w ? `<i class="a" style="height:${Math.max(2, Math.round(w.inc / mx * HH))}px"></i><i class="b" style="height:${Math.max(2, Math.round(w.exp / mx * HH))}px"></i><span>${w.n}주</span>` : '<i class="e"></i>'}</div>`).join('')
      + ink(...A(53, 70.5), '<i class="lg a"></i>들어온 돈 <i class="lg b"></i>나간 돈', 'pg sm')
      + ink(...A(53, 76), `구단 브랜드 ${L.brand}점`, 'pg row s2') + st(72, 76.5, L.tierKo[0], '', 'brand')
      + ink(...A(53, 82), `팬 ${fans(L.fans)}`, 'pg row s2') + st(72, 82.5, '팬', 'g', 'fans');
  };
  lg.tap = (k) => {
    const L = R.ledgerInfo();
    if (k === 'brand') return [`브랜드 도장 <b>${L.tierKo}</b>: 구단 브랜드 ${L.brand}점이에요. 점수가 오르면 더 큰 스폰서가 와요. 스폰서 진열장에서 자세히 볼 수 있어요.`, `${L.tierKo}급`];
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
