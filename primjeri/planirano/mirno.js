// node mirno.js – „manje pokreta”: ništa se ne kreće samo, a sve radnje odmah pokažu kraj
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', locale: 'hr-HR' }); let zlo = 0;
  const radi = async (sc) => {
    const p = await ctx.newPage(), g = []; p.on('pageerror', (e) => g.push('GREŠKA ' + e.message.slice(0, 160)));
    await p.goto('http://localhost:8799/#' + sc); await p.waitForFunction(() => window.__plan, null, { timeout: 15000 }); await p.waitForTimeout(700);
    const a = await p.screenshot(); await p.waitForTimeout(700); const c = await p.screenshot(); const isto = Buffer.compare(a, c) === 0; if (!isto) g.push('NIJE MIRNO');
    await p.evaluate(() => __plan.otvori('k3')); await p.waitForTimeout(160); const d = await p.screenshot(); await p.waitForTimeout(700); const e = await p.screenshot(); if (Buffer.compare(d, e)) g.push('OTVARANJE JOŠ TRAJE');
    await p.evaluate(() => { __plan.zatvori(); __plan.spremi(VINO[__plan.M.ladica[0]], 'k2'); }); await p.waitForTimeout(900); const n = await p.evaluate(() => [__plan.M.kat[1].vina.length, document.getElementById('zrak').childElementCount]); if (n[0] !== 3 || n[1]) g.push('SPREMANJE ' + n);
    if (g.length) zlo++; console.log(sc, g.length ? g.join(' · ') : 'mirno'); await p.close();
  };
  for (const L of [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10]]) await Promise.all(L.map(radi));
  console.log(zlo ? 'NE VALJA ' + zlo : 'SVE U REDU'); await b.close();
})();
