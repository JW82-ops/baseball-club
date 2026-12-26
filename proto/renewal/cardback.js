// 선수 카드 뒤집기 — 앞면(지금 모습) / 뒷면(스카우트 리포트)
// 시험용(proto). 본 게임 데이터는 건드리지 않고, 선수 이름으로 정해지는 숨은 값으로 보여 줘요.
// 뒷면: 지금 등급 막대 + 스카우트가 본 가능성 범위(빗금) + 성장 그래프 + 봉인된 진짜 한계 + 영향 칩 + 코치 한마디
(() => {
  const PCT = { S: 95, A: 80, B: 64, C: 48, D: 32, E: 18 };
  const PKO = { FB: '포심', SI: '싱커', SL: '슬라이더', FK: '포크', CH: '체인지업', CU: '커브' };   // 투수 카드 뒷면 구종 등급
  const GR = (v) => (v >= 88 ? 'S' : v >= 72 ? 'A' : v >= 56 ? 'B' : v >= 40 ? 'C' : v >= 25 ? 'D' : 'E');
  // 이름으로 고정되는 난수 (다시 열어도 같은 선수는 같은 결과)
  const rng = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
  const FACS = () => { try { return JSON.parse(localStorage.getItem('proto-fac')) || {}; } catch { return {}; } };
  // 스카우트 눈썰미: 면담실 단계(1 컨테이너 · 2 면담실 · 3 데이터 라운지)가 높을수록 가능성 범위가 좁게 보여요
  const EYE = [null, { g: 'C', w: 26, txt: '범위가 두 등급쯤 흔들려요' }, { g: 'B', w: 16, txt: '범위가 한 등급쯤 흔들려요' }, { g: 'A', w: 8, txt: '범위가 꽤 정확해요' }];

  function build(p) {
    const r = rng(p.name), age = p.age, yrs = Math.max(1, Math.min(12, age - 20 + Math.floor(r() * 2)));
    const eyeLv = Math.min(3, Math.max(1, +FACS().scout || 1)), eye = EYE[eyeLv];
    const clubLv = +FACS().clubhouse || 1;
    const stalled = age >= 30 || (age >= 27 && r() < 0.4);
    const rows = p.stats.map(([n, g]) => {
      const v = PCT[g] + Math.round((r() - 0.5) * 6);
      // 진짜 한계(숨은 값): 어릴수록 많이 남고, 운이 나쁘면 일찍 멈춰요
      const room = stalled ? 0 : Math.round((age <= 23 ? 38 : age <= 26 ? 24 : 12) * (0.25 + r() * 0.95));
      const cap = Math.min(98, v + room);
      if (stalled || room < 4) return { n, g, v, cap, stop: true };
      // 스카우트가 본 범위: 진짜 한계를 품되 눈썰미만큼 흐려요 (가끔 틀려요)
      const miss = r() < 0.2 ? (r() < 0.5 ? -1 : 1) * eye.w * 0.6 : 0;
      const mid = cap + miss + (r() - 0.5) * eye.w * 0.5;
      const a = Math.max(v + 2, Math.round(mid - eye.w / 2)), b = Math.min(98, Math.max(a + 4, Math.round(mid + eye.w / 2)));
      return { n, g, v, cap, a, b, stop: false };
    });
    const live = rows.filter((x) => !x.stop), avg = (k, L = rows) => L.reduce((s, x) => s + x[k], 0) / L.length;
    const now = avg('v'), capAvg = avg('cap');
    // 입단 후 성장 곡선: 멈춘 선수는 평평해져요
    const pts = []; const n = Math.min(yrs, 8);
    const start = Math.max(12, now - (stalled ? 30 : 8 + yrs * 6) * (0.7 + r() * 0.4));
    for (let i = 0; i <= n; i++) { const t = i / n; const k = stalled ? 1 - Math.pow(1 - t, 3) : t; pts.push(start + (now - start) * k); }
    const potHi = live.length ? GR(avg('b', live)) : GR(capAvg), potLo = live.length ? GR(avg('a', live)) : GR(capAvg);
    const sealGrade = GR(capAvg);
    const once = stalled && r() < 0.7 ? ['S', 'A'][Math.floor(r() * 2)] : null;   // 입단 때 스카우트가 본 잠재력
    const inj = p.traits.some((t) => /부상|허리|난조/.test(t));
    const f = [['🏋️ 훈련', 1], ['🧢 코치', 1], [`🏟️ 시설 ${clubLv}단계`, clubLv >= 3 ? 1 : 0], inj ? ['🩹 부상·난조', 0] : ['🩹 부상 없음', 1]];
    if (age >= 30) f.push([`🎂 나이 ${age}`, 0]); else if (age <= 23) f.push(['🌱 어린 나이', 1]);
    const coach = stalled
      ? ['몇 년째 벽에 부딪힌 듯해요. 이제는 오래 버티는 게 숙제예요.', '지금 실력은 확실해요. 더 크기보단 지키는 시기예요.']
      : age <= 24 ? ['요즘 몰라보게 좋아졌어요. 아직 끝이 안 보여요!', '손이 빨라요. 1년만 지나면 달라질 거예요.'] : ['조금씩 늘고 있어요. 꾸준함이 무기예요.', '한 단계만 더 올라가면 주전 굳히기예요.'];
    return { rows, pts, stalled, eye, eyeLv, potLo, potHi, sealGrade, once, f, coach: coach[Math.floor(r() * coach.length)], coachWho: rows[0].n === '구속' ? '투수 코치' : '타격 코치' };
  }

  const css = `
  #cbk{position:absolute;inset:0;z-index:60;display:grid;place-items:center;background:radial-gradient(circle at 50% 45%,rgba(20,24,40,.35),rgba(10,12,24,.8));perspective:1400px;font-family:'Cafe24Ssurround','Jua',sans-serif;opacity:0;transition:opacity .2s}
  #cbk.on{opacity:1}
  #cbk .wrap{position:relative;transform:scale(.78);transition:transform .25s cubic-bezier(.3,1.5,.5,1)}#cbk.on .wrap{transform:scale(.86)}
  #cbk .flip{position:relative;width:660px;height:346px;transform-style:preserve-3d;transition:transform .7s cubic-bezier(.3,1.3,.5,1);cursor:pointer}
  #cbk .flip.b{transform:rotateY(180deg)}
  #cbk .fc2{transition:visibility 0s linear .3s}#cbk .flip:not(.b) .bk,#cbk .flip.b .fc2:not(.bk){visibility:hidden}#cbk .flip:not(.b) .bk,#cbk .flip.b .fc2:not(.bk){pointer-events:none}   /* 사파리: 뒷면 숨기기가 안 먹을 때도 반쯤 돌았을 때 앞뒤가 바뀌어요 */
  #cbk .fr .nm{position:static;inset:auto;transform:none;background:none;box-shadow:none;border:0;padding:0;margin:0;width:auto;height:auto;display:block;font-size:30px;color:#1f2c4a;line-height:1;text-shadow:none}
  #cbk .ch .bub{position:static;transform:none;z-index:auto;white-space:normal;animation:none}#cbk .ch .bub::after{display:none}
  #cbk .fc2{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:18px;background:linear-gradient(#fdf7e8,#f2e2bf);border:3px solid #a8343a;box-shadow:0 7px 0 #6b2a24,0 14px 26px rgba(0,0,0,.55),inset 0 0 0 4px #fbf1da,inset 0 0 0 5.5px #d9a77f;overflow:hidden;color:#1b2235}
  #cbk .bk{transform:rotateY(180deg);background:#f7edd6 repeating-linear-gradient(0deg,transparent 0 21px,rgba(168,52,58,.07) 21px 22px)}
  #cbk .rel{position:absolute;right:-12px;bottom:-12px;padding:5px 12px 4px;border-radius:9px;background:linear-gradient(#8a7a66,#5e5040);border:2.5px solid #fff3dc;color:#fff;font-size:13.5px;box-shadow:0 3px 0 #3a2e22;z-index:9;cursor:pointer}
#cbk .x{position:absolute;right:-10px;top:-12px;width:34px;height:34px;border-radius:50%;background:linear-gradient(#c4474d,#a8343a);border:2.5px solid #fff3dc;color:#fff;display:grid;place-items:center;font-size:17px;box-shadow:0 3px 0 #5a161b;z-index:9;cursor:pointer}
  #cbk .fl{position:absolute;left:0;top:0;bottom:0;width:250px;background:radial-gradient(circle at 50% 62%,#fff4d2,#e7bf7d 75%,#c98f4d);border-right:3px dashed rgba(168,52,58,.35)}
  #cbk .fl img{position:absolute;left:50%;bottom:-6px;transform:translateX(-50%);height:228px;filter:drop-shadow(0 8px 6px rgba(80,40,10,.35))}
  #cbk .fl .no{position:absolute;right:12px;top:12px;background:#1f2c4a;color:#f6ecd4;border-radius:10px;padding:4px 9px 2px;font-size:16px}
  #cbk .gbig{position:absolute;left:12px;top:12px;width:52px;height:52px;border-radius:13px;display:grid;place-items:center;font-size:33px;color:#fff;box-shadow:0 3px 0 rgba(0,0,0,.3),inset 0 -4px 0 rgba(0,0,0,.18);border:2.5px solid #fff6e0}
  #cbk .GS{background:linear-gradient(#ff7ab0,#d6377f)}#cbk .GS\+{background:linear-gradient(135deg,#fff1a8,#f0b52a 45%,#c97a10);color:#4a2400;letter-spacing:-1px}#cbk .GSS{background:linear-gradient(135deg,#ffe7ff,#b7f0ff 30%,#ffe28a 60%,#ff9ad5);color:#3a1a4a;letter-spacing:-1px;box-shadow:0 0 10px rgba(255,220,120,.9);animation:cbss 2.4s linear infinite}@keyframes cbss{50%{filter:brightness(1.25) saturate(1.3)}}#cbk .GA{background:linear-gradient(#ff6b5e,#d23b30)}#cbk .GB{background:linear-gradient(#ffb347,#e07b12)}#cbk .GC{background:linear-gradient(#7ccd6a,#3e9a3a)}#cbk .GD{background:linear-gradient(#6ea7e8,#3a6fc0)}#cbk .GE{background:linear-gradient(#a7a7b2,#6d6d7a)}
  #cbk .gs{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:7px;color:#fff;font-size:15px;border:2px solid #fff6e0;box-shadow:0 2px 0 rgba(0,0,0,.25);flex:none}
  #cbk .fr{position:absolute;left:264px;right:16px;top:14px;bottom:12px}
  #cbk .nm{font-size:30px;color:#1f2c4a;line-height:1}#cbk .inf{font-size:13px;color:#7a6a4a;margin:6px 0 8px}
  #cbk .pill{display:inline-block;color:#fff;border-radius:11px;padding:3px 9px 1px;font-size:12.5px;margin:0 4px 4px 0;box-shadow:0 2px 0 rgba(0,0,0,.2);background:#1f2c4a}
  #cbk .st{display:flex;align-items:center;gap:8px;margin:8px 0;font-size:14px;color:#3a2a18}#cbk .st>span:first-child{width:34px}
  #cbk .bar{flex:1;height:13px;border-radius:7px;background:#e3d2ac;box-shadow:inset 0 2px 3px rgba(0,0,0,.25);position:relative;overflow:hidden}
  #cbk .bar i{position:absolute;left:0;top:0;bottom:0;border-radius:7px;background:linear-gradient(90deg,#f39a3d,#c4474d)}
  #cbk .tap{position:absolute;right:14px;bottom:12px;background:#1f2c4a;color:#f6ecd4;font-size:13px;border-radius:12px;padding:6px 12px 4px;animation:cbob 1.2s ease-in-out infinite alternate}
  @keyframes cbob{to{transform:translateY(-4px)}}
  #cbk .hd{position:absolute;left:0;right:0;top:0;height:40px;background:linear-gradient(#c4474d,#a8343a);color:#fff;display:flex;align-items:center;gap:10px;padding:0 16px;font-size:18px;border-bottom:3px solid #6b2a24}
  #cbk .hd .sm{font-size:12px;opacity:.85;margin-left:auto;background:rgba(0,0,0,.2);border-radius:9px;padding:3px 9px 1px}
  #cbk .L{position:absolute;left:16px;top:52px;width:330px}#cbk .R{position:absolute;left:362px;right:14px;top:52px}
  #cbk .t{font-size:13px;color:#a8343a;margin-bottom:4px;display:flex;align-items:center;gap:6px}#cbk .t small{color:#7a6a4a;font-size:10.5px}
  #cbk .pr{display:flex;align-items:center;gap:7px;margin:5px 0;font-size:13.5px;color:#3a2a18}#cbk .pr>span:first-child{width:42px;white-space:nowrap}
  #cbk .pb{flex:1;height:14px;border-radius:7px;background:#e3d2ac;box-shadow:inset 0 2px 3px rgba(0,0,0,.25);position:relative}
  #cbk .pb i{position:absolute;left:0;top:0;bottom:0;border-radius:7px;background:linear-gradient(90deg,#f39a3d,#c4474d);width:0;transition:width .8s .5s cubic-bezier(.3,1.2,.5,1)}
  #cbk .pb u{position:absolute;top:-2px;bottom:-2px;border-radius:7px;border:2px dashed #a8343a;background:repeating-linear-gradient(135deg,rgba(168,52,58,.28) 0 4px,transparent 4px 8px);animation:cpul 1.4s ease-in-out infinite alternate}
  #cbk .pb b{position:absolute;top:-4px;bottom:-4px;width:4px;border-radius:2px;background:#1b2235;box-shadow:0 0 0 1.5px #fff6e0}
  @keyframes cpul{to{opacity:.55}}
  #cbk .rg{width:58px;white-space:nowrap;text-align:right;font-size:12.5px;color:#a8343a}#cbk .rg.stop{color:#7a6a4a}
  #cbk .fc2.holo{box-shadow:0 0 0 3px #ffe27a,0 0 18px rgba(255,210,90,.75)}#cbk .hol{position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:5;background:linear-gradient(115deg,transparent 20%,rgba(255,120,220,.22) 35%,rgba(120,240,255,.26) 45%,rgba(255,240,140,.28) 55%,transparent 70%);background-size:250% 100%;mix-blend-mode:screen;animation:holo 3.2s linear infinite}@keyframes holo{from{background-position:120% 0}to{background-position:-120% 0}}#cbk .edr{position:absolute;right:10px;top:8px;z-index:6;display:flex;gap:4px}#cbk .edr span{font-size:11px;padding:1px 7px;border-radius:9px;background:linear-gradient(135deg,#fff3b0,#f0b52a);color:#5a3000;border:1.5px solid #8a5a00;white-space:nowrap}
  #cbk .pch{display:flex;flex-wrap:wrap;gap:3px 9px;margin:3px 0 0;font-size:12px;color:#3a2a18}#cbk .pch span{white-space:nowrap}#cbk .pch .gs{font-size:11px;padding:0 4px}
  #cbk .sc{margin-top:6px;background:#fff8e6;border:2px solid #d9a77f;border-radius:10px;padding:6px 9px 4px;font-size:12px;color:#5a4428;display:flex;align-items:center;gap:7px;line-height:1.35}#cbk .sc b{color:#a8343a;font-weight:normal}
  #cbk .gph{height:104px;background:#fffaf0;border:2px solid #d9a77f;border-radius:10px;position:relative;overflow:hidden}
  #cbk .seal{margin-top:8px;height:58px;border-radius:10px;position:relative;display:flex;align-items:center;gap:10px;padding:0 10px;font-size:12.5px;line-height:1.35}
  #cbk .seal.lock{background:linear-gradient(135deg,#3b2a1c,#5a3e26);color:#f6e3bb;border:2px solid #2a1c10}
  #cbk .seal.open{background:#fff3e0;border:2px dashed #a8343a;color:#5a4428}
  #cbk .seal .env{font-size:30px}#cbk .seal b{color:#ffcf3d;font-weight:normal}
  #cbk .stamp2{position:absolute;right:10px;top:7px;border:3px solid #a8343a;color:#a8343a;border-radius:8px;padding:3px 9px 0;font-size:17px;transform:rotate(-10deg);background:rgba(255,245,225,.7)}
  #cbk .flip.b .stamp2{animation:cstamp .45s .7s both cubic-bezier(.3,1.6,.5,1)}
  @keyframes cstamp{from{transform:rotate(-10deg) scale(2.4);opacity:0}}
  #cbk .fx{margin-top:6px;display:flex;flex-wrap:wrap;gap:4px}#cbk .fx span{font-size:11px;border-radius:9px;padding:3px 7px 1px;color:#fff}#cbk .fx .up{background:#2f7d3a}#cbk .fx .dn{background:#a8343a}
  #cbk .ch{position:absolute;left:14px;right:14px;bottom:10px;height:44px;display:flex;align-items:center;gap:8px}
  #cbk .ch .fc{width:44px;height:44px;border-radius:50%;border:3px solid #a8343a;background:#f3dfc0 url(../../assets/ui/chp/camp.webp?v=2) center 8%/130% auto no-repeat;flex:none;box-shadow:0 3px 4px rgba(0,0,0,.3)}
  #cbk .ch .bub{flex:1;background:#fff;border:2.5px solid #3a2208;border-radius:14px;padding:6px 12px 4px;font-size:13.5px;box-shadow:0 3px 0 rgba(58,34,8,.3)}
  #cbk .tabs{display:flex;gap:4px;margin-left:auto}#cbk .tabs b{font-weight:normal;font-size:13px;padding:4px 12px 2px;border-radius:10px;background:rgba(0,0,0,.22);color:#ffe9e0;cursor:pointer}#cbk .tabs b.on{background:#fff6e0;color:#a8343a;box-shadow:0 2px 0 #6b2a24}
  #cbk .hd .sm2{font-size:11px;opacity:.8}
  #cbk .HS{position:absolute;left:14px;right:14px;top:50px;bottom:10px;display:none}#cbk .bk.his .HS{display:block}#cbk .bk.his .L,#cbk .bk.his .R,#cbk .bk.his .ch{display:none}
  #cbk .jn{position:absolute;left:0;top:0;width:214px;height:58px;border:2.5px solid #a8343a;border-radius:10px;background:#fff8e6;padding:5px 10px 0 60px;line-height:1.25;color:#3a2a18;transform:rotate(-1deg)}
  #cbk .jn i{position:absolute;left:7px;top:6px;width:44px;height:44px;border-radius:50%;border:2.5px dashed #a8343a;display:grid;place-items:center;font-style:normal;font-size:11px;color:#a8343a;transform:rotate(-12deg);background:rgba(255,255,255,.6)}
  #cbk .jn small{display:block;font-size:10.5px;color:#7a6a4a}#cbk .jn b{font-weight:normal;font-size:15px;display:block}
  #cbk .py{position:absolute;left:228px;right:0;top:0;height:58px;border:2px solid #d9a77f;border-radius:10px;background:#fffaf0;display:flex;align-items:flex-end;gap:10px;padding:4px 10px 4px}
  #cbk .py .pv{flex:none;line-height:1.2;align-self:center}#cbk .py .pv small{display:block;font-size:10.5px;color:#7a6a4a}#cbk .py .pv b{font-weight:normal;font-size:16px;color:#1f2c4a}
  #cbk .py .pbs{flex:1;display:flex;align-items:flex-end;gap:5px;height:46px}#cbk .py .pbs span{flex:1;max-width:38px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;font-size:9.5px;color:#7a6a4a}
  #cbk .py .pbs i{display:block;width:100%;border-radius:4px 4px 0 0;background:linear-gradient(#f3b35f,#c98f4d);min-height:3px}#cbk .py .pbs span.now i{background:linear-gradient(#e0574e,#a8343a)}
  #cbk .tbl{position:relative;margin-top:68px;font-size:13px;color:#3a2a18;border:2px solid #d9a77f;border-radius:10px;background:#fffaf0;overflow:hidden}
  #cbk .tbl .r{display:grid;align-items:center;height:24px;padding:0 8px;border-bottom:1px solid rgba(168,52,58,.12)}#cbk .tbl .r span{text-align:right;white-space:nowrap}#cbk .tbl .r span:nth-child(-n+2){text-align:left}
  #cbk .tbl .r.h{height:22px;background:#a8343a;color:#fff6e0;font-size:11.5px}#cbk .tbl .r.now{background:#fff1d2}#cbk .tbl .r.now span:first-child::after{content:' 진행 중';font-size:10px;color:#a8343a}
  #cbk .tbl .r.tot{border-bottom:0;background:#1f2c4a;color:#f6ecd4;height:26px}#cbk .tbl .r.away span:nth-child(2){color:#7a6a4a}#cbk .tbl .more{font-size:10px;color:#7a6a4a;padding:1px 8px}
  #cbk .chs{margin-top:10px;display:flex;flex-direction:column;gap:6px}#cbk .chs div{display:flex;align-items:center;gap:5px;flex-wrap:nowrap;overflow:hidden;font-size:12px}
  #cbk .chs em{flex:none;font-style:normal;color:#a8343a;width:34px}#cbk .chs .cr em{width:44px}#cbk .chs .cr span{background:#5b6fae}#cbk .chs span{flex:none;border-radius:9px;padding:3px 8px 1px;color:#fff;background:#c98f4d;white-space:nowrap}#cbk .chs .aw span{background:linear-gradient(#e8b23a,#b87d12)}#cbk .chs .ij span{background:#7a5a4a}#cbk .chs span.no{background:none;color:#9a8a70;padding-left:0}
  /* 뒷면 = 서류철에 끼운 스카우트 리포트 (12/26): 흰 판 대신 마닐라 서류철 + 집게, 뒤집으면 조금 작게·뒤 장면이 보이게 */
  #cbk:has(.flip.b){background:radial-gradient(circle at 50% 45%,rgba(20,24,40,.12),rgba(10,12,24,.5))}#cbk.on:has(.flip.b) .wrap{transform:scale(.76)}
  #cbk .bk{overflow:visible;border:0;border-radius:4px 16px 16px 16px;background:#f9f2df repeating-linear-gradient(0deg,transparent 0 21px,rgba(60,90,150,.08) 21px 22px);box-shadow:0 0 0 9px #d3a85c,0 0 0 11px #9a7334,0 12px 24px rgba(0,0,0,.5)}
  #cbk .bk::before{content:'';position:absolute;left:-11px;top:-38px;width:170px;height:30px;border-radius:12px 12px 0 0;background:#d3a85c;box-shadow:0 0 0 2px #9a7334}
  #cbk .bk::after{content:'';position:absolute;left:50%;top:-22px;width:126px;height:34px;margin-left:-63px;border-radius:8px 8px 14px 14px;background:linear-gradient(#f2f5f7,#a9b2ba 55%,#7d868e);box-shadow:0 3px 4px rgba(0,0,0,.35),inset 0 -6px 0 rgba(0,0,0,.12);z-index:7}
  #cbk .bk .hd{background:transparent;color:#3a2a18;border-bottom:2px dashed rgba(154,115,52,.55);top:14px;height:30px}#cbk .bk .hd .sm,#cbk .bk .hd .sm2{display:none}#cbk .bk .hd .tabs{position:static;inset:auto;transform:none;display:flex;margin-left:auto;background:none;box-shadow:none;border:0;padding:0;width:auto;height:auto}
  #cbk .bk .tabs b{background:rgba(154,115,52,.18);color:#6b4a24}#cbk .bk .tabs b.on{background:#a8343a;color:#fff6e0}
  #cbk .bk .L,#cbk .bk .R{top:54px}
  /* 서류 한 장 크기: 뒤집으면 폭 372 · 오른쪽(성장 그래프·봉인)은 '성장' 탭으로 */
  #cbk .flip.b{width:372px}#cbk .bk .R{display:none}#cbk .bk.gr .L{display:none}#cbk .bk.gr .R{display:block;left:16px;right:auto;width:340px}
  #cbk .bk .hd>span:first-child{display:none}#cbk .bk::before{content:'스카우트 리포트';font-size:12px;line-height:30px;padding-left:12px;color:#5a3a12;box-sizing:border-box;width:150px}
  #cbk .bk .tabs b{padding:3px 9px 1px;font-size:12px}#cbk .bk .fx span:nth-child(n+4){display:none}#cbk .bk .ch .bub{font-size:12px;padding:4px 9px 3px;line-height:1.3}
  #cbk .ch .bub em{font-style:normal;background:#1f2c4a;color:#f6ecd4;border-radius:6px;font-size:11px;padding:2px 6px 1px;margin-right:6px}
  `;

  // p: { no, img, name, info, grade, chips:[[txt,color]], age, stats:[[이름, 등급]...], traits:[...] }
  const man = (n) => { const e = Math.floor(n / 10000), m = Math.round(n % 10000); return e ? `${e}억${m ? ` ${m.toLocaleString()}만` : ''}` : `${m.toLocaleString()}만`; };
  // 이력 탭: 입단 경로 도장 · 연봉 막대 · 시즌별 기록 장부 · 수상·부상
  function histPane(h) {
    const cols = `84px 58px repeat(${h.head.length}, 1fr)`, mx = Math.max(1, ...h.pay.map((x) => x.w));
    const row = (r, cls) => `<div class="r ${cls}" style="grid-template-columns:${cols}"><span>${r.s}</span><span>${r.t}</span>${r.cells.map((c) => `<span>${c}</span>`).join('')}</div>`;
    const ct = h.contract ? (h.contract.years > 0 ? `계약 ${h.contract.years}년 남음` : '올해 계약 끝') : '';
    return `<div class="HS">
      <div class="jn"><i>입단</i><small>${h.join.k}</small><b>${h.join.t}</b><small>${h.join.sub || ''}</small></div>
      <div class="py"><div class="pv"><small>지금 연봉</small><b>${man(h.salary)}</b><small>${ct}</small></div>
        <div class="pbs">${h.pay.slice(-7).map((x) => `<span class="${x.now ? 'now' : ''}" title="${man(x.w)}"><i style="height:${Math.max(3, Math.round((x.w / mx) * 34))}px"></i>${x.s}</span>`).join('')}</div></div>
      <div class="tbl"><div class="r h" style="grid-template-columns:${cols}"><span>시즌</span><span>팀</span>${h.head.map((c) => `<span>${c}</span>`).join('')}</div>
        ${h.more ? `<div class="more">그 전 ${h.more}시즌은 통산에 들어 있어요</div>` : ''}${h.rows.map((r) => row(r, `${r.now ? 'now' : ''}${r.us ? '' : ' away'}`)).join('')}
        ${row({ s: '통산', t: `${h.seasons}시즌`, cells: h.tot }, 'tot')}</div>
      <div class="chs"><div class="aw"><em>수상</em>${h.awards.length ? h.awards.map((a) => `<span>${a}</span>`).join('') : '<span class="no">아직 없어요</span>'}</div>
        <div class="ij"><em>부상</em>${h.inj.length ? h.inj.map((a) => `<span>${a}</span>`).join('') : '<span class="no">크게 다친 적 없어요</span>'}</div>${h.chron && h.chron.length ? `<div class="cr"><em>연대기</em>${h.chron.slice(-3).map((a) => `<span>${a}</span>`).join('')}</div>` : ''}</div></div>`;
  }
  window.openCardBack = (p, host, startBack) => {
    if (!document.getElementById('cbkcss')) { const s = document.createElement('style'); s.id = 'cbkcss'; s.textContent = css; document.head.appendChild(s); }
    const D = p.real || build(p); if (p.hist && !D.hist) D.hist = p.hist;
    const holo = p.holo && p.holo.length ? p.holo : null;
    const front = `<div class="fc2${holo ? ' holo' : ''}">${holo ? `<div class="hol"></div><div class="edr">${holo.slice(-3).map((h) => `<span>${h}</span>`).join('')}</div>` : ''}<div class="fl"><img src="${p.imgUrl || `../../assets/ui/${p.img}.webp`}" alt=""${p.imgUrl ? ' style="height:236px;bottom:4px"' : ''}><div class="gbig G${p.grade}">${p.grade}</div><div class="no">#${p.no}</div></div>
     <div class="fr"><div class="nm">${p.name}</div><div class="inf">${p.info}</div>${p.chips.map(([t, c]) => `<span class="pill" style="background:${c}">${t}</span>`).join('')}
     ${p.stats.map(([n, g, v]) => `<div class="st"><span>${n}</span><div class="bar"><i style="width:${v ?? PCT[g]}%"></i></div><span class="gs G${g}">${g}</span></div>`).join('')}
     <div style="font-size:12.5px;color:#7a6a4a;margin-top:6px">특징 · <span style="color:#1f2c4a">${p.traits.join(' · ')}</span></div></div>
     <div class="tap">↻ 카드를 누르면 뒤집혀요</div></div>`;
    const W = 270, H = 100, n = D.pts.length, ext = D.stalled ? 1 : 2, X = (i) => 18 + i * (W - 36) / (n - 1 + ext), Y = D.yr ? (v) => H - 16 - (v - D.yr[0]) / (D.yr[1] - D.yr[0]) * (H - 30) : (v) => H - 16 - v * 0.82;
    const last = n - 1, lx = X(last), ly = Y(D.pts[last]), endX = X(last + ext);
    const capY = D.capTop != null ? Math.max(8, Y(D.capTop)) : Math.max(8, Y(Math.max(...D.rows.map((x) => x.b || x.cap)) - 6)), loY = Y(D.pts[last] + 4);
    const fan = D.stalled ? `<line x1="${lx}" y1="${ly}" x2="${endX}" y2="${ly}" stroke="#7a6a4a" stroke-dasharray="3 4" stroke-width="2"/>`
      : `<polygon points="${lx},${ly} ${endX},${capY} ${endX},${loY}" fill="rgba(168,52,58,.15)" stroke="#a8343a" stroke-dasharray="4 3"/><text x="${endX - 4}" y="${capY + 14}" font-size="15" fill="#a8343a" text-anchor="end">?</text>`;
    const lab = D.lab ? D.lab.map((l, i) => (l ? `<text x="${X(i)}" y="${H - 2}" font-size="10" fill="#7a6a4a" text-anchor="middle">${l}</text>` : '')).join('') : D.pts.map((_, i) => (i === 0 ? '입단' : i === last ? '지금' : (n > 5 && i % 2) ? '' : `${i}년`)).map((l, i) => (l ? `<text x="${X(i)}" y="${H - 2}" font-size="10" fill="#7a6a4a" text-anchor="middle">${l}</text>` : '')).join('');
    const graph = `<svg width="${W + 10}" height="${H}" style="position:absolute;left:0;top:0">${[30, 55, 80].map((v) => `<line x1="10" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(168,52,58,.12)"/>`).join('')}${fan}<polyline points="${D.pts.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}" fill="none" stroke="#c4474d" stroke-width="3" stroke-linejoin="round"/>${D.pts.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="4.5" fill="#fff" stroke="#c4474d" stroke-width="2.5"/>`).join('')}${lab}</svg>`;
    const note = D.note ? D.note : D.stalled
      ? (D.once ? `입단 땐 잠재력 <b>${D.once}</b>라고 봤는데…<br>실제로는 <b>${D.sealGrade}에서 멈췄어요</b>. 잠재력은 약속이 아니에요.` : `성장이 멈췄어요. 진짜 한계는 <b>${D.sealGrade}</b>였어요.<br>이제는 지금 실력을 지키는 게 중요해요.`)
      : `스카우트 눈썰미 <b>${D.eye.g}</b> · ${D.eye.txt}<br>${D.eyeLv < 3 ? '면담실을 키우면 <b>범위가 좁아져요</b>.' : '데이터 라운지 덕분에 <b>거의 정확해요</b>.'}`;
    const back = `<div class="fc2 bk"><div class="hd"><span>📋 스카우트 리포트</span><span style="font-size:15px;opacity:.9">#${p.no} ${p.name}</span><span class="tabs"><b class="tb on" data-tab="rep">리포트</b><b class="tb" data-tab="gr">성장</b>${D.hist ? '<b class="tb" data-tab="his">이력</b>' : ''}</span></div>
     <div class="L"><div class="t">능력과 가능성 <small>진한 막대 = 지금 · 빗금 = 스카우트가 본 가능성</small></div>
      ${D.rows.map((x) => `<div class="pr"><span>${x.n}</span><div class="pb"><i data-w="${x.v}"></i>${x.stop ? `<b style="left:calc(${x.v}% - 2px)"></b>` : `<u style="left:${x.a}%;width:${x.b - x.a}%"></u>`}</div><span class="gs G${x.g}">${x.g}</span><span class="rg ${x.stop ? 'stop' : ''}">${x.stop ? '🔒 멈춤' : `→ ${GR(x.a)}~${GR(x.b)}${D.eyeLv < 3 ? '?' : ''}`}</span></div>`).join('')}
      ${D.pitches && D.pitches.length ? `<div class="pch">구종 ${D.pitches.map((x) => `<span>${PKO[x.p] || x.p} <b class="gs G${x.g}">${x.g}</b></span>`).join('')}</div>` : ''}
      <div class="sc"><span style="font-size:20px">🔍</span><span>${note}</span></div></div>
     <div class="R"><div class="t">${D.gTitle || '입단 후 성장'} <small style="${/년 입단 /.test(D.gTitle || '') ? 'display:none' : ''}">${D.stalled ? '그래프가 평평해졌어요' : '점선 = 앞으로 갈 수 있는 길'}</small></div><div class="gph">${graph}</div>
      <div class="seal ${D.stalled ? 'open' : 'lock'}"><span class="env">${D.stalled ? '📭' : '✉️'}</span><span>${D.stalled ? '봉인이 열렸어요<br>진짜 한계가 나왔어요' : `<b>진짜 한계</b>는 봉인돼 있어요<br>${D.potHi === D.potLo ? `${D.potHi} 정도까지는 클 것 같아요` : `${D.potHi}까지 클지, ${D.potLo}에서 멈출지 몰라요`}`}</span>${D.stalled ? `<span class="stamp2">한계 ${D.sealGrade}</span>` : ''}</div>
      <div class="fx">${D.f.map(([t, u]) => `<span class="${u ? 'up' : 'dn'}">${u ? '▲' : '▼'} ${t}</span>`).join('')}</div></div>
     <div class="ch"><div class="fc"${D.coachImg ? ` style="background-image:url(${D.coachImg});background-size:118%;background-position:50% 30%"` : ''}></div><div class="bub"><em>${D.coachWho}</em>${D.coach}</div></div>${D.hist ? histPane(D.hist) : ''}</div>`;
    document.getElementById('cbk')?.remove();
    const d = document.createElement('div'); d.id = 'cbk';
    d.innerHTML = `<div class="wrap"><div class="flip">${front}${back}</div><div class="x">✕</div></div>`;
    (host || document.body).appendChild(d);
    const flip = d.querySelector('.flip'), fill = () => d.querySelectorAll('.pb i').forEach((i) => (i.style.width = i.dataset.w + '%'));
    const turn = (b) => { flip.classList.toggle('b', b); if (b) fill(); window.cardBackSfx?.(); };
    requestAnimationFrame(() => d.classList.add('on'));
    if (startBack) setTimeout(() => turn(true), 350);
    flip.addEventListener('click', () => turn(!flip.classList.contains('b')));
    d.querySelectorAll('.tabs b').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); const k = b.dataset.tab, bk = d.querySelector('.bk'); bk.classList.toggle('his', k === 'his'); bk.classList.toggle('gr', k === 'gr'); d.querySelectorAll('.tabs b').forEach((x) => x.classList.toggle('on', x === b)); }));
    d.querySelector('.HS .tbl')?.addEventListener('click', (e) => e.stopPropagation());
    const close = () => { d.classList.remove('on'); setTimeout(() => d.remove(), 200); };
    d.querySelector('.x').addEventListener('click', close);
    // 이어 하는 게임: 우리 선수면 카드 아래 '방출' → 확인 종이(남은 연봉·감독 의견·라커룸·웨이버) — release.js
    const RN = window.RN, mine = p.pid && RN?.S?.players?.[p.pid]?.team === RN?.S?.userTeamId;
    if (mine && window.openRelease) { const b = document.createElement('div'); b.className = 'rel'; b.textContent = '방출'; d.querySelector('.wrap').appendChild(b);
      b.addEventListener('click', (e) => { e.stopPropagation(); close(); window.openRelease(p.pid, (r) => window.dispatchEvent(new CustomEvent('rn-released', { detail: r }))); }); }
    d.addEventListener('click', (e) => { if (e.target === d) close(); });
    return { turn, close, data: D };
  };
})();
