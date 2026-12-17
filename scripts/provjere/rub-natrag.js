// Vlastita gesta natrag s lijevog ruba (iPhone): stranica klizi za prstom, ispod je živi prethodni zaslon
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  const cdp = await ctx.newCDPSession(p);
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; let k = 0; setInterval(() => { k++; window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 70 + Math.sin(k / 9) * 6, gamma: Math.sin(k / 6) * 9 })); }, 33); });
  await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(2200); await p.touchscreen.tap(195, 400); await p.waitForTimeout(1800);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const click = async (re) => { const pt = await p.evaluate((src) => { const r = new RegExp(src); const all = [...document.querySelectorAll('[role=button],[role=tab],a')].filter(e => (r.test(e.getAttribute('aria-label') || '') || r.test(e.innerText || '')) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[aria-hidden="true"]') && !e.closest('[inert]')); if (!all.length) throw new Error('nema: ' + src); const inView = (e) => { const q = e.getBoundingClientRect(); return q.top > 60 && q.bottom < innerHeight - 90 && q.left >= 0 && q.right <= innerWidth; }; let e = all.find(inView); if (!e) { e = all[0]; e.scrollIntoView({ block: 'center' }); } const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, re.source); await p.waitForTimeout(60); await p.touchscreen.tap(pt[0], pt[1]); };
  const tab = async (i) => { const bb = await p.locator('[role=tab]').nth(i).boundingBox(); await p.touchscreen.tap(bb.x + bb.width / 2, bb.y + 10); };
  const path = () => p.evaluate(() => location.pathname.replace('/batonnage', '') || '/');
  // stanje zaslona u stogu + otisak platna zaslona ispod (mijenja li se = živo)
  const state = () => p.evaluate(() => {
    const scr = [...document.querySelectorAll('div')].filter((d) => (d.style.display === 'flex' || d.style.display === 'none') && d.parentElement && [...d.parentElement.children].every((c) => c.style.display === 'flex' || c.style.display === 'none') && getComputedStyle(d).position === 'absolute' && d.style.backgroundColor);
    const top = scr[scr.length - 1], under = scr.length > 1 ? scr[scr.length - 2] : null;
    const tx = (el) => { const m = new DOMMatrixReadOnly(getComputedStyle(el).transform === 'none' ? undefined : getComputedStyle(el).transform); return Math.round(m.m41); };
    const print = (root) => { if (!root) return null; const cv = [...root.querySelectorAll('canvas')].find((c) => c.checkVisibility({ visibilityProperty: true })); if (!cv) return 'nema platna'; const g = cv.getContext('2d'); const d = g.getImageData(0, 0, cv.width, cv.height).data; let h = 0; for (let i = 0; i < d.length; i += 997) h = (h * 31 + d[i]) >>> 0; return h; };
    return { zaslona: scr.length, gornjiX: top ? tx(top) : null, ispodPrikaz: under ? getComputedStyle(under).display : null, ispodOznaka: under ? under.hasAttribute('data-under') : null, otisakIspod: print(under), otisakGore: print(top) };
  });
  await tab(1); await p.waitForTimeout(2500);
  await click(/^Graševina|^Pošip|^Malvazija/); await p.waitForTimeout(3000);
  console.log('1) otvorena stranica:', await path(), JSON.stringify(await state()));
  // mirovanje: platno ispod se NE mijenja
  const a1 = (await state()).otisakIspod; await p.waitForTimeout(400); const a2 = (await state()).otisakIspod;
  console.log('   ispod miruje dok se ne dira:', a1 === a2);
  // 2) povlačenje s ruba – kratko pa puštanje (odustajanje)
  await touch('touchStart', 6, 420); const seenUnder = new Set();
  for (let i = 1; i <= 6; i++) { await touch('touchMove', 6 + i * 12, 421); await p.waitForTimeout(40); const s = await state(); seenUnder.add(s.otisakIspod); if (i === 6) console.log('2) tijekom kratkog povlačenja:', JSON.stringify(s)); }
  await touch('touchEnd'); await p.waitForTimeout(600);
  console.log('   nakon puštanja (odustajanje):', await path(), JSON.stringify(await state()), '| različitih slika platna ispod tijekom povlačenja:', seenUnder.size);
  // 3) povlačenje s ruba – preko trećine pa puštanje (natrag)
  await touch('touchStart', 6, 420); const live = new Set(); let midState = null;
  for (let i = 1; i <= 10; i++) { await touch('touchMove', 6 + i * 20, 422); await p.waitForTimeout(40); const s = await state(); live.add(s.otisakIspod); if (i === 10) midState = s; }
  console.log('3) tijekom dugog povlačenja:', JSON.stringify(midState), '| različitih slika platna ispod:', live.size);
  await touch('touchEnd');
  const after = []; for (let k = 0; k < 8; k++) { await p.waitForTimeout(80); const anim = await p.evaluate(() => document.getAnimations().filter((a) => a.id === 'bt-page' && a.playState === 'running').length); after.push(`${(k + 1) * 80}:${await path()}${anim ? '(anim ' + anim + ')' : ''}`); }
  console.log('   nakon puštanja:', after.join(' '));
  await p.waitForTimeout(600);
  const s3 = await state(); const b1 = s3.otisakGore; await p.waitForTimeout(300); const b2 = (await state()).otisakGore;
  console.log('   na kraju:', await path(), JSON.stringify(s3), '| pozadina Traži živa:', b1 !== b2, '| traka kartica vidljiva:', await p.evaluate(() => document.querySelector('[role=tab]').checkVisibility({ opacityProperty: true })));
  console.log('errors', errs); await b.close();
})();
