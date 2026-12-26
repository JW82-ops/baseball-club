// 감독·코치진 월간 보고서 — 이어 하는 게임(rn.js)에서만. 4주마다 비서가 구단 사무실(구단주 책상)에 보고서 파일을 올려 둬요.
//   파일을 누르면 책상 위에 보고서 종이가 펼쳐지고, 위쪽 얼굴을 누르면 감독·타격·투수코치·2군 감독·트레이너·스카우트 팀장 보고를 넘겨 봐요.
//   내용은 엔진 기록 그대로지만, 코치 눈(능력)이 나쁘면 '잘하는·크는·올릴 만한 선수'를 잘못 고를 수 있어요.
// 호출: stadium.html install(PLACES, R, X)  X = { play, repaint }
import { faceOf } from './hire.js';

export function install(PLACES, R, X) {
  const O = PLACES.office; if (!O || !R.staffReport) return;
  const st = { open: false, i: 0 };
  const FILE = { 1: [44, 60], 2: [69, 58], 3: [63, 50], 4: [47, 47], 5: [50, 47] };   // 12/26 밤: 사람까지 그린 사무실 그림에선 창가에 감독이 서 있어서, 사람 사이 빈 벽·책상 위로   // 창가 쪽(비서 말풍선과 사람 자리 피함)
  const gr = (g) => (g ? `<span class="gr g${g}">${g}</span>` : '');
  if (!document.getElementById('rp-css')) { const css = document.createElement('style'); css.id = 'rp-css'; css.textContent = `
.pt.rpfile{transform:translate(-50%,-100%) rotate(3deg);width:92px;padding:16px 6px 6px;background:linear-gradient(#e9d6a6,#d8bf86);border:1.5px solid #9a7a40;border-radius:4px 4px 6px 6px;box-shadow:0 4px 5px rgba(0,0,0,.4);text-align:center;color:#3e2414;font-size:11px;line-height:1.2}
.pt.rpfile:before{content:'';position:absolute;top:-6px;left:50%;width:34px;height:12px;margin-left:-17px;border-radius:4px;background:linear-gradient(#cfcfcf,#8a8a8a);box-shadow:0 1px 1px rgba(0,0,0,.4)}
.pt.rpfile b{display:block;font-weight:normal;font-size:12.5px;color:#1b2a52}.pt.rpfile em{position:absolute;right:-8px;top:-10px;font-style:normal;font-size:10px;color:#fff;background:#c0392b;border-radius:9px;padding:1px 6px;box-shadow:0 2px 2px rgba(0,0,0,.3)}
.pt.letter.rep{top:208px!important;max-height:238px!important}.pt.letter.rep .who{display:flex;gap:5px;margin:0 0 3px;flex-wrap:wrap}.pt.letter.rep .who span{display:flex;flex-direction:column;align-items:center;width:52px;font-size:9.5px;line-height:1.1;color:#6a5a4a;cursor:pointer;opacity:.75}
.pt.letter.rep .who img,.pt.letter.rep .who i{width:30px;height:30px;border-radius:50%;object-fit:cover;object-position:50% 30%;border:2px solid #c9b48a;background:#e9cc90}.pt.letter.rep .who i{background:rgba(0,0,0,.08);border-style:dashed}
.pt.letter.rep .who span.on{opacity:1;color:#1b2a52}.pt.letter.rep .who span.on img,.pt.letter.rep .who span.on i{border-color:#c0392b;box-shadow:0 0 0 2px rgba(192,57,43,.25)}.pt.letter.rep .who span.t1 img{border-color:#2f7d3a}.pt.letter.rep .who span.t-1 img{border-color:#c0392b}
.pt.letter.rep ul{margin:2px 0 4px;padding-left:16px;font-size:12.5px;line-height:19px;max-height:96px;overflow:auto}.pt.letter.rep ul b{font-weight:normal;color:#8b2431}.pt.letter.rep .eye{font-size:10px;color:#8a6a3a}
.pt.letter.rep .gr{display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;color:#fff;font-size:9.5px;margin-left:3px;vertical-align:-3px}`; document.head.appendChild(css); }
  const oPaint = O.paint, oTap = O.tap;
  O.paint = (c) => {
    let s = oPaint ? oPaint(c) : '';
    const r = R.staffReport(); if (!r) return s;
    if (document.body.classList.contains('reading') && !st.open) return s;   // 편지를 읽는 중이면 파일은 잠깐 가려요
    if (!st.open) { const [x, y] = c.at(...(FILE[c.lv || 1] || FILE[1])); return s + `<div class="pt rpfile tap" data-tap="rp" style="left:${x}px;top:${y}px"><b>코치진 보고서</b>${r.month}월째 보고<br>${r.w}승 ${r.l}패${R.reportNew() ? '<em>새 보고</em>' : ''}</div>`; }
    document.body.classList.add('reading');
    const sec = r.secs[st.i] || r.secs[0];
    const who = r.secs.map((x, i) => { const f = x.empty ? null : faceOf(x.name, x.role); return `<span class="tap${i === st.i ? ' on' : ''} t${Math.sign(x.tone || 0)}" data-tap="rs:${i}">${f ? `<img src="${f}" alt="">` : '<i></i>'}${x.ko.replace('트레이닝 코치', '트레이너').replace('스카우트 팀장', '스카우트')}</span>`; }).join('');
    return s + `<div class="pt letter rep"><div class="lh"><div><small>${r.season} 시즌 · ${r.month}번째 달 보고</small><b>감독·코치진 월간 보고서</b></div></div>
      <div class="who">${who}</div>
      <span class="ttl">${sec.ko}${sec.name ? ` ${sec.name}${gr(sec.grade)}` : ''}${sec.empty ? '' : ` <span class="eye">· 보는 눈 ${sec.eye}${sec.eye < 58 ? ' (틀릴 수 있어요)' : ''}</span>`}</span>
      <ul>${sec.lines.map((t) => `<li>${t}</li>`).join('')}</ul>
      ${sec.role === 'futuresMgr' && !sec.empty && !R.pre() ? '<span class="ln tap" data-tap="rmeet" style="right:auto;left:16px">2군 구장 승격 회의 ▸</span>' : ''}<span class="lx tap" data-tap="rx">내려놓기</span><span class="ln tap" data-tap="rn">다음 사람 ▸</span></div>`;
  };
  O.tap = (k, c) => {
    if (k === 'rp') { st.open = true; st.i = 0; R.reportSeen(); X.play && X.play('mitt', 0.35); X.repaint(); return null; }
    if (k === 'rx') { st.open = false; X.repaint(); return null; }
    if (k === 'rmeet') { location.href = './stadium.html?k=futures&meet=1'; return null; }
    if (k === 'rn') { const r = R.staffReport(); st.i = (st.i + 1) % (r ? r.secs.length : 1); X.repaint(); return null; }
    if (k.startsWith('rs:')) { st.i = +k.slice(3); X.repaint(); return null; }
    return oTap ? oTap(k, c) : null;
  };
  const oTips = O.tips;
  O.tips = new Proxy(oTips || {}, { get: (t, key) => { const base = t[key] || []; return R.reportNew() ? ['구단주님, 이번 달 <b>감독·코치진 보고서</b>가 올라왔어요. 책상 위 <b>보고서 파일</b>을 눌러 보세요. 2군 감독 보고도 있어요.', ...base] : base; } });
}
