// 구단 탭의 3D 섬: 게임 데이터(시설 레벨·공사·선수단)를 섬에 그려 주고, 건물을 누르면 해당 메뉴를 열어요
import { state } from '../core/store.js';
import { runAction } from './dom.js';
import { ui } from './ui-state.js';
import { calcOvr } from '../engine/player.js';
import { gameDate } from '../engine/calendar.js';
import { standings } from '../engine/league.js';
import { EMBLEM_EMO } from '../data/teams.js';
import { SUBS } from '../data/club.js';
import { TRAINING_FOCUS } from '../data/constants.js';
import { moodLabel } from '../engine/mood.js';
import { gateFactors } from '../engine/biz.js';
import { CAMP_LOCS, FALL_LOCS, campPlan, fallPlan } from '../engine/camp.js';

let lastFocus = '', inst = null, host = null, sig = '', loading = null, lastSeason = null, mode = null;
// 3D 섬을 못 띄웠을 때: 조용히 빈 하늘만 남기지 않고, 잠깐 뒤 다시 시도하고, 그래도 안 되면 '다시 불러오기' 버튼을 보여 줘요
let failN = 0, failT = 0, failAt = 0, failMsg = '', lostN = 0, lostAt = 0;
function clearFail(slot) { slot?.classList.remove('island-fail'); slot?.querySelector('.isl-fail')?.remove(); }
function showFail(slot) {
  slot.classList.add('island-fail');
  if (slot.querySelector('.isl-fail')) return;
  const box = document.createElement('div');
  box.className = 'isl-fail';
  box.innerHTML = `<b>🏝️ 섬 그림을 불러오지 못했어요</b><span>게임은 그대로 할 수 있어요</span><button class="btn sm primary" type="button">다시 불러오기</button>${failMsg ? `<small>${failMsg}</small>` : ''}`;
  box.querySelector('button').addEventListener('click', (ev) => { ev.stopPropagation(); failN = 0; lostN = 0; clearFail(slot); syncIsland(); });
  slot.appendChild(box);
}
function islandFailed(slot, e, retry) {
  failN++; failAt = Date.now(); loading = null;
  failMsg = String(e?.message || e || '').replace(/[<>&]/g, '').slice(0, 90);
  try { console.warn('island', e); } catch { /* noop */ }
  if (failN <= 3) { clearTimeout(failT); failT = setTimeout(retry, 1200 * failN); return; }
  showFail(slot);
}
// 폰이 3D 화면(WebGL)을 강제로 끊었을 때(메모리 부족 등): 섬을 새로 만들어요. 1분에 3번 넘게 끊기면 버튼으로 맡겨요
function islandLost() {
  const now = Date.now();
  if (now - lostAt > 60000) lostN = 0;
  lostAt = now; lostN++;
  try { inst?.dispose(); } catch { /* noop */ }
  inst = null; host?.remove(); host = null;
  const slot = document.getElementById('island-slot');
  if (!slot) return;
  if (lostN > 3) { failN = 3; islandFailed(slot, new Error('3D 화면이 자꾸 끊겨요'), () => syncIsland()); return; }
  setTimeout(() => syncIsland(), 700);
}
const hex = (c) => parseInt(String(c || '#1d2b53').replace('#', ''), 16);
const POS = { C: '포수', '1B': '1루수', '2B': '2루수', '3B': '3루수', SS: '유격수', LF: '좌익수', CF: '중견수', RF: '우익수', DH: '지명타자', SP: '선발 투수', RP: '불펜 투수' };
const SEASON_I = { spring: 0, summer: 1, fall: 2, autumn: 2, winter: 3 };
const LINES = ['오늘 컨디션 좋아요!', '훈련 한 번 더 하고 올게요.', '팬들 응원 덕분에 힘이 나요.', '이번 주는 꼭 이기고 싶어요.', '감독님 믿어 주세요!', '숙소 밥이 맛있어요.'];

const lvOf = (t, k) => Math.max(1, Math.min(5, t.buildings?.[k]?.lv || 1));
// 게임 데이터 → 섬 상태
function islandState(t) {
  const st = lvOf(t, 'stadium'), ch = lvOf(t, 'clubhouse'), fu = lvOf(t, 'futures');
  const deptSum = Object.values(t.front || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const hofN = (state.hof || []).length;
  // 클럽하우스가 Lv.2가 되는 순간 선수단이 자기 섬으로 '독립'해요 (그 전엔 구장 옆 컨테이너 훈련장)
  const open = ch >= 2;
  const lv = {
    stadium: st, camp: 1,
    front: Math.max(1, Math.min(5, 1 + Math.floor(Math.max(0, deptSum - 4) / 3))),
    hof: st >= 3 || hofN ? Math.max(1, Math.min(5, 1 + Math.floor(hofN / 2))) : 0,
    club: open ? ch : 0, train: open ? fu : 0, dorm: open ? Math.max(1, ch - 1) : 0, farm: open && fu >= 2 ? fu - 1 : 0,
  };
  const works = {}, zoneWork = {};
  const b = (k) => t.buildings?.[k]?.build;
  const wk = (x) => ({ left: Math.max(1, x.weeks || 1), total: Math.max(1, x.total || x.weeks || 1) });
  if (b('stadium')) works.stadium = wk(b('stadium'));
  if (b('clubhouse')) { if (open) works.club = wk(b('clubhouse')); else zoneWork.team = wk(b('clubhouse')); }
  if (b('futures') && open) works.train = wk(b('futures'));
  // 부속시설 공사도 본 건물에 비계·크레인·인부로 보여 줘요
  const map = { stadium: 'stadium', clubhouse: open ? 'club' : null, futures: open ? 'train' : null };
  for (const [sk, v] of Object.entries(t.subs || {})) {
    const bd = v?.build; if (!bd) continue;
    const id = map[SUBS[sk]?.b];
    if (id && !works[id]) works[id] = wk(bd);
    else if (SUBS[sk]?.b === 'clubhouse' && !open && !zoneWork.team) zoneWork.team = wk(bd);
  }
  return { lv, zones: open ? ['team'] : [], works, zoneWork };
}
function roster(t) {
  const ps = t.roster.map((id) => state.players[id]).filter(Boolean);
  const first = ps.filter((p) => p.level === 1).sort((a, b) => calcOvr(b) - calcOvr(a)).slice(0, 9);
  const rookie = ps.filter((p) => p.level === 2 && p.age <= 21).sort((a, b) => calcOvr(b) - calcOvr(a))[0];
  return [...first, ...(rookie ? [rookie] : [])].map((p, i) => ({
    id: p.id, n: p.name, num: p.num ?? i + 1, o: calcOvr(p), inj: !!p.injury,
    fk: p.focus || 'balanced', fi: p.focus && p.focus !== 'balanced' ? TRAINING_FOCUS[p.focus]?.icon : '💪',
    cond: Math.round(p.cond ?? 100), mo: (p.morale ?? 70) >= 85 || (p.morale ?? 70) < 50 ? moodLabel(p.morale).e : null,
    pos: `${POS[p.pos] || (p.type === 'P' ? '투수' : '야수')}${p === rookie ? ' · 신인' : ''}`,
    q: LINES[i % LINES.length],
  }));
}
// 탐험형 월드: 바다 건너 상대 구단 섬 (순위 · 오늘 상대)
const AI_ICON0 = { phoenix: '🔥', fox: '🦊', whale: '🐋', owl: '🦉', wolf: '🐺', beaver: '🦫', rocket: '🚀', tanger: '🍊', bunny: '🐰' };
function rivalData() {
  const rk = Object.fromEntries(standings(state).map((x) => [x.team.id, x.rank]));
  const day = state.phase === 'regular' ? (state.schedule?.[state.day] || []) : [];
  const g = day.find((x) => !x.played && (x.home === state.userTeamId || x.away === state.userTeamId));
  const opp = g ? (g.home === state.userTeamId ? g.away : g.home) : null;
  return state.teamOrder.filter((id) => id !== state.userTeamId).map((id) => {
    const t = state.teams[id];
    return { id, short: t.short, city: t.city, color: t.color, color2: t.color2, rank: rk[id] || 0, icon: AI_ICON0[id] || EMBLEM_EMO[t.emblemImg] || '⚾', opp: id === opp };
  });
}
function todayGames() {
  if (state.phase !== 'regular') return [];
  return (state.schedule?.[state.day] || []).filter((g) => !g.played).map((g) => ({ home: g.home, away: g.away }));
}
// 살아 있는 섬: 오늘 홈경기·원정·쉬는 날, 관중 비율, 날씨
function lifeData(t) {
  const day = state.phase === 'regular' ? (state.schedule?.[state.day] || []) : [];
  const g = day.find((x) => !x.played && (x.home === t.id || x.away === t.id));
  const kind = !g ? 'off' : g.home === t.id ? 'home' : 'away';
  const opp = g ? state.teams[g.home === t.id ? g.away : g.home]?.short || '' : '';
  const lg = t.lastGate, att = lg && lg.cap ? Math.round((lg.att / lg.cap) * 100) / 100 : 0.7;
  let weather = 'clear';
  try { weather = gateFactors(state, t).find((f) => ['rain', 'hot', 'cold', 'fine', 'clear', 'dome'].includes(f.k))?.k || 'clear'; } catch { /* 날씨 계산 실패해도 섬은 그대로 */ }
  // 장마철(6월 하순~7월 하순): 섬에 가는 비가 계속 내려요
  const gd = gameDate(state), monsoon = state.phase === 'regular' && ((gd.m === 6 && gd.d >= 20) || (gd.m === 7 && gd.d <= 25));
  return { kind, opp, att, weather, ...(monsoon ? { monsoon: true } : {}) };
}
// 캠프 섬: 스프링캠프 준비 중(camp)이거나 마무리 캠프를 정한 연봉협상 기간(contracts)에만
function campData() {
  if (state.phase === 'camp') { const k = campPlan(state).loc, L = CAMP_LOCS[k]; return L && { loc: k, ko: L.ko.replace(/ \(.*\)/, ''), icon: L.icon, kind: 'spring' }; }
  if (state.phase === 'contracts' && state.fallPlan && !state.fallPlan.done && state.fallPlan.season === state.season) { const k = state.fallPlan.loc, L = FALL_LOCS[k]; if (L && k !== 'skip') return { loc: k, ko: L.ko.replace(/ \(.*\)| 교육리그/g, ''), icon: L.icon, kind: 'fall' }; }
  return null;
}
let cSig = '', rSig = '', gSig = '', lSig = '', pSig = '', worldNow = false, walkNow = false;
function onTap(id) {
  if (id.startsWith('player:')) return runAction('openPlayer', { pid: id.slice(7) });
  if (id.startsWith('talk:')) return runAction('ownerTalk', { pid: id.slice(5) });
  if (id === 'world:home') return ui.tab === 'home' ? runAction('worldToggle') : runAction('tab', { tab: 'club' });
  if (id.startsWith('team:')) return runAction('openTeam', { id: id.slice(5) });
  const go = { stadium: 'facility', front: 'front', hof: 'museum', camp: 'staff', club: 'staff', dorm: 'staff', 'zone:team': 'facility' }[id];
  // 구단주 시점으로 걷는 중이면: 건물 메뉴가 아래에서 올라오고, 닫으면 그 자리에서 다시 걸어요
  if (ui.walk) {
    if (go) return runAction('walkSheet', { k: go });
    if (id === 'train' || id === 'farm') return runAction('walkSheet', { k: 'train' });
    if (id === 'league') return runAction('lobbyBrief');
  }
  if (go) { runAction('tab', { tab: 'club' }); return runAction('clubView', { v: go }); }
  if (id === 'train' || id === 'farm') return runAction('tab', { tab: 'develop' });
  if (id === 'league') return runAction('tab', { tab: 'league' });
  if (id === 'camp') return runAction('tab', { tab: 'home' });
}

// render() 뒤에 불러요: 화면에 #island-slot이 있으면 섬을 붙이고, 없으면 멈춰 둬요
export async function syncIsland() {
  const slot = document.getElementById('island-slot');
  if (!slot) { inst?.pause(); return; }
  if (!state) return titleIsland(slot);
  if (mode === 'title' && inst) { inst.dispose(); inst = null; host = null; sig = ''; }
  mode = 'game';
  const t = state.teams[state.userTeamId];
  if (!host) {
    host = document.createElement('div');
    host.className = 'island-host';
  }
  slot.appendChild(host);
  if (!inst) {
    if (failN > 3 && Date.now() - failAt < 15000) { showFail(slot); return; }
    if (!loading) loading = import('../three/island.js');
    let mod;
    try { mod = await loading; } catch (e) { islandFailed(slot, e, () => syncIsland()); return; }
    if (inst) return syncIsland();
    if (!slot.isConnected) return;
    const st = islandState(t);
    sig = JSON.stringify(st);
    try {
      inst = mod.createIsland(host, {
        onTap, onLost: islandLost, initial: st, roster: roster(t), name: `${t.short} 파크`, rivals: rivalData(), homeCity: t.city, life: lifeData(t), camp: campData(),
        colors: [hex(t.color2), hex(t.color)],
        season: SEASON_I[gameDate(state).season] ?? 0,
        hour: state.phase === 'regular' ? 9 : 13,
      });
    } catch (e) {
      inst = null; host.innerHTML = '';
      islandFailed(slot, e, () => syncIsland());
      return;
    }
    failN = 0; clearFail(slot);
    lastSeason = SEASON_I[gameDate(state).season] ?? 0;
    rSig = ''; gSig = ''; cSig = JSON.stringify(campData()); worldNow = false; walkNow = false; syncRivals(slot);
    lSig = JSON.stringify(lifeData(t)); pSig = JSON.stringify(roster(t));
    lastFocus = slot.dataset.focus ? `${slot.dataset.focus}|${slot.dataset.shift}|${slot.dataset.zoom}` : ''; const fid0 = slot.dataset.focus; if (fid0) setTimeout(() => inst?.focus(fid0, +slot.dataset.shift || undefined, +slot.dataset.zoom || undefined), 400);
    return;
  }
  inst.resize(); inst.resume();
  const st = islandState(t), s2 = JSON.stringify(st);
  if (s2 !== sig) { sig = s2; inst.apply(st); }
  const se = SEASON_I[gameDate(state).season] ?? 0;
  if (se !== lastSeason) { lastSeason = se; inst.setSeason(se); }
  syncRivals(slot);
  try {
    const lf = lifeData(t), l2 = JSON.stringify(lf);
    if (l2 !== lSig) { lSig = l2; inst.setLife?.(lf); }
    const rs = roster(t), p2 = JSON.stringify(rs);
    if (p2 !== pSig) { pSig = p2; inst.setRoster?.(rs); }
  } catch (e) { console.warn('life', e); }
  { const f = slot.dataset.focus ? `${slot.dataset.focus}|${slot.dataset.shift}|${slot.dataset.zoom}` : ''; if (f !== lastFocus) { lastFocus = f; const fid = slot.dataset.focus; f ? inst.focus(fid, +slot.dataset.shift || undefined, +slot.dataset.zoom || undefined) : (ui.walk ? null : inst.home?.()); } }
}
function syncRivals(slot) {
  if (!inst?.setRivals) return;
  const home = state.teams[state.userTeamId]?.city;
  const rv = rivalData(), s2 = JSON.stringify(rv) + home;
  if (s2 !== rSig) { rSig = s2; try { inst.setRivals(rv, home); } catch (e) { console.warn('rivals', e); } }
  const gm = todayGames(), g2 = JSON.stringify(gm);
  if (g2 !== gSig) { gSig = g2; try { inst.setGames?.(gm); } catch (e) { console.warn('games', e); } }
  const cd = campData(), c2 = JSON.stringify(cd);
  if (c2 !== cSig) { cSig = c2; try { inst.setCamp?.(cd); } catch (e) { console.warn('camp', e); } }
  const w = slot.dataset.world === '1';
  if (w !== worldNow) { worldNow = w; inst.world(w); }
  const wk = !!(ui.walk && !ui.live);
  if (wk !== walkNow) { walkNow = wk; inst.walk?.(wk); }
  inst.holdWalk?.(wk && !!ui.walkSheet);
}
export function islandDebug() { return inst; }

// 타이틀 화면: 10년차 구단 섬을 배경으로 (조작은 안 받아요)
async function titleIsland(slot) {
  if (mode === 'game' && inst) { inst.dispose(); inst = null; host = null; }
  mode = 'title';
  if (!host) { host = document.createElement('div'); host.className = 'island-host'; }
  slot.appendChild(host);
  if (!inst) {
    if (!loading) loading = import('../three/island.js');
    let mod; try { mod = await loading; } catch { loading = null; return; }
    if (inst) return;
    try { inst = mod.createIsland(host, { onTap: () => {}, initial: 3, name: '드림 파크', season: 0, hour: 16 }); } catch (e) { inst = null; host.innerHTML = ''; console.warn('title island', e); }
    return;
  }
  inst.resize(); inst.resume();
}

// 리그 탭: 3D 대한민국 지도 (연고지·순위·오늘 원정 이동)
let kInst = null, kHost = null, kLoading = null, kSig = '';
const AI_ICON = { phoenix: '🔥', fox: '🦊', whale: '🐋', owl: '🦉', wolf: '🐺', beaver: '🦫', rocket: '🚀', tanger: '🍊', bunny: '🐰' };
function mapData() {
  const rk = Object.fromEntries(standings(state).map((x) => [x.team.id, x.rank]));
  const teams = state.teamOrder.map((id) => {
    const t = state.teams[id];
    return { id, city: t.city, short: t.short, color: t.color, color2: t.color2, rank: rk[id] || 0, w: t.w, l: t.l, me: id === state.userTeamId, icon: (t.isUser || id === state.userTeamId) ? (EMBLEM_EMO[t.emblemImg] || '⚾') : (AI_ICON[id] || '⚾') };
  });
  const day = state.schedule?.[state.day] || [];
  const games = state.phase === 'regular' ? day.filter((g) => !g.played).map((g) => ({ home: g.home, away: g.away })) : [];
  return { teams, games };
}
export async function syncKoreaMap() {
  const slot = document.getElementById('kmap-slot');
  if (!slot) { kInst?.pause(); return; }
  if (!state) return;
  if (!kHost) { kHost = document.createElement('div'); kHost.className = 'island-host'; }
  slot.appendChild(kHost);
  const d = mapData(), sg = JSON.stringify(d);
  const tap = (tid) => runAction('openTeam', { id: tid });
  if (!kInst) {
    if (!kLoading) kLoading = import('../three/koreamap.js');
    let mod; try { mod = await kLoading; } catch { slot.classList.add('island-fail'); return; }
    if (kInst) return syncKoreaMap();
    kSig = sg; kInst = mod.createKoreaMap(kHost, { ...d, onTap: tap });
    return;
  }
  kInst.resize(); kInst.resume();
  if (sg !== kSig) { kSig = sg; kInst.apply(d.teams, d.games); }
}
export function koreaMapDebug() { return kInst; }

// 선수단 탭: 더그아웃 3D 라인업 (누르면 선수 카드)
let dInst = null, dHost = null, dLoading = null, dSig = '';
function dugoutData() {
  const t = state.teams[state.userTeamId];
  const view = ['futures', 'rehab'].includes(ui.rosterView) ? ui.rosterView : 'first';
  let list;
  if (view === 'rehab') list = t.roster.map((id) => state.players[id]).filter((p) => p && p.injury).slice(0, 9);
  else if (view === 'futures') list = t.roster.map((id) => state.players[id]).filter((p) => p && p.level !== 1 && !p.injury).sort((a, b) => calcOvr(b) - calcOvr(a)).slice(0, 9);
  else {
    const ps = (t.lineup || []).map((s) => state.players[s.pid]).filter(Boolean);
    const fill = t.roster.map((id) => state.players[id]).filter((p) => p && p.level === 1 && !ps.includes(p)).sort((a, b) => calcOvr(b) - calcOvr(a));
    list = [...ps, ...fill].slice(0, 9);
  }
  const jersey = view === 'futures' ? '#c9d3e3' : view === 'rehab' ? '#e9eef5' : '#f6f6f2';
  return { view, players: list.map((p, i) => ({ id: p.id, n: p.name, num: p.num ?? i + 1, pos: POS[p.pos] || '', o: calcOvr(p), inj: !!p.injury })), jersey, cap: '#' + hex(t.color).toString(16).padStart(6, '0'), capHex: hex(t.color) };
}
export async function syncDugout() {
  const slot = document.getElementById('dugout-slot');
  if (!slot) { dInst?.pause(); return; }
  if (!state) return;
  const d = dugoutData(), sg = d.view + ':' + d.players.map((p) => p.id).join(',');
  if (dInst && sg !== dSig) { dInst.dispose(); dInst = null; dHost = null; }
  if (dInst) dInst.refresh?.(d.players);
  if (!dHost) { dHost = document.createElement('div'); dHost.className = 'island-host'; }
  slot.appendChild(dHost);
  if (!dInst) {
    if (!dLoading) dLoading = import('../three/dugout.js');
    let mod; try { mod = await dLoading; } catch { slot.classList.add('island-fail'); return; }
    if (dInst || !slot.isConnected) return;
    dSig = sg;
    dInst = mod.createDugout(dHost, { ...d, onTap: (id) => runAction('openPlayer', { pid: id }) });
    return;
  }
  dInst.resize(); dInst.resume();
}
