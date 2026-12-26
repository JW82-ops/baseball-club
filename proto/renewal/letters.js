// 선수 편지 — 이어 하는 게임(rn.js)에서만 켜져요. 비서가 구단 사무실(구단주 책상)에 편지 묶음을 올려 둬요.
//   묶음을 누르면 맨 위 편지가 책상 위에 펼쳐지고(편지지 + 보낸 사람 얼굴 사진 클립), 답은 아래 도장 중에서 골라요.
//   출전 시간·포지션·휴가·주장·사고·결혼·트레이드 제안·기자단·시청·상인회·라이벌 단장 편지가 모두 여기로 와요.
//   답은 본 게임 엔진(resolveMail) 그대로라 선수 기분·관계·팬·돈에 실제로 반영돼요. 2주 안에 답이 없으면 엔진이 거절로 처리해요.
// 호출: stadium.html install(PLACES, R, X)  X = { tip, play, repaint, bubble }
import { headShot, C } from './stadium.js';
import { faceOf } from './hire.js';

export function install(PLACES, R, X) {
  const O = PLACES.office; if (!O) return;
  if (!document.getElementById('lt-css')) { const css = document.createElement('style'); css.id = 'lt-css'; css.textContent = `
.pt.letter .gr{display:inline-grid;place-items:center;width:17px;height:17px;border-radius:50%;color:#fff;font-size:10px;margin-right:4px;vertical-align:-3px;flex:none}
.pt.letter .vw{position:absolute;right:14px;top:12px;font-size:11px;color:#2c6aa0;border:1.5px solid #2c6aa0;border-radius:9px;padding:2px 8px 1px;background:#fff;z-index:2}
.pt.letter .tcmp{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;margin:4px 0 6px;max-height:112px;overflow:auto}.pt.letter .tcmp small{display:block;font-size:10px;color:#8a6a3a;margin-bottom:1px}
.pt.letter .tc>span:not(.gr){min-width:0;flex:1;overflow:hidden}.pt.letter .tc>span:not(.gr)>b,.pt.letter .tc>span:not(.gr)>small{white-space:nowrap}.pt.letter .tc i{display:block}.pt.letter .tc>.gr{margin-top:1px}.pt.letter .tc{display:flex;align-items:flex-start;gap:3px;background:rgba(255,255,255,.75);border:1.5px solid #c9b48a;border-radius:7px;padding:3px 5px;margin-bottom:3px;font-size:12px;line-height:1.3}.pt.letter .tc b{font-weight:normal}.pt.letter .tc small{font-size:10px;color:#7a6a4a}.pt.letter .tc i{font-style:normal;font-size:9.5px;color:#5a4a3a}
.pt.letter .ops{max-height:118px;overflow:auto;display:flex;flex-direction:column;gap:3px;margin:6px 0}
.pt.letter .op{display:flex;align-items:flex-start;gap:6px;font-size:11px;line-height:1.3;background:rgba(255,255,255,.8);border:1.5px solid #c9b48a;border-radius:8px;padding:3px 6px}.pt.letter .op img,.pt.letter .op .nf{flex:none;width:28px;height:28px;border-radius:50%;object-fit:cover;object-position:50% 30%;background:#e9cc90;border:1.5px solid #8a5a2c}.pt.letter .op .nf{background:rgba(0,0,0,.1);border-style:dashed}
.pt.letter .op em{font-style:normal;color:#7a5a3a;font-size:10px}.pt.letter .op em b{font-weight:normal}.pt.letter .op.v1{border-color:#2f7d3a}.pt.letter .op.v1 em b{color:#2f7d3a}.pt.letter .op.v-1{border-color:#c0392b}.pt.letter .op.v-1 em b{color:#c0392b}.pt.letter .op.no{opacity:.7;border-style:dashed}
.pt.letter .op1{margin:0 0 6px}`; document.head.appendChild(css); }
  const st = { open: null, list: false, pg: 0, view: '' };
  const gr = (g) => (g ? `<span class="gr g${g}">${g}</span>` : '');
  const won = (m) => { m = Math.round(m || 0); const e = Math.floor(m / 10000), r = m % 10000; return e ? `${e}억${r ? ` ${r.toLocaleString()}만` : ''}` : `${r.toLocaleString()}만`; };
  // 트레이드 편지: 오가는 선수 카드 / 선수·트레이드 편지: 코치진 의견 (능력 따라 맞을 수도 틀릴 수도)
  const tcard = (p) => `<div class="tc">${gr(p.grade)}<span><b>${esc(p.name)}</b> <small>${p.pos} ${p.age}세${p.inj ? ` · 부상 ${p.inj}주` : ''}</small><i>연봉 ${won(p.salary)} · ${p.key} · 팀 내 ${p.typeKo} ${p.rank}위</i></span></div>`;
  const VK = { 1: '찬성', 0: '글쎄요', '-1': '반대' };
  const opRow = (o) => `<div class="op v${o.verdict}${o.empty ? ' no' : ''}">${(() => { const f = o.empty || o.info ? null : faceOf(o.name, o.role); return f ? `<img src="${f}" alt="">` : '<i class="nf"></i>'; })()}<span><em>${o.ko}${o.name ? ` ${esc(o.name)}` : ''}${o.grade ? ' ' + gr(o.grade) : ''}${o.empty || o.info ? '' : ` · <b>${VK[o.verdict]}</b>`}</em><br>${esc(o.say)}</span></div>`;
  // 책상 위 편지 묶음 자리 (단계별 그림의 책상 윗면, 그림 %)
  const STACK = { 1: [25, 66], 2: [38, 73.5], 3: [40, 81], 4: [47, 86], 5: [38, 84] };   // 1단계: 감독을 그려 넣은 그림에선 책상 왼쪽 앞에 (감독 몸을 가리지 않게)
  const need = () => R.letters().filter((l) => l.need);
  const face = (l) => (l.pid ? headShot(l.who, { cap: C.brick, pid: l.pid }) : null);
  const esc = (s) => String(s || '').replace(/</g, '&lt;');

  const ST = { need: ['답장 기다림', 'nd'], done: ['답장 완료', 'dn'], auto: ['기한 지남', 'au'], read: ['읽음', 'rd'], sec: ['비서가 정리', 'dn'] };
  const oPaint = O.paint, oTap = O.tap;
  O.paint = (c) => {
    let s = oPaint ? oPaint(c) : '';
    const L = R.letterLog(); if (!L.length) { st.open = null; st.list = false; }
    document.body.classList.toggle('reading', !!((st.open || st.list) && L.length)); if (!L.length) return s;
    const n = L.filter((l) => l.need).length, lv = c.lv || 1, [sx, sy] = c.at(...(STACK[lv] || STACK[1]));
    if (!st.open && !st.list) {
      const soon = L.filter((l) => l.need && l.left <= 1).length;
      s += `<div class="pt envs tap${n ? '' : ' calm'}" data-tap="lt" style="left:${sx}px;top:${sy}px">${L.slice(0, 3).map((_, i) => `<i style="--k:${i}"></i>`).join('')}<b>편지 ${n ? `${n}통` : '함'}</b>${n ? `<small>${soon ? `답장 기한 ${soon}통 이번 주까지` : `답장 기다리는 편지 ${n}통`}</small>` : `<small>지난 편지 ${L.length}통</small>`}</div>`;
      return s;
    }
    if (!st.open) {   // 책상 위에 편지를 쭉 펼쳐요: 보낸 사람 사진 · 제목 · 상태 도장
      s += `<div class="pt lspread"><div class="lsh"><b>편지 ${L.length}통</b>${n ? `<small>답장 기다림 ${n}통</small>` : '<small>모두 처리했어요</small>'}</div>
        <div class="lsg">${L.slice(st.pg * 6, st.pg * 6 + 6).map((l) => { const f = face(l), [t, k] = ST[l.st]; return `<div class="ev tap ${k}" data-tap="lo:${l.id}">${f ? `<img src="${f}" alt="">` : '<i class="sl"></i>'}<span><b>${esc(l.who)}</b><small>${l.st === 'done' && l.ans ? esc(l.ans) : l.st === 'need' && l.choices.length ? (l.left <= 1 ? '이번 주까지 답장' : `${l.left}주 안에 답장`) : esc(l.subject)}</small></span><em>${t}</em></div>`; }).join('')}</div>
        ${L.length > 6 ? `<span class="lp tap" data-tap="lp">${st.pg + 1} / ${Math.ceil(L.length / 6)} · 다음 장 ▸</span>` : ''}<span class="lx tap" data-tap="lx">내려놓기</span></div>`;
      return s;
    }
    const l = L.find((x) => x.id === st.open); if (!l) { st.open = null; return O.paint(c); }
    const f = face(l);
    s += `<div class="pt letter">
      <div class="lh">${f ? `<span class="ph"><img src="${f}" alt=""><i class="clip"></i></span>` : ''}<div><small>보낸 사람</small><b>${esc(l.who)}</b>${l.pos ? `<small>${l.pos}${l.age ? ` · ${l.age}살` : ''}</small>` : ''}</div>
        <span class="ttl">${esc(l.subject)}</span></div>
      ${l.ops && l.ops.length ? `<span class="vw tap" data-tap="lv">${st.view === 'ops' ? '◂ 편지로' : `코치진 의견 ${l.ops.filter((o) => !o.empty && !o.info).length}명 ▸`}</span>` : ''}
      ${st.view === 'ops' && l.ops ? `<div class="ops">${l.ops.map(opRow).join('')}</div>`
        : l.trade ? `<div class="tcmp"><div><small>우리가 보내는 선수</small>${l.trade.give.map(tcard).join('')}</div><div><small>${l.trade.team ? esc(l.trade.team.short) + '에서 ' : ''}받는 선수</small>${l.trade.get.map(tcard).join('')}</div></div>`
        : `<p>${esc(l.body)}</p>${l.ops ? (() => { const m = l.ops.find((o) => o.role === 'manager' && !o.empty) || l.ops.find((o) => !o.empty); return m ? `<div class="op1 v${m.verdict}">${opRow(m)}</div>` : ''; })() : ''}`}
      ${l.need ? `<div class="stamps">${l.choices.map((ch, i) => `<div class="stp tap" data-tap="la:${i}" style="--r:${[-3, 2, -1.5][i] || 0}deg"><b>${esc(ch.label)}</b>${ch.sub ? `<small>${esc(ch.sub)}</small>` : ''}</div>`).join('')}${l.choices.length ? '' : '<div class="stp tap" data-tap="la:-1"><b>잘 읽었어요</b></div>'}</div>
        ${l.choices.length ? `<span class="due">${l.bySec ? '비서가 무난하게 정리했어요' : l.sec ? (l.need ? '한 주 안에 답이 없으면 비서가 정리해요' : '답장 완료') : l.left <= 1 ? '이번 주 안에 답장해야 해요' : `답장 기한 ${l.left}주`}</span>` : ''}`
        : `<div class="stamps"><div class="stp sealed ${ST[l.st][1]}"><b>${ST[l.st][0]}</b>${l.ans ? `<small>${esc(l.ans)}</small>` : l.st === 'auto' ? '<small>2주 안에 답이 없어 거절로 처리됐어요</small>' : ''}</div></div>`}
      <span class="lx tap" data-tap="lx">내려놓기</span><span class="ln tap" data-tap="ln">◂ 편지 목록</span>
    </div>`;
    return s;
  };
  O.tap = (k, c) => {
    if (k === 'lp') { st.pg = (st.pg + 1) % Math.ceil(R.letterLog().length / 6); X.repaint(); return null; }
    if (k === 'lt') { st.list = true; st.open = null; st.pg = 0; X.play && X.play('mitt', 0.35); X.repaint(); return null; }
    if (k === 'lx') { st.open = null; st.list = false; st.view = ''; X.repaint(); return null; }
    if (k === 'lv') { st.view = st.view === 'ops' ? '' : 'ops'; X.repaint(); return null; }
    if (k === 'ln') { st.open = null; st.list = true; st.view = ''; X.repaint(); return null; }
    if (k.startsWith('lo:')) { st.open = k.slice(3); st.view = ''; X.play && X.play('mitt', 0.35); X.repaint(); return null; }
    if (k.startsWith('la:')) {
      const L = R.letterLog(), l = L.find((x) => x.id === st.open); if (!l) return null;
      const idx = +k.slice(3), msg = R.letterAnswer(l.id, idx), left = R.letters().filter((x) => x.need).length;
      if (R.S.rn.lgSigned) {   // 전설 영입: 금빛 계약 장면
        const pid = R.S.rn.lgSigned, P = R.S.players[pid]; R.S.rn.lgSigned = null; R.save();
        if (P) import('./ceremony.js?v=2').then((m) => m.ceremony({ play: X.play, kind: 'legend', big: true, gold: true, title: '전설 영입', sub: `'${P.nick}' ${P.name}`, who: { role: 'player', pid, name: P.name } })).catch(() => {});
      }
      { const H = R.S.rn.lr?.hofShow; if (H && !H.cer) {   // 명예의 전당 헌액 → 구장 은퇴식 (12/25 끊긴 연결 채우기)
        H.cer = 1; R.save();
        import('./ceremony.js?v=3').then((m) => m.ceremony({ play: X.play, kind: 'retire', big: true, retire: true, gold: true, title: H.num != null ? `은퇴식 · ${H.num}번 영구결번` : '은퇴식 · 명예의 전당', sub: H.name, who: { role: 'player', pid: H.pid, name: H.name } })).catch(() => {});
      } }
      if (R.S.rn.chalGo) { X.play && X.play('applause', 0.5); setTimeout(() => { location.href = './play.html?challenge=1'; }, 1400); }   // 새 도전: 새로 맡을 구단 이름 정하러
      st.open = null; st.list = true;
      X.play && X.play('mitt', 0.6); X.repaint();
      if (idx < 0) return ['읽음 도장을 찍었어요.', '읽음'];
      return [`${msg || '답장을 보냈어요.'} 편지에 <b>답장 완료</b> 도장을 찍어 뒀어요.${left ? ` 답장 기다리는 편지가 ${left}통 더 있어요.` : ' 답장할 편지는 다 처리했어요!'}`, `${l.choices[idx]?.label || '답장'}`];
    }
    return oTap ? oTap(k, c) : null;
  };
  // 비서 말: 답장 기다리는 편지가 있으면 먼저 알려 줘요
  const oTips = O.tips;
  O.tips = new Proxy(oTips || {}, { get: (t, key) => { const base = t[key] || []; const n = need().length; return n ? [`구단주님, 선수들 편지가 <b>${n}통</b> 와 있어요. 책상 위 <b>편지 묶음</b>을 눌러 답장해 주세요. 2주 안에 답이 없으면 거절한 걸로 알아요.`, ...base] : base; } });
}
