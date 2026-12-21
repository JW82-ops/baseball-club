// 스폰서 회사 로고(가상 회사, Higgsfield 그림 assets/ui/sp/l{단계}{순서}.webp)와 광고 자리 그림(s_{자리}.webp)
// 회사 이름은 엔진 목록(js/data/club.js SPONSOR_TIERS)의 순서 그대로 그림과 짝지어요.
import { SPONSOR_TIERS } from '../../js/data/club.js';
const BASE = new URL('../../assets/ui/sp/', import.meta.url).href;
export function spLogo(name) {
  for (let t = 0; t < SPONSOR_TIERS.length; t++) { const i = SPONSOR_TIERS[t].names.indexOf(name); if (i >= 0) return `${BASE}l${t}${i}.webp`; }
  return `${BASE}l35.webp`;
}
export const spSlotImg = (slot) => `${BASE}s_${slot}.webp`;
// 광고가 들어가는 자리 설명 (진열장 명판을 누르면 나와요)
export const SP_WHERE = {
  main: '우리 선수 유니폼 가슴 한가운데에 로고가 들어가요',
  sleeve: '유니폼 소매에 동그란 패치로 들어가요',
  broadcast: '경기 중계 화면과 전광판 아래 줄에 이름이 나와요',
  equipment: '선수 글러브·배트 같은 용품에 로고가 들어가요',
  naming: '홈 구장 정문 간판에 회사 이름이 들어가요',
  digital: '구단 앱과 누리집 화면에 로고가 나와요',
};
export function loadImg(src) { return new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }); }
