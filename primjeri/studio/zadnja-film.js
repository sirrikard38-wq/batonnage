const { chromium } = require('playwright');
const { wait } = require('./zajed.js');
const fs = require('fs');
(async () => {
  fs.mkdirSync('zf', { recursive: true });
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1.5 })).newPage();
  p.on('pageerror', (e) => console.log('GREŠKA', e.message.slice(0, 300)));
  await p.goto(process.argv[2] || 'http://localhost:8795/'); await wait(7500);
  await p.evaluate(() => { window.__bat.useApp.setState({ drafts: [] }); if (window.__studio) window.__studio.postavi({ plut: 0 }); });
  await wait(2000);
  const k = await p.evaluate(() => { const e = [...document.querySelectorAll('#root [aria-label]')].filter((x) => /^Obriši započetu/.test(x.getAttribute('aria-label')) && x.getClientRects().length)[0]; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await p.touchscreen.tap(k[0], k[1]);
  // čekaj početak klizanja
  await p.evaluate(() => new Promise((ok) => { const e = document.querySelector('[data-glide="2"]'); const kor = () => (e.getAnimations().length ? ok() : setTimeout(kor, 4)); kor(); }));
  // zaustavi animaciju i pomiči je rukom, da se vidi svaka faza
  const n = 8;
  for (let i = 0; i < n; i++) { await p.evaluate((q) => { document.querySelectorAll('[data-glide]').forEach((e) => e.getAnimations().forEach((a) => { a.pause(); a.currentTime = q * 760; })); }, i / (n - 1) * 0.999); await p.screenshot({ path: `zf/${i}.png`, clip: { x: 95, y: 60, width: 200, height: 540 } }); }
  await p.evaluate(() => document.querySelectorAll('[data-glide]').forEach((e) => e.getAnimations().forEach((a) => a.finish()))); await wait(60);
  await p.screenshot({ path: 'zf/kraj.png', clip: { x: 95, y: 60, width: 200, height: 540 } });
  await b.close();
})();
