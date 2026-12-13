// 인물 초상 — v7부터 블록 인물 도트 초상(blockface.js)으로 그려요.
// 선수: 국적·인종·나이로 생김새를 id 해시로 고정, 소속 팀 유니폼을 입혀요 (팀을 옮기면 유니폼도 바뀜)
import { STAFF_BACKGROUNDS } from '../data/club.js';
import { portraitGroup, natOf } from '../data/nations.js';
import { state } from '../core/store.js';
import { drawFigure, looks, lighten, hash as bhash } from './blockface.js';

const POOL = {
  p_ky: 25, p_kp: 25, p_kv: 18, b_ky: 25, b_kp: 25, b_kv: 18,
  lat_p: 8, lat_b: 9, w_p: 7, w_b: 4, blk_p: 4, blk_b: 3, jp_p: 12, jp_b: 14,
  mgr: 13, mgr_f: 6, hit: 5, hit_f: 1, pit: 5, pit_f: 2, fld: 4, fld_f: 1, fut: 3, trn: 4, trn_f: 1, sct: 3, sct_f: 1,
  npc: 10, owner: 8,
};
const url = (cat, i) => `img/sd/${cat}_${i}.webp`;

export function hash(s) {
  let h = 2166136261;
  for (const ch of String(s || 'x')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

export function playerCat(p) {
  const pit = p.type === 'P' ? 'p' : 'b';
  const g = portraitGroup(p);
  if (g === 'k') {
    const age = p.age || 25;
    return `${pit}_${age <= 23 ? 'ky' : age <= 31 ? 'kp' : 'kv'}`;
  }
  return `${g}_${pit}`;
}
const teamOf = (tid) => (state && tid ? state.teams?.[tid] : null);
const GRP = (p) => { const g = portraitGroup(p); return g === 'us' ? 'w' : g; };
export function playerImg(p) {
  const t = teamOf(p.team);
  const c1 = t?.color || '#8a93a8', c2 = t?.color2 || '#3a3f4b';
  const L = looks(p.id || p.name, GRP(p), p.age || 25);
  const mo = p.morale ?? 60;
  const expr = p.injury ? 'hurt' : mo < 30 ? 'sad' : mo < 42 ? 'angry' : mo >= 82 ? 'happy' : null;
  return drawFigure({
    ...L, expr, cap: c2, bill: c2, capLogo: c1,
    top: '#f6f6f2', sleeve: 'short', sleeveColor: c2, trim: c2, chest: c1,
    pants: '#f6f6f2', belt: c2, socks: c2, shoes: '#1e1e26',
    item: p.type === 'P' ? 'glove' : 'bat',
  });
}
// 스태프: 한국인은 경력(배경)별 얼굴, 외국인은 국적에 맞는 얼굴
const BG_MAP = {
  manager: ['mgr', [0, 1, 2, 3, 4, 5, 6, 7]],
  hitCoach: ['hit', [0, 1, 2, 3, 4]],
  pitchCoach: ['pit', [0, 1, 2, 3, 4]],
  fieldCoach: ['fld', [0, 1, 3, 2]],
  futuresMgr: ['fut', [0, 1, 0, 2]],
  trainer: ['trn', [0, 1, 3, 2]],
  headScout: ['sct', [2, 0, 1, 0, 0]],
};
const MGR_F = { US: [0, 1], CA: [0], DO: [2], PR: [2], VE: [2, 4], MX: [2], CU: [4], JP: [3], TW: [3], AU: [5], NL: [5] };
const ROLE_F = { hitCoach: 'hit_f', pitchCoach: 'pit_f', fieldCoach: 'fld_f', trainer: 'trn_f', headScout: 'sct_f' };
const STAFF_TOP = { trainer: ['#f4f2ea', '#2f8a3c'], headScout: ['#7a5230', '#c9a15a'] };
export function staffImg(s) {
  const nat = s.nat || 'KR';
  const grp = nat === 'KR' ? 'k' : portraitGroup({ nat, eth: s.eth, id: s.id });
  const t = state?.teams?.[state.userTeamId];
  const c1 = t?.color || '#1d2b53', c2 = t?.color2 || '#0e1630';
  const L = looks(s.id || s.name, grp === 'us' ? 'w' : grp, s.age || 50);
  const [top, acc] = STAFF_TOP[s.role] || [c2, c1];
  const scout = s.role === 'headScout';
  return drawFigure({
    ...L, cap: scout ? null : c2, bill: c2, capLogo: c1, glasses: bhash(s.id) % 4 === 0 ? '#3b4152' : null,
    top, zip: acc, sleeve: s.role === 'trainer' ? 'short' : 'long', pants: '#5d6272', shoes: '#15151b',
    item: s.role === 'manager' ? 'clip' : s.role === 'headScout' ? 'clip' : null,
  });
}

// 메일 보낸 사람(선수가 아닐 때)
const NPC = { reporterM: 0, reporterF: 1, league: 2, gm: 3, marketing: 4, sponsorM: 5, sponsorF: 6, agent: 7, secretary: 8, fan: 9 };
const NPC_LOOK = {
  reporterM: { top: '#3a3f4b', shirt: '#ffffff', tie: '#2f7fd6', item: 'mic' }, reporterF: { top: '#7a3a5c', shirt: '#ffffff', item: 'mic', hairStyle: 'long' },
  league: { top: '#1d2b53', shirt: '#ffffff', tie: '#d9473b', glasses: '#3b4152' }, gm: { top: '#2a3350', shirt: '#ffffff', tie: '#ffd23f', glasses: '#3b4152' },
  marketing: { top: '#ff7a59', shirt: '#ffffff' }, sponsorM: { top: '#2f4a7a', shirt: '#ffffff', tie: '#c9a15a' }, sponsorF: { top: '#2f8a6a', shirt: '#ffffff', hairStyle: 'long' },
  agent: { top: '#111114', shirt: '#ffffff', tie: '#111114', glasses: '#111114' }, secretary: { top: '#4a5a8a', shirt: '#ffffff', hairStyle: 'long' }, fan: { top: '#ffd23f', chest: '#1d2b53' },
};
export function npcImg(m) {
  const n = m.fromName || '';
  let k = 'secretary';
  if (/기자|신문|방송/.test(n)) k = bhash(m.id) % 2 ? 'reporterF' : 'reporterM';
  else if (/사무국|위원회|KBO|NPB|MLB/.test(n)) k = 'league';
  else if (/단장/.test(n) || m.kind === 'tradeOffer') k = 'gm';
  else if (/마케팅/.test(n)) k = 'marketing';
  else if (/에이전트/.test(n)) k = 'agent';
  else if (/팬|응원/.test(n)) k = 'fan';
  else if (m.kind === 'sponsor' || /스폰서|그룹|전자|은행|건설|제약|식품|통신|캐피탈|치킨|모터스/.test(n)) k = bhash(n) % 2 ? 'sponsorF' : 'sponsorM';
  const o = NPC_LOOK[k];
  return drawFigure({ ...looks(n || k, 'k', 35, { hairStyle: o.hairStyle, noBeard: !!o.hairStyle }), ...o, pants: '#3a3f4b', shoes: '#15151b' });
}
export const OWNER_COUNT = 8;
// 구단주 8가지: 후드티·안경 차림의 젊은 구단주부터 정장 회장님까지
const OWNERS = [
  { top: '#2a2d36', hood: '#2a2d36', glasses: '#15121a', id: 'o0' }, { top: '#1d2b53', shirt: '#ffffff', tie: '#d9473b', id: 'o1', age: 58 },
  { top: '#f4f2ea', zip: '#3a3f4b', id: 'o2', hairStyle: 'long' }, { top: '#7a5230', shirt: '#ffffff', id: 'o3', age: 45 },
  { top: '#3a3f4b', shirt: '#ffffff', tie: '#ffd23f', glasses: '#3b4152', id: 'o4', age: 64 }, { top: '#d9473b', hood: '#d9473b', id: 'o5' },
  { top: '#2f8a6a', shirt: '#ffffff', id: 'o6', hairStyle: 'long' }, { top: '#111114', shirt: '#111114', glasses: '#111114', id: 'o7', age: 40 },
];
export const ownerImg = (i) => {
  const o = OWNERS[((i ?? 0) % OWNER_COUNT + OWNER_COUNT) % OWNER_COUNT];
  return drawFigure({ ...looks(o.id, 'k', o.age || 33, { hairStyle: o.hairStyle, noBeard: true }), ...o, pants: '#3a3f4b', shoes: '#e8e8ee' });
};
const ICO = { build: '🏗️', club: '🏫', develop: '💪', fans: '❤️', home: '🏟️', league: '🏆', mail: '✉️', medical: '🩹', money: '💰', play: '⚾', quick: '⏩', roster: '👕', scout: '🔭', sponsor: '🤝', staff: '📋', week: '📅', c_crane: '🏗️', c_worker: '👷', c_props: '🧱', world: '🌏', walk: '🚶' };
export const iconEmoji = (n) => ICO[n] || '⚾';
export const iconImg = (n) => `img/ui/${n}.webp`;
export const icon = (n, size = 22, cls = '') => `<span class="ico bico ${cls}" style="font-size:${Math.round(size * 0.82)}px;width:${size}px;height:${size}px" aria-hidden="true">${iconEmoji(n)}</span>`;
export { natOf };

// 얼굴만 보이는 작은 아바타 (목록용)
export function faceHtml(src, color, size, cls = '') {
  return `<span class="sdface ${cls}" style="width:${size}px;height:${size}px;--tc:${color}"><img src="${src}" alt="" loading="lazy" decoding="async"></span>`;
}
// 전신 카드 (선수 카드·스태프·메일)
export function bodyHtml(src, color, cls = '') {
  return `<span class="sdbody ${cls}" style="--tc:${color}"><img src="${src}" alt="" decoding="async"></span>`;
}
