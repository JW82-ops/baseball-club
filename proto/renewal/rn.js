// 이어 하는 새 게임 (시험 화면들을 하나로 잇는 상태) — 본 게임 엔진(js/engine)을 그대로 써요.
// 저장: localStorage 'rn_save'(압축) — 본 게임 세이브와 따로예요. 화면들(hq·match·news·stadium·play)이 이 모듈 하나로 같은 상태를 읽고 써요.
// 예전 시험 화면이 쓰던 칸('proto-fac'·'proto-sec'·'proto-bc'·'proto-goods')은 이 상태에서 다시 채워 주고(mirror), 화면이 바꾼 값은 pull()로 되가져와요.
import { compressToUTF16, decompressFromUTF16 } from '../../js/core/lz.js';
import { NPB_TEAMS, MLB_TEAMS } from '../../js/data/teams.js';
import { createNewGame, standings, addNews } from '../../js/engine/league.js';
import {
  simDay, prepareUserLiveGame, userGameToday, currentPostGame, userTeam, runOffseasonStart, proceedToDraft,
  advanceDraftToUser, draftPick, aiDraftChoice, finishDraft, runCampAndStartSeason, weeksInSeason, weeklyCycle, CAMP_WEEKS,
} from '../../js/engine/season.js';
import { createGame, simToEnd, boxSummary } from '../../js/engine/match.js';
import { STAFF_ROLES, SPONSOR_SLOTS, SPONSOR_TIERS, BUILDINGS, LEAGUES } from '../../js/data/club.js';
import { brandValue, tierFor, signSponsor, cancelSponsor } from '../../js/engine/sponsor.js';
import { setPromo, activePromo } from '../../js/engine/biz.js';
import { clubEffects } from '../../js/engine/club.js';
import { hireStaff, fireStaff, staffOvr, staffWeeklyOf, staffSignOf, staffBuyout, genStaffMarket } from '../../js/engine/club.js';
import { relLabel, talkMgr } from '../../js/engine/manager.js';
import { weekAbs, resolveMail, pushMail } from '../../js/engine/mail.js';
import { addMoodEvent, relNewcomer } from '../../js/engine/mood.js';
import { ensureCharacter, ethicLabel, VICES } from '../../js/engine/character.js';
import { tradeOpinions } from '../../js/engine/clubhouse.js';
import { addRelMgr, managerCandidates, offerManager, fireManager, buyout as mgrBuyout, willingness, willLabel, hirePackage, annualPay, VOICES, CONDS } from '../../js/engine/manager.js';
import { payCamp, finishCampPlan, campPlan, campCost, CAMP_LOCS, CAMP_THEMES } from '../../js/engine/camp.js';
import { REGIONS, assignScout, ensureFront, frontLv, regionOf } from '../../js/engine/front.js';
import { signPlayer, signingFee, canSign, foreignCount, foreignMax, genForeignPool } from '../../js/engine/market.js';
import { annualOffer, multiOffer, releaseNego, faMarketOffer, fairSalary, negoPreview, FA_SERVICE } from '../../js/engine/contracts.js';
import { draftOnClock, DRAFT_ROUNDS, prepDraftClass, fixOrigins } from '../../js/engine/season.js';
import { potentialEstimate, potOvr, unpackBat, unpackPit, emptyBat, emptyPit, batLine, pitLine, createPlayer, resetSeasonStats } from '../../js/engine/player.js';
import { TRAITS } from '../../js/data/traits.js';
import { RIVAL_STYLES, grudgeLabel } from '../../js/engine/rivals.js';
import { releasePlayer } from '../../js/engine/season.js';
import { regCount, canPromote, canDemote, autoAssignLevels } from '../../js/engine/roster.js';
import { scoutLevelOf } from '../../js/engine/club.js';
import { assignNumber } from '../../js/engine/hof.js';
import { devCandidates, signDev, convertDev, canConvertDev } from '../../js/engine/kborules.js';
import * as LR from './longrun.js';
import * as TL from './talent.js';
import * as KB from './kbo.js';
import * as FN from './fun.js';
KB.setEdition((S0, p, k) => TL.addEdition(S0, p, k));   // S급 희귀화·등급 눈금 (SS·S+·S·A·B·C·D)   // 오래 해도 긴장이 남게: 다른 구단 따라오기·이사회 목표·해외 진출·유지비·명예의 전당·주간 사건
import { tradeOpen, aiTradeOffer, evaluateTrade, executeTrade, playerValue } from '../../js/engine/trade.js';
import { calcOvr } from '../../js/engine/player.js';
import { ensureLineupValid, autoLineup, autoPitching, firstTeam, available, fieldAt } from '../../js/engine/roster.js';
import { stepPA, pinchHit, manualPitchChange, setOrder, currentSlot, currentBatter, currentPitcher } from '../../js/engine/match.js';
import { GAMES_PER_WEEK, POS_KO, POS_FLEX, ROSTER } from '../../js/data/constants.js';
import { SUBS as ESUBS } from '../../js/data/club.js';

const KEY = 'rn_save', META = 'rn_meta';
export let S = null;
export const me = () => (S ? userTeam(S) : null);

// ── 저장 ──
export function has() { try { return !!localStorage.getItem(KEY); } catch { return false; } }
export function load() {
  try { const raw = localStorage.getItem(KEY); if (!raw) return null; S = JSON.parse(raw[0] === 'Z' ? decompressFromUTF16(raw.slice(1)) : raw); repair(); try { syncFac(); } catch {} mirror(); return S; } catch (e) { console.warn('rn load', e); return null; }
}
// 시험 화면에만 있는 방(면담실·장부 등)이 엔진 시설 칸에 들어가 경기·주간 진행이 멈추던 저장을 고쳐요 (엔진에 없는 칸은 빼고, 단계는 엔진 최대까지)
function repair() {
  for (const d of [...NPB_TEAMS, ...MLB_TEAMS]) { const t = S.teams?.[d.id]; if (t && d.id !== S.userTeamId && t.name !== d.name) { t.name = d.name; t.short = d.short; t.city = d.city; } }   // 해외 리그 구단 이름: 예전 저장에 남은 실제 구단 비슷한 이름을 가상 이름으로
  { const T = S.teams || {}, u = T[S.userTeamId];   // 12/27: 다른 리그로 올라간 저장 — 없어진 구단을 가리키는 라이벌·단장 기록을 지워요 ('o.roster' 오류)
    if (Array.isArray(S.rivals)) S.rivals = S.rivals.filter((r) => T[r.tid] && r.tid !== S.userTeamId);
    for (const t of Object.values(T)) { if (t.rivalId && !T[t.rivalId]) t.rivalId = null; if (t.rivalry) for (const id of Object.keys(t.rivalry)) if (!T[id]) delete t.rivalry[id]; }
    if (u && Array.isArray(S.teamOrder)) S.teamOrder = S.teamOrder.filter((id) => T[id]);
    if (u && Array.isArray(S.finalStandings)) S.finalStandings = S.finalStandings.filter((id) => T[id]);
    if (u && S.draft && Array.isArray(S.draft.order)) S.draft.order = S.draft.order.filter((id) => T[id]); }
  if (S.rn && !S.rn.ivComp) S.rn.ivComp = { pending: true };   // 고치기 전 저장: '오늘 면담' 계약금 보상 한 번 (새 게임은 newGame에서 done)
  { const t = S.teams?.[S.userTeamId]; if (t && t.name && t.name.includes(' ') && t.short && !t.name.split(' ').includes(t.short)) t.short = t.name.split(' ').pop(); }   // '한강 두'처럼 잘린 짧은 이름 → '두꺼비'
  for (const t of Object.values(S.teams || {})) {
    if (!t.subs) continue;
    for (const k of Object.keys(t.subs)) { const E = ESUBS[k]; if (!E) { delete t.subs[k]; continue; } if (t.subs[k].lv > E.levels.length) t.subs[k].lv = E.levels.length; }
  }
}
// ── 자동 백업: 폰 안(localStorage)에 최근 저장 몇 개를 따로 둬요. 저장이 깨지거나 비면 첫 화면에서 되살릴 수 있어요.
// 지금 하던 저장(rn_save)은 백업 때문에 덮거나 지우지 않아요. 공간이 모자라면 오래된 백업부터 비우고, 그래도 안 되면 백업만 건너뛰어요.
const BAK_N = 3, BAK_META = 'rn_bak_meta', bakKey = (i) => 'rn_bak_' + i;
const bakList = () => { try { const a = JSON.parse(localStorage.getItem(BAK_META) || '[]'); return Array.isArray(a) ? a.filter((x) => x && typeof x.slot === 'number') : []; } catch { return []; } };
const bakWrite = (a) => { try { localStorage.setItem(BAK_META, JSON.stringify(a)); } catch {} };
function bakDropOldest() { const a = bakList().sort((x, y) => x.at - y.at); const o = a.shift(); if (!o) return false; try { localStorage.removeItem(bakKey(o.slot)); } catch {} bakWrite(a); return true; }
const okRaw = (raw) => { try { const o = JSON.parse(raw[0] === 'Z' ? decompressFromUTF16(raw.slice(1)) : raw); return !!(o && o.teams && o.rn && o.userTeamId) ? o : null; } catch { return null; } };
// 덮어쓰기 직전의 저장(마지막으로 잘 읽힌 상태)을 백업 칸에 옮겨 둬요. 같은 주에 10분 안이면 건너뛰어요
function bakBeforeWrite() {
  let prev; try { prev = localStorage.getItem(KEY); } catch { return; } if (!prev) return;
  const o = okRaw(prev); if (!o) return;   // 깨진 저장은 백업하지 않아요
  const a = bakList(), last = a.slice().sort((x, y) => y.at - x.at)[0], wk = (() => { try { return o.week ?? o.rn?.weekNo ?? 0; } catch { return 0; } })();
  if (last && last.season === o.season && last.wk === wk && Date.now() - last.at < 10 * 60 * 1000) return;
  const used = new Set(a.map((x) => x.slot)); let slot = [...Array(BAK_N).keys()].find((i) => !used.has(i));
  if (slot == null) { const old = a.slice().sort((x, y) => x.at - y.at)[0]; slot = old.slot; a.splice(a.indexOf(old), 1); }
  const t = o.teams[o.userTeamId] || {}, m = { slot, at: o.savedAt || Date.now(), season: o.season, wk, name: t.name, w: t.w, l: t.l };
  for (let k = 0; k < BAK_N; k++) {
    try { localStorage.setItem(bakKey(slot), prev); bakWrite([...a, m]); return; }
    catch (e) { if (!a.length) return; const old = a.sort((x, y) => x.at - y.at).shift(); try { localStorage.removeItem(bakKey(old.slot)); } catch {} bakWrite(a); }   // 공간 부족: 가장 오래된 백업을 비우고 다시
  }
}
export function backups() { return bakList().filter((x) => { try { return !!localStorage.getItem(bakKey(x.slot)); } catch { return false; } }).sort((x, y) => y.at - x.at); }
// 저장 상태: ok(잘 읽힘) / empty(없음) / broken(있는데 못 읽음)
export function health() { let raw; try { raw = localStorage.getItem(KEY); } catch { return 'broken'; } if (!raw) return 'empty'; return okRaw(raw) ? 'ok' : 'broken'; }
// 백업으로 되살리기: 지금 저장이 깨졌거나 비었을 때만. 깨진 저장은 지우지 않고 rn_save_broken 에 옮겨 둬요
export function restoreBackup(slot) {
  const raw = (() => { try { return localStorage.getItem(bakKey(slot)); } catch { return null; } })(); const o = raw && okRaw(raw); if (!o) throw new Error('이 백업은 읽을 수 없어요');
  if (health() === 'ok') throw new Error('지금 저장이 멀쩡해서 되살리지 않았어요');
  try { const cur = localStorage.getItem(KEY); if (cur) localStorage.setItem('rn_save_broken', cur); } catch {}
  for (let k = 0; k <= BAK_N; k++) { try { localStorage.setItem(KEY, raw); break; } catch (e) { if (!bakDropOldest()) throw e; } }
  S = o; repair(); try { syncFac(); } catch {} save(); return S;
}
export function save() {
  if (!S) return false;
  try {
    S.savedAt = Date.now();
    try { bakBeforeWrite(); } catch {}
    const data = 'Z' + compressToUTF16(JSON.stringify(S));
    for (let k = 0; ; k++) { try { localStorage.setItem(KEY, data); break; } catch (e) { if (k > BAK_N || !bakDropOldest()) throw e; } }   // 공간이 모자라면 백업을 비워서라도 지금 저장은 꼭 써요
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
  const diff = ['easy', 'normal', 'hard'].includes(o.diff) ? o.diff : 'normal';
  S = createNewGame({ city: o.city, name: o.name, emblem: 'flame', philosophy: 'balanced', difficulty: diff, seasonLength: 144, colorIdx: 0, userBoost: +(globalThis.__UB ?? { easy: 3.5, normal: 3.25, hard: 3 }[diff]) });   // KBO 정규시즌 144경기
  S.mgrMarket = managerCandidates(S);
  S.rn = { v: 1, ivComp: { done: 'new' }, diff, pre: 'hire', firstSeason: S.season, goals: FIRST_GOALS.map((g) => ({ id: g.id, done: false })), rescued: false, emblem: o.emblem || 'maehwa', sec: o.sec === 'm' ? 'm' : 'f', fac: Object.fromEntries(PROTO_PLACES.map((k) => [k, 1])), psubs: {}, bc: { tier: 1, yrs: 1, left: 1 }, goods: { made: [], price: 1 }, last: null, weekNo: 0 };
  try { for (const k of ['proto-fac', 'proto-bc', 'proto-goods']) localStorage.removeItem(k); } catch {}
  save(); return S;
}

// ── 예전 시험 칸과 맞추기 ──
const ENGINE_BLD = ['stadium', 'clubhouse', 'futures'];
export function facLv(k) { const t = me(); if (k === 'camp') return Math.max(1, CAMP_KEYS.indexOf(campPlan(S).loc) + 1); if (ENGINE_BLD.includes(k)) return t.buildings?.[k]?.lv || 1; return S.rn.fac[k] || 1; }
// 최첨단 증축 (5단계 다음): 단계는 5에 두고 따로 표시해요 (엔진 건물은 5단계까지라서)
export const htOn = (k) => !!(S.rn?.ht && S.rn.ht[k]);
export const viewLv = (k) => facLv(k) + (htOn(k) ? 1 : 0);
export function setFac(k, lv) {
  const t = me(); if (k === 'camp') return;
  if (lv >= 6) { S.rn.ht = { ...(S.rn.ht || {}), [k]: 1 }; lv = 5; }
  if (ENGINE_BLD.includes(k)) { t.buildings = t.buildings || {}; t.buildings[k] = { ...(t.buildings[k] || {}), lv }; if (k === 'stadium') t.capacity = [12000, 17000, 23000, 30000, 38000][lv - 1] || t.capacity; }
  else S.rn.fac[k] = lv;
  syncFac(); goalCheck();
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
  const pr = S.rn?.pre;
  if (pr) { const y = S.phase === 'regular' ? S.season : S.season + 1; return pr === 'hire' ? [`${y}년 1월`, '감독·코치진 선임'] : pr === 'camp' ? [`${y}년 2월`, '스프링캠프 준비'] : pr === 'exhib' ? [`${y}년 3월`, '시범경기'] : [`${y}년 3월 말`, '개막 준비 끝']; }
  if (S.phase === 'regular') { const w = week(); return [`${S.season}년 ${4 + Math.floor(w / 4)}월 ${['첫째', '둘째', '셋째', '넷째'][w % 4]} 주`, S.day === 0 ? '개막전' : '정규시즌']; }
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
// 원정 구장 단계: 상대가 지은 구장이 있으면 그 단계, 없으면 오래된 프로 구단답게 3~4단계(팀 힘으로)
export function stadLvOf(tid) { const t = S.teams[tid]; if (!t) return 3; const b = t.buildings?.stadium?.lv || 0; if (b > 1) return Math.min(5, b); return (t.strength || 70) >= 71 ? 4 : 3; }
export function liveGame() { const g = prepareUserLiveGame(S); return g; }
function snap() { const t = me(); return { w: t.w, l: t.l, cash: t.cash, day: S.day, phase: S.phase, rank: rank(), stats: Object.fromEntries(t.roster.map((id) => { const p = S.players[id]; return [id, { h: p.cur?.bat?.h || 0, hr: p.cur?.bat?.hr || 0, rbi: p.cur?.bat?.rbi || 0, so: p.cur?.pit?.so || 0, outs: p.cur?.pit?.outs || 0, er: p.cur?.pit?.er || 0, inj: !!p.injury }]; })) }; }
export function playWeek(live = null) {
  try { LR.expire(S, lrCtx()); } catch (e) { console.warn('lr', e); }
  try { if (S.phase === 'regular' || S.phase === 'post') trApply(); } catch (e) { console.warn('train', e); }   // 이번 주 훈련 (훈련장에서 고른 것, 아니면 감독 추천)
  S.rn.waiverNow = waiverTick();
  if (S.phase === 'regular' || S.phase === 'post') S.rn.staffSeen = Object.fromEntries(Object.entries(me().staff || {}).filter(([, v]) => v).map(([k, v]) => [k, { name: v.name, grade: v.grade }]));   // 시즌 끝에 계약이 끝나 떠난 코치진을 선임 안내에서 알려 주려고
  const b = snap(), games = [], lg0 = ledgerSnap();
  const lv0 = Object.fromEntries(me().roster.map((id) => [id, S.players[id]?.level])), sk0 = Object.fromEntries(me().roster.map((id) => [id, S.players[id]?.streak || null]));   // 다치면 엔진이 2군(재활)으로 내려서, 다치기 전 자리로 1군 부상을 가려요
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
  const hurt = t.roster.map((id) => S.players[id]).filter((p) => p && p.injury && !b.stats[p.id]?.inj).map((p) => ({ pid: p.id, lvl: lv0[p.id] ?? p.level, name: p.name, what: p.injury.name, weeks: p.injury.weeks }));
  { S.rn.ih = S.rn.ih || {}; for (const id of t.roster) { const p = S.players[id]; if (p && p.injury && !b.stats[id]?.inj && !['camp', 'leave'].includes(p.injury.cause)) S.rn.ih[id] = [...(S.rn.ih[id] || []), { n: clean(p.injury.name), s: S.season, w: p.injury.weeks }].slice(-8); } }   // 카드 이력 탭 부상 기록
  const risers = (S.weekLog?.risers || []).filter((r) => S.players[r.pid]?.team === S.userTeamId).slice(0, 3).map((r) => ({ ...r, by: coachCredit(r.pid) }));
  S.rn.weekNo = (S.rn.weekNo || 0) + 1;
  { const lg1 = ledgerSnap(), fresh = lg1.inc < lg0.inc, d = Object.fromEntries(Object.keys(lg1).map((k) => [k, Math.max(0, fresh ? lg1[k] : lg1[k] - lg0[k])]));   // 이번 주 장부 (경영실 장부·스폰서 진열장 그래프)
    S.rn.wkLog = [...(S.rn.wkLog || []), { n: S.rn.weekNo, s: S.season, ...d, cash: Math.round(t.cash) }].slice(-12); }
  scoutTick();
  try { monthTick(); } catch (e) { console.warn('report', e); }
  try { ringCalls(); } catch (e) {}
  const askNew = mgrTick();
  const moments = momentsWeek(sk0);
  { const H = (S.rn.h2h = S.rn.h2h || {}), y = (H[S.season] = H[S.season] || {}); for (const g of games) { const r = (y[g.opp.id] = y[g.opp.id] || [0, 0]); if (g.us > g.them) r[0]++; else if (g.us < g.them) r[1]++; } }   // 맞대결 기록 (라이벌)
  S.rn.last = { moments, games, w: t.w - b.w, l: t.l - b.l, cash: t.cash - b.cash, rank: a.rank, rankWas: b.rank, pow, hurt, risers, phase: S.phase, wasPhase: b.phase, champion: S.post?.champion || null };
  // 첫 시즌엔 돈이 바닥나도 게임이 끝나지 않게 스폰서가 한 번 도와줘요
  if (S.season === S.rn.firstSeason && t.cash < 0 && !S.rn.rescued) { const amt = Math.round((-t.cash + 20000) / 1000) * 1000; t.cash += amt; t.ledger.income = (t.ledger.income || 0) + amt; S.rn.rescued = true; S.rn.last.rescue = amt; }
  S.rn.last.goals = goalCheck();
  try { if (b.phase === 'regular') S.rn.last.wg = KB.wgCheck(S, S.rn.last); KB.wgEnsure(S); } catch (e) { console.warn('wg', e); }   // 이번 주 작은 목표
  try { S.rn.last.sec = secTidy(); S.rn.last.why = whyWeek(); } catch (e) { console.warn('sec', e); }   // 자잘한 편지 비서 정리 · 팬·기분 바뀐 이유
  if (askNew) S.rn.last.mgrAsk = askNew;
  try { FN.tauntTrim(S, answerOne); S.rn.last.rv = FN.rivalWeek(S, games); S.rn.last.grow = FN.growWeek(S); FN.legacyWeek(S); const an = FN.achNew(S, lrCtx()); if (an.length) S.rn.last.ach = an; } catch (e) { console.warn('fun', e); }   // 라이벌·키운 선수·기념 사업·업적 (fun.js)
  try { if (S.phase === 'regular') { if (!(S.rn.growS >= S.season)) TL.growSnap(S); TL.capApply(S); TL.rehabWeek(S); TL.seasonFun(S, (x) => pushMail(S, x)); KB.week(S, (x) => pushMail(S, x)); } } catch (e) { console.warn('rehab/fun', e); }
  try { if (S.phase === 'regular') TL.atmosphereWeek(S, t.roster.map((id) => S.players[id]).filter((p) => p && p.level === 1), S.rn.last, (x) => pushMail(S, x)); } catch (e) { console.warn('atm', e); }
  try { syncFac(); const up = LR.upkeepWeek(S, lrCtx()); if (up) S.rn.last.cash -= up; LR.bridgeEvent(S); LR.midSeason(S); lrEnding(); } catch (e) { console.warn('lr', e); }
  save(); return S.rn.last;
}
// ── 한 달(4주)에 한 번 감독·코치진 보고서: 감독(성적·문제), 타격·투수코치(우리 타선·마운드, 잘하는·부진한·크는 선수),
//    2군 감독(2군을 어떻게 돌리는지, 올릴 만한 선수), 트레이너(부상), 스카우트 팀장(드래프트 후보). 코치 눈이 나쁘면 고르는 선수가 틀릴 수 있어요
function moSnap() { const t = me(); return { w: t.w, l: t.l, rank: rank(), wk: S.rn.weekNo || 0, ovr: Object.fromEntries(t.roster.map((id) => [id, calcOvr(S.players[id])])) }; }
function monthTick() {
  if (S.phase !== 'regular' && !(S.phase === 'post' && S.rn.mo)) return;
  if (!S.rn.mo || S.rn.mo.s !== S.season) { S.rn.mo = { ...moSnap(), s: S.season }; return; }
  if ((S.rn.weekNo || 0) - S.rn.mo.wk < 4) return;
  S.rn.report = buildReport(S.rn.mo); S.rn.repNew = true; S.rn.mo = { ...moSnap(), s: S.season };
}
const f3 = (v) => v.toFixed(3).replace(/^0/, ''), f2 = (v) => v.toFixed(2);
function lgLines() {   // 리그 평균 (모든 구단 1군 기록 합)
  let ab = 0, h = 0, hr = 0, outs = 0, er = 0;
  for (const p of Object.values(S.players)) { if (!p.team) continue; const b = p.cur?.bat, q = p.cur?.pit; if (b) { ab += b.ab || 0; h += b.h || 0; hr += b.hr || 0; } if (q) { outs += q.outs || 0; er += q.er || 0; } }
  return { avg: ab ? h / ab : 0.26, era: outs ? er * 27 / outs : 4.5, hrPer: S.teamOrder.length ? hr / S.teamOrder.length : 0 };
}
function buildReport(mo) {
  const t = me(), lg = lgLines(), roster = t.roster.map((id) => S.players[id]).filter(Boolean), dw = t.w - mo.w, dl = t.l - mo.l, rk = rank();
  const first = roster.filter((p) => p.level === 1), fut = roster.filter((p) => p.level !== 1);
  let ab = 0, h = 0, hr = 0, outs = 0, er = 0; for (const p of first) { const b = p.cur?.bat, q = p.cur?.pit; if (b) { ab += b.ab || 0; h += b.h || 0; hr += b.hr || 0; } if (q) { outs += q.outs || 0; er += q.er || 0; } }
  const avg = ab ? h / ab : 0, era = outs ? er * 27 / outs : 0;
  const grow = (p) => calcOvr(p) - (mo.ovr[p.id] ?? calcOvr(p));
  const seen = (s, p, v, k) => v + (s ? (100 - eyeOf(s, k)) / 9 * noise(s.name + p.id + S.rn.weekNo) : 0);   // 코치 눈으로 본 값 (흔들려요)
  const nm = (p) => `<b>${p.name}</b>`, eun = (n) => (((n || '').charCodeAt((n || '').length - 1) - 0xac00) % 28 > 0 ? '은' : '는'), out = [], month = Math.max(1, Math.round((S.rn.weekNo || 0) / 4));
  const sec = (role, fn) => { const s = staffOf(role); if (!s) { out.push({ role, ko: roleKo(role), empty: true, lines: [`${roleKo(role)} 자리가 비어 있어서 이번 달 보고서가 없어요.`] }); return; } const L = fn(s).filter(Boolean); out.push({ role, ko: roleKo(role), name: s.name, grade: s.grade, eye: Math.round(eyeOf(s, ROLE_EYE[role] || ['develop'])), lines: L.map((x) => x.t || x), tone: L.reduce((a, x) => a + (x.v || 0), 0) }); };
  sec('manager', (m) => {
    const L = [{ t: `이번 달 <b>${dw}승 ${dl}패</b>, 지금 <b>${rk}위</b>예요${mo.rank && mo.rank !== rk ? ` (한 달 전 ${mo.rank}위)` : ''}. ${dw > dl ? '분위기가 좋습니다.' : dw < dl ? '솔직히 실망스러운 한 달이었습니다.' : '반반이었어요.'}`, v: dw - dl }];
    const bat = avg - lg.avg, pit = lg.era - era;
    L.push({ t: bat < -0.01 && pit < -0.3 ? '타선도 마운드도 리그 평균보다 처져요. 전력 보강이 필요합니다.' : bat < pit ? `제일 걱정은 <b>타선</b>이에요. 팀 타율 ${f3(avg)} (리그 ${f3(lg.avg)}).` : `제일 걱정은 <b>마운드</b>예요. 팀 평균자책 ${f2(era)} (리그 ${f2(lg.era)}).`, v: bat < -0.01 && pit < -0.3 ? -1 : 0 });
    const tired = first.filter((p) => (p.morale ?? 60) < 40).length;
    if (tired) L.push({ t: `기분이 처진 선수가 <b>${tired}명</b> 있어요. 출전·연봉 편지를 챙겨 주세요.`, v: -1 });
    { const w = TL.revealWant(S, first, m); if (w) L.push({ t: w, v: 0 }); }
    { const w = KB.milReport(S); if (w) L.push({ t: w, v: 0 }); }
    { const A = S.rn.atm; if (A) L.push({ t: `팀 분위기는 <b>${TL.atmKo(A.v)}</b>(${A.v > 0 ? '+' : ''}${A.v})${A.lead.length ? `. ${A.lead.join('·')} 선수가 라커룸을 잘 이끌어요` : ''}${A.grumps.length ? `. ${A.grumps.map((g) => g.name).join('·')} 선수는 불만이 많아요` : ''}.`, v: A.v >= 2 ? 1 : A.v <= -2 ? -1 : 0 }); }   // 선수 속마음 한 명씩
    const req = m.req && !m.req.done ? clean(m.req.ko || m.req.text || '') : '';
    if (req) L.push(`구단주님께 부탁드린 건: ${req}`);
    const rel = Math.round(m.rel ?? 55); L.push({ t: rel >= 65 ? '구단주님과 호흡은 좋습니다. 믿고 맡겨 주셔서 감사합니다.' : rel < 40 ? '요즘 제 방식에 간섭이 많다고 느낍니다. 한번 이야기 나누고 싶습니다.' : '앞으로도 잘 맞춰 가 보겠습니다.', v: rel < 40 ? -1 : 0 });
    return L;
  });
  for (const [role, type] of [['hitCoach', 'B'], ['pitchCoach', 'P']]) sec(role, (c) => {
    const ps = first.filter((p) => p.type === type), K = type === 'P' ? ['velo', 'control', 'breaking'] : ['contact', 'power', 'eye'];
    const val = (p) => { if (type === 'B') { const b = p.cur?.bat; return b && b.ab >= 20 ? batLine(b).ops : null; } const q = p.cur?.pit; return q && q.outs >= 15 ? -pitLine(q).era : null; };
    const rated = ps.map((p) => ({ p, v: val(p) })).filter((x) => x.v != null);
    const hot = rated.slice().sort((a, b) => seen(c, b.p, b.v * 40, K) - seen(c, a.p, a.v * 40, K))[0], cold = rated.slice().sort((a, b) => seen(c, a.p, a.v * 40, K) - seen(c, b.p, b.v * 40, K))[0];
    const gr = roster.filter((p) => p.type === type).sort((a, b) => seen(c, b, grow(b) * 3, K) - seen(c, a, grow(a) * 3, K))[0];
    const L = [type === 'B' ? { t: `팀 타율 <b>${f3(avg)}</b>, 홈런 ${hr}개예요. 리그 평균 ${f3(lg.avg)}보다 ${avg >= lg.avg ? '<b>높아요</b>' : '<b>낮아요</b>'}.`, v: avg >= lg.avg ? 1 : -1 } : { t: `팀 평균자책 <b>${f2(era)}</b>예요. 리그 평균 ${f2(lg.era)}보다 ${era <= lg.era ? '<b>좋아요</b>' : '<b>나빠요</b>'}.`, v: era <= lg.era ? 1 : -1 }];
    if (hot) L.push(`요즘 제일 좋은 선수: ${nm(hot.p)}${type === 'B' ? ` (OPS ${f3(hot.p.cur.bat ? batLine(hot.p.cur.bat).ops : 0)})` : ` (평균자책 ${f2(pitLine(hot.p.cur.pit).era)})`}.`);
    if (cold && cold !== hot) L.push({ t: `${nm(cold.p)}${eun(cold.p.name)} ${type === 'B' ? '방망이가 안 맞아요' : '공이 몰려요'}. ${type === 'B' ? '타순을 내리거나 쉬게 하는 것도 방법이에요.' : '선발 순서를 바꾸거나 불펜으로 돌리는 것도 생각해 보세요.'}`, v: -1 });
    { const fl = facLine(role); if (fl) L.push(fl); }
    if (gr) L.push({ t: `이번 달 가장 많이 큰 선수: ${nm(gr)}${grow(gr) > 0 ? ` (능력 +${grow(gr)})` : ''}.`, v: grow(gr) > 0 ? 1 : 0 });
    return L;
  });
  sec('futuresMgr', (f) => {
    const dev = eyeOf(f, ['develop']), young = fut.filter((p) => p.age <= 23);
    const L = [{ t: `2군에 <b>${fut.length}명</b>이 있어요. ${dev >= 70 ? '젊은 선수는 매주 빠짐없이 경기에 내보내고, 훈련은 한 사람씩 약점부터 잡고 있어요.' : dev >= 55 ? '주전 9명과 선발 6명을 정해 매주 돌리고 있어요.' : '경기는 나이 많은 선수 위주로 돌리고 있어요. 어린 선수 기회가 적은 편이에요.'}`, v: dev >= 70 ? 1 : dev < 55 ? -1 : 0 }];
    const perf = fut.map((p) => { const b = p.cur?.fut; if (!b) return null; if (p.type === 'B' && b.ab >= 20) return { p, v: (b.h || 0) / b.ab, t: `타율 ${f3((b.h || 0) / b.ab)}, 홈런 ${b.hr || 0}개` }; if (p.type === 'P' && b.outs >= 15) { const e = b.er * 27 / b.outs; return { p, v: 0.5 - e / 20, t: `평균자책 ${f2(e)}` }; } return null; }).filter(Boolean).sort((a, b) => b.v - a.v);
    if (perf[0]) L.push(`2군 성적 1위: ${nm(perf[0].p)} (${perf[0].t}).`);
    const gy = young.slice().sort((a, b) => seen(f, b, grow(b) * 3, ['develop']) - seen(f, a, grow(a) * 3, ['develop']))[0];
    if (gy) L.push({ t: `제일 빨리 크는 어린 선수: ${nm(gy)} (${gy.age}세)${grow(gy) > 0 ? `, 한 달 새 능력 +${grow(gy)}` : ''}.`, v: grow(gy) > 0 ? 1 : 0 });
    const reg = (type) => first.filter((p) => p.type === type).map(calcOvr).sort((a, b) => b - a)[type === 'P' ? 9 : 8] ?? 55;
    const ready = fut.map((p) => ({ p, e: seen(f, p, calcOvr(p), ['develop']) - reg(p.type) })).sort((a, b) => b.e - a.e)[0];
    if (ready && ready.e >= -2) L.push({ t: `1군에 올려 볼 만한 선수: ${nm(ready.p)} (${POS_KO[ready.p.pos] || ''}, ${G5(calcOvr(ready.p)).replace('E', 'D')}). 지금 1군 주전과 비슷해요.`, v: 1 });
    else L.push('지금 당장 1군에 올릴 만한 선수는 없어요. 조금 더 키울게요.');
    { const fl = facLine('futuresMgr'); if (fl) L.push(fl); }
    return L;
  });
  sec('trainer', () => {
    const hurt = roster.filter((p) => p.injury).sort((a, b) => b.injury.weeks - a.injury.weeks);
    return [...(hurt.length ? [{ t: `지금 다친 선수 <b>${hurt.length}명</b>이에요.`, v: -1 }, hurt.slice(0, 3).map((p) => `${nm(p)} ${clean(p.injury.name)} ${p.injury.weeks}주`).join(' · ')] : [{ t: '이번 달은 크게 다친 선수가 없어요. 몸 관리 잘 되고 있습니다.', v: 1 }]), facLine('trainer')];
  });
  sec('headScout', () => {
    const r = scoutReport(); if (!r) return ['지금은 드래프트 후보를 볼 시기가 아니에요.', facLine('headScout')];
    const top = r.list.filter((p) => !p.fog).sort((a, b) => (b.mid || 0) - (a.mid || 0))[0];
    return [`${r.year} 드래프트 후보를 <b>${r.list.length}명</b> 봤어요.`, top ? `지금까지 눈에 띄는 선수: <b>${top.name}</b> (${top.origin}, ${top.pos}). 크면 ${top.lo}~${top.hi}까지 봅니다.` : '아직 확실히 눈에 띄는 선수는 없어요. 고교·대학에 더 보내 주세요.', facLine('headScout')]
  });
  return { month, season: S.season, wk: S.rn.weekNo, w: dw, l: dl, rank: rk, secs: out };
}
export function staffReport() { const r = S.rn?.report || null; return r && r.season === S.season ? r : r; }
export function reportSeen() { if (S.rn.repNew) { S.rn.repNew = false; save(); } }
export const reportNew = () => !!S.rn?.repNew;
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
  if (S.phase === 'offseason') { try { LR.seasonEnd(S, lrCtx()); } catch (e) { console.warn('lr', e); } runOffseasonStart(S); try { LR.offseasonStart(S, lrCtx()); } catch (e) { console.warn('lr', e); } }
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
  // 캠프는 바로 돌리지 않아요: KBO처럼 선임(계약 끝난 감독·코치 채우기) → 스프링캠프 → 시범경기 → 개막 순서로 사무실에서 하나씩
  if (S.phase === 'camp') { S.rn.pre = 'hire'; S.rn.myXI = false; S.mgrMarket = managerCandidates(S); genStaffMarket(S); }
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
let LS = null;   // 시범경기를 직접 볼 때 쓰는 복사본 (순위·기록엔 안 들어가요)
const LSt = () => LS || S;
export const live = { stepPA: (g) => stepPA(LSt(), g), pinchHit: (g, pid) => pinchHit(LSt(), g, currentSlot(g), pid), pitchChange: (g, pid) => manualPitchChange(LSt(), g, pid), pinchRun, hold: holdP, setOrder, batter: (g) => currentBatter(LSt(), g), pitcher: (g) => currentPitcher(LSt(), g) };
// ── 시설 효과: 시험 화면 시설(훈련장·드래프트 회의실·FA 협상실·방송사)도 엔진에 진짜로 반영해요 ──
// 훈련장 = 모든 선수 성장 배율, 드래프트 회의실 = 스카우트 보는 눈, 협상실 = FA 선수 마음, 방송사 = 중계권 수입
const TRAIN_G = [1, 1.03, 1.06, 1.1, 1.14], TRAIN_COST = [0, 6000, 18000, 50000, 130000], TRAIN_T = ['공터 연습장', '동네 연습장', '천막 훈련장', '창고 실내 훈련장', '실내 훈련관'];
const DRAFT_EYE = [0, 0.4, 0.8, 1.2, 1.6], FA_HEART = [0, 5, 10, 15, 20], BC_MULT = [1, 1.3, 1.7, 2.2, 2.8];
function syncFac() {
  const t = me(); if (!t || !S.rn) return; const f = S.rn.fac || {};
  t.trainMult = TRAIN_G[(f.train || 1) - 1]; t.draftEye = DRAFT_EYE[(f.draft || 1) - 1]; t.faHeart = FA_HEART[(f.fa || 1) - 1];
  t.bcMult = BC_MULT[Math.max(1, Math.min(5, S.rn.bc?.tier || 1)) - 1];
  // 최첨단 증축 효과
  if (htOn('clubhouse')) t.trainMult *= 1.06; if (htOn('train')) t.trainMult *= 1.08; if (htOn('futures')) t.trainMult *= 1.04;
  if (htOn('money')) t.bcMult *= 1.1; if (htOn('front')) t.draftEye += 0.3; if (htOn('draft')) t.draftEye += 0.6; if (htOn('fa')) t.faHeart += 8;
  { const av = S.rn.atm?.v || 0; if (av) t.trainMult *= 1 + av * 0.006; }   // 팀 분위기: 좋으면 다 같이 빨리 커요 (±6%)
  if (htOn('stadium') && t.capacity !== t._htCap) { t.capacity = (t.capacity || 0) + 8000; t._htCap = t.capacity; }   // 엔진이 매주 관중석을 다시 셈해도 한 번만 더해요
}
const pc = (m) => Math.round((m - 1) * 100);
export function facEffects() {
  syncFac();
  const t = me(), e = clubEffects(t), CH = BUILDINGS.clubhouse.levels, FU = BUILDINGS.futures.levels, ST = BUILDINGS.stadium.levels;
  const lv = { clubhouse: facLv('clubhouse'), futures: facLv('futures'), stadium: facLv('stadium'), train: facLv('train') };
  return {
    clubhouse: { lv: lv.clubhouse, title: CH[lv.clubhouse - 1].title, now: pc(CH[lv.clubhouse - 1].growth), next: CH[lv.clubhouse] ? pc(CH[lv.clubhouse].growth) : null, cost: CH[lv.clubhouse]?.cost },
    futures: { lv: lv.futures, title: FU[lv.futures - 1].title, now: pc(FU[lv.futures - 1].growth * e.futGrowth), next: FU[lv.futures] ? pc(FU[lv.futures].growth * e.futGrowth) : null, cost: FU[lv.futures]?.cost },
    train: { lv: lv.train, title: TRAIN_T[lv.train - 1], now: pc(TRAIN_G[lv.train - 1]), next: TRAIN_G[lv.train] ? pc(TRAIN_G[lv.train]) : null, cost: TRAIN_COST[lv.train] },
    stadium: { lv: lv.stadium, title: ST[lv.stadium - 1].title, now: ST[lv.stadium - 1].cap, next: ST[lv.stadium]?.cap || null, cost: ST[lv.stadium]?.cost },
    med: { injury: Math.round((1 - e.injury) * 100), heal: Math.round((e.heal || 0) * 100), rec: Math.round((e.recovery || 0) * 10) / 10, pit: Math.round((e.pitRecovery || 0) * 10) / 10, mood: Math.round(e.mood || 0) },
    draftEye: t.draftEye, faHeart: t.faHeart, bc: S.rn.bc?.tier || 1,
  };
}
// 코치진 보고서에 붙는 시설 한 줄 (그 코치가 맡은 일과 이어진 시설)
function facLine(role) {
  const F = facEffects(), won = (n) => wonKo(n);
  if (role === 'pitchCoach') { const b = F.clubhouse; return b.now <= 0 ? { t: `클럽하우스가 <b>${b.title}</b>라 1군 훈련 효율이 그대로예요. 한 단계 올리면(${won(b.cost)}) <b>+${b.next}%</b>예요.`, v: -1 } : { t: `<b>${b.title}</b> 덕분에 1군 성장이 <b>+${b.now}%</b> 빨라요.${b.next != null ? ` 다음 단계면 +${b.next}%예요.` : ''}`, v: 1 }; }
  if (role === 'hitCoach') {
    const a = F.train, b = F.clubhouse;
    if (a.lv === 1 && a.next != null) return { t: `훈련장이 아직 <b>${a.title}</b>라 훈련 효율이 그대로예요. 한 단계만 올려도(${won(a.cost)}) 모두 <b>+${a.next}%</b> 빨리 커요.`, v: -1 };
    return { t: `<b>${a.title}</b> 덕분에 모든 선수가 <b>+${a.now}%</b> 빨리 커요.${a.next != null ? ` 한 단계 더 올리면 +${a.next}%예요.` : ''}`, v: 1 };
  }
  if (role === 'futuresMgr') { const a = F.futures; return a.now <= 0 ? { t: `2군이 <b>${a.title}</b>을 빌려 써서 성장이 느려요. 전용 구장(${won(a.cost)})이면 2군 성장 <b>+${a.next}%</b>예요.`, v: -1 } : { t: `<b>${a.title}</b> 덕분에 2군 성장이 <b>+${a.now}%</b> 빨라요.${a.next != null ? ` 다음 단계면 +${a.next}%예요.` : ''}`, v: 1 }; }
  if (role === 'trainer') { const m = F.med; return m.injury <= 0 && m.heal <= 0 && !m.rec ? { t: '치료실·의무팀이 아직 없어서 다치는 선수가 많고 회복도 느려요. 클럽하우스에 치료실을 들이거나 프런트 의무팀을 키우면 좋아져요.', v: -1 } : { t: `치료 시설 덕분에 부상 위험 <b>-${Math.max(0, m.injury)}%</b>${m.heal ? `, 회복 <b>+${m.heal}%</b>` : ''}${m.pit ? `, 투수 컨디션 회복 +${m.pit}` : ''}예요.`, v: 1 }; }
  if (role === 'headScout') return F.draftEye ? { t: `드래프트 회의실 덕분에 후보 잠재력이 더 또렷하게 보여요 (보는 눈 +${F.draftEye}).`, v: 1 } : { t: '드래프트 방이 접이식 탁자라 후보를 오래 못 봐요. 회의실을 키우면 잠재력이 더 또렷해져요.', v: 0 };
  return null;
}
// ── 경영: 입장권 가격·관중·수입·지출과 예산 회의 ──
const lgM = () => LEAGUES[S.league || 'KBO'].ticketMult;
function estAtt(price) {
  const t = me(), g = t.w + t.l, winF = 0.82 + (g ? t.w / g : 0.5) * 0.55, diffF = { easy: 1.2, normal: 1, hard: 0.85 }[S.settings?.difficulty || 'normal'];
  return Math.round(Math.min(t.capacity, (4600 + t.fans * 0.12) * winF * Math.pow(1.5 * lgM() / Math.max(0.3, price), 0.6) * diffF));
}
const weeksLeft = () => (S.phase === 'regular' ? Math.max(0, weeksInSeason(S) - Math.floor(S.day / GAMES_PER_WEEK)) : 0);
export function finInfo() {
  syncFac();
  const t = me(), g = t.ledger || {}, lg = t.lastGate && t.lastGate.season === S.season ? t.lastGate : null, wk = (S.rn.wkLog || []).filter((w) => w.s === S.season);
  const att = t.attLog?.length ? Math.round(t.attLog.reduce((a, b) => a + b, 0) / t.attLog.length) : null;
  const net4 = wk.slice(-4), avgNet = net4.length ? net4.reduce((a, w) => a + w.inc - w.exp, 0) / net4.length : null;
  return { cash: Math.round(t.cash), price: t.ticket, won: Math.round(t.ticket * 10000), cap: t.capacity, last: lg ? { att: lg.att, sell: lg.sell, ticket: lg.ticket, merch: lg.merch } : null, avgAtt: att,
    est: estAtt(t.ticket), estUp: estAtt(t.ticket + 0.1), estDn: estAtt(Math.max(0.5, t.ticket - 0.1)), fans: t.fans, avgNet, weeksLeft: weeksLeft(),
    inc: { ticket: g.ticket || 0, merch: g.merch || 0, sp: g.sponsorPay || 0, tv: g.broadcast || 0, comp: g.comp || 0 }, exp: { sal: g.salary || 0, staff: g.staffPay || 0, upkeep: g.upkeep || 0, rel: g.release || 0, etc: (g.promo || 0) + (g.signing || 0) } };
}
export function setTicket(d) {
  const t = me(), np = Math.round(Math.max(0.5, Math.min(5, t.ticket + d)) * 10) / 10; if (np === t.ticket) return null;
  t.ticket = np; save(); return { won: Math.round(np * 10000), est: estAtt(np) };
}
// 예산 회의 사람들: 단장·경리는 구단마다 한 번 정해져요. 경영실이 클수록 일 잘하는 사람이 와요(보는 눈)
const FIN_N = { gm: ['서정한', '오민수', '권태경', '임성재', '한도윤', '배석진'], clerk: ['김미란', '정소율', '유가람', '조은비', '남궁현', '노해인'] };
function finStaff() {
  const f = (S.rn.finStaff = S.rn.finStaff || {}), lvB = (facLv('money') - 1) * 4;
  for (const k of ['gm', 'clerk']) if (!f[k]) { const h = hseed(me().name + k + S.rn.firstSeason); f[k] = { name: FIN_N[k][h % 6], eye: 45 + (h >> 4) % 36 }; }
  return { gm: { ...f.gm, eye: Math.min(95, f.gm.eye + lvB) }, clerk: { ...f.clerk, eye: Math.min(95, f.clerk.eye + lvB) } };
}
const gEye = (e) => (e >= 80 ? 'A' : e >= 68 ? 'B' : e >= 56 ? 'C' : 'D');
export function budgetMeet() {
  const F = finInfo(), P = finStaff(), out = [], fx = facEffects(), seed = `${S.season}|${S.rn.weekNo || 0}`;
  // 경리: 시즌 끝 남는 돈 예측 + 입장권 가격
  {
    const c = P.clerk, err = (100 - c.eye) / 100 * noise(c.name + seed) * 0.45;
    const proj = F.avgNet == null ? null : Math.round((F.cash + F.avgNet * F.weeksLeft) * (1 + err));
    let say = proj == null ? '첫 경기 주가 지나야 시즌 끝 돈을 예측할 수 있어요.' : `이대로면 시즌 끝에 <b>${wonKo(proj)}</b> 남습니다. ${proj < 0 ? '적자예요. 들어올 돈을 늘려야 합니다.' : proj < F.cash ? '조금씩 줄고 있어요.' : '흑자예요.'}`;
    const fill = F.last ? F.last.att / F.cap : F.avgAtt ? F.avgAtt / F.cap : null, fillSeen = fill == null ? null : fill + err * 0.6;
    let act = null;
    if (fillSeen != null && fillSeen >= 0.97) { say += ` 관중석이 꽉 차니 <b>입장권을 1,000원 올려도</b> 됩니다 (예상 ${F.estUp.toLocaleString()}명).`; act = { key: 'tk+', label: '입장권 1,000원 올리기' }; }
    else if (proj != null && proj < 0 && fillSeen != null) { say += ` <b>입장권을 1,000원 올리면</b> 관중은 조금 줄어도(예상 ${F.estUp.toLocaleString()}명) 수입은 늘어요.`; act = { key: 'tk+', label: '입장권 1,000원 올리기' }; }
    else if (fillSeen != null && fillSeen < 0.6) { say += ` 자리가 많이 비어요. <b>1,000원 내리면</b> 수입은 조금 줄지만 관중이 늘어요 (예상 ${F.estDn.toLocaleString()}명).`; act = { key: 'tk-', label: '입장권 1,000원 내리기' }; }
    else if (fillSeen != null) say += ' 입장권 값은 지금이 적당해 보여요.';
    out.push({ role: 'clerk', ko: '경리', name: c.name, grade: gEye(c.eye), face: 'clerk', say: `"${say}"`, act });
  }
  // 단장: 다음에 돈 쓸 곳 (성장·관중 효과를 돈으로 나눠 비교, 눈이 낮으면 엉뚱한 곳을 꼽기도 해요)
  {
    const g = P.gm, C = [];
    if (fx.train.next != null) C.push({ k: 'train', ko: `훈련장 ${fx.train.lv + 1}단계`, cost: fx.train.cost, v: (fx.train.next - fx.train.now) * 2.2, why: `모든 선수 성장 +${fx.train.next}%` });
    if (fx.clubhouse.next != null) C.push({ k: 'clubhouse', ko: `클럽하우스 ${fx.clubhouse.lv + 1}단계`, cost: fx.clubhouse.cost, v: (fx.clubhouse.next - fx.clubhouse.now) * 1.6, why: `1군 성장 +${fx.clubhouse.next}%` });
    if (fx.futures.next != null) C.push({ k: 'futures', ko: `2군 구장 ${fx.futures.lv + 1}단계`, cost: fx.futures.cost, v: (fx.futures.next - fx.futures.now) * 0.9, why: `2군 성장 +${fx.futures.next}%` });
    if (fx.stadium.next != null) { const full = F.last?.sell || (F.avgAtt && F.avgAtt >= F.cap * 0.95); C.push({ k: 'stadium', ko: `홈 구장 ${fx.stadium.lv + 1}단계`, cost: fx.stadium.cost, v: full ? 14 : 3, why: `관중석 ${fx.stadium.now.toLocaleString()} ▸ ${fx.stadium.next.toLocaleString()}석` }); }
    const afford = C.filter((c) => c.cost <= F.cash * 0.8);
    const pick = (afford.length ? afford : C).map((c) => ({ ...c, s: c.v / Math.sqrt(c.cost / 10000 + 1) + noise(g.name + c.k + seed) * (100 - g.eye) / 25 })).sort((a, b) => b.s - a.s)[0];
    out.push(pick ? { role: 'gm', ko: '단장', name: g.name, grade: gEye(g.eye), face: 'gm', say: afford.length ? `"지금 돈이면 <b>${pick.ko}</b>(${wonKo(pick.cost)})부터 하시죠. ${pick.why}예요."` : `"<b>${pick.ko}</b>(${wonKo(pick.cost)})가 제일 급한데 아직 돈이 모자랍니다. 이번 시즌은 아끼시죠."`, act: afford.length ? { key: `go:${pick.k}`, label: `${pick.ko.replace(/ \d단계$/, '')} 보러 가기` } : null }
      : { role: 'gm', ko: '단장', name: g.name, grade: gEye(g.eye), face: 'gm', say: '"시설은 다 최고 단계입니다. 선수 영입에 쓰시죠."', act: null });
  }
  return { F, ops: out, price: F.won };
}
// ── 선수 성격: 휴게실 '선수 수첩' — 성격·성실도·코치가 알아챈 버릇, 주장 정하기(감독 추천), 요주의 선수 면담 ──
// 성격·성실도·버릇·주장 효과는 본 게임 엔진(js/engine/character.js·mood.js) 그대로예요. 리더형 주장은 버릇 고치기를 돕고 사고를 줄여요.
const PERS_SAY = { leader: '팀을 먼저 챙겨요', diligent: '훈련을 빼먹지 않아요', hothead: '욱하면 못 참아요', timid: '기가 죽기 쉬워요', free: '밤 문화를 좋아해요', ambitious: '더 큰 무대를 꿈꿔요' };
function capRec(ps) {
  const m = staffOf('manager'); if (!m) return null;
  const eye = eyeOf(m, ['leadership']), PB = { leader: 22, diligent: 9, ambitious: 0, timid: -6, free: -8, hothead: -12 };
  const b = ps.map((p) => ({ p, s: (PB[p.personality] || 0) + (p.ethic || 50) * 0.3 + Math.min(p.age, 34) * 0.6 + calcOvr(p) * 0.2 + noise(m.name + p.id + S.season) * (100 - eye) / 7 })).sort((a, b) => b.s - a.s)[0];
  return b ? { pid: b.p.id, name: b.p.name, by: m.name, say: b.p.personality === 'leader' ? `${b.p.name}입니다. 선수들이 제일 잘 따릅니다.` : (b.p.ethic || 50) >= 70 ? `${b.p.name}입니다. 누구보다 성실해서 후배들이 보고 배웁니다.` : `${b.p.name}입니다. 경험이 많아 라커룸을 잘 잡을 겁니다.` } : null;
}
export function persBoard() {
  const t = me(), ps = firstTeam(S, t).filter(Boolean); ps.forEach(ensureCharacter);
  const row = (p) => { const [ek, et] = ethicLabel(p.ethic ?? 50); return { pid: p.id, name: p.name, pos: posKo(p), age: p.age, grade: G5(calcOvr(p)).replace('E', 'D'), pers: PERS_KO[p.personality] || '보통', persSay: PERS_SAY[p.personality] || '', ethic: ek, tone: et, vice: p.viceKnown && p.vice ? VICES[p.vice].ko : null, cap: t.captain === p.id, mood: Math.round(p.morale ?? 60), talked: (S.rn.persTalk || {})[p.id] > weekAbs(S) - 4 }; };
  const L = ps.map(row).sort((a, b) => (b.cap - a.cap) || (!!b.vice - !!a.vice) || ((b.pers === '리더형') - (a.pers === '리더형')) || (a.mood - b.mood)).slice(0, 7);
  const cap = t.captain && S.players[t.captain] && t.roster.includes(t.captain) ? row(S.players[t.captain]) : null;
  return { cap, rows: L, rec: capRec(ps), lead: Math.round(eyeOf(staffOf('manager'), ['leadership']) || 0) };
}
export function setCaptain(pid) {
  const t = me(), p = S.players[pid]; if (!p || !t.roster.includes(pid)) return null;
  const rec = capRec(firstTeam(S, t)), prev = t.captain && S.players[t.captain];
  if (prev && prev.id !== pid) addMoodEvent(prev, '주장 교체', -6, 4);
  t.captain = pid; addMoodEvent(p, '주장 임명', 10, 5);
  let line = '';
  if (rec) { if (rec.pid === pid) { addRelMgr(S, 0.5, '주장 선임에 감독 의견을 따름'); line = `${rec.by} 감독: "좋습니다. 라커룸이 단단해질 겁니다."`; } else { addRelMgr(S, -0.5, '주장을 감독 추천과 다르게 정함'); line = `${rec.by} 감독: "저는 ${rec.name}을 생각했습니다만… 지켜보겠습니다."`; } }
  save(); return { name: p.name, leader: p.personality === 'leader', line };
}
export function persTalk(pid) {
  const p = S.players[pid]; if (!p) return null; ensureCharacter(p);
  S.rn.persTalk = S.rn.persTalk || {}; if ((S.rn.persTalk[pid] || -99) > weekAbs(S) - 4) return { msg: `${p.name}과는 얼마 전에 얘기했어요. 한 달쯤 지나서 다시 불러요.`, again: true };
  S.rn.persTalk[pid] = weekAbs(S);
  const lead = eyeOf(staffOf('manager'), ['leadership']) || 40, cap = me().captain && S.players[me().captain]?.personality === 'leader';
  if (p.vice) {
    p.viceFix = (p.viceFix || 0) + 12 + lead / 8 + (cap ? 5 : 0);
    const hot = p.personality === 'hothead' || p.personality === 'free';
    addMoodEvent(p, '구단주 면담', hot ? -3 : 1, 2); save();
    return { msg: hot ? `${p.name}: "알겠습니다… (표정이 좋지 않아요)" 버릇은 조금 고쳐졌지만 기분은 상했어요.` : `${p.name}: "명심하겠습니다." 버릇이 조금씩 고쳐지고 있어요.`, fix: Math.min(100, Math.round(p.viceFix)) };
  }
  addMoodEvent(p, '구단주와 대화', p.personality === 'timid' ? 8 : 5, 3); save();
  return { msg: p.personality === 'timid' ? `${p.name}: "신경 써 주셔서 힘이 나요!" 기가 살았어요.` : `${p.name}: "감사합니다, 더 열심히 하겠습니다!" 기분이 좋아졌어요.` };
}
// ── 뉴스: 주간 브리핑에 붙는 꼭지 (엔진이 한 주 동안 남긴 소식 + 라커룸·프런트·리그 이야기) ──
const noEmo = (s) => clean(String(s || '')).replace(/^[^가-힣A-Za-z0-9<]+/, '').trim();
export function newsExtra() {
  const t = me(), d0 = S.day - GAMES_PER_WEEK - 1, wk = (S.news || []).filter((n) => n.season === S.season && n.day >= d0);
  const pickN = (re) => wk.filter((n) => re.test(n.text)).map((n) => noEmo(n.text));
  const team = [...pickN(/멀티 홈런|안타 맹타|완봉|탈삼진|데뷔전|핫 스트릭|감 잡았다/)].slice(0, 2);
  const lockerN = pickN(/코치진 보고|철이 들|주장|버릇|스캔들|술자리|불화|지각/);
  const cap = t.captain && S.players[t.captain];
  const locker = lockerN[0] || (cap ? `${cap.name} 주장이 라커룸을 이끌고 있어요. ${cap.personality === 'leader' ? '선수들이 잘 따른대요.' : '아직은 분위기를 잡는 중이래요.'}` : '아직 주장이 없어요. 라커룸 분위기를 잡을 사람이 필요하다는 얘기가 나와요.');
  const lg = t.lastGate && t.lastGate.season === S.season ? t.lastGate : null, F = finInfo();
  const front = lg ? `지난 홈경기 관중 <b>${lg.att.toLocaleString()}명</b>${lg.sell ? ', 매진!' : `(${Math.round(lg.att / t.capacity * 100)}%)`}. 입장권은 ${F.won.toLocaleString()}원이에요.${F.avgNet != null ? ` 구단 돈은 주마다 평균 ${F.avgNet >= 0 ? '+' : '−'}${wonKo(Math.abs(Math.round(F.avgNet)))}씩 ${F.avgNet >= 0 ? '늘고' : '줄고'} 있어요.` : ''}` : null;
  const st = standings(S), top = st[0], ours = st.findIndex((x) => x.team.id === t.id) + 1;
  const league = top ? `리그 선두는 <b>${top.team.name}</b>(${top.team.w}승 ${top.team.l}패)${top.team.id === t.id ? ', 바로 우리예요!' : `. 우리는 ${ours}위예요${ours - 1 ? `, 선두와 ${Math.max(0, Math.round(((top.team.w - top.team.l) - (t.w - t.l)) / 2))}경기 차` : ''}.`}` : null;
  return { team, locker, front, league };
}
// ── 오프시즌 마무리: 선임 안내 (지난 시즌 코치진 중 떠난 사람) ──
export function hireGuide() {
  const was = S.rn.offStaff || {};
  return ROLE_ORDER.filter((r) => STAFF_ROLES[r]).map((role) => { const s = staffOf(role), w = was[role]; return { role, ko: roleKo(role), need: NEED_ROLES.includes(role), s: s ? { name: s.name, grade: s.grade, years: s.years ?? null } : null, left: !s && w ? w.name : null, where: role === 'manager' ? 'office' : role === 'headScout' ? 'office&room=scout' : `front&role=${role}` }; });
}
// ── 우리가 먼저 트레이드 제안 (구단 사무실 휴대폰 → '먼저 전화 걸기') ──
export const tradeCanPropose = () => tradeOpen(S) || ['resign', 'draft', 'fa', 'hire'].includes(pre());
export function tradeTeams() { return S.teamOrder.filter((id) => id !== S.userTeamId).map((id) => { const tm = S.teams[id], r = standings(S).findIndex((x) => x.team.id === id) + 1; return { ...teamOf(id), rank: r, w: tm.w, l: tm.l }; }); }
export function tradeTargets(otherId) {
  const o = S.teams[otherId]; if (!o) return [];
  return o.roster.map((id) => S.players[id]).filter((p) => p && !p.injury).sort((a, b) => calcOvr(b) - calcOvr(a)).slice(0, 8).map((p) => tcard(p.id, o));
}
export function tradePack(otherId, getId) {
  const o = S.teams[otherId], t = me(), tp = S.players[getId]; if (!o || !tp) return null;
  const core = o.roster.map((id) => S.players[id]).filter(Boolean).sort((a, b) => calcOvr(b) - calcOvr(a)).slice(0, 3).map((p) => p.id);
  const need = playerValue(tp, o) * (core.includes(getId) ? 1.25 : 1.08);
  const mine = t.roster.map((id) => S.players[id]).filter((p) => p && !p.injury).map((p) => ({ p, v: playerValue(p, o), keep: playerValue(p, t) }));
  const cands = mine.filter((x) => x.v >= need * 0.25).sort((a, b) => Math.abs(a.v - need * 0.6) - Math.abs(b.v - need * 0.6)).slice(0, 8).sort((a, b) => b.v - a.v);
  // 감독(단장 역할)이 짜 온 묶음: 우리에게 덜 아까운 선수부터 1~2명으로 필요한 값 채우기
  const sorted = mine.slice().sort((a, b) => (a.keep / Math.max(1, a.v)) - (b.keep / Math.max(1, b.v)));
  let sug = null;
  for (const a of sorted) { if (a.v >= need) { sug = [a.p.id]; break; } }
  if (!sug) for (let i = 0; i < sorted.length && !sug; i++) for (let j = i + 1; j < sorted.length; j++) if (sorted[i].v + sorted[j].v >= need) { sug = [sorted[i].p.id, sorted[j].p.id]; break; }
  const ids = new Set(cands.map((x) => x.p.id)); for (const id of sug || []) if (!ids.has(id)) cands.unshift(mine.find((x) => x.p.id === id));
  return { get: tcard(getId, o), core: core.includes(getId), cands: cands.slice(0, 9).map((x) => tcard(x.p.id, t)), sug: sug || [] };
}
export function tradeGuess(otherId, give, get) {   // 단장 눈짐작: 상대가 받아들일지 (돈 계산은 엔진 그대로)
  if (!give.length) return null; const ev = evaluateTrade(S, otherId, give, get, 0); if (!ev) return null;
  const r = ev.need ? ev.ratio / ev.need : 0; return r >= 1 ? '받아들일 것 같아요' : r >= 0.85 ? '조금 모자라요' : r >= 0.6 ? '손해라고 할 거예요' : '어림없다고 할 거예요';
}
export function tradePropose(otherId, give, get) {
  if (!tradeCanPropose()) return { ok: false, msg: '지금은 트레이드 마감 뒤라 제안할 수 없어요. 시즌 앞쪽 70%와 오프시즌에만 돼요.' };
  const key = `${otherId}|${weekAbs(S)}`; S.rn.tpTry = S.rn.tpTry || {}; if ((S.rn.tpTry[key] || 0) >= 3) return { ok: false, msg: `${teamOf(otherId).name} 단장이 오늘은 그만 얘기하재요. 다음 주에 다시 걸어요.` };
  const ev = evaluateTrade(S, otherId, give, get, 0);
  if (!ev.ok) { S.rn.tpTry[key] = (S.rn.tpTry[key] || 0) + 1; save(); return { ok: false, msg: `${teamOf(otherId).name} 단장: "${clean(ev.msg)}"`, left: 3 - S.rn.tpTry[key] }; }
  const talk = tradeTalk(give, get), mg = talk.find((x) => x.role === 'manager' && !x.empty);
  const names = give.map((id) => S.players[id]?.name), got = get.map((id) => S.players[id]?.name);
  const r = executeTrade(S, otherId, give, get, 0); if (r && r.ok === false) return { ok: false, msg: clean(r.msg || '트레이드가 안 됐어요') };
  for (const id of get) { S.rn.via = S.rn.via || {}; S.rn.via[id] = { how: 'trade', s: S.season, from: S.teams[otherId]?.short || '' }; }
  if (S.rn.off) S.rn.off.traded = [...(S.rn.off.traded || []), ...names];
  let line = '';
  if (mg) { if (mg.verdict < 0) { addRelMgr(S, -1, '감독이 반대한 트레이드를 밀어붙임'); line = ` ${mg.name} 감독은 반대했던 거래라 서운해해요.`; } else if (mg.verdict > 0) { addRelMgr(S, 0.5, '감독도 원한 트레이드'); line = ` ${mg.name} 감독도 반겨요.`; } }
  save(); return { ok: true, msg: `${teamOf(otherId).name}와 트레이드 성사! ${got.join('·')} 오고, ${names.join('·')} 가요.${line}` };
}
// ── 정규시즌 승부처 작전: 감독 성향 → 추천, 투수 교체 타이밍, 경기 뒤 감독 한마디 ──
// 성향은 엔진 감독 스타일(빅볼·스몰볼·마운드 중심·육성·믿음)을 그대로 써요. 엔진도 같은 성향으로 장타·작전 성공률·구위를 바꿔요.
// 추천은 성향 + 전술 능력: 전술이 높을수록 그 상황에 진짜 맞는 작전을 짚고, 낮으면 성향대로만 밀어요.
const eun = (n) => { const c = (n || '').charCodeAt((n || '').length - 1); return n + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '은' : '는'); };
const wa = (n) => { const c = (n || '').charCodeAt((n || '').length - 1); return n + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '과' : '와'); };
const TSTYLE = { bigball: ['공격형', '빅볼'], smallball: ['작전형', '스몰볼'], pitching: ['수비형', '마운드 중심'], youth: ['육성형', '젊은 선수 중심'], trust: ['믿음형', '믿음의 야구'] };
const TBONUS = { bigball: { power: 0.9, ph: 0.4, bunt: -0.7, steal: -0.2 }, smallball: { bunt: 0.9, steal: 0.8, pr: 0.5, power: -0.4 }, pitching: { bull: 0.9, cl: 0.6, ibb: 0.5, stayD: -0.5 }, youth: { phY: 0.6, stay: 0.3, stayD: 0.2 }, trust: { stay: 0.9, stayD: 0.8, ph: -0.3, bull: -0.3 } };
export function tacStyle() {
  const m = staffOf('manager'); if (!m) return null;
  if (!m.style || !TSTYLE[m.style]) m.style = Object.keys(TSTYLE)[hseed(m.name || 'm') % 5];   // 예전 세이브: 이름으로 하나 정해 둬요
  const [ko, sub] = TSTYLE[m.style];
  return { name: m.name, style: m.style, ko, sub, tac: Math.round(m.stats?.tactics ?? 45), pit: Math.round(m.stats?.pitching ?? 45), power: !!m.conds?.includes('power') };
}
const uside = (g) => (g.homeId === S.userTeamId ? g.home : g.away);
const tside = (g) => (g.homeId === S.userTeamId ? g.away : g.home);
function benchRunner(g, runner) {
  const st = LSt(), t = st.teams[st.userTeamId], sd = uside(g), used = new Set([...sd.lineup.map((l) => l.pid), ...(g.removed || [])]);
  let best = null;
  for (const p of firstTeam(st, t)) { if (p.type !== 'B' || p.injury || used.has(p.id)) continue; if (!best || p.r.speed > best.r.speed) best = p; }
  return best && best.r.speed >= runner.r.speed + 14 ? best : null;
}
export function relieverCand(g) {
  const st = LSt(), t = st.teams[st.userTeamId], sd = uside(g);
  const pool = firstTeam(st, t).filter((p) => p.type === 'P' && !p.injury && !(sd.used || []).includes(p.id) && p.id !== sd.pitcher && p.id !== t.closer && !(t.rotation || []).includes(p.id) && p.cond >= 45);
  const sets = (t.setup || []).map((id) => pool.find((p) => p.id === id)).filter(Boolean);
  const p = (g.inning >= 7 && sets[0]) || pool.sort((a, b) => calcOvr(b) * b.cond - calcOvr(a) * a.cond)[0] || sets[0];
  return p ? { pid: p.id, name: p.name, ovr: calcOvr(p) } : null;
}
export function pitchState(g) {
  const st = LSt(), sd = uside(g), p = st.players[sd.pitcher]; if (!p) return null;
  const starter = sd.pitcher === sd.starter, limit = starter ? Math.round(48 + p.r.stamina * 0.72) : Math.round(18 + p.r.stamina * 0.35);
  return { pid: p.id, name: p.name, pc: sd.pc || 0, limit, starter, runs: sd.pitcherRuns || 0, tired: (sd.pc || 0) / limit };
}
// 감독이 고르는 작전: 상황 점수 × 보는 눈 + 성향 + (능력 낮으면) 엉뚱함
function pickRec(opts, seed) {
  const T = tacStyle(); if (!T) return { rec: -1, best: 0 };
  const acc = Math.max(0.2, Math.min(0.95, (T.tac - 25) / 70)), B = TBONUS[T.style] || {};
  let rec = 0, rv = -1e9, best = 0, bv = -1e9;
  opts.forEach((o, i) => {
    if (o.v > bv) { bv = o.v; best = i; }
    const k = o.act === 'stay' ? (o.def ? 'stayD' : 'stay') : o.act, y = o.young ? (B.phY || 0) : 0;
    const s = o.v * acc + (B[k] || 0) + y + noise(`${seed}|${o.act}`) * (1 - acc) * 0.7;
    if (s > rv) { rv = s; rec = i; }
  });
  return { rec, best, T };
}
export function momentOpts(g, us) {
  const st = LSt(), P = st.players, bat = currentBatter(st, g), pit = currentPitcher(st, g), b = g.bases, outs = g.outs;
  const diff = uside(g).runs - tside(g).runs, close = Math.abs(diff) <= 1, bo = calcOvr(bat), opts = [];
  const seed = `${g.homeId}${g.awayId}${g.inning}${g.top}${outs}${st.week || 0}${S.season}`;
  if (us) {
    const ph = pinchCand(g);
    if (ph && ph.ovr > bo + 2) { const pp = P[ph.pid]; opts.push({ act: 'ph', pid: ph.pid, label: `대타 ${ph.name}`, sub: `${bat.name} 대신 · 실력 ${ph.ovr} 대 ${bo}`, v: (ph.ovr - bo) / 7, young: pp?.age <= 24, say: `${ph.name} 쪽이 지금 방망이가 더 좋습니다. 바꾸죠.` }); }
    if ((b[0] || b[1]) && !b[2] && outs < 2) opts.push({ act: 'bunt', label: '희생번트', sub: '주자를 한 베이스 보내요', v: (outs === 0 ? 0.9 : 0.2) + (close ? 0.7 : -0.6) + (58 - bo) / 18, say: '한 점 짜내야 합니다. 번트로 보내죠.' });
    const rb = b[0] && !b[1] ? 0 : b[1] && !b[2] ? 1 : -1, runner = rb >= 0 && P[b[rb].pid];
    if (runner && outs < 2) {
      const fast = benchRunner(g, runner);
      if (fast && (rb === 1 || runner.r.speed < 50)) opts.push({ act: 'pr', pid: fast.id, base: rb, label: `대주자 ${fast.name}`, sub: `${runner.name} 대신 발 빠른 선수`, v: (fast.r.speed - runner.r.speed) / 30 + (close ? 0.4 : 0), say: `${fast.name}로 바꾸면 한 베이스 더 갑니다.` });
      else opts.push({ act: 'steal', label: `${runner.name} 도루!`, sub: `${rb ? '3루' : '2루'}로 뛰어요 · 발 ${G5(runner.r.speed).replace('E', 'D')}`, v: (runner.r.speed - 66) / 11 - (rb ? 0.5 : 0), say: `${runner.name} 발이면 뛸 수 있습니다. 사인 내죠.` });
    }
    opts.push({ act: 'power', label: '강공! 크게 휘둘러', sub: '맞으면 멀리 가요, 대신 헛스윙도 늘어요', v: (bat.r.power - 62) / 14 + (b[1] || b[2] ? 0.2 : 0), say: '여기선 크게 노려야죠. 강공입니다.' });
    opts.push({ act: 'stay', label: `${bat.name} 그대로 믿는다`, sub: '오늘 감을 믿어요', v: (bo - 62) / 16 + 0.15, say: `${bat.name} 믿어 봅시다.` });
  } else {
    const cl = closerCand(g), rv = relieverCand(g), ps = pitchState(g), lead = diff;
    if (cl && g.inning >= 8) opts.push({ act: 'cl', pid: cl.pid, label: `마무리 ${cl.name}`, sub: `${pit.name} 대신`, v: (lead >= 0 && lead <= 3 ? 1.1 : 0.1) + (g.inning >= 9 ? 0.4 : 0), say: `마무리 ${cl.name}로 끝내야 합니다.` });
    if (rv) opts.push({ act: 'bull', pid: rv.pid, label: `불펜 ${rv.name}`, sub: `${pit.name} 공 ${ps.pc}개째`, v: ps.tired * 1.6 - 0.7 + (rv.ovr - calcOvr(pit)) / 20, say: `${pit.name} 공이 떨어졌습니다. ${rv.name} 올리죠.` });
    if (!b[0] && (b[1] || b[2])) {
      const o = tside(g), nx = P[o.lineup[(o.idx + 1) % o.lineup.length].pid], no = nx ? calcOvr(nx) : bo;
      opts.push({ act: 'ibb', label: '고의사구로 거른다', sub: nx ? `다음 타자 ${wa(nx.name)} 붙어요` : '다음 타자와 붙어요', v: (bo - no) / 8 - (outs === 2 ? 0 : 0.3), say: `${eun(bat.name)} 거르고 ${nx ? wa(nx.name) : '다음 타자와'} 붙죠.` });
    }
    opts.push({ act: 'stay', def: true, label: `${pit.name} 그대로 간다`, sub: '공이 아직 좋아요', v: (1 - ps.tired) * 1.2 - 0.2, say: `${pit.name} 공 아직 살아 있습니다.` });
  }
  while (opts.length > 4) { const i = opts.reduce((m, o, j) => (o.act !== 'stay' && (m < 0 || o.v < opts[m].v) ? j : m), -1); opts.splice(i, 1); }
  const { rec, best, T } = pickRec(opts, seed);
  return { opts, rec, best, mgr: T ? { name: T.name, ko: T.ko, sub: T.sub, line: opts[rec]?.say || '' } : null };
}
// 투수 교체 타이밍: 우리 수비 반 이닝 시작에, 지친 투수(선발 80%·불펜 85% 넘게 던짐)면 한 번 물어요
export function pitchAsk(g) {
  if (g.over || g.inning < 4) return null;
  const ps = pitchState(g); if (!ps || ps.tired < (ps.starter ? 0.8 : 0.85)) return null;
  const rv = relieverCand(g), cl = g.inning >= 9 && closerCand(g), alt = cl && uside(g).runs - tside(g).runs >= 1 && uside(g).runs - tside(g).runs <= 3 ? { ...cl, cl: 1 } : rv;
  if (!alt) return null;
  const T = tacStyle(), seed = `pc${g.homeId}${g.inning}${ps.pid}${S.season}`;
  const opts = [{ act: alt.cl ? 'cl' : 'bull', pid: alt.pid, label: `${alt.cl ? '마무리' : '불펜'} ${alt.name} 투입`, sub: `${eun(ps.name)} 여기까지`, v: (ps.tired - 0.9) * 4 + (ps.runs >= 3 ? 0.6 : 0), say: `${ps.name} 공 ${ps.pc}개면 충분합니다. ${alt.name} 올리죠.` },
    { act: 'stay', def: true, label: `${ps.name} 한 이닝 더`, sub: `지금 ${ps.pc}개 · 실점 ${ps.runs}`, v: (1 - ps.tired) * 3 + (ps.runs === 0 ? 0.4 : -0.2), say: `${ps.name} 아직 힘 있습니다. 한 이닝 더 맡기죠.` }];
  const { rec, best } = pickRec(opts, seed);
  return { ps, opts, rec, best, mgr: T ? { name: T.name, ko: T.ko, sub: T.sub, line: opts[rec].say } : null };
}
// '한 이닝 더': 이번 이닝은 엔진이 자동으로 바꾸지 않게 잡아 둬요 (3점 넘게 주면 그때는 바꿔요)
function holdP(g) { const sd = uside(g); sd.hold = { pid: sd.pitcher, inn: g.inning, runs: sd.pitcherRuns || 0 }; }
function pinchRun(g, base, pid) {
  const st = LSt(), sd = uside(g), rn = g.bases[base]; if (!rn) return null;
  const i = sd.lineup.findIndex((l) => l.pid === rn.pid); if (i < 0) return null;
  (g.removed = g.removed || []).push(rn.pid); sd.lineup[i] = { pid, pos: sd.lineup[i].pos };
  g.bases[base] = { ...rn, pid }; g.log.push({ type: 'change', text: `대주자: ${st.players[rn.pid].name} → ${st.players[pid].name}`, inn: g.inning, top: g.top });
  return true;
}
// 경기 뒤 감독 한마디. calls = [{rec(따랐나), good(결과 좋았나), label, recLabel}]. 정규시즌만 관계에 반영해요.
export function postGameMgr(calls = [], res = 'draw', regular = true) {
  const T = tacStyle(); if (!T) return null;
  const over = calls.filter((c) => !c.rec), badOver = over.filter((c) => c.good === false), goodOver = over.filter((c) => c.good), follow = calls.filter((c) => c.rec);
  const FLV = { bigball: '내일도 크게 치겠습니다.', smallball: '한 점씩 짜내는 야구, 계속 가겠습니다.', pitching: '마운드만 버티면 이깁니다.', youth: '젊은 애들한테 좋은 경험이었습니다.', trust: '선수들 믿고 가겠습니다.' };
  const RES = { win: '오늘 이겼습니다!', lose: '오늘은 졌습니다.', draw: '비겼습니다.' };
  let line, d = 0, mood = 'calm';
  if (badOver.length) {
    const c = badOver[0]; line = `'${c.label}'… 저라면 '${c.recLabel}'였습니다. 현장 판단은 저한테 좀 맡겨 주셨으면 합니다.${T.power ? ' 전권을 약속하셨잖습니까.' : ''}`;
    d = -1 - (badOver.length > 1 ? 1 : 0) - (res === 'lose' ? 1 : 0); mood = 'sour';
  } else if (goodOver.length) {
    const c = goodOver[0]; line = T.tac >= 60 ? `솔직히 저는 '${c.recLabel}' 쪽이었는데, 구단주님 선택이 맞았습니다.` : `'${c.label}'… 그게 통하네요. 제가 놓친 걸 보셨습니다.`;
    d = T.power ? -0.5 : 0; mood = 'ok';
  } else if (follow.length) {
    const fg = follow.filter((c) => c.good).length; line = fg >= follow.length / 2 ? '벤치 사인대로 해 주셔서 선수들이 흔들리지 않았습니다.' : '제 작전이 오늘은 안 맞았습니다. 제 탓입니다.';
    d = res === 'win' ? 1 : 0.5; mood = fg ? 'good' : 'calm';
  } else line = res === 'win' ? '선수들이 알아서 잘해 줬습니다.' : '다음 경기 준비하겠습니다.';
  if (regular && d) addRelMgr(S, d, d < 0 ? '경기 중 작전을 감독 뜻과 다르게 함' : '경기 중 작전을 믿고 맡겨 줌');
  return { name: T.name, ko: T.ko, sub: T.sub, head: RES[res], line, tail: FLV[T.style], d: regular ? Math.round(d) : 0, mood };
}


// 시험 화면에 박힌 예전 이름(한강 매화·바닷갈매기 등)을 지금 구단·상대 이름으로 바꿔 보여요. pairs = [[예전, 새것], ...]

// ── 개막 전 루틴 (KBO): 감독·코치진 선임 → 스프링캠프 → 시범경기 → 개막 ──
// 감독·타격코치·투수코치는 꼭 있어야 개막해요. 나머지 코치는 비어 있으면 그 분야 성장·회복이 느려요.
export const NEED_ROLES = ['manager', 'hitCoach', 'pitchCoach'];
export const ROLE_ORDER = ['manager', 'hitCoach', 'pitchCoach', 'fieldCoach', 'trainer', 'futuresMgr', 'headScout'];
export const roleKo = (r) => STAFF_ROLES[r]?.ko || r;
export const pre = () => S?.rn?.pre || null;
export function staffNeed() { const st = me().staff || {}; return NEED_ROLES.filter((r) => !st[r]); }
export function staffOf(role) { return (me().staff || {})[role] || null; }
const statsOf = (role, s) => Object.entries(STAFF_ROLES[role].stats).map(([k, ko]) => ({ k, ko, v: Math.round(s.stats?.[k] ?? 40), spec: s.spec === k }));
export function staffBoard() {
  return ROLE_ORDER.filter((r) => STAFF_ROLES[r]).map((role) => { const s = staffOf(role); return { role, ko: roleKo(role), need: NEED_ROLES.includes(role), s, grade: s?.grade || null, ovr: s ? staffOvr(s) : null, weekly: s ? staffWeeklyOf(s) : 0, stats: s ? statsOf(role, s) : [] }; });
}
// 비어 있는 자리 (감독·코치·트레이너·2군 감독·스카우트 팀장) — 비서·감독이 계속 말해요
export function staffGaps() { return staffBoard().filter((b) => !b.s).map((b) => ({ role: b.role, ko: b.ko, need: b.need })); }
export function gapNag(i = 0) {
  const g = staffGaps(); if (!g.length) return null;
  const pick = g[(i >>> 0) % g.length], m = staffOf('manager'), names = g.map((x) => x.ko).join('·');
  const where = pick.role === 'manager' ? '구단 사무실' : pick.role === 'headScout' ? '스카우트 면담실' : '프런트 사무실';
  const WHY = { hitCoach: '타자들 방망이가 크는 게 느려요', pitchCoach: '투수들 공이 좋아지는 게 느려요', fieldCoach: '수비·주루가 늘지를 않아요', trainer: '다치는 선수가 많아지고 늦게 돌아와요', futuresMgr: '2군 유망주들이 크질 않아요', headScout: '드래프트·FA 후보 잠재력이 흐리게만 보여요', manager: '경기 운영을 맡을 사람이 없어요' };
  const acting = pick.role === 'manager' && ['regular', 'post'].includes(S.phase) ? ' 지금은 수석코치가 감독대행을 하고 있지만 오래 가면 선수들이 흔들려요.' : '';
  return { sec: `구단주님, 아직 <b>${names}</b> 자리가 비어 있어요. ${WHY[pick.role]}.${acting} <b>${where}</b>에서 면접을 볼 수 있어요.`,
    mgr: m && pick.role !== 'manager' ? `${m.name} 감독도 "${pick.ko}가 없으니 ${WHY[pick.role].replace(/요$/, '요.')} 빨리 좀 뽑아 주십시오" 하고 부탁하네요.` : null, role: pick.role, where };
}
// ── 선수 뽑을 때 회의: 스카우트 팀장·감독·2군 감독이 한마디씩 ──
// 같은 선수를 봐도 사람마다 보는 눈이 달라요. 능력이 높을수록 진짜(숨은 잠재력·지금 실력)에 가깝게, 낮으면 틀릴 수도 있어요.
// 자리가 비어 있으면 그 사람 의견은 없어요(빈 자리로 보여 줘요). 같은 사람·같은 선수면 다시 열어도 같은 말을 해요.
const hseed = (t) => { let x = 2166136261; for (let i = 0; i < t.length; i++) x = Math.imul(x ^ t.charCodeAt(i), 16777619); return x >>> 0; };
const noise = (t) => { const a = hseed(t) / 4294967296, b = hseed(t + '#') / 4294967296; return (a + b - 1) * 1.7; };   // -1.7~1.7, 가운데가 많아요
const eyeOf = (s, ks) => (s ? ks.reduce((t, k) => t + (s.stats?.[k] ?? 45), 0) / ks.length : 0);
export function meeting(pid, ctx = 'draft') {
  const p = S.players[pid] || S.preDraft?.players?.[pid]; if (!p) return [];
  const pot = potOvr(p), cur = calcOvr(p), out = [], young = p.age <= 24;
  const first = me().roster.map((id) => S.players[id]).filter((x) => x && x.level === 1 && x.type === p.type).map(calcOvr).sort((a, b) => b - a);
  const reg = first[p.type === 'P' ? 9 : 8] ?? 55;   // 1군 주전 마지노선 (투수 10번째·야수 9번째)
  const add = (role, s, verdict, say) => out.push({ role, ko: roleKo(role), name: s?.name || '', grade: s?.grade || null, verdict, say, empty: !s });
  // 스카우트 팀장: 잠재력(크면 어디까지)
  const hs = staffOf('headScout');
  if (hs) {
    const ks = p.foreign || (p.nat && p.nat !== 'KR') ? ['foreign'] : /대$|대학/.test(p.origin || '') ? ['college'] : ['highschool'];
    const eye = eyeOf(hs, [...ks, p.type === 'P' ? 'pitcherEye' : 'batterEye']), err = (100 - eye) / 4.2 * noise(hs.name + pid), est = pot + err;
    const sure = eye >= 75 ? ' 제 눈은 확실합니다.' : eye < 58 ? ' 솔직히 제 눈이 틀릴 수도 있어요.' : '';
    add('headScout', hs, est >= 74 ? 1 : est >= 64 ? 0 : -1,
      (est >= 80 ? `크면 리그 정상급(${gradeOf(est)})까지 봅니다. 놓치면 후회해요.` : est >= 72 ? `주전감(${gradeOf(est)})으로 클 수 있습니다.` : est >= 64 ? `잘 크면 쓸 만한 백업(${gradeOf(est)}) 정도예요.` : '기대만큼 크긴 어려워 보입니다.') + sure);
  } else add('headScout', null, 0, '스카우트 팀장 자리가 비어 있어서 잠재력을 제대로 본 사람이 없어요.');
  // 감독: 지금 당장 1군에서 쓸 수 있나 (감독은 눈앞의 성적이 먼저)
  const m = staffOf('manager');
  if (m) {
    const eye = eyeOf(m, ['tactics', 'develop']), estC = cur + (100 - eye) / (ctx === 'draft' ? 10 : 6) * noise(m.name + pid), d = estC - reg;
    add('manager', m, d >= 0 ? 1 : d >= -7 ? 0 : -1,
      d >= 3 ? '바로 1군에서 쓰겠습니다. 지금 우리 주전보다 낫습니다.' : d >= 0 ? '1군 엔트리에 넣어 볼 만합니다.' : d >= -7 ? (young ? '1~2년은 기다려야 합니다. 당장은 2군입니다.' : '백업으로는 쓰겠지만 주전은 아닙니다.') : ctx === 'draft' ? '당장 제 구상엔 없습니다. 키우는 건 2군 몫이에요.' : '솔직히 지금 우리 전력에 도움이 안 됩니다.');
  } else add('manager', null, 0, '감독 자리가 비어 있어서 1군에서 쓸지 말해 줄 사람이 없어요.');
  // 2군 감독: 키울 수 있나 (어린 선수만 진지하게 봐요)
  if (ctx === 'draft' || young) {
    const f = staffOf('futuresMgr');
    if (f) {
      const eye = eyeOf(f, ['develop']), est = pot + (100 - eye) / 4.6 * noise(f.name + pid), gap = est - cur;
      const yrs = Math.max(1, Math.min(5, Math.round((reg - cur) / 4)));
      add('futuresMgr', f, young && est >= 72 ? 1 : young && gap >= 8 ? 0 : -1,
        !young ? '2군에서 키울 나이는 지났어요. 바로 쓰실 거면 감독님 판단입니다.' : est >= 72 ? `제가 맡으면 ${yrs}년 안에 1군감으로 만들겠습니다.` : gap >= 8 ? '몸은 좋은데 시간이 꽤 걸립니다. 3년은 보셔야 해요.' : '더 클 여지가 많아 보이진 않네요.');
    } else add('futuresMgr', null, 0, '2군 감독 자리가 비어 있어서 키울 계획을 세울 사람이 없어요.');
  }
  return out;
}
// ── 스카우트 보고서: 다음 드래프트 진짜 후보 (시즌 중에 미리 만들어 두고 드래프트 날 그대로 나와요) ──
// 고교·대학에 스카우트를 보낸 만큼 보고서에 오르는 선수가 늘고, 보고서에 오른 뒤 주마다 볼수록 잠재력이 또렷해져요.
const isCol = (p) => /대$|대학/.test(p.origin || '') || p.age >= 21;
function scoutSeen() {
  if (S.draft || !['regular', 'post'].includes(S.phase) && !S.rn?.pre) return null;
  const pre = TL.tuneClass(S, prepDraftClass(S)), pts = S.scout?.pts || {};
  const all = Object.values(pre.players).sort((a, b) => hseed(a.id) - hseed(b.id));   // 스카우트가 보는 순서는 고정
  const hsN = 2 + Math.floor(((pts.hs_metro || 0) + (pts.hs_local || 0)) / 18), colN = 1 + Math.floor((pts.college || 0) / 18);
  return { pre, list: [...all.filter((p) => !isCol(p)).slice(0, hsN), ...all.filter(isCol).slice(0, colN)] };
}
// ── 감독과의 관계: 서운한 일이 쌓이면 면담 요청 → 그래도 풀지 않으면 사퇴 ──
// 관계 숫자·요청·사임은 본 게임 엔진(js/engine/manager.js) 그대로예요. 엔진은 감독 편지(요청·사임·이적 제의·재계약)를
// 받은편지함에 넣고, 2주 동안 답이 없으면 '거절'로 처리해요. 이 화면에선 편지 대신 감독이 구단 사무실로 직접 찾아와요.
const MGR_MAIL = ['mgrReq', 'mgrQuit', 'mgrPoach', 'mgrRenew'];
const lrCtx = () => ({ standings: standingsRows, facLv: (k) => facLv(k), htOn, staffOf, fixLineup: () => { try { ensureLineupValid(S, me()); } catch {} }, roomLeft: () => roomLeft() });
// 모기업이 구단을 팔겠다고 한 엔진 엔딩(경고 2번)은 새 화면에선 '새 모기업 인수'로: 지원금 없이 신뢰를 처음부터 쌓아요
function lrEnding() {
  if (!S.ending) return; const k = S.ending.kind; S.ending = null; S.strikes = [];
  if (S.board) { S.board.sat = 35; S.board.support = 0; }
  pushMail(S, { fromName: '구단 프런트', kind: 'rn_info', subject: k === 'sold' ? '모기업이 바뀌었어요' : '구단 위기를 넘겼어요', body: k === 'sold' ? '예전 모기업이 구단을 팔고, 새 모기업이 구단을 맡았어요. 올해 지원금은 없고, 이사회 신뢰를 처음부터 다시 쌓아야 해요. 목표를 꼭 채워 주세요.' : '큰 위기를 넘겼어요.' });
}
function mgrTick() {
  const m = staffOf('manager'), wk = S.rn.weekNo || 0, a = S.rn.mgrAsk;
  if (!m) return null;
  const rel = m.rel ?? 55;
  if (a && !a.done) { if (wk - a.at >= 2 && !a.late) { a.late = 1; addRelMgr(S, -4, '면담 요청을 미룸'); } return null; }
  if (!['regular', 'post'].includes(S.phase)) return null;
  if (rel < 42 && (!a || wk - a.at >= 5)) {
    const neg = (m.relLog || []).filter((x) => x.d < 0).slice(-5).reverse().map((x) => clean(x.why));
    S.rn.mgrAsk = { at: wk, rel: Math.round(rel), why: [...new Set(neg)].slice(0, 2) };
    return S.rn.mgrAsk;
  }
  return null;
}
export function mgrInfo() {
  const m = staffOf('manager'); if (!m) return null;
  const rel = Math.round(m.rel ?? 55), [lab, tone] = relLabel(rel), now = weekAbs(S);
  const mails = (S.inbox || []).filter((x) => MGR_MAIL.includes(x.kind) && !x.resolved).map((x) => ({ id: x.id, kind: x.kind, subject: clean(x.subject).replace(/^\[[^\]]*\]\s*/, ''), body: clean(x.body), choices: (x.choices || []).map((c) => ({ label: clean(c.label), sub: clean(c.sub) })), left: Math.max(0, 2 - (now - x.week)) }));
  const a = S.rn.mgrAsk && !S.rn.mgrAsk.done ? S.rn.mgrAsk : null;
  const r = m.req && !m.req.done && m.req.promised != null && m.req.promised < 2 ? { goal: clean(m.req.goal), left: Math.max(0, m.req.due - now), off: !!m.req.off } : null;
  return { name: m.name, grade: m.grade, rel, lab, tone, mails, ask: a, req: r, power: !!m.conds?.includes('power'), hands: (S.rn.mgrHands || 0) > (S.rn.weekNo || 0),
    log: (m.relLog || []).slice(-5).reverse().map((x) => ({ d: x.d, why: clean(x.why) })), talkLeft: m.talkAt != null ? Math.max(0, 3 - (now - m.talkAt)) : 0, years: m.years };
}
// 빨리 넘기기(여러 주 자동)에서 멈출 때: 1군 부상 · 감독 사퇴 편지 · 돈 바닥 · 우리 가을야구 경기 · 시즌 막판 5위 싸움(시즌에 한 번)
// 편지·면담 요청은 멈추지 않고 쌓아 뒀다가 멈춘 뒤 알려 줘요 (매주 오는 편지마다 멈추면 넘기는 의미가 없어서)
export function fastStop(last) {
  if (!last) return null;
  if (seasonOver()) return { k: 'end', t: '시즌이 끝났어요' };
  const hurt = (last.hurt || []).filter((h) => h.lvl === 1);
  if (hurt.length) return { k: 'injury', t: `1군 <b>${hurt.map((h) => h.name).join(', ')}</b> 선수가 다쳤어요(${hurt.map((h) => `${h.weeks}주`).join(', ')})` };
  const mi = mgrInfo(); if (mi && mi.mails.some((x) => x.kind === 'mgrQuit')) return { k: 'mgr', t: `<b>${mi.name} 감독님</b>이 사퇴하겠다고 해요` };
  if (last.rescue) return { k: 'money', t: '돈이 바닥났어요' };
  if (S.phase === 'post' && nextGame()) return { k: 'post', t: `다음은 우리 <b>${gameType() === 'ks' ? '한국시리즈' : '가을야구'}</b> 경기예요. 직접 보면 좋겠어요` };
  if (S.phase === 'regular' && S.rn.raceStop !== S.season) {
    const left = weeks() - week(), st = standingsRows(), mine = st.find((x) => x.id === S.userTeamId), fifth = st[4];
    const gb = ((fifth.w - mine.w) + (mine.l - fifth.l)) / 2;
    if (left <= 2 && left > 0 && Math.abs(gb) <= 3) { S.rn.raceStop = S.season; save(); return { k: 'race', t: `시즌이 <b>${left}주</b> 남았고, 5위와 ${gb > 0 ? `<b>${gb}경기</b> 차이` : gb < 0 ? `<b>${-gb}경기</b> 앞서` : '<b>같은 승차</b>'}예요. 가을야구 싸움이에요` }; }
  }
  return null;
}
export const fastWaiting = () => ({ letters: (letters?.() || []).filter((x) => x.need).length, mgr: !!mgrWaiting() });
export const mgrWaiting = () => { const i = mgrInfo(); return !!(i && (i.ask || i.mails.length)); };
export function mgrMeet(i) {
  const m = staffOf('manager'), a = S.rn.mgrAsk; if (!m || !a || a.done) return null;
  const bonus = Math.round(annualPay(m) * (m.payMult || 1) * 0.1 / 100) * 100;
  if (i === 1 && me().cash < bonus) return { ok: false, msg: '돈이 모자라요.' };
  a.done = 1; let msg;
  if (i === 0) { addRelMgr(S, 7, '면담에서 믿고 맡긴다고 함'); S.rn.mgrHands = (S.rn.weekNo || 0) + 4; msg = `"…알겠습니다. 한 번 더 믿고 해 보겠습니다." 앞으로 4주는 선수 기용을 감독에게 맡겨요. 그동안 작전판을 바꾸면 크게 서운해해요.`; }
  else if (i === 1) { me().cash -= bonus; me().ledger.expense = (me().ledger.expense || 0) + bonus; addRelMgr(S, 10, '면담에서 격려금을 줌'); msg = `"이렇게까지 신경 써 주시니… 결과로 보답하겠습니다." 격려금 ${wonKo(bonus)}을 줬어요.`; }
  else { addRelMgr(S, -6, '면담에서 구단주 방식대로 가자고 함'); msg = `"…알겠습니다. 구단주님 뜻이 그렇다면요." 표정이 굳었어요. 이대로 더 나빠지면 사퇴할 수도 있어요.`; }
  save(); return { ok: true, msg, rel: Math.round(m.rel), bonus };
}
export const mgrBonus = () => { const m = staffOf('manager'); return m ? Math.round(annualPay(m) * (m.payMult || 1) * 0.1 / 100) * 100 : 0; };
export function mgrMail(id, idx) { const mm = (S.inbox || []).find((x) => x.id === id); if (!mm || mm.resolved) return null; const r = resolveMail(S, id, idx); save(); return clean(r || ''); }
export function mgrTalk(kind) { const r = talkMgr(S, kind); save(); return { ok: r.ok, msg: clean(r.msg) }; }
// ── 훈련장: 선수마다 이번 주 훈련 (엔진의 p.focus·settings.intensity를 그대로 써요) ──
// 기본은 '감독에게 맡기기': 담당 코치(2군은 2군 감독)가 숨은 한계와 지금 실력 차이를 보고 고르는데, 눈이 나쁠수록 잘못 고를 수 있어요.
// 트레이너가 좋을수록 지친 선수를 일찍 쉬게 해요. 구단주가 직접 고른 선수만 그 훈련으로 가요. 다치면 엔진이 알아서 쉬게 해요.
const TR_B = ['contact', 'power', 'eye', 'speed', 'fielding'], TR_P = ['velo', 'control', 'breaking', 'stamina'];
export const TR_KO = { balanced: '균형', contact: '컨택', power: '파워', eye: '선구', speed: '주루', fielding: '수비', velo: '구위', control: '제구', breaking: '변화구', stamina: '체력', rest: '휴식' };
export const TR_INT = { light: { ko: '가볍게', g: 0.7, f: 2, i: 0.5 }, normal: { ko: '보통', g: 1, f: 5, i: 1 }, hard: { ko: '세게', g: 1.35, f: 10, i: 1.9 } };
const TR_SPECIAL = (p) => p.mech || p.learning || p.convert || /^mech:|^newpitch$|^convert$/.test(p.focus || '');
const trState = () => (S.rn.tr = S.rn.tr || { own: {} });
function trCoach(p) { const role = p.level === 2 ? 'futuresMgr' : p.type === 'P' ? 'pitchCoach' : 'hitCoach'; const s = staffOf(role); if (s) return { role, s, eye: eyeOf(s, ROLE_EYE[role] || ['develop']) }; const m = staffOf('manager'); return m ? { role: 'manager', s: m, eye: eyeOf(m, ['develop']) * 0.8 } : { role: null, s: null, eye: 30 }; }
export function trRec(p) {
  if (p.injury) return { f: 'rest', why: '다친 몸부터 고쳐요' };
  const tn = staffOf('trainer'), te = tn ? eyeOf(tn, ROLE_EYE.trainer) : 30;
  if ((p.cond ?? 100) < 22 + te * 0.25) return { f: 'rest', why: '많이 지쳐서 쉬게 할게요' };
  const c = trCoach(p), keys = p.type === 'P' ? TR_P : TR_B;
  let best = 'balanced', bv = 5.5;
  for (const k of keys) { if (p.r[k] == null) continue; const g = (p.cap?.[k] ?? p.r[k]) - p.r[k] + noise(`${p.id}${k}${S.season}${(S.rn.weekNo || 0) >> 2}`) * (100 - c.eye) / 12; if (g > bv) { bv = g; best = k; } }
  return { f: best, why: best === 'balanced' ? (p.age >= 31 ? '지금 실력을 고르게 지켜요' : '고르게 다듬을 때예요') : `${TR_KO[best]} 쪽이 제일 클 것 같아요`, who: c.s ? `${roleKo(c.role)} ${c.s.name}` : '' };
}
function trOk(p, f) { return f === 'balanced' || f === 'rest' || (p.type === 'P' ? TR_P : TR_B).includes(f); }
export function trApply() {   // 매주 경기 전에: 직접 고른 선수는 그대로, 나머지는 감독 추천
  const t = me(), st = trState(), ids = new Set(t.roster);
  for (const id of Object.keys(st.own)) if (!ids.has(id) || !trOk(S.players[id], st.own[id])) delete st.own[id];
  for (const id of t.roster) { const p = S.players[id]; if (!p || TR_SPECIAL(p)) continue; p.focus = p.injury ? 'rest' : st.own[id] || trRec(p).f; }
}
const trRoom = (p) => Math.max(0, potOvr(p) - calcOvr(p));
export function trList() {   // 훈련장 카드 순서: 1군 → 2군, 같은 군에선 더 클 여지가 큰 선수부터 (다친 선수는 뒤로)
  const t = me();
  return t.roster.map((id) => S.players[id]).filter(Boolean).sort((a, b) => (a.level - b.level) || (!!a.injury - !!b.injury) || (trRoom(b) - trRoom(a)) || (b.age < a.age ? 1 : -1)).map((p) => p.id);
}
export function trView(pid) {
  const st = trState(), L = trList(); if (!L.length) return null;
  const id = L.includes(pid) ? pid : L[0], i = L.indexOf(id), p = S.players[id], rec = trRec(p), own = st.own[id] || null;
  const it = S.settings.intensity || 'normal', I = TR_INT[it] || TR_INT.normal;
  const opts = [...(p.type === 'P' ? TR_P : TR_B), 'balanced', 'rest'].map((k) => ({ k, ko: TR_KO[k] }));
  let inj = 0.0025 * I.i; if (p.traits?.includes('glass')) inj *= 2; if (p.traits?.includes('iron')) inj *= 0.5; if ((p.cond ?? 100) < 40) inj *= 2.2;
  const now = TR_SPECIAL(p) ? null : p.injury ? 'rest' : own || rec.f, month = (now === 'rest' ? 0 : 1 - Math.pow(1 - inj, 4)) * 100;
  const c = trCoach(p), cg = c.s?.grade || null;
  return { pid: id, i, n: L.length, name: p.name, num: p.num ?? '', pos: posKo(p), type: p.type, level: p.level, age: p.age, cond: Math.round(p.cond ?? 100), inj: p.injury ? { n: clean(p.injury.name), w: p.injury.weeks } : null,
    special: TR_SPECIAL(p) ? (p.mech ? '자세 교정 중' : p.learning ? '새 구종 배우는 중' : '포지션 바꾸는 중') : null,
    own, rec, now, opts, it, itKo: I.ko, risk: month < 1 ? '1% 아래' : `${Math.round(month)}%`, speed: I.g * (c.s ? 1 : 0.85) >= 1.3 ? '아주 빠름' : I.g >= 1 ? '빠름' : '천천히', coach: c.s ? `${roleKo(c.role)} ${c.s.name}${cg ? ` ${cg}급` : ''}` : '담당 코치 없음' };
}
export function trSet(pid, f) {   // f = 훈련 이름, 또는 'auto' (감독에게 맡기기)
  const p = S.players[pid]; if (!p || p.team !== S.userTeamId) return null; const st = trState();
  if (f === 'auto' || !trOk(p, f)) delete st.own[pid]; else st.own[pid] = f;
  if (!TR_SPECIAL(p) && !p.injury) p.focus = st.own[pid] || trRec(p).f;
  save(); return trView(pid);
}
export function trAllAuto() { trState().own = {}; trApply(); save(); }
export function trSetInt(k) { if (TR_INT[k]) { S.settings.intensity = k; save(); } return S.settings.intensity; }
export function trBoard() {   // 칠판: 강도, 훈련별 사람 수, 직접 고른 선수 몇 명
  const t = me(), st = trState(), cnt = { cage: 0, pitchlab: 0, agility: 0, track: 0, recovery: 0, all: 0 };
  const where = (f) => (['contact', 'power', 'eye'].includes(f) ? 'cage' : ['velo', 'control', 'breaking'].includes(f) ? 'pitchlab' : f === 'fielding' ? 'agility' : ['speed', 'stamina'].includes(f) ? 'track' : f === 'rest' ? 'recovery' : 'all');
  const rows = [];
  for (const id of t.roster) { const p = S.players[id]; if (!p) continue; const f = TR_SPECIAL(p) ? 'all' : p.injury ? 'rest' : st.own[id] || trRec(p).f; cnt[where(f)]++; if (st.own[id] && rows.length < 3) rows.push({ name: p.name, ko: TR_KO[f] }); }
  return { it: S.settings.intensity || 'normal', itKo: (TR_INT[S.settings.intensity] || TR_INT.normal).ko, cnt, own: Object.keys(st.own).length, rows };
}
// ── 라이벌 구단: 엔진이 쌓는 앙숙 지수(접전·연장·가을야구 맞대결이면 더) + 상대 단장(도발꾼 등) + 맞대결 기록 ──
// lvl 2 = 엔진이 정한 진짜 라이벌(관중 25% 더), 1 = 신경전이 붙은 팀. 방송·VS 화면·경기 화면·관중 반응이 달라져요
export function rivalInfo(oid) {
  const t = me(); if (!oid || !S.teams[oid] || oid === t.id) return null;
  const heat = Math.round((t.rivalry || {})[oid] || 0), isR = t.rivalId === oid || (!t.rivalId && FN.rival(S)?.id === oid), gm = (S.rivals || []).find((r) => r.tid === oid);
  const H = S.rn.h2h || {}, y = H[S.season]?.[oid] || [0, 0], all = Object.values(H).reduce((a, s) => { const r = s[oid]; if (r) { a[0] += r[0]; a[1] += r[1]; } return a; }, [0, 0]);
  const top = Object.entries(t.rivalry || {}).filter(([id]) => id !== t.rivalId).sort((a, b) => b[1] - a[1])[0];   // 신경전은 라이벌 다음으로 뜨거운 한 팀, 또는 앙숙이 된 단장 팀만
  const g = gm ? grudgeLabel(gm.grudge) : null, lvl = isR ? 2 : (top && top[0] === oid && heat >= 16) || (gm && gm.grudge >= 45) ? 1 : 0;
  if (!lvl) return null;
  return { lvl, isR, heat, w: y[0], l: y[1], aw: all[0], al: all[1], name: S.teams[oid].name, short: S.teams[oid].short,
    gm: gm ? { name: gm.name, style: RIVAL_STYLES[gm.style]?.ko || '', mood: g ? g[0] : '' } : null,
    tag: isR ? '라이벌전' : '신경전' };
}
// ── 성장 순간: 각성(엔진이 숨은 한계를 몇 개 올림) · 감 잡음 · 슬럼프 (엔진 p.streak) ──
// 보이는 등급은 지금 실력 그대로, 숨은 한계는 카드에서 스카우트 눈썰미만큼 흐리게 보이는 규칙은 그대로예요. 여기선 '그런 일이 있었다'만 알려요.
const MOM_KO = { awaken: '각성', hot: '감 잡음', cold: '슬럼프' };
function momentsWeek(sk0) {
  const t = me(), out = [], wk = S.rn.weekNo || 0;
  for (const e of S.weekLog?.events || []) if (e.type === 'awaken') { const p = S.players[e.pid]; if (p && p.team === t.id) out.push({ k: 'awaken', pid: p.id, name: p.name, pos: posKo(p) }); }
  for (const id of t.roster) { const p = S.players[id]; if (!p || p.level !== 1) continue; const a = sk0[id] || null, b = p.streak || null; if (a !== b && (b === 'hot' || b === 'cold')) out.push({ k: b, pid: id, name: p.name, pos: posKo(p) }); }
  S.rn.moments = [...(S.rn.moments || []), ...out.map((x) => ({ ...x, s: S.season, w: wk }))].slice(-40);
  for (const x of out) if (x.k === 'awaken') TL.addEdition(S, S.players[x.pid], 'awaken');   // 각성 특별판 카드
  // 편지: 각성한 선수는 구단주에게 짧은 인사, 슬럼프에 빠진 1군 선수는 시즌에 한 번 마음을 털어놔요 (답장 없는 편지)
  S.rn.momMail = S.rn.momMail || {};
  for (const m of out) {
    const p = S.players[m.pid], key = `${S.season}:${m.k}:${m.pid}`; if (!p || S.rn.momMail[key]) continue;
    if (m.k === 'awaken') { S.rn.momMail[key] = 1; pushMail(S, { from: p.id, kind: 'note', subject: '요즘 뭔가 보이기 시작했어요', body: `${p.name}입니다. 요 며칠 훈련하다가 갑자기 뭔가 확 열린 느낌이 들었어요. 코치님도 놀라시더라고요. 이 느낌 놓치지 않게 더 열심히 하겠습니다!` }); }
    if (m.k === 'cold' && !S.rn.momMail[`${S.season}:cold:${m.pid}`] && (S.rn.weekNo || 0) - (S.rn.momMail.lastCold || -9) >= 4) { S.rn.momMail.lastCold = S.rn.weekNo || 0; S.rn.momMail[key] = 1; pushMail(S, { from: p.id, kind: 'note', subject: '요즘 많이 답답합니다', body: `${p.name}입니다. 요즘 ${p.type === 'P' ? '던지는 공마다 맞아 나가서' : '방망이가 영 안 맞아서'} 밤에 잠이 잘 안 와요. 코치님이랑 하나씩 다시 보고 있어요. 조금만 기다려 주시면 꼭 다시 올라오겠습니다.` }); }
  }
  return out;
}
function momCoach(p, coach) {
  const mo = momentOf(p.id), A = mo.awaken != null ? `${mo.awaken}주차에 <b>각성</b>했어요. 가능성이 한 뼘 넓어진 것 같아요. ` : '';
  const B = mo.now === 'cold' ? `요즘 <b>슬럼프</b>예요. ${p.type === 'P' ? '투구 밸런스' : '타격 타이밍'}부터 다시 잡는 중이에요. ` : mo.now === 'hot' ? `요즘 <b>감을 잡았어요</b>. 지금 많이 내보내면 좋아요. ` : '';
  return A + B + coach;
}
export function momentOf(pid) {   // 이 선수의 올해 마지막 '순간' (카드 뒷면·훈련장에서)
  const L = (S.rn.moments || []).filter((x) => x.pid === pid && x.s === S.season); const p = S.players[pid];
  const aw = L.filter((x) => x.k === 'awaken').pop(), now = p?.streak === 'hot' ? 'hot' : p?.streak === 'cold' ? 'cold' : null;
  return { awaken: aw ? aw.w : null, now, ko: now ? MOM_KO[now] : null };
}
// ── 선수 카드 뒷면(cardback.js)에 넣을 진짜 기록 ──
// 지금 능력 = 엔진 능력치, 가능성 범위 = 숨은 한계(cap)를 스카우트 눈썰미만큼 흐리게, 성장 그래프 = 지난 시즌들 + 올해 주마다 기록(p.dev),
// 영향 = 훈련·담당 코치 등급·클럽하우스 단계·부상·나이·성격. 숨은 진짜 한계는 다 크거나 멈췄을 때만 열려요.
const CARD_B = [['contact', '컨택'], ['power', '파워'], ['eye', '선구'], ['speed', '주루'], ['fielding', '수비']];
const CARD_P = [['velo', '구위'], ['control', '제구'], ['breaking', '변화구'], ['stamina', '체력'], ['composure', '배짱']];
const L6 = (v) => (v >= 93 ? 'SS' : v >= 89 ? 'S+' : v >= 85 ? 'S' : v >= 75 ? 'A' : v >= 65 ? 'B' : v >= 55 ? 'C' : v >= 45 ? 'D' : 'E');
const FOCUS_KO = { balanced: '균형 훈련', contact: '컨택 훈련', power: '파워 훈련', eye: '선구 훈련', speed: '주루 훈련', fielding: '수비 훈련', velo: '구위 훈련', control: '제구 훈련', breaking: '변화구 훈련', stamina: '체력 훈련', rest: '휴식' };
const PERS_KO = { leader: '리더형', diligent: '성실형', hothead: '다혈질', timid: '소심형', free: '자유분방', ambitious: '야심가' };
// ── 선수 카드 뒷면 '이력' 탭: 시즌별 기록·통산·입단 경로·연봉 변화·수상·부상 (엔진에 남는 것 그대로) ──
function histOf(p) {
  const isP = p.type === 'P', me_ = S.userTeamId;
  const f3 = (v) => v.toFixed(3).replace(/^0/, ''), ipS = (o) => `${Math.floor(o / 3)}${o % 3 ? `.${o % 3}` : ''}`;
  const bCells = (b) => { const ab = b.ab || 0, obp = b.pa ? (b.h + b.bb + b.hbp) / Math.max(1, ab + b.bb + b.hbp + b.sf) : 0, slg = ab ? (b.h + b.d + 2 * b.t + 3 * b.hr) / ab : 0;
    return [b.g, ab ? f3(b.h / ab) : '-', b.hr, b.rbi, b.h, b.sb, ab ? f3(obp + slg) : '-']; };
  const pCells = (q) => [q.g, `${q.w}-${q.l}`, q.sv || q.hld ? `${q.sv}/${q.hld}` : '0', ipS(q.outs), q.outs ? (q.er * 27 / q.outs).toFixed(2) : '-', q.so];
  const add = (A, B) => { for (const k in A) A[k] += B[k] || 0; return A; };
  const H = (p.history || []).slice(), tb = emptyBat(), tp = emptyPit();
  const rows = H.map((h) => { const b = unpackBat(h), q = unpackPit(h); add(tb, b); add(tp, q); return { s: `${h.s}`, t: h.ts || S.teams[h.t]?.short || '', us: h.t === me_, a: h.a, o: h.o, w: h.w ?? null, cells: isP ? pCells(q) : bCells(b) }; });
  const cb = p.cur?.bat || emptyBat(), cq = p.cur?.pit || emptyPit(), playedNow = isP ? cq.g > 0 : cb.pa > 0;
  // 시즌 끝난 뒤(오프시즌)엔 올해 기록이 이미 지난 시즌 칸에 들어가 있어요
  if ((playedNow || !rows.length) && !H.some((h) => h.s === S.season)) { add(tb, cb); add(tp, cq); rows.push({ s: `${S.season}`, now: true, t: S.teams[p.team]?.short || '', us: p.team === me_, a: p.age, o: calcOvr(p), w: p.salary, cells: isP ? pCells(cq) : bCells(cb) }); }
  const tot = isP ? pCells(tp) : bCells(tb);
  // 입단 경로
  const via = (S.rn.via || {})[p.id], dr = p.draft, first = S.rn.firstSeason || S.season, earlier = H.find((h) => h.t !== me_);
  const join = via ? (via.how === 'fa' ? { k: 'FA', t: `${via.s} FA 영입`, sub: via.from ? `전 소속 ${via.from}` : '자유계약' } : { k: '트레이드', t: `${via.s} 트레이드`, sub: via.from ? `${via.from}에서 왔어요` : '' })
    : dr && dr.team === me_ ? { k: '드래프트', t: `${dr.year} 드래프트`, sub: `${dr.priority || dr.round === 0 ? '1차 지명' : `${dr.round}라운드 ${dr.pick}순위`}${p.origin ? ` · ${p.origin}` : ''}` }
    : p.foreign ? { k: '외국인', t: '외국인 선수 계약', sub: p.origin || '' }
    : earlier ? { k: '이적', t: `${(H.find((h) => h.t === me_) || {}).s || S.season} 합류`, sub: `${earlier.ts || ''}에서 왔어요` }
    : { k: '창단', t: `${first} 창단 멤버`, sub: p.origin ? `${p.origin} 출신` : '구단과 함께 시작' };
  if (dr && dr.team !== me_ && !via && join.k !== '드래프트') join.sub = `${join.sub ? join.sub + ' · ' : ''}${dr.year} ${S.teams[dr.team]?.short || ''} 지명`;
  const pay = rows.filter((r) => r.w != null).map((r) => ({ s: r.s.slice(-2), w: r.w, now: !!r.now }));
  if (!pay.some((x) => x.now)) pay.push({ s: '지금', w: p.salary, now: true });
  const awards = (p.awards || []).map((a) => `${a.season} ${clean(a.award)}`);
  const ih = (S.rn.ih || {})[p.id] || [], inj = ih.length ? ih.map((x) => `${x.s} ${x.n} ${x.w}주`) : (p.injHist || []).map((x) => `${x.s} ${x.part} ${x.w}주`);
  const chron = TL.chronOf(S, p).map(clean);
  return { chron, isP, head: isP ? ['경기', '승-패', '세/홀', '이닝', 'ERA', '삼진'] : ['경기', '타율', '홈런', '타점', '안타', '도루', 'OPS'], rows: rows.slice(-6), more: Math.max(0, rows.length - 6), tot, seasons: rows.length, join, pay, salary: p.salary, contract: p.contract || null, awards: awards.slice(-6), inj: inj.slice(-6) };
}
export function cardOf(pid) {
  const p = S.players[pid]; if (!p) return null;
  const isP = p.type === 'P', K = isP ? CARD_P : CARD_B, e = potentialEstimate(p, scoutLevelOf(S, p)), spread = (1 - e.acc) * 26, ovr = calcOvr(p), pot = potOvr(p);
  const rows = K.map(([k, ko]) => {
    const v = Math.round(p.r[k] ?? 50), cap = Math.round(p.cap?.[k] ?? v), stop = cap - v <= 1;
    const mid = cap + (noise(p.id + k) / 1.7) * spread * 0.6 + (p.potNoise || 0) * spread * 0.3;
    const a = Math.min(98, Math.max(v + 1, Math.round(mid - spread / 2))), b = Math.min(99, Math.max(a + 3, Math.round(mid + spread / 2)));
    return { n: ko, g: L6(v), v, cap, a, b, stop };
  });
  const stalled = rows.every((x) => x.stop) || pot - ovr <= 1;
  if (stalled) rows.forEach((x) => (x.stop = true));
  // 성장 그래프: 지난 시즌 끝 종합 + 올해 주마다 (많으면 골라서)
  const hist = (p.history || []).slice(-4), dev = p.dev || [], wk = Math.max(2, (S.rn.weekNo || 0) + 3), yr = dev.slice(-wk);
  const pick = (L, n) => (L.length <= n ? L : Array.from({ length: n }, (_, i) => L[Math.round(i * (L.length - 1) / (n - 1))]));
  const now = pick(yr.length ? yr : [ovr], Math.max(2, 7 - hist.length));
  if (now[now.length - 1] !== ovr) now.push(ovr);
  const pts = [...hist.map((h) => h.o), ...now], lab = [...hist.map((h) => `${String(h.s).slice(-2)}년`), ...now.map((_, i) => (i === 0 ? (hist.length ? '올해' : '처음') : i === now.length - 1 ? '지금' : ''))];
  const d4 = dev.length >= 5 ? ovr - dev[dev.length - 5] : 0;
  // 영향
  const role = isP ? 'pitchCoach' : 'hitCoach', co = staffOf(role), club = facLv('clubhouse');
  // 카드에 두 줄(4개)만: 담당 코치 · 클럽하우스 · 몸 상태 · 나이(또는 성격·훈련)
  const f = [co ? [`🧢 ${roleKo(role)} ${co.grade}급`, ['S', 'A', 'B'].includes(co.grade) ? 1 : 0] : [`🧢 ${roleKo(role)} 없음`, 0], [`🏟 클럽하우스 ${club}단계`, club >= 3 ? 1 : 0], p.injury ? [`🩹 부상 ${p.injury.weeks}주`, 0] : ['🩹 몸 상태 좋음', 1]];
  f.push(p.age >= 31 ? [`🎂 나이 ${p.age}`, 0] : p.age <= 24 ? ['🌱 어린 나이', 1] : p.personality === 'diligent' ? ['성실형', 1] : ['free', 'hothead'].includes(p.personality) ? [PERS_KO[p.personality], 0] : [`🏋 ${FOCUS_KO[p.focus] || '균형 훈련'}`, p.focus !== 'rest' ? 1 : 0]);
  const coachWho = co ? `${roleKo(role)} ${co.name}` : '비서';
  const room = pot - ovr;
  const coach = !co ? `담당 ${roleKo(role)}가 없어서 크는 게 느려요. 프런트 사무실에서 뽑을 수 있어요.`
    : stalled ? (p.age >= 31 ? '이제 더 크기보단 지금 실력을 오래 지키는 게 숙제예요.' : '몇 주째 제자리예요. 벽에 부딪힌 것 같아요.')
    : d4 <= -1 ? (p.age >= 30 ? '나이가 들면서 조금씩 떨어지고 있어요. 몸 관리가 필요해요.' : '최근에 조금 떨어졌어요. 컨디션부터 챙겨야 해요.')
    : d4 >= 2 ? `최근 4주에 종합 ${d4} 올랐어요. 요즘 몰라보게 좋아졌어요!` : room >= 8 ? '아직 끝이 안 보여요. 꾸준히 기회를 주면 더 커요.' : '조금씩 늘고 있어요. 꾸준함이 무기예요.';
  const eyeG = e.acc >= 0.8 ? 'A' : e.acc >= 0.65 ? 'B' : e.acc >= 0.5 ? 'C' : 'D', hs = staffOf('headScout');
  const note = stalled ? `더 크지 않는 선수예요. 진짜 한계는 <b>${L6(pot)}</b>였어요.<br>이제는 지금 실력을 지키는 게 중요해요.`
    : `스카우트 눈썰미 <b>${eyeG}</b> · 보는 눈 ${Math.round(e.acc * 100)}%<br>${hs ? '오래 볼수록 범위가 좁아져요.' : '<b>스카우트 팀장</b>이 있으면 더 정확해요.'}`;
  const de = (S.rn.dex || {})[p.id], holo = de ? de.ed.map((x) => `${TL.EDS[x.k]} ${x.s}`) : [];
  if (p.legend && !holo.length) holo.push('전설');
  const jn = p.rnJoin && p.team === S.userTeamId && p.rnJoin.s < S.season ? `${String(p.rnJoin.s).slice(-2)}년 입단 ${p.rnJoin.g} → 지금 ${L6(ovr)}` : null;   // 키운 선수: 입단 때와 지금
  const real = { pitches: p.type === 'P' ? pchOf(p).rep : null, rows, pts, lab, stalled, eye: { g: eyeG, txt: '' }, eyeLv: 1, potLo: L6(e.lo), potHi: L6(e.hi), sealGrade: L6(pot), once: null, f, coach: momCoach(p, coach), coachWho, note, gTitle: jn || (hist.length ? '지난 시즌부터 성장' : '올해 성장'), yr: [Math.min(...pts) - 3, Math.max(e.hi, ...pts) + 3], capTop: stalled ? null : e.hi };
  const b = p.cur?.bat, q = p.cur?.pit;
  const line = isP ? (q && q.outs ? `평균자책 ${(q.er * 27 / q.outs).toFixed(2)} · ${q.w}승 ${q.l}패${q.sv ? ` ${q.sv}세` : ''} · 삼진 ${q.so}` : '올해 아직 안 던졌어요')
    : (b && b.ab ? `타율 ${(b.h / b.ab).toFixed(3).replace(/^0/, '')} · 홈런 ${b.hr} · 타점 ${b.rbi}` : '올해 아직 안 나왔어요');
  const c = p.cond ?? 90, cond = c >= 92 ? ['😆 컨디션 최고', '#e08a1e'] : c >= 78 ? ['🙂 컨디션 좋음', '#3b5a9a'] : c >= 62 ? ['😐 그저 그래요', '#7a6a4a'] : ['😣 컨디션 난조', '#a8343a'];
  ensureCharacter(p); const [ek, et] = ethicLabel(p.ethic ?? 50);
  const chips = [cond, [line, '#1f2c4a'], [`성실도 ${ek}`, et === 'good' ? '#2f7d3a' : et === 'bad' ? '#a8343a' : '#7a6a4a'], ...(p.viceKnown && p.vice ? [[`버릇 ${VICES[p.vice].ko}`, '#a8343a']] : []), ...(me().captain === p.id ? [['주장', '#c0392b']] : []), ...(p.injury ? [[`🩹 ${p.injury.name}`, '#a8343a']] : []), ...(p.age <= 24 && !stalled ? [['🌱 성장기', '#2f7d3a']] : stalled ? [['🔒 다 컸어요', '#7a6a4a']] : [])];
  if (p.legend) chips.unshift([`전설 '${p.nick}'`, '#b8860b']);
  { const mo = momentOf(p.id); if (mo.awaken != null) chips.unshift(['각성', '#c0392b']); if (mo.now === 'hot') chips.unshift(['감 잡음', '#e08a1e']); if (mo.now === 'cold') chips.unshift(['슬럼프', '#3b5a9a']); }
  const traits = [TL.wantLine(S, p), `멘탈 · ${TL.mentalOf(p)}`, TL.ageLine(S, p), TL.injLine(p), KB.lifeLine(S, p), KB.milLine(S, p), p.archKo, PERS_KO[p.personality], ...(p.traits || []).map((t) => TRAITS[t]?.ko).filter(Boolean)].filter(Boolean);
  const story = histOf(p);
  return { hist: story, pid: p.id, no: p.num ?? '', name: p.name, info: `${POS_KO[p.pos] || p.pos} · ${p.age}세 · ${p.level === 1 ? '1군' : '2군'} · ${p.throws === 'L' ? '좌투' : '우투'}${isP ? '' : `${p.bats === 'L' ? '좌타' : p.bats === 'S' ? '양타' : '우타'}`}`,
    grade: L6(ovr), chips, holo, age: p.age, stats: rows.map((x) => [x.n, x.g, x.v]), traits: traits.length ? traits : ['특별한 점 없음'], real, role };
}
function scoutTick() { const v = scoutSeen(); if (v) for (const p of v.list) p.scoutWeeks = (p.scoutWeeks || 0) + 1; }
export function scoutReport() {
  const v = scoutSeen(); if (!v) return null;
  const hs = staffOf('headScout');
  const L = v.list.map((p) => {
    const e = potentialEstimate(p, hs ? scoutLevelOf(S, p) : 1), mid = (e.lo + e.hi) / 2;
    return { ...pcard(p), origin: p.origin || '', lo: TL.GX(e.lo), hi: TL.GX(e.hi), acc: e.acc, mid, weeks: p.scoutWeeks || 0, arch: p.archKo || '', watched: v.pre.watch.includes(p.id), fog: e.acc < 0.42 };
  }).sort((a, b) => b.watched - a.watched || b.mid - a.mid);
  return { year: v.pre.year, list: L, total: Object.keys(v.pre.players).length, hs: !!hs };
}
// 해외 스카우트 리포트: 외국인 시장 후보 + 해외 파견 지역(미국·호주 / 중남미 / 일본·대만) 리포트 점수
//   리포트 점수가 높은 지역 선수일수록 잠재력이 또렷하게 보이고, 60·120·150점을 넘기면 시즌 끝 외국인 시장에 그 지역 후보가 더 와요(엔진 그대로)
const FREG = ['namerica', 'latam', 'asia'];
export function foreignReport() {
  const t = me(), hs = staffOf('headScout'), lv = frontLv(t, 'scouting'), on = (S.scout?.assign || []).slice(0, lv);
  const L = (S.foreignPool || []).map((id) => S.players[id]).filter((p) => p && !p.team).map((p) => {
    const e = potentialEstimate(p, hs ? scoutLevelOf(S, p) : 1), r = regionOf(p);
    return { ...pcard(p), origin: p.origin || '', reg: r, regKo: REGIONS[r]?.ko || '', lo: TL.GX(e.lo), hi: TL.GX(e.hi), acc: e.acc, fog: e.acc < 0.42,
      fee: signingFee(p), find: !!(p.scoutPick || p.tripFind), why: canSign(S, t, p) };
  }).sort((a, b) => b.find - a.find || b.ovr - a.ovr);
  const regs = FREG.map((k) => ({ k, ko: REGIONS[k].ko, pts: Math.round(S.scout?.pts?.[k] || 0), on: on.includes(k) }));
  return { list: L, regs, have: foreignCount(S, t), max: foreignMax(S), hs: !!hs };
}
// 스카우트 면담실 '오늘 면담'에서 계약한 아마추어 선수 → 진짜 우리 2군 선수로 (예전엔 돈만 빠지고 선수가 안 생겼어요)
export function signProspect(o) {
  const t = me();
  if (roomLeft() <= 0) return { ok: false, msg: '구단 정원(65명)이 꽉 찼어요. 먼저 한 명을 정리해 주세요.' };
  if (t.cash < o.pay) return { ok: false, msg: '돈이 조금 모자라요!' };
  const BP = { '포수': 'C', '유격수': 'SS', '중견수': 'CF', '3루수': '3B' }, type = o.pos === '투수' ? 'P' : 'B';
  const p = createPlayer({ type, age: o.age, pos: type === 'P' ? (Math.random() < 0.6 ? 'SP' : 'RP') : BP[o.pos], ovr: Math.round(o.cur || 40), pot: Math.round(o.cap || 60) });
  p.name = o.name; p.origin = o.from || '고교'; p.team = t.id; p.level = 2; p.amateur = false; p.salary = 3000; p.morale = 80; p.service = 0;
  p.contract = { years: 1, type: 'annual' }; p.scoutFind = true; resetSeasonStats(p);
  S.players[p.id] = p; t.roster.push(p.id); assignNumber(S, t, p); relNewcomer(S, t, p);
  t.cash = Math.round(t.cash - o.pay); t.ledger = t.ledger || {}; t.ledger.expense = (t.ledger.expense || 0) + o.pay; t.ledger.signing = (t.ledger.signing || 0) + o.pay;
  save(); return { ok: true, pid: p.id, name: p.name };
}
// 외국인 교체: 외국인 선수를 내보내고 자리가 비면 바로 교체 후보를 보여 줘요. 시장에 남은 후보가 적으면(시즌 중) 새 후보 명단을 받아요(엔진 genForeignPool)
const GRK = { SS: 7, 'S+': 6, S: 5, A: 4, B: 3, C: 2, D: 1 };
export function foreignSwapList() {
  const t = me(); if (!t) return null;
  const free = () => (S.foreignPool || []).filter((id) => S.players[id] && !S.players[id].team).length;
  if (free() < 4) { genForeignPool(S); save(); }
  const r = foreignReport(), hs = staffOf('headScout');
  const best = r.list.filter((p) => !p.fog).sort((a, b) => (b.find - a.find) || ((GRK[b.hi] || 0) - (GRK[a.hi] || 0)) || b.ovr - a.ovr)[0];
  return { ...r, open: r.have < r.max, say: hs ? (best ? `${hs.name} 팀장: "${best.name} 선수가 제일 낫습니다. ${best.pos}라 빈자리를 바로 메울 수 있어요."` : `${hs.name} 팀장: "리포트가 적어서 다들 잘 안 보여요. 해외 파견을 늘려 주세요."`) : '스카우트 팀장 자리가 비어서 후보가 흐릿하게만 보여요.' };
}
// 2군 감독의 '정리해도 될 선수' 추천: 2군 감독 눈(육성 능력)이 좋을수록 정확하고, 나쁘면 아직 클 선수를 짚기도 해요. 결정은 구단주가
export function cullBoard() {
  const t = me(), f = staffOf('futuresMgr'), all = t.roster.map((id) => S.players[id]).filter(Boolean);
  const fut = all.filter((p) => p.level !== 1 && !p.devContract);
  const truth = (p) => calcOvr(p) * 0.55 + potOvr(p) * 0.45 - Math.max(0, p.age - 28) * 2.2;
  const eye = f ? eyeOf(f, ['develop']) : 30, err = (100 - eye) / 3.5;
  const seen = (p) => truth(p) + err * noise((f ? f.name : 'x') + p.id + 'cull' + S.season + ':' + Math.floor((S.rn.weekNo || 0) / 4));
  const L = fut.map((p) => ({ p, v: seen(p) })).sort((a, b) => a.v - b.v).slice(0, 3);
  const why = (p) => p.age >= 31 ? '나이가 있어서 2군에서 더 크기는 어려워 보여요.' : p.age >= 27 ? '몇 년째 제자리예요. 1군 자리가 잘 안 보여요.' : calcOvr(p) < 45 ? '기본기가 많이 모자라요. 다른 길이 나을 수도 있어요.' : '같은 자리에 더 나은 후배들이 있어요.';
  const sure = eye >= 70 ? '제 눈으로는 확실합니다.' : eye >= 55 ? '아마 맞을 거예요.' : '솔직히 저도 확신은 없어요.';
  return { fm: f ? { name: f.name, grade: f.grade } : null, room: roomLeft(), max: ROSTER.TOTAL_MAX, sure,
    list: L.map(({ p }) => ({ ...pcard(p), lvl: '2군', pot: TL.GX(potOvr(p)), why: why(p), foreign: !!p.foreign })) };
}
export function foreignSign(pid) { const r = signPlayer(S, me(), pid, assignNumber); if (r.ok) save(); return r; }
export function scoutWatch(pid) {
  const v = scoutSeen(); if (!v || !v.pre.players[pid]) return false;
  const w = v.pre.watch, i = w.indexOf(pid); if (i >= 0) w.splice(i, 1); else w.push(pid); save(); return i < 0;
}
// 시즌이 끝나면 계약이 끝나는 우리 선수 (FA 자격이 생기는 선수 먼저) — 시즌 중 FA 협상실에서 미리 보여 줘요
export function faSoon(n = 4) {
  return me().roster.map((id) => S.players[id]).filter((p) => p && (p.contract?.years ?? 1) <= 1)
    .map((p) => ({ name: p.name, grade: gradeOf(calcOvr(p)), age: p.age, fa: (p.service || 0) + 1 >= FA_SERVICE && !p.foreign, foreign: !!p.foreign, ovr: calcOvr(p) }))
    .sort((a, b) => b.fa - a.fa || b.ovr - a.ovr).slice(0, n);
}
export function staffCands(role) {
  if (role === 'manager') {
    if (!S.mgrMarket || !S.mgrMarket.length) S.mgrMarket = managerCandidates(S);
    return S.mgrMarket.map((m) => { const w = willingness(S, m), pk = hirePackage(S, m); return { ...m, role, ovr: staffOvr(m), will: w, willKo: willLabel(w)[0], willTone: willLabel(w)[1], sign: pk.total, yearly: annualPay(m), stats: statsOf(role, m), voiceKo: VOICES[m.voice]?.ko, voiceDesc: VOICES[m.voice]?.desc, condsKo: (m.conds || []).map((c) => CONDS[c]?.ko).filter(Boolean), refused: !!m.refused }; });
  }
  let list = (S.staffMarket || []).filter((c) => c.role === role);
  if (!list.length) { genStaffMarket(S); list = (S.staffMarket || []).filter((c) => c.role === role); }
  const prev = staffOf(role);
  return list.map((c) => ({ ...c, ovr: staffOvr(c), sign: staffSignOf(c) + staffBuyout(prev), pen: staffBuyout(prev), weekly: staffWeeklyOf(c), stats: statsOf(role, c) }));
}
// ── 코치 교체: 같은 분야에 코치가 이미 있을 때 면접 판에 띄울 것 (지금 코치·위약금·감독 의견·위험) ──
const DOM = { hitCoach: (p) => p.type !== 'P', fieldCoach: (p) => p.type !== 'P', pitchCoach: (p) => p.type === 'P' };
function coachVal(role, s) {
  const st = s?.stats || {}, v = (k) => st[k] ?? 45, avg = (ks) => ks.reduce((t, k) => t + v(k), 0) / ks.length;
  if (role === 'trainer') return v('prevention'); if (role === 'futuresMgr') return v('develop');
  return avg(Object.keys(STAFF_ROLES[role]?.stats || {}));
}
function swapJudge(role, cur, cand) {
  const m = staffOf('manager'); if (!m || role === 'manager') return null;
  const eye = eyeOf(m, ['develop', 'leadership']), est = coachVal(role, cand) - coachVal(role, cur) + (100 - eye) / 5 * noise(m.name + cand.id);
  const verdict = est >= 4 ? 1 : est >= -3 ? 0 : -1;
  const sure = eye >= 72 ? '' : eye < 55 ? ' 제 판단이 틀릴 수도 있습니다.' : '';
  return { name: m.name, grade: m.grade, verdict, power: (m.conds || []).includes('power'),
    say: (verdict > 0 ? `${cur.name} 코치보다 확실히 낫습니다. 바꾸는 데 찬성입니다.` : verdict === 0 ? `${cur.name} 코치와 큰 차이는 없어 보입니다. 위약금까지 낼 일인지는 모르겠습니다.` : `지금 ${cur.name} 코치가 더 낫습니다. 바꾸지 않는 게 좋겠습니다.`) + sure };
}
function swapFans(role) {   // 지금 코치 밑에서 최근 실력이 오른 선수들 (바꾸면 잠깐 흔들려요)
  const f = DOM[role]; if (!f) return [];
  return me().roster.map((id) => S.players[id]).filter((p) => p && f(p) && (p.dev || []).length >= 5 && calcOvr(p) - p.dev[p.dev.length - 5] >= 2).slice(0, 6);
}
export function coachSwap(role, candId) {
  const cur = staffOf(role); if (!cur || role === 'manager') return null;
  const cand = (S.staffMarket || []).find((x) => x.id === candId); if (!cand) return null;
  const pen = staffBuyout(cur), sign = staffSignOf(cand), cash = Math.round(me().cash), fans = swapFans(role), j = swapJudge(role, cur, cand);
  return { cur: { name: cur.name, grade: cur.grade, years: cur.years || 0, weekly: staffWeeklyOf(cur) }, pen, sign, total: pen + sign, cash, short: Math.max(0, pen + sign - cash), after: cash - pen - sign,
    mgr: j, fans: fans.map((p) => p.name), relRisk: j ? (j.verdict < 0 ? (j.power ? '감독이 반대하는데 바꾸면 많이 서운해해요 (전권 조건)' : '감독이 반대하는데 바꾸면 서운해해요') : j.verdict > 0 ? '감독 뜻대로 바꾸는 거라 관계가 조금 좋아져요' : '') : '' };
}
// 다른 분야에 아직 빈 자리가 있으면 알려 줘요 (교체 면접을 볼 때 혼선 줄이기)
export const emptyCoach = () => ['hitCoach', 'pitchCoach', 'fieldCoach', 'trainer', 'futuresMgr', 'headScout'].filter((r) => !staffOf(r));
export function hire(role, id, opts = {}) {
  const sw = role !== 'manager' ? coachSwap(role, id) : null, fans = sw ? swapFans(role) : [];
  const r = role === 'manager' ? offerManager(S, id, opts) : hireStaff(S, me(), id);
  if (r.ok) {
    r.msg = clean(r.msg);
    if (sw) {   // 교체의 뒤끝: 감독 관계, 전 코치와 가까웠던 선수 기분
      if (sw.mgr) addRelMgr(S, sw.mgr.verdict < 0 ? -4 : sw.mgr.verdict > 0 ? 2 : 0, `${roleKo(role)} 교체${sw.mgr.verdict < 0 ? '(반대했는데)' : ''}`);
      for (const p of fans) addMoodEvent(p, `${sw.cur.name} 코치와 이별`, -3, 2);
      r.swap = { mgr: sw.mgr ? sw.mgr.verdict : null, fans: fans.length };
    }
    goalCheck(); save();
  }
  return r;
}
// 내보내기 전에 보여 줄 위험: 위약금·남은 돈·감독 반응·따르던 선수·팀 분위기·자리 비는 것
function fireJudge(role, cur) {   // 코치를 내보낼 때 감독 생각 (감독 눈이 나쁘면 틀릴 수 있어요)
  const m = staffOf('manager'); if (!m || role === 'manager') return null;
  const eye = eyeOf(m, ['develop', 'leadership']), est = coachVal(role, cur) - 58 + (100 - eye) / 5 * noise(m.name + cur.id + 'f');
  const verdict = est >= 6 ? -1 : est >= -4 ? 0 : 1;   // -1 반대(좋은 코치), 1 찬성(약한 코치)
  const sure = eye >= 72 ? '' : eye < 55 ? ' 제 판단이 틀릴 수도 있습니다.' : '';
  return { name: m.name, grade: m.grade, verdict, power: (m.conds || []).includes('power'),
    say: (verdict < 0 ? `${cur.name} 코치는 잘하고 있습니다. 내보내는 건 반대입니다.` : verdict > 0 ? `솔직히 ${cur.name} 코치는 아쉬웠습니다. 바꾸는 데 찬성입니다.` : `${cur.name} 코치는 그럭저럭입니다. 위약금까지 낼 일인지는 모르겠습니다.`) + sure };
}
export function fireRisk(role) {
  const s = staffOf(role); if (!s) return null;
  const t = me(), pen = role === 'manager' ? mgrBuyout(s) : staffBuyout(s), cash = Math.round(t.cash), live = S.phase === 'regular' || S.phase === 'post';
  const r = { name: s.name, grade: s.grade, years: s.years || 0, pen, cash, after: cash - pen, need: NEED_ROLES.includes(role), live };
  if (role === 'manager') {
    r.morale = (s.rel ?? 55) >= 60 ? 6 : 2; r.rep = (s.years || 0) > 0;
  } else { r.mgr = fireJudge(role, s); r.fans = swapFans(role).map((p) => p.name); }
  return r;
}
export function fire(role) {
  const s = staffOf(role); if (!s) return 0;
  let pen;
  if (role === 'manager') pen = fireManager(S) || 0;
  else {
    const j = fireJudge(role, s), fans = swapFans(role);
    pen = staffBuyout(s); const t = me(); t.cash -= pen; t.ledger.expense = (t.ledger.expense || 0) + pen; fireStaff(t, role);
    if (j) addRelMgr(S, j.verdict < 0 ? -4 : j.verdict > 0 ? 2 : 0, j.verdict < 0 ? `${s.name} 코치 해고에 반대` : '코치 해고에 찬성');
    for (const p of fans) addMoodEvent(p, `${s.name} 코치와 이별`, -3, 2);
  }
  save(); return pen;
}
// 코치 덕분에 큰 선수: 투수는 투수코치, 타자는 타격코치(수비 능력이 오른 선수는 수비코치)가 키운 걸로 보여 줘요
export function coachCredit(pid) {
  const p = S.players[pid]; if (!p) return null;
  const role = p.type === 'P' ? 'pitchCoach' : 'hitCoach', s = staffOf(role), m = staffOf('manager');
  return s ? { ko: roleKo(role), name: s.name, grade: s.grade } : m ? { ko: '감독', name: m.name, grade: m.grade } : null;
}
// ── 스프링캠프 (코치진·육성): 장소·훈련 방향 회의 → 6주 캠프를 한 주씩 (코치 보고·특별 지도) → 시범경기 ──
// 엔진 그대로 캠프를 한 번에 돌려 두고(주차별 일지 기록), 화면에선 한 주씩 넘기며 보여 줘요. 특별 지도는 넘길 때마다 그 선수에게 더해져요.
const CAMP_KEYS = ['home', 'okinawa', 'australia', 'arizona'];
const FOCUS_K = { B: ['contact', 'power', 'eye'], P: ['velo', 'control', 'breaking'] };
const ovr1 = (v) => Math.round(v * 10) / 10;
function campCostOf(k) { const pl = campPlan(S), o = pl.loc; pl.loc = k; const c = campCost(S); pl.loc = o; return c; }
const avgR = (ps, ks) => (ps.length ? ps.reduce((a, p) => a + ks.reduce((b, k) => b + (p.r?.[k] ?? 50), 0) / ks.length, 0) / ps.length : 50);
export function campInfo() {
  const pl = campPlan(S), t = me();
  return { loc: pl.loc, theme: pl.theme, cash: t.cash, need: staffNeed().map(roleKo), run: S.rn.campRun || null, pre: pre(),
    locs: CAMP_KEYS.map((k) => ({ k, ko: CAMP_LOCS[k].ko, cost: campCostOf(k), grow: CAMP_LOCS[k].grow, desc: CAMP_LOCS[k].desc })),
    themes: Object.entries(CAMP_THEMES).map(([k, v]) => ({ k, ko: v.ko, desc: v.desc })) };
}
export function campSet(o = {}) { if (S.rn.campRun) return; const pl = campPlan(S); if (o.loc && CAMP_LOCS[o.loc]) pl.loc = o.loc; if (o.theme && CAMP_THEMES[o.theme]) pl.theme = o.theme; save(); }
// 코치진 회의: 사람마다 장소·훈련 방향을 권해요. 팀의 진짜 약점을 얼마나 맞히는지는 그 사람 눈(능력) 따라
export function campOps() {
  const t = me(), ps = t.roster.map((id) => S.players[id]).filter(Boolean), f1 = ps.filter((p) => p.level === 1);
  const B = f1.filter((p) => p.type === 'B'), P = f1.filter((p) => p.type === 'P');
  const lg = Object.values(S.players).filter((p) => p.team && p.team !== t.id && p.level === 1);
  const gap = { bat: avgR(B, ['contact', 'power', 'eye']) - avgR(lg.filter((p) => p.type === 'B'), ['contact', 'power', 'eye']),
    pit: avgR(P, ['velo', 'control', 'breaking']) - avgR(lg.filter((p) => p.type === 'P'), ['velo', 'control', 'breaking']),
    def: avgR(B, ['fielding', 'arm']) - avgR(lg.filter((p) => p.type === 'B'), ['fielding', 'arm']) };
  const young = ps.filter((p) => p.age <= 23).length, hurt = ps.filter((p) => p.injury).length, cash = t.cash;
  const afford = (k) => campCostOf(k) * 3 < cash;
  const out = [], yr = S.season;
  const op = (role, keys, fn) => { const s = staffOf(role); if (!s) { out.push({ role, ko: roleKo(role), empty: true, say: `${roleKo(role)} 자리가 비어 있어서 의견이 없어요.` }); return; }
    const eye = eyeOf(s, keys), n = (100 - eye) / 7 * noise(s.name + 'camp' + yr), r = fn(n, eye);
    out.push({ role, ko: roleKo(role), name: s.name, grade: s.grade, eye: Math.round(eye), loc: r.loc, theme: r.theme, say: r.say }); };
  op('manager', ['tactics', 'develop'], (n) => {
    const w = [['bat', gap.bat + n], ['pit', gap.pit - n], ['def', gap.def + n / 2]].sort((a, b) => a[1] - b[1])[0][0];
    const theme = w === 'def' ? 'defense' : 'skill', loc = afford('australia') ? 'australia' : afford('okinawa') ? 'okinawa' : 'home';
    return { loc, theme, say: `${w === 'bat' ? '타선' : w === 'pit' ? '마운드' : '수비'}가 제일 약합니다. ${theme === 'defense' ? '수비 조직력' : '기술 훈련'}에 집중하고, ${CAMP_LOCS[loc].ko}${loc === 'home' ? '에서 돈을 아끼죠.' : '로 가서 몸을 빨리 만들죠.'}` };
  });
  op('hitCoach', ['contact', 'power', 'eye'], (n) => { const g = gap.bat + n; return g < 0
    ? { loc: afford('okinawa') ? 'okinawa' : 'home', theme: 'skill', say: `방망이가 리그보다 처져요(${g < -3 ? '꽤 많이' : '조금'}). 오키나와에서 연습 경기를 많이 치르며 기술 훈련을 하고 싶습니다.` }
    : { loc: afford('australia') ? 'australia' : 'home', theme: 'fitness', say: '타선은 괜찮습니다. 올해는 체력을 길러 여름에 안 지치게 하죠.' }; });
  op('pitchCoach', ['velo', 'control', 'breaking'], (n) => { const g = gap.pit - n; return g < 0
    ? { loc: afford('australia') ? 'australia' : 'home', theme: 'skill', say: `투수들 제구와 변화구가 아직이에요. 따뜻한 호주에서 공을 많이 던지게 하겠습니다.` }
    : { loc: afford('okinawa') ? 'okinawa' : 'home', theme: 'team', say: '마운드는 준비가 됐어요. 오히려 선수들끼리 손발을 맞추는 게 필요합니다.' }; });
  op('trainer', ['prevention', 'recovery'], (n, eye) => ({ loc: 'home', theme: 'fitness', say: `${hurt ? `지금도 다친 선수가 ${hurt}명이에요. ` : ''}몸부터 만들어야 시즌 내내 안 다칩니다. 애리조나는 멀어서 개막 때 컨디션이 떨어져요.${eye < 55 ? ' (제 걱정이 좀 많을 수 있어요.)' : ''}` }));
  op('futuresMgr', ['develop'], (n) => { const ok = afford('arizona'); return young >= 8 && ok
    ? { loc: 'arizona', theme: 'skill', say: `23세 이하가 ${young}명이에요. 애리조나에서 MLB 구단과 교류하면 유망주 잠재력이 오를 기회가 있습니다.` }
    : { loc: afford('okinawa') ? 'okinawa' : 'home', theme: 'skill', say: young >= 8 ? `어린 선수가 많은데 애리조나는 돈이 부담이에요. 오키나와도 좋습니다.` : '어린 선수가 많지 않아요. 감독님 뜻대로 가시죠.' }; });
  return out;
}
function campLog(before) {   // 창단 첫해 캠프: 엔진 주간 훈련 6번, 주마다 일지 (타자·투수 가장 큰 선수 · 새 부상)
  campPlan(S); const paid = payCamp(S), weeks = [], t = me(); let prev = { ...before };
  for (let w = 0; w < CAMP_WEEKS; w++) {
    const inj0 = new Set(t.roster.filter((id) => S.players[id]?.injury).map(String));
    weeklyCycle(S, { camp: true });
    const ids = t.roster.filter((id) => S.players[id] && prev[id] != null), now = Object.fromEntries(ids.map((id) => [id, calcOvr(S.players[id])]));
    const best = (ty) => ids.filter((id) => S.players[id].type === ty).map((id) => ({ pid: id, d: now[id] - prev[id] })).sort((a, b) => b.d - a.d)[0];
    const inj = ids.filter((id) => S.players[id].injury && !inj0.has(String(id))).map((id) => ({ pid: id, n: S.players[id].injury.name || '부상', w: S.players[id].injury.weeks || 0 }));
    const avg = (m) => { const v = Object.values(m); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
    weeks.push({ w: w + 1, gain: ovr1(avg(now) - avg(before)), topB: best('B'), topP: best('P'), inj: inj.slice(0, 2) });
    prev = { ...prev, ...now };
  }
  const cr = finishCampPlan(S, before);
  for (const id of t.roster) { const p = S.players[id]; if (p) p.cond = 100; }
  return { paid, weeks, mvp: cr.mvp ? cr.mvp.p.name : null, star: cr.star ? cr.star.p.name : null, mlb: cr.mlb || [] };
}
const focusList = (role) => {   // 코치가 이번 캠프에 붙잡고 가르치고 싶은 선수 (어리고 클 여지가 커 보이는 순, 코치 눈 따라 흔들려요)
  const s = staffOf(role), ty = role === 'pitchCoach' ? 'P' : 'B';
  return me().roster.map((id) => S.players[id]).filter((p) => p && p.type === ty && !p.injury && p.age <= 27)
    .map((p) => ({ p, v: potOvr(p) - calcOvr(p) + (27 - p.age) * 0.6 + (s ? (100 - eyeOf(s, ['develop'])) / 6 * noise(s.name + p.id + 'fc') : 0) }))
    .sort((a, b) => b.v - a.v).slice(0, 6).map((x) => x.p.id);
};
export function campBegin() {
  if (pre() !== 'hire' && pre() !== 'camp') return { ok: false };
  if (S.rn.campRun) return { ok: true, run: S.rn.campRun };
  const need = staffNeed(); if (need.length) return { ok: false, need: need.map(roleKo) };
  try { if (S.rn.growS == null) TL.growSnap(S); } catch (e) {}   // 첫 시즌: 캠프 성장까지 한 해 성장 한도에 넣어요
  const t = me(), before = Object.fromEntries(t.roster.map((id) => [id, calcOvr(S.players[id])])), plan = { ...campPlan(S) };
  let r;
  if (S.phase === 'camp') { runCampAndStartSeason(S); try { lrEnding(); LR.seasonStart(S); } catch (e) { console.warn('lr', e); } const c = S.campResult || {}; r = { paid: c.paid || 0, weeks: (c.weeks || []).map((w) => { const tp = w.top && S.players[w.top.pid]; return { ...w, topB: tp && tp.type === 'B' ? w.top : null, topP: tp && tp.type === 'P' ? w.top : null }; }), mvp: null, star: null, mlb: [] }; }
  else r = campLog(before);
  S.rn.campRun = { w: 0, loc: plan.loc, theme: plan.theme, before, ...r, focus: { hitCoach: focusList('hitCoach')[0] ?? null, pitchCoach: focusList('pitchCoach')[0] ?? null }, fx: {}, notes: [] };
  S.rn.pre = 'camp'; save(); return { ok: true, run: S.rn.campRun };
}
export function campFocusList(role) { return focusList(role).map((id) => { const p = S.players[id], s = staffOf(role); const pe = s ? potOvr(p) + (100 - eyeOf(s, ['develop'])) / 4.6 * noise(s.name + id) : null; return { pid: id, name: p.name, age: p.age, pos: POS_KO[p.pos] || p.pos, grade: G5(calcOvr(p)).replace('E', 'D'), pot: pe ? G5(pe).replace('E', 'D') : '?' }; }); }
export function campFocus(role, pid) { const c = S.rn.campRun; if (!c || c.w >= c.weeks.length) return; c.focus[role] = pid; save(); }
// 한 주 넘기기: 특별 지도 효과 + 코치들 한마디 (능력 낮은 코치는 엉뚱한 선수를 짚기도 해요)
export function campWeek() {
  const c = S.rn.campRun; if (!c || c.w >= c.weeks.length) return null;
  const wk = c.weeks[c.w], lines = [], t = me();
  for (const role of ['hitCoach', 'pitchCoach']) {
    const s = staffOf(role), p = S.players[c.focus[role]]; if (!s || !p || p.team !== t.id) continue;
    const dev = eyeOf(s, ['develop']), ks = FOCUS_K[p.type].filter((k) => p.r[k] != null); let sum = 0;
    for (const k of ks) { const v0 = p.r[k]; p.r[k] = Math.min(p.cap?.[k] ?? 99, v0 + (0.25 + dev / 200) * (0.7 + Math.random() * 0.6)); sum += p.r[k] - v0; }
    const d = ks.length ? sum / ks.length : 0; c.fx[p.id] = (c.fx[p.id] || 0) + d;
    let hurt = false; if (dev < 55 && Math.random() < 0.22) { p.cond = Math.max(70, (p.cond ?? 100) - 6); hurt = true; }
    lines.push({ who: role, t: `특별 지도한 <b>${p.name}</b>: ${p.type === 'P' ? '구속·제구·변화구' : '컨택·파워·선구안'} <b>+${ovr1(d)}</b>${hurt ? '. 조금 무리했는지 몸이 무거워 보여요.' : '.'}`, v: hurt ? -1 : 1 });
  }
  const pick = (role, top, ty) => { const s = staffOf(role); if (!s) return; const eye = eyeOf(s, ty === 'B' ? ['contact', 'power', 'eye'] : ['velo', 'control', 'breaking']);
    const tp = top && S.players[top.pid];
    if (tp && (eye >= 62 || noise(s.name + c.w) > -0.4)) lines.push({ who: role, t: `이번 주 제일 좋아진 ${ty === 'B' ? '타자' : '투수'}: <b>${tp.name}</b>${top.d > 0 ? ` (능력 +${ovr1(top.d)})` : ''}.`, v: 1 });
    else { const L = t.roster.map((id) => S.players[id]).filter((p) => p && p.type === ty && p.level === 1); const q = L[Math.floor(Math.abs(noise(s.name + c.w + 'x')) * 997) % Math.max(1, L.length)];
      if (q) lines.push({ who: role, t: `제 눈엔 <b>${q.name}</b>${jo2(q.name)} 좋아 보여요. 확실하진 않습니다.`, v: 0 }); } };
  pick('hitCoach', wk.topB, 'B'); pick('pitchCoach', wk.topP, 'P');
  if (staffOf('trainer')) lines.push({ who: 'trainer', t: wk.inj?.length ? `다친 선수: ${wk.inj.map((x) => `<b>${S.players[x.pid]?.name}</b> ${x.n} ${x.w}주`).join(', ')}.` : '이번 주는 다친 선수 없이 잘 지나갔어요.', v: wk.inj?.length ? -1 : 1 });
  if (staffOf('manager')) lines.push({ who: 'manager', t: `팀 전체가 캠프 전보다 평균 <b>+${wk.gain}</b> 올라왔습니다.${c.w === c.weeks.length - 1 ? ' 시범경기에서 개막 엔트리를 정하겠습니다.' : ''}`, v: wk.gain > 0 ? 1 : 0 });
  c.notes.push({ w: wk.w, lines: lines.map((x) => ({ ...x, ko: roleKo(x.who), name: staffOf(x.who)?.name || '' })) }); c.w++; save();
  return c.notes[c.notes.length - 1];
}
const jo2 = (n) => (((n || '').charCodeAt((n || '').length - 1) - 0xac00) % 28 > 0 ? '이' : '가');
export function campEnd() {
  const c = S.rn.campRun; if (!c) return null;
  while (c.w < c.weeks.length) campWeek();
  try { TL.capApply(S); } catch (e) {}
  const t = me(), ups = t.roster.map((id) => ({ id, d: calcOvr(S.players[id]) - (c.before[id] ?? calcOvr(S.players[id])) })).filter((x) => x.d > 0).sort((a, b) => b.d - a.d);
  const info = { paid: c.paid, loc: CAMP_LOCS[c.loc]?.ko, theme: CAMP_THEMES[c.theme]?.ko, mvp: c.mvp, star: c.star, mlb: c.mlb,
    avg: ups.length ? ovr1(ups.reduce((a, x) => a + x.d, 0) / t.roster.length) : 0,
    top: ups.slice(0, 3).map((x) => ({ name: S.players[x.id].name, d: ovr1(x.d), by: coachCredit(x.id) })),
    focus: Object.entries(c.fx).map(([id, d]) => ({ name: S.players[id]?.name, d: ovr1(d) })) };
  S.rn.campFocus = { ...c.focus };
  S.rn.campRun = null; S.rn.pre = 'exhib'; S.rn.camp = info; S.rn.exh = null; S.rn.weekNo = 0; save(); return info;
}
export function startCamp() { const b = campBegin(); if (!b.ok) return b; return { ok: true, ...campEnd() }; }
// ── 승격 회의 (2군 → 1군): 2군 감독이 후보를 올리고, 감독이 내릴 선수를 짚고, 코치가 한마디. 결정은 구단주가 ──
export function promoBoard() {
  const t = me(), all = t.roster.map((id) => S.players[id]).filter(Boolean), f = staffOf('futuresMgr'), m = staffOf('manager');
  const first = all.filter((p) => p.level === 1), fut = all.filter((p) => p.level !== 1 && !p.devContract && !p.injury);
  const regOf = (ty) => first.filter((p) => p.type === ty).map(calcOvr).sort((a, b) => b - a)[ty === 'P' ? 9 : 8] ?? 55;
  const fseen = (p) => calcOvr(p) + (f ? (100 - eyeOf(f, ['develop'])) / 6 * noise(f.name + p.id + 'pr' + (S.rn.weekNo || 0)) : 6 * noise('x' + p.id));
  const line = (p) => { const b = p.cur?.fut; if (!b) return ''; if (p.type === 'B' && b.ab) return `2군 타율 ${f3((b.h || 0) / b.ab)} · 홈런 ${b.hr || 0}`; if (p.type === 'P' && b.outs) return `2군 평균자책 ${f2(b.er * 27 / b.outs)}`; return ''; };
  const cands = fut.map((p) => ({ p, e: fseen(p) - regOf(p.type) })).sort((a, b) => b.e - a.e).slice(0, 5).map(({ p, e }) => ({ ...pcard(p), line: line(p), wait: downLeft(p),
    say: !f ? '' : e >= 4 ? '지금 1군에서 써도 돼요' : e >= 0 ? '1군 엔트리감이에요' : e >= -4 ? '한두 달 더 키울게요' : '아직 일러요' }));
  const mseen = (p) => calcOvr(p) + (m ? (100 - eyeOf(m, ['tactics', 'develop'])) / 6 * noise(m.name + p.id + 'dn' + (S.rn.weekNo || 0)) : 0);
  const lows = (ty) => first.filter((p) => p.type === ty && canDemote(S, t, p)).map((p) => ({ p, v: mseen(p) })).sort((a, b) => a.v - b.v).slice(0, 3).map(({ p }) => ({ ...pcard(p), line: p.type === 'B' ? (p.cur?.bat?.ab ? `타율 ${f3((p.cur.bat.h || 0) / p.cur.bat.ab)}` : '') : (p.cur?.pit?.outs ? `평균자책 ${f2(p.cur.pit.er * 27 / p.cur.pit.outs)}` : '') }));
  return { n1: first.length, max: ROSTER.FIRST_MAX, room: canPromote(S, t), fm: f ? { name: f.name, grade: f.grade } : null, mg: m ? { name: m.name, grade: m.grade } : null, cands, lowB: lows('B'), lowP: lows('P') };
}
// ── 3군(육성군) (12/25 끊긴 연결 채우기): 아카데미 아이 → 3군(육성선수·어린 유망주·재활군) → 2군 → 1군 승격 회의가 한 줄로 이어지게.
// 엔진의 육성선수 규칙(미지명 선수 육성 계약 1천만, 12명까지, 5월부터 정식 선수 전환)을 그대로 써요.
export function thirdView() {
  const t = me(), all = t.roster.map((id) => S.players[id]).filter(Boolean), f = staffOf('futuresMgr');
  const fe = (p) => potOvr(p) + (f ? (100 - eyeOf(f, ['develop'])) / 5 * noise(f.name + p.id + 'th') : 8 * noise('t' + p.id));
  const sayOf = (v) => (!f ? '2군 감독이 없어 평가가 없어요' : v >= 78 ? '1군 주전감으로 클 수 있어요' : v >= 68 ? '2~3년 뒤 1군감이에요' : v >= 58 ? '백업으로 클 것 같아요' : '조금 더 지켜볼게요');
  const card = (p) => ({ ...pcard(p), pot: f ? G5(Math.round(fe(p))).replace('E', 'D') : '?', say: sayOf(fe(p)) });   // 2군 감독이 없으면 잠재력은 '?'
  const dev = all.filter((p) => p.devContract).map((p) => ({ ...card(p), canUp: canConvertDev(S) }));
  const young = all.filter((p) => p.level !== 1 && !p.devContract && !p.injury && p.age <= 21).sort((a, b) => fe(b) - fe(a)).slice(0, 4).map(card);
  const rehab = all.filter((p) => p.injury && p.level !== 1).slice(0, 4).map((p) => ({ ...pcard(p), weeks: p.injury.weeks || 0, what: p.injury.name || '부상' }));
  const cands = (devCandidates(S) || []).slice(0, 4).map(card);
  let acad = 0; try { acad = KB.acadView(S)?.kids?.length || 0; } catch (e) {}
  return { fm: f ? { name: f.name, grade: f.grade } : null, dev, young, rehab, cands, acad, devMax: 12, cash: t.cash, canUp: canConvertDev(S) };
}
export function thirdSign(pid) { const e = signDev(S, pid); if (!e) save(); return e; }
export function thirdUp(pid) { const e = convertDev(S, pid); if (!e) save(); return e; }
export function promoTalk(upPid, downPid) {
  const u = S.players[upPid], d = downPid ? S.players[downPid] : null; if (!u) return [];
  const out = [], du = calcOvr(u) - (d ? calcOvr(d) : (me().roster.map((id) => S.players[id]).filter((p) => p && p.level === 1 && p.type === u.type).map(calcOvr).sort((a, b) => a - b)[0] ?? 55));
  const add = (role, keys, fn) => { const s = staffOf(role); if (!s) { out.push({ role, ko: roleKo(role), empty: true, verdict: 0, say: `${roleKo(role)} 자리가 비어 있어요.` }); return; }
    const v = du + (100 - eyeOf(s, keys)) / 6 * noise(s.name + upPid + (downPid || '')), r = fn(v); out.push({ role, ko: roleKo(role), name: s.name, grade: s.grade, verdict: r[0], say: r[1] }); };
  add('manager', ['tactics', 'develop'], (v) => v >= 2 ? [1, d ? `${u.name}${jo2(u.name)} 지금 ${d.name}보다 낫습니다. 바꾸죠.` : `${u.name}, 1군에서 쓰겠습니다.`] : v >= -2 ? [0, '비슷합니다. 구단주님 뜻대로 하세요.'] : [-1, d ? `${d.name}${jo2(d.name)} 아직 낫습니다. 저라면 안 바꿉니다.` : '아직 1군에서 쓸 실력은 아닙니다.']);
  add('futuresMgr', ['develop'], (v) => u.age <= 23 && v < -3 ? [-1, '1군 벤치에만 앉아 있으면 오히려 안 큽니다. 2군에서 매일 뛰게 해 주세요.'] : v >= -1 ? [1, '준비됐습니다. 제가 보증합니다.'] : [0, '조금 이르지만 경험 삼아 올려 봐도 됩니다.']);
  const cr = u.type === 'P' ? 'pitchCoach' : 'hitCoach';
  add(cr, u.type === 'P' ? ['velo', 'control', 'breaking'] : ['contact', 'power', 'eye'], (v) => v >= 1 ? [1, u.type === 'P' ? '공 끝이 좋아졌어요. 불펜에서 바로 쓸 만합니다.' : '스윙이 많이 좋아졌어요. 대타로라도 써 보죠.'] : v >= -3 ? [0, '반반입니다.'] : [-1, u.type === 'P' ? '제구가 아직 불안해요.' : '1군 공에는 아직 늦어요.']);
  return out;
}
export function promoDo(upPid, downPid) {
  const ops = promoTalk(upPid, downPid), mg = ops.find((o) => o.role === 'manager' && !o.empty);
  const r = downPid ? entrySwap(downPid, upPid) : entryMove(upPid); if (!r.ok) return r;
  if (mg) addRelMgr(S, mg.verdict < 0 ? -2 : mg.verdict > 0 ? 1 : 0, mg.verdict < 0 ? '반대한 승격을 밀어붙임' : '승격 회의 의견을 들어 줌');
  S.rn.promoLog = [...(S.rn.promoLog || []).slice(-9), { wk: S.rn.weekNo || 0, up: S.players[upPid].name, down: downPid ? S.players[downPid].name : null, mgr: mg?.verdict ?? 0 }];
  save(); return { ...r, mgr: mg?.verdict ?? 0 };
}
// ── 시범경기 10경기 (하이라이트): 한 경기씩 '직접 보기'(경기 화면, 승부처 3D) 또는 '결과만'. 순위·기록엔 안 들어가요(복사본에서 치러요).
//    캠프에서 특별 지도한 선수를 감독이 기회를 줘요. 경기마다 하이라이트·코치 한마디, 10경기 뒤 감독이 개막 엔트리를 제안 → 구단주가 정해요.
const EXH_N = 10;
function exhState() {
  if (S.rn.exh && S.rn.exh.season === S.season) return S.rn.exh;
  const opps = S.teamOrder.filter((id) => id !== S.userTeamId);
  S.rn.exh = { season: S.season, sched: Array.from({ length: EXH_N }, (_, i) => ({ opp: opps[i % opps.length], home: i % 2 === 1 })), res: [], agg: {}, plan: null };
  return S.rn.exh;
}
function exhSetup(C, i) {   // 복사본에서: 캠프 특별 지도 선수에게 기회 (타자는 같은 자리 선발, 투수는 3경기에 한 번 선발)
  const ut = C.teams[C.userTeamId], f = S.rn.campFocus || {}, E = exhState().sched[i];
  const opp = C.teams[E.opp], home = E.home ? ut : opp, away = E.home ? opp : ut;
  ensureLineupValid(C, home); ensureLineupValid(C, away);
  for (const t of [home, away]) t.rotIdx = (t.rotation || []).length ? i % t.rotation.length : 0;   // 복사본이라 로테이션이 매번 처음부터라, 경기 순서대로 돌려요
  const b = C.players[f.hitCoach];
  if (b && b.team === ut.id && !b.injury && i % 2 === 0 && !(ut.lineup || []).some((s) => s.pid === b.id)) {
    const L = ut.lineup || []; let k = L.findIndex((s) => s.pos === b.pos); if (k < 0) k = L.findIndex((s) => s.pos === 'DH'); if (k < 0) k = L.length - 1;
    if (k >= 0) { b.level = 1; L[k] = { ...L[k], pid: b.id }; }
  }
  const p = C.players[f.pitchCoach];
  if (p && p.team === ut.id && !p.injury && i % 3 === 1) { p.level = 1; p.cond = 100; ut.rotation = [p.id, ...(ut.rotation || []).filter((x) => x !== p.id)]; ut.rotIdx = 0; }
  return createGame(C, home, away);
}
function exhRecord(i, C, g) {
  const X = exhState(), b = boxSummary(C, g), ut = C.userTeamId, usH = g.homeId === ut, us = usH ? b.home : b.away, them = usH ? b.away : b.home;
  const mine = (e) => (e.top ? !usH : usH);   // 그 반 이닝에 우리가 공격했나
  const sc = (e) => (e.type === 'hr' ? 6 : 0) + (e.runs || 0) * 2 + (e.inn >= 7 ? 1 : 0) + (mine(e) ? 1 : 0);
  const hl = g.log.filter((e) => ['hr', 'hit', 'bb', 'err', 'out'].includes(e.type) && (e.type === 'hr' || (e.runs || 0) >= 1)).sort((a, z) => sc(z) - sc(a)).slice(0, 3)
    .sort((a, z) => a.inn - z.inn || (a.top === z.top ? 0 : a.top ? -1 : 1)).map((e) => ({ inn: `${e.inn}회${e.top ? '초' : '말'}`, t: e.text, us: mine(e), hr: e.type === 'hr' }));
  const ace = us.pit.filter((x) => (x.so || 0) >= 5 || ((x.outs || 0) >= 15 && (x.er || 0) <= 1)).map((x) => ({ inn: '', t: `${x.name} ${Math.floor((x.outs || 0) / 3)}이닝 ${x.er || 0}실점 삼진 ${x.so || 0}개`, us: true, k: true }));
  for (const x of us.bat) { const a = (X.agg[x.pid] ||= { ab: 0, h: 0, hr: 0, rbi: 0, outs: 0, er: 0, so: 0 }); a.ab += x.ab || 0; a.h += x.h || 0; a.hr += x.hr || 0; a.rbi += x.rbi || 0; }
  for (const x of us.pit) { const a = (X.agg[x.pid] ||= { ab: 0, h: 0, hr: 0, rbi: 0, outs: 0, er: 0, so: 0 }); a.outs += x.outs || 0; a.er += x.er || 0; a.so += x.so || 0; }
  // 캠프에서 키운 선수: 오늘 기록 + 코치 한마디 (코치 눈 따라 맞게 보기도, 엉뚱하게 보기도)
  const f = S.rn.campFocus || {}, notes = [];
  for (const role of ['hitCoach', 'pitchCoach']) {
    const pid = f[role], s = staffOf(role); if (!pid || !s) continue;
    const bx = role === 'hitCoach' ? us.bat.find((x) => x.pid === pid) : us.pit.find((x) => x.pid === pid); if (!bx) continue;
    const good = role === 'hitCoach' ? (bx.h || 0) >= 2 || (bx.hr || 0) >= 1 : (bx.outs || 0) >= 9 && (bx.er || 0) <= 2;
    const bad = role === 'hitCoach' ? (bx.ab || 0) >= 3 && !(bx.h || 0) : (bx.er || 0) >= 4;
    const eye = eyeOf(s, role === 'hitCoach' ? ['contact', 'power', 'eye'] : ['velo', 'control', 'breaking']), wrong = eye < 60 && noise(s.name + pid + i) > 0.6;
    const line = role === 'hitCoach' ? `${bx.ab || 0}타수 ${bx.h || 0}안타${bx.hr ? ` 홈런 ${bx.hr}` : ''}${bx.rbi ? ` ${bx.rbi}타점` : ''}` : `${Math.floor((bx.outs || 0) / 3)}이닝 ${bx.er || 0}실점 삼진 ${bx.so || 0}`;
    const v = wrong ? (good ? -1 : 1) : good ? 1 : bad ? -1 : 0;
    notes.push({ role, ko: roleKo(role), name: s.name, grade: s.grade, verdict: v, pname: bx.name, line,
      say: v > 0 ? (role === 'hitCoach' ? `캠프 때 고친 스윙이 그대로 나왔어요. ${bx.name}, 개막 엔트리에 넣어 볼 만합니다.` : `${bx.name}, 캠프에서 잡은 제구가 살아 있어요. 선발 후보로 봐도 됩니다.`)
        : v < 0 ? (role === 'hitCoach' ? `${bx.name}${jo2(bx.name)} 아직 1군 공에 늦어요. 조금 더 다듬어야 합니다.` : `${bx.name}${jo2(bx.name)} 실전에선 공이 몰려요. 2군에서 더 던지게 하죠.`)
          : `${bx.name}, 오늘은 평범했어요. 한두 경기 더 보겠습니다.`, wrong });
  }
  const m = staffOf('manager');
  if (m) { const w = us.runs > them.runs; notes.push({ role: 'manager', ko: roleKo('manager'), name: m.name, grade: m.grade, verdict: w ? 1 : us.runs < them.runs ? -1 : 0, say: w ? '시범경기지만 이기는 게 좋죠. 선수들 감이 올라오고 있습니다.' : us.runs < them.runs ? '결과보단 내용입니다. 보고 싶은 건 다 봤어요.' : '비겼네요. 점검할 건 점검했습니다.' }); }
  X.res[i] = { i, opp: teamOf(X.sched[i].opp), home: usH, us: us.runs, them: them.runs, line: { us: us.line, them: them.line }, hl: [...hl, ...ace].slice(0, 4), notes, wp: b.wp, lp: b.lp };
  save(); return X.res[i];
}
export function exhInfo() {
  if (pre() !== 'exhib') return null;
  const X = exhState(), done = X.res.filter(Boolean), w = done.filter((g) => g.us > g.them).length, l = done.filter((g) => g.us < g.them).length;
  const f = S.rn.campFocus || {}, fn = (k) => (f[k] && S.players[f[k]] ? S.players[f[k]].name : null);
  return { n: EXH_N, next: X.res.length < EXH_N ? X.res.filter(Boolean).length : EXH_N, res: X.res, sched: X.sched.map((e) => ({ opp: teamOf(e.opp), home: e.home })), w, l, d: done.length - w - l, focus: { bat: fn('hitCoach'), pit: fn('pitchCoach') }, plan: X.plan, mgr: staffOf('manager')?.name || null };
}
export function exhSim() { const X = exhState(), i = X.res.filter(Boolean).length; if (i >= EXH_N) return null; const C = structuredClone(S), g = exhSetup(C, i); simToEnd(C, g); return exhRecord(i, C, g); }
export function exhLive() { const X = exhState(), i = X.res.filter(Boolean).length; if (i >= EXH_N) return null; LS = structuredClone(S); const g = exhSetup(LS, i); g.exhI = i; return g; }
export function exhFinishLive(g) { if (!LS || g.exhI == null) return null; if (!g.over) simToEnd(LS, g); const r = exhRecord(g.exhI, LS, g); LS = null; return r; }
// 개막 엔트리 회의: 감독이 시범경기·캠프를 보고 올릴 선수·내릴 선수를 짝지어 제안 (감독 눈 따라 흔들려요)
export function exhPlan() {
  const X = exhState(); if (X.res.filter(Boolean).length < EXH_N) return null; if (X.plan) return X.plan;
  const t = me(), m = staffOf('manager'), all = t.roster.map((id) => S.players[id]).filter(Boolean);
  const perf = (p) => { const a = X.agg[p.id]; if (!a) return 0; return p.type === 'B' ? (a.ab >= 6 ? (a.h / a.ab - 0.26) * 40 + a.hr * 1.5 : 0) : (a.outs >= 9 ? (4.5 - a.er * 27 / a.outs) * 1.2 : 0); };
  const seen = (p) => calcOvr(p) + perf(p) + (m ? (100 - eyeOf(m, ['tactics', 'develop'])) / 6 * noise(m.name + p.id + 'op') : 0);
  const moves = [];
  for (const ty of ['B', 'P']) {
    const up = all.filter((p) => p.type === ty && p.level !== 1 && !p.injury && !p.devContract).sort((a, b) => seen(b) - seen(a));
    const dn = all.filter((p) => p.type === ty && p.level === 1 && canDemote(S, t, p)).sort((a, b) => seen(a) - seen(b));
    for (let k = 0; k < 2 && up[k] && dn[k]; k++) if (seen(up[k]) - seen(dn[k]) >= 2) {
      const a = X.agg[up[k].id], why = a && (a.ab >= 6 || a.outs >= 9) ? (ty === 'B' ? `시범경기 타율 ${f3(a.h / Math.max(1, a.ab))}${a.hr ? ` 홈런 ${a.hr}` : ''}` : `시범경기 평균자책 ${f2(a.er * 27 / Math.max(1, a.outs))}`) : '감독이 보기에 지금 더 낫대요';
      moves.push({ up: up[k].id, upN: up[k].name, upG: G5(calcOvr(up[k])).replace('E', 'D'), upPos: POS_KO[up[k].pos] || up[k].pos, down: dn[k].id, downN: dn[k].name, downG: G5(calcOvr(dn[k])).replace('E', 'D'), why, keep: true });
    }
  }
  X.plan = { moves, mgr: m ? { name: m.name, grade: m.grade, eye: Math.round(eyeOf(m, ['tactics', 'develop'])) } : null }; save(); return X.plan;
}
export function exhToggle(k) { const P = exhState().plan; if (P && P.moves[k]) { P.moves[k].keep = !P.moves[k].keep; save(); } return P; }
export function exhConfirm() {
  const X = exhState(), P = exhPlan(); if (!P) return null;
  const done = [], fail = [];
  for (const mv of P.moves) { if (!mv.keep) continue; const r = entrySwap(mv.down, mv.up); (r.ok ? done : fail).push(mv); }
  const cut = P.moves.filter((x) => !x.keep).length;
  if (P.mgr && P.moves.length) addRelMgr(S, cut === 0 ? 1 : cut >= Math.ceil(P.moves.length / 2) ? -2 : 0, cut ? '개막 엔트리 제안을 일부 뺌' : '개막 엔트리 제안을 그대로 받아 줌');
  const ds = X.res.filter(Boolean), w = ds.filter((g) => g.us > g.them).length, l = ds.filter((g) => g.us < g.them).length;
  const rows = Object.entries(X.agg), nm = (id) => S.players[id]?.name, tag = (v) => v.toFixed(3).replace(/^0/, '');
  const hot = rows.filter(([, a]) => a.ab >= 12).map(([id, a]) => ({ id, avg: a.h / a.ab, a })).sort((x, y) => y.avg - x.avg);
  const pit = rows.filter(([, a]) => a.outs >= 12).map(([id, a]) => ({ id, era: (a.er * 27) / a.outs, a })).sort((x, y) => x.era - y.era);
  for (const x of hot.slice(0, 3)) { const p = S.players[x.id]; if (p) p.morale = Math.min(100, (p.morale ?? 70) + 4); }
  for (const x of pit.slice(0, 2)) { const p = S.players[x.id]; if (p) p.morale = Math.min(100, (p.morale ?? 70) + 3); }
  ensureLineupValid(S, me());
  S.rn.exhib = { games: ds.map((g) => ({ opp: g.opp, us: g.us, them: g.them })), w, l, d: ds.length - w - l, mgr: staffOf('manager')?.name || null,
    notes: { hot: hot.slice(0, 2).map((x) => ({ name: nm(x.id), line: `타율 ${tag(x.avg)} · 홈런 ${x.a.hr}` })), cold: hot.slice(-1).map((x) => ({ name: nm(x.id), line: `타율 ${tag(x.avg)}` })), ace: pit.slice(0, 1).map((x) => ({ name: nm(x.id), line: `${Math.floor(x.a.outs / 3)}이닝 평균자책 ${(x.era).toFixed(2)}` })) },
    moved: done.map((x) => ({ up: x.upN, down: x.downN })), cut };
  S.rn.pre = 'open'; save(); return S.rn.exhib;
}
export function runExhibition() { if (pre() !== 'exhib') return null; while (exhSim()); exhPlan(); return exhConfirm(); }
export function openSeason() { if (pre() !== 'open') return false; S.rn.pre = null; S.rn.weekNo = 0; try { FN.legacyDraft(S); FN.growWeek(S); } catch (e) { console.warn('fun', e); } save(); return true; }

// 스카우트 지역 파견 (프런트 스카우트팀 레벨 = 보낼 수 있는 사람 수). 보낸 지역 선수일수록 잠재력이 정확하게 보여요
export function scoutInfo() {
  ensureFront(S); const n = frontLv(me(), 'scouting');
  return { slots: n, assign: S.scout.assign.slice(0, n), pts: S.scout.pts || {}, regions: Object.entries(REGIONS).map(([k, r]) => ({ k, ko: r.ko, desc: r.desc })) };
}
export function setRegion(slot, k) { assignScout(S, slot, k); save(); }

// ── 선수 기용: 타순·수비 위치·선발 로테이션·마무리·셋업 (클럽하우스 작전판) ──
// 엔진은 우리 구단이 정한 라인업·로테이션·마무리를 그대로 써요(부상·2군으로 빠진 자리만 메워요). '감독 추천'은 엔진 자동 배치.
const gradeOf = (v) => (v >= 80 ? 'S' : v >= 70 ? 'A' : v >= 60 ? 'B' : v >= 50 ? 'C' : 'D');
const posOk = (p, pos) => pos === 'DH' || p.pos === pos || (POS_FLEX[p.pos] || []).includes(pos);
function batCard(p, pos) { const r = p.r; return { pid: p.id, name: p.name, pos: pos || p.pos, posKo: POS_KO[pos || p.pos] || pos, own: POS_KO[p.pos] || p.pos, grade: gradeOf(calcOvr(p)), hit: gradeOf((r.contact + r.eye) / 2), pow: gradeOf(r.power), spd: gradeOf(r.speed), def: pos && pos !== 'DH' ? gradeOf(fieldAt(p, pos)) : null, off: pos ? !posOk(p, pos) : false, cond: Math.round(p.cond ?? 100), avg: p.cur?.bat?.ab ? (p.cur.bat.h / p.cur.bat.ab).toFixed(3).replace(/^0/, '') : null, hr: p.cur?.bat?.hr || 0 }; }
function pitCard(p) { const r = p.r, s = p.cur?.pit; return { pid: p.id, name: p.name, pos: p.pos, grade: gradeOf(calcOvr(p)), velo: gradeOf(r.velo), ctl: gradeOf(r.control), sta: gradeOf(r.stamina), cond: Math.round(p.cond ?? 100), era: s && s.outs ? ((s.er * 27) / s.outs).toFixed(2) : null, w: s?.w || 0, sv: s?.sv || 0 }; }
export function lineupView() {
  const t = me(); ensureLineupValid(S, t);
  const P = (id) => S.players[id], inXI = new Set(t.lineup.map((s) => s.pid));
  const bats = firstTeam(S, t).filter((p) => p.type === 'B'), pits = firstTeam(S, t).filter((p) => p.type === 'P');
  const rot = new Set(t.rotation), pen = new Set([t.closer, ...(t.setup || [])].filter(Boolean));
  return {
    mine: !!S.rn.myXI, mgr: staffOf('manager')?.name || null, power: !!staffOf('manager')?.conds?.includes('power'),
    lineup: t.lineup.map((s) => batCard(P(s.pid), s.pos)),
    bench: bats.filter((p) => !inXI.has(p.id)).map((p) => ({ ...batCard(p), hurt: !available(p) })).sort((a, b) => a.hurt - b.hurt || a.grade.localeCompare(b.grade)),
    rotation: t.rotation.map((id) => pitCard(P(id))), next: t.rotIdx % Math.max(1, t.rotation.length),
    closer: t.closer ? pitCard(P(t.closer)) : null, setup: (t.setup || []).map((id) => pitCard(P(id))),
    pen: pits.filter((p) => !rot.has(p.id) && !pen.has(p.id)).map((p) => ({ ...pitCard(p), hurt: !available(p) })),
  };
}
// VS 화면: 오늘 우리 라인업·선발, 상대 선발·경계할 타자 (엔진이 오늘 경기에 실제로 쓰는 그대로)
export function vsInfo() {
  const n = nextGame(); if (!n) return null;
  const side = (tid) => {
    const t = S.teams[tid]; ensureLineupValid(S, t);
    const sp = S.players[t.rotation?.[(t.rotIdx || 0) % (t.rotation.length || 1)]];
    const order = (t.lineup || []).map((x, i) => { const c = batCard(S.players[x.pid], x.pos); return { no: i + 1, name: c.name, pos: c.posKo, grade: c.grade, avg: c.avg, ovr: calcOvr(S.players[x.pid]) }; });
    return { sp: sp ? { ...pitCard(sp), hand: (sp.throws || sp.bats) === 'L' ? '좌완' : '우완' } : null, order, top: [...order].sort((a, b) => b.ovr - a.ovr).slice(0, 3) };
  };
  return { home: n.home, us: side(S.userTeamId), them: side(n.opp.id), mine: !!S.rn.myXI, mgr: staffOf('manager')?.name || null };
}
let mgrNagWeek = -1;
function touched() {
  S.rn.myXI = true;
  const m = staffOf('manager');
  if (m && mgrNagWeek !== week()) {
    mgrNagWeek = week();
    if ((S.rn.mgrHands || 0) > (S.rn.weekNo || 0)) { addRelMgr(S, -5, '맡긴다고 해 놓고 선수 기용 간섭'); S.rn.mgrNag = '4주는 저한테 맡기신다고 하지 않으셨습니까… 이번엔 따르겠습니다. <b>(감독과 관계 -5)</b>'; }
    else if (m.conds?.includes('power')) { addRelMgr(S, -3, '선수 기용 간섭'); S.rn.mgrNag = '선수 기용은 저한테 맡기시기로 했는데… 이번엔 따르겠습니다. <b>(감독과 관계 -3)</b>'; }
    else { addRelMgr(S, -1, '구단주의 선수 기용 간섭'); if ((m.rel ?? 55) < 50) S.rn.mgrNag = '구단주님 뜻대로 하겠습니다만… 현장은 제가 제일 잘 압니다. <b>(감독과 관계 -1)</b>'; }
  }
  save();
}
export function takeMgrNag() { const n = S.rn.mgrNag; S.rn.mgrNag = null; return n || null; }
export function swapOrder(i, j) { const L = me().lineup; if (!L[i] || !L[j]) return; [L[i], L[j]] = [L[j], L[i]]; touched(); }
export function swapPos(i, j) { const L = me().lineup; if (!L[i] || !L[j]) return; const a = L[i].pos; L[i] = { ...L[i], pos: L[j].pos }; L[j] = { ...L[j], pos: a }; touched(); }
export function benchIn(i, pid) { const t = me(), L = t.lineup, p = S.players[pid]; if (!L[i] || !p || !available(p) || p.level !== 1 || L.some((s) => s.pid === pid)) return false; L[i] = { pid, pos: L[i].pos }; touched(); return true; }
export function rotSwap(i, j) { const R = me().rotation; if (R[i] == null || R[j] == null) return; [R[i], R[j]] = [R[j], R[i]]; touched(); }
// 투수 역할 바꾸기: where = 'rot:i' | 'closer' | 'setup:i' 자리에 pid 를 넣고, 원래 그 자리 투수는 pid 가 있던 자리로
export function pitchIn(where, pid) {
  const t = me(), p = S.players[pid]; if (!p || p.type !== 'P' || !available(p) || p.level !== 1) return false;
  const get = (w) => (w === 'closer' ? t.closer : w.startsWith('rot:') ? t.rotation[+w.slice(4)] : (t.setup || [])[+w.slice(6)]);
  const set = (w, id) => { if (w === 'closer') t.closer = id; else if (w.startsWith('rot:')) t.rotation[+w.slice(4)] = id; else { t.setup = t.setup || []; t.setup[+w.slice(6)] = id; } };
  const from = t.closer === pid ? 'closer' : t.rotation.includes(pid) ? `rot:${t.rotation.indexOf(pid)}` : (t.setup || []).includes(pid) ? `setup:${t.setup.indexOf(pid)}` : null;
  const old = get(where); set(where, pid); if (from) set(from, old ?? null);
  if (t.setup) t.setup = t.setup.filter(Boolean);
  touched(); return true;
}
export function autoXI() { const t = me(); autoLineup(S, t); autoPitching(S, t); S.rn.myXI = false; save(); }


// ── 1군·2군 엔트리 (KBO: 1군 28명, 투수 11·야수 13명 이상, 2군으로 내리면 열흘 뒤에 다시 올릴 수 있어요) ──
const DOWN_DAYS = 10;
const downLeft = (p) => { const d = (S.rn.down || {})[p.id]; return d == null || S.phase !== 'regular' ? 0 : Math.max(0, DOWN_DAYS - (S.day - d)); };
export function entryView() {
  const t = me(), role = (p) => ((t.lineup || []).some((s) => s.pid === p.id) ? '선발 출전' : (t.rotation || []).includes(p.id) ? '선발 로테' : t.closer === p.id ? '마무리' : (t.setup || []).includes(p.id) ? '셋업' : '');
  const card = (p) => ({ ...pcard(p), pot: TL.GX(potOvr(p)), cond: Math.round(p.cond ?? 100), hurt: !!p.injury, wait: downLeft(p), role: role(p), dev: !!p.devContract });
  const all = t.roster.map((id) => S.players[id]).filter(Boolean);
  const first = all.filter((p) => p.level === 1).map(card).sort((a, b) => b.ovr - a.ovr), fut = all.filter((p) => p.level !== 1 && !p.devContract).map(card).sort((a, b) => b.ovr - a.ovr);
  return { first, fut, max: ROSTER.FIRST_MAX, minP: ROSTER.FIRST_MIN_P, minB: ROSTER.FIRST_MIN_B, nP: first.filter((p) => p.type === 'P').length, nB: first.filter((p) => p.type === 'B').length };
}
function down(p) { const t = me(); if (!canDemote(S, t, p)) return `1군에 ${p.type === 'P' ? `투수 ${ROSTER.FIRST_MIN_P}` : `야수 ${ROSTER.FIRST_MIN_B}`}명은 있어야 해요`; p.level = 2; (S.rn.down ||= {})[p.id] = S.day; return null; }
function up(p) { const t = me(); if (p.injury) return `${p.name}은(는) 다쳐서 못 올라가요`; const w = downLeft(p); if (w) return `${p.name}은(는) 내려간 지 열흘이 안 돼서 ${w}일 뒤에 올릴 수 있어요`; if (!canPromote(S, t)) return `1군은 ${ROSTER.FIRST_MAX}명까지예요`; p.level = 1; return null; }
export function entryMove(pid) {
  const p = S.players[pid]; if (!p || p.team !== S.userTeamId) return { ok: false };
  const err = p.level === 1 ? down(p) : up(p); if (err) return { ok: false, msg: clean(err) };
  ensureLineupValid(S, me()); save(); return { ok: true, up: p.level === 1, name: p.name };
}
export function entrySwap(downPid, upPid) {
  const a = S.players[downPid], b = S.players[upPid]; if (!a || !b || a.level !== 1 || b.level === 1) return { ok: false };
  const t = me(); if (b.injury) return { ok: false, msg: clean(`${b.name}은(는) 다쳐서 못 올라가요`) };
  const w = downLeft(b); if (w) return { ok: false, msg: clean(`${b.name}은(는) 내려간 지 열흘이 안 돼서 ${w}일 뒤에 올릴 수 있어요`) };
  if (a.type !== b.type && !canDemote(S, t, a)) return { ok: false, msg: `1군에 ${a.type === 'P' ? `투수 ${ROSTER.FIRST_MIN_P}` : `야수 ${ROSTER.FIRST_MIN_B}`}명은 있어야 해요` };
  a.level = 2; (S.rn.down ||= {})[a.id] = S.day; b.level = 1;
  ensureLineupValid(S, t); save(); return { ok: true, down: a.name, up: b.name };
}
export function entryAuto() { autoAssignLevels(S, me()); S.rn.myXI = false; save(); }
// ── 오프시즌 (직접 하기): 재계약 → 드래프트 → FA 시장 → (감독·코치 선임 → 캠프 → 시범경기 → 개막) ──
// 엔진 흐름 그대로: runOffseasonStart(계약 단계) → proceedToDraft(FA 시장 개장·드래프트) → finishDraft(캠프 단계) → 캠프 때 남은 FA는 다른 구단으로.
const posKo = (p) => POS_KO[p.pos] || p.pos;
const pcard = (p) => ({ pid: p.id, name: p.name, pos: posKo(p), type: p.type, age: p.age, ovr: calcOvr(p), grade: G5(calcOvr(p)).replace('E', 'D'), salary: p.salary || 0 });
export function offStart() {
  let g = 0; while (S.phase === 'post' && g++ < 80) simDay(S);
  const t = me(); S.rn.offRoster = t.roster.map((id) => [id, S.players[id]?.name]);
  S.rn.offStaff = { ...(S.rn.staffSeen || {}), ...Object.fromEntries(Object.entries(t.staff || {}).filter(([, v]) => v).map(([k, v]) => [k, { name: v.name, grade: v.grade }])) };
  if (S.phase === 'offseason') { try { LR.seasonEnd(S, lrCtx()); } catch (e) { console.warn('lr', e); } runOffseasonStart(S); try { LR.offseasonStart(S, lrCtx()); } catch (e) { console.warn('lr', e); } }
  S.rn.pre = 'resign'; S.rn.offShown = 0; S.rn.off = { season: S.season, resigned: 0, left: [], drafted: [], signed: [], traded: [] }; S.rn.last = null; S.rn.weekNo = 0;
  save(); return true;
}
export function negoList() {
  if (S.phase !== 'contracts' || !S.nego) return [];
  return S.nego.items.filter((it) => it.status === 'pending' && S.players[it.pid]).map((it) => {
    const p = S.players[it.pid], fair = fairSalary(S, p);
    return { ...pcard(p), kind: it.kind, kindKo: { annual: '연봉 협상', stay: 'FA 자격 · 남고 싶어 해요', fa: 'FA 선언 · 시장에 나가려 해요', foreign: '외국인 재계약' }[it.kind] + (TL.wantKnown(S, p) ? ` · ${TL.WANT[TL.wantOf(p)].ko}` : ''), demand: it.demand, years: it.years || 1, fair, tries: it.tries || 0, morale: Math.round(p.morale ?? 60) };
  });
}
// 연봉(비FA)은 요구 수용·구단 기준·삭감 셋 중 하나, FA·외국인은 연봉·기간을 제안
export function negoAnnual(pid, mode) { const msg = annualOffer(S, pid, mode); if (msg) S.rn.off.resigned++; save(); return { ok: !!msg, msg: clean(msg) }; }
export function negoPeek(pid, salary, years) { try { const v = negoPreview(S, pid, 'nego', salary, years); return { score: v.score, need: v.need, counter: v.counter }; } catch { return null; } }
export function negoMulti(pid, salary, years) {
  { const it = S.nego?.items.find((x) => x.pid === pid), nm = S.players[pid]?.name;   // 꿈형·우승형·마음 떠난 의리형: 돈으로는 안 돼요
    if (it && it.rnNo && it.status === 'pending') { it.tries = (it.tries || 0) + 1; S.rn.wk = { ...(S.rn.wk || {}), [pid]: 1 };
      if (it.tries >= 2) { it.status = 'left'; S.rn.off.left.push(nm); save(); return { ok: false, left: true, msg: `${nm}: "${it.rnNo}" 결국 떠나기로 했어요.` }; }
      save(); return { ok: false, msg: `${nm}: "${it.rnNo}"` }; } }
  const r = multiOffer(S, pid, salary, years); if (r.ok) S.rn.off.resigned++; if (r.left) S.rn.off.left.push(S.players[pid]?.name);
  save(); return { ...r, msg: clean(r.msg) };
}
// 연봉 밀당: 버티기 — 에이전트가 요구를 낮추거나, 다른 구단 얘기를 꺼내거나, 선수가 서운해해요 (한 선수에 두 번까지)
export function negoHold(pid) {
  const it = S.nego?.items.find((x) => x.pid === pid), p = S.players[pid]; if (!it || it.status !== 'pending' || !p) return { ok: false, msg: '' };
  if (it.rnNo) return negoMulti(pid, it.demand, it.years || 1);
  it.holds = (it.holds || 0) + 1; const w = TL.wantOf(p), r = Math.random();
  if (it.holds > 2) { it.tries = (it.tries || 0) + 1; save(); return { ok: false, msg: `에이전트: "이제 더 기다릴 수는 없어요. 조건을 주세요."` }; }
  const down = (w === 'loyal' ? 0.62 : w === 'money' ? 0.35 : 0.48) * (it.holds > 1 ? 0.5 : 1), rival = w === 'money' ? 0.35 : 0.2;
  if (r < down) { const d = 0.04 + Math.random() * 0.05; it.demand = Math.round(it.demand * (1 - d) / 100) * 100; save(); return { ok: false, msg: `에이전트: "선수가 이 팀에 남고 싶어 해요. ${wonKo(it.demand)}까지 낮춰 볼게요."` }; }
  if (r < down + rival) { const t = Object.values(S.teams).filter((x) => x.id !== S.userTeamId).sort(() => Math.random() - 0.5)[0]; it.demand = Math.round(it.demand * 1.05 / 100) * 100; save(); return { ok: false, msg: `에이전트: "${t?.short || '다른 구단'}에서 연락이 왔어요. 요구는 ${wonKo(it.demand)}이에요."` }; }
  p.morale = Math.max(0, (p.morale ?? 60) - 6); it.tries = (it.tries || 0) + 1;
  if (it.tries >= 3) { it.status = 'left'; S.rn.off.left.push(p.name); save(); return { ok: false, left: true, msg: `${p.name}: "구단 마음을 알겠어요. 다른 팀을 알아볼게요."` }; }
  save(); return { ok: false, msg: `${p.name}: "저를 이렇게까지 재시는 줄은 몰랐어요." 서운해해요.` };
}
// ── 새 도전: 지금 구단(왕조)은 'rn_dyn' 칸에 그대로 두고, 꼴찌 구단으로 새로 시작해요 (구단주 명성은 이어 가요) ──
const DYN = 'rn_dyn', DYN_META = 'rn_dyn_meta';
export function challengeInfo() { return S?.rn?.chalGo || null; }
export function dynInfo() { try { return localStorage.getItem(DYN) ? JSON.parse(localStorage.getItem(DYN_META) || 'null') : null; } catch { return null; } }
const putRaw = (k, v) => { for (let i = 0; i <= BAK_N; i++) { try { localStorage.setItem(k, v); return true; } catch (e) { if (!bakDropOldest()) return false; } } return false; };
export function startChallenge(o) {
  const g = S?.rn?.chalGo; if (!g) return false;
  delete S.rn.chalGo; save();
  const raw = localStorage.getItem(KEY), t = me();
  if (!raw || !putRaw(DYN, raw)) return false;
  try { localStorage.setItem(DYN_META, JSON.stringify({ name: `${t.name}`, titles: g.titles, season: S.season, w: t.w, l: t.l, at: Date.now() })); } catch {}
  newGame({ ...o, diff: 'hard' }); KB.fameStart(S, g); save(); return true;
}
// 보관한 구단과 지금 구단을 바꿔요 (둘 다 남아요)
export function swapDynasty() {
  const d = (() => { try { return localStorage.getItem(DYN); } catch { return null; } })(); if (!d || !okRaw(d)) return false;
  const cur = localStorage.getItem(KEY), t = S ? me() : null, m0 = dynInfo();
  if (!putRaw(KEY, d)) return false;
  if (cur && okRaw(cur)) { putRaw(DYN, cur); try { const o = okRaw(cur), ct = o.teams[o.userTeamId]; localStorage.setItem(DYN_META, JSON.stringify({ name: ct.name, titles: ((o.rn.lr || {}).titles || []).length, season: o.season, w: ct.w, l: ct.l, at: Date.now() })); } catch {} }
  else { localStorage.removeItem(DYN); localStorage.removeItem(DYN_META); }
  load(); save(); return m0 || true;
}
export function negoRelease(pid) { releaseNego(S, pid); S.rn.off.left.push(S.players[pid]?.name); save(); }
export function toDraft() {
  if (S.phase !== 'contracts') return false;
  for (const it of S.nego?.items || []) if (it.status === 'pending') { if (it.kind === 'annual' || it.kind === 'stay') S.rn.off.resigned++; else S.rn.off.left.push(S.players[it.pid]?.name); }
  { const pre = TL.tuneClass(S, prepDraftClass(S)); TL.abroadLeave(S, pre); }   // 드래프트 후보: S급은 한 해 0~2명, 해외 직행 S급은 빠져요
  proceedToDraft(S); try { LR.dreamAbroad(S); } catch (e) {} advanceDraftToUser(S); S.rn.pre = 'draft'; save(); return true;
}
function endDraft() { if (S.draft) finishDraft(S); S.rn.pre = 'fa'; faOpen(); }
// 드래프트로 뽑은 선수가 진짜 S급(그해 몇 명 없는 원석)이고, 우리 스카우트가 알아볼 만큼 봤으면 금빛 계약 장면
export function draftGold(pid) { const p = S.players[pid]; if (!p || !p.rnS) return false; const e = potentialEstimate(p, scoutLevelOf(S, p)); const g = e.hi >= 85 && e.acc >= 0.5; if (g) { TL.addEdition(S, p, 'gold'); save(); } return g; }
export function draftView() {
  const d = S.draft; if (!d) return null;
  if (!d.oFix) { fixOrigins(Object.fromEntries(d.pool.map((id) => [id, S.players[id]]).filter(([, p]) => p && p.amateur !== false))); d.oFix = 1; }   // 예전 저장: 나이와 학교가 안 맞던 후보
  const uid = S.userTeamId, onUs = draftOnClock(S) === uid;
  const cand = d.pool.map((id) => S.players[id]).filter(Boolean).map((p) => {
    const e = potentialEstimate(p, scoutLevelOf(S, p)), mid = (e.lo + e.hi) / 2;
    return { ...pcard(p), gem: !!p.scoutPick, watched: !!p.watched, origin: p.origin || '', lo: TL.GX(e.lo), hi: TL.GX(e.hi), acc: e.acc, mid, fog: e.acc < 0.42, arch: p.archKo || '' };
  }).sort((a, b) => b.mid - a.mid);
  const picks = d.picks.filter((x) => x.team !== uid).slice(-4).map((x) => ({ ...x, team: teamOf(x.team), pos: x.pid && S.players[x.pid] ? posKo(S.players[x.pid]) : '' }));
  const pr = d.priority > 0;
  return { round: pr ? 0 : d.round, rounds: DRAFT_ROUNDS, pick: pr ? 1 : d.pickIdx + 1, onUs, order: d.order.map((id) => teamOf(id)), idx: d.pickIdx, cand, picks, mine: d.picks.filter((x) => x.team === uid).map((x) => x.name) };
}
// ── 오프시즌 회의: 드래프트 지명 회의 · FA 영입 회의 ──
// 팀장·감독·2군 감독(드래프트), 감독·타격코치·투수코치(FA)가 한 명씩 꼽아요. 보는 눈(능력)이 낮으면 엉뚱한 선수를 꼽기도 해요.
// 결정은 구단주. 감독이 꼽은 선수를 뽑으면 감독이 좋아하고, 회의에서 아무도 안 꼽은(FA는 감독이 말린) 선수를 밀어붙이면 서운해해요.
const PGRP = (p) => (p.type === 'P' ? (p.pos === 'SP' ? 'SP' : 'RP') : p.pos === 'C' ? 'C' : ['LF', 'CF', 'RF'].includes(p.pos) ? 'OF' : 'IF');
const PG_KO = { SP: '선발 투수', RP: '불펜 투수', C: '포수', IF: '내야수', OF: '외야수' }, PG_N = { SP: 5, RP: 6, C: 1, IF: 4, OF: 3 };
export function teamNeeds() {
  const by = {}; for (const id of me().roster) { const p = S.players[id]; if (p) (by[PGRP(p)] = by[PGRP(p)] || []).push(calcOvr(p)); }
  return Object.keys(PG_N).map((k) => { const a = (by[k] || []).sort((x, y) => y - x).slice(0, PG_N[k]); while (a.length < PG_N[k]) a.push(40); return { k, ko: PG_KO[k], avg: Math.round(a.reduce((s, v) => s + v, 0) / a.length) }; }).sort((a, b) => a.avg - b.avg);
}
const who = (role) => { const s = staffOf(role); return s ? { role, ko: roleKo(role), name: s.name, grade: s.grade, s } : { role, ko: roleKo(role), empty: true }; };
const pnm = (p, fog) => (fog ? `${p.origin || ''} ${posKo(p)}`.trim() : p.name);
export function draftMeet() {
  const v = draftView(); if (!v || !v.onUs) return null;
  const need = teamNeeds(), nk = need[0].k, C = v.cand.slice(0, 12), out = [];
  const best = (fn) => C.reduce((m, c) => { const e = fn(S.players[c.pid], c); return !m || e > m.e ? { c, e } : m; }, null);
  const hs = who('headScout');
  if (!hs.empty) {
    const b = best((p, c) => { const ks = /대$|대학/.test(p.origin || '') ? ['college'] : ['highschool']; const eye = eyeOf(hs.s, [...ks, p.type === 'P' ? 'pitcherEye' : 'batterEye']); return potOvr(p) + (100 - eye) / 4.2 * noise(hs.name + c.pid); });
    out.push({ ...hs, s: 0, pid: b.c.pid, pname: pnm(b.c, b.c.fog), pos: b.c.pos, verdict: 1, say: `"크면 ${gradeOf(b.e)}까지 봅니다.${b.c.fog ? ' 아직 잘 못 본 선수라 모험이긴 해요.' : ''}"` });
  } else out.push({ ...hs, verdict: 0, say: '자리가 비어 있어서 잠재력을 본 사람이 없어요.' });
  const mg = who('manager');
  if (!mg.empty) {
    const T = tacStyle(), b = best((p, c) => { const eye = eyeOf(mg.s, ['tactics', 'develop']); return calcOvr(p) + (100 - eye) / 9 * noise(mg.name + c.pid) + (PGRP(p) === nk ? 5 : 0) + (T?.style === 'youth' ? (potOvr(p) - calcOvr(p)) / 4 : 0); });
    const p = S.players[b.c.pid];
    out.push({ ...mg, s: 0, pid: b.c.pid, pname: pnm(b.c, b.c.fog), pos: b.c.pos, verdict: 1, say: PGRP(p) === nk ? `"우리 팀은 ${need[0].ko}가 제일 급합니다. 이 선수로 가시죠."` : '"당장 1군에서 써 볼 만한 건 이 선수입니다."' });
  } else out.push({ ...mg, verdict: 0, say: '감독 자리가 비어 있어요.' });
  const fm = who('futuresMgr');
  if (!fm.empty) {
    const b = best((p, c) => { const eye = eyeOf(fm.s, ['develop']); return (p.age <= 21 ? 4 : 0) + potOvr(p) - calcOvr(p) * 0.3 + (100 - eye) / 4.6 * noise(fm.name + c.pid); });
    out.push({ ...fm, s: 0, pid: b.c.pid, pname: pnm(b.c, b.c.fog), pos: b.c.pos, verdict: 1, say: '"몸이 좋습니다. 제가 2군에서 크게 키우겠습니다."' });
  } else out.push({ ...fm, verdict: 0, say: '2군 감독 자리가 비어 있어요.' });
  return { round: v.round, pick: v.pick, need: need.slice(0, 2).map((n) => n.ko), ops: out };
}
function meetReact(M, pid, what, against = null) {
  const mg = M?.ops.find((o) => o.role === 'manager' && !o.empty); if (!mg) return null;
  if (mg.pid === pid) { addRelMgr(S, 0.5, `${what}에서 감독 추천을 따름`); return { d: 1, line: `${mg.name} 감독: "좋습니다. 잘 써 보겠습니다."` }; }
  if (against && against.pid === pid) { addRelMgr(S, -2, `${what}에서 감독이 말린 선수를 데려옴`); return { d: -2, line: `${mg.name} 감독: "말씀드렸는데… 그 돈이면 다른 자리를 채웠어야 합니다."` }; }
  const o = M.ops.find((x) => !x.empty && x.pid === pid);
  if (o) return { d: 0, line: `${mg.name} 감독: "${o.ko} 말대로 가셨군요. 알겠습니다."` };
  if (what === '드래프트') { addRelMgr(S, -1, '드래프트에서 회의 추천과 다르게 뽑음'); return { d: -1, line: `${mg.name} 감독: "회의에서 아무도 안 꼽은 선수인데… 구단주님 뜻이니 따르겠습니다."` }; }
  return { d: 0, line: '' };
}
export function faMeet() {
  if (S.rn.pre !== 'fa') return null;
  const L = faPool(); if (!L.length) return null;
  const need = teamNeeds(), nk = need[0].k, strong = need[need.length - 1].k, cash = Math.round(me().cash), out = [];
  const askOf = (p) => p.askSalary || fairSalary(S, p);
  const card = (p) => ({ pid: p.id, pname: p.name, pos: posKo(p), age: p.age, grade: G5(calcOvr(p)).replace('E', 'D'), ask: askOf(p), years: p.askYears || 1 });
  const best = (pool, fn) => pool.reduce((m, p) => { const e = fn(p); return !m || e > m.e ? { p, e } : m; }, null);
  const mg = who('manager');
  let against = null;
  if (mg.empty) out.push({ ...mg, verdict: 0, say: '감독 자리가 비어 있어서 누구를 데려올지 말해 줄 사람이 없어요.' });
  else {
    const eye = eyeOf(mg.s, ['tactics', 'develop']), est = (p) => calcOvr(p) + (100 - eye) / 6 * noise(mg.name + p.id);
    const b = best(L, (p) => est(p) + (PGRP(p) === nk ? 6 : PGRP(p) === strong ? -5 : 0) - (askOf(p) > cash * 0.5 ? 4 : 0) - (p.age >= 34 ? 3 : 0));
    out.push({ ...mg, s: 0, ...card(b.p), verdict: 1, say: PGRP(b.p) === nk ? `"${need[0].ko}가 제일 약합니다. 꼭 잡아 주십시오."` : '"지금 시장에서 바로 도움 될 선수입니다."' });
    const top = L.filter((p) => p.id !== b.p.id).sort((a, c) => calcOvr(c) - calcOvr(a)).slice(0, 6);
    const a = top.find((p) => PGRP(p) === strong) || top.find((p) => p.age >= 33 && askOf(p) > cash * 0.25);
    if (a) against = { ...card(a), say: PGRP(a) === strong ? `"${eun(a.name)} 안 됩니다. ${PG_KO[strong]}는 지금으로 충분해요. 그 돈이면 ${need[0].ko}를 채우죠."` : `"${eun(a.name)} 나이가 걸립니다. 몸값만큼 못 해 줄 겁니다."` };
  }
  for (const [role, type, ks] of [['hitCoach', 'B', ['contact', 'power', 'eye']], ['pitchCoach', 'P', ['velo', 'control', 'breaking']]]) {
    const c = who(role), pool = L.filter((p) => p.type === type);
    if (c.empty) { out.push({ ...c, verdict: 0, say: `${c.ko} 자리가 비어 있어요.` }); continue; }
    if (!pool.length) { out.push({ ...c, verdict: 0, say: `"시장에 쓸 만한 ${type === 'P' ? '투수' : '타자'}가 안 보입니다."` }); continue; }
    const eye = eyeOf(c.s, ks), b = best(pool, (p) => calcOvr(p) + (100 - eye) / 5 * noise(c.name + p.id) - (p.age >= 33 ? 2 : 0));
    out.push({ ...c, s: 0, ...card(b.p), verdict: 1, say: type === 'P' ? '"공 자체가 좋습니다. 제가 다듬으면 더 좋아져요."' : '"방망이가 좋습니다. 우리 타선에 딱 맞아요."' });
  }
  return { need: need.slice(0, 2).map((n) => n.ko), cash, ops: out, against };
}
export function draftMine(pid) {
  if (!S.draft || draftOnClock(S) !== S.userTeamId) return null;
  const M = draftMeet(), react = meetReact(M, pid, '드래프트');
  const p = S.players[pid]; draftPick(S, pid); if (p) S.rn.off.drafted.push(p.name);
  const st = advanceDraftToUser(S); if (st === 'done' || !S.draft) endDraft();
  save(); return { name: p?.name, done: S.rn.pre !== 'draft', react };
}
export function draftAuto() {
  let g = 0;
  while (S.draft && g++ < 60) { const st = advanceDraftToUser(S); if (st !== 'user') break; const pid = aiDraftChoice(S, S.userTeamId), p = pid ? S.players[pid] : null; draftPick(S, pid); if (p) S.rn.off.drafted.push(p.name); }
  endDraft(); save(); return S.rn.off.drafted.slice();
}
const faPool = () => (S.faPool || []).map((id) => S.players[id]).filter((p) => p && !p.team && p.market === 'fa');
const bidsOf = (p) => (p.faBids || []).filter((b) => S.teams[b.team]).sort((a, b) => b.sal - a.sal);
export function faList() {
  const L = faPool().sort((a, b) => calcOvr(b) - calcOvr(a));
  return L.map((p, i) => { const b = bidsOf(p); return { ...pcard(p), ask: p.askSalary || fairSalary(S, p), years: p.askYears || 1, prev: p.prevTeam && S.teams[p.prevTeam] ? teamOf(p.prevTeam) : null, mine: p.prevTeam === S.userTeamId, tries: p.faTries || 0, fg: p.faGrade || '', big: i < 3 || calcOvr(p) >= 72, bids: b.map((x) => ({ team: teamOf(x.team), sal: x.sal, yrs: x.yrs })), top: b[0] ? b[0].sal : 0 }; });
}
// ── FA 시장 경쟁: 다른 구단도 입찰하고 데려가요. 우리가 제안할 때·다른 선수로 넘어갈 때마다 시장 시간이 흘러요 ──
function faNews(o) { S.rn.faNews = [...(S.rn.faNews || []), { t: S.rn.faT || 0, ...o }].slice(-14); }
function faOpen() {
  S.rn.faT = 0; S.rn.faNews = [];
  const L = faPool().sort((a, b) => calcOvr(b) - calcOvr(a)), big = L.slice(0, 3);
  faNews({ kind: 'open', n: L.length, names: big.map((p) => `${p.name}(${G5(calcOvr(p)).replace('E', 'D')}·${posKo(p)})`) });
}
const aiTeams = () => S.teamOrder.filter((id) => id !== S.userTeamId);
function aiSign(p, tid, b) {
  S.faPool = S.faPool.filter((x) => x !== p.id); p.team = tid; p.market = null; p.salary = b ? b.sal : (p.askSalary || p.salary); p.contract = { years: b ? b.yrs : (p.askYears || 1), type: 'fa' }; p.faBids = [];
  S.teams[tid].roster.push(p.id); assignNumber(S, S.teams[tid], p);
  faNews({ kind: 'sign', team: tid, name: p.name, grade: G5(calcOvr(p)).replace('E', 'D'), pos: posKo(p), sal: p.salary, yrs: p.contract.years });
}
export function faTick(n = 1) {
  if (S.rn.pre !== 'fa') return;
  if (!S.rn.faNews) faOpen();
  for (let k = 0; k < n; k++) {
    S.rn.faT = (S.rn.faT || 0) + 1;
    const L = faPool().sort((a, b) => calcOvr(b) - calcOvr(a)).slice(0, 10);
    // 입찰한 지 두 번 넘게 지난 선수는 가장 높게 부른 구단으로 가요 (가끔은 더 기다려요)
    for (const p of L) { const b = bidsOf(p)[0]; if (b && S.rn.faT - b.t >= 2 && Math.random() < 0.55) { aiSign(p, b.team, b); break; } }
    // 새 입찰: 위쪽 선수일수록 먼저 관심을 받아요
    const pool = faPool().sort((a, b) => calcOvr(b) - calcOvr(a)).slice(0, 8);
    const p = pool[Math.min(pool.length - 1, Math.floor(Math.random() ** 1.6 * pool.length))];
    if (p && Math.random() < 0.8) {
      const have = new Set(bidsOf(p).map((b) => b.team)), cand = aiTeams().filter((id) => !have.has(id));
      if (cand.length) {
        const tid = cand[Math.floor(Math.random() * cand.length)], ask = p.askSalary || fairSalary(S, p), top = bidsOf(p)[0];
        const sal = Math.round(Math.max(ask * (0.92 + Math.random() * 0.16), top ? top.sal * 1.04 : 0) / 100) * 100, yrs = Math.max(1, (p.askYears || 1) + (Math.random() < 0.3 ? 1 : 0));
        p.faBids = [...(p.faBids || []), { team: tid, sal, yrs, t: S.rn.faT }];
        faNews({ kind: 'bid', team: tid, name: p.name, grade: G5(calcOvr(p)).replace('E', 'D'), pos: posKo(p), sal, yrs, raise: !!top });
      }
    }
  }
  save();
}
export function faBoard() {
  if (S.rn.pre === 'fa' && !S.rn.faNews) { faOpen(); save(); }
  return { news: (S.rn.faNews || []).slice(-6).reverse().map((n) => ({ ...n, team: n.team ? teamOf(n.team) : null })), list: faList() };
}
export function faPeek(pid, salary, years) { try { const v = negoPreview(S, pid, 'fa', salary, years, { heart: me().faHeart || 0 }); return { score: v.score, need: v.need, counter: v.counter, left: v.left }; } catch { return null; } }
export function faSign(pid, salary, years) {
  const p0 = S.players[pid], top = p0 ? bidsOf(p0)[0] : null;
  if (top && salary < top.sal) { faTick(1); return { ok: false, beat: top.sal, msg: `${teamOf(top.team).name}가 연 ${wonKo(top.sal)} · ${top.yrs}년을 불렀대요. 그보다 많이 불러야 마음이 움직여요.` }; }
  const M = faMeet(), p = S.players[pid], t = me(), r = faMarketOffer(S, pid, salary, years, { heart: me().faHeart || 0 });
  if (r.ok) { const re = meetReact(M, pid, 'FA 영입', M?.against); if (re?.line) { r.msg = `${r.msg} ${re.line}`; r.react = re; } }
  if (r.ok) { const beat = bidsOf(p).map((b) => teamOf(b.team).short); S.faPool = S.faPool.filter((x) => x !== pid); p.team = t.id; p.market = null; p.level = 2; p.faBids = []; t.roster.push(pid); assignNumber(S, t, p); S.rn.off.signed.push(p.name); S.rn.via = S.rn.via || {}; S.rn.via[pid] = { how: 'fa', s: S.season, from: (p.history || []).slice(-1)[0]?.ts || '' }; faNews({ kind: 'mine', name: p.name, grade: G5(calcOvr(p)).replace('E', 'D'), pos: posKo(p), sal: p.salary, yrs: years, beat }); }
  else if (r.gone) {
    const b = bidsOf(p)[0], ai = aiTeams(), tid = b ? b.team : ai[Math.floor(Math.random() * ai.length)];
    aiSign(p, tid, b); r.msg += ` ${S.teams[tid].short || S.teams[tid].name}로 갔어요.`;
  }
  faTick(1);
  save(); return { ...r, msg: clean(r.msg) };
}
export function faDone() {
  if (S.draft) endDraft();
  S.rn.pre = 'hire'; S.rn.myXI = false; S.mgrMarket = managerCandidates(S); genStaffMarket(S);
  for (const [id, n] of S.rn.offRoster || []) if (!me().roster.includes(id) && n && !S.rn.off.left.includes(n) && !S.rn.off.traded.includes(n)) S.rn.off.left.push(n);
  S.rn.off.left = [...new Set(S.rn.off.left.filter(Boolean))].slice(0, 10);
  save(); return S.rn.off;
}
// 트레이드: 다른 구단 단장 전화 (시즌 앞쪽 70%와 오프시즌에만)
const tcard = (id, team) => { const p = S.players[id]; return p ? { ...pcard(p), val: Math.round(playerValue(p, team)), key: keyAb(p) } : null; };
export function tradeCall(opts = {}) {
  if (!tradeOpen(S)) return { closed: true };
  if (opts.keep && S.rn.trade) { const o = S.rn.trade, other = S.teams[o.otherId]; return { team: teamOf(o.otherId), give: o.give.map((id) => tcard(id, me())), get: o.get.map((id) => tcard(id, other)), cash: o.cash || 0, call: S.rn.callNow || null }; }   // 회의 보고 돌아올 때: 같은 제안 그대로
  const o = freshOffer(opts.avoid); if (!o) return null;
  const c = addCall(o); S.rn.trade = o; S.rn.callNow = c.id; save();
  const other = S.teams[o.otherId];
  return { team: teamOf(o.otherId), give: o.give.map((id) => tcard(id, me())), get: o.get.map((id) => tcard(id, other)), cash: o.cash || 0, call: c.id };
}
// 새 트레이드 제안: '다른 제안'이면 방금 구단은 빼고 다른 구단에서 (같은 제안이 다시 뜨지 않게)
function freshOffer(avoid) {
  const ai = S.teamOrder.filter((id) => id !== S.userTeamId && id !== avoid);
  for (let i = 0; i < 8; i++) {
    const o = aiTradeOffer(S, { otherId: ai[Math.floor(Math.random() * ai.length)] }); if (!o) continue;
    if (S.rn.trade && o.otherId === S.rn.trade.otherId && o.get.join() === S.rn.trade.get.join()) continue;
    const ev = evaluateTrade(S, o.otherId, o.give, o.get, o.cash || 0); if (ev && ev.ok === false) continue;
    return o;
  }
  return null;
}
// ── 휴대폰 통화 목록: 다른 구단 단장 전화(트레이드)·스폰서 회사 제안 문자. 처리한 건 상태가 남아요 ──
//   S.rn.calls = [{ id, w(주), s(시즌), kind:'trade'|'sponsor', o(트레이드 제안) | sp(스폰서 제안 id), st:'new'|'ok'|'no'|'missed'|'seen' }]
function addCall(o) {
  const c = { id: 'c' + Date.now().toString(36) + Math.floor(Math.random() * 999), w: weekAbs(S), s: S.season, kind: 'trade', o, st: 'new' };
  S.rn.calls = [c, ...(S.rn.calls || [])].slice(0, 16); return c;
}
const callOf = (id) => (S.rn.calls || []).find((c) => c.id === id);
function setCall(id, st) { const c = callOf(id); if (c && c.st === 'new') c.st = st; }
// 한 주에 한 번쯤 전화가 와요 (경기 주가 지날 때) · 스폰서 새 제안은 문자로
function ringCalls() {
  const L = (S.rn.calls = S.rn.calls || []), now = weekAbs(S);
  if (tradeOpen(S) && !L.some((c) => c.kind === 'trade' && c.st === 'new' && c.w === now) && Math.random() < 0.6) { const o = freshOffer(); if (o) addCall(o); }
  const seen = new Set(L.filter((c) => c.kind === 'sponsor').map((c) => c.sp)), sp = me().sponsors || {};
  for (const o of S.sponsorOffers || []) if (!seen.has(o.id) && !sp[o.slot]) L.unshift({ id: 'c' + o.id, w: now, s: S.season, kind: 'sponsor', sp: o.id, name: o.name, slot: o.slot, per: o.perSeason, st: 'new' });
  S.rn.calls = L.slice(0, 16);
}
export function phoneList() {
  const now = weekAbs(S), t = me(), sp = t.sponsors || {};
  if (!(S.rn.calls || []).some((c) => c.kind === 'trade') && tradeOpen(S)) { const o = freshOffer(); if (o) addCall(o); }   // 처음 휴대폰을 열면 한 통은 와 있어요
  ringCalls();
  for (const c of S.rn.calls) {
    if (c.kind === 'trade' && c.st === 'new') {
      const o = c.o, other = S.teams[o.otherId], okP = o.give.every((id) => S.players[id]?.team === t.id) && o.get.every((id) => S.players[id]?.team === o.otherId);
      if (!okP || !other || now - c.w >= 2 || !tradeOpen(S)) c.st = 'missed';
    }
    if (c.kind === 'sponsor') {
      const live = (S.sponsorOffers || []).some((o) => o.id === c.sp), mine = Object.values(sp).some((d) => d && d.name === c.name && d.slot === c.slot);
      if (mine) c.st = 'ok'; else if (!live && c.st !== 'ok') c.st = 'missed';
    }
  }
  save();
  const ago = (w) => (now - w <= 0 ? '이번 주' : `${now - w}주 전`), nm = (id) => S.players[id]?.name || '떠난 선수';
  const rank = (c) => (c.st === 'new' ? 0 : 2) + (c.kind === 'trade' ? 0 : 1);
  const tr = S.rn.calls.filter((c) => c.kind === 'trade'), sp2 = S.rn.calls.filter((c) => c.kind === 'sponsor').slice(0, 3);   // 문자(스폰서 제안)는 최근 3통만
  return [...tr, ...sp2].sort((a, b) => rank(a) - rank(b) || b.w - a.w).slice(0, 8).map((c) => c.kind === 'trade'
    ? { id: c.id, kind: 'trade', ico: 'call', team: teamOf(c.o.otherId), who: `${S.teams[c.o.otherId]?.short || S.teams[c.o.otherId]?.name || '다른 구단'} 단장`, line: `${c.o.give.map(nm).join('·')} ↔ ${c.o.get.map(nm).join('·')}`, st: c.st,
      stKo: { new: '새 전화', ok: '통화 완료 · 트레이드', no: '통화 완료 · 거절', missed: '부재중' }[c.st], when: ago(c.w) }
    : { id: c.id, kind: 'sponsor', ico: 'text', who: c.name, line: `${SP_SHORT[c.slot] || '스폰서'} 제안 · 연 ${wonKo(c.per)}`, st: c.st,
      stKo: { new: '새 문자', seen: '읽음', ok: '계약 완료', missed: '지나감', no: '읽음' }[c.st], when: ago(c.w) });
}
export const phoneNew = () => (S.rn.calls || []).filter((c) => c.st === 'new').length;
// 통화 목록에서 전화 하나를 골라요: 트레이드는 그 제안을 다시 띄우고, 문자는 '읽음'
export function callOpen(id) {
  const c = callOf(id); if (!c) return null;
  if (c.kind === 'sponsor') { if (c.st === 'new') c.st = 'seen'; save(); return { kind: 'sponsor' }; }
  if (c.st !== 'new') return { kind: 'trade', done: c.st };
  S.rn.trade = c.o; S.rn.callNow = c.id; save();
  const r = tradeCall({ keep: 1 }); return r && !r.closed ? { kind: 'trade', ...r } : null;
}
export function tradeAccept() {
  const o = S.rn.trade; if (!o) return null;
  const names = o.give.map((id) => S.players[id]?.name), got = o.get.map((id) => S.players[id]?.name);
  const r = executeTrade(S, o.otherId, o.give, o.get, o.cash || 0); S.rn.trade = null;
  if (r && r.ok === false) { setCall(S.rn.callNow, 'missed'); save(); return { ok: false, msg: clean(r.msg || '트레이드가 안 됐어요') }; }
  setCall(S.rn.callNow, 'ok');
  for (const id of o.get) { S.rn.via = S.rn.via || {}; S.rn.via[id] = { how: 'trade', s: S.season, from: S.teams[o.otherId]?.short || '' }; }
  if (S.rn.off) S.rn.off.traded.push(...names.filter(Boolean));
  ensureLineupValid(S, me()); save();
  return { ok: true, gave: names, got };
}
export function tradeDecline() { setCall(S.rn.callNow, 'no'); S.rn.trade = null; save(); }
export const offInfo = () => S.rn.off || null;
// 구단 정원(등록 65명): 꽉 차면 드래프트·FA를 못 해요 → 정리할 선수(나이 많고 앞으로 클 여지가 적은 순)
export const roomLeft = () => ROSTER.TOTAL_MAX - regCount(S, me());
export function releaseList(n = 8) {
  const keep = (p) => calcOvr(p) * 0.6 + potOvr(p) * 0.4 - Math.max(0, p.age - 30) * 2;
  const lineup = new Set([...(me().lineup || []).map((s) => s.pid), ...(me().rotation || []), me().closer, ...(me().setup || [])]);
  return me().roster.map((id) => S.players[id]).filter((p) => p && !p.devContract && !lineup.has(p.id)).sort((a, b) => keep(a) - keep(b)).slice(0, n).map((p) => ({ ...pcard(p), lvl: p.level === 1 ? '1군' : '2군', pot: TL.GX(potOvr(p)) }));
}
// ── 방출 (시즌 중에도) — 확인 종이 → 웨이버 공시 일주일 → 다른 구단이 데려가면 그 구단이 연봉, 아무도 안 데려가면 우리가 남은 연봉을 다 줘요 ──
const inSeason = () => S.phase === 'regular' || S.phase === 'post';
function owedOf(p) {
  const sal = p.salary || 0, yrs = Math.max(1, p.contract?.years ?? 1), tot = Math.max(1, weeksInSeason(S));
  const now = inSeason() ? Math.max(0, tot - week()) / tot : S.rn.off ? 0 : 1;   // 시즌 전엔 올해 연봉 다, 오프시즌엔 올해 몫 없음
  return Math.round((sal * now + sal * (yrs - 1)) / 100) * 100;
}
function claimChance(p) {
  const o = calcOvr(p), sal = p.salary || 0;
  return Math.max(0.03, Math.min(0.85, (o - 50) / 35 + (p.age <= 27 ? 0.1 : 0) - (sal >= 30000 ? 0.15 : 0) - (p.injury ? 0.2 : 0)));
}
export function releaseInfo(pid) {
  const p = S.players[pid], t = me(); if (!p || p.team !== t.id) return null;
  const mg = staffOf('manager'), key = new Set([...(t.lineup || []).map((x) => x.pid), ...(t.rotation || []), t.closer, ...(t.setup || [])]);
  const o = calcOvr(p), rank = t.roster.map((id) => S.players[id]).filter((q) => q && q.type === p.type).map(calcOvr).filter((v) => v > o).length;
  const young = p.age <= 24 && potOvr(p) - o >= 10;
  const v = key.has(p.id) ? -1 : young ? -1 : rank < 8 ? 0 : 1;
  const say = key.has(p.id) ? '주전으로 쓰는 선수예요. 지금 내보내면 자리가 비어요. 저는 반대입니다.'
    : young ? '아직 한참 클 선수예요. 몇 년 뒤가 아까워요. 저는 반대입니다.'
    : v === 0 ? '쓸 만한 선수인데요… 구단주님 뜻이 그렇다면 따르겠습니다.' : '정리해도 괜찮습니다. 자리가 나면 다른 선수에게 기회를 줄게요.';
  const cap = t.captain === p.id, vet = !cap && p.age >= 31 && (p.service || 0) >= 8;
  const locker = cap ? { v: -2, t: '주장을 내보내면 라커룸이 크게 흔들려요. 선수단 기분이 한동안 떨어져요.' } : vet ? { v: -1, t: '오래 뛴 고참이라 동료들이 서운해해요. 선수단 기분이 조금 떨어져요.' } : { v: 0, t: '라커룸에 큰 영향은 없어요.' };
  const c = claimChance(p);
  return { ...pcard(p), lvl: p.level === 1 ? '1군' : '2군', years: Math.max(1, p.contract?.years ?? 1), owed: owedOf(p), mgr: mg ? { name: mg.name, v, say } : { name: null, v, say: '감독 자리가 비어 수석코치가 대신 말해요. ' + say },
    locker, claim: c >= 0.5 ? '데려갈 구단이 있을 것 같아요' : c >= 0.2 ? '데려갈 구단이 있을지도 몰라요' : '데려갈 구단은 거의 없을 것 같아요', season: inSeason(), roomAfter: roomLeft() + 1 };
}
export function releaseStart(pid) {
  const I = releaseInfo(pid); if (!I) return { ok: false, msg: '우리 선수가 아니에요.' };
  const t = me(), p = S.players[pid];
  t.roster = t.roster.filter((x) => x !== pid); if (t.captain === pid) t.captain = null;
  p.team = null; p.level = 2; p.waiver = { from: t.id, owed: I.owed, w: week(), s: S.season };
  (S.rn.waivers ||= []).push(pid);
  if (I.mgr.v < 0 && staffOf('manager')) addRelMgr(S, -1, `${p.name} 방출`);
  if (I.locker.v) t.roster.forEach((id) => { const q = S.players[id]; if (q) addMoodEvent(q, `${p.name} 방출`, I.locker.v * 4, 3); });
  ensureLineupValid(S, t);
  let r = null; if (!inSeason()) r = waiverResolve(pid);
  save(); return { ok: true, name: p.name, owed: I.owed, now: r, foreign: !!p.foreign };
}
function waiverResolve(pid) {
  const p = S.players[pid]; S.rn.waivers = (S.rn.waivers || []).filter((x) => x !== pid); if (!p || !p.waiver) return null;
  const t = me(), owed = p.waiver.owed;
  const cands = Object.values(S.teams).filter((x) => x.id !== t.id && regCount(S, x) < ROSTER.TOTAL_MAX);
  if (cands.length && Math.random() < claimChance(p)) {
    const to = cands[Math.floor(Math.random() * cands.length)];
    delete p.waiver; p.team = to.id; p.level = 2; to.roster.push(p.id); assignNumber(S, to, p);
    const r = { name: p.name, to: to.short || to.name, paid: 0 }; (S.rn.waiverLog ||= []).push({ ...r, s: S.season, w: week() });
    addNews(S, `📋 웨이버: ${to.name}이(가) 우리 구단에서 방출된 ${p.name}을(를) 데려갔어요. 남은 연봉은 그 구단이 내요.`);
    return r;
  }
  t.cash = Math.round(t.cash - owed); t.ledger = t.ledger || {}; t.ledger.expense = (t.ledger.expense || 0) + owed; t.ledger.release = (t.ledger.release || 0) + owed;
  delete S.players[pid];
  const r = { name: p.name, to: null, paid: owed }; (S.rn.waiverLog ||= []).push({ ...r, s: S.season, w: week() });
  addNews(S, `📋 웨이버: ${p.name}을(를) 데려간 구단이 없어 방출이 끝났어요. 남은 연봉을 다 냈어요.`);
  return r;
}
export function waiverTick() { const out = []; for (const pid of [...(S.rn.waivers || [])]) { const p = S.players[pid]; if (!p?.waiver || !inSeason() || week() >= p.waiver.w || p.waiver.s !== S.season) { const r = waiverResolve(pid); if (r) out.push(r); } } if (out.length) save(); return out; }
export const waiverList = () => (S.rn.waivers || []).map((id) => S.players[id]).filter(Boolean).map((p) => ({ pid: p.id, name: p.name, owed: p.waiver?.owed || 0 }));
// 고치기 전 '오늘 면담' 계약금 보상: 예전 저장 한 번만 (새 게임은 해당 없음). 그때 계약금은 기록이 없어서, 구단주님이 계약한 사람 수를 말해 주면
// 그 면담이 받을 수 있던 가장 큰 계약금(1억)씩 돌려드려요
export const ivCompPending = () => !!(S && S.rn.ivComp && S.rn.ivComp.pending);
export function ivCompensate(n) {
  if (!ivCompPending()) return null; n = Math.max(0, Math.min(5, Math.round(n || 0)));
  const amt = n * 10000, t = me();
  if (amt) { t.cash = Math.round(t.cash + amt); t.ledger = t.ledger || {}; t.ledger.income = (t.ledger.income || 0) + amt; t.ledger.comp = (t.ledger.comp || 0) + amt; addNews(S, `💰 면담 계약 오류 보상금 ${amt / 10000}억이 들어왔어요.`); }
  S.rn.ivComp = { done: true, n, amt, at: Date.now() }; save(); return { n, amt };
}
export function releaseOne(pid) { const p = S.players[pid]; if (!p || p.team !== S.userTeamId) return null; const n = p.name; const r = releaseStart(pid); if (!r.ok) return null; if (S.rn.off) S.rn.off.left.push(n); return n; }
// ── 첫 시즌 작은 목표 (난이도 상관없이) + 보상 ──
export const FIRST_GOALS = [
  { id: 'staff', ko: '감독·코치진 꾸리기', reward: 3000 },
  { id: 'win1', ko: '정규시즌 첫 승', reward: 2000 },
  { id: 'fac', ko: '시설 하나 올리기', reward: 3000 },
  { id: 'half', ko: '12경기 넘게 치르고 5할 승률', reward: 5000 },
];
export function goals() { const g = S.rn.goals || []; return FIRST_GOALS.map((x) => ({ ...x, done: !!g.find((y) => y.id === x.id && y.done) })).filter(() => S.rn.firstSeason === S.season || S.rn.pre); }
function goalCheck() {
  if (!S?.rn?.goals || S.season !== S.rn.firstSeason) return [];
  const t = me(), got = [];
  const ok = { staff: () => !staffNeed().length, win1: () => S.phase === 'regular' && t.w >= 1, fac: () => Object.entries(S.rn.fac || {}).some(([k, v]) => k !== 'camp' && v > 1) || ['stadium', 'clubhouse', 'futures'].some((k) => (t.buildings?.[k]?.lv || 1) > 1), half: () => t.w + t.l >= 12 && t.w >= t.l };
  for (const g of S.rn.goals) {
    if (g.done || !ok[g.id]?.()) continue;
    const G = FIRST_GOALS.find((x) => x.id === g.id); g.done = true; t.cash += G.reward; t.ledger = t.ledger || {}; t.ledger.income = (t.ledger.income || 0) + G.reward; got.push(G);
  }
  if (got.length) S.rn.goalNew = (S.rn.goalNew || []).concat(got.map((g) => ({ ko: g.ko, reward: g.reward })));
  return got;
}
export function takeGoalNews() { const n = S.rn.goalNew || []; S.rn.goalNew = []; if (n.length) save(); return n; }

// ── 기능은 하나씩 열려요 (첫 시즌만): 개막 전엔 선임·캠프 → 초반엔 경기·훈련 → 4주차부터 시설·경영 → 시즌 끝에 드래프트·FA ──
export function locked(k) {
  if (!S?.rn || S.season !== S.rn.firstSeason) return null;
  const w = week(), pr = pre();
  const build = ['stadium', 'futures', 'camp', 'money'], late = ['draft', 'fa'];
  if (['resign', 'draft', 'fa'].includes(pr)) return ['stadium', 'futures', 'camp'].includes(k) ? '오프시즌엔 재계약·드래프트·FA부터 해요' : null;
  if (pr && !['office', 'front', 'clubhouse', 'train', 'squad'].includes(k)) return '개막 전에는 감독·코치 선임과 스프링캠프부터 해요';
  if (late.includes(k) && !seasonOver()) return '드래프트·FA는 시즌이 끝나면 열려요';
  if (build.includes(k) && w < 3) return `시설 공사·경영은 ${3 - w}주 뒤에 열려요. 처음엔 경기와 훈련에 집중해요`;
  return null;
}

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
const wonKo = (m) => { if (m < 0) return '−' + wonKo(-m); m = Math.round(m); const e = Math.floor(m / 10000), r = m % 10000; return e ? `${e}억${r ? ` ${r.toLocaleString()}만` : ''}` : `${r.toLocaleString()}만`; };
export const clean = (s) => String(s || '').replace(/\p{Extended_Pictographic}\uFE0F?/gu, '').replace(/(\d{1,3}(?:,\d{3})+|\d{5,})만/g, (_, n) => wonKo(+n.replace(/,/g, ''))).replace(/([가-힣])(와\(과\)|과\(와\)|을\(를\)|를\(을\)|이\(가\)|가\(이\)|은\(는\)|는\(은\))/g, (_, ch, j) => { const b = (ch.charCodeAt(0) - 0xac00) % 28 > 0, k = j[0] + j[2]; const pair = { 와과: ['과', '와'], 과와: ['과', '와'], 을를: ['을', '를'], 를을: ['을', '를'], 이가: ['이', '가'], 가이: ['이', '가'], 은는: ['은', '는'], 는은: ['은', '는'] }[k]; return ch + (b ? pair[0] : pair[1]); }).replace(/\s{2,}/g, ' ').trim();

// ── 선수 편지 (출전·연봉·포지션·휴가·사고·트레이드 제안 등): 비서가 구단 사무실 책상에 올려 둬요. 답은 본 게임 엔진 resolveMail 그대로
//    2주 안에 답하지 않으면 엔진이 거절로 처리해요(선수 기분 -4). 감독 편지는 감독이 직접 찾아와요(mgrInfo).
export function letters() {
  const now = weekAbs(S);
  return (S.inbox || []).filter((m) => !MGR_MAIL.includes(m.kind) && !m.auto && (!m.resolved || !m.read) && (m.season === S.season || (LR.LR_KINDS.includes(m.kind) && !m.resolved))).map((m) => {
    const p = (m.from && S.players[m.from]) || (m.kind === 'rn_back' && (S.rn.lr?.abroad || []).find((a) => a.p.id === m.data?.pid)?.p);
    return { id: m.id, kind: m.kind, need: !m.resolved, pid: p ? p.id : null, who: p ? p.name : clean(m.fromName || '구단 프런트'), pos: p ? (POS_KO[p.pos] || (p.type === 'P' ? '투수' : '')) : '', age: p ? p.age : null,
      sec: m.kind in SEC_PICK, bySec: !!m.sec, subject: clean(m.subject).replace(/^\[[^\]]*\]\s*/, ''), body: clean(m.body), choices: (m.choices || []).map((c) => ({ label: clean(c.label), sub: clean(c.sub || '') })), left: Math.max(0, 2 - (now - m.week)), week: m.week };
  }).sort((a, b) => (b.need - a.need) || (b.week - a.week)).slice(0, 8);
}
// 편지 목록(이번 시즌): 답장한 편지도 '답장 완료'로 남아요
// 트레이드 편지·전화: 오가는 선수 카드(등급·포지션·나이·연봉·제일 좋은 능력·우리 팀이면 몇 번째)와 코치진 의견
const ROLE_EYE = { manager: ['tactics', 'develop'], hitCoach: ['contact', 'power', 'eye'], pitchCoach: ['velo', 'control', 'breaking'], futuresMgr: ['develop'], trainer: ['prevention', 'recovery'], headScout: ['highschool', 'college', 'pitcherEye', 'batterEye'] };
const keyAb = (p) => { const K = p.type === 'P' ? CARD_P : CARD_B, b = K.map(([k, ko]) => [ko, Math.round(p.r[k] ?? 50)]).sort((x, y) => y[1] - x[1])[0]; return `${b[0]} ${L6(b[1])}`; };
function tradeCard(id, out = []) {
  const p = S.players[id]; if (!p) return null; const o = calcOvr(p);
  const ours = me().roster.filter((x) => !out.includes(x) && x !== id).map((x) => S.players[x]).filter((q) => q && q.type === p.type).map(calcOvr);
  return { ...pcard(p), key: keyAb(p), rank: ours.filter((v) => v > o).length + 1, typeKo: p.type === 'P' ? '투수' : '야수', inj: p.injury ? p.injury.weeks : 0 };
}
export function tradeTalk(give, get) {
  let r = null; try { r = tradeOpinions(S, give, get); } catch { r = null; } if (!r) return [];
  return r.list.map((o) => {
    if (o.info) return { role: o.role, ko: '운영팀', name: '', grade: null, verdict: 0, say: clean(o.text), info: true };
    const s = staffOf(o.role);
    if (!s) return { role: o.role, ko: roleKo(o.role), name: '', grade: null, verdict: 0, say: `${roleKo(o.role)} 자리가 비어 있어서 의견을 낼 사람이 없어요.`, empty: true };
    const eye = eyeOf(s, ROLE_EYE[o.role] || ['develop']), sc = o.sc + (100 - eye) / 5 * noise(s.name + give.join() + get.join());   // 눈이 나쁠수록 판단이 흔들려요
    const v = sc >= 4 ? 1 : sc <= -4 ? -1 : 0, tv = o.stance === 'pro' ? 1 : o.stance === 'con' ? -1 : 0;
    let say = clean(o.text);
    if (v !== tv) say = (v > 0 ? '제가 보기엔 남는 거래입니다. ' : v < 0 ? '제가 보기엔 손해 보는 거래예요. ' : '솔직히 큰 차이는 모르겠습니다. ') + ((say.match(/핵심은[^.]*\./) || [''])[0]);
    return { role: o.role, ko: roleKo(o.role), name: s.name, grade: s.grade, verdict: v, say };
  });
}
function letterExtra(m) {
  if (m.kind === 'tradeOffer' && m.data && !m.resolved) { const o = m.data, give = o.give || [], get = o.get || []; return { trade: { team: o.otherId ? teamOf(o.otherId) : null, give: give.map((id) => tradeCard(id)).filter(Boolean), get: get.map((id) => tradeCard(id, give)).filter(Boolean), cash: o.cash || 0 }, ops: tradeTalk(give, get) }; }
  if (['playtime', 'tradeReq', 'position'].includes(m.kind) && m.from && S.players[m.from] && !m.resolved) return { ops: meeting(m.from, 'promote').filter((x) => x.role !== 'headScout' || x.empty === false) };
  return {};
}
export function letterLog() {
  const now = weekAbs(S);
  return (S.inbox || []).filter((m) => !MGR_MAIL.includes(m.kind) && (m.season === S.season || (LR.LR_KINDS.includes(m.kind) && !m.resolved))).map((m) => {
    const p = m.from && S.players[m.from], ch = (m.choices || []).map((c) => ({ label: clean(c.label), sub: clean(c.sub || '') }));
    const st = !m.resolved ? 'need' : m.sec ? 'sec' : m.auto ? 'auto' : ch.length && m.answer >= 0 ? 'done' : 'read';
    return { id: m.id, kind: m.kind, need: !m.resolved, sec: m.kind in SEC_PICK, bySec: !!m.sec, st, ans: st === 'done' || st === 'sec' ? ch[m.answer]?.label || '' : '', pid: p ? p.id : null, who: p ? p.name : clean(m.fromName || '구단 프런트'), pos: p ? (POS_KO[p.pos] || (p.type === 'P' ? '투수' : '')) : '', age: p ? p.age : null,
      subject: clean(m.subject).replace(/^\[[^\]]*\]\s*/, ''), body: clean(m.body), choices: ch, left: Math.max(0, 2 - (now - m.week)), week: m.week, ago: now - m.week <= 0 ? '이번 주' : `${now - m.week}주 전`, ...letterExtra(m) };
  }).sort((a, b) => (b.need - a.need) || (b.week - a.week)).slice(0, 10);
}
export function letterAnswer(id, idx) {
  const m = (S.inbox || []).find((x) => x.id === id); if (!m) return null;
  if (m.resolved) { m.read = true; save(); return ''; }
  const r = answerOne(m, idx, false); save(); return clean(r || '');
}
// ── 우편함 정리 (12/25 맞물리게 다듬기) ──
// 편지가 한 시즌에 150통 넘게 와서 숙제처럼 쌓였어요. 구단주가 꼭 정할 편지(트레이드 수락·감독·연봉·군 입대·아카데미·전설·명예의 전당…)만 남기고,
// 자잘한 편지(기자 질문·출전 불만·신경전·상생 제안·휴가·포지션 요청…)는 한 주 안에 답이 없으면 비서가 무난한 답으로 정리해요 (엔진의 '답 없음' 기분 벌점도 안 받아요).
// 편지 답 때문에 팬·선수 기분이 바뀌면 이유를 적어 두고, 사무실에서 '지난주 팬·기분이 왜 바뀌었는지' 보여 줘요.
const SEC_PICK = { press: 'last', rivalTaunt: 1, playtime: 1, incident: 1, rn_life2: 0, life: 0, leave: 0, position: 'last', cityEv: 1, partner: 'last', rn_fan: 'last', mentor: 0, feud: 0, captain: 'last', tradeOffer: 1, facility: 'last', rn_ev: 'safe', rn_press: 0 };
export const SEC_KINDS = Object.keys(SEC_PICK);
const avgMood = () => { const L = me().roster.map((id) => S.players[id]).filter((p) => p && p.level === 1); return L.length ? L.reduce((a, p) => a + (p.morale ?? 70), 0) / L.length : 70; };
const whySnap = () => ({ fans: me().fans || 0, mood: avgMood() });
function answerOne(m, idx, bySec) {
  const w0 = whySnap();
  const r = LR.LR_KINDS.includes(m.kind) ? LR.answer(S, m, idx, lrCtx()) : resolveMail(S, m.id, idx);
  if (bySec) m.sec = true;
  const w1 = whySnap(), df = w0.fans ? (w1.fans - w0.fans) / w0.fans * 100 : 0, dm = w1.mood - w0.mood;
  if (Math.abs(df) >= 0.2 || Math.abs(dm) >= 0.4) {
    const subj = clean(m.subject || '').replace(/^\[[^\]]*\]\s*/, '').replace(/[^\p{L}\p{N}\s·.,!?~%()'"-]/gu, '').trim();
    S.rn.whyLog = [...(S.rn.whyLog || []), { what: subj.length > 18 ? subj.slice(0, 17) + '…' : subj, df: Math.round(df * 10) / 10, dm: Math.round(dm * 10) / 10, sec: bySec }].slice(-12);
  }
  return r;
}
function secTidy() {
  const now = weekAbs(S), done = [];
  for (const m of S.inbox || []) {
    if (m.resolved || !m.choices?.length || !(m.kind in SEC_PICK) || now - m.week < 1) continue;
    const pk = SEC_PICK[m.kind];
    // 'safe' = 돈이 들거나 선수를 옮기는 답(콜업·2군행·계약·파견)은 빼고 맨 앞의 답 (돌발 사건은 보통 첫 답이 정석이에요)
    const costly = (c) => /\d[\d,]*\s*(천만|억|만)/.test(c.label + ' ' + (c.sub || '').replace(/팬 [+-]\d[\d,]*천?/g, '').replace(/자금 \+[^,)]*/g, '')) || /콜업|2군행|재정비|계약한다|계약$|육성선수로 계약|파견|출연시킨다/.test(c.label);
    const idx = pk === 'last' ? m.choices.length - 1 : pk === 'safe' ? Math.max(0, m.choices.findIndex((c) => !costly(c))) : Math.min(pk, m.choices.length - 1);
    try { answerOne(m, idx, true); done.push({ subj: clean(m.subject || '').replace(/^\[[^\]]*\]\s*/, ''), pick: clean(m.choices[idx]?.label || '') }); } catch (e) { console.warn('sec', e); }
  }
  return done;
}
function whyWeek() {
  const base = S.rn.whyBase || whySnap(), now = whySnap(), log = S.rn.whyLog || [];
  const df = base.fans ? (now.fans - base.fans) / base.fans * 100 : 0, dm = now.mood - base.mood;
  const lf = log.reduce((a, x) => a + x.df, 0), lm = log.reduce((a, x) => a + x.dm, 0);
  S.rn.whyBase = now; S.rn.whyLog = [];
  return { df: Math.round(df * 10) / 10, dm: Math.round(dm * 10) / 10, parts: log.slice(-4), rest: { df: Math.round((df - lf) * 10) / 10, dm: Math.round((dm - lm) * 10) / 10 } };
}
// ── 경영실: 스폰서 진열장 · 장부 (본 게임 엔진의 스폰서 제안·계약·주간 지급을 그대로) ──
const SP_ORDER = ['main', 'sleeve', 'broadcast', 'equipment', 'naming', 'digital'];
const SP_SHORT = { main: '유니폼 가슴', sleeve: '소매 패치', broadcast: '중계 파트너', equipment: '용품', naming: '구장 이름', digital: '디지털' };
function ledgerSnap() { const g = me().ledger || {}; return { inc: g.income || 0, exp: g.expense || 0, ticket: g.ticket || 0, merch: g.merch || 0, sp: g.sponsorPay || 0, sal: g.salary || 0 }; }
const spOf = (o, slot) => ({ id: o.id, slot, slotKo: SP_SHORT[slot], name: o.name, per: o.perSeason, years: o.years, left: o.left, tier: o.tier, tierKo: SPONSOR_TIERS[o.tier]?.ko, cond: o.cond ? `${o.cond.v}위 안에 들어야 해요` : '', condV: o.cond?.kind === 'rank' ? o.cond.v : 0, hype: !!o.hype, post: o.postBonus || 0, title: o.titleBonus || 0 });
export function sponsorInfo(limit = 2) {
  const t = me(), sp = t.sponsors || {}, brand = brandValue(S), tier = tierFor(brand), nx = SPONSOR_TIERS[tier + 1];
  const deals = SP_ORDER.filter((k) => sp[k]).map((k) => spOf(sp[k], k));
  const best = {}; for (const o of S.sponsorOffers || []) if (!sp[o.slot] && (!best[o.slot] || o.perSeason > best[o.slot].perSeason)) best[o.slot] = o;
  const offers = Object.values(best).sort((p, q) => q.perSeason - p.perSeason).map((o) => spOf(o, o.slot));
  const titles = (S.history || []).filter((h) => h.champion === t.id).length;
  return { limit, used: deals.length, deals, offers, brand, tier, tierKo: SPONSOR_TIERS[tier].ko, next: nx ? { ko: nx.ko, need: nx.brand, gap: nx.brand - brand, from: SPONSOR_TIERS[tier].brand } : null,
    log: (S.rn.wkLog || []).filter((w) => w.s === S.season).map((w) => ({ n: w.n, v: w.sp || 0 })), season: (t.ledger || {}).sponsorPay || 0, perSum: deals.reduce((a, d) => a + d.per, 0), titles, fans: t.fans };
}
export function sponsorSign(id, limit = 2) {
  const t = me(); t.sponsors = t.sponsors || {};
  if (Object.keys(t.sponsors).length >= limit) return { ok: false, msg: '진열장 자리가 꽉 찼어요. 경영실을 키우면 자리가 늘어요.' };
  const r = signSponsor(S, id); if (r.ok) save(); return { ok: r.ok, msg: clean(r.msg) };
}
// 진열장이 꽉 찼을 때: 계약 하나를 끝내고(위약금 = 그 계약 1년 금액의 30%, 엔진 그대로) 온 제안을 받아요
export function sponsorSwap(slot, id) {
  const t = me(), d = (t.sponsors || {})[slot], o = (S.sponsorOffers || []).find((x) => x.id === id);
  if (!d || !o) return { ok: false, msg: '계약 정보를 찾지 못했어요. 진열장을 다시 열어 주세요.' };
  const fee = Math.round(d.perSeason * 0.3);
  if (t.cash < fee) return { ok: false, fee, msg: `위약금 ${fee.toLocaleString()}만 원이 모자라요. 돈이 모이면 다시 해 주세요.` };
  cancelSponsor(S, slot); const r = signSponsor(S, id); save();
  return { ok: r.ok, fee, out: d.name, msg: clean(r.msg) };
}
export function ledgerInfo() {
  const t = me(), g = t.ledger || {}, wk = (S.rn.wkLog || []).filter((w) => w.s === S.season), lw = wk[wk.length - 1] || null, b = brandValue(S);
  return { cash: Math.round(t.cash), week: lw ? lw.inc - lw.exp : null, weeks: wk.slice(-8).map((w) => ({ n: w.n, inc: w.inc, exp: w.exp })),
    season: { ticket: g.ticket || 0, merch: g.merch || 0, sp: g.sponsorPay || 0, sal: g.salary || 0, inc: g.income || 0, exp: g.expense || 0 }, fans: t.fans, brand: b, tierKo: SPONSOR_TIERS[tierFor(b)].ko };
}
// 이번 주 홈 이벤트 (경영실 게시판) — 엔진 PROMOS 그대로, 비용은 홈 경기 날 장부에 적혀요
export function promo(key) { const e = setPromo(S, key); save(); return e; }
export const promoNow = () => activePromo(S);
export const boardView = () => LR.boardView(S), historyView = () => LR.historyView(S), lrState = () => LR.lr(S), upkeepNow = () => LR.upkeepOf((k) => facLv(k), htOn);
// ── 다시 하고 싶게 (fun.js): 이번 주 볼거리 · 라이벌 · 키운 선수 · 업적 · 기념 사업 ──
export function weekPreview() {
  if (S.phase !== 'regular' || seasonOver()) return [];
  const t = me(), d0 = S.day, days = (S.schedule || []).slice(d0, d0 + GAMES_PER_WEEK), opp = {};
  for (const gs of days) for (const g of gs || []) { if (g.home === t.id || g.away === t.id) { const o = g.home === t.id ? g.away : g.home; opp[o] = (opp[o] || 0) + 1; } }
  const rows = standingsRows(), mine = rows.find((x) => x.id === t.id), L = [];
  const rv = FN.rival(S);
  if (rv && opp[rv.id]) L.push({ k: 'rv', txt: `라이벌 <b>${rv.short}</b>와 ${opp[rv.id]}경기${rv.w + rv.l ? `, 올해 ${rv.w}승 ${rv.l}패` : ''}${rv.gm ? `. ${rv.gm} 단장이 벼르고 있대요` : ''}` });
  const top = rows[0]; if (top && top.id !== t.id && opp[top.id]) L.push({ k: 'top', txt: `1위 <b>${top.short}</b>와 ${opp[top.id]}경기` });
  if (mine && mine.rank > 1) { const up = rows[mine.rank - 2], gb = ((up.w - up.l) - (mine.w - mine.l)) / 2; if (gb <= 1.5 && opp[up.id]) L.push({ k: 'chase', txt: `${gb ? `${gb}경기 차` : '승차 없는'} ${mine.rank - 1}위 <b>${up.short}</b>와 맞대결` }); }
  for (const id of t.roster) { const p = S.players[id]; if (!p || !p.injury || p.injury.weeks > 1 || calcOvr(p) < 62) continue; L.push({ k: 'back', txt: `<b>${p.name}</b> 복귀 예정` }); break; }
  for (const id of t.roster) {
    const p = S.players[id], b = p?.cur?.bat, q = p?.cur?.pit; if (!p || p.level !== 1) continue;
    const near = (v, steps, gap) => steps.find((x) => v < x && x - v <= gap);
    const h = b && near(b.hr || 0, [10, 20, 30, 40, 50], 2), w = q && near(q.w || 0, [10, 15, 20], 1), sv = q && near(q.sv || 0, [20, 30, 40], 2), k = q && near(q.so || 0, [100, 150, 200], 8);
    if (h) L.push({ k: 'rec', txt: `<b>${p.name}</b> ${h}홈런까지 ${h - b.hr}개` }); else if (w) L.push({ k: 'rec', txt: `<b>${p.name}</b> ${w}승까지 ${w - q.w}승` }); else if (sv) L.push({ k: 'rec', txt: `<b>${p.name}</b> ${sv}세이브까지 ${sv - q.sv}개` }); else if (k) L.push({ k: 'rec', txt: `<b>${p.name}</b> 탈삼진 ${k}개까지 ${k - q.so}개` });
    if (L.filter((x) => x.k === 'rec').length >= 1) break;
  }
  if ((t.streak || 0) >= 3) L.push({ k: 'streak', txt: `${t.streak}연승을 이어 갈 수 있을지` }); else if ((t.streak || 0) <= -3) L.push({ k: 'streak', txt: `${-t.streak}연패를 끊을 수 있을지` });
  return L.slice(0, 3);
}
export const rivalNow = () => { const r = FN.rival(S); return r ? { ...r, emblem: teamOf(r.id).emblem } : null; }, grownList = () => FN.grownList(S), achView = () => FN.achView(S, lrCtx()), legacyView = () => FN.legacyView(S);
export function legacyBuild(id) { const r = FN.legacyBuild(S, id); if (r.ok) save(); return r; }
// 이번 주 작은 목표: 사무실 '이번 주 일정' 판에 보여 줘요 (없으면 새로 정하고 저장)
export function wgNow() { const had = S.rn.wg, g = KB.wgEnsure(S); if (g && g !== had) save(); return g; }
if (typeof window !== 'undefined') window.RN = { weekPreview, rivalNow, grownList, achView, legacyView, legacyBuild, acadView: () => KB.acadView(S), thirdView, thirdSign, thirdUp, wgNow, challengeInfo, dynInfo, negoHold, dexView: () => TL.dexView(S), draftGold, htOn, viewLv, boardView, historyView, lrState, upkeepNow, get S() { return S; }, rivalInfo, momentOf, fastStop, fastWaiting, trView, trSet, trSetInt, trBoard, trList, trAllAuto, trRec, TR_KO, backups, health, restoreBackup, foreignReport, foreignSign, foreignSwapList, cullBoard, signProspect, releaseInfo, releaseStart, waiverTick, waiverList, ivCompPending, ivCompensate, exhInfo, exhSim, exhLive, exhFinishLive, exhPlan, exhToggle, exhConfirm, campInfo, campSet, campOps, campBegin, campWeek, campEnd, campFocus, campFocusList, promoBoard, promoTalk, promoDo, coachSwap, emptyCoach, fireRisk, stadLvOf, me, letters, letterLog, letterAnswer, phoneList, phoneNew, callOpen, promo, promoNow, sponsorInfo, sponsorSign, sponsorSwap, ledgerInfo, faTick, faBoard, tradeTalk, staffReport, reportSeen, reportNew, NEED_ROLES, ROLE_ORDER, roleKo, pre, staffNeed, staffOf, staffBoard, staffGaps, gapNag, faSoon, meeting, cardOf, mgrInfo, mgrWaiting, mgrMeet, mgrBonus, mgrMail, mgrTalk, vsInfo, scoutReport, scoutWatch, staffCands, hire, fire, coachCredit, scoutInfo, setRegion, offStart, negoList, negoAnnual, negoPeek, negoMulti, negoRelease, toDraft, draftView, draftMine, draftAuto, faList, faPeek, faSign, faDone, tradeCall, tradeAccept, tradeDecline, offInfo, roomLeft, releaseList, releaseOne, entryView, entryMove, entrySwap, entryAuto, lineupView, swapOrder, swapPos, benchIn, rotSwap, pitchIn, autoXI, takeMgrNag, startCamp, runExhibition, openSeason, FIRST_GOALS, goals, takeGoalNews, locked, load, save, pull, mirror, has, newGame, exportText, importText, meta, week, weeks, rank, standingsRows, dateLabel, gameType, nextGame, squad, pitcherNames, liveGame, playWeek, seasonOver, userInPost, seasonSummary, runOffseason, teamGrades, teamMvp, teamOf, swapText, myPairs, pchOf, pinchCand, closerCand, live, persBoard, setCaptain, persTalk, newsExtra, hireGuide, tradeCanPropose, tradeTeams, tradeTargets, tradePack, tradeGuess, tradePropose, facEffects, finInfo, setTicket, budgetMeet, tacStyle, teamNeeds, draftMeet, faMeet, momentOpts, pitchAsk, pitchState, relieverCand, postGameMgr, pkey, emblemOf, facLv, setFac, subsOf, setSubs, spend, clean };
