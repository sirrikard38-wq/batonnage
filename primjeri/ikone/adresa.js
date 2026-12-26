// Isti primjer na drugim adresama (artefakt nije nužno na „/”): adresa.js
const { chromium } = require('playwright'); const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); let lose = 0;
  await Promise.all(['/', '/index.html', '/v/abc-123/', '/v/abc-123/index.html?x=1'].map(async (put, i) => {
    const p = await (await b.newContext({ viewport: { width: 390, height: 763 }, hasTouch: true, isMobile: true, locale: 'hr-HR' })).newPage();
    const err = []; p.on('pageerror', (e) => err.push(String(e).slice(0, 160)));
    await p.goto('http://localhost:8797' + put); await wait(9000);
    const vidi = (q) => p.evaluate((s) => [...document.querySelectorAll('#root ' + s)].filter((x) => x.getClientRects().length && !x.closest('[inert]')).length, q);
    const r = [];
    r.push(await vidi('[aria-label^="Obriši započetu"]'));
    for (const [m, q, t] of [[1, '[aria-label^="×"]', 2500], [5, '[aria-label="Ukloni sliku"]', 3500], [6, '[aria-label="Obriši analizu"]', 4200], [8, '[aria-label="Obriši sve moje podatke"]', 4000], [0, '[aria-label^="Obriši započetu"]', 3000]]) { await p.evaluate((k) => window.__ikone && window.__ikone.idi(k), m); await wait(t); r.push(await vidi(q)); }
    const ok = r.every((x) => x > 0) && !err.length; if (!ok) lose++;
    console.log(ok ? '✓' : '✗', put, JSON.stringify(r), 'adresa sada', await p.evaluate(() => location.pathname + location.search), err.join(' | ')); await p.screenshot({ path: `prekid/adresa-${i}.png` });
  }));
  console.log(lose ? 'NIJE' : 'PROLAZ'); await b.close();
})();
