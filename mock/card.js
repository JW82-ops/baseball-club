// 선수 카드 뒷면 시안 (시험용, 레포에 안 들어감)
window.cardMock = (who, side, tilt) => {
  const P = {
    young: { no: 34, img: 'p4', nm: '한도윤', info: '22세 · 우익수 · 우투우타 · 2년차', chips: [['🌱 성장기', '#2f7d3a'], ['😆 컨디션 좋음', '#e08a1e'], ['피로 20%', '#3b5a9a']], gr: 'C', trait: '노력파 · 큰 경기에 약함',
      rows: [['타격', 'C', 48, [62, 92], 'B~S?'], ['파워', 'D', 34, [50, 80], 'C~A?'], ['주루', 'B', 66, [70, 90], 'B~A?'], ['수비', 'B', 62, [64, 78], 'B~A'], ['어깨', 'C', 46, [52, 76], 'C~B?']],
      graph: [[0, 30], [1, 40], [2, 47]], fc: 'up', scout: 'B', note: '팀장 눈썰미 <b>B</b> · 범위가 한 등급쯤 흔들려요', seal: 0,
      coach: ['타격 코치', '스윙이 몰라보게 좋아졌어요. 아직 끝이 안 보여요!'], f: [['🏋️ 훈련', 1], ['🧢 코치', 1], ['🏟️ 시설 3단계', 1], ['🩹 부상 없음', 1], ['💪 노력파', 1]] },
    vet: { no: 50, img: 'p9', nm: '마준혁', info: '31세 · 지명타자 · 우투좌타 · 9년차', chips: [['🔒 성장 멈춤', '#7a6a4a'], ['🙂 보통', '#e08a1e'], ['🩹 허리 조심', '#a8343a']], gr: 'B', trait: '자존심 셈 · 후배를 잘 챙김',
      rows: [['타격', 'B', 66, [66, 66], '여기까지'], ['파워', 'A', 82, [82, 82], '여기까지'], ['주루', 'D', 34, [34, 34], '여기까지'], ['수비', 'E', 20, [20, 20], '여기까지'], ['어깨', 'C', 48, [48, 48], '여기까지']],
      graph: [[0, 22], [1, 38], [2, 52], [3, 60], [4, 63], [5, 64], [6, 64]], fc: 'flat', scout: 'S', note: '입단 땐 잠재력 <b>S</b>라고 했는데…', seal: 1,
      coach: ['타격 코치', '몇 년째 벽에 부딪힌 듯해요. 이제는 오래 버티는 게 숙제예요.'], f: [['🏋️ 훈련', 1], ['🧢 코치', 1], ['🩹 허리 부상', 0], ['🎂 나이 31', 0], ['😤 자존심', 0]] },
  }[who];
  const css = `
  #cm{position:absolute;inset:0;z-index:50;display:grid;place-items:center;background:radial-gradient(circle at 50% 45%,rgba(20,24,40,.35),rgba(10,12,24,.78));perspective:1400px;font-family:'Cafe24Ssurround','Jua',sans-serif}
  #cm .flip{position:relative;width:660px;height:346px;transform-style:preserve-3d;transition:transform .7s cubic-bezier(.3,1.4,.5,1)}
  #cm .face2{position:absolute;inset:0;backface-visibility:hidden;border-radius:18px;background:linear-gradient(#fdf7e8,#f2e2bf);border:3px solid #a8343a;box-shadow:0 7px 0 #6b2a24,0 14px 26px rgba(0,0,0,.55),inset 0 0 0 4px #fbf1da,inset 0 0 0 5.5px #d9a77f;overflow:hidden}
  #cm .back{transform:rotateY(180deg);background:#f7edd6 repeating-linear-gradient(0deg,transparent 0 21px,rgba(168,52,58,.07) 21px 22px)}
  #cm .x{position:absolute;right:-10px;top:-12px;width:34px;height:34px;border-radius:50%;background:linear-gradient(#c4474d,#a8343a);border:2.5px solid #fff3dc;color:#fff;display:grid;place-items:center;font-size:17px;box-shadow:0 3px 0 #5a161b;z-index:9}
  .fl{position:absolute;left:0;top:0;bottom:0;width:250px;background:radial-gradient(circle at 50% 62%,#fff4d2,#e7bf7d 75%,#c98f4d);border-right:3px dashed rgba(168,52,58,.35)}
  .fl img{position:absolute;left:50%;bottom:0;transform:translateX(-50%);height:250px;filter:drop-shadow(0 8px 6px rgba(80,40,10,.35))}
  .fl .no{position:absolute;right:12px;top:12px;background:#1f2c4a;color:#f6ecd4;border-radius:10px;padding:4px 9px 2px;font-size:16px}
  .gbig{position:absolute;left:12px;top:12px;width:52px;height:52px;border-radius:13px;display:grid;place-items:center;font-size:33px;color:#fff;box-shadow:0 3px 0 rgba(0,0,0,.3),inset 0 -4px 0 rgba(0,0,0,.18);border:2.5px solid #fff6e0}
  .GS{background:linear-gradient(#ff7ab0,#d6377f)}.GA{background:linear-gradient(#ff6b5e,#d23b30)}.GB{background:linear-gradient(#ffb347,#e07b12)}.GC{background:linear-gradient(#7ccd6a,#3e9a3a)}.GD{background:linear-gradient(#6ea7e8,#3a6fc0)}.GE{background:linear-gradient(#a7a7b2,#6d6d7a)}
  .gs{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:7px;color:#fff;font-size:15px;border:2px solid #fff6e0;box-shadow:0 2px 0 rgba(0,0,0,.25);flex:none}
  .fr{position:absolute;left:264px;right:16px;top:14px;bottom:12px}
  .nm{font-size:30px;color:#1f2c4a;line-height:1}.inf{font-size:13px;color:#7a6a4a;margin:6px 0 8px}
  .pill{display:inline-block;color:#fff;border-radius:11px;padding:3px 9px 1px;font-size:12.5px;margin:0 4px 4px 0;box-shadow:0 2px 0 rgba(0,0,0,.2)}
  .st{display:flex;align-items:center;gap:8px;margin:7px 0;font-size:14px;color:#3a2a18}.st>span:first-child{width:34px}
  .bar{flex:1;height:13px;border-radius:7px;background:#e3d2ac;box-shadow:inset 0 2px 3px rgba(0,0,0,.25);position:relative;overflow:hidden}
  .bar i{position:absolute;left:0;top:0;bottom:0;border-radius:7px;background:linear-gradient(90deg,#f39a3d,#c4474d)}
  .tap{position:absolute;right:14px;bottom:12px;background:#1f2c4a;color:#f6ecd4;font-size:13px;border-radius:12px;padding:6px 12px 4px;animation:bob 1.2s ease-in-out infinite alternate}
  @keyframes bob{to{transform:translateY(-4px)}}
  .hd{position:absolute;left:0;right:0;top:0;height:40px;background:linear-gradient(#c4474d,#a8343a);color:#fff;display:flex;align-items:center;gap:10px;padding:0 16px;font-size:18px;border-bottom:3px solid #6b2a24}
  .hd img{height:38px;margin-top:2px}.hd .sm{font-size:12px;opacity:.85;margin-left:auto;background:rgba(0,0,0,.2);border-radius:9px;padding:3px 9px 1px}
  .L{position:absolute;left:16px;top:52px;width:330px}
  .R{position:absolute;left:362px;right:14px;top:52px}
  .t{font-size:13px;color:#a8343a;margin-bottom:4px;display:flex;align-items:center;gap:6px}.t small{color:#7a6a4a;font-size:10.5px}
  .pr{display:flex;align-items:center;gap:7px;margin:6px 0;font-size:13.5px;color:#3a2a18}.pr>span:first-child{width:30px}
  .pb{flex:1;height:14px;border-radius:7px;background:#e3d2ac;box-shadow:inset 0 2px 3px rgba(0,0,0,.25);position:relative}
  .pb i{position:absolute;left:0;top:0;bottom:0;border-radius:7px;background:linear-gradient(90deg,#f39a3d,#c4474d)}
  .pb u{position:absolute;top:-2px;bottom:-2px;border-radius:7px;border:2px dashed #a8343a;background:repeating-linear-gradient(135deg,rgba(168,52,58,.28) 0 4px,transparent 4px 8px);animation:pulse 1.4s ease-in-out infinite alternate}
  .pb b{position:absolute;top:-4px;bottom:-4px;width:4px;border-radius:2px;background:#1b2235;box-shadow:0 0 0 1.5px #fff6e0}
  @keyframes pulse{to{opacity:.55}}
  .rg{width:62px;text-align:right;font-size:12.5px;color:#a8343a}.rg.stop{color:#7a6a4a}
  .sc{margin-top:8px;background:#fff8e6;border:2px solid #d9a77f;border-radius:10px;padding:6px 9px 4px;font-size:12px;color:#5a4428;display:flex;align-items:center;gap:7px;line-height:1.35}.sc b{color:#a8343a;font-weight:normal}
  .gph{height:104px;background:#fffaf0;border:2px solid #d9a77f;border-radius:10px;position:relative}
  .seal{margin-top:8px;height:58px;border-radius:10px;position:relative;display:flex;align-items:center;gap:10px;padding:0 10px;font-size:12.5px;color:#5a4428;line-height:1.35}
  .seal.lock{background:linear-gradient(135deg,#3b2a1c,#5a3e26);color:#f6e3bb;border:2px solid #2a1c10}
  .seal.open{background:#fff3e0;border:2px dashed #a8343a}
  .seal .env{font-size:30px}.seal b{color:#ffcf3d;font-weight:normal}.seal.open b{color:#a8343a}
  .stamp2{position:absolute;right:10px;top:7px;border:3px solid #a8343a;color:#a8343a;border-radius:8px;padding:3px 9px 0;font-size:17px;transform:rotate(-10deg);background:rgba(255,245,225,.7)}
  .fx{margin-top:6px;display:flex;flex-wrap:wrap;gap:4px}.fx span{font-size:11px;border-radius:9px;padding:3px 7px 1px;color:#fff}.fx .up{background:#2f7d3a}.fx .dn{background:#a8343a}
  .ch{position:absolute;left:14px;right:14px;bottom:10px;height:44px;display:flex;align-items:center;gap:8px}
  .ch .fc{width:44px;height:44px;border-radius:50%;border:3px solid #a8343a;background:#f3dfc0 url(../../assets/ui/pa.webp) center 8%/130% auto no-repeat;flex:none;box-shadow:0 3px 4px rgba(0,0,0,.3)}
  .ch .bub{flex:1;background:#fff;border:2.5px solid #3a2208;border-radius:14px;padding:6px 12px 4px;font-size:13.5px;position:relative;box-shadow:0 3px 0 rgba(58,34,8,.3)}
  .ch .bub em{font-style:normal;background:#1f2c4a;color:#f6ecd4;border-radius:6px;font-size:11px;padding:2px 6px 1px;margin-right:6px}
  `;
  const pos = (g) => ({ S: 95, A: 80, B: 64, C: 48, D: 32, E: 18 })[g];
  const front = `<div class="face2"><div class="fl"><img src="../../assets/ui/${P.img}.webp"><div class="gbig G${P.gr}">${P.gr}</div><div class="no">#${P.no}</div></div>
   <div class="fr"><div class="nm">${P.nm}</div><div class="inf">${P.info}</div>${P.chips.map(([t, c]) => `<span class="pill" style="background:${c}">${t}</span>`).join('')}
   ${P.rows.slice(0, 5).map(([n, g, v]) => `<div class="st"><span>${n}</span><div class="bar"><i style="width:${v}%"></i></div><span class="gs G${g}">${g}</span></div>`).join('')}
   <div style="font-size:12.5px;color:#7a6a4a;margin-top:6px">성격 · <span style="color:#1f2c4a">${P.trait}</span></div></div>
   <div class="tap">↻ 카드를 누르면 뒤집혀요</div></div>`;
  // 성장 그래프
  const W = 270, H = 100, n = who === 'young' ? 5 : 8, X = (i) => 18 + i * (W - 36) / (n - 1), Y = (v) => H - 14 - v * 0.95;
  const pts = P.graph.map(([i, v]) => `${X(i)},${Y(v)}`).join(' '), [li, lv] = P.graph[P.graph.length - 1];
  const fan = P.fc === 'up' ? `<polygon points="${X(li)},${Y(lv)} ${X(n - 1)},${Y(92)} ${X(n - 1)},${Y(55)}" fill="rgba(168,52,58,.15)" stroke="#a8343a" stroke-dasharray="4 3"/><text x="${X(n - 1) - 4}" y="${Y(96)}" font-size="15" fill="#a8343a" text-anchor="end">?</text>`
    : `<line x1="${X(li)}" y1="${Y(lv)}" x2="${X(n - 1)}" y2="${Y(lv)}" stroke="#7a6a4a" stroke-dasharray="3 4" stroke-width="2"/>`;
  const labels = (who === 'young' ? ['입단', '1년', '지금', '', ''] : ['입단', '', '3년', '', '5년', '', '7년', '지금']).map((l, i) => l ? `<text x="${X(i)}" y="${H - 1}" font-size="10" fill="#7a6a4a" text-anchor="middle">${l}</text>` : '').join('');
  const graph = `<svg width="${W + 10}" height="${H}" style="position:absolute;left:0;top:0">${[25, 50, 75].map((v) => `<line x1="10" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(168,52,58,.12)"/>`).join('')}${fan}<polyline points="${pts}" fill="none" stroke="#c4474d" stroke-width="3" stroke-linejoin="round"/>${P.graph.map(([i, v]) => `<circle cx="${X(i)}" cy="${Y(v)}" r="4.5" fill="#fff" stroke="#c4474d" stroke-width="2.5"/>`).join('')}${labels}</svg>`;
  const back = `<div class="face2 back"><div class="hd"><span>📋 스카우트 리포트</span><span style="font-size:15px;opacity:.9">#${P.no} ${P.nm}</span><span class="sm">↻ 다시 누르면 앞면</span></div>
   <div class="L"><div class="t">능력과 가능성 <small>진한 막대 = 지금 · 빗금 = 스카우트가 본 가능성</small></div>
    ${P.rows.map(([nn, g, v, [a, b], r]) => `<div class="pr"><span>${nn}</span><div class="pb"><i style="width:${v}%"></i>${a < b ? `<u style="left:${a}%;width:${b - a}%"></u>` : `<b style="left:calc(${v}% - 2px)"></b>`}</div><span class="gs G${g}">${g}</span><span class="rg ${a < b ? '' : 'stop'}">${a < b ? '→ ' + r : '🔒 ' + r}</span></div>`).join('')}
    <div class="sc"><span style="font-size:20px">🔍</span><span>${P.note}<br>${P.seal ? '실제로는 <b>B에서 멈췄어요</b>. 잠재력은 약속이 아니에요.' : '눈썰미 좋은 스카우트를 쓰면 <b>범위가 좁아져요</b>.'}</span></div></div>
   <div class="R"><div class="t">입단 후 성장 <small>${P.fc === 'up' ? '점선 = 앞으로 갈 수 있는 길' : '그래프가 평평해졌어요'}</small></div><div class="gph">${graph}</div>
    <div class="seal ${P.seal ? 'open' : 'lock'}"><span class="env">${P.seal ? '📭' : '✉️'}</span><span>${P.seal ? '봉인 열림 · 진짜 한계는 <b>B</b>였어요' : '<b>진짜 한계</b>는 봉인돼 있어요<br>뛰어 봐야 알아요. S까지 갈 수도, B에서 멈출 수도!'}</span>${P.seal ? '<span class="stamp2">한계 B</span>' : ''}</div>
    <div class="fx">${P.f.map(([t, u]) => `<span class="${u ? 'up' : 'dn'}">${u ? '▲' : '▼'} ${t}</span>`).join('')}</div></div>
   <div class="ch"><div class="fc"></div><div class="bub"><em>${P.coach[0]}</em>${P.coach[1]}</div></div></div>`;
  document.getElementById('cm')?.remove();
  const s = document.getElementById('cmcss') || Object.assign(document.head.appendChild(document.createElement('style')), { id: 'cmcss' }); s.textContent = css;
  const d = document.createElement('div'); d.id = 'cm'; d.innerHTML = `<div style="position:relative"><div class="flip" style="transform:rotateY(${side === 'back' ? 180 : tilt || 0}deg)">${front}${back}</div><div class="x">✕</div></div>`;
  document.getElementById('stage').appendChild(d);
};
