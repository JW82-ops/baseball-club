// 스카우트 면담실·굿즈샵 2.5D 시안 (시험용 — 레포 본 코드에는 안 들어감)
window.roomMock = async (kind, l, panel) => {
  const pl = await import('/proto/renewal/places.js'), cl = await import('/js/data/club.js'), { C } = await import('/proto/renewal/stadium.js');
  const $ = (id) => document.getElementById(id), st = window.__st;
  if (kind === 'scout') {
    cl.SUBS.scout = { icon: '🔍', minLv: 1, fmt: (v) => `스카우트 ${v}명`, levels: [{ val: 2, cost: 0 }, { val: 3, cost: 3000 }, { val: 5, cost: 8000 }] };
    const O = pl.PLACES.office;
    O.mgr = { img: 'scout', who: '스카우트 팀장' };
    O.names = { ...(O.names || {}), scout: ['컨테이너 면담실', '스카우트 면담실', '스카우팅 라운지'] };
    O.say = { ...(O.say || {}), scout: ['컨테이너라 좁지만… 눈은 살아 있습니다! 오늘 고교생 하나 불렀어요.', '면담실이 생기니 부모님들 표정이 달라요. 계약이 훨씬 수월해졌습니다.', '데이터 화면으로 보니 <b>잠재력 범위</b>가 훨씬 좁게 보여요!'] };
    const SC = { cap: C.navy, shirt: C.navy, hand: C.skin }, KID = { cap: C.green, shirt: C.white }, MOM = { hat: 'hair', hairC: 0x3a2a1a, shirt: C.pink, hand: C.skin, shoe: C.navy }, AS = { hat: 'hair', hairC: 0x5a3a1a, shirt: C.sky, hand: C.skin };
    const cast = {
      1: [{ act: 'talk', at: [40, 68], look: SC, prop: 'clip', yaw: 0.5, say: 'scoutr' }, { act: 'sit', at: [56, 70], yaw: -0.5, look: KID, say: 'kidr' }, { act: 'cat', path: [[66, 74], [80, 72]], k: 1.0, speed: 1, look: { cap: 0xd9a066, shirt: 0xd9a066 } }],
      2: [{ act: 'talk', at: [34, 70], look: SC, prop: 'clip', yaw: 0.6, say: 'scoutr' }, { act: 'sit', at: [56, 66], yaw: -0.6, look: KID, say: 'kidr' }, { act: 'sit', at: [66, 67], yaw: -0.6, look: MOM, say: 'momr' }, { act: 'carry', path: [[88, 74], [76, 74]], speed: 1.2, look: AS, prop: 'papers', say: 'asr' }],
      3: [{ act: 'talk', at: [30, 70], look: SC, prop: 'clip', yaw: 0.6, say: 'scoutr' }, { act: 'sit', at: [44, 64], yaw: 0.2, look: KID, say: 'kidr' }, { act: 'sit', at: [58, 64], yaw: -0.2, look: MOM, say: 'momr' }, { act: 'type', at: [76, 70], look: AS, yaw: -0.6, say: 'asr' }, { act: 'phone', at: [88, 76], look: { ...AS, shirt: C.gold }, prop: 'phone', yaw: -0.5 }],
    };
    O.rooms = { scout: { pre: 'scout', dir: 'office/', cast: (lv) => cast[lv], tip: '스카우트가 데려온 선수를 직접 만나는 방이에요.', lines: { scoutr: ['직구가 살아 있어요!', '변화구 하나만 더 보죠', '부모님, 매화 자랑 좀 할게요'], kidr: ['꼭 매화에서 뛰고 싶어요!', '커브 자신 있어요!', '떨려요…'], momr: ['우리 애 잘 부탁드려요', '계약금은 얼마나…?'], asr: ['리포트 정리했습니다', '영상 다시 돌려볼게요'] } } };
    st.S.places.office.subs.scout = l;
    st.S.room = null; st.enterRoom('scout', 422, 220);
  } else {
    pl.PLACES.stadium.mgr = { img: 'sec', who: '굿즈샵 점장' };
    st.S.places.stadium.subs.teamstore = l; st.S.room = null; st.enterRoom('teamstore', 422, 220);
  }
  await new Promise((r) => setTimeout(r, 1800));
  if (!panel) return;
  const d = $('dim'); d.style.setProperty('--sx', '560px'); d.style.setProperty('--sy', '250px'); d.classList.add('on');
  const card = kind === 'scout' ? `<div class="pic" style="background-image:url(../../assets/ui/p4.webp);background-size:150%;background-position:50% 18%"><span class="lvtag">고3 · 투수</span></div>
     <h3>서도윤 <span style="font-size:12px;color:#7a6a4a">18세 · 146km</span></h3>
     <div class="row"><span class="chip"><span class="ico">⚾</span>구속 B</span><span class="chip"><span class="ico">🎯</span>제구 C</span><span class="chip"><span class="ico">🌀</span>변화 ?</span></div><div class="row"><span class="chip" style="border-color:#a8343a;color:#a8343a"><span class="ico">✨</span>잠재력 A~S? · 계약금 4,000만</span></div>
     <div class="row b"><button class="cb">✍️ 계약 제안</button><button class="cb or">👀 더 보기</button></div>`
    : `<div class="pic"><span class="big">🧸</span><span class="lvtag">새 굿즈</span></div>
     <h3>새 굿즈 만들기</h3>
     <div class="row"><span class="chip"><span class="ico">🌸</span>인형 300만</span><span class="chip"><span class="ico">🧣</span>타월 150만</span></div><div class="row"><span class="chip"><span class="ico">📸</span>포토카드 200만</span><span class="chip"><span class="ico">💰</span>오늘 128만</span></div>
     <div class="row b"><button class="cb">🛠️ 만들기</button><button class="cb or">🏷️ 가격</button></div>`;
  const talk = kind === 'scout' ? '구단주님, 이 친구 <b>직구가 살아 있어요</b>. 변화구는 한 번 더 봐야 알겠습니다. 다른 구단도 노리고 있어요!' : '구단주님, 오늘 <b>모자가 42개</b>나 팔렸어요! 새 굿즈를 하나 더 만들어 볼까요?';
  $('sheet').innerHTML = `<img class="bust" src="../../assets/ui/${kind === 'scout' ? 'scout' : 'sec'}.webp" alt=""><div class="talk"><span class="nm">${kind === 'scout' ? '스카우트 팀장' : '굿즈샵 점장'}</span>${talk}</div><div class="fcard" style="height:158px"><div class="x">✕</div>${card}</div>`;
  $('sheet').classList.add('on'); $('mgr').style.display = 'none'; $('rbtns') && ($('rbtns').style.display = 'none');
  await new Promise((r) => setTimeout(r, 600));
};
