// 화면의 모든 이모지를 16칸 도트 스프라이트(외곽선 포함)로 바꿔서 기기마다 달라 보이는 문제를 없애요.
// 기기의 이모지 폰트로 한 번 그린 뒤 → 작게 줄이고 → 색을 줄이고 → 짙은 외곽선을 둘러요. 결과는 이모지별로 캐시해요.
const EMOJI = /(?![\u{1F1E6}-\u{1F1FF}])(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️)(?:‍(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️?))*[\u{1F3FB}-\u{1F3FF}]?/gu;
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'OPTION', 'SELECT', 'TITLE', 'CANVAS', 'NOSCRIPT']);
const N = 16;            // 스프라이트 해상도
const EDGE = [14, 22, 48]; // 외곽선 색(#0e1630)
const cache = new Map();
let enabled = true;
try { enabled = localStorage.getItem('bc_pxe') !== 'off'; } catch { /* noop */ }

export function pxSprite(emoji) {
  if (cache.has(emoji)) return cache.get(emoji);
  let url = null;
  try {
    const big = document.createElement('canvas'); big.width = big.height = 96;
    const g = big.getContext('2d', { willReadFrequently: true });
    g.font = '76px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(emoji, 48, 54);
    const sm = document.createElement('canvas'); sm.width = sm.height = N;
    const sg = sm.getContext('2d', { willReadFrequently: true });
    sg.imageSmoothingEnabled = true; sg.imageSmoothingQuality = 'high';
    sg.drawImage(big, 0, 0, 96, 96, 1, 1, N - 2, N - 2); // 한 칸 여백을 남겨 외곽선 자리를 만들어요
    const im = sg.getImageData(0, 0, N, N), d = im.data;
    const on = new Uint8Array(N * N);
    let any = 0;
    for (let i = 0; i < N * N; i++) {
      if (d[i * 4 + 3] >= 110) {
        on[i] = 1; any++;
        for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.min(255, Math.round(d[i * 4 + k] / 255 * 5) * 51); // 색을 6단계로
        d[i * 4 + 3] = 255;
      } else d[i * 4 + 3] = 0;
    }
    if (any > 3) {
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const i = y * N + x; if (on[i]) continue;
        const nb = (x > 0 && on[i - 1]) || (x < N - 1 && on[i + 1]) || (y > 0 && on[i - N]) || (y < N - 1 && on[i + N]);
        if (nb) { d[i * 4] = EDGE[0]; d[i * 4 + 1] = EDGE[1]; d[i * 4 + 2] = EDGE[2]; d[i * 4 + 3] = 255; }
      }
      sg.putImageData(im, 0, 0);
      url = sm.toDataURL();
    }
  } catch { url = null; }
  cache.set(emoji, url);
  return url;
}

function convertNode(t) {
  const s = t.data;
  EMOJI.lastIndex = 0;
  if (!EMOJI.test(s)) return;
  EMOJI.lastIndex = 0;
  const frag = document.createDocumentFragment();
  let last = 0, m, changed = false;
  while ((m = EMOJI.exec(s))) {
    const url = pxSprite(m[0]);
    if (!url) continue;
    if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
    const img = document.createElement('img');
    img.className = 'pxe'; img.alt = m[0]; img.src = url; img.draggable = false;
    frag.appendChild(img);
    last = m.index + m[0].length; changed = true;
  }
  if (!changed) return;
  if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
  t.parentNode?.replaceChild(frag, t);
}

function convertTree(root) {
  if (!root) return;
  if (root.nodeType === 3) { if (root.parentNode && !SKIP.has(root.parentNode.nodeName)) convertNode(root); return; }
  if (root.nodeType !== 1 || SKIP.has(root.nodeName) || root.closest?.('[data-noemoji]')) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (SKIP.has(n.parentNode?.nodeName) || n.parentNode?.closest?.('[data-noemoji]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const list = [];
  while (w.nextNode()) list.push(w.currentNode);
  for (const n of list) convertNode(n);
}

export function initPxEmoji() {
  if (!enabled || typeof MutationObserver === 'undefined') return;
  const pending = new Set();
  let raf = 0;
  const flush = () => { raf = 0; const arr = [...pending]; pending.clear(); for (const n of arr) if (n.isConnected) convertTree(n); };
  const mo = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'characterData') pending.add(m.target);
      else for (const n of m.addedNodes) pending.add(n);
    }
    if (!raf && pending.size) raf = requestAnimationFrame(flush);
  });
  convertTree(document.body);
  mo.observe(document.body, { childList: true, subtree: true, characterData: true });
}
