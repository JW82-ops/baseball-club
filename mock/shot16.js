// 16곳 시안 캡처 (폰 가로 874x347). fix16.js를 페이지에 넣어 바뀐 모습을 찍어요.
const { chromium } = require('playwright');
const H = process.env.HOME, B = 'http://localhost:8091/proto/renewal/', O = H + '/f16/', FX = H + '/mock/fix16.js';
const W = 874, Hh = 347;
(async () => {
  require('fs').mkdirSync(O, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errs = {};
  const open = async (u, wait = 2200) => { const pg = await b.newPage({ viewport: { width: W, height: Hh }, deviceScaleFactor: 1.5 }); pg.e = []; pg.on('pageerror', (e) => pg.e.push(e.message)); await pg.goto(B + u, { waitUntil: 'networkidle' }).catch(() => {}); await pg.waitForTimeout(wait); await pg.addScriptTag({ path: FX }); return pg; };
  const shot = async (pg, n, w = 900) => { await pg.waitForTimeout(w); await pg.screenshot({ path: O + n + '.png' }); if (pg.e.length) errs[n] = pg.e.slice(0, 3); console.log(n); };
  const ev = (pg, f, a) => pg.evaluate(f, a).catch((e) => pg.e.push('eval ' + e.message));
  // 사무실
  let pg = await open('hq.html');
  const hq = async (s, f, n) => { await ev(pg, (s) => { show(s); }, s); await pg.waitForTimeout(700); await ev(pg, () => { M16.hqBar(); M16.sides(); }); if (f) await ev(pg, f); await shot(pg, n); };
  await hq('home', null, 'a4');
  await hq('squad', () => M16.hqSquad(), 'a5');
  await hq('money', () => M16.hqMoney(0), 'a2');
  await ev(pg, () => M16.hqEventOpen(0)); await shot(pg, 'a2b'); await ev(pg, () => document.getElementById('m16evo').remove());
  await hq('scout', () => M16.hqScout(), 'a8');
  await hq('map', () => M16.hqMap(), 'a1', 1400);
  await ev(pg, () => show('squad')); await pg.waitForTimeout(500); await ev(pg, () => document.getElementById('pcard').click()); await pg.waitForTimeout(2200); await ev(pg, () => M16.cardFit()); await shot(pg, 'a14');
  await pg.close();
  // 시설 화면
  const st = async (u, f, n, w = 1200) => { pg = await open('stadium.html?' + u); await ev(pg, f); await shot(pg, n, w); await pg.close(); };
  await st('k=stadium&lv=1', () => { window.__st.openBp(); setTimeout(() => { M16.stBp(); M16.stIcons(); M16.sides('#bgA'); }, 900); }, 'a3', 1800);
  await st('k=stadium&lv=3', () => { M16.stIcons(); M16.sides('#bgA'); }, 'a10');
  await st('k=camp&lv=1', () => { M16.stIcons(); M16.sides('#bgA'); }, 'a10b');
  await st('k=clubhouse&lv=4', () => { M16.stIcons(); M16.stDeclutter('weight'); M16.sides('#bgA'); }, 'a11');
  await st('k=stadium&lv=2', () => { window.__st.openMap(); M16.sides('#bgA'); setTimeout(() => { M16.placeIcons(); M16.stIcons(); }, 600); }, 'a9', 1600);
  pg = await open('stadium.html?k=stadium&lv=3'); await ev(pg, () => { M16.stIcons(); M16.sides('#bgA'); document.querySelector('#pins [data-k="scoreboard"]').click(); }); await pg.waitForTimeout(1100); await ev(pg, () => M16.stSheetPic('scoreboard')); await shot(pg, 'a12'); await pg.close();
  // 방송 계약실
  pg = await open('news.html?view=contract', 3000); await ev(pg, () => { M16.newsLock(); M16.sides('#bg'); }); await shot(pg, 'a16'); await pg.close();
  // 경기 시작
  pg = await open('match.html?slv=2', 6000); await ev(pg, () => M16.matchStart()); await shot(pg, 'a15'); await pg.close();
  require('fs').writeFileSync(O + 'errs.json', JSON.stringify(errs, null, 1));
  console.log('done', JSON.stringify(errs));
  await b.close();
})();
