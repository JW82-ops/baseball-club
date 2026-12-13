import { openAuction } from './ui/screens/auction.js';
import { isContested } from './engine/auction.js';
import { showReveal, showRevealQueue, showRetireCeremony, showAwardsCeremony } from './ui/screens/reveal.js';
import { syncIsland, syncKoreaMap, syncDugout, islandDebug } from './ui/island-view.js';
import { TALKS, TALK_MAX, talksToday, canTalk, ownerTalk } from './engine/owner.js';
import { state, setState, save, load, hasSave, wipe, exportSave, importSave, setSlot, slot as curSlot, slotInfo, flushSave } from './core/store.js';
import { formatMoney, formatFans } from './core/util.js';
import { ui, setRenderer, rerender } from './ui/ui-state.js';
import { $, $$, registerActions, initActions, toast, openModal, closeModal, confirmBox, isModalOpen, setNavHook } from './ui/dom.js';
import { esc, emblem } from './ui/components.js';
import { renderTitle, initCreateActions, title } from './ui/screens/create.js';
import { renderHome, lineScore } from './ui/screens/home.js';
import { renderRoster } from './ui/screens/roster.js';
import { renderPlayer } from './ui/screens/player.js';
import { renderDevelop } from './ui/screens/develop.js';
import { renderLeague } from './ui/screens/league.js';
import { renderClub } from './ui/screens/club.js';
import { liveShell, mountLive, unmountLive, updateLiveDom } from './ui/screens/live.js';
import { sfx, toggleSound, soundOn, bgm, toggleMusic, musicOn, toggleVoice, say } from './ui/sound.js';
import { createNewGame, standings } from './engine/league.js';
import {
  userTeam, simDay, prepareUserLiveGame, runOffseasonStart, advanceDraftToUser, draftPick, aiDraftChoice,
  finishDraft, runCampAndStartSeason, releasePlayer, fillUserFirstTeam,
} from './engine/season.js';
import { simToEnd, stepPA, currentBatter, currentPitcher, userBatting } from './engine/match.js';
import { velocityKmh, batLine, pitLine } from './engine/player.js';
import { fmtAvg, fmtEra } from './core/util.js';
import { isClutch, clutchOptions, clutchSituation, tacticCards, useCard } from './engine/clutch.js';
import { upgradeBuilding, buildSub, hireStaff, fireStaff, bNext } from './engine/club.js';
import { slotSheetHtml, subSheetHtml, staffMarketHtml, petitionSheetHtml, titleSheetHtml } from './ui/screens/club.js';
import { upgradeCheer, makeSong } from './engine/fandom.js';
import { notifCount } from './ui/screens/notify.js';
import { initPWA, promptInstall } from './ui/pwa.js';
import { initPxEmoji } from './ui/pxemoji.js';
import { endingHtml } from './ui/screens/ending.js';
import { applyScenario } from './engine/scenario.js';
import { snapshotOvr } from './engine/recap.js';
import { startTrip } from './engine/trips.js';
import { recapHtml } from './ui/screens/recap.js';
import { renderMail } from './ui/screens/mail.js';
import { resolveMail, unreadCount } from './engine/mail.js';
import { signSponsor, cancelSponsor } from './engine/sponsor.js';
import { doAct, submitPetition } from './engine/region.js';
import { offerManager, fireManager, talkMgr, buyout } from './engine/manager.js';
import { tradeOpinions, tradeOpinionEffect } from './engine/clubhouse.js';
import { annualOffer, multiOffer, releaseNego, faMarketOffer, fairSalary, negoPreview } from './engine/contracts.js';
import { npcImg, playerImg } from './ui/portraits.js';
import { evaluateTrade, executeTrade } from './engine/trade.js';
import { addMoodEvent, moodLabel } from './engine/mood.js';
import { proceedToDraft, userGameToday, currentPostGame } from './engine/season.js';
import { settleFA } from './engine/market.js';
import { applyEnlist } from './engine/military.js';
import { startLearnPitch, startConvert, sendCamp } from './engine/training.js';
import { CLUB_COLORS } from './data/teams.js';
import { resolveEvent, acceptMission } from './engine/events.js';
import { signPlayer } from './engine/market.js';
import { assignNumber, induct, passHof } from './engine/hof.js';
import { upgradeSave } from './engine/migrate.js';
import { computeSynergies, SYNERGIES } from './engine/synergy.js';
import { BUILDINGS, SUBS, STAFF_ROLES, PERSONALITIES } from './data/club.js';
import { CAMP_LOCS, CAMP_THEMES } from './engine/camp.js';
import { autoLineup, autoPitching, autoAssignLevels, ensureLineupValid, canPromote, canDemote, teamOvr, battingOrder } from './engine/roster.js';
import { calcOvr } from './engine/player.js';
import { icon } from './ui/portraits.js';
import { gameDate } from './engine/calendar.js';
import { stadiumArt } from './ui/components.js';
import { showLearn, shortWhy } from './ui/screens/learn.js';
import { openPitchCall } from './ui/screens/pitchcall.js';
import { PROMOS, setPromo, upgradeMerch } from './engine/biz.js';
import { openInterview } from './ui/screens/story.js';
import { startGuide, guideOn, guideStep, guideFlag, guideTick, GUIDE } from './engine/guide.js';
import { openAnalysis } from './ui/screens/analysis.js';
function afterGameStory() { if (state?.pendingInterview && !isModalOpen()) setTimeout(() => { if (state.pendingInterview && !isModalOpen()) openInterview(); }, 900); }
import { backupToFile, restoreFromFile, restoreToEmptySlot } from './ui/backup.js';
let saveFailShown = 0;
window.addEventListener('savefail', () => { if (Date.now() - saveFailShown > 60000) { saveFailShown = Date.now(); toast('기기 저장 공간이 부족해 저장하지 못했어요. 구단 → 재정·설정에서 백업 파일로 저장하고, 안 쓰는 슬롯을 지워 주세요', 'bad'); } });
import { upgradeDept, assignScout, DEPTS, REGIONS } from './engine/front.js';
import { waivePlayer, claimWaiver, signDev, convertDev, secondDraftPick, capInfo, faGrade } from './engine/kborules.js';
import { planOf, startMech, REHAB, sendWinter } from './engine/dev2.js';

// ───────── 렌더링 ─────────
const PHASE_KO = { regular: '정규시즌', post: '포스트시즌', offseason: '오프시즌', contracts: '계약 협상', draft: '신인 드래프트', camp: '스프링캠프' };

function renderHud() {
  const hud = $('#hud');
  if (ui.live) { hud.innerHTML = `<div class="hud-top"><button class="iconbtn" data-act="leaveLive" aria-label="나가기">←</button><div class="hud-name"><h1>LIVE 중계</h1><small>${esc(state.teams[ui.live.awayId].name)} vs ${esc(state.teams[ui.live.homeId].name)}</small></div><button class="iconbtn" data-act="toggleSound" aria-label="소리">${soundOn() ? '🔊' : '🔇'}</button></div>`; return; }
  const t = userTeam(state);
  const syn = computeSynergies(state, t).list;
  const rank = standings(state).findIndex((s) => s.team.id === t.id) + 1;
  document.documentElement.style.setProperty('--team', t.color);
  document.documentElement.style.setProperty('--team-2', t.color2);
  hud.innerHTML = `
    <div class="hud-top">
      ${emblem(t, 38)}
      <div class="hud-name"><h1>${esc(t.name)}</h1><small>${state.season} ${PHASE_KO[state.phase] || ''} · ${gameDate(state).label} ${gameDate(state).icon}</small></div>
      <div class="led"><div><b>${t.w}</b><span>승</span></div><div><b>${t.l}</b><span>패</span></div><div><b>${rank}</b><span>위</span></div></div>
    </div>
    <div class="hud-meta"><span class="hm">${icon('money', 18)}<b>${formatMoney(t.cash)}</b></span><span class="hm">${icon('fans', 18)}<b>${formatFans(t.fans)}</b></span><span class="hm">⚾<b>${teamOvr(state, t)}</b></span><span class="grow"></span><button class="iconbtn hud-badge bellbtn" data-act="openNotif" aria-label="알림 센터">🔔${notifCount() ? `<em>${notifCount()}</em>` : ''}</button><button class="iconbtn hud-badge mailbtn" data-act="tab" data-tab="mail" aria-label="메일함">${icon('mail', 26)}${unreadCount(state) ? `<em>${unreadCount(state)}</em>` : ''}</button><button class="iconbtn" style="width:28px;height:28px;font-size:13px" data-act="toggleSound" aria-label="소리">${soundOn() ? '🔊' : '🔇'}</button></div>
    ${syn.length && ui.tab !== 'home' ? `<div class="hud-syn">${syn.map((k) => `<span>${SYNERGIES[k].icon} ${SYNERGIES[k].ko}</span>`).join('')}</div>` : ''}`;
}

// 화면에 맞는 배경음악: 중계는 응원 오르간, 그 외는 잔잔한 홈 테마
function syncBgm() {
  if (!state || !soundOn() || !musicOn()) return;
  bgm.play(ui.live ? 'game' : 'home');
}
let lastScreen = '';
function render() {
  syncBgm();
  // 다른 화면으로 넘어가면 접어 둔 시트를 다시 펴요 (접힌 채로 남으면 메뉴가 안 보여 눌러도 안 넘어가는 것처럼 보여요)
  { const k = `${ui.tab}|${ui.clubView}|${ui.leagueView}|${ui.devView}|${ui.rosterView}`; if (k !== lastScreen) { lastScreen = k; if (document.body.dataset.sheet) delete document.body.dataset.sheet; } }
  document.body.dataset.tab = ui.live ? 'live' : (state ? ui.tab : 'title');
  // 🚶 구단주 시점: 화면 전체를 조작 화면으로 (경영 메뉴를 보는 중이면 walk-sheet)
  document.body.classList.toggle('walkmode', !!(state && ui.walk && !ui.live));
  document.body.classList.toggle('walk-sheet', !!(state && ui.walk && ui.walkSheet && !ui.live));
  Promise.resolve().then(syncIsland); Promise.resolve().then(syncKoreaMap); Promise.resolve().then(syncDugout); // 구단 탭이면 3D 섬을 붙이고, 아니면 멈춰요
  const main = $('#main');
  if (!state) {
    $('#hud').hidden = true;
    $('#tabs').hidden = true;
    setScene(null);
    setSeason(null);
    main.innerHTML = renderTitle();
    if (title.creating) ensureGuard();
    return;
  }
  $('#hud').hidden = false;
  $('#tabs').hidden = !!ui.live;
  renderHud();
  if (state.ending) { $('#tabs').hidden = true; main.innerHTML = endingHtml(); return; }
  // 스카우트 원정 발굴 등 쌓인 언박싱을 차례로 보여줘요
  if (state.pendingReveals?.length && !ui.live && !isModalOpen() && !(state.recap && !state.recap.seen && state.phase === 'offseason')) {
    const items = state.pendingReveals.map((x) => ({ ...x, p: state.players[x.pid] })).filter((x) => x.p);
    state.pendingReveals = [];
    if (items.length) setTimeout(() => showRevealQueue(items), 450);
  }
  if (state.recap && !state.recap.seen && state.phase === 'offseason' && !ui.live) { state.recap.seen = true; setTimeout(() => openModal(recapHtml(), { sheet: true }), 300); }
  if (ui.live) {
    ensureGuard();
    setScene(null);
    setSeason(null);
    if (!$('#lv-canvas')) { main.innerHTML = liveShell(); mountLive(); }
    else updateLiveDom();
    return;
  }
  $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === ui.tab));
  const cg = centerGame();
  const cb = $('#tabs .tab-play');
  if (cb) {
    cb.classList.toggle('live', !!cg && ui.tab === 'home');
    cb.querySelector('span').textContent = cg ? (ui.tab === 'home' ? '경기 시작' : '경기') : '홈';
    cb.querySelector('.tabico').textContent = cg ? '⚾' : '🏝️';
  }
  if (guideOn(state)) {
    if (ui.tab === 'roster' && ui.rosterView === 'lineup') guideFlag(state, 'lineup');
    if (ui.tab === 'develop') guideFlag(state, 'develop');
    if (ui.tab === 'club') guideFlag(state, 'club');
    if (ui.tab === 'league' && ui.leagueView === 'learn') guideFlag(state, 'learn');
    if (state.prep) guideFlag(state, 'prep');
    for (const st of guideTick(state)) {
      if (st.id === 'finish') { toast('🎓 가이드를 모두 마쳤어요! 보너스 1억이 들어왔어요', 'big'); sfx.coin?.(); }
      else toast(`✅ 가이드: ${st.title} 완료`, 'good');
      save();
    }
  }
  const screens = { home: renderHome, roster: renderRoster, develop: renderDevelop, league: renderLeague, club: renderClub, mail: renderMail };
  main.innerHTML = (ui.walk && ui.walkSheet ? '<button class="walk-back" data-act="walkBack">🚶 다시 걷기</button>' : guideBanner()) + (screens[ui.tab] || renderHome)();
  if (!atRoot()) ensureGuard();
  document.documentElement.style.setProperty('--hudH', `${$('#hud').offsetHeight}px`);
  setScene(sceneFor(ui.tab));
  setSeason(gameDate(state).season);
  if (ui.tab === 'home' && lastPhase !== state.phase) window.scrollTo(0, 0);
  lastPhase = state.phase;
}
let lastPhase = null;
// 스크롤하면 상단 HUD를 얇게 접어서 본문 공간을 넓혀요
// 접을 때(90px 넘게 내림)와 펼 때(20px 안쪽)의 기준을 따로 둬요. 기준이 하나면 HUD가 줄어든 만큼 화면이 밀려 올라가
// 다시 펴지고, 펴지면 또 접히는 걸 끝없이 반복해서 아이폰에서 화면이 떨렸어요
{ let mini = false; addEventListener('scroll', () => { const v = mini ? scrollY > 20 : scrollY > 90; if (v !== mini) { mini = v; $('#hud')?.classList.toggle('mini', v); } }, { passive: true }); }
// 🚶 전체 화면 조작 중엔 페이지가 스크롤되지 않게 막아요 (아이폰은 body overflow:hidden만으론 끌려 내려가요). 아래에서 올라온 창·메뉴 안은 그대로 스크롤
document.addEventListener('touchmove', (e) => {
  const b = document.body;
  if (!b.classList.contains('walkmode') || b.classList.contains('walk-sheet')) return;
  if (e.target.closest?.('#modal, #wMenu, .cm-sheet')) return;
  if (e.cancelable) e.preventDefault();
}, { passive: false });
// 로비 말고 다른 탭에서는 위쪽 띠로 가이드를 보여줘요
function guideBanner() {
  const st = guideStep(state);
  if (!st || ui.tab === 'home') return '';
  return `<div class="guidebar"><span class="gi">${st.icon}</span><div class="grow"><b>가이드 ${state.guide.step + 1}/${GUIDE.length} · ${st.title}</b><p>${st.text}</p></div><button class="btn sm primary" data-act="guideGo">${st.cta}</button></div>`;
}
// 가운데 경기 버튼: 오늘 우리 경기가 있으면 경기, 없으면 홈
function centerGame() {
  if (state.phase === 'regular') return userGameToday(state);
  if (state.phase === 'post') { const sg = currentPostGame(state); const u = state.userTeamId; return sg && (sg.home === u || sg.away === u) ? sg : null; }
  return null;
}

// 탭마다 장소 배경: 홈=우리 구장, 선수단=클럽하우스, 육성=2군 훈련장, 리그=관중석, 구단=구단주실, 메일=계약 책상
function sceneFor(tab) {
  const t = userTeam(state);
  const ph = state.phase;
  if (tab === 'home') {
    if (ph === 'regular' || ph === 'post') {
      const sg = ph === 'regular' ? userGameToday(state) : currentPostGame(state);
      if (sg && sg.home !== t.id) return stadiumArt(state.teams[sg.home], false);
    }
    if (ph === 'draft') return 'draft';
    if (ph === 'camp') return 'camp';
    if (ph === 'contracts') return 'contract';
    if (ph === 'offseason') return 'awards';
    if (gameDate(state).season === 'winter') return 'winter';
    if (ph === 'post') return 'crowd';
    return `stadium${Math.max(1, Math.min(5, t.buildings?.stadium?.lv || 1))}`;
  }
  if (tab === 'club') return { map: 'stadium1', biz: 'crowd', front: 'office', facility: 'stadium' + Math.max(1, Math.min(5, t.buildings?.stadium?.lv || 1)), staff: 'meeting', sponsor: 'press', market: 'airport', trade: 'meeting', hof: 'hof', museum: 'hof', achv: 'awards', finance: 'office' }[ui.clubView || 'map'] || 'office';
  if (tab === 'roster' && ui.rosterView === 'futures') return 'futures';
  return { roster: 'clubhouse', develop: 'gym', league: 'crowd', mail: 'contract' }[tab] || 'stadium1';
}
// 계절 효과: 배경 색감 + 날리는 입자(벚꽃잎·햇살·낙엽·눈)
let seasonCur = null;
function setSeason(season) {
  const fx = $('#seasonfx'), box = $('#scene');
  if (!fx || season === seasonCur) return;
  seasonCur = season;
  if (box) box.className = box.className.replace(/\bseason-\w+/g, '').trim() + (season ? ` season-${season}` : '');
  fx.className = season ? `fx-${season}` : '';
  if (!season || matchMedia('(prefers-reduced-motion: reduce)').matches) { fx.innerHTML = ''; return; }
  const n = season === 'summer' ? 10 : 16;
  let h = '';
  for (let i = 0; i < n; i++) {
    const left = Math.round(Math.random() * 100), dur = (season === 'winter' ? 9 : season === 'summer' ? 7 : 11) + Math.random() * 6;
    const delay = -Math.random() * dur, size = 0.6 + Math.random() * 0.8;
    h += `<i style="left:${left}%;animation-duration:${dur.toFixed(1)}s;animation-delay:${delay.toFixed(1)}s;--s:${size.toFixed(2)}"></i>`;
  }
  fx.innerHTML = h;
}
let sceneCur = null, sceneFlip = 0;
function setScene(name) {
  const box = $('#scene');
  if (!box) return;
  if (!name) { box.classList.remove('on'); sceneCur = null; return; }
  box.classList.add('on');
  if (name === sceneCur) return;
  sceneCur = name;
  const layers = box.children;
  const next = layers[sceneFlip ^ 1], prev = layers[sceneFlip];
  next.style.backgroundImage = 'none'; // v7: 일러스트 배경 대신 블록 무늬(css)
  next.classList.add('on'); prev.classList.remove('on');
  sceneFlip ^= 1;
}
setRenderer(render);

// ───────── 뒤로가기: 폰의 뒤로 버튼·제스처를 게임 안에서 처리 ─────────
// 창 → 구단 세부 화면 → 다른 탭 → 로비 순서로 한 단계씩 돌아가요. 로비에서 한 번 더 누르면 게임을 나가요.
let navGuard = false;
function ensureGuard() { if (!navGuard) { try { history.pushState({ g: Date.now() }, ''); navGuard = true; } catch { /* noop */ } } }
const atRoot = () => !state ? !title.creating : (!isModalOpen() && !ui.live && ui.tab === 'home');
function appBack() {
  if (isModalOpen()) { closeModal(); return true; }
  if (!state) { if (title.creating) { title.creating = false; render(); return true; } return false; }
  if (ui.live) { confirmBox('중계를 끝내고 이 경기를 끝까지 자동으로 진행할까요?', '자동 진행', () => finishLive()); return true; }
  if (ui.tab === 'club' && ui.clubView && ui.clubView !== 'map') { ui.clubView = 'map'; render(); window.scrollTo(0, 0); return true; }
  if (ui.tab !== 'home') { ui.tab = 'home'; ui.lineupSel = null; render(); window.scrollTo(0, 0); return true; }
  return false;
}
window.addEventListener('popstate', () => {
  navGuard = false;
  if (appBack() && !atRoot()) ensureGuard();
});
setNavHook(() => ensureGuard());

function commit(msg, tone) {
  save();
  render();
  if (msg) toast(msg, tone);
}

// ───────── 진행 ─────────
function userResultToast(res) {
  if (!res) return;
  const { sg, g } = res;
  const uid = state.userTeamId;
  const mine = sg.home === uid ? g.home.runs : g.away.runs;
  const th = sg.home === uid ? g.away.runs : g.home.runs;
  toast(`${mine > th ? '승리' : mine < th ? '패배' : '무승부'} ${mine}:${th}`, mine > th ? 'good' : mine < th ? 'bad' : 'info');
}

function simDays(n) {
  let last = null;
  let wins = 0, losses = 0;
  for (let i = 0; i < n && state.phase === 'regular'; i++) {
    if (i > 0 && (state.pendingEvent || state.ending)) break;
    const r = simDay(state);
    if (r) {
      last = r;
      const uid = state.userTeamId;
      const mine = r.sg.home === uid ? r.g.home.runs : r.g.away.runs;
      const th = r.sg.home === uid ? r.g.away.runs : r.g.home.runs;
      if (mine > th) wins++; else if (mine < th) losses++;
    }
  }
  save();
  render();
  window.scrollTo(0, 0);
  if (n > 1) state.pendingInterview = null; else afterGameStory();
  if (n > 1) toast(`${wins + losses}경기 진행: ${wins}승 ${losses}패${state.pendingEvent ? ' — 확인할 이슈가 있어요' : ''}`, wins >= losses ? 'good' : 'bad');
  else userResultToast(last);
  if (state.phase === 'post') toast('정규시즌 종료! 포스트시즌이 시작됐어요', 'big');
}

// 빠른 진행 + 승부처 개입
function quickGame() {
  if (state.settings.clutch === false) {
    if (state.phase === 'post') { userResultToast(simDay(state)); return commit(); }
    return simDays(1);
  }
  const g = prepareUserLiveGame(state);
  if (!g) { if (state.phase === 'post') { userResultToast(simDay(state)); return commit(); } return simDays(1); }
  ui.qs = g;
  continueQuick();
}
function continueQuick() {
  const g = ui.qs;
  if (!g) return;
  let guard = 0;
  while (!g.over && guard++ < 500) {
    if (!g.noClutch && isClutch(state, g)) { showClutch(g, continueQuick); return; }
    stepPA(state, g);
  }
  ui.qs = null;
  const res = simDay(state, { liveGame: g });
  save(); render(); window.scrollTo(0, 0);
  userResultToast(res);
  afterGameStory();
  if (state.phase === 'post' && !state.post?.champion) toast('포스트시즌 진행 중', 'big');
}
// 승부처 VS 컷인: 투수(왼쪽) vs 타자(오른쪽)
function vsCut(g) {
  const b = currentBatter(state, g), p = currentPitcher(state, g);
  if (!b || !p) return '';
  const dsd = g.top ? g.home : g.away;
  const pt = state.teams[g.top ? g.homeId : g.awayId], bt = state.teams[g.top ? g.awayId : g.homeId];
  const slot = (g.top ? g.away : g.home).idx % 9 + 1;
  const tb = g.stats?.[b.id]?.bat;
  const today = tb && tb.ab ? `오늘 ${tb.ab}타수 ${tb.h}안타` : '';
  const bl = batLine(b.cur.bat);
  const hot = b.form?.streak === 'hot' ? ' 🔥' : b.form?.streak === 'cold' ? ' 🧊' : '';
  const role = p.pos === 'SP' ? '선발' : pt.closer === p.id ? '마무리' : '불펜';
  const mine = userBatting(state, g) ? 'r' : 'l';
  return `<div class="vscut" aria-hidden="false">
    <div class="vc l ${mine === 'l' ? 'mine' : ''}" style="--vc:${pt.color}"><img src="${playerImg(p)}" alt=""><span class="tag">${role} · ${esc(pt.short)}<b>${esc(p.name)}</b>${velocityKmh(p.r.velo)}km · 투구 ${dsd.pc}</span></div>
    <div class="vc r ${mine === 'r' ? 'mine' : ''}" style="--vc:${bt.color}"><img src="${playerImg(b)}" alt=""><span class="tag">${slot}번 타자 · ${esc(bt.short)}<b>${esc(b.name)}${hot}</b>${b.cur.bat.pa ? `${fmtAvg(bl.avg)} · ${b.cur.bat.hr}홈런` : '기록 없음'}${today ? `<br>${today}` : ''}</span></div>
    <b class="vsbig">VS</b>
  </div>`;
}
const CLUTCH_SEC = 8;
function clutchCall(g) {
  const tn = state.teams[state.userTeamId]?.name || '우리 팀';
  const bat = (g.top ? g.awayId : g.homeId) === state.userTeamId;
  const full = g.bases.every(Boolean), diff = Math.abs(g.home.runs - g.away.runs);
  const pool = bat
    ? [full ? '만루입니다! 여기서 한 방이면 ' + tn + '의 경기예요!' : '득점권 찬스! 이 기회 놓치면 안 됩니다!', '감독님의 한 수가 필요한 순간입니다!', diff === 0 ? '동점 상황, ' + tn + ' 벤치가 움직일까요?' : tn + ', 지금이 승부처예요!']
    : [full ? '만루 위기! 우리 ' + tn + ' 마운드가 버텨야 합니다!' : '실점 위기! 여기서 막아야 합니다!', '벤치의 선택이 경기를 가릅니다!', tn + ' 수비, 집중해야 할 순간입니다!'];
  return pool[(g.inning * 3 + g.outs + g.home.runs + g.away.runs) % pool.length];
}
export function showClutch(g, cb) {
  const opts = clutchOptions(state, g);
  const tc = tacticCards(state, g);
  ui.clutchOpts = opts;
  ui.clutchCb = cb;
  sfx.cheer(0.06, 1);
  const recent = g.log.slice(-4).filter((e) => !['half', 'info'].includes(e.type)).map((e) => `<li>${esc(e.text)}</li>`).join('');
  const home = state.teams[g.homeId], away = state.teams[g.awayId];
  openModal(`<div class="clutch">
    ${vsCut(g)}
    <span class="small amber">⚡ 승부처</span>
    <p class="bcq"><b>캐스터</b> ${esc(clutchCall(g))}</p>
    <h2 class="disp">${esc(away.short)} ${g.away.runs} : ${g.home.runs} ${esc(home.short)}</h2>
    <p class="small">${esc(clutchSituation(state, g))}</p>
    ${recent ? `<ul class="news mt small">${recent}</ul>` : ''}
    <div class="tcards mt"><span class="small">🃏 작전 카드</span>${Array.from({ length: tc.left + tc.used }, (_, i) => `<i class="${i < tc.left ? 'on' : ''}"></i>`).join('')}<span class="tiny muted">${tc.left}장 남음 · 이번 시리즈</span></div>
    ${state.settings.clutchTimer === false ? '' : `<div class="ctimer"><i style="animation-duration:${CLUTCH_SEC}s"></i><span>${CLUTCH_SEC}초 안에 결정!</span></div>`}
    <p class="small muted mt">감독님, 어떻게 할까요?</p>
    ${opts.map((o, i) => `<button class="choice ${o.card && !tc.left ? 'off' : ''}" data-act="clutchPick" data-i="${i}" ${o.card && !tc.left ? 'disabled' : ''}><b>${o.card ? '🃏 ' : ''}${esc(o.label)}</b>${o.sub ? `<span>${esc(o.sub)}</span>` : ''}${o.learn ? `<span class="why">💡 ${esc(shortWhy(o.learn))}</span>` : ''}</button>`).join('')}
    <button class="btn sm ghost block mt" data-act="clutchOff">이 경기는 그만 묻기</button>
  </div>`, { sheet: false, onClose: () => { clearTimeout(ui.clutchT); const c = ui.clutchCb; ui.clutchCb = null; if (c) setTimeout(c, 60); } });
  clearTimeout(ui.clutchT);
  if (state.settings.clutchTimer !== false) {
    ui.clutchT = setTimeout(() => {
      if (ui.clutchOpts !== opts || !ui.clutchCb) return;
      const btns = document.querySelectorAll('.clutch .choice');
      if (btns.length) { toast('⏱ 시간 초과! 그대로 맡겼어요', 'bad'); btns[btns.length - 1].click(); }
    }, CLUTCH_SEC * 1000);
  }
}
window.__showClutch = showClutch;

function finishLive() {
  const g = ui.live;
  unmountLive();
  ui.live = null;
  if (!g.over) simToEnd(state, g);
  const res = simDay(state, { liveGame: g });
  save();
  ui.tab = 'home';
  render();
  window.scrollTo(0, 0);
  userResultToast(res);
  afterGameStory();
}

// ───────── 액션 ─────────
function startWatch() {
  const g = prepareUserLiveGame(state);
  if (!g) { toast('지금은 경기를 시작할 수 없어요', 'bad'); return; }
  ui.live = g;
  sfx.click();
  render();
  window.scrollTo(0, 0);
}
registerActions({
  closeModal: () => closeModal(),
  centerTab: () => {
    try { navigator.vibrate?.(12); } catch (e) { /* 진동 미지원 */ }
    sfx.click();
    if (ui.tab === 'home') {
      if (centerGame()) return startWatch();
      return toast(state.phase === 'post' ? '우리 팀 경기가 없어요. 포스트시즌은 아래 버튼으로 진행해요' : '오늘은 우리 경기가 없어요', 'info');
    }
    ui.tab = 'home'; ui.lineupSel = null; render(); window.scrollTo(0, 0);
  },
  tab: (d) => { if (d.tab === 'league' && ui.tab !== 'league' && !d.keep) ui.leagueView = 'map'; ui.tab = d.tab; ui.lineupSel = null; ui.world = false; ui.walk = false; ui.walkSheet = false; render(); window.scrollTo(0, 0); },
  continueGame: () => { load(); upgradeSave(state); fillUserFirstTeam(state); save(); render(); },
  loadSlot: (d) => { setSlot(Number(d.n)); if (load()) { upgradeSave(state); fillUserFirstTeam(state); save(); ui.tab = 'home'; render(); window.scrollTo(0, 0); } else toast('세이브를 불러오지 못했어요', 'bad'); },
  newSlot: (d) => { title.creating = true; title.slot = Number(d.n); render(); window.scrollTo(0, 0); },
  backTitle: () => { title.creating = false; render(); },
  deleteSlot: (d) => confirmBox(`슬롯 ${d.n}의 진행을 삭제할까요? 되돌릴 수 없어요.`, '삭제', () => { setSlot(Number(d.n)); wipe(); render(); }, 'danger'),
  toTitle: () => { save(); setState(null); title.creating = false; render(); window.scrollTo(0, 0); },

  // 홈
  simGame: () => quickGame(),
  clutchPick: (d) => {
    const o = ui.clutchOpts?.[Number(d.i)];
    if (o?.manual) {
      const cb = ui.clutchCb; ui.clutchCb = null;
      closeModal();
      openPitchCall(ui.qs || ui.live, cb);
      return;
    }
    if (o?.card) { const g0 = ui.qs || ui.live; if (g0 && !useCard(state, g0)) return toast('이번 시리즈 작전 카드를 다 썼어요', 'bad'); }
    if (o) o.act();
    sfx.click();
    closeModal();
    const cb = ui.clutchCb; ui.clutchCb = null;
    if (cb) setTimeout(cb, 60);
  },
  clutchOff: () => {
    if (ui.qs) ui.qs.noClutch = true;
    if (ui.live) ui.live.noClutch = true;
    closeModal();
    const cb = ui.clutchCb; ui.clutchCb = null;
    if (cb) setTimeout(cb, 60);
  },
  simDays: (d) => { if (isModalOpen()) closeModal(); simDays(Number(d.n)); },
  watchGame: () => startWatch(),
  liveFinish: () => finishLive(),
  leaveLive: () => confirmBox('중계를 끝내고 이 경기를 끝까지 자동으로 진행할까요?', '자동 진행', () => finishLive()),
  toggleSound: () => { const on = toggleSound(); if (!on) bgm.stop(); sfx.click(); syncBgm(); renderHud(); render(); },
  toggleVoice: () => { toggleVoice(); sfx.click(); render(); },
  testVoice: () => { say('homerun', { force: true }); setTimeout(() => say('out', { force: true }), 1100); setTimeout(() => { say('boo', { force: true }); }, 1900); },
  toggleMusic: () => { const on = toggleMusic(); if (on) syncBgm(); sfx.click(); render(); },
  resolveEvent: (d) => {
    const msg = resolveEvent(state, Number(d.i));
    sfx.click();
    if (isModalOpen()) closeModal();
    commit(msg, 'big');
  },
  acceptMission: (d) => {
    const m = acceptMission(state, d.id);
    if (m) { sfx.coin(); if (isModalOpen()) closeModal(); commit(`미션 수락: ${m.title}`, 'good'); }
  },
  synInfo: (d) => toast(`${SYNERGIES[d.k].icon} ${SYNERGIES[d.k].ko}: ${SYNERGIES[d.k].desc}`),
  facSel: (d) => { ui.facSel = d.v; render(); },
  clubView: (d) => { ui.clubView = d.v; render(); window.scrollTo(0, 0); },
  finTab: (d) => { ui.finTab = d.v; render(); },
  upgradeBld: (d) => {
    const t = userTeam(state);
    const next = bNext(t, d.k);
    confirmBox(`${BUILDINGS[d.k].ko}을(를) <b>${esc(next.title)}</b>(으)로 증축할까요?<br><span class="muted small">비용 ${formatMoney(next.cost)} · ${next.weeks}주 · 부속시설 칸 ${next.slots}개</span>`, '착공', () => {
      const r = upgradeBuilding(state, t, d.k);
      if (r.ok) sfx.coin();
      commit(r.msg, r.ok ? 'good' : 'bad');
    });
  },
  slotSheet: (d) => openModal(slotSheetHtml(d.k)),
  subSheet: (d) => openModal(subSheetHtml(d.k)),
  buildSub: (d) => {
    const r = buildSub(state, userTeam(state), d.k);
    if (r.ok) { sfx.coin(); closeModal(); }
    commit(r.msg, r.ok ? 'good' : 'bad');
  },
  staffMarket: (d) => openModal(staffMarketHtml(d.r)),
  hireStaff: (d) => {
    const r = hireStaff(state, userTeam(state), d.id);
    if (r.ok) { sfx.levelup(); closeModal(); }
    commit(r.msg, r.ok ? 'good' : 'bad');
  },
  mgrOffer: (d) => {
    const r = offerManager(state, d.id, { raise: !!d.raise });
    if (r.ok) { sfx.levelup(); closeModal(); commit(r.msg, 'good'); return; }
    toast(r.msg, r.refused ? 'bad' : 'info'); save(); openModal(staffMarketHtml('manager'), { keepScroll: true });
  },
  upgradeCheer: () => { const err = upgradeCheer(state); if (err) return toast(err, 'bad'); sfx.coin?.(); commit('📣 응원단을 키웠어요!', 'good'); },
  makeSong: (d) => { const r = makeSong(state, d.pid); if (r.msg) commit(r.msg, r.ok ? 'good' : 'bad'); },
  pwaInstall: async () => { const ok = await promptInstall(); toast(ok ? '홈 화면에 설치됐어요! 📲' : '설치를 취소했어요', ok ? 'good' : 'info'); render(); },
  tripGo: (d) => { const r = startTrip(state, d.k); if (!r.ok) return toast(r.msg, 'bad'); sfx.coin?.(); commit(r.msg, 'good'); },
  dexF: (d) => { ui.dexF = d.v; render(); },
  titleSheet: () => openModal(titleSheetHtml(), { sheet: true }),
  setTitle: (d) => { state.ownerTitle = d.k; save(); closeModal(); render(); },
  mgrTalk: (d) => { const r = talkMgr(state, d.k); commit(r.msg, r.ok ? 'good' : 'bad'); },
  mgrFire: () => { const m = userTeam(state).staff.manager; if (!m) return; confirmBox(`${m.name} 감독을 해임할까요? 남은 계약에 대한 위약금 ${formatMoney(buyout(m))}을 내야 하고, 감독을 자주 바꾸면 다음 후보들이 꺼려요.`, '해임', () => { const pen = fireManager(state); commit(`감독 해임 (위약금 ${formatMoney(pen)})`, 'bad'); }, 'danger'); },
  signSponsor: (d) => { const r = signSponsor(state, d.id); if (r.ok) sfx.coin(); commit(r.msg, r.ok ? 'good' : 'bad'); },
  cancelSponsor: (d) => confirmBox('계약을 해지하면 시즌 금액의 30%를 위약금으로 내야 해요. 해지할까요?', '해지', () => { const fee = cancelSponsor(state, d.s); commit(`계약 해지 (위약금 ${formatMoney(fee || 0)})`); }, 'danger'),
  signPlayer: (d) => {
    const r = signPlayer(state, userTeam(state), d.pid, assignNumber);
    if (r.ok) closeModal();
    commit(r.msg, r.ok ? 'good' : 'bad');
    const p = state.players[d.pid];
    if (r.ok && p) showReveal(p, { title: p.foreign ? '외국인 선수 영입' : '새 선수 영입', sub: `연봉 ${formatMoney(p.salary)}` });
  },
  faSheet: (d) => { if (isContested(state.players[d.pid]) && openAuction(d.pid)) return; negStart(d.pid, 'fa'); openModal(offerSheet()); },
  negoSheet: (d) => { negStart(d.pid, 'nego'); openModal(offerSheet()); },
  offerYears: (d) => { ui.neg.yrs = Number(d.v); openModal(offerSheet(), { keepScroll: true }); },
  negStep: (d) => { const n = ui.neg; n.sal = Math.max(100, Math.round((n.sal + n.ask * Number(d.d)) / 100) * 100); openModal(offerSheet(), { keepScroll: true }); },
  negIncChk: (d) => { ui.neg.inc = !!d.checked; openModal(offerSheet(), { keepScroll: true }); },
  negStartChk: (d) => { ui.neg.starter = !!d.checked; openModal(offerSheet(), { keepScroll: true }); },
  negCounter: () => { if (ui.neg.counter) { ui.neg.sal = ui.neg.counter; doOffer(true); } },
  makeOffer: () => doOffer(false),
  nego: (d) => { const msg = annualOffer(state, d.pid, d.m); commit(msg); },
  negoAll: (d) => {
    let n = 0;
    for (const it of state.nego.items) {
      if (it.status !== 'pending') continue;
      if (d.m === 'stay') { if (it.kind === 'stay' && multiOffer(state, it.pid, it.demand, it.years || 1).ok) n++; }
      else if (it.kind === 'annual') { annualOffer(state, it.pid, d.m); n++; }
    }
    commit(`${n}명 연봉 계약 완료`, 'good');
  },
  negoRelease: (d) => confirmBox(`${esc(state.players[d.pid].name)}을(를) 놓아줄까요? FA 시장으로 나가요.`, '놓아주기', () => { releaseNego(state, d.pid); commit(); }),
  proceedDraft: () => {
    proceedToDraft(state);
    const st = advanceDraftToUser(state);
    if (st === 'done') finishDraft(state);
    commit('FA 시장이 열리고 드래프트가 시작됐어요. FA 영입은 구단 > 영입에서!', 'big');
  },
  promotion: (d) => { state.pendingPromotion = d.v === '1' ? state.promotionOffer : null; commit(d.v === '1' ? '승격을 수락했어요. 캠프가 끝나면 새 리그에서 시작해요!' : '현재 리그에 남기로 했어요.', 'big'); },
  toggleBlock: (d) => { const p = state.players[d.pid]; p.tradeBlock = !p.tradeBlock; save(); openModal(renderPlayer(p.id)); render(); toast(p.tradeBlock ? '트레이드 블록에 올렸어요' : '트레이드 블록에서 내렸어요'); },
  makeCaptain: (d) => {
    const t = userTeam(state);
    const p = state.players[d.pid];
    const prev = t.captain && state.players[t.captain];
    if (prev && prev.id !== p.id) addMoodEvent(prev, '주장 교체', -6, 4);
    t.captain = p.id; addMoodEvent(p, '주장 임명', 10, 5);
    save(); openModal(renderPlayer(p.id)); render(); toast(`${p.name} 주장 임명`, 'good');
  },
  mailReadAll: () => { for (const m of state.inbox || []) if (m.resolved) m.read = true; save(); render(); },
  openMail: (d) => {
    ui.mailOpen = d.id || null;
    const m = (state.inbox || []).find((x) => x.id === d.id);
    if (m) m.read = true;
    save(); render(); window.scrollTo(0, 0);
  },
  answerMail: (d) => {
    const msg = resolveMail(state, d.id, Number(d.i));
    const m = state.inbox.find((x) => x.id === d.id);
    if (m) m.result = msg;
    sfx.click();
    commit(msg || '답장을 보냈어요', 'good');
  },
  enlist: (d) => { const r = applyEnlist(state, d.pid, d.t); commit(r.msg, r.ok ? 'good' : 'bad'); },
  learnPitch: (d) => { const p = state.players[d.pid]; startLearnPitch(p, d.t); save(); openModal(renderPlayer(p.id)); toast(`${p.name} 신구종 연마 시작`); },
  convertPos: (d) => { const p = state.players[d.pid]; startConvert(p, d.t); save(); openModal(renderPlayer(p.id)); toast(`${p.name} 포지션 전향 훈련 시작`); },
  stopSpecial: (d) => { const p = state.players[d.pid]; p.learning = null; p.convert = null; p.focus = 'balanced'; save(); openModal(renderPlayer(p.id)); },
  sendCamp: (d) => { const p = state.players[d.pid]; const r = sendCamp(state, userTeam(state), p, d.k); if (r.ok) { sfx.coin(); closeModal(); } commit(r.msg, r.ok ? 'good' : 'bad'); },
  setUniform: (d) => {
    const t = userTeam(state);
    t.uniform = t.uniform || {};
    if (d.k === 'color') { const c = CLUB_COLORS[Number(d.v)]; t.color = c.primary; t.color2 = c.secondary; }
    else t.uniform[d.k] = d.v;
    commit();
  },
  learn: (d) => showLearn(d.k),
  setPlan: (d) => { const t = userTeam(state); t.plan = [...planOf(t)]; t.plan[Number(d.i)] = d.v; commit(); },
  startMech: (d) => { const p = state.players[d.pid]; const err = startMech(p, d.t); if (err) return toast(err, 'bad'); save(); openModal(renderPlayer(p.id)); toast(`${p.name} 폼 교정 시작`, 'good'); },
  toggleInnCap: (d) => { const p = state.players[d.pid]; p.innCap = d.checked; save(); toast(d.checked ? `${p.name} 이닝 관리 ON` : `${p.name} 이닝 관리 OFF`); },
  setRehab: (d) => { const p = state.players[d.pid]; if (p?.injury) p.injury.plan = d.v; commit(`${p.name} 재활: ${REHAB[d.v].ko}`); },
  sendWinter: (d) => { const err = sendWinter(state, d.pid, d.k); if (err) return toast(err, 'bad'); commit(); },
  claimWaiver: (d) => { const err = claimWaiver(state, d.pid); if (err) return toast(err, 'bad'); fillUserFirstTeam(state); commit(`${state.players[d.pid].name} 웨이버 클레임 성공!`, 'good'); showReveal(state.players[d.pid], { title: '📋 웨이버 클레임 성공', sub: '2군으로 합류' }); },
  signDev: (d) => { const err = signDev(state, d.pid); if (err) return toast(err, 'bad'); commit(`${state.players[d.pid].name} 육성선수 계약`, 'good'); },
  convertDev: (d) => { const err = convertDev(state, d.pid); if (err) return toast(err, 'bad'); save(); openModal(renderPlayer(d.pid)); render(); toast(`${state.players[d.pid].name} 정식 선수 전환!`, 'good'); },
  secondPick: (d) => { const err = secondDraftPick(state, d.pid); if (err) return toast(err, 'bad'); commit(`2차 드래프트: ${state.players[d.pid].name} 지명`, 'good'); },
  allStarSeen: () => { if (state.allStar) state.allStar.seen = true; commit(); },
  upgradeDept: (d) => { const err = upgradeDept(state, d.k); if (err) return toast(err, 'bad'); sfx.coin?.(); commit(`${DEPTS[d.k].ko} Lv.${userTeam(state).front[d.k]} 확장!`, 'good'); },
  scoutAssign: (d) => { assignScout(state, Number(d.slot), d.value); commit(d.value ? `스카우트를 ${REGIONS[d.value].ko}에 보냈어요` : '스카우트 대기'); },
  learnClose: () => document.querySelector('.learnpop')?.remove(),
  natSeen: () => { if (state.natLast) state.natLast.seen = true; commit(); },
  toggleClutch: (d) => { state.settings.clutch = d.checked; commit(d.checked ? '승부처 알림 켜짐' : '승부처 알림 꺼짐'); },
  setDifficulty: (d) => { state.settings.difficulty = d.v; commit('난이도 변경'); },
  tradeTeam: (d) => { ui.trade = { otherId: d.id || null, give: [], get: [], cash: 0 }; render(); },
  tradeGet: (d) => { const tr = ui.trade; tr.get = tr.get.includes(d.pid) ? tr.get.filter((x) => x !== d.pid) : [...tr.get, d.pid]; render(); },
  tradeGive: (d) => { const tr = ui.trade; tr.give = tr.give.includes(d.pid) ? tr.give.filter((x) => x !== d.pid) : [...tr.give, d.pid]; render(); },
  tradeCash: (d) => { const tr = ui.trade; tr.cash = Math.max(0, Math.min(userTeam(state).cash, tr.cash + Number(d.d))); render(); },
  tradePropose: () => {
    const tr = ui.trade;
    const ev = evaluateTrade(state, tr.otherId, tr.give, tr.get, tr.cash);
    if (!ev.ok) { toast(ev.msg, 'bad'); return; }
    const names = tr.get.map((id) => state.players[id].name).join(', ');
    const note = tradeOpinionEffect(state, tradeOpinions(state, tr.give, tr.get), true);
    executeTrade(state, tr.otherId, tr.give, tr.get, tr.cash);
    state.flags = state.flags || {}; state.flags.traded = true;
    ui.trade = { otherId: tr.otherId, give: [], get: [], cash: 0 };
    sfx.levelup();
    commit(`트레이드 성사! ${names} 영입${note}`, 'big');
  },
  hofInduct: (d) => {
    const e = induct(state, d.id, d.n === '1');
    if (e) { sfx.homerun(); commit(`🏛️ ${e.name} 명예의 전당 헌액!${d.n === '1' ? ` 등번호 ${e.num} 영구결번` : ''}`, 'big'); }
  },
  hofPass: (d) => { passHof(state, d.id); commit(); },
  simPost: (d) => {
    if (d.all === '1') {
      let guard = 0;
      while (state.phase === 'post' && guard++ < 40) {
        const r = simDay(state);
        if (r) { userResultToast(r); break; }
      }
    } else userResultToast(simDay(state));
    commit();
  },
  showBox: () => openModal(boxModal()),
  startOffseason: () => {
    runOffseasonStart(state);
    window.scrollTo(0, 0);
    commit('은퇴·노화 반영 완료. 연봉·FA 협상을 시작하세요', 'big');
    const rets = (state.retired || []).filter((e) => e.wasUser && e.retiredSeason === state.season && (e.userSeasons || 0) >= 1);
    const showRets = () => { if (rets.length) showRetireCeremony(rets); };
    const ah = state.history?.at(-1);
    if (ah?.season === state.season - 1 || ah?.season === state.season) setTimeout(() => showAwardsCeremony(ah, showRets), 400); else setTimeout(showRets, 400);
  },

  // 드래프트
  draftType: (d) => { ui.draftType = d.v; render(); },
  draftThis: (d) => { closeModal(); doDraft(d.pid); },
  draftAuto: () => doDraft(aiDraftChoice(state, state.userTeamId)),
  draftSkip: () => doDraft(null),
  finishDraft: () => { finishDraft(state); commit('드래프트 완료! 신인들이 2군에 합류했어요', 'good'); },
  runCamp: () => {
    const t = userTeam(state);
    const before = Object.fromEntries(t.roster.map((id) => [id, calcOvr(state.players[id])]));
    runCampAndStartSeason(state);
    const ups = userTeam(state).roster.map((id) => state.players[id]).filter((p) => before[p.id] != null)
      .map((p) => ({ p, d: calcOvr(p) - before[p.id] })).sort((a, b) => b.d - a.d).slice(0, 6);
    commit(`${state.season} 시즌 개막!`, 'big');
    const cr = state.campResult || {};
    const nm = (x) => (x && state.players[x.pid] ? `<button class="mp-card" data-act="openPlayer" data-pid="${x.pid}"><span class="grow"><b>${esc(state.players[x.pid].name)}</b><small>${state.players[x.pid].age}세 · ${state.players[x.pid].level === 1 ? '1군' : '2군'} · OVR ${calcOvr(state.players[x.pid])} (+${x.d})</small></span><span class="mp-r"><i>›</i></span></button>` : '');
    const L = CAMP_LOCS[cr.loc] || CAMP_LOCS.home, pn = (id) => esc(state.players[id]?.name || '');
    const weeks = (cr.weeks || []).map((w, i) => `<li style="animation-delay:${0.25 + i * 0.35}s"><b>${w.w}주차</b><span>${w.top ? `🔥 ${pn(w.top.pid)} +${w.top.d}` : '꾸준히 훈련'}${w.inj.length ? ` · 🩹 ${w.inj.map((x) => `${pn(x.pid)} ${esc(x.n)}`).join(', ')}` : ''}</span><em>${w.gain >= 0 ? '+' : ''}${w.gain}</em></li>`).join('');
    openModal(`<h2 class="disp" style="font-size:22px">${L.icon} 스프링캠프 결과</h2>
      <p class="small muted">${esc(L.ko)} · ${CAMP_THEMES[cr.theme]?.icon || ''} ${esc(CAMP_THEMES[cr.theme]?.ko || '')}${cr.avg0 != null ? ` · 팀 평균 능력치 <b>${cr.avg0} → ${cr.avg1}</b>` : ''}</p>
      ${weeks ? `<ol class="campweeks mt">${weeks}</ol><p class="tiny faint">오른쪽 숫자는 캠프 시작 대비 팀 평균 능력치 변화예요. 이 성장은 그대로 새 시즌에 반영돼요.</p>` : ''}
      ${cr.mvp ? `<p class="small amber mt">🏅 캠프 MVP</p>${nm(cr.mvp)}` : ''}${cr.star ? `<p class="small amber mt">🌟 깜짝 스타 (2군)</p>${nm(cr.star)}<p class="tiny muted">1군에 올려 기회를 줘 보세요.</p>` : ''}${cr.mlb?.length ? `<p class="small good mt">🇺🇸 MLB 교류로 ${esc(cr.mlb.join(', '))} 잠재력이 올랐어요</p>` : ''}
      <p class="small muted mt">가장 많이 성장한 선수</p>
      <div class="plist mt">${ups.map(({ p, d }) => `<button class="prow" data-act="openPlayer" data-pid="${p.id}"><div class="grow"><div class="nm">${esc(p.name)}</div><div class="meta">${p.age}세 · ${p.level === 1 ? '1군' : '2군'}</div></div><b>${calcOvr(p)}</b><span class="${d >= 0 ? 'delta-up' : 'delta-dn'}">${d >= 0 ? '+' : ''}${d}</span></button>`).join('')}</div>
      <button class="btn primary block mt" data-act="closeModal">시즌 시작</button>`);
  },

  // 선수
  openPlayer: (d) => openModal(renderPlayer(d.pid, { draft: d.draft === '1' })),
  // 구단주 산책: 섬에서 선수에게 다가가 말을 걸어요
  ownerTalk: (d) => {
    const p = state.players[d.pid]; if (!p) return;
    const P = PERSONALITIES[p.personality] || PERSONALITIES.diligent, ml = moodLabel(p.morale), ok = canTalk(state, p.id);
    const used = talksToday(state).length;
    openModal(`<div class="talk"><div class="talk-h"><img src="${playerImg(p)}" alt=""><div><b>${esc(p.name)}</b><small>${esc(p.pos || '')} · ${P.icon} ${P.ko} · 기분 ${ml.e} ${ml.ko}</small></div></div>
      ${ok.ok ? `<p class="small muted">무슨 말을 건넬까요? 성격에 따라 반응이 달라요. (오늘 ${used}/${TALK_MAX})</p>
      <div class="talk-opts">${Object.entries(TALKS).map(([k, t]) => `<button class="talk-o" data-act="ownerSay" data-pid="${p.id}" data-k="${k}"><span>${t.icon}</span><b>${t.ko}</b><small>“${t.say}”</small></button>`).join('')}</div>`
      : `<p class="small muted mt">${ok.why}</p><div class="row gap mt"><button class="btn" data-act="openPlayer" data-pid="${p.id}">선수 정보</button><button class="btn ghost" data-act="closeTalk">산책 계속하기</button></div>`}</div>`, { sheet: true });
  },
  ownerSay: (d) => {
    const p = state.players[d.pid], r = ownerTalk(state, p, d.k); if (!r) return;
    save();
    islandDebug()?.react?.(p.id, r.e);
    const diff = r.after - r.before;
    openModal(`<div class="talk talk-res"><div class="talk-e">${r.e}</div><p><b>${esc(p.name)}</b> “${esc(r.line)}”</p>
      <p class="small ${diff > 0 ? 'good' : diff < 0 ? 'bad' : 'muted'}">기분 ${r.before} → ${r.after}${r.hint ? ` · ${r.hint}` : ''}</p>
      <div class="row gap mt"><button class="btn" data-act="closeTalk">산책 계속하기</button><button class="btn ghost" data-act="openPlayer" data-pid="${p.id}">선수 정보</button></div></div>`, { sheet: true });
    rerender();
  },
  closeTalk: () => closeModal(),
  setFocus: (d) => {
    const p = state.players[d.pid];
    p.focus = d.v;
    save();
    openModal(renderPlayer(p.id));
  },
  promote: (d) => {
    const p = state.players[d.pid];
    const t = userTeam(state);
    if (!canPromote(state, t) || p.injury || p.devContract) return;
    p.level = 1;
    ensureLineupValid(state, t);
    save();
    openModal(renderPlayer(p.id));
    render();
    toast(`${p.name} 1군 등록`, 'good');
  },
  demote: (d) => {
    const p = state.players[d.pid];
    const t = userTeam(state);
    if (!canDemote(state, t, p)) return;
    p.level = 2;
    ensureLineupValid(state, t);
    save();
    openModal(renderPlayer(p.id));
    render();
    toast(`${p.name} 2군행`);
  },
  release: (d) => {
    const p = state.players[d.pid];
    confirmBox(`<b>${esc(p.name)}</b>을(를) 웨이버 공시(방출)할까요? 7일 안에 다른 구단이 데려갈 수 있고, 아무도 안 데려가면 자유계약 선수가 돼요.`, '웨이버 공시', () => {
      waivePlayer(state, p);
      fillUserFirstTeam(state);
      commit(`${p.name} 방출`);
    }, 'danger');
  },

  // 선수단
  rosterView: (d) => { ui.rosterView = d.v; ui.lineupSel = null; render(); },
  rosterType: (d) => { ui.rosterType = d.v; render(); },
  musView: (d) => { ui.musView = d.v; render(); },
  rosterLayout: (d) => { ui.rosterLayout = d.v; render(); },
  autoLineup: () => { autoLineup(state, userTeam(state)); ui.lineupSel = null; ui.fieldSel = null; commit('라인업 자동 편성'); },
  autoPitching: () => { autoPitching(state, userTeam(state)); ui.lineupSel = null; commit('투수진 자동 편성'); },
  luSlot: (d) => {
    const t = userTeam(state);
    const i = Number(d.idx);
    const sel = ui.lineupSel;
    if (sel && sel.kind === 'slot' && sel.idx !== i) {
      [t.lineup[i], t.lineup[sel.idx]] = [t.lineup[sel.idx], t.lineup[i]];
      ui.lineupSel = null;
      return commit();
    }
    ui.lineupSel = sel && sel.kind === 'slot' && sel.idx === i ? null : { kind: 'slot', idx: i };
    render();
  },
  luBench: (d) => {
    const t = userTeam(state);
    const sel = ui.lineupSel;
    if (!sel || sel.kind !== 'slot') { openModal(renderPlayer(d.pid)); return; }
    t.lineup[sel.idx] = { pid: d.pid, pos: t.lineup[sel.idx].pos };
    ui.lineupSel = null;
    commit('선수 교체');
  },
  luPos: (d) => {
    const t = userTeam(state);
    const sel = ui.lineupSel;
    if (!sel) return;
    const other = t.lineup.findIndex((s, i) => s.pos === d.value && i !== sel.idx);
    if (other >= 0) t.lineup[other].pos = t.lineup[sel.idx].pos; // 포지션 맞교환
    t.lineup[sel.idx].pos = d.value;
    commit();
  },
  luRot: (d) => {
    const t = userTeam(state);
    const i = Number(d.idx);
    const sel = ui.lineupSel;
    if (sel && sel.kind === 'rot' && sel.idx !== i) {
      [t.rotation[i], t.rotation[sel.idx]] = [t.rotation[sel.idx], t.rotation[i]];
      ui.lineupSel = null;
      return commit();
    }
    ui.lineupSel = sel && sel.kind === 'rot' && sel.idx === i ? null : { kind: 'rot', idx: i };
    render();
  },
  penRole: (d) => {
    const t = userTeam(state);
    const id = d.pid;
    t.setup = t.setup || [];
    if (t.closer === id) { t.closer = null; t.setup = [id, ...t.setup.filter((x) => x !== id)].slice(0, 3); }
    else if (t.setup.includes(id)) { t.setup = t.setup.filter((x) => x !== id); }
    else { if (t.closer) t.setup = [t.closer, ...t.setup].slice(0, 3); t.closer = id; }
    commit();
  },
  stealMode: (d) => { userTeam(state).stealMode = d.v; commit(); },
  autoRest: (d) => { userTeam(state).autoRest = d.checked; commit(); },

  // 육성
  setIntensity: (d) => { state.settings.intensity = d.v; commit(); },
  restTired: () => {
    const t = userTeam(state);
    let n = 0;
    t.roster.forEach((id) => { const p = state.players[id]; if (p.level === 1 && p.cond < 45 && !p.injury) { p.focus = 'rest'; n++; } });
    commit(n ? `${n}명 휴식 훈련으로 변경` : '지친 1군 선수가 없어요');
  },
  resetFocus: () => {
    confirmBox('모든 선수의 훈련 포인트를 균형으로 바꿀까요?', '바꾸기', () => {
      userTeam(state).roster.forEach((id) => (state.players[id].focus = 'balanced'));
      commit('전원 균형 훈련');
    });
  },

  // 리그
  leagueView: (d) => { ui.leagueView = d.v; render(); },
  leadersType: (d) => { ui.leadersType = d.v; render(); },

  // 구단
  ticket: (d) => {
    const t = userTeam(state);
    t.ticket = Math.max(0.5, Math.min(5, Math.round((t.ticket + Number(d.d)) * 10) / 10));
    commit();
  },
  setPromo: (d) => { const err = setPromo(state, d.k); if (err) return toast(err, 'bad'); commit(d.k ? `${PROMOS[d.k].icon} ${PROMOS[d.k].ko} 준비 완료` : '이벤트를 취소했어요', 'good'); },
  regionAct: (d) => { const r = doAct(state, d.k); if (!r.ok) return toast(r.msg, 'bad'); sfx.coin?.(); commit(r.msg, 'good'); },
  petSheet: (d) => { ui.petOpt = {}; ui.petK = d.k; openModal(petitionSheetHtml(d.k), { sheet: true }); },
  petOpt: (d) => { ui.petOpt = { ...(ui.petOpt || {}), [d.k]: !!d.checked }; openModal(petitionSheetHtml(ui.petK), { sheet: true, keepScroll: true }); },
  petSubmit: (d) => { const r = submitPetition(state, d.k, ui.petOpt || {}); if (!r.ok) return toast(r.msg, 'bad'); closeModal(); commit(r.msg, 'good'); },
  upgradeMerch: () => { const err = upgradeMerch(userTeam(state)); if (err) return toast(err, 'bad'); sfx.coin?.(); commit('굿즈 스토어 확장!', 'good'); },
  seasonLen: (d) => { state.settings.seasonLength = Number(d.v); commit('다음 시즌부터 적용돼요'); },
  guideGo: () => {
    const st = guideStep(state);
    if (!st) return;
    closeModal();
    if (st.go === 'staff') { ui.tab = 'club'; ui.clubView = 'staff'; }
    else if (st.go === 'analysis') { ui.tab = 'home'; render(); return openAnalysis(); }
    else if (st.go === 'lineup') { ui.tab = 'roster'; ui.rosterView = 'lineup'; }
    else if (st.go === 'game') { ui.tab = 'home'; if (centerGame()) return startWatch(); }
    else if (st.go === 'develop') ui.tab = 'develop';
    else if (st.go === 'club') { ui.tab = 'club'; ui.clubView = 'map'; }
    else if (st.go === 'learn') { ui.tab = 'league'; ui.leagueView = 'learn'; }
    render(); window.scrollTo(0, 0);
  },
  guideSkip: () => confirmBox('가이드를 끝낼까요? 구단 → 재정·설정에서 다시 볼 수 있어요.', '끝내기', () => { state.guide.on = false; commit('가이드를 껐어요'); }),
  introNext: (d) => openModal(introModal(Number(d.i))),
  introClose: () => closeModal(),
  guideRestart: () => { startGuide(state); ui.tab = 'home'; commit('📘 첫 시즌 가이드를 다시 시작해요', 'good'); window.scrollTo(0, 0); },
  backupFile: () => backupToFile(),
  restoreFile: () => confirmBox('백업 파일로 지금 슬롯을 덮어쓸까요? 지금 진행은 사라져요.', '불러오기', () => restoreFromFile(() => { upgradeSave(state); fillUserFirstTeam(state); save(); closeModal(); ui.tab = 'home'; render(); window.scrollTo(0, 0); })),
  restoreNewSlot: () => restoreToEmptySlot(() => { upgradeSave(state); fillUserFirstTeam(state); save(); ui.tab = 'home'; render(); window.scrollTo(0, 0); }),
  exportSave: () => {
    const txt = exportSave();
    openModal(`<button class="sheet-close" data-act="closeModal">×</button><h2 class="disp" style="font-size:20px">세이브 내보내기</h2>
      <p class="small muted mt">아래 텍스트 전체를 복사해서 보관하세요.</p>
      <textarea id="saveText" readonly style="width:100%;height:160px;margin-top:10px;background:#16214a;color:var(--chalk);border:1px solid var(--line-2);border-radius:8px;font-size:11px">${esc(txt)}</textarea>
      <button class="btn primary block mt" data-act="copySave">복사하기</button>`);
  },
  copySave: async () => {
    const ta = $('#saveText');
    try { await navigator.clipboard.writeText(ta.value); toast('복사했어요', 'good'); } catch { ta.select(); document.execCommand('copy'); toast('복사했어요', 'good'); }
  },
  importSave: () => {
    openModal(`<button class="sheet-close" data-act="closeModal">×</button><h2 class="disp" style="font-size:20px">세이브 불러오기</h2>
      <p class="small muted mt">내보낸 텍스트를 붙여넣으세요. 지금 진행은 덮어써져요.</p>
      <textarea id="loadText" style="width:100%;height:160px;margin-top:10px;background:#16214a;color:var(--chalk);border:1px solid var(--line-2);border-radius:8px;font-size:11px"></textarea>
      <button class="btn primary block mt" data-act="doImport">불러오기</button>`);
  },
  doImport: () => {
    try {
      importSave($('#loadText').value);
      upgradeSave(state);
      save();
      closeModal();
      ui.tab = 'home';
      commit('세이브를 불러왔어요', 'good');
    } catch (e) { toast(e.message || '불러오기에 실패했어요', 'bad'); }
  },
  resetGame: () => confirmBox('이 슬롯의 진행이 모두 지워져요. 처음부터 다시 창단할까요?', '처음부터', () => { const n = curSlot; wipe(); title.creating = true; title.slot = n; ui.tab = 'home'; render(); }, 'danger'),
});

// ───────── 에이전트 협상 ─────────
function negStart(pid, mode) {
  const p = state.players[pid];
  const it = mode === 'nego' ? state.nego.items.find((x) => x.pid === pid) : null;
  const ask = mode === 'fa' ? (p.askSalary || fairSalary(state, p)) : it.demand;
  const yrs = mode === 'fa' ? (p.askYears || 1) : (it.years || 1);
  if (ui.neg?.pid === pid && ui.neg.mode === mode) return;
  ui.neg = { pid, mode, ask, askYrs: yrs, yrs, sal: Math.round(ask * 0.9 / 100) * 100, inc: false, counter: null, log: [{ who: 'ag', text: `${p.name} 선수 측 에이전트입니다. 저희 요구는 연봉 ${formatMoney(ask)}, ${yrs}년이에요.` }] };
}
function doOffer(fromCounter) {
  const n = ui.neg;
  const p = state.players[n.pid];
  const sal = n.sal, yrs = n.yrs, wasFa = n.mode === 'fa';
  n.log.push({ who: 'me', text: `연봉 ${formatMoney(sal)} · ${yrs}년${n.inc ? ' · 성적 옵션 포함' : ''}${n.starter ? ' · 주전 보장' : ''}${fromCounter ? ' (역제안 수락)' : ''}` });
  const r = n.mode === 'fa' ? faMarketOffer(state, n.pid, sal, yrs, { incentive: n.inc, starter: n.starter }) : multiOffer(state, n.pid, sal, yrs, { incentive: n.inc, starter: n.starter });
  if (r.ok) {
    sfx.levelup();
    if (n.mode === 'fa') {
      const t = userTeam(state);
      state.faPool = state.faPool.filter((x) => x !== p.id);
      p.team = t.id; p.market = null; p.level = 2; t.roster.push(p.id);
      assignNumber(state, t, p);
    }
    ui.neg = null;
    closeModal();
  } else if (r.gone) {
    const ai = state.teamOrder.filter((id) => id !== state.userTeamId);
    const tid = ai[Math.floor(Math.random() * ai.length)];
    state.faPool = state.faPool.filter((x) => x !== p.id);
    p.team = tid; p.market = null; p.salary = p.askSalary || p.salary; p.contract = { years: p.askYears || 1, type: 'fa' };
    state.teams[tid].roster.push(p.id);
    assignNumber(state, state.teams[tid], p);
    ui.neg = null;
    closeModal();
    r.msg += ` → ${state.teams[tid].name}`;
  } else if (r.left) { ui.neg = null; closeModal(); }
  else {
    const pv = negoPreview(state, n.pid, n.mode, sal, yrs, { incentive: n.inc, starter: n.starter });
    n.counter = Math.max(pv.counter, sal + 100);
    const gap = pv.need - pv.score;
    n.log.push({ who: 'ag', text: `${r.msg.replace(/^[^:]+:\s*/, '')} ${gap < 0.12 ? `${formatMoney(n.counter)}${n.yrs !== n.askYrs ? '' : ''}이면 바로 사인할게요.` : `최소 ${formatMoney(n.counter)}은 돼야 이야기가 됩니다.`}` });
    openModal(offerSheet(), { keepScroll: true });
  }
  commit(r.msg, r.ok ? 'good' : 'bad');
  if (r.ok && wasFa) showReveal(p, { title: 'FA 영입 성공', sub: `${formatMoney(sal)} · ${yrs}년 계약` });
}
function offerSheet() {
  const n = ui.neg;
  const p = state.players[n.pid];
  const pv = negoPreview(state, n.pid, n.mode, n.sal, n.yrs, { incentive: n.inc, starter: n.starter });
  const ratio = pv.score / pv.need;
  const mood = ratio >= 1 ? ['good', '사인할 것 같아요'] : ratio >= 0.95 ? ['warn', '조금만 더'] : ratio >= 0.85 ? ['warn', '부족해요'] : ['bad', '많이 부족해요'];
  const fee = (n.mode === 'fa' || state.nego?.items.find((x) => x.pid === n.pid)?.kind === 'fa' ? Math.round(n.sal * n.yrs * 0.2 / 100) * 100 : state.nego?.items.find((x) => x.pid === n.pid)?.kind === 'foreign' ? Math.round(n.sal * 0.15 / 100) * 100 : 0) + (n.inc ? Math.round(n.sal * 0.06 / 100) * 100 : 0);
  const fg = p.faGrade || faGrade(state, p);
  return `<div class="negh">
      <img class="neg-ag" src="${npcImg({ fromName: '에이전트' })}" alt="">
      <div class="grow"><h2 class="disp">${esc(p.name)} 계약 협상</h2><p class="tiny muted">${p.age}세 · OVR ${calcOvr(p)} · 요구 <b class="amber">${formatMoney(n.ask)} · ${n.askYrs}년</b></p>
        <div class="neg-tries">${Array.from({ length: Math.max(0, pv.left) + (n.log.filter((x) => x.who === 'me').length) }, (_, i) => `<i class="${i < n.log.filter((x) => x.who === 'me').length ? 'used' : ''}"></i>`).join('')}<span class="tiny muted">남은 기회 ${Math.max(0, pv.left)}번</span></div></div>
      <img class="neg-pl" src="${playerImg(p)}" alt="">
    </div>
    ${n.mode === 'fa' && p.prevTeam && p.prevTeam !== state.userTeamId ? `<div class="bar-note mt">📑 ${fg}등급 FA — 영입하면 ${esc(state.teams[p.prevTeam]?.short || '')}에 ${fg === 'C' ? '보상금(전 연봉 150%)' : `보상선수(보호 ${fg === 'A' ? 20 : 25}인 외) + 보상금, 또는 보상금만`}을 줘야 해요. <button class="linkish" data-act="learn" data-k="FA">자세히</button></div>` : ''}
    <div class="neg-chat">${n.log.slice(-6).map((l) => `<div class="nc ${l.who}">${esc(l.text)}</div>`).join('')}</div>
    <div class="neg-box">
      <div class="row between"><span class="small">연봉 제시</span><span class="small ${mood[0]}">예상 반응: ${mood[1]}</span></div>
      <div class="row gap mt"><button class="btn sm" data-act="negStep" data-d="-0.05">−5%</button><b class="disp grow center" style="font-size:24px">${formatMoney(n.sal)}</b><button class="btn sm" data-act="negStep" data-d="0.05">+5%</button></div>
      <div class="neg-meter mt"><i style="width:${Math.min(100, Math.round(ratio * 100))}%" class="${mood[0]}"></i><span style="left:100%"></span></div>
      <p class="small mt">계약 기간</p>
      <div class="seg mt">${[1, 2, 3, 4].map((y) => `<button class="${n.yrs === y ? 'on' : ''}" data-act="offerYears" data-v="${y}">${y}년</button>`).join('')}</div>
      <label class="row gap small mt"><input type="checkbox" data-change="negIncChk" ${n.inc ? 'checked' : ''}><span class="grow">성적 옵션 추가<br><span class="tiny muted">연봉 대신 보너스로 마음을 얻어요 (계약금 +6%)</span></span></label>
      <label class="row gap small mt"><input type="checkbox" data-change="negStartChk" ${n.starter ? 'checked' : ''}><span class="grow">주전 보장 약속<br><span class="tiny muted">돈 안 드는 약속이지만, 시즌 중 2주 연속 주전에서 빼면 크게 실망해요</span></span></label>
      <p class="tiny muted mt">계약금 ${formatMoney(fee)}${(() => { const ci = capInfo(state); const after = ci.used + n.sal; return ` · 샐러리캡 ${formatMoney(after)} / ${formatMoney(ci.limit)}${after > ci.limit ? ' <b class="bad">초과</b>' : ''}`; })()}</p>
      <button class="btn primary block mt" data-act="makeOffer">이 조건으로 제안</button>
      ${n.counter ? `<button class="btn block mt" data-act="negCounter">에이전트 역제안 수락 · ${formatMoney(n.counter)}</button>` : ''}
    </div>
    <p class="tiny faint mt">기분이 좋고 충성도가 높을수록, 구단 브랜드 가치가 클수록 낮은 금액에도 사인해요. 제안을 거듭할수록 선수 마음이 식어요. <button class="linkish" data-act="learn" data-k="salary">연봉 협상이란?</button></p>`;
}

function doDraft(pid) {
  const p = pid ? state.players[pid] : null;
  const before = (state.draft?.picks || []).length;
  draftPick(state, pid);
  const mine = (state.draft?.picks || []).slice(before).find((x) => x.team === state.userTeamId);
  const st = advanceDraftToUser(state);
  save();
  render();
  if (p && mine) showReveal(p, { title: `${state.draft.year} 신인 드래프트`, sub: mine.round ? `${mine.round}라운드 ${mine.pick}순위 지명` : '우선지명', onDone: () => { if (st === 'done') toast('모든 라운드가 끝났어요', 'big'); } });
  else if (st === 'done') toast('모든 라운드가 끝났어요', 'big');
}

function boxModal() {
  const b = state.lastBox;
  const side = (s) => {
    const t = state.teams[s.teamId];
    return `<h3 class="disp mt-l" style="font-size:16px">${esc(t.name)}</h3>
    <div class="scroll-x"><table class="tbl"><tr><th>타자</th><th>포</th><th>타수</th><th>안타</th><th>홈런</th><th>타점</th><th>볼넷</th><th>삼진</th></tr>
    ${s.bat.map((x) => `<tr><td><button data-act="openPlayer" data-pid="${x.pid}">${esc(x.name)}</button></td><td>${x.pos}</td><td>${x.ab || 0}</td><td>${x.h || 0}</td><td>${x.hr || 0}</td><td>${x.rbi || 0}</td><td>${x.bb || 0}</td><td>${x.so || 0}</td></tr>`).join('')}</table>
    <table class="tbl mt"><tr><th>투수</th><th>이닝</th><th>피안타</th><th>실점</th><th>자책</th><th>볼넷</th><th>삼진</th><th>투구</th></tr>
    ${s.pit.map((x) => `<tr><td>${esc(x.name)}${x.w ? ' <span class="good">승</span>' : x.l ? ' <span class="bad">패</span>' : x.sv ? ' <span class="amber">세</span>' : x.hld ? ' <span class="muted">홀</span>' : ''}</td><td>${Math.floor((x.outs || 0) / 3)}${(x.outs || 0) % 3 ? '.' + ((x.outs || 0) % 3) : ''}</td><td>${x.h || 0}</td><td>${x.r || 0}</td><td>${x.er || 0}</td><td>${x.bb || 0}</td><td>${x.so || 0}</td><td>${x.pc || 0}</td></tr>`).join('')}</table></div>`;
  };
  return `<button class="sheet-close" data-act="closeModal">×</button><h2 class="disp" style="font-size:20px">박스스코어${b.post ? ` · ${esc(b.post)}` : ''}</h2><div class="mt">${lineScore(b)}</div>${side(b.away)}${side(b.home)}`;
}

// ───────── 부팅 ─────────
initActions();
initPWA(() => toast('🆕 새 버전으로 업데이트됐어요', 'good'));
initPxEmoji();
document.addEventListener('pwa-ready', () => { if (!state) render(); });
// 새 구단 첫 화면: 3장짜리 환영 카드 (핵심 순환을 30초 안에)
const INTRO = [
  { icon: '⚾', t: '이기고, 키우고', d: '매일 경기를 치르고, 어린 선수를 훈련시켜 스타로 키워요. 이기면 팬이 늘어요.' },
  { icon: '💰', t: '돈이 되고, 커지고', d: '팬이 늘면 관중·스폰서 수입이 늘어요. 그 돈으로 구장과 시설을 키우고 좋은 선수를 데려와요.' },
  { icon: '🏆', t: '전설이 되어요', d: '우승하면 앨범에 기록이 남고, 은퇴한 스타는 영구결번과 명예의 전당에 올라요. 첫 안내를 따라가 보세요!' },
];
function introModal(i = 0) {
  const c = INTRO[i];
  const last = i === INTRO.length - 1;
  return `<div class="intro"><div class="in-ic bemo">${c.icon}</div><h2 class="disp">${c.t}</h2><p>${c.d}</p>
    <div class="in-dots">${INTRO.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
    <button class="btn primary block" data-act="${last ? 'introClose' : 'introNext'}" data-i="${i + 1}">${last ? '시작하기' : '다음'}</button>
    ${last ? '' : '<button class="btn ghost sm block mt" data-act="introClose">건너뛰기</button>'}</div>`;
}
initCreateActions(render, (opts) => {
  setSlot(title.slot);
  wipe();
  title.creating = false;
  const s = createNewGame(opts);
  applyScenario(s, opts.scenario, opts.trait);
  snapshotOvr(s);
  startGuide(s);
  setState(s);
  ui.tab = 'home';
  commit(`${s.teams.user.name} 창단!`, 'big');
  window.scrollTo(0, 0);
  openModal(introModal(0));
});
// 🧪 테스트 세이브: 주소 끝에 ?test=camp 를 붙여 열면 빈 슬롯에 '스프링캠프 직전' 구단을 만들어요 (기존 세이브는 건드리지 않아요)
let testMsg = null;
try {
  const tq = new URLSearchParams(location.search).get('test');
  if (tq === 'camp') {
    history.replaceState(null, '', location.pathname);
    const n = [1, 2, 3].find((k) => !slotInfo(k));
    if (!n) testMsg = ['빈 슬롯이 없어서 테스트 세이브를 만들지 않았어요. 슬롯 하나를 비우고 다시 열어 주세요', 'bad'];
    else {
      setSlot(n);
      const s = createNewGame({ city: '서울', name: '캠프 테스트', colorIdx: 3, philosophy: 'develop', seasonLength: 72 });
      snapshotOvr(s); s.phase = 'camp'; s.campPlan = { loc: 'okinawa', theme: 'skill' };
      setState(s); ui.tab = 'home'; save(); flushSave();
      testMsg = [`🧪 슬롯 ${n}에 스프링캠프 테스트 구단을 만들었어요`, 'good'];
    }
  }
} catch (e) { console.warn('test save', e); }
render();
if (testMsg) setTimeout(() => toast(...testMsg), 300);

// 시트 접기/펴기: 손잡이 탭 또는 위아래 드래그 (상태는 body 속성이라 화면이 바뀌어도 유지)
{
  let y0 = null, moved = false;
  const set = (peek) => { if (peek) document.body.dataset.sheet = 'peek'; else delete document.body.dataset.sheet; window.dispatchEvent(new Event('resize')); };
  document.addEventListener('pointerdown', (e) => { if (e.target.closest?.('.cm-grab')) { y0 = e.clientY; moved = false; e.preventDefault(); } });
  document.addEventListener('pointermove', (e) => { if (y0 == null) return; const d = e.clientY - y0; if (Math.abs(d) > 18) { moved = true; set(d > 0); y0 = e.clientY; } });
  document.addEventListener('pointerup', (e) => { if (y0 == null) return; if (!moved) set(document.body.dataset.sheet !== 'peek'); y0 = null; });
  document.addEventListener('pointercancel', () => { y0 = null; });
}

// 디버그/테스트용 노출
window.__game = { get state() { return state; }, ui, simDays, render };
