import { EMBLEMS, EMBLEM_EMO } from '../data/teams.js';
import { POS_KO, GROWTH_TYPES, PITCHES as PITCHES_KO } from '../data/constants.js';
import { TRAITS } from '../data/traits.js';
import { calcOvr, gradeFromOvr, potentialEstimate, velocityKmh } from '../engine/player.js';
import { escapeHtml } from '../core/util.js';
import { state } from '../core/store.js';
import { playerImg, faceHtml } from './portraits.js';

export const esc = escapeHtml;

// ───────── 배경 (v7: 일러스트 대신 블록 무늬) ─────────
export const artUrl = (n) => `img/art/${n}.webp`;
// 장면 이름마다 색만 다른 블록 무늬 띠: 하늘 → 잔디 블록
const ART_HUE = { champion: ['#ffd23f', '#c99a10'], awards: ['#ffd23f', '#c99a10'], camp: ['#8fd3ff', '#4fae4a'], draft: ['#c9b6ff', '#5f4bb6'], contract: ['#ffe2a8', '#c98a4b'], crowd: ['#ff9f7a', '#d9473b'] };
export function artBg(n) {
  const [a, b] = ART_HUE[n] || ['#8fd3ff', '#4fae4a'];
  const cloud = 'rgba(255,255,255,.85)';
  // 위에서부터: 구름 블록 · 해 큐브 · 잔디 블록 윗면 하이라이트 · 블록 격자 · 하늘 → 잔디 → 흙
  return 'background:' + [
    `linear-gradient(${cloud},${cloud}) 12% 18%/46px 12px no-repeat`,
    `linear-gradient(${cloud},${cloud}) calc(12% + 10px) calc(18% - 12px)/26px 12px no-repeat`,
    `linear-gradient(${cloud},${cloud}) 62% 30%/58px 12px no-repeat`,
    `linear-gradient(${cloud},${cloud}) calc(62% + 14px) calc(30% - 12px)/30px 12px no-repeat`,
    `linear-gradient(#fff4b0,#fff4b0) 84% 12%/26px 26px no-repeat`,
    `linear-gradient(rgba(255,255,255,.22),rgba(255,255,255,.22)) 0 58%/100% 4px no-repeat`,
    `repeating-linear-gradient(90deg,rgba(0,0,0,.14) 0 2px,transparent 2px 28px) 0 58%/100% 42% no-repeat`,
    `linear-gradient(180deg,${a} 0 58%,${b} 58% 72%,#9b6a3c 72% 100%)`
  ].join(',');
}
// 공사 중 연출: 크레인·인부·레미콘이 움직이고 남은 기간 테이프
export function constructionFx(b, size = '') {
  if (!b) return '';
  const pct = Math.round(((b.total - b.weeks) / Math.max(1, b.total)) * 100);
  return `<div class="cons ${size}" aria-label="공사 중 ${b.weeks}주 남음">
    <span class="c-crane bemo">🏗️</span>
    <span class="c-beam"></span>
    <span class="c-props bemo">🧱</span>
    <span class="c-worker bemo">👷</span>
    <i class="c-dust"></i><i class="c-dust d2"></i><i class="c-spark"></i>
    <div class="c-tape"><span>공사 중 · ${b.weeks}주 남음 · ${pct}%</span></div>
  </div>`;
}
export function artHero(n, inner, cls = '') { return `<div class="art-hero ${cls}" style="${artBg(n)}">${inner}</div>`; }
const AWAY_ST = new Set(['hawks', 'tigers', 'giants', 'buffaloes', 'swallows', 'baystars', 'carp', 'fighters', 'marines', 'dodgers', 'yankees', 'braves', 'phillies', 'astros', 'padres', 'orioles', 'rangers', 'cubs']);
export function stadiumArt(team, isUser) {
  const lv = team?.buildings?.stadium?.lv;
  if (!isUser && team?.id && AWAY_ST.has(team.id)) return `st_${team.id}`;
  if (isUser && lv) return `stadium${Math.max(1, Math.min(5, lv))}`;
  return (team?.strength || 70) >= 72 ? 'stadium4' : 'stadium3';
}

export function emblem(team, size = 28) {
  if (team.emblemImg && EMBLEM_EMO[team.emblemImg]) return `<span class="emblem emo" style="--c1:${team.color};--c2:${team.color2 || '#000'};width:${size}px;height:${size}px;font-size:${Math.round(size * 0.56)}px">${EMBLEM_EMO[team.emblemImg]}</span>`;
  const path = EMBLEMS[team.emblem] || EMBLEMS.ball;
  return `<span class="emblem" style="--c1:${team.color};--c2:${team.color2 || '#000'};width:${size}px;height:${size}px">
    <svg viewBox="0 0 24 24" width="${Math.round(size * 0.62)}" height="${Math.round(size * 0.62)}"><path d="${path}" fill="currentColor"/></svg></span>`;
}

// 등급 배지 (야구카드 느낌의 탭)
export function gradeTag(ovr, opts = {}) {
  const g = gradeFromOvr(ovr);
  const tier = g === 'SS' ? 'ss' : g[0].toLowerCase();
  return `<span class="grade g-${tier}${opts.big ? ' big' : ''}"><b>${opts.noNum ? g : Math.round(ovr)}</b>${opts.noNum ? '' : `<i>${g}</i>`}</span>`;
}

export function potTag(p, scoutLv) {
  const e = potentialEstimate(p, scoutLv);
  const txt = e.loG === e.hiG ? e.loG : `${e.loG}~${e.hiG}`;
  return `<span class="pot" title="잠재력 추정 ${e.lo}~${e.hi}">잠재 ${txt}</span>`;
}

export function avatar(p, color = '#888', size = 44) {
  const team = p.team && state?.teams?.[p.team];
  return faceHtml(playerImg(p), team?.color || color, size);
}

export function posLabel(p) {
  if (p.type === 'P') return p.pos === 'SP' ? '선발' : '불펜';
  return POS_KO[p.pos] || p.pos;
}
export const posShort = (p) => (p.type === 'P' ? (p.pos === 'SP' ? 'SP' : 'RP') : p.pos);

// 능력치 막대: 현재값 + 잠재 상한(스카우트 추정 범위)
export function ratingBar(label, val, capLo, capHi, extra = '') {
  const v = Math.round(val);
  const cls = v >= 80 ? 'hi' : v >= 65 ? 'mid' : v >= 50 ? 'lo' : 'bad';
  return `<div class="rbar">
    <span class="rl">${label}</span>
    <span class="track">
      ${capHi != null ? `<span class="cap" style="left:${capLo}%;width:${Math.max(1, capHi - capLo)}%"></span>` : ''}
      <span class="fill ${cls}" style="width:${v}%"></span>
    </span>
    <span class="rv">${v}${extra}</span>
  </div>`;
}

export function traitChips(p) {
  if (!p.traits?.length) return '';
  return `<div class="chips">${p.traits.map((t) => `<span class="chip ${TRAITS[t]?.tone === 'bad' ? 'bad' : ''}" title="${esc(TRAITS[t]?.desc)}">${esc(TRAITS[t]?.ko || t)}</span>`).join('')}</div>`;
}

export function condDot(p) {
  if (p.injury) return `<span class="cond inj" title="부상">🚑</span>`;
  const c = p.cond;
  const cls = c >= 80 ? 'g' : c >= 55 ? 'y' : c >= 35 ? 'o' : 'r';
  return `<span class="cond ${cls}" title="컨디션 ${Math.round(c)}"></span>`;
}

export function growthLabel(p) { return GROWTH_TYPES[p.growth]?.ko || ''; }

export function spark(values, w = 120, h = 28, color = 'var(--amber)') {
  if (!values || values.length < 2) return '';
  const min = Math.min(...values) - 1, max = Math.max(...values) + 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - min) / (max - min)) * h}`).join(' ');
  return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/></svg>`;
}

export function pitchList(p) {
  if (!p.pitches) return '';
  return p.pitches.map((x) => `${PITCHES_KO[x.t] || x.t}`).join(' · ');
}

export { calcOvr, velocityKmh };

// 트레이드 코칭스태프 의견 패널
export function opinionsHtml(op, compact = false) {
  if (!op) return '';
  const tag = { pro: ['찬성', 'good'], con: ['반대', 'bad'], mid: ['중립', 'muted'], info: ['참고', 'muted'] };
  const sum = op.con === 0 && op.pro > 0 ? '코칭스태프는 대체로 찬성해요' : op.pro === 0 && op.con > 0 ? '코칭스태프는 대체로 반대해요' : op.pro || op.con ? `찬성 ${op.pro} · 반대 ${op.con}로 의견이 갈려요` : '코칭스태프 의견은 중립이에요';
  return `<div class="opins ${compact ? 'compact' : ''}"><div class="op-h"><b>🗣️ 코칭스태프 의견</b><span class="tiny muted">${sum}</span></div>
    ${op.list.map((o) => `<div class="op ${o.stance}"><span class="op-i">${o.icon}</span><div class="grow"><div class="op-w"><b>${esc(o.who)}</b><em class="${tag[o.stance][1]}">${tag[o.stance][0]}</em>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</div><p>${esc(o.text)}</p></div></div>`).join('')}
    <p class="tiny faint">참고 의견이에요. 결정은 구단주 몫이지만, 감독이 강하게 반대하는 트레이드를 밀어붙이면 관계가 나빠져요.</p></div>`;
}
