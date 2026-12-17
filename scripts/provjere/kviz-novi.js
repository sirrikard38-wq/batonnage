// Kviz po novom rasporedu (datum pomaknut unaprijed): pet pitanja se prikaže, odgovori rade, objašnjenje se pokaže
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const when of ['2026-12-18T11:30:00', '2026-12-18T12:30:00', '2026-12-20T15:00:00', '2027-03-03T18:00:00']) {
    const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.clock.install({ time: new Date(when) });
    await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
    await p.goto('http://localhost:8766/batonnage/kviz'); await p.clock.runFor(7000); await p.waitForTimeout(800);
    const seen = [];
    for (let k = 0; k < 5; k++) {
      const q = await p.evaluate(() => { const h = [...document.querySelectorAll('div[dir=auto]')].filter((d) => /DM Serif/.test(getComputedStyle(d).fontFamily) && d.getBoundingClientRect().top > 90 && d.getBoundingClientRect().top < 330 && d.checkVisibility({ visibilityProperty: true })).map((d) => d.innerText)[0]; const opts = [...document.querySelectorAll('[role=button]')].filter((e) => e.getBoundingClientRect().height >= 44 && e.getBoundingClientRect().top > 150 && e.getBoundingClientRect().width > 300 && !/Sljedeće|Gotovo/.test(e.innerText)).map((e) => ({ t: e.innerText.trim(), y: e.getBoundingClientRect().top + 20 })); return { h, opts }; });
      seen.push((q.h || '?') + ' [' + q.opts.map((o) => o.t).join(' | ') + ']');
      if (!q.opts.length) break;
      await p.mouse.click(195, q.opts[0].y); await p.clock.runFor(900); await p.waitForTimeout(200);
      const next = p.getByRole('button', { name: /Sljedeće pitanje|Gotovo/ }).last();
      if (await next.count()) { const r = await next.boundingBox(); await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2); await p.clock.runFor(900); await p.waitForTimeout(200); }
    }
    console.log('\n' + when); seen.forEach((s) => console.log('  ' + s.slice(0, 230)));
    const st = await p.evaluate(() => { const q = window.__bat.useApp.getState().quiz; return { day: q.day, answered: q.answers.filter((x) => x !== undefined && x !== null).length, score: q.score, lastDone: q.lastDone }; });
    console.log('  stanje:', JSON.stringify(st), 'errors', errs);
    await ctx.close();
  }
  await b.close();
})();
