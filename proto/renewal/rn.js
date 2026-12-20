// 이어 하는 새 게임 (시험 화면들을 하나로 잇는 상태) — 본 게임 엔진(js/engine)을 그대로 써요.
// 저장: localStorage 'rn_save'(압축) — 본 게임 세이브와 따로예요. 화면들(hq·match·news·stadium·play)이 이 모듈 하나로 같은 상태를 읽고 써요.
// 예전 시험 화면이 쓰던 칸('proto-fac'·'proto-sec'·'proto-bc'·'proto-goods')은 이 상태에서 다시 채워 주고(mirror), 화면이 바꾼 값은 pull()로 되가져와요.
import { compressToUTF16, decompressFromUTF16 } from '../../js/core/lz.js';
import { createNewGame, standings } from '../../js/engine/league.js';
import {
  simDay, prepareUserLiveGame, userGameToday, currentPostGame, userTeam, runOffseasonStart, proceedToDraft,
  advanceDraftToUser, draftPick, aiDraftChoice, finishDraft, runCampAndStartSeason, weeksInSeason,
} from '../../js/engine/season.js';
import { annualOffer, multiOffer } from '../../js/engine/contracts.js';
import { calcOvr } from '../../js/engine/player.js';
import { ensureLineupValid } from '../../js/engine/roster.js';
import { stepPA, pinchHit, manualPitchChange, setOrder, currentSlot, currentBatter, currentPitcher } from '../../js/engine/match.js';
import { GAMES_PER_WEEK, POS_KO } from '../../js/data/constants.js';
import { SUBS as ESUBS } from '../../js/data/club.js';

const KEY = 'rn_save', META = 'rn_meta';
export let S = null;
export const me = () => (S ? userTeam(S) : null);

// ── 저장 ──
export function has() { try { return !!localStorage.getItem(KEY); } catch { return false; } }
export function load() {
  try { const raw = localStorage.getItem(KEY); if (!raw) return null; S = JSON.parse(raw[0] === 'Z' ? decompressFromUTF16(raw.slice(1)) : raw); repair(); mirror(); return S; } catch (e) { console.warn('rn load', e); return null; }
}
// 시험 화면에만 있는 방(면담실·장부 등)이 엔진 시설 칸에 들어가 경기·주간 진행이 멈추던 저장을 고쳐요 (엔진에 없는 칸은 빼고, 단계는 엔진 최대까지)
function repair() {
  for (const t of Object.values(S.teams || {})) {
    if (!t.subs) continue;
    for (const k of Object.keys(t.subs)) { const E = ESUBS[k]; if (!E) { delete t.subs[k]; continue; } if (t.subs[k].lv > E.levels.length) t.subs[k].lv = E.levels.length; }
  }
}
export function save() {
  if (!S) return false;
  try {
    S.savedAt = Date.now();
    localStorage.setItem(KEY, 'Z' + compressToUTF16(JSON.stringify(S)));
    const t = me(); localStorage.setItem(META, JSON.stringify({ name: t.name, season: S.season, phase: S.phase, w: t.w, l: t.l, wk: week(), emblem: S.rn.emblem, savedAt: S.savedAt }));
    mirror(); return true;
  } catch (e) { console.warn('rn save', e); return false; }
}
export const meta = () => { try { return JSON.parse(localStorage.getItem(META)); } catch { return null; } };
export function exportText() { save(); return JSON.stringify({ kind: 'rn-backup', v: 1, s: S }); }
export function importText(text) {
  const o = JSON.parse(text); const s = o && o.kind === 'rn-backup' ? o.s : null;
  if (!s || !s.teams || !s.rn) throw new Error('이 게임의 백업 파일이 아니에요');
  S = s; save(); return S;
}

// ── 새 게임 ──
const PROTO_PLACES = ['office', 'money', 'train', 'front', 'draft', 'fa', 'camp'];
export function newGame(o) {
  S = createNewGame({ city: o.city, name: o.name, emblem: 'flame', philosophy: 'balanced', difficulty: 'normal', seasonLength: 72, colorIdx: 0 });
  S.rn = { v: 1, emblem: o.emblem || 'maehwa', sec: o.sec === 'm' ? 'm' : 'f', fac: Object.fromEntries(PROTO_PLACES.map((k) => [k, 1])), psubs: {}, bc: { tier: 1, yrs: 1, left: 1 }, goods: { made: [], price: 1 }, last: null, weekNo: 0 };
  try { for (const k of ['proto-fac', 'proto-bc', 'proto-goods']) localStorage.removeItem(k); } catch {}
  save(); return S;
}

// ── 예전 시험 칸과 맞추기 ──
const ENGINE_BLD = ['stadium', 'clubhouse', 'futures'];
export function facLv(k) { const t = me(); if (ENGINE_BLD.includes(k)) return t.buildings?.[k]?.lv || 1; return S.rn.fac[k] || 1; }
export function setFac(k, lv) {
  const t = me(); if (k === 'camp') return;
  if (ENGINE_BLD.includes(k)) { t.buildings = t.buildings || {}; t.buildings[k] = { ...(t.buildings[k] || {}), lv }; if (k === 'stadium') t.capacity = [12000, 17000, 23000, 30000, 38000][lv - 1] || t.capacity; }
  else S.rn.fac[k] = lv;
}
export function subsOf(k) { return S.rn.psubs[k] || null; }
export function setSubs(k, subs) {
  S.rn.psubs[k] = { ...subs }; const t = me(); t.subs = t.subs || {};
  for (const [sk, lv] of Object.entries(subs)) if (lv > 0 && ESUBS[sk]) t.subs[sk] = { ...(t.subs[sk] || {}), lv: Math.min(lv, ESUBS[sk].levels.length) };   // 엔진에 있는 시설만   // 엔진 효과(관중·성장·회복)도 같이
}
export function mirror() {
  if (!S) return;
  try {
    const f = { scout: S.rn.psubs.office?.scout || 0 }; for (const k of [...ENGINE_BLD, ...PROTO_PLACES]) f[k] = facLv(k);
    localStorage.setItem('proto-fac', JSON.stringify(f)); localStorage.setItem('proto-sec', S.rn.sec);
    localStorage.setItem('proto-bc', JSON.stringify(S.rn.bc)); localStorage.setItem('proto-goods', JSON.stringify(S.rn.goods));
  } catch {}
}
export function pull() {   // 화면이 예전 칸에 쓴 값(비서·방송사·굿즈)을 상태로
  if (!S) return;
  try {
    const sec = localStorage.getItem('proto-sec'); if (sec === 'f' || sec === 'm') S.rn.sec = sec;
    const bc = JSON.parse(localStorage.getItem('proto-bc') || 'null'); if (bc && bc.tier) S.rn.bc = bc;
    const gd = JSON.parse(localStorage.getItem('proto-goods') || 'null'); if (gd) S.rn.goods = gd;
  } catch {}
}
export function spend(n) { const t = me(); t.cash = Math.round(t.cash - n); t.ledger = t.ledger || {}; t.ledger.expense = (t.ledger.expense || 0) + n; save(); return t.cash; }

// ── 보여 줄 정보 ──
const EMB = ['beaver', 'bunny', 'fox', 'owl', 'phoenix', 'rocket', 'tanger', 'whale', 'wolf'];
export const emblemOf = (id) => (id === S.userTeamId ? S.rn.emblem : EMB.includes(id) ? id : 'gull');
export const teamOf = (id) => { const t = S.teams[id]; return { id, name: t.name, short: t.short, emblem: emblemOf(id), color: t.color }; };
export const week = () => (S ? Math.floor(S.day / GAMES_PER_WEEK) : 0);
export const weeks = () => weeksInSeason(S);
export function rank() { const st = standings(S); return st.findIndex((x) => x.team.id === S.userTeamId) + 1; }
export function standingsRows() { return standings(S).map((x, i) => ({ rank: i + 1, ...teamOf(x.team.id), w: x.team.w, l: x.team.l, t: x.team.t || 0 })); }
export function dateLabel() {
  if (S.phase === 'regular') { const w = week(); return [`${S.season}년 ${4 + Math.floor(w / 2)}월 ${w % 2 ? '셋째' : '첫째'} 주`, S.day === 0 ? '개막전' : '정규시즌']; }
  if (S.phase === 'post') { const r = S.post?.rounds[S.post.cur]; return [`${S.season}년 10월`, S.post?.champion ? '가을야구 끝' : (r?.name || '포스트시즌')]; }
  return [`${S.season}년 겨울`, '시즌 끝'];
}
export function gameType() {
  if (S.phase === 'regular') return S.day === 0 ? 'open' : 'reg';
  if (S.phase === 'post') return S.post && S.post.cur >= 3 ? 'ks' : 'po';
  return 'off';
}
// 다음 우리 경기 (이번 주 첫 경기)
export function nextGame() {
  const sg = S.phase === 'regular' ? userGameToday(S) : S.phase === 'post' ? currentPostGame(S) : null;
  if (!sg || (sg.home !== S.userTeamId && sg.away !== S.userTeamId)) return null;
  const home = sg.home === S.userTeamId, oppId = home ? sg.away : sg.home;
  return { home, opp: teamOf(oppId), type: gameType(), oppSP: starterOf(oppId), ourSP: starterOf(S.userTeamId) };
}
function starterOf(tid) {
  const t = S.teams[tid]; ensureLineupValid(S, t);
  const id = t.rotation?.[(t.rotIdx || 0) % (t.rotation.length || 1)]; const p = S.players[id];
  return p ? { name: p.name, no: p.number || p.no || 0, ovr: calcOvr(p) } : null;
}
const G5 = (v) => (v >= 80 ? 'S' : v >= 70 ? 'A' : v >= 60 ? 'B' : v >= 50 ? 'C' : v >= 40 ? 'D' : 'E');
const condFace = (c) => (c >= 92 ? '😆' : c >= 78 ? '🙂' : c >= 62 ? '😐' : '😣');
// 사무실 선수단 표: [타순, 위치, 이름, 타격, 파워, 주루, 수비, 컨디션, 나이, 투타, 특징들, id]
export function squad() {
  const t = me(); ensureLineupValid(S, t);
  return (t.lineup || []).map((s, i) => {
    const p = S.players[s.pid]; if (!p) return null; const r = p.r;
    const traits = [...(p.injury ? [`부상 ${p.injury.weeks}주`] : []), ...(p.cur?.bat?.hr ? [`홈런 ${p.cur.bat.hr}`] : []), ...(p.cur?.bat?.ab ? [`타율 ${(p.cur.bat.h / p.cur.bat.ab).toFixed(3).slice(1)}`] : [])];
    return [String(i + 1), (POS_KO[s.pos] || s.pos).replace('수', '').replace('지명타자', '지명'), p.name, G5(r.contact), G5(r.power), G5(r.speed), G5(r.fielding ?? r.defense ?? 55), condFace(p.cond ?? 90), p.age, `${p.throws === 'L' ? '좌' : '우'}투${p.bats === 'L' ? '좌' : p.bats === 'S' ? '양' : '우'}타`, traits.length ? traits.slice(0, 2) : ['주전'], p.id];
  }).filter(Boolean);
}
// 팀 전력 등급 [공격, 수비, 투수] (S~E)
export function teamGrades(tid) {
  const t = S.teams[tid]; ensureLineupValid(S, t);
  const bats = (t.lineup || []).map((x) => S.players[x.pid]).filter(Boolean), avg = (f) => bats.reduce((a, p) => a + f(p.r), 0) / (bats.length || 1);
  const pits = (t.rotation || []).map((id) => S.players[id]).filter(Boolean), pv = pits.reduce((a, p) => a + calcOvr(p), 0) / (pits.length || 1);
  return [G5(avg((r) => (r.contact + r.power) / 2) + 4), G5(avg((r) => r.fielding ?? 55) + 4), G5(pv)];
}
// 올해 우리 팀 최고 선수 (홈런·타점, 투수는 승·삼진)
export function teamMvp() {
  let best = null, bv = -1;
  for (const id of me().roster) { const p = S.players[id]; if (!p) continue; const b = p.cur?.bat || {}, q = p.cur?.pit || {}; const v = p.type === 'P' ? (q.w || 0) * 3 + (q.so || 0) * 0.15 : (b.hr || 0) * 3 + (b.rbi || 0) * 0.6 + (b.h || 0) * 0.3; if (v > bv) { bv = v; best = p; } }
  if (!best) return null; const b = best.cur?.bat || {}, q = best.cur?.pit || {};
  return { name: best.name, line: best.type === 'P' ? `${q.w || 0}승 ${q.l || 0}패 · 삼진 ${q.so || 0}` : `타율 ${b.ab ? (b.h / b.ab).toFixed(3).slice(1) : '.000'} · 홈런 ${b.hr || 0} · ${b.rbi || 0}타점` };
}
export function pitcherNames(tid = S.userTeamId) { const t = S.teams[tid]; ensureLineupValid(S, t); return (t.rotation || []).map((id) => S.players[id]?.name).filter(Boolean); }

// ── 한 주 진행: 우리 경기 하나는 직접(라이브), 나머지는 자동으로 ──
export function liveGame() { const g = prepareUserLiveGame(S); return g; }
function snap() { const t = me(); return { w: t.w, l: t.l, cash: t.cash, day: S.day, phase: S.phase, rank: rank(), stats: Object.fromEntries(t.roster.map((id) => { const p = S.players[id]; return [id, { h: p.cur?.bat?.h || 0, hr: p.cur?.bat?.hr || 0, rbi: p.cur?.bat?.rbi || 0, so: p.cur?.pit?.so || 0, outs: p.cur?.pit?.outs || 0, er: p.cur?.pit?.er || 0, inj: !!p.injury }]; })) }; }
export function playWeek(live = null) {
  const b = snap(), games = [];
  const one = (opts) => { const r = simDay(S, opts); if (r?.g) { const g = r.g, home = g.homeId === S.userTeamId; games.push({ opp: teamOf(home ? g.awayId : g.homeId), us: home ? g.home.runs : g.away.runs, them: home ? g.away.runs : g.home.runs, home, live: !!opts?.liveGame }); } return r; };
  if (S.phase === 'regular') {
    one(live ? { liveGame: live } : {});
    let guard = 0; while (S.phase === 'regular' && S.day % GAMES_PER_WEEK !== 0 && guard++ < 10) one();
  } else if (S.phase === 'post') {
    let guard = 0;
    if (live) one({ liveGame: live });
    else while (S.phase === 'post' && !S.post?.champion && guard++ < 60) { const r = one(); if (r) break; }
  }
  const t = me(), a = snap();
  // 이 주의 선수: 안타·홈런·타점, 투수는 삼진·이닝
  let pow = null, best = -1;
  for (const id of t.roster) {
    const p = S.players[id], x = a.stats[id], y = b.stats[id] || { h: 0, hr: 0, rbi: 0, so: 0, outs: 0, er: 0 }; if (!p || !x) continue;
    const bat = (x.h - y.h) + (x.hr - y.hr) * 3 + (x.rbi - y.rbi) * 1.2, pit = (x.so - y.so) * 0.6 + (x.outs - y.outs) / 3 - (x.er - y.er) * 1.5;
    const v = Math.max(bat, pit);
    if (v > best) { best = v; pow = p.type === 'P' && pit >= bat ? { name: p.name, pos: '투수', line: `${Math.floor((x.outs - y.outs) / 3)}이닝 삼진 ${x.so - y.so}개 ${x.er - y.er}실점` } : { name: p.name, pos: POS_KO[p.pos] || '타자', line: `안타 ${x.h - y.h}개 · 홈런 ${x.hr - y.hr}개 · ${x.rbi - y.rbi}타점` }; }
  }
  const hurt = t.roster.map((id) => S.players[id]).filter((p) => p && p.injury && !b.stats[p.id]?.inj).map((p) => ({ name: p.name, what: p.injury.name, weeks: p.injury.weeks }));
  const risers = (S.weekLog?.risers || []).filter((r) => S.players[r.pid]?.team === S.userTeamId).slice(0, 3);
  S.rn.weekNo = (S.rn.weekNo || 0) + 1;
  S.rn.last = { games, w: t.w - b.w, l: t.l - b.l, cash: t.cash - b.cash, rank: a.rank, rankWas: b.rank, pow, hurt, risers, phase: S.phase, wasPhase: b.phase, champion: S.post?.champion || null };
  save(); return S.rn.last;
}
export const seasonOver = () => S.phase === 'offseason' || (S.phase === 'post' && !!S.post?.champion);
export const userInPost = () => !!(S.phase === 'post' && S.post && !S.post.champion && nextGame());

// ── 시즌 끝 → 다음 시즌 (재계약·드래프트·캠프를 구단 방침대로 한 번에) ──
export function seasonSummary() {
  const t = me(), st = S.finalStandings || standings(S).map((x) => x.team.id);
  return { season: S.season, w: t.w, l: t.l, rank: st.indexOf(S.userTeamId) + 1, champion: S.post?.champion ? teamOf(S.post.champion) : null, cash: t.cash, fans: t.fans };
}
export function runOffseason() {
  let guard = 0; while (S.phase === 'post' && guard++ < 80) simDay(S);
  const t = me(), before = new Set(t.roster), names = Object.fromEntries(t.roster.map((id) => [id, S.players[id]?.name])), out = { season: S.season, resigned: 0, left: [], drafted: [] };
  if (S.phase === 'offseason') runOffseasonStart(S);
  if (S.phase === 'contracts') {
    for (const it of S.nego?.items || []) {
      if (it.status !== 'pending') continue;
      if (it.kind === 'stay') { if (multiOffer(S, it.pid, it.demand, it.years || 1).ok) out.resigned++; }
      else if (it.kind === 'annual') { annualOffer(S, it.pid, 'fair'); out.resigned++; }
    }
    proceedToDraft(S);
  }
  if (S.phase === 'draft') {
    let g = 0;
    while (S.phase === 'draft' && g++ < 120) {
      const st = advanceDraftToUser(S); if (st === 'done' || !S.draft) break;
      const pid = aiDraftChoice(S, S.userTeamId), p = pid ? S.players[pid] : null; draftPick(S, pid); if (p) out.drafted.push(p.name);
    }
    if (S.draft) finishDraft(S);
  }
  if (S.phase === 'camp') runCampAndStartSeason(S);
  for (const id of before) if (!me().roster.includes(id)) out.left.push(names[id]);
  out.left = out.left.filter(Boolean).slice(0, 8);
  S.rn.last = null; S.rn.weekNo = 0; S.rn.off = out; save(); return out;
}

// ── 경기 화면(match.html)에서 쓰는 진짜 경기 손잡이 ──
const PKEY = { FB: 'FB', SI: 'SI', CT: 'SL', SL: 'SL', FK: 'FK', CH: 'CH', CB: 'CU', CU: 'CU' };
export const pkey = (t) => PKEY[t] || 'FB';
// 투수의 구종 2~4개와 등급 (능력 + 구종마다 차이)
export function pchOf(p) {
  if (!p) return { no: 0, ab: 60, rep: [{ p: 'FB', g: 'C' }] };
  const o = calcOvr(p), seen = new Set(), rep = [];
  for (const x of p.pitches || [{ t: 'FB', d: 0 }]) { const k = pkey(x.t); if (seen.has(k)) continue; seen.add(k); rep.push({ p: k, g: G5(o + (x.d || 0)) === 'E' ? 'D' : G5(o + (x.d || 0)) }); if (rep.length >= 4) break; }
  return { no: p.number || p.no || 0, ab: o, rep, name: p.name, id: p.id };
}
export function pinchCand(g) {
  const t = me(), side = g.homeId === S.userTeamId ? g.home : g.away, used = new Set([...side.lineup.map((l) => l.pid), ...(g.removed || [])]);
  let best = null, bo = -1;
  for (const id of t.roster) { const p = S.players[id]; if (!p || p.type !== 'B' || p.injury || used.has(id)) continue; const o = calcOvr(p); if (o > bo) { bo = o; best = p; } }
  return best ? { pid: best.id, name: best.name, ovr: bo } : null;
}
export function closerCand(g) {
  const t = me(), side = g.homeId === S.userTeamId ? g.home : g.away, id = t.closer, p = id && S.players[id];
  if (!p || p.injury || side.pitcher === id || (side.used || []).includes(id)) return null;
  return { pid: id, name: p.name };
}
export const live = { stepPA: (g) => stepPA(S, g), pinchHit: (g, pid) => pinchHit(S, g, currentSlot(g), pid), pitchChange: (g, pid) => manualPitchChange(S, g, pid), setOrder, batter: (g) => currentBatter(S, g), pitcher: (g) => currentPitcher(S, g) };

// 시험 화면에 박힌 예전 이름(한강 매화·바닷갈매기 등)을 지금 구단·상대 이름으로 바꿔 보여요. pairs = [[예전, 새것], ...]
export function swapText(root, pairs) {
  pairs = pairs.filter(([a, b]) => a && b && a !== b && !b.includes(a));
  if (!pairs.length || !root) return () => {};
  const fix = (n) => { if (n.__sw === n.nodeValue) return; let v = n.nodeValue, o = v; for (const [a, b] of pairs) if (v.includes(a)) v = v.split(a).join(b); if (v !== o) { n.__sw = v; n.nodeValue = v; } else n.__sw = v; };
  const walk = (el) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) fix(n); };
  walk(root);
  const mo = new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') fix(m.target); for (const n of m.addedNodes || []) n.nodeType === 3 ? fix(n) : n.nodeType === 1 && walk(n); } });
  mo.observe(root, { subtree: true, childList: true, characterData: true });
  return () => mo.disconnect();
}
export const myPairs = () => { const t = me(); return [['한강 매화', t.name], ['매화', t.short]]; };
export const clean = (s) => String(s || '').replace(/\p{Extended_Pictographic}\uFE0F?/gu, '').replace(/\s{2,}/g, ' ').trim();
if (typeof window !== 'undefined') window.RN = { get S() { return S; }, me, load, save, pull, mirror, has, newGame, exportText, importText, meta, week, weeks, rank, standingsRows, dateLabel, gameType, nextGame, squad, pitcherNames, liveGame, playWeek, seasonOver, userInPost, seasonSummary, runOffseason, teamGrades, teamMvp, teamOf, swapText, myPairs, pchOf, pinchCand, closerCand, live, pkey, emblemOf, facLv, setFac, subsOf, setSubs, spend, clean };
