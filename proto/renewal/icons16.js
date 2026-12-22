// 시험 화면 공통: 남은 그림 문자(이모티콘)를 새 그림 아이콘(assets/ui/m16)으로 바꿔요.
// 글자가 나중에 바뀌어도(말풍선·버튼 등) 다시 바꿔 줘요. 데이터는 그대로 두고 화면에서만 바꿔요.
(() => {
  const base = (document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : './') + '../../assets/ui/m16/';
  const MAP = {
    '🙂': 'c_suncloud', '😆': 'c_sun', '😐': 'c_cloud', '😣': 'c_rain',
    '🔥': 'e_phoenix', '🌸': 'e_maehwa', '🌊': 'e_gull', '🍊': 'e_tanger', '🦊': 'e_fox', '🦉': 'e_owl', '🚀': 'e_rocket', '💗': 'e_bunny', '🛡': 'e_wolf', '⚓': 'e_beaver', '⚡': 'e_rocket', '🕊': 'e_gull',
    '🤝': 'u_hand', '🙇': 'u_hand', '👔': 'u_hand', '🚌': 'u_road', '🌱': 'i_academy', '🔒': 'i_lock', '👆': 'u_bulb', '💡': 'u_bulb', '❔': 'u_bulb',
    '🏫': 'r_hs', '🏞': 'r_country', '🎓': 'r_univ', '🧢': 'r_indie', '🌴': 'r_latin', '🌏': 'r_usaus', '🗾': 'r_japan',
    '⭐': 'u_sparkle', '✨': 'u_sparkle', '🎆': 'u_sparkle', '🌙': 'u_moon', '☀': 'u_sun', '🔈': 'u_snd_off', '🔇': 'u_snd_off', '🔊': 'u_snd_on',
    '🏷': 'u_tag', '💺': 'i_skybox', '🏗': 'u_crane', '🧩': 'u_crane', '📱': 'u_letter', '☎': 'u_letter', '📨': 'u_letter', '✉': 'u_env_seal', '📭': 'u_env_open',
    '✍': 'i_scout', '📝': 'i_scout', '📋': 'i_scout', '👀': 'u_scout', '🔍': 'u_scout', '🧣': 'u_scarf', '📸': 'u_camera', '🎒': 'u_bag', '🛍': 'u_bag', '🧸': 'u_bear', '✅': 'u_check',
    '✈': 'u_plane', '📍': 'u_map', '💪': 'i_weight', '🏋': 'i_weight', '🏟': 'i_scoreboard', '🗂': 'i_office', '🏢': 'i_office', '📚': 'i_trophy', '🏆': 'i_trophy', '🪟': 'i_video',
    '⚾': 'i_bullpen', '🎯': 'i_bullpen', '🏃': 'i_agility', '🏨': 'i_dorm', '👕': 'i_teamstore', '📺': 'i_tv', '🩹': 'u_bandage', '🎂': 'u_cake', '🍗': 'i_foodcourt', '🎈': 'i_kidszone',
    '🪙': 'u_coin', '💰': 'u_money', '📅': 'u_cal', '🗓': 'u_cal', '🏅': 'u_medal', '⚙': 'u_gear', '🗺': 'u_map', '🎟': 'u_ticket', '👑': 'u_crown',
    '🎁': 'u_gift', '🎉': 'u_party', '🎊': 'u_party', '🎤': 'u_mic', '🎙': 'u_mic', '🏥': 'u_hospital', '📈': 'u_chart', '📊': 'u_chart', '📌': 'u_pin', '📒': 'u_ledger', '📓': 'u_ledger', '🐸': 'e_toad', '🐬': 'e_dolphin', '🦝': 'e_tanuki',
    '🚪': 'u_sign', '💼': 'u_bag', '🛏': 'i_dorm', '☕': 'i_lounge', '🛋': 'i_lounge', '🥂': 'u_party', '👟': 'i_agility', '♨': 'i_recovery', '🎞': 'i_video', '🧘': 'i_rehab', '🏏': 'i_cage', '🎠': 'i_kidszone', '🌂': 'c_rain', '🍱': 'i_dining', '📣': 'i_cheer',
    '🇰🇷': 'f_kr', '🇯🇵': 'f_jp', '🇦🇺': 'f_au', '🇺🇸': 'f_us',
  };
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // 글꼴(카페24 써라운드)에 화살표 글자가 빈 칸으로 들어 있어서, 화살표는 기본 글꼴로 바꿔 보여 줘요 (말풍선 '재계약    신인 드래프트' 벌어짐)
  for (const a of '→←↑↓') MAP[a] = '';
  const keys = Object.keys(MAP).sort((a, b) => b.length - a.length).map(esc).join('|');
  const RE = new RegExp(`(${keys})\\uFE0F?`, 'gu'), HAS = new RegExp(`(${keys})`, 'u');
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'TITLE', 'OPTION', 'NOSCRIPT']);
  const st = document.createElement('style');
  st.textContent = '.arw16{font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif!important;font-weight:700;margin:0 .12em}.ico16{height:1.15em;width:auto;vertical-align:-.22em;display:inline-block;filter:drop-shadow(0 1px 1px rgba(0,0,0,.25))}';
  document.head.appendChild(st);
  function swap(node) {
    const frag = document.createDocumentFragment(); let last = 0; const s = node.nodeValue;
    s.replace(RE, (m, k, i) => {
      if (i > last) frag.appendChild(document.createTextNode(s.slice(last, i)));
      if (!MAP[k]) { const sp = document.createElement('span'); sp.className = 'arw16'; sp.textContent = k; frag.appendChild(sp); }
      else { const img = document.createElement('img'); img.className = 'ico16'; img.alt = ''; img.src = base + MAP[k] + '.webp'; frag.appendChild(img); } last = i + m.length; return m;
    });
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    node.replaceWith(frag);
  }
  function fix(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (root.parentNode && !SKIP.has(root.parentNode.nodeName) && root.parentNode.className !== 'arw16' && HAS.test(root.nodeValue)) swap(root); return; }
    if (root.nodeType !== 1 || SKIP.has(root.nodeName) || root.className === 'arw16') return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    while (w.nextNode()) { const n = w.currentNode; if (!SKIP.has(n.parentNode.nodeName) && n.parentNode.className !== 'arw16' && HAS.test(n.nodeValue)) list.push(n); }
    list.forEach(swap);
  }
  const start = () => {
    fix(document.body);
    new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(fix); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
