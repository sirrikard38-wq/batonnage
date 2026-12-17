const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(2500); await p.touchscreen.tap(5, 5); await p.waitForTimeout(3000);
  const cdp = await ctx.newCDPSession(p); const YY = Number(process.argv[2] || 400);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const sel = () => p.evaluate(() => [...document.querySelectorAll('[role=tab]')].map(e => e.getAttribute('aria-selected')).join(',') + ' ' + location.pathname);
  const drag = async (x0, x1, shot, steps = 12, pause = 16) => {
    await touch('touchStart', x0, YY);
    for (let i = 1; i <= steps; i++) { await touch('touchMove', x0 + (x1 - x0) * i / steps, YY + i); await p.waitForTimeout(pause); }
    if (shot) await p.screenshot({ path: shot });
    await touch('touchEnd'); await p.waitForTimeout(700);
  };
  console.log('start', await sel());
  await drag(320, 120, 'tab-mid.png');   // naprijed na Traži
  console.log('after left drag', await sel());
  await drag(300, 240, null, 6, 60);    // premalo, polako -> ostaje
  console.log('small slow', await sel());
  await drag(320, 60, null);   // na Podrum
  console.log('to podrum', await sel());
  await drag(320, 100, 'tab-edge.png');   // kraj -> guma
  console.log('edge', await sel());
  await drag(100, 160, null, 3, 16);   // kratko, brzo -> natrag na Traži
  console.log('flick right', await sel());
  // tap na Analiza
  await p.locator('[role=tab]').nth(0).click(); await p.waitForTimeout(150); await p.screenshot({ path: 'tab-tap.png' }); await p.waitForTimeout(600);
  console.log('tap', await sel());
  const vis = await p.evaluate(() => { const bar = document.querySelector('[role=tab]').parentElement; const box = bar.previousElementSibling; return [...box.children].map(c => c.style.visibility + '|' + c.style.transform); });
  console.log('scenes', vis, 'errors', errs);
  await b.close();
})();
