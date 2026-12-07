// 스폰서 브랜드 로고 · 미션 장면 그림
const NAMES = ['동네치킨', '한빛신협', '대박분식', '우리동네 마트', '시민약국', '골목커피', '치킨왕', '스타음료', '청춘라면', '그린건설', '바다캐피탈', '하늘여행', '한빛전자', '마루증권', '대한자동차', '코리아텔레콤', '누리항공', '태양에너지', '아틀라스 모터스', '노바 스포츠', '오로라 테크', '제니스 항공', '퀀텀 뱅크', '하늘항공'];
function hash(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
const logoCache = new Map();
const LOGO_COL = ['#d9473b', '#2f7fd6', '#2f8a3c', '#ff7a2f', '#7a3a9c', '#16a3a8', '#c99a10', '#1d2b53'];
// 브랜드 이름 앞 두 글자를 블록 타일에 (v7: 그림 파일 대신 코드로)
export function sponsorLogo(name) {
  if (logoCache.has(name)) return logoCache.get(name);
  let url = '';
  try {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d'), col = LOGO_COL[hash(name) % LOGO_COL.length];
    g.fillStyle = '#0e1630'; g.fillRect(0, 0, 96, 96);
    g.fillStyle = col; g.fillRect(6, 6, 84, 84);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(6, 6, 84, 14);
    g.fillStyle = '#fff'; g.font = '900 34px "Pretendard Variable", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(name).replace(/\s/g, '').slice(0, 2), 48, 52);
    url = c.toDataURL();
  } catch { url = ''; }
  logoCache.set(name, url);
  return url;
}
const MISSION_IMG = { w: 'm_win', hr: 'm_hr', sb: 'm_sb', runs: 'm_runs', shutout: 'm_shut', qs: 'm_qs', hits10: 'm_hits', youngHr: 'm_young', so: 'm_so' };
export const missionImg = (m) => `img/mission/${MISSION_IMG[m.metric] || 'm_win'}.webp`;
