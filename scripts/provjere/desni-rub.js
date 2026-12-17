// Desni rub (iPhone): nakon povratka iz nove analize povlačenje s desnog ruba lista na Traži – nikad „naprijed” u povijesti
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; setInterval(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 70, gamma: 0 })), 100); });
  await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(2200); await p.touchscreen.tap(195, 400); await p.waitForTimeout(2200);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const drag = async (x0, x1, y, y1 = y) => { await touch('touchStart', x0, y); for (let i = 1; i <= 12; i++) { await touch('touchMove', x0 + (x1 - x0) * i / 12, y + (y1 - y) * i / 12); await p.waitForTimeout(16); } await touch('touchEnd'); await p.waitForTimeout(900); };
  const st = () => p.evaluate(() => { const s = window.__bat.useApp.getState(); const cat = [...document.querySelectorAll('[dir=auto]')].filter((e) => /^(VIDNO|MIRISNO|OKUSNO|ZAKLJUČNO)$/.test(e.textContent || '')).length; return location.pathname.replace('/batonnage', '') + ' | analiza otvorena: ' + s.reviewOpen + ' | dubina povijesti: ' + (history.state && history.state.__n); });
  const tapBtn = async (re) => { const pt = await p.evaluate((src) => { const r = new RegExp(src); const e = [...document.querySelectorAll('[role=button]')].find((x) => r.test(x.getAttribute('aria-label') || (x.innerText || '').trim()) && x.checkVisibility({ visibilityProperty: true }) && !x.closest('[inert]') && x.getBoundingClientRect().left >= 0 && x.getBoundingClientRect().left < 390); if (!e) return null; e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, re.source); if (!pt) return console.log('  (nema gumba', re.source, ')'); await p.waitForTimeout(300); const pt2 = await p.evaluate((src) => { const r = new RegExp(src); const e = [...document.querySelectorAll('[role=button]')].find((x) => r.test(x.getAttribute('aria-label') || (x.innerText || '').trim()) && x.checkVisibility({ visibilityProperty: true }) && !x.closest('[inert]') && x.getBoundingClientRect().left >= 0 && x.getBoundingClientRect().left < 390); const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, re.source); await p.touchscreen.tap(pt2[0], pt2[1]); };
  console.log('početak:', await st());
  await tapBtn(/^\+ Nova analiza$/); await p.waitForTimeout(1600); console.log('nova analiza otvorena:', await st());
  // u analizi: povlačenje s desnog ruba ulijevo = sljedeća kategorija
  const catNow = () => p.evaluate(() => { const s = [...document.querySelectorAll('[role=button]')].map((e) => e.getAttribute('aria-label') || '').filter((l) => /Spremi|kategorij/i.test(l)); const el = document.elementFromPoint(195, 600); return el ? (el.closest('[data-cat]') || {}).dataset?.cat || '' : ''; });
  await drag(385, 120, 520); console.log('desni rub ulijevo u analizi:', await st());
  // natrag (gumb ←)
  await tapBtn(/^Natrag$/); await p.waitForTimeout(1500); console.log('nakon natrag:', await st());
  // povlačenje s desnog ruba ulijevo na popisu: lista na Traži, analiza se NE otvara
  await drag(386, 110, 430); console.log('desni rub ulijevo na popisu:', await st());
  await drag(4, 300, 430); console.log('lijevi rub udesno (natrag na Analizu):', await st());
  // „naprijed” u povijesti (da ga sustav ipak pokrene): ne smije otvoriti analizu
  await p.evaluate(() => history.forward()); await p.waitForTimeout(900); console.log('nakon history.forward():', await st());
  // dodir i skrolanje uz desni rub rade
  const y0 = await p.evaluate(() => { const sc = [...document.querySelectorAll('*')].find((e) => { const o = getComputedStyle(e).overflowY; return (o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight + 200 && e.checkVisibility() && !e.closest('[inert]') && e.getBoundingClientRect().left >= 0 && e.getBoundingClientRect().left < 390; }); window.__sc = sc; return sc ? sc.scrollTop : -1; });
  await drag(386, 386, 600, 300); console.log('skrolanje uz desni rub: s', y0, 'na', await p.evaluate(() => Math.round(window.__sc ? window.__sc.scrollTop : -1)));
  console.log('errors', errs); await b.close();
})();
