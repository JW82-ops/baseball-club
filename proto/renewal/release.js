// 방출 확인 종이 + 면담 계약금 보상 편지 — 이어 하는 게임(rn.js)에서만. hq(선수 카드 뒷면)·stadium(드래프트 방 '구단 정원') 둘 다 써요.
//   방출: 남은 연봉 부담액 · 감독 의견 · 라커룸 영향 · 웨이버 일주일 안내 → '웨이버 공시' 누르면 R.releaseStart
//   보상: 고치기 전 '오늘 면담'에서 계약한 사람 수를 고르면 한 명당 1억(그 면담이 받던 가장 큰 계약금)씩 한 번 돌려드려요
import { headShot, C } from './stadium.js';
import { faceOf } from './hire.js';

const R = () => window.RN;
const won = (m) => { m = Math.round(m || 0); const e = Math.floor(m / 10000), r = m % 10000; return e ? `${e}억${r ? ` ${r.toLocaleString()}만` : ''}` : r ? `${r.toLocaleString()}만` : '0원'; };
const jo = (w, a, b) => { const c = (w || '').charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };
const CSS = `#rlp{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:rgba(20,12,6,.55);opacity:0;transition:opacity .18s}
#rlp.on{opacity:1}
#rlp .pp{position:relative;width:min(470px,92vw);max-height:92vh;overflow:auto;padding:12px 18px 12px;transform:rotate(-.6deg);color:#3e2a14;background:repeating-linear-gradient(#fffaf0 0 25px,#e6dcc4 25px 26px);border:1px solid #c9b48a;border-radius:4px;box-shadow:0 12px 22px rgba(0,0,0,.5)}
#rlp .ttl{display:flex;align-items:center;gap:10px;font-size:17px;color:#1b2a52;border-bottom:1.5px solid #c9b48a;padding-bottom:4px;margin-bottom:6px}
#rlp .ttl i{flex:none;width:44px;height:44px;border-radius:50%;background:#e9cc90 center/118% no-repeat;background-position:50% 30%;border:2px solid #8a5a2c}
#rlp .ttl small{display:block;font-size:12px;color:#8a6a3a}
#rlp .ln{display:flex;align-items:flex-start;gap:8px;font-size:13px;line-height:1.45;background:rgba(255,255,255,.8);border:1.5px solid #c9b48a;border-radius:8px;padding:5px 9px;margin:5px 0}
#rlp .ln b{font-weight:normal;color:#b0362e}
#rlp .ln em{flex:none;font-style:normal;font-size:12px;color:#7a5a3a;width:64px}
#rlp .ln img,#rlp .ln .nf{flex:none;width:32px;height:32px;border-radius:50%;object-fit:cover;background:#d9c39a;border:2px solid #8a5a2c}
#rlp .ln.v-1{border-color:#c0392b;background:#ffece4}#rlp .ln.v1{border-color:#2f7d3a;background:#eef8e6}
#rlp .bt{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}
#rlp .bt b{font-weight:normal;font-size:14px;padding:5px 14px 4px;border-radius:9px;border:2px solid #c9a24a;background:linear-gradient(#fff3d0,#f0d8a0);color:#3e2414;box-shadow:0 2px 0 #8a6a2a;cursor:pointer}
#rlp .bt b.dg{background:linear-gradient(#e2604a,#b0362e);border-color:#7a1f18;color:#fff}
#rlp .bt b.hot{background:linear-gradient(#ffd86a,#f0a830)}
#rlp .bt b:active{transform:translateY(1px);box-shadow:none}
#rlp .nums{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
#rlp .nums b{font-weight:normal;font-size:15px;min-width:44px;text-align:center;padding:5px 8px 4px;border-radius:9px;border:2px solid #c9a24a;background:#fff8e6;cursor:pointer}
#rlp .nums b.on{background:linear-gradient(#ffd86a,#f0a830);border-color:#a8701c}
#rlp .msg{font-size:13.5px;line-height:1.5;margin:6px 0}`;
function paper(html) {
  if (!document.getElementById('rlpcss')) { const s = document.createElement('style'); s.id = 'rlpcss'; s.textContent = CSS; document.head.appendChild(s); }
  document.getElementById('rlp')?.remove();
  const d = document.createElement('div'); d.id = 'rlp'; d.innerHTML = `<div class="pp">${html}</div>`; document.body.appendChild(d);
  requestAnimationFrame(() => d.classList.add('on'));
  const close = () => { d.classList.remove('on'); setTimeout(() => d.remove(), 180); };
  d.addEventListener('click', (e) => { if (e.target === d) close(); });
  return { d, close };
}
const face = (n) => { try { return headShot(n, { cap: C.brick }); } catch { return ''; } };

// 방출 확인 → 웨이버 공시. onDone(result) 은 공시가 끝나면 불려요
window.openRelease = (pid, onDone) => {
  const I = R()?.releaseInfo(pid); if (!I) return;
  const mf = I.mgr.name ? faceOf(I.mgr.name, 'manager') : '';
  const { d, close } = paper(`<div class="ttl"><i style="background-image:url(${face(I.name)})"></i><div>${I.name} 방출<small>${I.pos} · ${I.age}세 · ${I.lvl} · 지금 ${I.grade} · 연봉 ${won(I.salary)} · 계약 ${I.years}년 남음</small></div></div>
    <div class="ln"><em>남은 연봉</em><span>아무도 안 데려가면 <b>${won(I.owed)}</b>을 우리가 다 내요.${I.season ? ' 올해 남은 경기 몫과 남은 계약 해까지 합친 돈이에요.' : ''}</span></div>
    <div class="ln"><em>웨이버</em><span>${I.season ? '공시하고 <b>일주일</b> 동안 다른 구단이 데려갈 수 있어요.' : '지금은 시즌이 아니라서 공시하자마자 결과가 나와요.'} 데려가면 연봉은 그 구단이 내요. ${I.claim}.</span></div>
    <div class="ln v${I.mgr.v}">${mf ? `<img src="${mf}" alt="">` : '<i class="nf"></i>'}<span><em style="display:inline;width:auto">${I.mgr.name ? `감독 ${I.mgr.name}` : '수석코치'}</em><br>"${I.mgr.say}"</span></div>
    <div class="ln v${I.locker.v ? -1 : 1}"><em>라커룸</em><span>${I.locker.t}</span></div>
    <div class="ln"><em>정원</em><span>한 자리가 바로 비어요. 남는 자리 <b style="color:#2c6aa0">${I.roomAfter}</b>.</span></div>
    <div class="bt"><b class="dg" data-a="go">웨이버 공시하기</b><b data-a="no">그만두기</b></div>`);
  d.querySelector('[data-a="no"]').onclick = close;
  d.querySelector('[data-a="go"]').onclick = () => {
    const r = R().releaseStart(pid); if (!r.ok) { close(); return; }
    window.RSND?.play?.('mitt', 0.35);
    const now = r.now;
    const txt = now ? (now.to ? `<b>${now.to}</b>${jo(now.to, '이', '가')} <b>${r.name}</b>${jo(r.name, '을', '를')} 데려갔어요. 남은 연봉은 그 구단이 내요.` : `데려간 구단이 없어서 <b>${r.name}</b>${jo(r.name, '과', '와')} 작별했어요. 남은 연봉 <b>${won(now.paid)}</b>을 냈어요.`)
      : `<b>${r.name}</b>${jo(r.name, '을', '를')} 웨이버에 올렸어요. 일주일 뒤 결과가 주간 브리핑에 나와요. 아무도 안 데려가면 <b>${won(r.owed)}</b>을 내요.`;
    d.querySelector('.pp').innerHTML = `<div class="ttl"><i style="background-image:url(${face(r.name)})"></i><div>웨이버 공시<small>${r.name}</small></div></div><div class="msg">${txt}</div><div class="bt"><b class="hot" data-a="ok">확인</b></div>`;
    d.querySelector('[data-a="ok"]').onclick = () => { close(); onDone && onDone(r); };
  };
};

// 면담 계약금 보상 편지 (예전 저장 한 번)
window.openIvComp = (onDone) => {
  if (!R()?.ivCompPending()) return false;
  let n = 1;
  const { d, close } = paper(`<div class="ttl"><i style="background-image:url(../../assets/ui/ch/scout.webp)"></i><div>사과와 보상<small>스카우트 면담실 '오늘 면담'</small></div></div>
    <div class="msg">구단주님, 죄송합니다. 고치기 전 <b>'오늘 면담'</b>에서 계약한 선수는 계약금만 나가고 실제로는 구단에 들어오지 않았어요. 그때 계약금은 따로 적어 둔 기록이 없어서, <b>계약한 사람 수</b>를 알려 주시면 한 명당 그 면담이 받을 수 있던 가장 큰 계약금 <b>1억</b>씩 돌려드릴게요. 한 번만 받을 수 있어요.</div>
    <div class="nums">${[0, 1, 2, 3, 4, 5].map((k) => `<b data-n="${k}" class="${k === n ? 'on' : ''}">${k}명</b>`).join('')}</div>
    <div class="bt"><b class="hot" data-a="go">1명 · 1억 받기</b></div>`);
  const go = d.querySelector('[data-a="go"]');
  d.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => { n = +b.dataset.n; d.querySelectorAll('[data-n]').forEach((x) => x.classList.toggle('on', x === b)); go.textContent = n ? `${n}명 · ${n}억 받기` : '계약한 적 없어요'; }));
  go.onclick = () => {
    const r = R().ivCompensate(n); window.RSND?.play?.(r && r.amt ? 'applause' : 'mitt', 0.4);
    d.querySelector('.pp').innerHTML = `<div class="msg">${r && r.amt ? `보상금 <b>${r.amt / 10000}억</b>을 구단 금고에 넣었어요. 경영실 장부에 <b>보상금</b>으로 적혀요.` : '알겠습니다. 보상 없이 마무리할게요.'}</div><div class="bt"><b class="hot" data-a="ok">확인</b></div>`;
    d.querySelector('[data-a="ok"]').onclick = () => { close(); onDone && onDone(r); };
  };
  return true;
};
