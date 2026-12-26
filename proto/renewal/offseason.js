// 오프시즌 직접 하기 — 이어 하는 게임(rn.js)에서만 켜져요. 그림 방(2.5D) 안에서 엔진 그대로:
//   FA 협상실: 재계약(우리 선수) → FA 시장(다른 구단에서 나온 선수). 탁자 위 계약서의 연봉·기간을 바꾸고 도장을 찍어 제안해요.
//   드래프트 방: 앞에 선 세 후보 이름표 → 아래 판에서 지명. 화이트보드에 지명 순서·다른 구단 지명.
//   구단 사무실 전화: 다른 구단 단장 트레이드 제안(받기·거절·다른 제안).
//   정원(65명)이 꽉 차면 드래프트·FA를 못 해서, 협상실·드래프트 방에서 바로 정리(방출)할 수 있어요.
// 호출: stadium.html (저장이 있을 때) install(PLACES, RN, X)
import { at2, tapAt, DR_SCR, FA_SET } from './places.js';
import { headShot, C } from './stadium.js';
const pface = (n, pid) => headShot(n, { cap: C.brick, pid });   // pid를 주면 이름이 같은 다른 선수 얼굴이 아니라 그 선수 얼굴
import { faceOf } from './hire.js';

const gr = (g) => `<span class="gr g${g}">${g}</span>`;
const jo = (w, a, b) => { const c = (w || '').charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };
const HRT = '<i class="hrt"></i>';
const r100 = (v) => Math.round(v / 100) * 100;
// 오프시즌 길잡이 판: 지금 몇 번째 단계인지 + 다음 단계로 가는 버튼 (오른쪽 위 '옮기기' 간판 밑, 화면 어디서나 보여요)
const STEPS = [['resign', '재계약'], ['draft', '드래프트'], ['fa', 'FA'], ['hire', '선임']];
function navH(cur, btns = [], note = '') {   // 12/26 밤: 오른쪽 큰 단계 판 → 천장 아래 한 줄 작은 표지 (사람을 덮지 않게). 설명은 아래 말풍선에
  const ci = STEPS.findIndex((x) => x[0] === cur);
  return `<div class="pt drow"><i>오프시즌 ${ci + 1}/4 ${STEPS[ci] ? STEPS[ci][1] : ''}</i>${btns.map(([label, key, cls]) => `<b class="tap${cls ? ' ' + cls : ''}" data-tap="${key}">${label} ▸</b>`).join('')}</div>`;
}

export function install(PLACES, R, X) {
  const cer = (o) => import('./ceremony.js?v=2').then((m) => m.ceremony({ play: X.play, ...o })).catch(() => {});   // 계약 뒤 악수·기념사진 장면
  const fmt = X.fmt, M16 = '../../assets/ui/m16/';
  const st = { ni: 0, fi: 0, ci: 0, offer: {} };
  const mode = () => (R.pre() === 'resign' ? 'nego' : R.pre() === 'fa' ? 'fa' : null);
  const back = () => X.go('./hq.html');

  // ── 정원 정리 (방출) ──
  function releaseSheet(x, y, then) {
    const L = R.releaseList(8);
    X.sheet('hire', x, y, `구단 정원은 <b>65명</b>이에요. 지금 <b>${R.roomLeft()}자리</b> 남았어요. 나이가 많고 더 클 여지가 적은 선수부터 보여 드려요. <b>방출</b>을 누르면 남은 연봉·감독 의견을 담은 확인 종이가 떠요. 선수 카드 아래 <b>방출</b>로는 누구든 내보낼 수 있어요.`,
      `<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px 10px;font-size:12px;line-height:1.3;margin-top:2px">${L.map((p) => `<div style="display:flex;align-items:center;gap:4px;white-space:nowrap">${gr(p.grade)}<b style="font-weight:normal;overflow:hidden;text-overflow:ellipsis">${p.name}</b><small style="color:#7a6a4a">${p.pos} ${p.age}세 ${p.lvl}</small><button class="cb or" data-rel="${p.pid}" style="height:24px;font-size:11.5px;padding:0 8px;margin-left:auto">방출</button></div>`).join('')}</div>`);
    X.$('sheet').querySelector('.fcard').style.height = '150px';
    X.$('sheet').querySelectorAll('[data-rel]').forEach((b) => (b.onclick = () => {
      X.close();
      if (window.openRelease) { window.openRelease(b.dataset.rel, (r) => { if (R.S.rn.off && r) R.S.rn.off.left.push(r.name); X.repaint(); X.tip(`<b>${r.name}</b>${jo(r.name, '을', '를')} 웨이버에 올렸어요. 이제 정원이 <b>${R.roomLeft()}자리</b> 남았어요.`); if (then) then(); }); return; }
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '정말?'; return; }
      const n = R.releaseOne(b.dataset.rel); X.repaint(); X.tip(`${n}${jo(n, '과', '와')} 작별했어요. 이제 정원이 <b>${R.roomLeft()}자리</b> 남았어요.`); if (then) then();
    }));
  }

  // ── 회의: 선수 한 명을 두고 스카우트 팀장·감독·2군 감독이 한마디씩 (능력 따라 맞을 수도 틀릴 수도) ──
  function meetingSheet(p, ctx, x, y, back, actLabel, act) {
    const L = R.meeting(p.pid, ctx), has = L.filter((o) => !o.empty), up = has.filter((o) => o.verdict > 0).length, dn = has.filter((o) => o.verdict < 0).length;
    const sum = !has.length ? '아무도 의견을 못 냈어요. 코치진 자리부터 채워야 해요.' : up && !dn ? '다들 찬성이에요.' : dn && !up ? '다들 고개를 젓네요.' : '의견이 갈려요. 누구 말을 믿을지는 구단주님 몫이에요.';
    const row = (o) => `<div class="mt${o.empty ? ' no' : ''} v${o.verdict}"><i style="${o.empty ? '' : `background-image:url(${faceOf(o.name, o.role)})`}"></i><span><em>${o.ko}${o.empty ? '' : ` ${o.name} ${gr(o.grade)}`}</em><br>${o.say}</span></div>`;
    X.sheet('hire', x, y, `<b>${p.name}</b>${jo(p.name, '을', '를')} 두고 회의를 열었어요. ${sum}`,
      `<style>.mts{display:flex;flex-direction:column;gap:7px;margin:-2px 0 0 -104px}.mt{display:flex;align-items:center;gap:9px;background:#fff6dc;border:2px solid #c9a46a;border-radius:10px;padding:5px 10px;font-size:13.5px;line-height:1.4;color:#3e2414}
      .mt i{flex:none;width:34px;height:34px;border-radius:50%;background:#e9cc90 center/118% no-repeat;background-position:50% 30%;border:2px solid #8a5a2c}.mt em{font-style:normal;color:#7a5a3a;font-size:12px}.mt .gr{width:15px;height:15px;font-size:9.5px;vertical-align:-2px}
      .mt.v1{border-color:#2f7d3a;background:#eaf6df}.mt.v-1{border-color:#c0392b;background:#ffe9e0}.mt.no{background:rgba(255,246,220,.55);border-style:dashed;color:#6a5a4a}.mt.no i{background:rgba(0,0,0,.12);border-style:dashed}</style>
      <div class="mts">${L.map(row).join('')}</div>
      <div class="row b" style="margin:6px 0 0 -104px">${act ? `<button class="cb" id="mt_go">${actLabel}</button>` : ''}<button class="cb or" id="mt_back">돌아가기</button></div>`);
    if (act) X.$('mt_go').onclick = act;
    X.$('mt_back').onclick = back;
  }

  // ── 스카우트 면담실: 시즌 중 보고서 (다음 드래프트 진짜 후보 · 관심 선수 · 코치진 회의) ──
  const SR = PLACES.office?.rooms?.scout;
  if (SR) {
    const sp0 = SR.paint, st0 = SR.tap;
    SR.paint = (c) => {
      let s = sp0 ? sp0(c) : ''; const r = R.scoutReport();
      if (r) s += tapAt(c, 44, 33, `<b>스카우트 보고서</b> ${r.list.length}명 ▸<br><small>${r.year} 드래프트 후보 · 관심 ${r.list.filter((x) => x.watched).length}명</small>`, 'tag2' + (r.list.length ? ' hot' : ''), 'rep');
      return s;
    };
    SR.tap = (k, c) => { if (k === 'rep') { const [x, y] = c.at(44, 41); reportSheet(x, y, 0); return null; } return st0 ? st0(k, c) : null; };
    // 해외 리포트: 외국인 시장 후보 (해외 파견 지역 리포트가 쌓일수록 또렷하게, 많이)
    const sp1 = SR.paint, st1 = SR.tap;
    SR.paint = (c) => {
      let s = sp1 ? sp1(c) : ''; const f = R.foreignReport && R.foreignReport(); if (!f) return s;
      const on = f.regs.filter((r) => r.on), nf = f.list.filter((p) => p.find).length;
      s += tapAt(c, 88, 63, `<b>해외 리포트</b> ${f.list.length}명 ▸<br><small>${on.length ? on.map((r) => `${r.ko} ${r.pts}점`).join(' · ') : '해외 파견 없음'}${nf ? ` · 찾은 선수 ${nf}` : ''}</small>`, 'tag2' + (nf ? ' hot' : ''), 'frep');
      return s;
    };
    SR.tap = (k, c) => { if (k === 'frep') { const [x, y] = c.at(84, 66); foreignSheet(x, y, 0); return null; } return st1 ? st1(k, c) : null; };
  }
  function foreignSheet(x, y, pg) {
    const f = R.foreignReport(); if (!f) return;
    const per = 6, pages = Math.max(1, Math.ceil(f.list.length / per)), L = f.list.slice(pg * per, pg * per + per), on = f.regs.filter((r) => r.on);
    const talk = (on.length ? `지금 <b>${on.map((r) => r.ko).join('·')}</b>에 스카우트가 나가 있어요. ` : '해외에 보낸 스카우트가 없어요. 오른쪽 <b>파견 지역</b>을 눌러 <b>미국·호주</b>·중남미·일본·대만으로 보내 보세요. ')
      + `리포트가 쌓일수록 그 지역 선수의 잠재력이 또렷해지고, <b>60점</b>을 넘기면 시즌이 끝날 때 외국인 시장에 그 지역 후보가 더 와요. 우리 외국인 선수 <b>${f.have}/${f.max}명</b>.`;
    const bar = (r) => `<div class="frg${r.on ? ' on' : ''}"><b>${r.ko}</b><i><u style="width:${Math.min(100, r.pts / 2)}%"></u><s style="left:30%"></s><s style="left:60%"></s></i><em>${r.pts}점${r.on ? ' · 파견 중' : ''}</em></div>`;
    const cell = (p) => `<div class="pr${p.find ? ' on' : ''}" data-fr="${p.pid}"><i style="${p.fog ? '' : `background-image:url(${pface(p.name, p.pid)})`}"></i><span><b>${p.find ? '★ ' : ''}${p.fog ? `??? (${p.origin})` : p.name}</b><br><small>${p.pos} ${p.age}세 · ${p.origin}</small></span><em>${gr(p.grade)}<small>${p.fog ? '??' : `${p.lo}~${p.hi}`}</small></em></div>`;
    X.sheet('hire', x, y, talk,
      `<style>.frgs{display:flex;flex-direction:column;gap:4px;margin:-2px 0 8px -104px}.frg{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#f3dcb0}.frg b{font-weight:normal;width:74px}.frg.on b{color:#ffe58a}.frg i{position:relative;flex:1;height:9px;border-radius:5px;background:rgba(0,0,0,.35);overflow:hidden}.frg i u{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#7fd07a,#f0c040)}.frg i s{position:absolute;top:0;bottom:0;width:2px;background:rgba(255,255,255,.5)}.frg em{font-style:normal;flex:none;white-space:nowrap;text-align:right;padding-right:26px}
      .prs{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px;margin:-2px 0 0 -104px}.pr{display:flex;align-items:center;gap:8px;cursor:pointer;background:#fff6dc;border:2px solid #c9a46a;border-radius:10px;padding:5px 9px;font-size:13.5px;line-height:1.35;color:#3e2414;min-width:0}
      .pr i{flex:none;width:36px;height:36px;border-radius:50%;background:#bfae8a center/118% no-repeat;background-position:50% 30%;border:2px solid #8a5a2c}.pr span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pr b{font-weight:normal}.pr small{color:#7a5a3a;font-size:12px}.pr em{flex:none;font-style:normal;display:flex;flex-direction:column;align-items:center}.pr em .gr{width:18px;height:18px;font-size:10px}.pr em small{font-size:11px}
      .pr.on{border-color:#d4a020;background:#fff3c8}</style>
      <div class="frgs">${f.regs.map(bar).join('')}</div>
      <div class="prs">${L.map(cell).join('') || '<div style="color:#f3dcb0;font-size:13px">지금 시장에 나온 외국인 선수가 없어요</div>'}</div>
      <div class="row b" style="margin:6px 0 0 -104px">${pages > 1 ? `<button class="cb or" id="fr_nx" style="height:32px;font-size:13px">다음 장 ▸ ${pg + 1}/${pages}</button>` : ''}<span class="chip">★ 우리 스카우트가 찾은 선수 · 선수를 누르면 계약</span></div>`);
    X.$('sheet').querySelectorAll('[data-fr]').forEach((el) => (el.onclick = () => { const p = R.foreignReport().list.find((q) => q.pid === el.dataset.fr); if (p) foreignOne(p, x, y, pg); }));
    const nx = X.$('fr_nx'); if (nx) nx.onclick = () => foreignSheet(x, y, (pg + 1) % pages);
  }
  function foreignOne(p, x, y, pg) {
    const talk = p.fog ? `<b>${p.origin}</b> ${p.pos}예요. 그쪽 리포트가 적어서 잠재력이 잘 안 보여요. 해외 파견을 <b>${p.regKo}</b>로 보내면 또렷해져요.`
      : `<b>${p.name}</b>(${p.age}세, ${p.origin}) ${p.pos}. 지금 ${p.grade}, 더 크면 <b>${p.lo}~${p.hi}</b>까지 보여요.${p.find ? ' 우리 스카우트가 직접 찾아낸 선수예요.' : ''}`;
    X.sheet('hire', x, y, talk, `<div class="pic" style="${p.fog ? 'background:#bfae8a' : `background-image:url(${pface(p.name, p.pid)});background-size:118%;background-position:50% 30%`}"><span class="lvtag">${p.regKo || '해외'}</span></div>
      <h3 class="ol">${gr(p.grade)}${p.fog ? '???' : p.name} <span style="font-size:12px">${p.pos} · ${p.age}세 · ${p.origin}</span></h3>
      <div class="row"><span class="chip">가능성 ${p.fog ? '??' : `${gr(p.lo)}~${gr(p.hi)}`}</span><span class="chip">보는 눈 ${Math.round(p.acc * 100)}%</span><span class="chip">연봉 ${fmt(p.salary)}</span><span class="chip">계약금 ${fmt(p.fee)}</span></div>
      <div class="row b">${p.why ? `<span class="chip" style="border-color:#c0392b;color:#c0392b">${p.why}</span>` : '<button class="cb" id="fr_ok" style="font-size:14px">1년 계약하기</button>'}<button class="cb or" id="fr_bk" style="font-size:14px">목록으로</button></div>`);
    const ok = X.$('fr_ok'); if (ok) ok.onclick = () => { const r = R.foreignSign(p.pid); X.play(r.ok ? 'applause' : 'mitt', 0.45); if (r.ok) { X.confetti && X.confetti(); X.close(); X.repaint(); cer({ kind: 'foreign', big: true, title: '외국인 선수 영입', sub: p.name, who: { role: 'player', pid: p.pid, name: p.name } }); X.tip(`<b>${p.name}</b> 영입! 2군에서 시작해요. 클럽하우스 작전판에서 1군으로 올릴 수 있어요.`); } else X.tip(r.msg); };
    X.$('fr_bk').onclick = () => foreignSheet(x, y, pg);
  }
  const gface = (p) => (p.fog ? '' : pface(p.name, p.pid));
  function reportSheet(x, y, pg) {
    const r = R.scoutReport(); if (!r) return;
    const per = 6, pages = Math.max(1, Math.ceil(r.list.length / per)), L = r.list.slice(pg * per, pg * per + per);
    const talk = !r.list.length ? '아직 본 선수가 없어요. 파견 지역을 <b>고교·대학</b>으로 보내 두면 주마다 보고서가 쌓여요.'
      : `${r.year} 드래프트 후보 보고서예요. 지금까지 <b>${r.list.length}명</b>을 봤어요. 고교·대학에 오래 보낼수록 더 많이, 더 또렷하게 보여요.${r.hs ? '' : ' 스카우트 팀장이 없어서 잠재력이 흐릿해요.'}`;
    const cell = (p) => `<div class="pr${p.watched ? ' on' : ''}" data-pr="${p.pid}"><i style="${gface(p) ? `background-image:url(${gface(p)})` : ''}"></i><span><b>${p.watched ? HRT : ''}${p.fog ? `??? (${p.origin})` : p.name}</b><br><small>${p.pos} ${p.age}세 · ${p.origin}</small></span><em>${gr(p.lo)}~${gr(p.hi)}</em></div>`;
    X.sheet('hire', x, y, talk,
      `<style>.prs{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px;margin:-2px 0 0 -104px}.pr{display:flex;align-items:center;gap:8px;cursor:pointer;background:#fff6dc;border:2px solid #c9a46a;border-radius:10px;padding:5px 9px;font-size:13.5px;line-height:1.35;color:#3e2414;min-width:0}
      .pr i{flex:none;width:36px;height:36px;border-radius:50%;background:#bfae8a center/118% no-repeat;background-position:50% 30%;border:2px solid #8a5a2c}.pr span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pr b{font-weight:normal}.pr small{color:#7a5a3a;font-size:12px}.pr em{flex:none;font-style:normal}.pr em .gr{width:16px;height:16px;font-size:9.5px}
      .pr.on{border-color:#c0392b;background:#ffe9e0}</style>
      <div class="prs">${L.map(cell).join('') || '<div style="color:#f3dcb0;font-size:12px">보고서가 비어 있어요</div>'}</div>
      <div class="row b" style="margin:6px 0 0 -104px">${pages > 1 ? `<button class="cb or" id="pr_nx" style="height:32px;font-size:13px">다음 장 ▸ ${pg + 1}/${pages}</button>` : ''}<span class="chip">관심 선수는 드래프트 날 ${HRT} 표시로 보여요</span></div>`);
    X.$('sheet').querySelectorAll('[data-pr]').forEach((el) => (el.onclick = () => { const p = R.scoutReport().list.find((q) => q.pid === el.dataset.pr); if (p) prospectSheet(p, x, y, pg); }));
    const nx = X.$('pr_nx'); if (nx) nx.onclick = () => reportSheet(x, y, (pg + 1) % pages);
  }
  function prospectSheet(p, x, y, pg) {
    const talk = p.fog ? `<b>${p.origin}</b> ${p.pos}예요. 아직 몇 번 못 봐서 가능성이 <b>${p.lo}~${p.hi}</b>로 넓어요. 몇 주 더 보면 또렷해져요.`
      : `<b>${p.name}</b>(${p.age}세, ${p.origin}) ${p.pos}${p.arch ? ` · ${p.arch}` : ''}. 지금은 ${p.grade}, 크면 <b>${p.lo}~${p.hi}</b>까지 보여요. 이 선수를 <b>${p.weeks}주</b> 봤어요.`;
    X.sheet('hire', x, y, talk, `<div class="pic" style="${gface(p) ? `background-image:url(${gface(p)});background-size:118%;background-position:50% 30%` : 'background:#bfae8a'}"><span class="lvtag">${R.scoutReport().year} 후보</span></div>
      <h3 class="ol">${gr(p.grade)}${p.fog ? '???' : p.name} <span style="font-size:12px">${p.pos} · ${p.age}세 · ${p.origin}</span></h3>
      <div class="row"><span class="chip">가능성 ${gr(p.lo)}~${gr(p.hi)}</span><span class="chip">보는 눈 ${Math.round(p.acc * 100)}%</span><span class="chip">${p.weeks}주 봤어요</span></div>
      <div class="row b"><button class="cb${p.watched ? ' or' : ''}" id="pr_w" style="font-size:14px">${p.watched ? '관심 빼기' : HRT + ' 관심 선수'}</button><button class="cb or" id="pr_mt" style="font-size:14px">코치진 회의</button><button class="cb or" id="pr_bk" style="font-size:14px">목록으로</button></div>`);
    X.$('pr_w').onclick = () => { const on = R.scoutWatch(p.pid); X.play('mitt', 0.35); X.repaint(); const q = R.scoutReport().list.find((z) => z.pid === p.pid); if (q) prospectSheet(q, x, y, pg); X.tip(on ? `<b>${p.fog ? p.origin + ' ' + p.pos : p.name}</b>${jo(p.fog ? p.pos : p.name, '을', '를')} 관심 선수로 찍었어요. 드래프트 날 ${HRT} 표시로 보여요.` : '관심 선수에서 뺐어요.'); };
    X.$('pr_mt').onclick = () => meetingSheet(p.fog ? { ...p, name: `${p.origin} ${p.pos}` } : p, 'draft', x, y, () => prospectSheet(p, x, y, pg));
    X.$('pr_bk').onclick = () => reportSheet(x, y, pg);
  }

  // ── FA 협상실: 재계약 · FA 시장 ──
  const FA = PLACES.fa;
  const order = { fa: 0, stay: 1, foreign: 2, annual: 3 };
  const negoNow = () => { const L = R.negoList().sort((a, b) => order[a.kind] - order[b.kind] || b.ovr - a.ovr); return { L, p: L.length ? L[st.ni % L.length] : null }; };
  const faNow = () => { const L = R.faList(); return { L, p: L.length ? L[st.fi % L.length] : null }; };
  const offerOf = (p, m) => (st.offer[p.pid] ||= m === 'fa' ? { sal: r100(p.ask * 0.95), yrs: p.years } : p.kind === 'annual' ? { mode: 'fair' } : { sal: r100(p.demand * 0.95), yrs: p.years });
  const ANN = [['accept', '요구 수용'], ['fair', '구단 기준'], ['cut', '삭감']];
  const annSal = (p, md) => (md === 'accept' ? p.demand : md === 'fair' ? Math.min(p.demand, p.fair) : r100(Math.min(p.demand, p.fair) * 0.85));
  const peek = (p, m, o) => (m === 'fa' ? R.faPeek(p.pid, o.sal, o.yrs) : p.kind === 'annual' ? null : R.negoPeek(p.pid, o.sal, o.yrs));
  const heartOf = (p, m, o) => {
    if (m === 'nego' && p.kind === 'annual') return { accept: 92, fair: 70, cut: 28 }[o.mode];
    const v = peek(p, m, o); if (!v) return 50; return Math.max(5, Math.min(100, Math.round(60 + (v.score - v.need) * 400)));
  };
  const fCast = FA.cast;
  FA.cast = (lv) => (mode() ? fCast(lv) : fCast(lv).filter((x) => x.say === 'ag'));   // 시장이 닫혀 있으면 에이전트만 커피 마셔요
  FA.lines = { ...FA.lines, ag: ['좋은 조건이면 바로 사인해요', '다른 구단도 전화가 와요~', '여기 커피는 맛있네요'], fa: ['오래 뛰고 싶어요', '대우만 맞으면 남을게요', '선발로 뛰고 싶어요'] };
  FA.info = {}; FA.infoPins = {};
  FA.tips = new Proxy({}, { get: () => {
    const m = mode();
    if (m === 'nego') { const { L } = negoNow(); return L.length ? [`오프시즌 1단계 <b>재계약</b>이에요. 남은 선수 <b>${L.length}명</b>. 선수 이름표를 누르면 계약서가 나와요. <b>연봉·기간</b>을 고르고 <b>도장</b>을 찍어요.`, '연봉 협상 선수가 많으면 오른쪽 아래 봉투 <b>기준액으로 한 번에</b>를 눌러요. FA 자격 선수만 남아요.', '다 못 해도 괜찮아요. 오른쪽 <b>재계약 마치고 드래프트로</b>를 누르면 남은 선수는 규칙대로 정리돼요.'] : ['재계약은 다 끝났어요! 오른쪽 <b>드래프트로 가기</b>를 눌러 주세요.']; }
    if (R.pre() === 'draft') return ['지금은 <b>신인 드래프트</b> 차례예요. 오른쪽 <b>드래프트 방으로</b>를 눌러요.'];
    if (R.pre() === 'hire') return ['FA까지 끝났어요. 오른쪽 <b>사무실로</b>를 눌러 감독·코치를 확인하고 스프링캠프로 가요.'];
    if (m === 'fa') return ['오프시즌 3단계 <b>FA 시장</b>이에요. 리그 전체에서 나온 선수예요. 왼쪽 <b>FA 시장 소식</b> 종이에서 대어와 다른 구단 움직임을 보고, 마음에 드는 선수에게 <b>도장</b>으로 제안해요.', '다른 구단도 입찰해요. 오래 고민하면 대어를 뺏길 수 있어요. 다 되면 오른쪽 <b>FA 마치고 감독·코치로</b>를 눌러요.'];
    return ['재계약과 FA는 <b>시즌이 끝나면</b> 이 방에서 해요. 지금은 에이전트가 커피만 마시고 있어요.'];
  } });
  function faMeetPaper() {
    const M = R.faMeet(); if (!M) { st.fm = false; return ''; }
    document.body.classList.add('reading', 'mtg');
    const rows = M.ops.map((o) => opRow({ ...o, age: o.age ? `${o.age}세 · <b style="font-weight:normal;color:#8b2431">연 ${fmt(o.ask)} ${o.years}년</b>` : 0 }, o.pid ? `<b class="pk tap" data-tap="fp:${o.pid}">계약서로</b>` : '')).join('');
    const ag = M.against ? `<div class="op v-1"><i class="nf" style="background:#f3c9c0"></i><span><em>감독이 말리는 선수 ▸ <b style="font-weight:normal;color:#c0392b">${M.against.pname}</b> ${M.against.pos} ${M.against.age}세</em><br>${M.against.say}</span></div>` : '';
    return `<div class="pt letter cp mt fo"><div class="ttl">FA 영입 회의<small>급한 자리 ${M.need.join('·')}</small></div>${st.fmsg ? `<div class="note">${st.fmsg}</div>` : ''}
      <div class="ops">${rows}${ag}</div><div class="bt"><b class="tap" data-tap="fx">덮기</b></div></div>`;
  }
  FA.paint = (c) => {
    const m = mode();
    if (m === 'fa' && st.fm === undefined) st.fm = false;   // 12/26: 회의 서류철은 평소 접어 두고 오른쪽 '영입 회의'로 펼쳐요 (방이 보이게)
    if (m === 'fa' && st.fm) { const ppr = faMeetPaper(); if (ppr) return ppr; }
    if (!m && R.pre() === 'draft') return navH('draft', [['드래프트 방으로', 'godr', 'hot']], '재계약은 끝났어요. 지금은 신인 드래프트 차례예요.');
    if (!m && R.pre() === 'hire') return navH('hire', [['사무실로', 'gohq', 'hot']], 'FA까지 끝났어요. 사무실에서 감독·코치를 확인하고 캠프로 가요.');
    if (!m) {   // 시즌 중: 에이전트 혼자. 시즌이 끝나면 계약이 끝나는 우리 선수를 미리 알려 줘요
      const L = R.faSoon(4), A = X.heads('ag')[0];
      if (!A || !L.length) return '';
      return X.tapPx(A[0], A[1] - 16, `계약 끝나는 우리 선수 ${L.length}명 ▸<br><small>${L.slice(0, 2).map((p) => `${gr(p.grade)}${p.name}`).join(' · ')}${L.length > 2 ? ' 외' : ''} · 시즌 끝나고 협상</small>`, 'tag2', 'soon');
    }
    const F = FA_SET[c.lv - 1], { L, p } = m === 'nego' ? negoNow() : faNow();
    let s = m === 'nego' ? navH('resign', [[L.length ? '재계약 마치고 드래프트로' : '드래프트로 가기', 'next', L.length ? '' : 'hot']], L.length ? `남은 ${L.length}명 · 누르면 나머지는 규칙대로 정리돼요` : '재계약이 다 끝났어요!')
      : navH('fa', [['영입 회의', 'fmeet', 'hot'], ['FA 마치고 감독·코치로', 'next']], `시장에 ${L.length}명 · 다른 구단도 입찰해요`);
    if (m === 'fa') s += faPaper();
    s += tapAt(c, 17, 27, `정원 <b>${65 - R.roomLeft()}/65</b> · 정리`, 'tag2', 'room');   // 위 구단 이름 띠에 안 가리게
    if (!p) return s;
    const o = offerOf(p, m), h = heartOf(p, m, o), H = X.heads('fa')[0], A = X.heads('ag')[0];
    if (H) s += X.tapPx(H[0], H[1], `${gr(p.grade)}${p.name} · ${p.pos} ${p.age}세<br><small>${m === 'nego' ? p.kindKo : `${p.big ? '대어 · ' : ''}${p.prev ? `전 ${p.prev.short}` : 'FA'}${p.fg ? ` · ${p.fg}등급` : ''}${p.bids.length ? ` · <b style="color:#c0392b">입찰 ${p.bids.length}곳</b>` : ''}`}</small><div style="display:flex;align-items:center;gap:4px;justify-content:center;font-size:10.5px">마음<span style="display:inline-block;width:54px;height:7px;border-radius:4px;background:#eadbb8;overflow:hidden"><i style="display:block;height:100%;width:${h}%;background:linear-gradient(90deg,#f0a0a8,#e8574e)"></i></span></div><span class="go">계약서 보기</span>`, 'tag2 hot', 'open');
    if (A && L.length > 1) s += X.tapPx(A[0], A[1], `다음 선수 ▸<br><small>${(m === 'nego' ? st.ni : st.fi) % L.length + 1} / ${L.length}</small>`, 'tag2', 'nx');
    const ask = m === 'fa' ? p.ask : p.demand;
    if (m !== 'fa') s += at2(c, ...F.env[0], `요구<br><b>${fmt(ask)} · ${p.years}년</b>`, 'env2', `--r:7deg;--s:${F.env[2]}`);   // FA는 왼쪽 시장 소식 종이가 그 자리에
    s += tapAt(c, F.ct[0], F.ct[1], `<div class="h">계약서 · ${p.name} <small>${p.pos} · ${p.age}살 · ${p.grade}</small></div><div class="ln">연봉 <b style="font-weight:normal;margin-left:auto">${m === 'nego' && p.kind === 'annual' ? fmt(annSal(p, o.mode)) : fmt(o.sal)}</b></div>`, 'paper2', 'open', `--s:${F.ct[2]}`);
    s += tapAt(c, F.seal[0], F.seal[1], '도장', 'seal', 'open', `--s:${F.seal[2]}`);
    if (m === 'nego' && L.some((x) => x.kind === 'annual')) s += tapAt(c, ...F.env[1], '나머지 연봉 협상<br><b>기준액으로 한 번에</b>', 'env2', 'bulk', `--r:-7deg;--s:${F.env[2]}`);
    return s;
  };
  // 계약서 판: 연봉·기간을 고르고 도장 (재계약 연봉 협상은 요구 수용·구단 기준·삭감 중 하나)
  function contractSheet(p, m, x, y, note) {
    const o = offerOf(p, m), h = heartOf(p, m, o), ann = m === 'nego' && p.kind === 'annual', ask = m === 'fa' ? p.ask : p.demand;
    const heart = `<span style="display:inline-block;width:56px;height:8px;border-radius:4px;background:#eadbb8;overflow:hidden;vertical-align:2px;margin-left:4px"><i style="display:block;height:100%;width:${h}%;background:linear-gradient(90deg,#f0a0a8,#e8574e)"></i></span>`;
    const talk = note || (ann ? `<b>${p.name}</b> 연봉 협상이에요. 요구 <b>${fmt(p.demand)}</b>, 구단 기준 <b>${fmt(Math.min(p.demand, p.fair))}</b>, 삭감하면 <b>${fmt(annSal(p, 'cut'))}</b>예요. 깎으면 기분이 상해요.` : m === 'fa' ? `<b>${p.name}</b> 측 에이전트예요. 요구는 <b>${fmt(p.ask)} · ${p.years}년</b>이에요. ${p.bids.length ? `<b>${p.bids.map((b) => b.team.short).join('·')}</b>${p.bids.length > 1 ? ' 등 ' + p.bids.length + '곳' : ''}이 입찰했어요. 가장 높은 제안은 <b>연 ${fmt(p.top)}</b>예요.` : '아직 다른 구단 입찰은 없어요. 늦으면 붙어요.'}` : `<b>${p.name}</b> 측 에이전트예요. ${p.kindKo}. 요구는 <b>${fmt(p.demand)} · ${p.years}년</b>, 구단 기준은 ${fmt(p.fair)}예요.`);
    const sm = 'height:28px;font-size:12.5px;padding:0 8px';
    const body = ann
      ? `<div class="row b" style="gap:6px;margin-top:12px">${ANN.map(([k, t]) => `<button class="cb${k === 'cut' ? ' or' : ''}" data-ann="${k}" style="height:34px;font-size:13.5px;padding:0 9px">${t}</button>`).join('')}</div>`
      : `<div class="row" style="align-items:center;gap:5px"><button class="cb or" data-sal="-" style="${sm};width:30px;padding:0">−</button><span class="chip" style="min-width:118px;justify-content:center">연봉 ${fmt(o.sal)}</span><button class="cb or" data-sal="+" style="${sm};width:30px;padding:0">+</button></div>
         <div class="row" style="align-items:center;gap:4px">${[1, 2, 3, 4].map((v) => `<button class="cb${o.yrs === v ? '' : ' or'}" data-yr="${v}" style="${sm}">${v}년</button>`).join('')}<button class="cb" id="ct_ok" style="height:30px;font-size:13.5px;padding:0 10px;margin-left:4px">도장 쾅</button></div>
         <div class="row" style="gap:10px;font-size:11.5px;margin-top:5px"><span class="chip" id="ct_mt" style="cursor:pointer;height:26px;border-color:#2c6aa0;color:#2c6aa0">코치진 회의</span>${m === 'nego' && R.negoHold ? '<span class="chip" id="ct_hd" style="cursor:pointer;height:26px;border-color:#8a5a00;color:#8a5a00">버티기</span>' : ''}<span class="chip" id="ct_nx" style="cursor:pointer;height:26px">다른 선수 ▸</span>${m === 'nego' ? '<span class="chip" id="ct_rel" style="cursor:pointer;height:26px;color:#a8343a">내보내기</span>' : ''}</div>`;
    X.sheet('hire', x, y, talk, `<div class="pic" style="${pface(p.name, p.pid) ? `background-image:url(${pface(p.name, p.pid)});background-size:118%;background-position:50% 30%` : `background-image:url(../../assets/ui/pl/hs/k0${(p.age + p.name.length) % 6 + 1}_b.webp?v=1);background-size:150%;background-position:50% 18%`}"><span class="lvtag">${m === 'fa' ? 'FA' : p.kind === 'annual' ? '연봉' : '재계약'}</span></div>
      <h3 class="ol" style="font-size:16px">${gr(p.grade)}${p.name} <span style="font-size:11px;color:#7a6a4a">${p.pos} ${p.age}세</span><span style="font-size:11px;color:#7a6a4a;margin-left:auto">마음${heart}</span></h3>${body}`);
    X.$('sheet').querySelector('.fcard').style.height = '154px';
    const again = (n) => contractSheet(p, m, x, y, n);
    X.$('sheet').querySelectorAll('[data-sal]').forEach((b) => (b.onclick = () => { o.sal = Math.max(3000, r100(o.sal * (b.dataset.sal === '+' ? 1.05 : 0.95))); again(); }));
    X.$('sheet').querySelectorAll('[data-yr]').forEach((b) => (b.onclick = () => { o.yrs = +b.dataset.yr; again(); }));
    X.$('sheet').querySelectorAll('[data-ann]').forEach((b) => (b.onclick = () => { o.mode = b.dataset.ann; const r = R.negoAnnual(p.pid, o.mode); X.close(); X.play('mitt', 0.5); X.confetti(); X.refresh(); X.repaint(); X.bubble(x, y - 40, o.mode === 'cut' ? '…알겠습니다' : '계약!'); X.tip(r.msg + (o.mode === 'cut' ? '. 기분이 많이 상했어요.' : '.')); }));
    const mt = X.$('ct_mt'); if (mt) mt.onclick = () => meetingSheet(p, m === 'fa' ? 'fa' : 'nego', x, y, () => again(), '계약서로', () => again());
    const hd = X.$('ct_hd'); if (hd) hd.onclick = () => { const r = R.negoHold(p.pid); X.refresh(); if (r.left) { X.close(); X.repaint(); X.bubble(x, y - 40, '안녕히…'); X.tip(r.msg); return; } const q = (R.negoList ? R.negoList() : []).find((z) => z.pid === p.pid); if (q) { p.demand = q.demand; } again(r.msg); };
    const nx = X.$('ct_nx'); if (nx) nx.onclick = () => { if (m === 'nego') st.ni++; else { st.fi++; R.faTick(1); } X.close(); X.repaint(); };
    const rel = X.$('ct_rel'); if (rel) rel.onclick = () => { if (!rel.dataset.sure) { rel.dataset.sure = 1; rel.textContent = '정말 내보내요?'; return; } R.negoRelease(p.pid); X.close(); X.repaint(); X.tip(`<b>${p.name}</b>${jo(p.name, '은', '는')} 재계약하지 않기로 했어요. FA 시장에 나가요.`); };
    const ok = X.$('ct_ok'); if (ok) ok.onclick = () => {
      if (m === 'fa' && R.roomLeft() <= 0) { X.close(); releaseSheet(x, y, () => X.repaint()); X.tip('정원이 꽉 차서 먼저 한 명을 정리해야 해요.'); return; }
      const r = m === 'fa' ? R.faSign(p.pid, o.sal, o.yrs) : R.negoMulti(p.pid, o.sal, o.yrs);
      X.refresh();
      if (r.ok) { X.close(); X.play('applause', 0.5); X.confetti(); delete st.offer[p.pid]; cer({ kind: m === 'fa' ? 'fa' : 'resign', big: m === 'fa' || o.sal >= 30000, title: m === 'fa' ? 'FA 계약' : '재계약', sub: `${p.name} · ${o.yrs}년`, who: { role: 'player', pid: p.pid, name: p.name } }); X.repaint(); X.bubble(x, y - 40, '사인!'); X.tip(r.msg); return; }
      if (r.left || r.gone) { X.close(); X.repaint(); X.bubble(x, y - 40, '안녕히…'); X.tip(r.msg); return; }
      if (r.beat) { X.repaint(); again(r.msg); return; }
      const v = peek(p, m, o); again(`${r.msg}${v && v.counter ? ` 에이전트는 <b>${fmt(Math.max(v.counter, o.sal + 100))}</b>면 사인할 것 같대요.` : ''}`);
    };
  }
  // FA 시장 소식 종이 (왼쪽 벽): 개장·입찰·영입 소식 + 대어 명단
  const tShort = (t) => (t ? t.short : '');
  const newsLine = (n) => n.kind === 'open' ? `FA 시장 개장! ${n.n}명 · 대어 ${(n.names || []).join(', ')}`
    : n.kind === 'bid' ? `<b>${tShort(n.team)}</b> ${n.raise ? '더 높게' : ''} ${n.name}(${n.grade}·${n.pos})에게 ${n.yrs}년 연 ${fmt(n.sal)}`
    : n.kind === 'sign' ? `<b>${n.name}</b>(${n.grade}) <b>${tShort(n.team)}</b> 유니폼! ${n.yrs}년 연 ${fmt(n.sal)}`
    : `<b>우리 구단</b> ${n.name}(${n.grade}) 영입!${n.beat && n.beat.length ? ` ${n.beat.join('·')} 제침` : ''}`;
  function faPaper() {
    const B = R.faBoard(), big = B.list.filter((x) => x.big).slice(0, 3);
    return `<div class="pt fanews tap" data-tap="fanews"><i class="tape"></i><b class="h">FA 시장 소식</b>${B.news.slice(0, 3).map((n) => `<p class="${n.kind}">${newsLine(n)}</p>`).join('')}
      <div class="big">${big.map((x) => `<span>${gr(x.grade)}${x.name}${x.bids.length ? `<em>${x.bids.length}</em>` : ''}</span>`).join('')}</div><u>전체 명단 ${B.list.length}명 ▸</u></div>`;
  }
  function faListSheet(x, y, pg = 0) {
    const B = R.faBoard(), per = 5, pages = Math.max(1, Math.ceil(B.list.length / per)), L = B.list.slice(pg * per, pg * per + per);
    const row = (p) => `<div class="fl${p.big ? ' big' : ''}" data-fl="${p.pid}">${gr(p.grade)}<span><b>${p.big ? '★ ' : ''}${p.name}</b> <small>${p.pos} ${p.age}세 · ${p.prev ? `전 ${p.prev.short}` : 'FA'}</small></span><em>요구 ${fmt(p.ask)}</em><em class="bd">${p.bids.length ? `<b>입찰 ${p.bids.length}곳 · 최고 ${fmt(p.top)}</b>` : '입찰 없음'}</em></div>`;
    X.sheet('hire', x, y, `리그 전체 FA 명단이에요. <b>★</b>는 대어예요. 다른 구단이 입찰한 선수는 그보다 많이 불러야 와요. 시장 소식: ${B.news[0] ? newsLine(B.news[0]) : '조용해요'}`,
      `<style>.fls{display:grid;grid-template-columns:1fr;gap:7px;margin:-2px 0 0 -104px}.fl .gr{flex:none}.fl{display:flex;align-items:center;gap:8px;background:#fff6dc;border:2px solid #c9a46a;border-radius:9px;padding:6px 11px;font-size:14px;line-height:1.3;color:#3e2414;cursor:pointer;min-width:0}
      .fl span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fl b{font-weight:normal}.fl small{color:#7a6a4a;font-size:12px}.fl em{flex:none;font-style:normal;font-size:12px;text-align:right;color:#6a5a4a;white-space:nowrap}.fl em.bd{min-width:64px}.fl em b{color:#c0392b}.fl.big{border-color:#d4a020;background:#fff3c8}</style>
      <div class="fls">${L.map(row).join('') || '<div class="fl"><span>시장에 남은 선수가 없어요</span></div>'}</div>
      <div class="row b" style="margin:5px 0 0 -104px">${pages > 1 ? `<button class="cb or" id="fl_nx" style="height:30px;font-size:13px">다음 장 ▸ ${pg + 1}/${pages}</button>` : ''}<span class="chip">선수를 누르면 계약서로 가요</span></div>`);
    X.$('sheet').querySelectorAll('[data-fl]').forEach((el) => (el.onclick = () => { const i = R.faList().findIndex((q) => q.pid === el.dataset.fl); if (i < 0) return; st.fi = i; X.close(); X.repaint(); const p = R.faList()[i], H = X.heads('fa')[0] || [x, y]; setTimeout(() => contractSheet(p, 'fa', H[0], H[1] + 20), 300); }));
    const nx = X.$('fl_nx'); if (nx) nx.onclick = () => faListSheet(x, y, (pg + 1) % pages);
  }
  FA.tap = (k, c) => {
    if (k === 'fmeet') { st.fm = true; st.fmsg = ''; X.repaint(); return null; }
    if (k === 'fx') { st.fm = false; X.repaint(); return ['계약서를 누르면 지금 선수와 협상해요. 오른쪽 <b>영입 회의</b>로 코치진 의견을 다시 들을 수 있어요.', null]; }
    if (k.startsWith('fp:')) {
      const i = R.faList().findIndex((q) => q.pid === k.slice(3)); if (i < 0) { st.fmsg = '그 선수는 벌써 다른 구단으로 갔어요.'; X.repaint(); return null; }
      st.fi = i; st.fm = false; X.repaint(); const p = R.faList()[i], H = X.heads('fa')[0] || c.at(60, 50); contractSheet(p, 'fa', H[0], H[1] + 20); return null;
    }
    if (k === 'godr') { X.go('./stadium.html?k=draft'); return null; }
    if (k === 'gohq') { back(); return null; }
    const m = mode();
    if (!m) return k === 'soon' ? [`<b>${R.faSoon(4).map((p) => `${p.name}${p.fa ? '(FA)' : p.foreign ? '(외국인)' : ''}`).join(' · ')}</b>. 이 선수들은 시즌이 끝나면 계약이 끝나요. <b>(FA)</b> 표시는 다른 구단으로 갈 수도 있는 선수예요. 기분과 대우를 미리 챙겨 두면 남을 확률이 올라가요.`, '미리 챙겨요'] : null;
    if (k === 'next') {
      if (m === 'nego') { const n = R.negoList().length; if (!R.toDraft()) return null; X.tip(n ? `남은 ${n}명은 엔진 규칙대로 정리됐어요. 이제 <b>드래프트</b> 날이에요!` : '재계약 끝! 이제 <b>드래프트</b> 날이에요!'); setTimeout(() => X.go('./stadium.html?k=draft'), 1300); return ['드래프트 방으로 가요', '드래프트로!']; }
      const o = R.faDone(); X.tip(`오프시즌 정리 끝! 재계약 ${o.resigned}명 · 신인 ${o.drafted.length}명 · FA ${o.signed.length}명. 이제 감독·코치 선임으로 가요.`); setTimeout(back, 1500); return ['사무실로 돌아가요', '선임으로!'];
    }
    if (k === 'room') { const [x, y] = c.at(50, 60); releaseSheet(x, y, () => X.repaint()); return null; }
    const { p } = m === 'nego' ? negoNow() : faNow(); if (!p) return null;
    if (k === 'nx') { if (m === 'nego') st.ni++; else { st.fi++; R.faTick(1); } X.repaint(); return null; }
    if (k === 'fanews') { const [x, y] = c.at(50, 60); faListSheet(x, y); return null; }
    if (k === 'open') { const H = X.heads('fa')[0] || c.at(60, 50); contractSheet(p, m, H[0], H[1] + 20); return null; }
    if (k === 'bulk') { let n = 0; for (const x of R.negoList()) if (x.kind === 'annual') { R.negoAnnual(x.pid, 'fair'); n++; } X.repaint(); return [`연봉 협상 <b>${n}명</b>을 구단 기준액으로 마쳤어요. FA 자격 선수만 남았어요.`, `${n}명 계약`]; }
    return null;
  };

  // ── 드래프트 방 ──
  const D = PLACES.draft, dCast = D.cast;
  D.cast = (lv) => dCast(lv).map((x, i) => (x.fixed && i >= 1 && i <= 3 ? { ...x, say: 'hs' } : x));   // 앞에 선 세 사람 = 지금 보는 후보 셋
  D.lines = { ...D.lines, hs: ['뽑아 주세요!', '여기서 뛰고 싶어요', '열심히 하겠습니다!'], sc: ['이 친구는 꼭 보세요', '팀장님 리포트 나왔습니다'] };
  const dOn = () => (R.pre() === 'draft' ? R.draftView() : null);
  D.info = { order: { ico: '📋', name: ['구단 정원'], open: (x, y) => releaseSheet(x, y, () => X.repaint()) } };
  D.infoPins = Object.fromEntries([1, 2, 3, 4, 5].map((lv) => [lv, { order: lv >= 4 ? [20, 44] : [9, 46] }]));   // 4·5단계는 왼쪽 벽 아래에 육성군 표지가 있어 깃발을 조금 오른쪽 위로   // 3단계 그림은 팀장이 왼쪽에 서서, 깃발을 머리 위로 올려요
  D.tips = new Proxy({}, { get: () => {
    const v = dOn(); if (!v) { const pr = R.pre(); return [pr === 'fa' ? '드래프트는 끝났어요. 벽의 <b>FA 협상실로</b> 표지를 눌러요.' : pr === 'resign' ? '지금은 오프시즌 1단계 <b>재계약</b> 중이에요. <b>재계약하러 가기</b> 표지를 눌러 협상실에서 마치면, 이 방에서 드래프트를 해요.' : pr === 'hire' ? '드래프트·FA는 끝났어요. <b>사무실로</b> 표지를 눌러요.' : '여기가 <b>영입 본부</b>예요. 벽의 <b>드래프트 보드</b>에서 후보를 보고 관심을 찍어 두고, <b>육성군 계약</b>과 <b>외국인 영입</b>도 여기서 해요. 지명은 시즌이 끝나고 이 방에서 해요.']; }
    return [`오프시즌 2단계 <b>신인 드래프트</b>! ${v.round ? `${v.round}라운드 ${v.pick}순번` : '창단 우선지명'} 우리 차례예요. 화이트보드에 지명 순서가 있어요.`, '앞에 선 세 사람이 후보예요. <b>이름표</b>를 누르면 가능성·코치진 회의를 보고 <b>지명</b>해요. 회색 이름표는 아직 잘 못 본 선수예요.', '오른쪽 <b>다른 후보 보기</b>로 다음 세 명을 불러요. 고르기 어려우면 <b>스카우트 팀장에게</b> 맡겨도 돼요.'];
  } });
  // 지명 회의 종이: 팀장·감독·2군 감독이 한 명씩 꼽아요. 처음 우리 차례엔 저절로 열려요
  const opRow = (o, btn) => `<div class="op${o.empty ? ' no' : ''} v${o.verdict ?? 0}">${o.empty ? '<i class="nf"></i>' : `<img src="${faceOf(o.name, o.role)}" alt="">`}<span><em>${o.ko}${o.empty ? '' : ` ${o.name} ${gr(o.grade)}`}${o.pname ? ` ▸ <b style="font-weight:normal;color:#1b2a52">${o.pname}</b> ${o.pos}${o.age ? ` ${typeof o.age === 'number' ? `${o.age}세` : o.age}` : ''}` : ''}</em><br>${o.say}</span>${btn || ''}</div>`;
  function draftPaper() {
    const M = R.draftMeet(); if (!M) { st.dm = false; return ''; }
    document.body.classList.add('reading', 'mtg');
    const seen = new Set();
    const rows = M.ops.map((o) => { const dup = o.pid && seen.has(o.pid); if (o.pid) seen.add(o.pid); return opRow(o, o.pid && !dup ? `<b class="pk tap" data-tap="dp:${o.pid}">이 선수 지명</b>` : o.pid ? '<b class="pk" style="opacity:.55">같은 선수</b>' : ''); }).join('');
    return `<div class="pt letter cp mt bd"><div class="ttl">${M.round ? `${M.round}라운드 ${M.pick}순번` : '창단 우선지명'} 지명 회의<small>급한 자리: ${M.need.join('·')}</small></div>${st.dmsg ? `<div class="note">${st.dmsg}</div>` : ''}
      <div class="ops">${rows}</div><div class="bt"><b class="tap" data-tap="dx">덮고 후보 직접 보기</b></div></div>`;
  }
  D.paint = (c) => {
    if (st.dm === undefined && R.draftView()?.onUs) st.dm = false;   // 12/26: 칠판은 평소 접어 두고 오른쪽 '지명 회의'로 펼쳐요
    if (st.dm && R.pre() === 'draft') { const ppr = draftPaper(); if (ppr) return ppr; }
    const v = dOn(), S2 = DR_SCR[c.lv - 1], cs = c.lv === 1 ? 0.8 : 1;
    if (!v) return hubTags(c);   // 드래프트 날이 아니면 영입 본부(오프시즌 다음 단계 표지도 방 안에)
    const ord = v.round ? v.order.slice(Math.max(0, v.idx - 1), v.idx + 3) : v.order.slice(0, 3);
    // 통그림 드래프트 방(12/26)에선 칠판 종이·지명 쪽지가 그림 속 유망주 머리를 가려서, 순번은 오른쪽 안내판 글에 넣어요
    const FULLD = !!PLACES.draft.full, rd = v.round ? `${v.round}라운드 ${v.pick}순번` : '창단 우선지명';
    let s = FULLD ? '' : at2(c, S2.x, S2.y, `<div class="t">${v.round ? `${v.round}라운드 ${v.pick}순번` : '창단 우선지명'}</div><div class="b">우리 차례예요!</div><div class="ord">${ord.map((t) => `<div class="${t.id === R.S.userTeamId ? 'on' : ''}"><img src="${M16}e_${t.emblem}.webp" alt="">${t.short}</div>`).join('')}</div>`, 'scr' + (S2.tv ? ' tv' : ''), `--s:${S2.s}`);
    if (!FULLD) v.picks.slice(-2).forEach((pk, i) => { s += at2(c, (c.lv === 1 ? 59.5 : 57) + i * (c.lv === 1 ? 6 : 8), c.lv === 1 ? 40 : 38, `<b>${pk.name}</b>${pk.pos}<br><span class="x">${pk.team.short} 지명</span>`, 'mini', `--r:${i ? 3 : -3}deg;--s:${cs}`); });
    const H = X.heads('hs'), page = v.cand.slice(st.ci * 3, st.ci * 3 + 3);
    page.forEach((p, i) => { const h = H[i]; if (!h) return; s += X.tapPx(h[0], h[1], p.fog ? `??? · ${p.pos}<br><small>${p.origin} · 잘 못 봤어요</small><span class="go">지명하기</span>` : `${p.watched ? HRT : ''}${p.gem ? '★ ' : ''}${p.name} · ${p.pos}<br>${gr(p.lo)}~${gr(p.hi)} <small>${p.age}세 ${p.origin}</small><span class="go">지명하기</span>`, 'tag2 hs' + (p.fog ? ' fog' : i === 0 ? ' hot' : ''), 'c' + i); });
    // 12/26 밤: 오른쪽 큰 단계 판이 전화하는 직원을 덮어서, 천장 아래 벽에 작은 표지 셋으로 (지명 순서는 아래 말풍선에)
    s += `<div class="pt drow"><b class="tap hot" data-tap="dmeet">지명 회의 ▸</b><b class="tap" data-tap="more">다른 후보 ${st.ci + 1}/${Math.ceil(Math.min(v.cand.length, 15) / 3)} ▸</b><b class="tap" data-tap="auto">팀장에게 맡기기 ▸</b></div>`;
    return s;
  };
  // ── 영입 본부 (12/26 준우 "영입 본부로 만들어줘"): 드래프트가 아닐 때 이 방 벽·탁자·전화에 세 갈래 ──
  //   드래프트 보드(고교·대학 후보 보고서·관심 표시, 지명은 오프시즌 드래프트 날) · 육성군 계약(3군) · 외국인 영입(오프시즌은 시장, 시즌 중엔 자리가 꽉 차면 누구를 내보낼지 골라 교체)
  const HUB = { 1: [[37, 51.8], [71, 50.4], [86, 60.8]], 2: [[37, 51.8], [67, 49.2], [86, 60.8]], 3: [[63, 50.4], [7, 60.5], [49, 50.4]], 4: [[47, 51.8], [8.6, 51.8], [63.5, 51.2]], 5: [[51, 53.4], [8.6, 51.8], [87, 58.4]], x: [[41, 31], [60, 31], [91, 33]] };   // [보드, 육성군, 외국인] — 사람 머리·손·안내판을 피해 벽·칠판·창가에 꽂아요(폰 874×348에서 단계마다 보고 맞춤)
  const myForeign = () => R.me().roster.map((id) => R.S.players[id]).filter((p) => p && p.foreign);
  function hubTags(c) {
    const pr = R.pre(), RT = { 1: [14, 57.4], 2: [14, 58.2], 3: [63, 57.6], 4: [8.6, 57.0], 5: [51, 45.8], x: [9, 44] }[c.ht ? 'x' : c.lv] || [14, 57.4];
    const route = pr === 'resign' ? ['재계약하러 가기', '협상실에서 마치면 여기서 지명', 'gofa'] : pr === 'fa' ? ['FA 협상실로', '드래프트는 끝났어요', 'gofa'] : pr === 'hire' ? ['사무실로', '드래프트·FA 끝', 'gohq'] : null;
    const go = route ? tapAt(c, RT[0], RT[1], `<b>${route[0]} ▸</b>`, 'tag2 hub hot', route[2]) : '';
    const at = HUB[c.ht ? 'x' : c.lv] || HUB[3], r = R.scoutReport(), V = R.thirdView ? R.thirdView() : null, f = R.foreignReport ? R.foreignReport() : null, off = !!R.pre();
    const w = r ? r.list.filter((x) => x.watched).length : 0;
    return go + tapAt(c, at[0][0], at[0][1], `<b>드래프트 보드</b><br><small>${r ? `관심 ${w} · 후보 ${r.list.length}명` : '보고서 아직 없음'}</small>`, 'tag2 hub' + (w ? ' hot' : ''), 'rh:rep')
      + (V ? tapAt(c, at[1][0], at[1][1], `<b>육성군 계약</b><br><small>육성 ${V.dev.length}/${V.devMax} · 후보 ${V.cands.length}명</small>`, 'tag2 hub' + (V.cands.length ? ' hot' : ''), 'rh:dev') : '')
      + (f ? tapAt(c, at[2][0], at[2][1], `<b>외국인 영입</b><br><small>${f.have}/${f.max}명 · ${off ? '시장 열림' : f.have < f.max ? '자리 있음' : '교체'}</small>`, 'tag2 hub', 'rh:fr') : '');
  }
  function devSheet(x, y, msg) {
    const V = R.thirdView(); if (!V) return;
    const sh = (p) => pface(p.name, p.pid);
    const cell = (p, key, tag) => `<div class="pr" data-dv="${key}"><i style="background-image:url(${sh(p)})"></i><span><b>${gr(p.grade)} ${p.name}</b><br><small>${p.pos} ${p.age}세 · 잠재 ${p.pot} · ${tag}</small></span></div>`;
    const L = [...V.cands.map((p) => cell(p, `s:${p.pid}`, '계약 1천만')), ...V.dev.map((p) => cell(p, p.canUp ? `u:${p.pid}` : '', p.canUp ? '정식 등록' : '5월부터 등록'))].slice(0, 6);
    if (!L.length && !msg) { X.tip(`육성선수 <b>${V.dev.length}/${V.devMax}명</b>. 지금은 데려올 선수가 없어요. 드래프트가 끝나면 안 뽑힌 선수가 생겨서, 이 방 <b>육성군 계약</b>에서 데려와 3군에서 키워요.`); return; }
    const talk = msg || `${V.fm ? `2군 감독 <b>${V.fm.name}</b>이 같이 봐요. ` : '2군 감독이 없어서 잠재력이 흐려요. '}드래프트에서 안 뽑힌 선수를 <b>육성선수</b>로 데려와 3군에서 키워요. 지금 <b>${V.dev.length}/${V.devMax}명</b>.`;
    X.sheet('hire', x, y, talk,
      `<style>.prs{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px;margin:-2px 0 0 -104px}.pr{display:flex;align-items:center;gap:8px;cursor:pointer;background:#fff6dc;border:2px solid #c9a46a;border-radius:10px;padding:5px 9px;font-size:13.5px;line-height:1.3;color:#3e2414}
      .pr i{flex:none;width:36px;height:36px;border-radius:50%;background:#bfae8a center/118% no-repeat;background-position:50% 30%;border:2px solid #8a5a2c}.pr span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pr b{font-weight:normal}.pr small{color:#7a6a4a;font-size:11.5px}</style>
      <div class="prs">${L.join('') || '<div style="color:#f3dcb0;font-size:13px">지금은 데려올 선수가 없어요. 드래프트가 끝나면 안 뽑힌 선수가 생겨요.</div>'}</div>`);
    X.$('sheet').querySelectorAll('[data-dv]').forEach((el) => (el.onclick = () => {
      const k = el.dataset.dv; if (!k) { X.tip('육성선수는 5월부터 정식 선수로 올릴 수 있어요.'); return; }
      const id = k.slice(2), nm = R.S.players[id]?.name || '';
      const e = k[0] === 's' ? R.thirdSign(id) : R.thirdUp(id);
      if (!e) { X.play(k[0] === 's' ? 'mitt' : 'cheer', 0.45); X.repaint(); }
      devSheet(x, y, e || (k[0] === 's' ? `<b>${nm}</b>${jo(nm, '과', '와')} 육성 계약을 맺었어요. 3군에서 키워요.` : `<b>${nm}</b>${jo(nm, '을', '를')} 정식 선수로 올렸어요. 이제 2군 경기에 나가요.`));
    }));
  }
  function foreignHub(x, y) {
    if (R.pre()) { foreignSheet(x, y, 0); return; }   // 오프시즌: 해외 리포트 시장에서 바로 계약
    const F = R.foreignSwapList(); if (!F) return;
    if (F.open && R.roomLeft() <= 0) { releaseSheet(x, y, () => X.repaint()); X.tip('외국인 자리는 있지만 구단 정원(65명)이 꽉 찼어요. 먼저 한 명을 정리하면 교체 후보를 볼 수 있어요.'); return; }
    if (F.open) { X.close(); window.openForeignSwap && window.openForeignSwap(); return; }
    const L = myForeign();
    X.sheet('hire', x, y, `외국인 자리가 <b>${F.have}/${F.max}</b> 다 찼어요. 새로 데려오려면 한 명을 내보내야 해요. 고르면 방출 종이가 나오고, 공시하면 바로 교체 후보를 보여 드려요.`,
      `<style>.prs{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px;margin:-2px 0 0 -104px}.pr{display:flex;align-items:center;gap:8px;cursor:pointer;background:#fff6dc;border:2px solid #c9a46a;border-radius:10px;padding:5px 9px;font-size:13.5px;line-height:1.3;color:#3e2414}
      .pr i{flex:none;width:36px;height:36px;border-radius:50%;background:#bfae8a center/118% no-repeat;background-position:50% 30%;border:2px solid #8a5a2c}.pr span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pr b{font-weight:normal}.pr small{color:#7a6a4a;font-size:11.5px}</style>
      <div class="prs">${L.map((p) => `<div class="pr" data-fo="${p.id}"><i style="background-image:url(${pface(p.name, p.id)})"></i><span><b>${p.name}</b><br><small>${p.level === 1 ? '1군' : '2군'} · ${p.age}세 · 내보내고 교체</small></span></div>`).join('')}</div>`);
    X.$('sheet').querySelectorAll('[data-fo]').forEach((el) => (el.onclick = () => { X.close(); if (window.openRelease) window.openRelease(el.dataset.fo, () => X.repaint()); }));
  }
  function candSheet(p, x, y) {
    const v = R.draftView();
    X.sheet('hire', x, y, p.fog ? `<b>${p.origin}</b> ${p.pos}예요. 스카우트가 아직 잘 못 봐서 가능성이 <b>${p.lo}~${p.hi}</b> 사이로 넓어요. 스카우트 팀장이 좋을수록, 그 지역에 스카우트를 보낼수록 잘 보여요.` : `<b>${p.name}</b>(${p.age}세, ${p.origin}) ${p.pos}${p.arch ? ` · ${p.arch}` : ''}. 지금은 ${p.grade}, 크면 <b>${p.lo}~${p.hi}</b>까지 보여요.${p.gem ? ' 우리 스카우트만 아는 <b>숨은 보석</b>이에요!' : ''}`,
      `<div class="pic" style="${p.fog || !pface(p.name, p.pid) ? `background-image:url(../../assets/ui/pl/hs/k0${(p.age + p.name.length) % 6 + 1}_b.webp?v=1);background-size:150%;background-position:50% 18%${p.fog ? ';filter:blur(5px) saturate(.5)' : ''}` : `background-image:url(${pface(p.name, p.pid)});background-size:118%;background-position:50% 30%`}"><span class="lvtag">${v.round ? `${v.round}라운드` : '우선지명'}</span></div>
      <h3 class="ol">${gr(p.grade)}${p.fog ? '???' : p.name} <span style="font-size:12px;color:#7a6a4a">${p.pos} · ${p.age}세</span></h3>
      <div class="row"><span class="chip">가능성 ${gr(p.lo)}~${gr(p.hi)}</span><span class="chip">보는 눈 ${Math.round(p.acc * 100)}%</span>${p.gem ? '<span class="chip" style="border-color:#c99a2a">★ 숨은 보석</span>' : ''}</div>
      <div class="row b"><button class="cb" id="dr_ok">지명하기</button><button class="cb or" id="dr_mt" style="font-size:14px">코치진 회의</button><span class="chip">정원 ${65 - R.roomLeft()}/65</span></div>`);
    X.$('sheet').querySelector('.fcard').style.height = '150px';
    X.$('dr_mt').onclick = () => meetingSheet(p.fog ? { ...p, name: `${p.origin} ${p.pos}` } : p, 'draft', x, y, () => candSheet(p, x, y), '지명하기', () => { candSheet(p, x, y); X.$('dr_ok').click(); });
    X.$('dr_ok').onclick = () => {
      if (R.roomLeft() <= 0) { X.close(); releaseSheet(x, y, () => X.repaint()); X.tip('정원이 꽉 차서 지명할 수 없어요. 먼저 한 명을 정리해요.'); return; }
      const rd = R.draftView(), r = R.draftMine(p.pid); X.close(); st.ci = 0; X.play('applause', 0.5); X.confetti(); X.repaint(); X.bubble(x, y - 40, '지명!'); cer({ kind: 'draft', gold: R.draftGold && R.draftGold(p.pid), big: !rd || !rd.round || rd.round === 1, title: rd && rd.round ? `${rd.round}라운드 지명` : '우선지명', sub: r.name, who: { role: 'player', pid: p.pid, name: r.name } });
      const nv = R.draftView();
      X.tip(r.done ? `<b>${r.name}</b> 지명! ${r.react?.line || ''} 드래프트가 끝났어요. 이번 신인: <b>${R.offInfo().drafted.join(', ')}</b>. 이제 <b>FA 협상실</b>로 가요.` : `<b>${r.name}</b> 지명! 다른 구단이 지명하고 다시 우리 차례예요${nv?.picks?.length ? ` (방금 ${nv.picks.slice(-2).map((k) => `${k.team.short} ${k.name}`).join(', ')})` : ''}.`);
    };
  }
  D.tap = (k, c) => {
    if (k === 'dmeet') { st.dm = true; st.dmsg = ''; X.repaint(); return null; }
    if (k === 'dx') { st.dm = false; st.dmsg = ''; X.repaint(); return ['이름표를 누르면 후보를 하나씩 볼 수 있어요. 오른쪽 <b>지명 회의</b>로 다시 열어요.', null]; }
    if (k.startsWith('dp:')) {
      if (R.roomLeft() <= 0) { st.dm = false; X.repaint(); const [x, y] = c.at(50, 60); releaseSheet(x, y, () => X.repaint()); return ['정원이 꽉 차서 먼저 한 명을 정리해요.', null]; }
      const rd = R.draftView(), r = R.draftMine(k.slice(3)); if (!r) return null;
      X.play('applause', 0.5); X.confetti(); cer({ kind: 'draft', gold: R.draftGold && R.draftGold(k.slice(3)), big: !rd || !rd.round || rd.round === 1, title: rd && rd.round ? `${rd.round}라운드 지명` : '우선지명', sub: r.name, who: { role: 'player', pid: k.slice(3), name: r.name } });
      if (r.done) { st.dm = false; X.repaint(); return [`<b>${r.name}</b> 지명! 드래프트가 끝났어요. ${r.react?.line || ''} 이번 신인: <b>${R.offInfo().drafted.join(', ')}</b>. 이제 <b>FA 협상실</b>로 가요.`, '지명!']; }
      st.dmsg = `${r.name} 지명! ${r.react?.line || ''}`; st.ci = 0; X.repaint(); return [`<b>${r.name}</b> 지명! ${r.react?.line || ''} 다른 구단이 뽑고 다시 우리 차례예요.`, null];
    }
    if (k.startsWith('rh:')) { const i = { 'rh:rep': 0, 'rh:dev': 1, 'rh:fr': 2 }[k], a = (HUB[c.ht ? 'x' : c.lv] || HUB[3])[i], [x, y] = c.at(a[0], a[1] + 8);
      if (k === 'rh:rep') { if (R.scoutReport()) reportSheet(x, y, 0); else return ['아직 보고서가 없어요. 스카우트 팀장을 뽑고 고교·대학에 보내면 주마다 쌓여요.', null]; }
      if (k === 'rh:dev') devSheet(x, y);
      if (k === 'rh:fr') foreignHub(x, y);
      return null; }
    if (k === 'gofa') { X.go('./stadium.html?k=fa'); return null; }
    if (k === 'gohq') { back(); return null; }
    const v = dOn(); if (!v) return null;
    if (k === 'more') { st.ci = (st.ci + 1) % Math.ceil(Math.min(v.cand.length, 15) / 3); X.repaint(); return ['다음 후보들을 불렀어요.', null]; }
    if (k === 'auto') { const L = R.draftAuto(); X.repaint(); X.confetti(); return [`스카우트 팀장이 나머지를 뽑았어요. 이번 신인: <b>${L.join(', ') || '없음'}</b>. 이제 <b>FA 협상실</b>로 가요.`, '맡겨 주세요!']; }
    if (k[0] === 'c') { const i = +k.slice(1), p = v.cand[st.ci * 3 + i], h = X.heads('hs')[i] || c.at(50, 60); if (p) candSheet(p, h[0], h[1] + 20); return null; }
    return null;
  };

  // ── 구단 사무실 휴대폰: 먼저 통화 목록(받은 전화·문자)을 보고 골라 들어가요. 처리한 건 '통화 완료'처럼 상태가 남아요 ──
  const O = PLACES.office, phone = O.info?.phone;
  if (phone) {
    const base = phone.name;
    O.info.phone = { ...phone, quick: false, open: (x, y) => phoneSheet(x, y) };
    Object.defineProperty(O.info.phone, 'name', { get: () => { const n = R.phoneNew(); return base.map((t) => (n ? `${t} · 새 ${n}` : t)); } });
  }
  const STC = { new: '#c0392b', ok: '#2c6aa0', no: '#6a5a4a', missed: '#9a8a70', seen: '#6a5a4a' };
  function phoneSheet(x, y) {
    const L = R.phoneList(), n = L.filter((c) => c.st === 'new').length;
    const row = (c) => `<div class="cl${c.st === 'new' ? ' nw' : ''}" data-call="${c.id}"><i style="background-image:url(${c.kind === 'trade' ? `${M16}e_${c.team.emblem}.webp` : `${M16}u_money.webp`})"></i>
      <span><b>${c.who}</b><small>${c.line}</small></span><em style="--c:${STC[c.st] || '#6a5a4a'}">${c.stKo}<br><small>${c.when}</small></em></div>`;
    X.sheet('hire', x, y, !L.length ? '아직 온 전화가 없어요. 트레이드 전화는 시즌 앞쪽(70%)과 오프시즌에 와요.'
      : n ? `새로 온 전화·문자가 <b>${n}통</b> 있어요. 골라서 받아 보세요. 받은 건 '통화 완료'로 남아요.` : '새로 온 건 없어요. 지난 통화 기록이에요.',
      `<style>.cls{display:grid;grid-template-columns:1fr 1fr;gap:9px 10px;margin:-2px 0 0 -104px;max-height:176px;overflow:auto}.cl{display:flex;align-items:center;gap:8px;background:#fff6dc;border:2px solid #c9a46a;border-radius:10px;padding:5px 9px;font-size:13.5px;line-height:1.35;color:#3e2414;cursor:pointer;min-width:0}
      .cl i{flex:none;width:34px;height:34px;border-radius:50%;background:#e9cc90 center/contain no-repeat;border:2px solid #8a5a2c}.cl span{flex:1;min-width:0}.cl b{font-weight:normal;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .cl small{display:block;color:#7a6a4a;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cl em{flex:none;font-style:normal;text-align:right;font-size:11.5px;color:var(--c);border:2px solid var(--c);border-radius:7px;padding:1px 5px;transform:rotate(-4deg);line-height:1.2}
      .cl em small{color:#8a7a60;font-size:9.5px}.cl.nw{border-color:#c0392b;background:#fff0e4;box-shadow:0 0 0 2px rgba(192,57,43,.18)}.cl:active{transform:translateY(1px)}</style>
      <div class="ol" style="margin:-4px 0 5px -104px;font-size:13px;display:flex;align-items:center">휴대폰 · 받은 전화와 문자${R.tradeCanPropose() ? '<button class="cb" id="ph_my" style="margin-left:auto;height:26px;font-size:12px;padding:0 9px">먼저 전화 걸기</button>' : ''}</div>
      <div class="cls">${L.slice(0, 8).map(row).join('') || '<div class="cl" style="grid-column:1/3;cursor:default"><span><small>조용하네요.</small></span></div>'}</div>`);
    { const my = X.$('ph_my'); if (my) my.onclick = () => { X.close(); window.dispatchEvent(new Event('rn-trade-propose')); }; }
    X.$('sheet').querySelectorAll('[data-call]').forEach((el) => (el.onclick = () => {
      const r = R.callOpen(el.dataset.call); if (!r) { phoneSheet(x, y); X.tip('그 제안은 이제 없어요. 선수가 팀을 옮겼거나 기간이 지났어요.'); return; }
      if (r.kind === 'sponsor') { X.go('./stadium.html?k=money&room=sponsor'); return; }
      if (r.done) { X.tip(r.done === 'ok' ? '이미 받아들인 트레이드예요. 작전판에서 새 선수를 볼 수 있어요.' : r.done === 'no' ? '이미 정중히 거절한 전화예요.' : '받지 못한 전화예요. 2주가 지나 제안이 끝났어요.'); return; }
      tradeSheet(x, y, r);
    }));
  }
  // 트레이드 코치진 회의: 감독·타격·투수코치·2군 감독·운영팀이 이 거래를 두고 한마디씩 (능력 따라 맞을 수도 틀릴 수도)
  function tradeOpsSheet(o, x, y, back) {
    const L = R.tradeTalk(o.give.map((p) => p.pid), o.get.map((p) => p.pid)), has = L.filter((q) => !q.empty && !q.info), up = has.filter((q) => q.verdict > 0).length, dn = has.filter((q) => q.verdict < 0).length;
    const sum = !has.length ? '의견 낼 코치가 없어요. 코치진 자리부터 채워야 해요.' : up && !dn ? '다들 찬성이에요.' : dn && !up ? '다들 반대예요.' : '의견이 갈려요. 누구 말을 믿을지는 구단주님 몫이에요.';
    const row = (q) => `<div class="mt${q.empty ? ' no' : ''} v${q.verdict}"><i style="${q.empty || q.info ? '' : `background-image:url(${faceOf(q.name, q.role)})`}"></i><span><em>${q.ko}${q.name ? ` ${q.name} ${gr(q.grade)}` : ''}</em><br>${q.say}</span></div>`;
    X.sheet('hire', x, y, `<b>${o.team.name}</b> 제안을 두고 코치진이 모였어요. ${sum}`,
      `<style>.mts{display:flex;flex-direction:column;gap:7px;margin:-2px 0 0 -104px;max-height:168px;overflow:auto}.mt{display:flex;align-items:center;gap:9px;background:#fff6dc;border:2px solid #c9a46a;border-radius:10px;padding:5px 10px;font-size:13.5px;line-height:1.4;color:#3e2414}
      .mt i{flex:none;width:32px;height:32px;border-radius:50%;background:#e9cc90 center/118% no-repeat;background-position:50% 30%;border:2px solid #8a5a2c}.mt em{font-style:normal;color:#7a5a3a;font-size:12px}.mt .gr{width:15px;height:15px;font-size:9.5px;vertical-align:-2px}
      .mt.v1{border-color:#2f7d3a;background:#eaf6df}.mt.v-1{border-color:#c0392b;background:#ffe9e0}.mt.no{background:rgba(255,246,220,.55);border-style:dashed;color:#6a5a4a}</style>
      <div class="mts">${L.map(row).join('')}</div><div class="row b" style="margin:6px 0 0 -104px"><button class="cb or" id="tm_back">제안으로 돌아가기</button></div>`);
    X.$('tm_back').onclick = back;
  }
  function tradeSheet(x, y, given) {
    const o = given || R.tradeCall({ keep: 1 });
    if (!o || o.closed) { X.tip(o?.closed ? '지금은 트레이드 기간이 아니에요. 시즌 앞쪽(70%)과 오프시즌에만 전화가 와요.' : '지금은 다른 제안이 없어요. 조금 뒤에 다시 와요.'); phoneSheet(x, y); return; }
    const row = (L) => L.map((p) => `<div class="chip" style="margin:3px 0 0;height:30px;max-width:100%;overflow:hidden"><span class="ico" style="background:url(${pface(p.name, p.pid)}) center/120% no-repeat;background-position:50% 30%"></span>${gr(p.grade)}${p.name} <small style="color:#7a6a4a;white-space:nowrap">${p.pos} ${p.age}세 · ${fmt(p.salary)}${p.key ? ` · ${p.key}` : ''}</small></div>`).join('');
    X.sheet('hire', x, y, `<b>${o.team.name}</b> 단장 전화예요. 우리 <b>${o.give.map((p) => p.name).join('·')}</b>${jo(o.give.at(-1).name, '을', '를')} 원하고, 대신 <b>${o.get.map((p) => p.name).join('·')}</b>${jo(o.get.at(-1).name, '을', '를')} 주겠대요.`,
      `<span id="tr_ls" class="chip" style="position:absolute;right:30px;top:6px;height:22px;font-size:11px;cursor:pointer;border-color:#2c6aa0;color:#2c6aa0">◂ 통화 목록</span><div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;font-size:12.5px;line-height:1.5;margin-left:-104px"><div style="min-width:0"><div class="ol" style="font-size:12.5px">보내는 선수</div>${row(o.give)}</div><div style="min-width:0"><div class="ol" style="font-size:12.5px">받는 선수 <img src="${M16}e_${o.team.emblem}.webp" alt="" style="width:18px;height:18px;vertical-align:-4px"></div>${row(o.get)}</div></div>
      <div class="row b" style="margin-left:-104px;flex-wrap:nowrap;gap:7px"><button class="cb" id="tr_ok" style="height:34px;font-size:14px;padding:0 12px;white-space:nowrap">받아들이기</button><button class="cb or" id="tr_no" style="height:34px;font-size:14px;padding:0 12px;white-space:nowrap">거절</button><button class="cb or" id="tr_more" style="height:34px;font-size:14px;padding:0 12px;white-space:nowrap">다른 구단</button><button class="cb or" id="tr_mt" style="height:34px;font-size:14px;padding:0 12px;white-space:nowrap">코치진 회의</button></div>`);
    const done = (msg) => { X.repaint(); setTimeout(() => { phoneSheet(x, y); X.tip(msg); }, 280); };
    X.$('tr_ok').onclick = () => { const r = R.tradeAccept(); if (!r) { done('그 제안은 이제 없어요.'); return; } if (!r.ok) { done(r.msg); return; } X.refresh(); X.confetti(); X.play('applause', 0.5); done(`트레이드 성사! <b>${r.gave.join('·')}</b>${jo(r.gave.at(-1), '을', '를')} 보내고 <b>${r.got.join('·')}</b>${jo(r.got.at(-1), '을', '를')} 데려왔어요. 작전판에서 기용을 다시 볼 수 있어요.`); };
    X.$('tr_no').onclick = () => { R.tradeDecline(); X.play('mitt', 0.3); done('정중히 거절했어요. 통화 목록에 남겨 둘게요.'); };
    X.$('tr_mt').onclick = () => tradeOpsSheet(o, x, y, () => tradeSheet(x, y, o));
    X.$('tr_more').onclick = () => { R.tradeDecline(); X.play('mitt', 0.3); const n = R.tradeCall({ avoid: o.team.id }); if (!n || n.closed) { done('다른 구단은 지금 제안이 없대요. 거절한 전화는 목록에 남겨 둘게요.'); return; } X.tip(`<b>${n.team.name}</b> 단장에게 전화를 걸었어요.`); tradeSheet(x, y, n); };
    X.$('tr_ls').onclick = () => phoneSheet(x, y);
  }
}
