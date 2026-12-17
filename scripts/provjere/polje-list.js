// Listanje kartica preko polja tražilice: preko polja bez fokusa lista se (i polje ne dobije fokus); dok se u polje piše, povlačenje po njemu ne lista
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; setInterval(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 70, gamma: 0 })), 100); });
  await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(2200); await p.touchscreen.tap(195, 400); await p.waitForTimeout(2500);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const drag = async (x0, x1, y) => { await touch('touchStart', x0, y); for (let i = 1; i <= 12; i++) { await touch('touchMove', x0 + (x1 - x0) * i / 12, y + i * 0.3); await p.waitForTimeout(16); } await touch('touchEnd'); await p.waitForTimeout(800); };
  const st = () => p.evaluate(() => location.pathname.replace('/batonnage', '') + ' | fokus: ' + (document.activeElement && document.activeElement.tagName === 'INPUT' ? 'polje ' + document.activeElement.getAttribute('aria-label') : 'nema'));
  const box = await p.evaluate(() => { const e = [...document.querySelectorAll('input')].find((x) => x.getAttribute('aria-label') === 'Vinarija' && !x.closest('[inert]')); e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return [q.left, q.top + q.height / 2, q.right]; });
  await p.waitForTimeout(400);
  console.log('početak:', await st());
  // 1) polje ima fokus: povlačenje po njemu ne lista kartice
  await p.touchscreen.tap(box[0] + 60, box[1]); await p.waitForTimeout(400); await p.keyboard.type('brijeg'); await p.waitForTimeout(300);
  await drag(box[2] - 50, box[0] + 40, box[1]); console.log('povlačenje po polju s fokusom:', await st());
  // 2) povlačenje po drugom polju (bez fokusa): lista na Traži, polje ne dobije fokus
  await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.waitForTimeout(200);
  await drag(box[2] - 50, 40, box[1]); console.log('povlačenje po polju bez fokusa:', await st());
  await drag(60, 330, 300); console.log('natrag udesno:', await st());
  console.log('errors', errs); await b.close();
})();
