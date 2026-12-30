const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'hr-HR' });
  const p = await ctx.newPage(); await p.addInitScript(() => { sessionStorage.setItem('bt-skip-intro', '1'); });
  await p.goto('http://localhost:8783/batonnage/podrum'); await p.waitForTimeout(6500);
  await p.evaluate(() => window.__bat.useApp.setState({ hints: false })); await p.screenshot({ path: 'slike/podrum1.png' });
  await p.evaluate(() => { const s = [...document.querySelectorAll('#root div')].filter((e) => { const o = getComputedStyle(e).overflowY; return (o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight + 40 && !e.closest('[inert]') && e.getBoundingClientRect().left > -5 && e.getBoundingClientRect().left < 380 && e.clientWidth > 300; }).pop(); s && Element.prototype.scrollTo.call(s, { top: 620, behavior: 'instant' }); }); await p.waitForTimeout(900); await p.screenshot({ path: 'slike/podrum2.png' });
  console.log(JSON.stringify(await p.evaluate(() => window.__bat.DEMO_WINES.map((w) => [w.name, w.producer, w.region, w.type, w.year || '']))));
  await b.close();
})();
