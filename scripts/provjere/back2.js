const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const swipe = async (x0, x1, y) => { await touch('touchStart', x0, y); for (let i = 1; i <= 4; i++) await touch('touchMove', x0 + (x1 - x0) * i / 4, y); await touch('touchEnd'); await p.waitForTimeout(900); };
  const where = () => p.evaluate(() => /Spremi analizu/.test(document.body.innerText) ? 'analiza' : /Odaberi ili dodaj/.test(document.body.innerText) ? 'popis' : '?');
  await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(2500); await p.touchscreen.tap(5, 5); await p.waitForTimeout(1200);
  const open = () => p.evaluate(() => [...document.querySelectorAll('[role=button]')].find(e => e.getAttribute('aria-label') === '+ Nova analiza' || /^Nastavi/.test(e.innerText)).click());
  await open(); await p.waitForTimeout(1500); console.log('otvoreno:', await where());
  await swipe(150, 330, 700); console.log('povlačenje udesno na Vidnom:', await where());
  await open(); await p.waitForTimeout(1500);
  await p.evaluate(() => [...document.querySelectorAll('[role=button]')].find(e => e.getAttribute('aria-label') === 'Natrag').click()); await p.waitForTimeout(1000); console.log('gumb ←:', await where());
  await open(); await p.waitForTimeout(1500);
  await p.goBack(); await p.waitForTimeout(1000); console.log('natrag u pregledniku:', await where(), p.url());
  console.log('errors', errs); await b.close();
})();
