// 선수 하나하나가 다르게 — 이어 하는 게임(rn.js)에서만. 본 게임 엔진(js/engine)은 그대로 두고 여기서 더해요.
//   ① S급 희귀화: 드래프트 한 해 리그 전체 S급 잠재력 0~2명 (가끔 '황금 세대' 3~4명), S급 유망주 일부는 해외 직행
//   등급 눈금(카드·스카우트 리포트·드래프트 공통): SS 93+ · S+ 89+ · S 85+ · A 75+ · B 65+ · C 55+ · D
import { calcOvr, potOvr } from '../../js/engine/player.js';
import { addNews } from '../../js/engine/league.js';

export const GX = (v) => (v >= 93 ? 'SS' : v >= 89 ? 'S+' : v >= 85 ? 'S' : v >= 75 ? 'A' : v >= 65 ? 'B' : v >= 55 ? 'C' : 'D');
const R = () => Math.random();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// 잠재력(능력 상한으로 계산한 종합)을 target 근처로 맞춰요: 지금 능력은 그대로, 상한까지 남은 폭만 늘리고 줄여요
export function setPot(p, target) {
  if (!p.cap || !p.r) return;
  const base = { ...p.cap };
  let lo = 0, hi = 3;
  for (let i = 0; i < 22; i++) {
    const f = (lo + hi) / 2;
    for (const k of Object.keys(base)) { const cur = p.r[k] ?? base[k]; p.cap[k] = clamp(Math.round((cur + (base[k] - cur) * f) * 10) / 10, cur, 99); }
    if (potOvr(p) < target) lo = f; else hi = f;
  }
}

// 드래프트 후보 한 해를 한 번만 다듬어요 (시즌 중 스카우트 리포트·드래프트 시작 때 같은 결과)
export function tuneClass(S, pre) {
  if (!pre || pre.rnT) return pre;
  pre.rnT = 1;
  const r = R(), kind = r < 0.16 ? 'none' : r > 0.88 ? 'gold' : 'normal';
  const nS = kind === 'none' ? 0 : kind === 'gold' ? 3 + (R() < 0.5 ? 1 : 0) : 1 + (R() < 0.4 ? 1 : 0);
  const ps = Object.values(pre.players).sort((a, b) => potOvr(b) - potOvr(a));
  ps.forEach((p, i) => {
    if (i < nS) { setPot(p, 85 + Math.round(R() * (kind === 'gold' ? 5 : 4))); p.rnS = 1; }
    else if (potOvr(p) >= 84) setPot(p, 78 + Math.round(R() * 5));
  });
  pre.rnKind = kind; pre.rnS = ps.slice(0, nS).map((p) => p.id);
  // S급 유망주 넷 중 하나쯤은 미국·일본 직행을 고민해요 (드래프트 날 떠나요)
  for (const p of ps.slice(0, nS)) if (R() < 0.25) p.rnAbroad = R() < 0.7 ? 'MLB' : 'NPB';
  if (kind === 'gold') addNews(S, `🌟 올해 고교·대학 야구는 '황금 세대' — S급 유망주가 ${nS}명이나 나왔어요`, 'big');
  else if (kind === 'none') addNews(S, '올해 드래프트는 확실한 대어가 없다는 평가예요', 'info');
  return pre;
}
// 드래프트가 열리기 직전: 해외 직행을 고른 S급 유망주는 후보에서 빠져요
export function abroadLeave(S, pre) {
  if (!pre || pre.rnLeft) return []; pre.rnLeft = 1;
  const out = [];
  for (const p of Object.values(pre.players)) if (p.rnAbroad) { delete pre.players[p.id]; out.push(p.name); addNews(S, `✈️ 고교 최대어 ${p.name}, 드래프트 대신 ${p.rnAbroad === 'MLB' ? '미국' : '일본'} 직행`, 'big'); }
  return out;
}
