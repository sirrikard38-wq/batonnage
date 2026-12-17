// Škola: što troši procesor tijekom prijelaza među kategorijama (profil) + prazne stranice
const { chromium, devices } = require('playwright');
const THROTTLE = +(process.argv[2] || 4);
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const p = await ctx.newPage();
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  const cdp = await ctx.newCDPSession(p);
  await p.goto('http://localhost:8766/batonnage/skola'); await p.waitForTimeout(7000);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  const prof = async (label, f) => {
    await cdp.send('Profiler.start'); const t0 = Date.now(); await f(); const { profile } = await cdp.send('Profiler.stop'); const wall = Date.now() - t0;
    const self = new Map(); const byId = new Map(profile.nodes.map((n) => [n.id, n])); const dts = profile.timeDeltas; let total = 0;
    profile.samples.forEach((id, i) => { const n = byId.get(id); const k = n.callFrame.functionName || '(anon)'; const key = k + ' ' + (n.callFrame.url.split('/').pop() || '').slice(0, 24) + ':' + n.callFrame.lineNumber; self.set(key, (self.get(key) || 0) + dts[i] / 1000); total += dts[i] / 1000; });
    const idle = [...self].filter(([k]) => /^\(idle\)|^\(program\)/.test(k)).reduce((s, [, v]) => s + v, 0);
    console.log(`\n== ${label}: ${wall} ms, JS zauzet ${Math.round(total - idle)} ms (throttle ×${THROTTLE} nije uračunat u profil)`);
    [...self].filter(([k]) => !/^\(idle\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 16).forEach(([k, v]) => console.log('  ' + v.toFixed(1).padStart(7) + ' ms  ' + k));
  };
  const tabPt = (name) => p.evaluate((name) => { const e = [...document.querySelectorAll('[role=button]')].filter((e) => (e.getAttribute('aria-label') || e.innerText).trim() === name && e.checkVisibility({ visibilityProperty: true })).map((e) => e.getBoundingClientRect()).filter((r) => r.top < 330 && r.left >= 0 && r.right <= 390)[0]; return e ? [e.left + e.width / 2, e.top + e.height / 2] : null; }, name);
  const swipe = async (dir, ms = 180) => { const y = 480; const x0 = dir > 0 ? 320 : 70; const steps = 10; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] }); for (let k = 1; k <= steps; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 - dir * 25 * k, y }] }); await p.waitForTimeout(ms / steps); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  await prof('mirovanje 1 s', async () => { await p.waitForTimeout(1000); });
  const pt = await tabPt('Vidno');
  await prof('dodir na Vidno (1 s)', async () => { await p.touchscreen.tap(pt[0], pt[1]); await p.waitForTimeout(1000); });
  await prof('povlačenje na Mirisno (1 s)', async () => { await swipe(1); await p.waitForTimeout(1000); });
  await b.close();
})();
