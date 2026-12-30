const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), p = await ctx.newPage();
  await p.goto('http://localhost:8799/#8'); await p.waitForFunction(() => window.__plan); await p.waitForTimeout(700);
  const st = () => p.evaluate(() => ({ otv: window.__plan.A.otv, vino: window.__plan.A.vino, bira: window.__plan.A.bira || window.__plan.A.biranje || null, kat: window.__plan.M.kat.map((k) => k.id + ':' + k.vina.join()).join(' '), lad: window.__plan.M.ladica.slice(0, 2).join() }));
  const pod = (x, y) => p.evaluate(([x, y]) => document.elementsFromPoint(x, y).slice(0, 6).map((e) => { let a = e, s = []; while (a && a.id !== 'crtez' && s.length < 5) { s.push(a.tagName + '.' + (a.getAttribute('class') || a.id || '')); a = a.parentElement; } return s.join('<'); }), [x, y]);
  const mj = (id) => p.evaluate((id) => { const A = window.__plan.A, z = document.getElementById('crtez').getBoundingClientRect(), k = A.kat.find((k) => k.id === id), m = k.G; return [z.left + m.x + m.w / 2, z.top + m.y + m.h / 2, k.mj, m.x, m.y, m.w, m.h]; }, id);
  const [x, y] = await mj('k3'); await p.touchscreen.tap(x, y); await p.waitForTimeout(1300); console.log(JSON.stringify(await st()));
  const r = await p.locator('.kat[aria-label^="Za zimu"] .red').nth(1).boundingBox(); console.log('red', JSON.stringify(r)); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(400); console.log(JSON.stringify(await st()));
  await p.locator('#ladica .sloj:not(.odlazi) button:has-text("Premjesti")').first().tap(); await p.waitForTimeout(1300); const m4 = await mj('k4'); console.log('k4', JSON.stringify(m4), JSON.stringify(await st())); console.log((await pod(m4[0], m4[1])).join('\n')); await p.touchscreen.tap(m4[0], m4[1]); await p.waitForTimeout(2400); console.log(JSON.stringify(await st()));
  await b.close();
})();
