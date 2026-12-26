// 그림 캐릭터 (Higgsfield 그림을 오려 낸 것) — 방 담당자(팀장·비서·코치 등)와 캠프 장면의 선수.
// 3D 몸은 숨기고(그림자만 남김) 같은 자리·같은 키로 그림을 세워요. 숨 쉬듯 들썩이고, 눈을 깜빡이고, 말할 때 고개를 까딱여요.
// 캠프 선수는 동작 그림 2~3장을 번갈아 보여 줘요. 그림: assets/ui/spr/*.webp, 담당자 얼굴 배지: assets/ui/chp/*.webp
import { rigLayer } from './rig.js?v=4';
export const SPR = '../../assets/ui/spr/';
const SV = '.webp?v=4';   // 그림을 고치면 숫자를 올려요 (폰에 저장된 예전 그림 대신 새 그림을 받게) — 12/25 손 개수 고침
// 담당자 → 그림 조립 캐릭터 (얼굴 고정: 어느 장소에서든 같은 얼굴). 비서 한별·민재는 고른 그림 그대로 둬요.
export const STAFFRIG = {
  scout: { fix: 's09', wear: 'suit', hat: 'hair' }, clerk: { fix: 's01', wear: 'cardi', hat: 'hair' }, agent: { fix: 's07', wear: 'suit', hat: 'hair' },
  keeper: { fix: 's11', wear: 'vest', hat: 'hair' }, shop: { fix: 's10', wear: 'apron', hat: 'hair' },
  cond: { fix: 'k38', wear: 'med', cap: 0x2fa39a }, fut: { fix: 'k50', wear: 'jack', cap: 0x24345c, shirt: 0x24345c },
  camp: { fix: 'k32', wear: 'jack', cap: 0x24345c, shirt: 0x24345c }, pcoach: { fix: 'k49', wear: 'jack', cap: 0x24345c, shirt: 0x24345c },
  mgr: { fix: 'k10', wear: 'jack', cap: 0x24345c, shirt: 0x24345c },
};
const W = { scout: 380, sec_f: 345, sec_m: 315, clerk: 289, agent: 331, keeper: 401, cond: 393, fut: 400, camp: 399, pcoach: 387, shop: 372, mgr: 387 };
const BLINK = new Set(['sec_f', 'sec_m']);   // 눈 감은 그림이 있는 건 비서 둘뿐 (다른 담당자는 새 얼굴 그림)
// 사람: 한 장 + (눈 감은 그림). h = 3D 캐릭터 크기(s) 대비 그림 키
export const PAINT = {};
for (const k of Object.keys(W)) PAINT[k] = { key: k, f: [k], b: BLINK.has(k) ? k + '_b' : null, h: 1.5, staff: 1 };
// 캠프 동작: f = 그림들, seq = [그림 번호, 초] 차례로 되풀이 (move = 움직일 때만 넘김)
const act = (base, n, seq, o = {}) => ({ key: base, f: Array.from({ length: n }, (_, i) => base + i), seq, h: o.h || 1.55, move: !!o.move });
Object.assign(PAINT, {
  walkA: act('walkA', 3, [[0, 0.16], [1, 0.12], [2, 0.16], [1, 0.12]], { move: 1 }),
  walkB: act('walkB', 3, [[0, 0.16], [1, 0.12], [2, 0.16], [1, 0.12]], { move: 1 }),
  run: act('run', 3, [[0, 0.11], [1, 0.09], [2, 0.11], [1, 0.09]], { move: 1 }),
  fan: act('fan', 2, [[0, 0.32], [1, 0.32]]),
  swing: act('swing', 3, [[0, 1.0], [1, 0.14], [2, 0.7]]),
  catch: act('catch', 2, [[0, 0.7], [1, 1.0]]),
  stretch: act('stretch', 2, [[0, 1.1], [1, 1.1]]),
  curl: act('curl', 2, [[0, 0.75], [1, 0.75]]),
  mascot: act('mascot', 4, [[0, 0.55], [1, 0.35], [2, 0.45], [1, 0.3], [3, 0.6]], { h: 1.75 }),   // 매화봉 (그림): 손 흔들기·만세·춤·인사
});
// 일하는 자세 그림 (사람 한 장 통째로): 앉아 장부 쓰기·뒤돌아 게시판에 사진 꽂기·진열장에 트로피 놓기·옆으로 서서 전화·서류 나르기·판서.
// 조립 캐릭터로 바꾸지 않고 그림 그대로 세워요. 숨쉬기만 아주 조금 (실내는 거의 정지)
export const WORK = {
  w_ledger: 1.38, w_pin: 1.5, w_trophy: 1.5, w_phone: 1.55, w_files: 1.5, w_point: 1.5,                    // 직원: 장부·게시판·진열장·휴대폰·서류 나르기·판서
  u_meet: 1.38, u_sofa: 1.38, u_laptop: 1.38, u_hand: 1.5, u_mobile: 1.5, u_stool: 1.42,                     // 직원: 회의·소파·노트북·서류 건네기·휴대폰·뒤돌아 앉기
  p_squat: 1.2, p_curl: 1.5, p_stretch: 1.05, p_lie: 0.78, p_towel: 1.25, p_eat: 1.25,                       // 실내 선수(회색 훈련복)
  p_bat: 1.45, p_grip: 1.5, p_watch: 1.3, p_phone: 1.32, p_locker: 1.5, s_trainer: 1.35,
};
for (const [k, h] of Object.entries(WORK)) PAINT[k] = { key: k, f: [k], b: null, h, whole: 1 };
// 앉은 그림 중 의자가 안 그려진 것: 엉덩이 밑에 작은 나무 벤치를 놓아요 (허공에 앉은 듯 보이지 않게). 값 = 앉는 높이(그림 키 비율)
const SEAT = {};   // 그림에 없는 벤치는 더 놓지 않아요 (앉는 사람은 그림 속 의자·소파 자리에만)
for (const [k, v] of Object.entries(SEAT)) if (PAINT[k]) PAINT[k].seat = v;
// 캠프 장면: 3D 동작 → 그림 동작 (여러 개면 사람마다 번갈아)
export const CAMP_ACT = { carry: ['walkA', 'walkB'], walk: ['walkA', 'walkB'], run: ['run'], fan: ['fan'], swing: ['swing'], catch: ['catch'], medball: ['catch'], stretch: ['stretch'], squat: ['curl'], lift: ['curl'], curl: ['curl'], coach: ['camp'], talk: ['camp'] };
export function preload(keys) { for (const k of keys) { const p = PAINT[k]; if (!p) continue; for (const f of [...p.f, p.b].filter(Boolean)) { const i = new Image(); i.src = SPR + f + SV; } } }

// 그림 층: createLife 의 판(host) 위에 겹쳐요. 사람마다 <img> 하나, 매 장면 위치·크기를 3D 자리에서 받아요.
export function paintLayer(host, stage) {
  const L = document.createElement('div');
  L.className = 'plife';
  L.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;isolation:isolate';   // 사람마다 z-index를 줘도 이 층 안에서만: 책상 앞판(fore) 아래에 머물러요
  host.appendChild(L);
  const live = new Map();
  const RG = rigLayer(L, stage);   // 그림 조립 캐릭터 (rig.js): 담당자 그림이 없는 사람 모두
  return {
    rig(a, look, seed) { return RG.add(a, look, seed); },
    add(a, key) {
      const p = PAINT[key]; if (!p) return false;
      const el = document.createElement('img'); el.alt = ''; el.draggable = false; el.dataset.k = key;
      el.style.cssText = 'position:absolute;width:auto;transform-origin:50% 100%;will-change:transform;filter:drop-shadow(0 2px 2px rgba(40,24,10,.25))';
      el.src = SPR + p.f[0] + SV;
      let bench = null;
      if (p.seat) { bench = document.createElement('i'); bench.style.cssText = 'position:absolute;transform:translate(-50%,0);border-radius:4px 4px 2px 2px;background:linear-gradient(#b07a46 0 38%,#7a4f2a 38% 52%,transparent 52%),linear-gradient(90deg,transparent 10%,#6a4322 10% 18%,transparent 18% 82%,#6a4322 82% 90%,transparent 90%);box-shadow:0 2px 2px rgba(40,24,10,.25)'; L.appendChild(bench); }
      L.appendChild(el);
      const r = { el, bench, p, cur: p.f[0], fi: 0, ft: Math.random() * 0.5, bt: 1.5 + Math.random() * 3, blink: 0, nod: 0, nt: 2 + Math.random() * 4, ox: null, oy: null, dir: 1, mv: 0 };
      live.set(a, r); place(a, r, 0, 0);   // 그리기 전에도 제 자리·제 키로 (첫 화면이 늦게 그려져도 크게 보이지 않게)
      return true;
    },
    clear() { live.forEach((r) => { r.el.remove(); r.bench?.remove(); }); live.clear(); RG.clear(); },
    drop(a) { const r = live.get(a); if (r) { r.el.remove(); r.bench?.remove(); live.delete(a); } RG.drop(a); },
    has(a) { return live.has(a); },
    sync(dt, T) { for (const [a, r] of live) place(a, r, dt, T); RG.sync(); },
    dispose() { this.clear(); L.remove(); },
  };
  function place(a, r, dt, T) {
      {
        const { p, el } = r;
        if (r.ox == null) { r.ox = a.sx; r.oy = a.sy; }
        const dx = a.sx - r.ox, dy = a.sy - r.oy; r.ox = a.sx; r.oy = a.sy;
        const sp = Math.hypot(dx, dy) / Math.max(dt, 1e-3); r.mv = r.mv * 0.8 + (sp > 4 ? 0.2 : 0);
        if (Math.abs(dx) > 0.05) r.dir = dx > 0 ? 1 : -1; else if (r.mv < 0.3) r.dir = Math.sin(a.yaw || 0) < -0.15 ? -1 : 1;
        // 그림 넘기기
        let name = p.f[0];
        if (p.seq) {
          if (!p.move || r.mv > 0.3) { r.ft += dt; if (r.ft >= p.seq[r.fi][1]) { r.ft = 0; r.fi = (r.fi + 1) % p.seq.length; } }
          else r.fi = 1 % p.seq.length;   // 멈추면 두 발 모은 그림
          name = p.f[p.seq[r.fi][0]];
        }
        // 눈 깜빡임 (사람만)
        if (p.b) { r.bt -= dt; if (r.bt <= 0) { r.blink = 0.13; r.bt = Math.random() < 0.2 ? 0.25 : 2.2 + Math.random() * 3.5; } if (r.blink > 0) { r.blink -= dt; name = p.b; } }
        if (name !== r.cur) { el.src = SPR + name + SV; r.cur = name; }
        // 말할 때 고개 까딱: 누르면 + 말하는 동작이면 가끔
        if (a.pop > 0.2 && r.nod <= 0) r.nod = 0.55;
        if (p.staff && /talk|coach|boss|read/.test(a.act || '')) { r.nt -= dt; if (r.nt <= 0) { r.nod = 0.5; r.nt = 3 + Math.random() * 4; } }
        let rot = 0; if (r.nod > 0) { r.nod -= dt; const k = 1 - Math.max(0, r.nod) / 0.55; rot = Math.sin(k * Math.PI * 2) * 5 * (1 - k * 0.4); }
        const t = T + (a.ph || 0);
        const breath = 1 + Math.sin(t * 2.1) * (p.whole ? 0.008 : 0.018), hop = r.mv > 0.3 ? Math.abs(Math.sin(t * (p.key === 'run' ? 11 : 8))) * 0.04 : 0;
        const h = a.s * p.h * (1 + (a.pop > 0 ? a.pop * 0.2 : 0));
        el.style.height = (h / stage.h * 100).toFixed(3) + '%';
        el.style.left = (a.sx / stage.w * 100).toFixed(3) + '%';
        el.style.top = (a.sy / stage.h * 100).toFixed(3) + '%';
        el.style.zIndex = String(Math.round(a.sy));
        if (r.bench) { const bh = h * p.seat, bw = h * 1.45, b = r.bench; b.style.width = (bw / stage.w * 100).toFixed(3) + '%'; b.style.height = (bh / stage.h * 100).toFixed(3) + '%'; b.style.left = el.style.left; b.style.top = ((a.sy - bh * 1.08) / stage.h * 100).toFixed(3) + '%'; b.style.zIndex = String(Math.round(a.sy) - 1); }
        el.style.transform = `translate(-50%,-100%) translateY(${(-hop * 100).toFixed(2)}%) scale(${r.dir},${breath.toFixed(4)}) rotate(${(rot * r.dir).toFixed(2)}deg)`;
      }
  }
}

// 담당자 얼굴 배지(그림): 숨 쉬듯 들썩, 눈 깜빡임, 말이 바뀌면 고개 까딱. src 가 chp/키.webp 일 때만 깜빡여요.
export function liveBadge(img, tipEl) {
  if (!img || img.dataset.live) return; img.dataset.live = '1';
  if (!document.getElementById('badge-css')) { const c = document.createElement('style'); c.id = 'badge-css'; c.textContent = '@keyframes bnod{0%{rotate:0deg}30%{rotate:-7deg}65%{rotate:4deg}100%{rotate:0deg}}@keyframes bbreath{0%,100%{scale:1 1}50%{scale:1.015 1.03}}img.bbreath{animation:bbreath 3.2s ease-in-out infinite;transform-origin:50% 100%}img.bnod{animation:bnod .5s ease-out;transform-origin:50% 90%}'; document.head.appendChild(c); }
  img.classList.add('bbreath');
  const tick = () => {
    if (!img.isConnected) return;
    const m = /chp\/(\w+?)\.webp/.exec(img.src || ''); const k = m && m[1];
    if (k && BLINK.has(k)) { const o = img.src; img.src = o.replace(/chp\/(\w+?)\.webp/, 'chp/$1_b.webp'); setTimeout(() => { if (/_b\.webp/.test(img.src)) img.src = o; }, 140); }
    setTimeout(tick, 2400 + Math.random() * 3200);
  };
  setTimeout(tick, 1500);
  const nod = () => { img.classList.remove('bbreath', 'bnod'); void img.offsetWidth; img.classList.add('bnod'); setTimeout(() => { img.classList.remove('bnod'); img.classList.add('bbreath'); }, 520); };
  if (tipEl) new MutationObserver(nod).observe(tipEl, { childList: true, characterData: true, subtree: true });
  return nod;
}
