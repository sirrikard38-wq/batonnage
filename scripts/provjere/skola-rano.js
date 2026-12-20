// Sommelierska akademija (bivša „Škola vina”) odmah nakon otvaranja iz Podruma: brzo listanje i dodir na udaljenu
// kategoriju – ima li praznih stranica
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  const cdp = await ctx.newCDPSession(p);
  await p.goto('http://localhost:8766/batonnage/podrum'); await p.waitForTimeout(6500);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.evaluate(() => {
    window.__rec = null; let last = performance.now();
    const state = () => { const sc = [...document.querySelectorAll('div')].find((d) => /auto|scroll/.test(getComputedStyle(d).overflowX) && d.scrollWidth > 1500 && d.getBoundingClientRect().height > 250 && !d.closest('[inert]')); if (!sc) return -1; let blank = 0; for (const slot of sc.firstElementChild.children) { const r = slot.getBoundingClientRect(); if (r.right > 30 && r.left < 360 && !slot.childElementCount) blank++; } return blank; };
    const loop = (now) => { if (window.__rec) { window.__rec.dt.push(Math.round(now - last)); window.__rec.blank.push(state()); } last = now; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
  const start = () => p.evaluate(() => { window.__rec = { dt: [], blank: [] }; });
  const stop = async (label) => { const r = await p.evaluate(() => { const r = window.__rec; window.__rec = null; return r; }); const blankMs = r.dt.reduce((s, d, i) => s + (r.blank[i] > 0 ? d : 0), 0); const long = r.dt.filter((d) => d > 34); console.log(`${label}: sličica ${r.dt.length}, dugih ${long.length} [${long.slice(0, 10).join(', ')}], prazna stranica u kadru ${blankMs} ms`); };
  const swipe = async (dir, ms = 160) => { const y = 480; const x0 = dir > 0 ? 320 : 70; const steps = 10; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] }); for (let k = 1; k <= steps; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 - dir * 25 * k, y }] }); await p.waitForTimeout(ms / steps); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  const title = () => p.evaluate(() => { const e = [...document.querySelectorAll('div[dir=auto]')].filter((d) => getComputedStyle(d).fontSize === '34px' && !d.closest('[inert]')).map((d) => [d.innerText, d.getBoundingClientRect().left]).filter(([, l]) => l >= 0 && l < 380)[0]; return e ? e[0] : null; });
  // (Škola se sada zove „Sommelierska akademija”; podsjetnik na kviz ispod nje kaže „…iz Sommelierske akademije”,
  // pa se traži točan naziv, ne samo „akademij”)
  const sk = await p.evaluate(() => { const e = [...document.querySelectorAll('[role=button]')].find((e) => /Sommelierska akademija/.test(e.innerText) && e.checkVisibility({ visibilityProperty: true })); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  if (!sk) throw new Error('nema gumba „Sommelierska akademija” u Podrumu');
  await start(); await p.touchscreen.tap(sk[0], sk[1]); await p.waitForTimeout(650); await stop('otvaranje Akademije (0,65 s)');
  // odmah, tri brza listanja zaredom
  await start(); await swipe(1); await p.waitForTimeout(450); await swipe(1); await p.waitForTimeout(450); await swipe(1); await p.waitForTimeout(900); await stop('tri brza listanja odmah nakon otvaranja'); console.log('   sada:', await title());
  // dodir na udaljenu kategoriju (prva)
  const pt = await p.evaluate(() => { const es = [...document.querySelectorAll('[role=button]')].filter((e) => !e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().height === 34).map((e) => [e.innerText.trim(), e.getBoundingClientRect()]).filter(([, r]) => r.left >= 0 && r.right <= 390); const e = es[0]; return e ? [e[0], e[1].left + e[1].width / 2, e[1].top + e[1].height / 2] : null; });
  console.log('   dodir na naziv:', pt && pt[0]);
  await start(); await p.touchscreen.tap(pt[1], pt[2]); await p.waitForTimeout(1200); await stop('dodir na udaljeniju kategoriju'); console.log('   sada:', await title());
  console.log('errors', errs); await b.close();
})();
