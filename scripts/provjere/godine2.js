const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [name, vp] of [['iphone', null], ['uski', { width: 320, height: 640 }]]) {
    const ctx = await b.newContext(vp ? { viewport: vp, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
    await p.goto('http://localhost:8766/batonnage/skola?t=' + process.argv[2]); await p.waitForTimeout(7500);
    const el = p.locator('[role=button][aria-label="10"]').first(); await el.evaluate((e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(600);
    const info = () => p.evaluate(() => { const els = [...document.querySelectorAll('[role=button]')].filter((e) => /^(10|[1-9])$/.test(e.getAttribute('aria-label') || '')); const rs = els.map((e) => e.getBoundingClientRect()); return { n: els.length, tops: [...new Set(rs.map((r) => Math.round(r.top)))], w: Math.round(rs[0].width), left: Math.round(rs[0].left), right: Math.round(rs[9].right), sel: els.filter((e) => e.getAttribute('aria-selected') === 'true').map((e) => e.getAttribute('aria-label')) }; });
    console.log(name, JSON.stringify(await info()));
    const r = await el.boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(900);
    console.log('  nakon dodira na 10:', JSON.stringify((await info()).sel));
    await p.screenshot({ path: `godine-${name}.png`, clip: { x: 0, y: Math.max(0, r.y - 250), width: vp ? 320 : 390, height: 380 } });
    console.log('  errors', errs); await ctx.close();
  }
  await b.close();
})();
