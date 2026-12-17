const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  await p.goto('http://localhost:8766/batonnage/trazi'); await p.waitForTimeout(6500);
  await p.evaluate(() => { const e = [...document.querySelectorAll('div[dir=auto]')].find((d) => d.innerText.trim() === 'PREDLOŠCI' && d.checkVisibility({ visibilityProperty: true })); if (e) e.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(500);
  const chip = await p.evaluate(() => { const cs = [...document.querySelectorAll('[role=button]')].filter((e) => !e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().height === 34).map((e) => ({ label: e.getAttribute('aria-label'), r: e.getBoundingClientRect() })).filter((c) => c.r.left > 250 && c.r.left < 365); const c = cs[0]; return c ? { label: c.label, x: Math.min(366, c.r.left + 14), y: c.r.top + 17 } : null; });
  const sel = () => p.evaluate((l) => [...document.querySelectorAll('[role=button]')].filter((e) => e.getAttribute('aria-label') === l && !e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true })).map((e) => e.getAttribute('aria-selected')), chip.label);
  const under = await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return (e.closest('[role=button]') || e).getAttribute('aria-label') || e.tagName; }, [chip.x, chip.y]);
  console.log('predložak uz desni rub:', JSON.stringify(chip), '| pod prstom:', under, '| prije:', await sel());
  await p.touchscreen.tap(chip.x, chip.y); await p.waitForTimeout(900);
  console.log('nakon dodira (unutar zamućenog ruba):', await sel(), '| uključeni predlošci:', await p.evaluate(() => JSON.stringify(window.__bat.useApp.getState().search.tpls || window.__bat.useApp.getState().search)).then((s) => s.slice(0, 160)));
  console.log('errors', errs); await b.close();
})();
