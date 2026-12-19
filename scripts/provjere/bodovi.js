// Oblačić s tjednim bodovima (zvjezdica u kutu Podruma): mora biti iznad svega ostalog i čitljiv
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  await p.goto('http://localhost:8766/batonnage/podrum'); await p.waitForTimeout(6500);
  const star = await p.evaluate(() => { const e = [...document.querySelectorAll('[role=button]')].find((x) => /^(Tvoji trenutno skupljeni bodovi|Your points)/i.test(x.getAttribute('aria-label') || '') && x.checkVisibility()); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, e.getAttribute('aria-label')]; });
  console.log('zvjezdica:', JSON.stringify(star));
  await p.touchscreen.tap(star[0], star[1]); await p.waitForTimeout(600);
  const res = await p.evaluate(() => {
    const pop = [...document.querySelectorAll('[role=alert]')].find((e) => e.checkVisibility());
    if (!pop) return { pop: false };
    const r = pop.getBoundingClientRect();
    const pts = [[0.2, 0.25], [0.5, 0.5], [0.8, 0.75], [0.5, 0.85]].map(([fx, fy]) => { const x = r.left + r.width * fx, y = r.top + r.height * fy; const e = document.elementFromPoint(x, y); return pop.contains(e) ? 'oblačić' : (e.closest('[role=button]')?.getAttribute('aria-label') || e.tagName + ':' + (e.innerText || '').slice(0, 20)); });
    const txt = [...pop.querySelectorAll('div[dir=auto]')].map((t) => ({ t: t.innerText.slice(0, 30), shadow: getComputedStyle(t).textShadow.slice(0, 40) }));
    return { pop: true, box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], vrh: pts, txt };
  });
  console.log(JSON.stringify(res, null, 1));
  await p.screenshot({ path: '/tmp/claude-0/s/678813038723/scratchpad/bodovi.png', clip: { x: 120, y: 30, width: 270, height: 240 } });
  const onTop = res.pop && res.vrh.every((x) => x === 'oblačić');
  console.log(onTop ? 'OK   oblačić je iznad svega' : 'FAIL oblačić je prekriven', '| errors', errs); await b.close();
})();
