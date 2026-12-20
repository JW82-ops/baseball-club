// 시험 화면 전체 훑기 (폰 가로 874x347 ≈ 아이폰 사파리 주소창 포함)
const { chromium } = require('playwright');
const H = process.env.HOME, B = 'http://localhost:8091/proto/renewal/', O = H + '/sv/';
const W = +process.env.W || 874, Hh = +process.env.HH || 347;
(async () => {
  require('fs').mkdirSync(O, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errs = {};
  const open = async (u, wait = 2200) => { const pg = await b.newPage({ viewport: { width: W, height: Hh }, deviceScaleFactor: 1.5 }); pg.e = []; pg.on('pageerror', (e) => pg.e.push(e.message)); await pg.goto(B + u, { waitUntil: 'networkidle' }).catch(() => {}); await pg.waitForTimeout(wait); return pg; };
  const shot = async (pg, n) => { await pg.screenshot({ path: O + n + '.png' }); if (pg.e.length) errs[n] = pg.e.slice(0, 3); };
  const ev = (pg, f, a) => pg.evaluate(f, a).catch((e) => pg.e.push('eval ' + e.message));
  // 사무실
  let pg = await open('hq.html');
  for (const s of ['home', 'squad', 'vs', 'settle', 'money', 'scout', 'map', 'fac']) { await ev(pg, (s) => show(s), s); await pg.waitForTimeout(900); await shot(pg, 'hq-' + s); }
  await ev(pg, () => show('squad')); await pg.waitForTimeout(500); await ev(pg, () => document.getElementById('pcard').click()); await pg.waitForTimeout(2200); await shot(pg, 'hq-cardback');
  await pg.close();
  // 시설 화면
  for (const [k, lv] of [['stadium', 1], ['stadium', 3], ['stadium', 5], ['clubhouse', 1], ['clubhouse', 4], ['office', 1], ['office', 5], ['futures', 2], ['camp', 1]]) {
    pg = await open(`stadium.html?k=${k}&lv=${lv}`); await shot(pg, `st-${k}${lv}`);
    if (lv === 1 || k === 'camp') { await ev(pg, () => window.__st.openBp()); await pg.waitForTimeout(1200); await shot(pg, `st-${k}${lv}-bp`); await ev(pg, () => window.__st.closeFac && window.__st.closeFac()); }
    await pg.close();
  }
  pg = await open('stadium.html?k=stadium&lv=2'); await ev(pg, () => window.__st.openBp()); await pg.waitForTimeout(1200); await shot(pg, 'st-stadium2-bp'); await pg.close();
  pg = await open('stadium.html?k=stadium&lv=2'); await ev(pg, () => window.__st.openRoad()); await pg.waitForTimeout(1200); await shot(pg, 'st-road'); await pg.close();
  pg = await open('stadium.html?k=stadium&lv=2'); await ev(pg, () => window.__st.openMap()); await pg.waitForTimeout(1200); await shot(pg, 'st-placemap'); await pg.close();
  pg = await open('stadium.html?k=camp&lv=1'); await ev(pg, () => window.__st.openCamp()); await pg.waitForTimeout(1200); await shot(pg, 'st-camppick'); await pg.close();
  pg = await open('stadium.html?k=stadium&lv=3'); const f = await pg.$('#pins [data-k="scoreboard"]'); if (f) { await ev(pg, () => document.querySelector('#pins [data-k="scoreboard"]').click()); await pg.waitForTimeout(1000); await shot(pg, 'st-facsheet'); } await pg.close();
  pg = await open('stadium.html?k=clubhouse&lv=3&room=weight'); await pg.waitForTimeout(1200); await shot(pg, 'st-room-gym'); await pg.close();
  // 방송
  pg = await open('news.html', 4000); await shot(pg, 'news'); await pg.waitForTimeout(5000); await shot(pg, 'news2'); await pg.close();
  pg = await open('news.html?view=contract', 3000); await shot(pg, 'news-contract'); await pg.close();
  // 경기
  pg = await open('match.html?slv=2', 6000); await shot(pg, 'match-start');
  await ev(pg, () => { document.getElementById('start')?.click(); }); await pg.waitForTimeout(6000); await shot(pg, 'match-play');
  await pg.close();
  pg = await open('match.html?slv=1&auto', 9000); await shot(pg, 'match-auto1'); await pg.waitForTimeout(12000); await shot(pg, 'match-auto1b'); await pg.close();
  pg = await open('atbat.html', 6000); await shot(pg, 'atbat-start'); await pg.close();
  require('fs').writeFileSync(O + 'errs.json', JSON.stringify(errs, null, 1));
  console.log('done', JSON.stringify(errs));
  await b.close();
})();
