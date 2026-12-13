// 구단주 산책: 섬에서 선수에게 직접 말을 걸어 기분을 챙겨요 (하루 3번, 같은 선수는 하루 한 번)
import { randInt, chance } from '../core/rng.js';
import { clamp } from '../core/util.js';
import { PERSONALITIES } from '../data/club.js';
import { addMoodEvent } from './mood.js';
import { gameDate } from './calendar.js';

export const TALK_MAX = 3;
export const TALKS = {
  cheer: { icon: '👏', ko: '격려하기', say: '요즘 정말 잘하고 있어!' },
  advice: { icon: '💡', ko: '조언하기', say: '이 부분만 고치면 더 좋아질 거야.' },
  joke: { icon: '😄', ko: '농담 건네기', say: '오늘 숙소 밥은 맛있었어?' },
};
// 성격마다 잘 맞는 말이 달라요
const FIT = {
  leader: { cheer: 5, advice: 6, joke: 4 },
  diligent: { cheer: 6, advice: 9, joke: 2 },
  hothead: { cheer: 6, advice: -6, joke: 7 },
  timid: { cheer: 10, advice: -3, joke: 5 },
  free: { cheer: 4, advice: 2, joke: 10 },
  ambitious: { cheer: 4, advice: 8, joke: 1 },
};
const LINES = {
  great: ['감사합니다, 구단주님! 힘이 나요!', '그 말 꼭 듣고 싶었어요!', '구단주님 덕분에 오늘 더 뛰고 싶어졌어요!'],
  good: ['네, 명심할게요.', '신경 써 주셔서 감사해요.', '하하, 네! 고맙습니다.'],
  meh: ['아, 네…', '네… 알겠습니다.', '음, 그렇군요.'],
};
const BAD = {
  hothead: '제 야구는 제가 알아서 할게요.',
  timid: '제가… 많이 부족한가요…',
  diligent: '지금은 훈련에 집중하고 싶어요.',
};
const dayKey = (s) => `${s.season}|${s.phase}|${s.day ?? 0}|${gameDate(s).label}`;
export function talksToday(s) {
  const t = s.ownerTalk;
  return t && t.k === dayKey(s) ? t.ids : [];
}
export function canTalk(s, pid) {
  const ids = talksToday(s);
  if (ids.includes(pid)) return { ok: false, why: '오늘은 이미 이야기를 나눴어요.' };
  if (ids.length >= TALK_MAX) return { ok: false, why: `오늘 대화는 ${TALK_MAX}번까지예요. 내일 다시 산책해요.` };
  return { ok: true };
}
export function ownerTalk(s, p, kind) {
  if (!p || !TALKS[kind] || !canTalk(s, p.id).ok) return null;
  const pers = p.personality || 'diligent';
  let v = FIT[pers]?.[kind] ?? 3;
  if (pers === 'hothead' && kind === 'advice' && chance(0.3)) v = 4;
  const m = p.morale ?? 70;
  if (m < 40) v += kind === 'cheer' ? 2 : kind === 'advice' ? -2 : 0;
  if (p.injury && kind === 'cheer') v += 3;
  v = clamp(v + randInt(-1, 1), -9, 12);
  const before = Math.round(m);
  addMoodEvent(p, '구단주와 대화', v, 2);
  const k = dayKey(s);
  if (s.ownerTalk?.k !== k) s.ownerTalk = { k, ids: [] };
  s.ownerTalk.ids.push(p.id);
  const tier = v >= 7 ? 'great' : v >= 3 ? 'good' : v >= 0 ? 'meh' : 'bad';
  const e = { great: '😆', good: '🙂', meh: '😐', bad: '😟' }[tier];
  const line = tier === 'bad' ? BAD[pers] || '…지금은 좀 혼자 있고 싶어요.' : LINES[tier][randInt(0, 2)];
  const P = PERSONALITIES[pers] || PERSONALITIES.diligent;
  const hint = tier === 'great' ? `${P.ko}에게 잘 맞는 말이었어요` : tier === 'bad' ? `${P.ko}에게는 안 맞는 말이었어요` : '';
  return { v, e, tier, line, hint, before, after: Math.round(p.morale ?? 70) };
}
