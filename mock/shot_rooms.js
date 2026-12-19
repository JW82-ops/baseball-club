const { chromium } = require('playwright');
const H = process.env.HOME;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [n, k, place, lv, l, panel] of [['r1', 'scout', 'office', 2, 1, 0], ['r2', 'scout', 'office', 3, 2, 1], ['r3', 'scout', 'office', 5, 3, 0], ['g1', 'shop', 'stadium', 3, 1, 0], ['g3', 'shop', 'stadium', 5, 3, 1]]) {
    const pg = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
    const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(`http://localhost:8091/proto/renewal/stadium.html?k=${place}&lv=${lv}`, { waitUntil: 'networkidle' });
    await pg.waitForTimeout(2000);
    await pg.addScriptTag({ path: H + '/mock/rooms.js' });
    await pg.evaluate(([k, l, p]) => roomMock(k, l, p), [k, l, panel]);
    await pg.waitForTimeout(2500);
    await pg.screenshot({ path: `${H}/mock/${n}.png` });
    console.log(n, JSON.stringify(errs.slice(0, 3)));
    await pg.close();
  }
  await b.close();
})();
