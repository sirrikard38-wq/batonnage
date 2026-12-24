// Odbrojavanje uz „Vrati”: slika svakih 60 ms oko promjene 10 → 9 s; i jedna sama započeta analiza
const { chromium } = require('playwright');
const { B, wait } = require('./zajed.js');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
  p.on('pageerror', (e) => console.log('GREŠKA', e.message.slice(0, 300)));
  await p.addInitScript(() => { const r = Math.random; window.__slucaj = null; Math.random = () => (window.__slucaj === null ? r() : window.__slucaj); });
  await p.goto(B); await wait(7500);
  const kanta = () => p.evaluate(() => { const e = [...document.querySelectorAll('#root [aria-label]')].filter((x) => /^Obriši započetu/.test(x.getAttribute('aria-label')) && x.getClientRects().length)[0]; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  let k = await kanta();
  await p.evaluate(() => { window.__slucaj = 0.9; }); await p.touchscreen.tap(k[0], k[1]); await wait(30); await p.evaluate(() => { window.__slucaj = null; });
  const t0 = Date.now(); const clip = { x: 20, y: 580, width: 175, height: 85 };
  for (let i = 0; i < 12; i++) { await p.screenshot({ path: `od-${i}.png`, clip }); }
  console.log('12 slika u', Date.now() - t0, 'ms');
  await wait(9800);
  k = await kanta(); await p.touchscreen.tap(k[0], k[1]); await wait(11500);
  await p.screenshot({ path: 'od-sama.png' });
  k = await kanta(); await p.touchscreen.tap(k[0], k[1]); await wait(1500);
  await p.screenshot({ path: 'od-sama2.png' });
  await wait(10500); await p.screenshot({ path: 'od-prazno.png' });
  await b.close();
})();
