const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:8091/proto/renewal/hq.html?go=squad', { waitUntil: 'networkidle' });
  await pg.waitForTimeout(2500);
  await pg.addScriptTag({ path: process.env.HOME + '/mock/card.js' });
  for (const [n, w, s, t] of [['c1', 'young', 'front', 0], ['c2', 'young', 'front', 62], ['c3', 'young', 'back'], ['c4', 'vet', 'back']]) {
    await pg.evaluate(([w, s, t]) => cardMock(w, s, t), [w, s, t]); await pg.waitForTimeout(1200);
    await pg.screenshot({ path: process.env.HOME + `/mock/${n}.png` });
  }
  console.log('errs', JSON.stringify(errs)); await b.close();
})();
