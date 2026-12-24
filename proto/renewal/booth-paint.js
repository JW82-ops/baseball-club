// 그림 중계석: 경기 화면의 작은 중계 창과 시작·끝 전체 화면을 그림 캐릭터 캐스터·해설로 그려요.
// match.html이 3D 중계석 대신 씀 (?paint=0 이면 예전 3D). 쓰는 법은 3D 중계석과 같아요: speak(who) · mood(m, s) · render(dt)
// 입은 자막 글자를 한 자씩 따라 열고 닫아요 (chr(글자)). 그림은 match-paint와 같은 assets/ui/rig 그림을 씀.
const R = '../../assets/ui/rig/', V = 11;
const NAMES = ['bg_booth', 'caA0', 'caA1', 'caA2', 'caA3', 'caB0', 'caB1', 'caB2', 'caB3', 'catA', 'catB', 'cahand'];
const BW = 1100, BH = 471, DESK = 346, MICS = [[395, 280, 50, 66], [653, 280, 58, 66]];
const SEAT = [318, 790];   // 캐스터(왼쪽) · 해설(오른쪽)
const WIDE = new Set([0, 1, 2, 3, 9, 10]);   // ㅏ ㅐ ㅑ ㅒ ㅘ ㅙ: 입을 크게

export function makePaintBooth(host, { teamName = '', teamColor = '#c8283c' } = {}) {
  const IMG = {}; let left = NAMES.length;
  const ready = new Promise((ok) => { for (const n of NAMES) { const im = new Image(); im.onload = im.onerror = () => { if (--left === 0) ok(); }; im.src = R + n + '.webp?v=' + V; IMG[n] = im; } });
  const cv = document.createElement('canvas'); cv.className = 'pbooth';
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  host.appendChild(cv);
  const g = cv.getContext('2d');
  let t = 0, who = -1, ch = { c: '', at: -9 }, md = { m: '', until: 0 };
  const part = (img, x, y, w, h, rot = 0) => { if (!img || !img.width) return; g.save(); g.translate(x, y); if (rot) g.rotate(rot * Math.PI / 180); g.drawImage(img, -w / 2, -h / 2, w, h); g.restore(); };
  // 입 모양: 0 닫힘 · 1 벌림 · 2 크게 · 3 눈 감음
  function mouth(i) {
    if (who === i && t - ch.at < 0.16) {
      const c = ch.c.codePointAt(0) || 32, f = (t - ch.at) / 0.16;
      if (c >= 0xAC00 && c <= 0xD7A3) { if (f > 0.75) return 0; const j = Math.floor(((c - 0xAC00) % 588) / 28); return WIDE.has(j) ? (md.m === 'hype' && t < md.until ? 2 : 1) : (f < 0.5 ? 1 : 0); }
      return /[0-9A-Za-z!?]/.test(ch.c) && f < 0.6 ? 1 : 0;
    }
    if (md.m === 'sad' && t < md.until && who !== i) return 3;   // 졌을 땐 듣는 사람이 눈을 감고 한숨
    const u = (t + i * 1.7) % 3.7; return u > 1.2 && u < 1.33 ? 3 : 0;   // 가끔 눈 깜빡
  }
  function banner(x0, w) {   // 창틀 위 응원 현수막: 우리 구단 이름
    if (!teamName) return;
    const y = 6, h = 30; g.save();
    g.fillStyle = teamColor; g.strokeStyle = 'rgba(40,20,8,.55)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.lineTo(x0 + w - 8, y + h / 2); g.lineTo(x0 + w, y + h); g.lineTo(x0, y + h); g.lineTo(x0 + 8, y + h / 2); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#fff7e6'; g.font = '19px "Cafe24Ssurround", "Apple SD Gothic Neo", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(`${teamName} 응원 중계석`, x0 + w / 2, y + h / 2 + 1, w - 30); g.restore();
  }
  function render(dt) {
    t += dt || 0;
    const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return;
    const D = Math.min(2, window.devicePixelRatio || 1), W = Math.round(r.width * D), H = Math.round(r.height * D);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const img = IMG.bg_booth; if (!img.width) return;
    const small = r.height < 260;   // 작은 창: 두 얼굴 쪽으로 당겨 보기
    const fw = small ? 860 : BW, fh = small ? 300 : BH;
    const s = Math.max(W / BW, H / BH, Math.min(W / fw, H / fh)), cx = 554, cy = small ? 250 : BH / 2;
    const vx = Math.max(0, Math.min(BW - W / s, cx - W / s / 2)), vy = Math.max(0, Math.min(BH - H / s, cy - H / s / 2));
    g.setTransform(s, 0, 0, s, -vx * s, -vy * s);
    g.drawImage(img, 0, 0, img.width, img.height, 0, 0, BW, BH);
    if (!small) banner(380, 340);
    const hype = md.m === 'hype' && t < md.until, sad = md.m === 'sad' && t < md.until, smug = md.m === 'smug' && t < md.until;
    for (const i of [0, 1]) {
      const A = i === 0, x = SEAT[i], face = A ? 1 : -1, talk = who === i;
      const lean = talk ? Math.sin(t * 3 + i) * 2 : (smug && !A ? -4 : 0), bob = hype ? -Math.abs(Math.sin(t * 7 + i)) * 6 : talk ? -Math.abs(Math.sin(t * 6)) * 2 : Math.sin(t * 2 + i);
      const droop = sad ? 6 : 0;
      part(IMG[A ? 'catA' : 'catB'], x, 352 + bob * 0.4 + droop * 0.5, 158, 168);
      part(IMG[(A ? 'caA' : 'caB') + mouth(i)], x + face * 6, 205 + bob + droop, 210, A ? 200 : 197, lean + (sad ? face * 4 : 0));
    }
    // 책상 앞쪽·마이크를 다시 그려 몸 아래를 가림
    const k = img.height / BH;
    g.drawImage(img, 0, DESK * k, img.width, img.height - DESK * k, 0, DESK, BW, BH - DESK);
    for (const [x, y, w, h] of MICS) g.drawImage(img, x * k, y * k, w * k, h * k, x, y, w, h);
    for (const i of [0, 1]) {
      const x = SEAT[i], face = i === 0 ? 1 : -1, talk = who === i, gest = talk ? Math.sin(t * 7 + i * 2) : 0;
      // 신나면 두 손으로 책상을 탕탕 (머리 위로 든 동그란 손은 공처럼 보여서 안 씀)
      const bang = hype ? Math.abs(Math.sin(t * 9 + i * 1.3)) * 18 : 0;
      part(IMG.cahand, x + face * 62, 350 - Math.max(0, gest) * 24 - bang, 44, 43); part(IMG.cahand, x - face * 56, 356 - (hype ? Math.abs(Math.sin(t * 9 + i * 1.3 + 1.6)) * 18 : 0), 44, 43);
    }
  }
  return {
    ready,
    speak(w) { who = w; if (w < 0) ch.at = -9; },
    chr(c) { ch = { c: c || ' ', at: t }; },
    mood(m, sec = 3) { md = { m, until: t + sec }; },
    render,
    canvas: cv,
  };
}
