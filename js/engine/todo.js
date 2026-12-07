// 이번 주 할 일 3장 + 다음 주 예고 (읽기 전용 — 상태를 바꾸지 않아요)
// 호출: js/ui/screens/home.js의 todoCard()
import { teamPlayers } from './roster.js';
import { meetingPending, deadlineLeft } from './clubhouse.js';

const WEEK = 6; // 한 주 = 6경기일

// 해야 할 일 후보를 급한 순서로 모아 최대 3장
export function weeklyPlan(state) {
  const t = state.teams[state.userTeamId];
  const todos = [];
  const add = (o) => { if (todos.length < 3) todos.push(o); };
  const pend = (state.inbox || []).filter((m) => !m.resolved);
  if (pend.length) add({ k: 'mail', icon: '✉️', title: `답장 기다리는 메일 ${pend.length}통`, sub: pend[0].subject || '', act: 'tab', data: { tab: 'mail' } });
  try { if (meetingPending(state)) add({ k: 'meet', icon: '🧑‍🏫', title: '코치 회의가 열려 있어요', sub: '선수단 의견을 듣고 결정해요', act: 'todoGo', data: { k: 'meet' } }); } catch { /* noop */ }
  const left = state.phase === 'regular' ? deadlineLeft(state) : -1;
  if (left >= 0 && left <= 12) add({ k: 'deadline', icon: '⏰', title: `트레이드 마감 ${left}일 전`, sub: '보강할 자리가 있는지 확인해요', act: 'tab', data: { tab: 'roster' } });
  const hurt = teamPlayers(state, t).filter((p) => p.injury && p.level === 1);
  if (hurt.length) add({ k: 'hurt', icon: '🩹', title: `1군 부상자 ${hurt.length}명`, sub: `${hurt[0].name} · 복귀까지 ${hurt[0].injury.weeks}주`, act: 'tab', data: { tab: 'roster' } });
  if (!state.mission && (state.missionOffers || []).length) add({ k: 'mission', icon: '🤝', title: '이번 주 스폰서 미션 고르기', sub: '하나만 고를 수 있어요', act: 'todoGo', data: { k: 'mission' } });
  const gt = (state.schedule[state.day] || []).find((g) => g.home === t.id || g.away === t.id);
  if (gt) {
    const opp = state.teams[gt.home === t.id ? gt.away : gt.home];
    add({ k: 'game', icon: '⚾', title: `오늘 경기 · ${opp.short}`, sub: gt.home === t.id ? '홈 경기' : '원정 경기', act: 'centerTab', data: {} });
  }
  return todos;
}

// 다음 주에 볼 거리: 라이벌전 / 다음 상대 / 복귀 선수
export function nextWeekTeaser(state) {
  if (state.phase !== 'regular') return null;
  const t = state.teams[state.userTeamId];
  const out = [];
  const seen = new Set();
  for (let d = state.day + 1; d <= state.day + WEEK && d < state.schedule.length; d++) {
    const g = (state.schedule[d] || []).find((x) => x.home === t.id || x.away === t.id);
    if (!g) continue;
    const oid = g.home === t.id ? g.away : g.home;
    if (seen.has(oid)) continue;
    seen.add(oid);
    const rv = (state.rivals || []).find((r) => r.tid === oid);
    out.push({ oid, rival: !!rv, home: g.home === t.id, day: d });
  }
  const back = teamPlayers(state, t).filter((p) => p.injury && p.injury.weeks <= 1);
  const lines = [];
  const rv = out.find((o) => o.rival);
  if (rv) lines.push(`🔥 라이벌 ${state.teams[rv.oid].short}전이 기다려요`);
  else if (out[0]) lines.push(`다음 상대는 ${state.teams[out[0].oid].short}${out[0].home ? ' (홈)' : ' (원정)'}`);
  if (back.length) lines.push(`🩹 ${back[0].name} 복귀가 가까워요`);
  return lines.length ? lines : null;
}
