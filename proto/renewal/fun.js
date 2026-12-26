// 다시 하고 싶게 (12/26 준우 "전부 다 해줘") — 이어 하는 게임(rn.js)에서만. 엔진(js/engine)은 그대로예요.
//   ① 라이벌 이야기: 엔진이 정한 우리 라이벌(t.rivalId)과의 한 해 맞대결이 이어지고, 시즌 끝에 '라이벌 컵'
//   ② 이번 주 볼거리: 한 주가 끝나면 다음 한 주의 큰 경기·복귀·기록 직전을 미리 (rn.js weekPreview)
//   ③ 키운 선수: 우리 팀에 온 날의 등급을 적어 두고, 등급이 오를 때마다 '입단 때 C → 지금 A'
//   ④ 장기 업적: 오래 할 목표 12개, 트로피장(구단 역사관)에서 하나씩 채워요
//   ⑤ 이어지는 이야기: 사건 편지 자리에 2~3주 이어지는 이야기(앞 답에 따라 다음 편지가 달라요), 마지막은 답 없는 소식
//   ⑥ 기념 사업: 시설을 다 지은 뒤에도 돈 쓸 곳 (전용 버스·유소년 야구장·동상·박물관·팬 축제)
// 저장: S.rn.fx = { cups, cupLost, ach, leg, arc, arcDone, tauntAt, statue }, 선수마다 p.rnJoin = { s, o, g, age, top }
import { calcOvr } from '../../js/engine/player.js';
import { addNews } from '../../js/engine/league.js';
import { pushMail, weekAbs } from '../../js/engine/mail.js';
import { addMoodEvent } from '../../js/engine/mood.js';

const U = (S) => S.teams[S.userTeamId];
const R = () => Math.random();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const jo = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00; return w + (c >= 0 && c <= 11171 && c % 28 ? a : b); };
export const GR = (v) => (v >= 93 ? 'SS' : v >= 89 ? 'S+' : v >= 85 ? 'S' : v >= 75 ? 'A' : v >= 65 ? 'B' : v >= 55 ? 'C' : v >= 45 ? 'D' : 'E');
const RK = { SS: 8, 'S+': 7, S: 6, A: 5, B: 4, C: 3, D: 2, E: 1 };
export const fn = (S) => (S.rn.fx = S.rn.fx || { cups: [], ach: {}, leg: {}, arc: null, tauntAt: -9 });
const story = (S, p, text, icon = '📖') => { p.story = [...(p.story || []), { s: S.season, date: `${S.season}`, icon, text }].slice(-24); };

// ── ① 라이벌 ──
export function rival(S) {
  const t = U(S), F0 = fn(S);
  if (!t.rivalId && !(F0.rv && S.teams[F0.rv])) { const g = (S.rivals || []).slice().sort((a, b) => (b.style === 'troll') - (a.style === 'troll') || b.grudge - a.grudge)[0]; const hot = Object.entries(t.rivalry || {}).sort((a, b) => b[1] - a[1])[0]; F0.rv = g ? g.tid : hot ? hot[0] : null; }   // 엔진 라이벌이 아직 없으면 도발꾼 단장 팀
  const id = t.rivalId || F0.rv; if (!id || !S.teams[id]) return null;
  const y = S.rn.h2h?.[S.season]?.[id] || [0, 0], gm = (S.rivals || []).find((r) => r.tid === id), F = fn(S);
  return { id, name: S.teams[id].name, short: S.teams[id].short, emblem: S.teams[id].emblem, w: y[0], l: y[1], gm: gm ? gm.name : null, cups: F.cups.length, lost: (F.cupLost || []).length };
}
// 한 주 경기에 라이벌전이 있었으면 한 줄 (사무실 비서 말)
export function rivalWeek(S, games) {
  const rv = rival(S); if (!rv) return null;
  const G = games.filter((g) => g.opp?.id === rv.id); if (!G.length) return null;
  const w = G.filter((g) => g.us > g.them).length, l = G.filter((g) => g.us < g.them).length, who = rv.gm ? `${rv.short} ${rv.gm} 단장` : `${rv.short} 쪽`;
  const say = w > l ? (l ? `${jo(who, '은', '는')} 말을 아꼈어요.` : `${jo(who, '은', '는')} 기자들을 피했대요.`) : l > w ? `${jo(who, '이', '가')} SNS에 우리 구단을 놀리는 글을 올렸어요.` : `${jo(who, '도', '도')} "다음에 보자"고 했어요.`;
  return { w, l, sw: rv.w, sl: rv.l, short: rv.short, say };
}
// 시즌 끝: 맞대결을 더 이기면 라이벌 컵
export function rivalCup(S) {
  const rv = rival(S), F = fn(S); if (!rv || F.cupDone === S.season) return null; F.cupDone = S.season;
  if (rv.w + rv.l === 0) return null;
  const t = U(S);
  if (rv.w > rv.l) { F.cups.push(S.season); t.fans += 2000; addNews(S, `🏆 ${S.season} 라이벌 컵! ${rv.short}전 ${rv.w}승 ${rv.l}패`, 'big'); return { win: true, ...rv }; }
  if (rv.l > rv.w) { F.cupLost = [...(F.cupLost || []), S.season]; addNews(S, `${rv.short}전 ${rv.w}승 ${rv.l}패, 라이벌 컵은 상대에게`, 'info'); return { win: false, ...rv }; }
  return { tie: true, ...rv };
}

// ── ③ 키운 선수 ──
// 우리 팀 선수마다 처음 본 날의 종합·등급을 적어 둬요. 등급이 오르면 한 번씩 알려요(B 이상, 6 넘게 컸을 때)
export function growWeek(S) {
  const t = U(S), out = [];
  for (const id of t.roster) {
    const p = S.players[id]; if (!p || !p.r) continue;
    const o = Math.round(calcOvr(p)), g = GR(o);
    if (!p.rnJoin) { p.rnJoin = { s: S.season, o, g, age: p.age, top: g }; continue; }
    const J = p.rnJoin;
    if ((RK[g] || 0) > (RK[J.top] || 0)) {
      J.top = g;
      if ((RK[g] || 0) >= RK.B && o - J.o >= 6) {
        out.push({ pid: p.id, name: p.name, from: J.g, to: g, s: J.s, gain: o - J.o });
        story(S, p, `${J.s}년 입단 때 ${J.g} → ${g}급`, '🌱');
        if ((RK[g] || 0) >= RK.A) addNews(S, `🌱 ${p.name}, ${J.s}년 입단 때 ${J.g}였는데 이제 ${g}급!`, (RK[g] || 0) >= RK.S ? 'big' : 'info');
      }
    }
  }
  return out.slice(0, 2);
}
export function grownList(S) {
  const L = [];
  for (const p of Object.values(S.players)) { if (!p.rnJoin) continue; const peak = Math.max(Math.round(calcOvr(p)), S.rn.dex?.[p.id]?.peak || 0), gain = peak - p.rnJoin.o; if (gain < 4) continue; L.push({ pid: p.id, name: p.name, s: p.rnJoin.s, from: p.rnJoin.g, to: GR(peak), gain, here: p.team === S.userTeamId }); }
  return L.sort((a, b) => b.gain - a.gain).slice(0, 12);
}

// ── ⑥ 기념 사업 ── (돈: 1 = 1만원)
export const LEG = [
  { id: 'bus', ko: '선수단 전용 버스', cost: 150000, img: 'leg_bus', eff: '원정 피로를 덜어 1군 컨디션 매주 +1', say: '원정 다닐 때 다리 뻗고 잘 수 있대요.' },
  { id: 'kids', ko: '유소년 야구장', cost: 300000, img: 'leg_kids', eff: '팬 +3% · 해마다 어린 선수 1명 잠재력 +3', say: '동네 아이들이 우리 유니폼 입고 공을 던져요.' },
  { id: 'statue', ko: '스타 동상', cost: 400000, img: 'leg_statue', eff: '팬 +6% · 동상 주인공 기분 최고', say: '구장 앞에 동상이 서면 팬들이 사진 찍으러 와요.' },
  { id: 'museum', ko: '구단 박물관', cost: 600000, img: 'leg_museum', eff: '팬 +4% · 해마다 관람 수입 +3억', say: '우승 트로피와 영구결번 유니폼을 걸어 둘 곳이에요.' },
  { id: 'fest', ko: '팬 감사 축제', cost: 50000, img: 'leg_fest', yearly: true, eff: '시즌마다 한 번 · 팬 +3% · 선수단 기분 +4', say: '시즌 중에 한 번, 구장 앞에서 팬들과 놀아요.' },
];
const statueOf = (S) => { const D = S.rn.dex || {}; let best = null; for (const [id, e] of Object.entries(D)) { const p = S.players[id]; if (!p) continue; const sc = (e.peak || 0) + (e.ed?.length || 0) * 3; if (!best || sc > best.sc) best = { sc, p }; } if (best) return best.p; const t = U(S); return t.roster.map((id) => S.players[id]).filter((p) => p && p.level === 1).sort((a, b) => calcOvr(b) - calcOvr(a))[0] || null; };
export function legacyView(S) {
  const F = fn(S), t = U(S);
  return LEG.map((x) => { const d = F.leg[x.id], done = x.yearly ? d === S.season : !!d; return { ...x, done, when: x.yearly ? null : d || null, can: !done && t.cash >= x.cost, who: x.id === 'statue' ? (F.statue || statueOf(S)?.name || null) : null }; });
}
export function legacyBuild(S, id) {
  const x = LEG.find((y) => y.id === id), F = fn(S), t = U(S); if (!x) return { ok: false };
  if (x.yearly ? F.leg[id] === S.season : F.leg[id]) return { ok: false, msg: x.yearly ? '올해 축제는 이미 했어요.' : '이미 지었어요.' };
  if (t.cash < x.cost) return { ok: false, msg: '돈이 조금 모자라요.' };
  if (x.id === 'fest' && S.phase !== 'regular') return { ok: false, msg: '축제는 시즌 중에 해요.' };
  t.cash -= x.cost; t.ledger.expense = (t.ledger.expense || 0) + x.cost; F.leg[id] = S.season;
  const mine = t.roster.map((q) => S.players[q]).filter(Boolean);
  if (id === 'statue') { const p = statueOf(S); F.statue = p ? p.name : t.name; t.fans = Math.round(t.fans * 1.06); if (p) { p.morale = 100; story(S, p, '구장 앞에 내 동상이 섰어요', '🗿'); } addNews(S, `🗿 구장 앞에 ${F.statue} 동상 제막`, 'big'); }
  if (id === 'museum') { t.fans = Math.round(t.fans * 1.04); addNews(S, '🏛️ 구단 박물관 문을 열었어요', 'big'); }
  if (id === 'kids') { t.fans = Math.round(t.fans * 1.03); addNews(S, '⚾ 유소년 야구장 완공, 아이들 첫 연습', 'info'); }
  if (id === 'bus') addNews(S, '🚌 선수단 전용 버스가 도착했어요', 'info');
  if (id === 'fest') { t.fans = Math.round(t.fans * 1.03); for (const p of mine) addMoodEvent(p, '팬 감사 축제', 4, 3); addNews(S, '🎉 팬 감사 축제, 구장 앞이 가득 찼어요', 'info'); }
  return { ok: true, msg: `${x.ko} 완성! ${x.eff}` };
}
// 매주: 버스 컨디션 · 시즌 끝: 박물관 수입 · 드래프트 뒤: 유소년 야구장 효과
export function legacyWeek(S) { const F = fn(S); if (!F.leg.bus || S.phase !== 'regular') return; for (const id of U(S).roster) { const p = S.players[id]; if (p && p.level === 1 && p.cond != null) p.cond = Math.min(100, p.cond + 1); } }
export function legacySeason(S) {
  const F = fn(S), t = U(S); if (F.legS === S.season) return; F.legS = S.season;
  if (F.leg.museum) { t.cash += 30000; t.ledger.income = (t.ledger.income || 0) + 30000; }
}
export function legacyDraft(S) {
  const F = fn(S); if (!F.leg.kids || F.kidsS === S.season) return; F.kidsS = S.season;
  const t = U(S), y = t.roster.map((id) => S.players[id]).filter((p) => p && p.age <= 20 && p.cap).sort((a, b) => a.age - b.age)[0]; if (!y) return;
  for (const k of Object.keys(y.cap)) y.cap[k] = Math.min(99, y.cap[k] + 3); story(S, y, '유소년 야구장에서 크는 중이라 더 클 거예요', '⚾');
}

// ── ④ 장기 업적 ──
export function achView(S, ctx) {
  const F = fn(S), H = S.history || [], uid = S.userTeamId, t = U(S), titles = (S.rn.lr?.titles || []).length;
  const mineAw = (re) => H.some((h) => (h.awards || []).some((a) => re.test(a.award) && (S.players[a.pid]?.team === uid || a.team === t.short)));
  const sNow = t.roster.map((id) => S.players[id]).filter((p) => p && calcOvr(p) >= 85).length;
  const G = grownList(S);
  const legN = Object.keys(F.leg).filter((k) => k !== 'fest').length;
  const A = [
    ['fall', '첫 가을야구', H.some((h) => h.post)],
    ['champ1', '첫 우승', titles >= 1], ['champ3', '우승 3번', titles >= 3],
    ['w85', '한 시즌 85승', H.some((h) => (h.rec?.w || 0) >= 85)],
    ['mvp', '우리 팀 MVP', mineAw(/정규시즌 MVP/)], ['roy', '우리 팀 신인왕', mineAw(/^신인왕/)],
    ['hrk', '우리 팀 홈런왕', mineAw(/^홈런왕/)], ['s3', 'S급 선수 3명 함께', sNow >= 3],
    ['grow', '입단 C 이하 → A급', G.some((x) => RK[x.to] >= RK.A && RK[x.from] <= RK.C)],
    ['cup3', '라이벌 컵 3번', F.cups.length >= 3], ['num', '영구결번', (t.retiredNums || []).length >= 1],
    ['leg', '기념 사업 4곳', legN >= 4],
  ];
  const list = A.map(([id, ko, ok]) => { if (ok && !F.ach[id]) F.ach[id] = S.season; return { id, ko, done: !!F.ach[id], s: F.ach[id] || null }; });
  return { list, done: list.filter((x) => x.done).length, total: list.length };
}
// 새로 채운 업적 (사무실에서 한 번 알려요)
export function achNew(S, ctx) { const F = fn(S), had = new Set(Object.keys(F.ach)); const v = achView(S, ctx); return v.list.filter((x) => x.done && !had.has(x.id)).map((x) => x.ko); }

// ── ⑤ 이어지는 이야기 ──
// 사건 편지 자리(2주에 하나)를 가끔 이 이야기가 써요. 1·2번째 편지는 고르는 편지, 3번째는 답 없는 결과 소식이에요.
const first = (S) => U(S).roster.map((id) => S.players[id]).filter((p) => p && p.level === 1 && !p.injury);
const ARCS = {
  ball: {
    pick: (S) => first(S).filter((p) => p.type !== 'P' && p.age <= 24).sort(() => R() - 0.5)[0],
    s: [
      (p) => ({ subj: `${p.name}의 홈런공을 꼬마 팬이 주웠어요`, body: `${jo(p.name, '이', '가')} 친 홈런공을 외야석 꼬마가 주웠대요. 아이는 공을 꼭 쥐고 안 놓는다고 해요. ${jo(p.name, '은', '는')} 은근히 그 공을 갖고 싶어 해요.`,
        ch: [{ l: '사인 배트랑 바꿔 온다', sub: '선수 기분 +', fx: { mood: 4 } }, { l: '공은 아이 선물로 둔다', sub: '팬 +', fx: { fans: 600 } }] }),
      (p, a) => (a === 0
        ? { subj: `그 꼬마가 매 경기 ${p.name} 피켓을 들고 와요`, body: `배트를 받은 아이가 그 뒤로 홈경기마다 '${p.name} 최고' 피켓을 들고 와요. 중계 카메라에도 몇 번 잡혔어요.`, ch: [{ l: '시구에 초대한다', sub: '팬 + · 선수 기분 +', fx: { fans: 800, mood: 3 } }, { l: '사인볼만 하나 더 보낸다', sub: '', fx: { fans: 200 } }] }
        : { subj: `'${p.name} 공 지킴이' 꼬마가 화제예요`, body: `홈런공을 지킨 아이 사진이 SNS에서 퍼졌어요. 아이 부모님이 구단에 고맙다는 편지를 보냈어요. ${jo(p.name, '은', '는')} 직접 만나 보고 싶대요.`, ch: [{ l: '둘이 만나게 해 준다', sub: '선수 기분 + · 팬 +', fx: { mood: 4, fans: 500 } }, { l: '조용히 지켜본다', sub: '', fx: {} }] }),
      (p, a, b) => ({ subj: '홈런공 이야기, 이렇게 끝났어요', body: b === 0 ? `${jo(p.name, '은', '는')} 그 아이를 만난 날 또 홈런을 쳤어요. 아이는 "커서 우리 팀에 올 거예요"라고 했대요.` : `아이는 지금도 외야석에서 ${jo(p.name, '을', '를')} 응원해요. 작은 이야기지만 팬들 사이에선 오래 남을 거예요.`, fx: b === 0 ? { cond: 6, fans: 400 } : { fans: 200 } }),
    ],
  },
  ad: {
    pick: (S) => first(S).sort((a, b) => calcOvr(b) - calcOvr(a))[0],
    s: [
      (p) => ({ subj: `${p.name}에게 광고 촬영 제의가 왔어요`, body: `음료 회사에서 ${jo(p.name, '을', '를')} 광고 모델로 쓰고 싶대요. 촬영은 시즌 중 이틀이고, 구단 몫은 1억이에요.`,
        ch: [{ l: '찍는다', sub: '구단 +1억 · 컨디션 조금 -', fx: { cash: 10000, cond: -6 } }, { l: '시즌 끝나고 찍자고 한다', sub: '선수 기분 조금 -', fx: { mood: -2 } }] }),
      (p, a) => (a === 0
        ? { subj: `${p.name} 광고 반응이 좋아요`, body: `광고가 나간 뒤 ${p.name} 유니폼이 잘 팔려요. 회사가 한 편 더 찍자고 해요. 다만 요즘 ${jo(p.name, '이', '가')} 조금 피곤해 보여요.`, ch: [{ l: '한 편 더 찍는다', sub: '구단 +1억 · 팬 + · 컨디션 -', fx: { cash: 10000, fans: 700, cond: -8 } }, { l: '이번엔 쉬게 한다', sub: '컨디션 +', fx: { cond: 6 } }] }
        : { subj: '다른 팀 선수가 그 광고를 찍었어요', body: `우리가 미룬 광고를 다른 팀 선수가 찍었어요. ${jo(p.name, '은', '는')} 아무렇지 않은 척하지만 아쉬워하는 눈치예요.`, ch: [{ l: '다음 광고는 꼭 잡아 주겠다고 한다', sub: '선수 기분 +', fx: { mood: 4 } }, { l: '야구에만 집중하자고 한다', sub: '컨디션 +', fx: { cond: 3 } }] }),
      (p, a, b) => ({ subj: '광고 이야기, 이렇게 끝났어요', body: a === 0 && b === 0 ? `두 번째 광고까지 대박이 났어요. 대신 ${jo(p.name, '은', '는')} 한동안 방망이가 무거웠대요.` : a === 0 ? `한 편만 찍고 쉰 게 맞았어요. ${jo(p.name, '은', '는')} 다시 몸이 가벼워졌어요.` : `${jo(p.name, '은', '는')} 오히려 이를 악물었어요. 요즘 훈련을 제일 오래 해요.`, fx: a === 0 && b === 0 ? { fans: 600 } : { cond: 4, mood: 2 } }),
    ],
  },
  school: {
    pick: (S) => first(S).filter((p) => p.age <= 30 && !p.foreign).sort(() => R() - 0.5)[0],
    s: [
      (p) => ({ subj: `${p.name}의 모교 야구부 장비가 낡았대요`, body: `${jo(p.name, '이', '가')} 다닌 고등학교 야구부가 헬멧이 깨진 채로 연습한대요. ${jo(p.name, '이', '가')} 구단에 조심스럽게 얘기했어요.`,
        ch: [{ l: '구단 이름으로 장비를 보낸다', sub: '-2천만 · 팬 + · 선수 기분 +', fx: { cash: -2000, fans: 700, mood: 4 } }, { l: '선수가 직접 다녀오게 한다', sub: '선수 기분 +', fx: { mood: 3 } }] }),
      (p) => ({ subj: '모교 후배에게 편지가 왔어요', body: `"${p.name} 선배님처럼 프로에 가고 싶어요. 언젠가 꼭 같이 뛰고 싶어요." 후배가 손으로 쓴 편지예요. ${jo(p.name, '은', '는')} 편지를 사물함에 붙여 뒀대요.`,
        ch: [{ l: '후배를 홈경기 시구에 부른다', sub: '팬 +', fx: { fans: 600 } }, { l: '사인 글러브를 보낸다', sub: '선수 기분 +', fx: { mood: 2 } }] }),
      (p, a, b) => ({ subj: '모교 이야기, 이렇게 끝났어요', body: b === 0 ? `후배가 시구한 날 ${jo(p.name, '이', '가')} 결정적인 한 방을 쳤어요. 학교 야구부에 우리 팀 깃발이 걸렸대요.` : '후배는 그 글러브를 끼고 전국 대회에 나갔대요. 몇 년 뒤 드래프트에서 이름이 보일지도 몰라요.', fx: { cond: 5, fans: 300 } }),
    ],
  },
  vet: {
    pick: (S) => first(S).filter((p) => p.age >= 33).sort((a, b) => b.age - a.age)[0],
    s: [
      (p) => ({ subj: `${p.name}, 올해가 마지막일지도 몰라요`, body: `${p.age}살 ${jo(p.name, '이', '가')} 감독에게 "몸이 예전 같지 않다"고 털어놨대요. 은퇴는 아직 정하지 않았어요.`,
        ch: [{ l: '마지막일 수 있으니 예우해 준다', sub: '팬 + · 선수 기분 +', fx: { fans: 800, mood: 5 } }, { l: '끝까지 경쟁하라고 한다', sub: '컨디션 +', fx: { cond: 5 } }] }),
      (p, a) => (a === 0
        ? { subj: `원정 구장마다 ${p.name}에게 꽃다발을 줘요`, body: `소문이 나서 다른 구장 팬들도 ${jo(p.name, '을', '를')} 박수로 맞아 줘요. ${jo(p.name, '은', '는')} 어린 선수들에게 하나씩 노하우를 알려 주기 시작했어요.`, ch: [{ l: '내년에 코치 자리를 약속한다', sub: '선수 기분 +', fx: { mood: 6 } }, { l: '한 해 더 뛰자고 한다', sub: '컨디션 +', fx: { cond: 4 } }] }
        : { subj: `${jo(p.name, '이', '가')} 다시 주전 자리를 노려요`, body: `"아직 안 끝났어요." ${jo(p.name, '이', '가')} 새벽 훈련을 시작했대요. 어린 선수들도 덩달아 일찍 나와요.`, ch: [{ l: '기회를 더 준다', sub: '컨디션 +', fx: { cond: 6 } }, { l: '후배 지도도 맡긴다', sub: '선수 기분 +', fx: { mood: 4 } }] }),
      (p, a) => ({ subj: `${p.name} 이야기, 이렇게 끝났어요`, body: a === 0 ? `${jo(p.name, '은', '는')} 남은 시즌을 웃으면서 뛰고 있어요. 팬들이 '${p.name} 마지막 시즌' 응원가를 만들었대요.` : `${jo(p.name, '은', '는')} 몇 경기에서 젊은 선수 못지않게 뛰었어요. 은퇴 얘기는 쏙 들어갔어요.`, fx: { fans: 400, mood: 3 } }),
    ],
  },
  home: {
    pick: (S) => first(S).filter((p) => p.foreign).sort(() => R() - 0.5)[0],
    s: [
      (p) => ({ subj: `${jo(p.name, '이', '가')} 고향 생각에 잠을 못 잔대요`, body: `통역 말로는 ${jo(p.name, '이', '가')} 요즘 밤마다 가족과 영상 통화만 한대요. 표정이 어두워졌어요.`,
        ch: [{ l: '가족을 한국에 초청한다', sub: '-3천만 · 선수 기분 ++', fx: { cash: -3000, mood: 8 } }, { l: '동료들과 고향 음식 저녁을 연다', sub: '-500만 · 선수 기분 +', fx: { cash: -500, mood: 4 } }] }),
      (p, a) => ({ subj: a === 0 ? `${p.name} 가족이 구장에 왔어요` : `${jo(p.name, '이', '가')} 김치찌개에 빠졌어요`, body: a === 0 ? `아이들이 관중석에서 아빠 이름을 외쳤어요. ${jo(p.name, '은', '는')} 그날 처음으로 크게 웃었대요. 가족이 한 달 더 있고 싶어 해요.` : `동료들이 데려간 식당에서 ${jo(p.name, '이', '가')} 한국 음식에 빠졌대요. 이제 통역 없이 몇 마디 해요.`,
        ch: a === 0 ? [{ l: '한 달 더 머물게 한다', sub: '-1천만 · 컨디션 +', fx: { cash: -1000, cond: 6 } }, { l: '시즌 끝나고 다시 오게 한다', sub: '', fx: {} }] : [{ l: '한국어 선생님을 붙여 준다', sub: '-300만 · 선수 기분 +', fx: { cash: -300, mood: 4 } }, { l: '이대로 둔다', sub: '', fx: {} }] }),
      (p) => ({ subj: `${p.name} 이야기, 이렇게 끝났어요`, body: `${jo(p.name, '은', '는')} 이제 "여기가 두 번째 고향"이라고 해요. 재계약 얘기가 나오면 마음이 우리 쪽으로 기울 거예요.`, fx: { mood: 5, cond: 4 } }),
    ],
  },
  duel: {
    pick: (S) => { const L = first(S).filter((p) => p.type !== 'P'); for (const a of L) { if (a.age > 24) continue; const b = L.find((q) => q !== a && q.pos === a.pos && q.age >= 28); if (b) return [a, b]; } return null; },
    s: [
      (p, a, b, S, A) => { const v = S.players[A.duel]; return { subj: `${jo(p.name, '과', '와')} ${v ? v.name : '선배'}의 주전 경쟁`, body: `같은 자리의 신예 ${jo(p.name, '과', '와')} ${v ? `베테랑 ${v.name}` : '베테랑'}이 주전 자리를 두고 붙었어요. 감독이 구단주 생각을 묻네요.`,
        ch: [{ l: `신예 ${p.name}에게 기회를`, sub: '신예 기분 +', fx: { mood: 5 } }, { l: '선배에게 맡긴다', sub: '신예 기분 조금 -', fx: { mood: -2 } }] }; },
      (p, a) => ({ subj: a === 0 ? `${p.name}, 기회를 받고 2주가 지났어요` : `벤치에서 ${jo(p.name, '이', '가')} 이를 악물었어요`, body: a === 0 ? `${jo(p.name, '은', '는')} 실수도 했지만 수비 하나는 확실히 좋아졌대요. 선배는 조용히 개인 훈련을 늘렸어요.` : `${jo(p.name, '은', '는')} 경기 끝나고 혼자 남아 배팅 연습을 해요. 코치들이 "저러다 크게 된다"고 해요.`,
        ch: [{ l: '지금 정한 대로 간다', sub: '컨디션 +', fx: { cond: 3 } }, { l: '번갈아 쓰자고 한다', sub: '선수 기분 조금 +', fx: { mood: 2 } }] }),
      (p, a) => ({ subj: '주전 경쟁, 이렇게 끝났어요', body: a === 0 ? `${jo(p.name, '이', '가')} 자리를 지켰어요. 선배는 "이제 네 자리"라며 어깨를 두드려 줬대요.` : `${jo(p.name, '은', '는')} 벤치에서 보낸 시간이 약이 됐대요. 기회가 오면 바로 잡을 준비가 됐어요.`, fx: { cond: 5, mood: 3 } }),
    ],
  },
};
function applyFx(S, p, fx, why) {
  const t = U(S); if (!fx) return;
  if (fx.fans) t.fans = Math.max(1000, t.fans + fx.fans);
  if (fx.cash) { t.cash += fx.cash; if (fx.cash > 0) t.ledger.income = (t.ledger.income || 0) + fx.cash; else t.ledger.expense = (t.ledger.expense || 0) - fx.cash; }
  if (p && fx.mood) addMoodEvent(p, why, fx.mood, 3);
  if (p && fx.cond) p.cond = clamp((p.cond ?? 85) + fx.cond, 30, 100);
}
const stepOf = (S, A) => { const p = S.players[A.pid]; return p ? ARCS[A.k].s[A.step](p, A.ans[0], A.ans[1], S, A) : null; };
function sendStep(S, A) {
  const F = fn(S), p = S.players[A.pid]; if (!p || p.team !== S.userTeamId) { F.arc = null; return false; }
  const st = stepOf(S, A), data = { k: A.k, step: A.step };
  if (st.ch) { pushMail(S, { from: p.id, kind: 'rn_arc', subject: st.subj, body: st.body, choices: st.ch.map((c) => ({ label: c.l, sub: c.sub || '' })), data }); A.wait = true; }
  else { pushMail(S, { from: p.id, kind: 'rn_arc', subject: st.subj, body: st.body, data }); applyFx(S, p, st.fx, st.subj); story(S, p, st.subj.replace(/, 이렇게 끝났어요$/, ''), '📖'); F.arc = null; F.arcDone = [...(F.arcDone || []), A.k].slice(-5); }
  A.step++; A.at = weekAbs(S); return true;
}
// 사건 편지 자리: 이야기가 진행 중이면 다음 편지, 아니면 가끔(40%) 새 이야기를 시작해요. true면 이번 자리는 이야기가 썼어요
export function arcSlot(S) {
  const F = fn(S), now = weekAbs(S);
  if (F.arc) { if (F.arc.wait || now - F.arc.at < 2) return true; return sendStep(S, F.arc); }
  if (S.phase !== 'regular' || R() > 0.4) return false;
  const used = new Set(F.arcDone || []), keys = Object.keys(ARCS).filter((k) => !used.has(k)).sort(() => R() - 0.5);
  for (const k of keys) {
    const got = ARCS[k].pick(S); if (!got) continue;
    const [p, v] = Array.isArray(got) ? got : [got, null];
    const A = { k, pid: p.id, step: 0, ans: [], at: now, duel: v ? v.id : null }; F.arc = A; return sendStep(S, A);
  }
  return false;
}
export function arcAnswer(S, m, idx) {
  const F = fn(S), A = F.arc, d = m.data || {}; m.resolved = true; m.read = true; m.answer = idx;
  if (!A || A.k !== d.k || A.step - 1 !== d.step) return '';
  const p = S.players[A.pid], st = p ? ARCS[A.k].s[d.step](p, A.ans[0], A.ans[1], S, A) : null, c = st?.ch?.[idx];
  if (c) applyFx(S, p, c.fx, m.subject);
  A.ans[d.step] = idx; A.wait = false; A.at = Math.min(A.at, weekAbs(S));
  return '2주쯤 뒤에 이어지는 소식이 올 거예요.';
}

// ── 도발 편지 줄이기: 라이벌 팀 단장 도발만 4주에 한 번 구단주에게, 나머지는 비서가 바로 '경기로 보여주겠다' ──
export function tauntTrim(S, answerOne) {
  const F = fn(S), now = weekAbs(S), rid = rival(S)?.id; let n = 0;
  for (const m of S.inbox || []) {
    if (m.kind !== 'rivalTaunt' || m.resolved) continue;
    if (m.data?.tid === rid && (m.week === F.tauntAt || now - (F.tauntAt ?? -9) >= 4)) { F.tauntAt = m.week; continue; }
    try { answerOne(m, 1, true); m.auto = true; n++; } catch (e) { console.warn('taunt', e); }
  }
  return n;
}
