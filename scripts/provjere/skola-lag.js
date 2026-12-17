// Škola: prijelaz među kategorijama – ima li praznog (crnog) zaslona i koliko sličica zapne
const { chromium, devices } = require('playwright');
const THROTTLE = +(process.argv[2] || 4);
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  const cdp = await ctx.newCDPSession(p);
  await p.goto('http://localhost:8766/batonnage/skola'); await p.waitForTimeout(+(process.argv[3] || 7000));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  // mjerenje: razmaci među sličicama + ima li na sredini zaslona teksta
  await p.evaluate(() => {
    window.__rec = null;
    const sc = [...document.querySelectorAll('div')].find((d) => /auto|scroll/.test(getComputedStyle(d).overflowX) && d.scrollWidth > 1500 && d.getBoundingClientRect().height > 250);
    window.__slots = sc ? sc.firstElementChild.children.length : -1;
    // 0 = u kadru je prazna (nesložena) stranica; inače broj stranica u kadru
    const textAt = () => { if (!sc) return 1; let seen = 0; let blank = 0; for (const slot of sc.firstElementChild.children) { const r = slot.getBoundingClientRect(); if (r.right > 30 && r.left < 360) { seen++; if (!slot.childElementCount) blank++; } } return blank ? 0 : seen; };
    let last = performance.now();
    const loop = (now) => { if (window.__rec) { window.__rec.dt.push(Math.round(now - last)); window.__rec.text.push(textAt()); } last = now; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
  const start = () => p.evaluate(() => { window.__rec = { dt: [], text: [] }; });
  const stop = async (label) => { const r = await p.evaluate(() => { const r = window.__rec; window.__rec = null; return r; }); const long = r.dt.filter((d) => d > 34); const blank = r.text.filter((n) => n === 0).length; const worst = Math.max(...r.dt); const blankMs = r.dt.reduce((s, d, i) => s + (r.text[i] === 0 ? d : 0), 0); console.log(`${label}: sličica ${r.dt.length}, dugih (>34 ms) ${long.length} [${long.slice(0, 12).join(', ')}], najdulja ${worst} ms, bez teksta na ekranu ${blank} sličica (${blankMs} ms)`); return r; };
  const tabPt = (name) => p.evaluate((name) => { const e = [...document.querySelectorAll('[role=button]')].filter((e) => (e.getAttribute('aria-label') || e.innerText).trim() === name && e.checkVisibility({ visibilityProperty: true })).map((e) => e.getBoundingClientRect()).filter((r) => r.top < 330 && r.left >= 0 && r.right <= 390)[0]; return e ? [e.left + e.width / 2, e.top + e.height / 2] : null; }, name);
  const swipe = async (dir, ms = 180) => { const y = 480; const x0 = dir > 0 ? 320 : 70; const steps = 10; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] }); for (let k = 1; k <= steps; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 - dir * 25 * k, y }] }); await p.waitForTimeout(ms / steps); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  const title = () => p.evaluate(() => { const e = [...document.querySelectorAll('div[dir=auto]')].filter((d) => getComputedStyle(d).fontSize === '34px').map((d) => [d.innerText, d.getBoundingClientRect().left]).filter(([, l]) => l >= 0 && l < 380)[0]; return e ? e[0] : null; });
  console.log('usporenje procesora ×' + THROTTLE, '| početna:', await title(), '| stranica u listaču:', await p.evaluate(() => window.__slots), '| složeno:', await p.evaluate(() => { const sc = [...document.querySelectorAll('div')].find((d) => /auto|scroll/.test(getComputedStyle(d).overflowX) && d.scrollWidth > 1500 && d.getBoundingClientRect().height > 250); return [...sc.firstElementChild.children].map((c) => (c.childElementCount ? 1 : 0)).join(''); }));
  // A) dodir na susjednu karticu odmah nakon otvaranja
  let pt = await tabPt('Vidno'); await start(); await p.touchscreen.tap(pt[0], pt[1]); await p.waitForTimeout(1100); await stop('A) dodir: Kako kušati → Vidno'); console.log('   sada:', await title());
  // B) povlačenje prstom na sljedeću ODMAH (200 ms nakon dolaska)
  await p.waitForTimeout(200); await start(); await swipe(1); await p.waitForTimeout(1100); await stop('B) povlačenje: Vidno → Mirisno (odmah)'); console.log('   sada:', await title());
  await p.waitForTimeout(150); await start(); await swipe(1); await p.waitForTimeout(1100); await stop('C) povlačenje: Mirisno → Okusno (odmah)'); console.log('   sada:', await title());
  // D) dodir na udaljenu karticu
  pt = await tabPt('Kako kušati'); if (pt) { await start(); await p.touchscreen.tap(pt[0], pt[1]); await p.waitForTimeout(1200); await stop('D) dodir: Okusno → Kako kušati (3 koraka)'); console.log('   sada:', await title()); }
  await p.waitForTimeout(2500);
  await start(); await swipe(1); await p.waitForTimeout(1100); await stop('E) povlačenje nakon mirovanja: → Vidno'); console.log('   sada:', await title());
  await start(); await swipe(-1); await p.waitForTimeout(1100); await stop('F) povlačenje natrag'); console.log('   sada:', await title());
  // G) okomito skrolanje
  await start(); for (let k = 0; k < 12; k++) { await p.mouse.wheel(0, 90); await p.waitForTimeout(40); } await p.waitForTimeout(500); await stop('G) okomito skrolanje');
  console.log('errors', errs); await b.close();
})();
