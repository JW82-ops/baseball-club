const { chromium } = require('playwright');
const H = process.env.HOME, B = 'http://localhost:8091/proto/renewal/';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const shot = async (pg, n) => pg.screenshot({ path: `${H}/t/${n}.png` });
  const open = async (u) => { const pg = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 }); pg.errs = []; pg.on('pageerror', (e) => pg.errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && pg.errs.push('console: ' + m.text())); await pg.goto(B + u, { waitUntil: 'networkidle' }); await pg.waitForTimeout(2000); return pg; };
  const log = (n, pg) => console.log(n, JSON.stringify(pg.errs.filter((e) => !/favicon|fonts|404/.test(e)).slice(0, 4)));
  // 1) 선수 카드
  let pg; if (!process.env.SKIPCARD) { pg = await open('hq.html?go=squad');
  await pg.click('#pcard'); await pg.waitForTimeout(2200); await shot(pg, 'card1');
  await pg.click('#cbk .x'); await pg.waitForTimeout(400);
  await pg.click('tr[data-i="4"]'); await pg.waitForTimeout(300); await pg.click('#pcard'); await pg.waitForTimeout(2200); await shot(pg, 'card2');
  await pg.click('#cbk .flip'); await pg.waitForTimeout(1200); await shot(pg, 'card3');
  log('card', pg); await pg.close(); }
  // 2) 면담실
  pg = await open('stadium.html?k=office&lv=2'); await shot(pg, 'off');
  const fl = await pg.$('#pins [data-k="scout"]'); console.log('scout flag', !!fl);
  if (fl) { await pg.evaluate(() => document.querySelector('#pins [data-k="scout"]').click()); await pg.waitForTimeout(2500); await shot(pg, 'room1'); }
  const act = await pg.$('#pins [data-k="act"]'); console.log('act pin', !!act);
  if (act) { await pg.evaluate(() => document.querySelector('#pins [data-k="act"]').click()); await pg.waitForTimeout(1000); await shot(pg, 'iv1'); await pg.evaluate(() => document.getElementById('iv_more').click()); await pg.waitForTimeout(1000); await shot(pg, 'iv2'); }
  log('scout', pg); await pg.close();
  pg = await open('stadium.html?k=office&lv=4&room=scout'); await pg.waitForTimeout(1500); await shot(pg, 'room2'); log('scout2', pg); await pg.close();
  // 3) 굿즈샵
  pg = await open('stadium.html?k=stadium&lv=3&room=teamstore'); await pg.waitForTimeout(1500); await shot(pg, 'shop');
  const a2 = await pg.$('#pins [data-k="act"]'); console.log('goods pin', !!a2);
  if (a2) { await pg.evaluate(() => document.querySelector('#pins [data-k="act"]').click()); await pg.waitForTimeout(1000); await shot(pg, 'gd1'); const c = await pg.$('.gd'); if (c) { await pg.evaluate(() => document.querySelector('.gd').click()); await pg.waitForTimeout(1500); await shot(pg, 'gd2'); } }
  log('goods', pg); await pg.close();
  // 4) 3D 구장 단계
  for (const lv of [1, 5]) {
    pg = await open(`atbat.html?auto&slv=${lv}`); await pg.waitForTimeout(12000); await shot(pg, 'stad' + lv); log('stad' + lv, pg); await pg.close();
  }
  pg = await open('match.html?slv=3'); console.log('match plate', await pg.evaluate(() => window.PLATE + ' ' + getComputedStyle(document.getElementById('plate')).backgroundImage.slice(-30))); log('match', pg); await pg.close();
  await b.close();
})();
