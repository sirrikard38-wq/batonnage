const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(2200); await p.touchscreen.tap(195, 400); await p.waitForTimeout(2200);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const drag = async (x0, x1, y, y1 = y) => { await touch('touchStart', x0, y); for (let i = 1; i <= 14; i++) { await touch('touchMove', x0 + (x1 - x0) * i / 14, y + (y1 - y) * i / 14); await p.waitForTimeout(16); } await touch('touchEnd'); await p.waitForTimeout(1100); };
  const info = (x, y) => p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); const chain = []; for (let el = e; el && el !== document.body; el = el.parentElement) { const cs = getComputedStyle(el); if (/auto|scroll/.test(cs.overflowX + cs.overflowY)) chain.push(`${cs.overflowX}/${cs.overflowY} sw${el.scrollWidth}/cw${el.clientWidth} sh${el.scrollHeight}/ch${el.clientHeight} snap:${cs.scrollSnapType} L${Math.round(el.scrollLeft)} T${Math.round(el.scrollTop)}`); } return chain.join(' || '); }, [x, y]);
  console.log('popis (386,620):', await info(386, 450));
  await drag(386, 386, 480, 200); console.log('  nakon okomitog povlačenja:', await info(386, 450));
  await p.evaluate(() => window.__bat.useApp.getState().startReview('demo-plavac')); await p.waitForTimeout(2000);
  console.log('analiza (386,600):', await info(386, 420));
  await drag(386, 150, 420); console.log('  nakon desni rub ulijevo:', await info(300, 420));
  await drag(330, 100, 420); console.log('  nakon povlačenja iz sredine:', await info(300, 420));
  await b.close();
})();
