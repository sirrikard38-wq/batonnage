const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  await p.goto('http://localhost:8766/batonnage/podrum'); await p.waitForTimeout(6500);
  await p.screenshot({ path: '/tmp/claude-0/s/678813038723/scratchpad/cep-0.png', clip: { x: 0, y: 0, width: 390, height: 330 } });
  const open = () => p.evaluate(() => !!document.querySelector('[role=button][aria-label="Hrvatski"]'));
  const tapLabel = async (l) => { const r = await p.evaluate((l) => { const e = [...document.querySelectorAll('[role=button]')].filter((e) => e.getAttribute('aria-label') === l && e.checkVisibility({ visibilityProperty: true })).pop(); if (!e) return null; e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2, q.width, q.height]; }, l); await p.waitForTimeout(400); const r2 = await p.evaluate((l) => { const e = [...document.querySelectorAll('[role=button]')].filter((e) => e.getAttribute('aria-label') === l && e.checkVisibility({ visibilityProperty: true })).pop(); const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height - 20]; }, l); await p.touchscreen.tap(r2[0], r2[1]); await p.waitForTimeout(1800); return r; };
  // dva gumba „Postavke”: vadičep i čep ispod njega – dodir na čep (donji) otvara
  await tapLabel('Postavke'); console.log('dodir na čep → otvoreno:', await open());
  await p.screenshot({ path: '/tmp/claude-0/s/678813038723/scratchpad/cep-1.png' });
  await tapLabel('Zatvori'); console.log('dodir na čep (Zatvori) → otvoreno:', await open(), '| skrol na vrhu:', await p.evaluate(() => { const sc = [...document.querySelectorAll('div')].filter((d) => /auto|scroll/.test(getComputedStyle(d).overflowY) && d.scrollHeight > d.clientHeight + 10 && d.checkVisibility())[0]; return sc ? Math.round(sc.scrollTop) : 0; }));
  console.log('errors', errs); await b.close();
})();
