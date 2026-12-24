// 국내 리그 AI 구단 (가상 구단 — 나중에 라이선스를 받으면 실제 구단으로 바꿀 수 있게 id·도시만 맞춰 둠)
// strength = 목표 전력, style = 운영 성향, motto = 팀 컬러 한 줄
export const KBO_TEAMS = [
  { id: 'phoenix', city: '대구', name: '대구 피닉스', short: '피닉스', color: '#d9342b', color2: '#222222', alt: ['대구 썬더버즈', '썬더버즈'], emblem: 'flame', strength: 72, style: 'win', motto: '폭염 분지 · 강속구 투수 왕국' },
  { id: 'fox', city: '광주', name: '광주 붉은여우', short: '붉은여우', color: '#e8662f', color2: '#fff1dc', alt: ['광주 레드테일즈', '레드테일즈'], emblem: 'star', strength: 72, style: 'balanced', motto: '영원한 라이벌 · 발 빠른 주루' },
  { id: 'whale', city: '부산', name: '부산 블루웨일즈', short: '웨일즈', color: '#2f7fd6', color2: '#ffffff', alt: ['부산 마린즈', '마린즈'], emblem: 'wave', strength: 71, style: 'win', motto: '거포 군단 · 팬 열기 최고' },
  { id: 'owl', city: '수원', name: '수원 미드나잇아울즈', short: '아울즈', color: '#3b3a78', color2: '#c0c6cf', alt: ['수원 나이트호크스', '나이트호크스'], emblem: 'moon', strength: 70, style: 'develop', motto: 'IT 도시 · 데이터 야구' },
  { id: 'wolf', city: '춘천', name: '춘천 아이스울브즈', short: '울브즈', color: '#5aa9d6', color2: '#c0c6cf', alt: ['춘천 아이스베어즈', '베어즈'], emblem: 'shield', strength: 70, style: 'balanced', motto: '설산의 짠물 야구 · 철벽 수비' },
  { id: 'beaver', city: '인천', name: '인천 아이언비버즈', short: '비버즈', color: '#7d879b', color2: '#ff7a2f', alt: ['인천 하버스', '하버스'], emblem: 'anchor', strength: 69, style: 'balanced', motto: '항만의 근성 · 역전승 1위' },
  { id: 'rocket', city: '대전', name: '대전 로켓츠', short: '로켓츠', color: '#16a3a8', color2: '#ffffff', alt: ['대전 스타게이저스', '스타게이저'], emblem: 'bolt', strength: 69, style: 'develop', motto: '과학도시 · 분석 야구' },
  { id: 'tanger', city: '제주', name: '제주 탠저린즈', short: '탠저린즈', color: '#ff9a1f', color2: '#2f8a3c', alt: ['제주 감귤즈', '감귤즈'], emblem: 'ball', strength: 68, style: 'develop', motto: '섬 원정 · 체력 관리가 관건' },
  { id: 'bunny', city: '창원', name: '창원 블로섬버니즈', short: '버니즈', color: '#ff8fb1', color2: '#ffffff', alt: ['창원 체리즈', '체리즈'], emblem: 'heart', strength: 68, style: 'balanced', motto: '벚꽃 인기 구단 · 성적은 롤러코스터' },
];
// 예전 세이브(실제 구단 패러디 이름)를 가상 구단으로 바꿀 때 쓰는 짝 — 같은 연고 도시끼리 짝지음
// 유저가 지은 구단 이름이 AI 구단과 겹치면, 그 AI 구단은 다른 이름(alt)을 써요
const norm = (x) => String(x || '').replace(/\s/g, '');
export function clashes(userName, t) {
  const u = norm(userName).replace(/^(서울|인천|수원|대전|대구|광주|부산|창원|울산|청주|전주|제주|포항|춘천)/, '');
  if (!u) return false;
  const a = norm(t.short), b = norm(t.name);
  return a === u || b.endsWith(u) || u.endsWith(a) || (u.length >= 3 && b.includes(u));
}
export function fixClashes(state) {
  const user = state.teams[state.userTeamId];
  const defs = Object.fromEntries(KBO_TEAMS.map((d) => [d.id, d]));
  for (const tid of state.teamOrder) {
    const t = state.teams[tid];
    const d = defs[tid] || defs[OLD_KBO_MAP[tid]];
    if (!t || t.isUser || !d) continue;
    if (clashes(user.name, d)) { t.name = d.alt[0]; t.short = d.alt[1]; }
  }
}
export const OLD_KBO_MAP = { kia: 'fox', samsung: 'phoenix', ssg: 'beaver', hanwha: 'rocket', kt: 'owl', lotte: 'whale', nc: 'bunny', lg: 'wolf', doosan: 'tanger' };

export const CLUB_COLORS = [
  { name: '크림슨 레드', primary: '#ef4444', secondary: '#450a0a' },
  { name: '로열 블루', primary: '#3b82f6', secondary: '#172554' },
  { name: '에메랄드', primary: '#10b981', secondary: '#022c22' },
  { name: '골드', primary: '#f59e0b', secondary: '#451a03' },
  { name: '퍼플', primary: '#8b5cf6', secondary: '#2e1065' },
  { name: '시안', primary: '#06b6d4', secondary: '#083344' },
  { name: '핑크', primary: '#ec4899', secondary: '#500724' },
  { name: '블랙', primary: '#e5e7eb', secondary: '#0a0a0a' },
];

export const EMBLEMS = {
  flame: 'M12 2c1.5 3.5 5 5.2 5 9.5a5 5 0 11-10 0c0-2.1 1-4.1 2.2-5.5.2 1.8 1.3 2.8 2.3 3.2C11.1 6.7 11.4 4.2 12 2z',
  crown: 'M3 17l2-9 4.5 4L12 5l2.5 7L19 8l2 9H3zm0 2h18v2H3v-2z',
  bolt: 'M13 2L4 14h6l-1 8 9-12h-6l1-8z',
  shield: 'M12 2l8 3.5v6c0 5-3.4 9.3-8 10.5-4.6-1.2-8-5.5-8-10.5v-6L12 2z',
  star: 'M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.27 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z',
  wings: 'M2 10c3-4 7-6 10-6s7 2 10 6c-2 1-4 1.5-6 1.5L12 20 8 11.5c-2 0-4-.5-6-1.5z',
  anchor: 'M12 2a3 3 0 011 5.83V10h3v2h-3v7.9A7 7 0 0019 13h2a9 9 0 01-18 0h2a7 7 0 006 6.9V12H8v-2h3V7.83A3 3 0 0112 2z',
  dino: 'M4 20l2-6-3-3 4-1 2-5 3 3 4-2 1 4 4 1-3 3 2 6h-3l-2-4h-4l-2 4H4z',
  wave: 'M12 2.5c3 3.2 5 5.4 5 7.8a5 5 0 01-10 0c0-2.4 2-4.6 5-7.8zM2 17c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2v3c-2.5 0-2.5-2-5-2s-2.5 2-5 2-2.5-2-5-2-2.5 2-5 2z',
  moon: 'M20 15.5A8.5 8.5 0 118.5 4a7 7 0 0011.5 11.5z',
  heart: 'M12 21s-8.5-5.3-8.5-11.2A4.6 4.6 0 0112 7a4.6 4.6 0 018.5 2.8C20.5 15.7 12 21 12 21z',
  ball: 'M12 2a10 10 0 100 20 10 10 0 000-20zm-5.5 4.2c1.4 1.6 2.2 3.6 2.2 5.8s-.8 4.2-2.2 5.8M17.5 6.2c-1.4 1.6-2.2 3.6-2.2 5.8s.8 4.2 2.2 5.8',
};

export const CITIES = ['서울', '인천', '수원', '대전', '대구', '광주', '부산', '창원', '울산', '청주', '전주', '제주', '포항', '춘천'];

// 해외 리그 구단은 모두 가상 이름이에요 (실제 구단·모기업 이름을 쓰지 않아요). 예전 저장에 남은 이름은 rn.js repair()가 id로 찾아 바꿔요
export const NPB_TEAMS = [
  { id: 'hawks', city: '후쿠오카', name: '후쿠오카 썬호크스', short: '썬호크스', color: '#f59e0b', color2: '#111827', emblem: 'wings', strength: 72, style: 'win' },
  { id: 'tigers', city: '오사카', name: '오사카 스트라이프스', short: '스트라이프스', color: '#eab308', color2: '#111827', emblem: 'flame', strength: 71, style: 'balanced' },
  { id: 'giants', city: '도쿄', name: '도쿄 타이탄즈', short: '타이탄즈', color: '#f97316', color2: '#111827', emblem: 'crown', strength: 71, style: 'win' },
  { id: 'buffaloes', city: '오사카', name: '나니와 바이슨즈', short: '바이슨즈', color: '#1e3a8a', color2: '#c7a84f', emblem: 'bolt', strength: 70, style: 'develop' },
  { id: 'swallows', city: '도쿄', name: '도쿄 레인보우즈', short: '레인보우즈', color: '#15803d', color2: '#e5e7eb', emblem: 'wings', strength: 69, style: 'balanced' },
  { id: 'baystars', city: '요코하마', name: '요코하마 하버라이츠', short: '하버라이츠', color: '#2563eb', color2: '#e5e7eb', emblem: 'star', strength: 69, style: 'develop' },
  { id: 'carp', city: '히로시마', name: '히로시마 모미지스', short: '모미지스', color: '#dc2626', color2: '#e5e7eb', emblem: 'anchor', strength: 68, style: 'develop' },
  { id: 'fighters', city: '삿포로', name: '삿포로 스노우베어즈', short: '스노우베어즈', color: '#0284c7', color2: '#111827', emblem: 'shield', strength: 68, style: 'develop' },
  { id: 'marines', city: '지바', name: '지바 씨걸스', short: '씨걸스', color: '#334155', color2: '#e5e7eb', emblem: 'anchor', strength: 67, style: 'balanced' },
];

export const MLB_TEAMS = [
  { id: 'dodgers', city: 'LA', name: 'LA 선셋츠', short: '선셋츠', color: '#005a9c', color2: '#e5e7eb', emblem: 'star', strength: 73, style: 'win' },
  { id: 'yankees', city: '뉴욕', name: '뉴욕 스카이라이너즈', short: '스카이라이너즈', color: '#1e293b', color2: '#e5e7eb', emblem: 'crown', strength: 72, style: 'win' },
  { id: 'braves', city: '애틀랜타', name: '애틀랜타 피치스', short: '피치스', color: '#ce1141', color2: '#13274f', emblem: 'flame', strength: 71, style: 'balanced' },
  { id: 'phillies', city: '필라델피아', name: '필라델피아 리버티즈', short: '리버티즈', color: '#e81828', color2: '#002d72', emblem: 'bolt', strength: 71, style: 'win' },
  { id: 'astros', city: '휴스턴', name: '휴스턴 오비터즈', short: '오비터즈', color: '#eb6e1f', color2: '#002d62', emblem: 'star', strength: 70, style: 'balanced' },
  { id: 'padres', city: '샌디에이고', name: '샌디에이고 서퍼즈', short: '서퍼즈', color: '#78350f', color2: '#ffc425', emblem: 'shield', strength: 70, style: 'balanced' },
  { id: 'orioles', city: '볼티모어', name: '볼티모어 크랩스', short: '크랩스', color: '#df4601', color2: '#111827', emblem: 'wings', strength: 69, style: 'develop' },
  { id: 'rangers', city: '텍사스', name: '텍사스 론스타즈', short: '론스타즈', color: '#003278', color2: '#c0111f', emblem: 'bolt', strength: 69, style: 'balanced' },
  { id: 'cubs', city: '시카고', name: '시카고 윈디즈', short: '윈디즈', color: '#0e3386', color2: '#cc3433', emblem: 'ball', strength: 68, style: 'develop' },
];


// 도시별 엠블럼 — v7부터 블록 타일 위 이모지(emo)로 그려요. img는 예전 세이브 호환용
export const CITY_EMBLEMS = {
  서울: { img: 'e0', emo: '🔥', mascot: '피닉스', ko: '불사조', color: 0 },
  인천: { img: 'e1', emo: '✈️', mascot: '윙스', ko: '비행기·등대', color: 1 },
  수원: { img: 'e2', emo: '🛡️', mascot: '가디언즈', ko: '성곽 수호대', color: 2 },
  대전: { img: 'e3', emo: '☄️', mascot: '코메츠', ko: '혜성', color: 4 },
  대구: { img: 'e4', emo: '🌅', mascot: '선라이즈', ko: '태양', color: 3 },
  광주: { img: 'e5', emo: '🕊️', mascot: '크레인즈', ko: '두루미', color: 0 },
  부산: { img: 'e6', emo: '🦈', mascot: '샤크스', ko: '상어', color: 1 },
  창원: { img: 'e7', emo: '🤖', mascot: '스틸봇', ko: '강철 로봇', color: 5 },
  울산: { img: 'e8', emo: '🐋', mascot: '웨일즈', ko: '고래', color: 5 },
  청주: { img: 'e9', emo: '🦉', mascot: '아울스', ko: '부엉이', color: 2 },
  전주: { img: 'e10', emo: '🦊', mascot: '폭스', ko: '여우', color: 0 },
  제주: { img: 'e11', emo: '🐴', mascot: '포니즈', ko: '조랑말', color: 3 },
  포항: { img: 'e12', emo: '🔨', mascot: '해머즈', ko: '대장간 해머', color: 3 },
  춘천: { img: 'e13', emo: '🦦', mascot: '오터스', ko: '수달', color: 5 },
};

export const EMBLEM_EMO = Object.fromEntries(Object.values(CITY_EMBLEMS).map((c) => [c.img, c.emo]));
