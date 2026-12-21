// 선수 편지 — 이어 하는 게임(rn.js)에서만 켜져요. 비서가 구단 사무실(구단주 책상)에 편지 묶음을 올려 둬요.
//   묶음을 누르면 맨 위 편지가 책상 위에 펼쳐지고(편지지 + 보낸 사람 얼굴 사진 클립), 답은 아래 도장 중에서 골라요.
//   출전 시간·포지션·휴가·주장·사고·결혼·트레이드 제안·기자단·시청·상인회·라이벌 단장 편지가 모두 여기로 와요.
//   답은 본 게임 엔진(resolveMail) 그대로라 선수 기분·관계·팬·돈에 실제로 반영돼요. 2주 안에 답이 없으면 엔진이 거절로 처리해요.
// 호출: stadium.html install(PLACES, R, X)  X = { tip, play, repaint, bubble }
import { headShot, C } from './stadium.js';

export function install(PLACES, R, X) {
  const O = PLACES.office; if (!O) return;
  const st = { open: null, i: 0 };
  // 책상 위 편지 묶음 자리 (단계별 그림의 책상 윗면, 그림 %)
  const STACK = { 1: [44, 84], 2: [38, 73.5], 3: [40, 81], 4: [47, 86], 5: [38, 84] };
  const need = () => R.letters().filter((l) => l.need);
  const face = (l) => (l.pid ? headShot(l.who, { cap: C.brick }) : null);
  const esc = (s) => String(s || '').replace(/</g, '&lt;');

  const oPaint = O.paint, oTap = O.tap;
  O.paint = (c) => {
    let s = oPaint ? oPaint(c) : '';
    const L = R.letters(); if (!L.length) st.open = null;
    document.body.classList.toggle('reading', !!(st.open && L.length)); if (!L.length) return s;
    const n = L.filter((l) => l.need).length, lv = c.lv || 1, [sx, sy] = c.at(...(STACK[lv] || STACK[1]));
    if (!st.open) {
      const soon = L.filter((l) => l.need && l.left <= 1).length;
      s += `<div class="pt envs tap" data-tap="lt" style="left:${sx}px;top:${sy}px">${L.slice(0, 3).map((_, i) => `<i style="--k:${i}"></i>`).join('')}<b>편지 ${L.length}통</b>${n ? `<small>${soon ? `답장 기한 ${soon}통 이번 주까지` : `답장 기다리는 편지 ${n}통`}</small>` : '<small>새 소식</small>'}</div>`;
      return s;
    }
    const l = L.find((x) => x.id === st.open) || L[0]; st.open = l.id;
    const f = face(l), k = L.indexOf(l);
    s += `<div class="pt letter">
      <div class="lh">${f ? `<span class="ph"><img src="${f}" alt=""><i class="clip"></i></span>` : ''}<div><small>보낸 사람</small><b>${esc(l.who)}</b>${l.pos ? `<small>${l.pos}${l.age ? ` · ${l.age}살` : ''}</small>` : ''}</div>
        <span class="ttl">${esc(l.subject)}</span></div>
      <p>${esc(l.body)}</p>
      ${l.need ? `<div class="stamps">${l.choices.map((ch, i) => `<div class="stp tap" data-tap="la:${i}" style="--r:${[-3, 2, -1.5][i] || 0}deg"><b>${esc(ch.label)}</b>${ch.sub ? `<small>${esc(ch.sub)}</small>` : ''}</div>`).join('')}</div>
        <span class="due">${l.left <= 1 ? '이번 주 안에 답장해야 해요' : `답장 기한 ${l.left}주`}</span>`
        : '<div class="stamps"><div class="stp tap" data-tap="la:-1"><b>잘 읽었어요</b></div></div>'}
      <span class="lx tap" data-tap="lx">내려놓기</span>${L.length > 1 ? `<span class="ln tap" data-tap="ln">다음 편지 ▸ <small>${k + 1}/${L.length}</small></span>` : ''}
    </div>`;
    return s;
  };
  O.tap = (k, c) => {
    if (k === 'lt') { const L = R.letters(); st.open = (L.find((x) => x.need) || L[0])?.id || null; X.play && X.play('mitt', 0.35); X.repaint(); return null; }
    if (k === 'lx') { st.open = null; X.repaint(); return null; }
    if (k === 'ln') { const L = R.letters(), i = L.findIndex((x) => x.id === st.open); st.open = L[(i + 1) % L.length].id; X.repaint(); return null; }
    if (k.startsWith('la:')) {
      const L = R.letters(), l = L.find((x) => x.id === st.open); if (!l) return null;
      const idx = +k.slice(3), msg = R.letterAnswer(l.id, idx), left = R.letters();
      st.open = left.find((x) => x.need)?.id || null;
      X.play && X.play('mitt', 0.6); X.repaint();
      if (idx < 0) return [left.length ? '다음 편지도 있어요.' : '편지를 다 읽었어요.', '읽음'];
      return [`${msg || '답장을 보냈어요.'}${left.some((x) => x.need) ? ' 다음 편지를 펼쳐 둘게요.' : ' 답장할 편지는 다 처리했어요!'}`, `${l.choices[idx]?.label || '답장'}`];
    }
    return oTap ? oTap(k, c) : null;
  };
  // 비서 말: 답장 기다리는 편지가 있으면 먼저 알려 줘요
  const oTips = O.tips;
  O.tips = new Proxy(oTips || {}, { get: (t, key) => { const base = t[key] || []; const n = need().length; return n ? [`구단주님, 선수들 편지가 <b>${n}통</b> 와 있어요. 책상 위 <b>편지 묶음</b>을 눌러 답장해 주세요. 2주 안에 답이 없으면 거절한 걸로 알아요.`, ...base] : base; } });
}
