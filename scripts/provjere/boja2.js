const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(5200);
  await p.evaluate(() => window.__bat.useApp.getState().setAccent('rose')); await p.waitForTimeout(1500);
  await p.screenshot({ path: 'boja2-analiza.png' });
  await p.touchscreen.tap(195, 630); await p.waitForTimeout(2500); await p.screenshot({ path: 'boja2-trazi.png' });
  await p.evaluate(() => window.__bat.useApp.getState().setAccent('crno')); await p.goto('http://localhost:8766/batonnage/skola'); await p.waitForTimeout(6500); await p.screenshot({ path: 'boja2-skola.png' });
  await p.goto('http://localhost:8766/batonnage/kviz'); await p.waitForTimeout(6500);
  const opt = await p.evaluate(() => { const e = [...document.querySelectorAll('[role=button]')].filter((e) => e.getBoundingClientRect().top > 200 && e.getBoundingClientRect().height > 40)[0]; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await p.touchscreen.tap(opt[0], opt[1]); await p.waitForTimeout(900); await p.screenshot({ path: 'boja2-kviz.png' });
  console.log('errors', errs); await b.close();
})();
