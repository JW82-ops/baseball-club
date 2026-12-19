const { chromium } = require('playwright');
const H = process.env.HOME;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const lv of [1, 2, 3, 4, 5]) {
    const pg = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1.5 });
    const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    if (lv !== 4) await pg.route('**/plateA.webp', (r) => r.fulfill({ path: `${H}/gen/plate${lv}.webp`, contentType: 'image/webp' }));
    await pg.goto('http://localhost:8091/proto/renewal/atbat.html?auto', { waitUntil: 'load' });
    await pg.waitForFunction(() => window.PROTO_READY, null, { timeout: 60000 });
    let n = 0; await pg.waitForTimeout(9000);
    for (let t = 0; t < 14 && n < 4; t++) {
      await pg.waitForTimeout(800);
      const main = await pg.evaluate(() => !document.getElementById('stage').classList.contains('follow'));
      if (main) { await pg.screenshot({ path: `${H}/mock/s${lv}_${n}.png` }); n++; await pg.waitForTimeout(700); }
    }
    console.log(lv, n, JSON.stringify(errs.slice(0, 2)));
    await pg.close();
  }
  await b.close();
})();
