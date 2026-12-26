// Svih devet mjesta s ikonom 10 i 20: slikaj.js <mapa> <širina> <visina> [tema: prozirna|puna] [mjesta 0,1,…] [mjerilo]
const { chromium } = require('playwright');
const fs = require('fs');
const [, , M = 'sl', W = '390', H = '763', TEMA = 'prozirna', KOJA = '', MJ = '2', SLOVA = ''] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.mkdirSync(M, { recursive: true });
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +MJ, hasTouch: true, isMobile: true, locale: 'hr-HR' })).newPage();
  p.on('pageerror', (e) => console.log('GREŠKA', e.message.slice(0, 220)));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_|net::/.test(m.text())) console.log('konzola', m.text().slice(0, 200)); });
  await p.goto('http://localhost:8797/'); await p.waitForFunction(() => window.__ikone && document.querySelector('#st.tu'), null, { timeout: 25000 });
  await p.evaluate(([puna, sl]) => window.__bat.useApp.setState({ traziPlain: !puna, ...(sl ? { textScale: +sl } : {}) }), [TEMA === 'puna', SLOVA]);
  await wait(1200);
  const imena = await p.evaluate(() => window.__ikone.MJESTA.map((m) => m[0]));
  for (let i = 0; i < imena.length; i++) {
    if (KOJA && !KOJA.split(',').includes(String(i))) continue;
    const g = p.locator('.st-ime').nth(i);
    await g.evaluate((e) => e.scrollIntoView({ block: 'nearest', inline: 'center' })); await wait(150);
    const r = await g.boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
    await p.waitForFunction(() => { const z = window.__zz || (window.__zz = { t: performance.now(), m: '' }); const e = [...document.querySelectorAll('#root [data-brisi]')].filter((x) => x.getClientRects().length && !x.closest('[inert]')).map((x) => { const q = x.getBoundingClientRect(); return Math.round(q.top / 3) + ',' + Math.round(q.left / 3); }).join() + location.pathname; if (e !== z.m) { z.m = e; z.t = performance.now(); } if (performance.now() - z.t > 1300) { window.__zz = null; return true; } return false; }, null, { timeout: 12000, polling: 60 }).catch(() => console.log('ne miruje', imena[i]));
    for (const k of [10, 20]) {
      const q = await p.locator('.st-izbor button').nth(k === 10 ? 0 : 1).boundingBox(); await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); await wait(480);
      await p.screenshot({ path: `${M}/${i}-${k}.png` });
    }
    console.log(i, imena[i], '|', await p.evaluate(() => [...document.querySelectorAll('#root [data-brisi="20"]')].filter((x) => x.getClientRects().length && !x.closest('[inert]')).map((x) => { const q = x.getBoundingClientRect(), g = x.closest('[role=button]'); return (g ? g.getAttribute('aria-label') : '?') + ' @' + Math.round(q.left) + ',' + Math.round(q.top) + ' ' + Math.round(q.width); }).filter((s) => +s.split(',').pop().split(' ')[0] > -20 && +s.split(',').pop().split(' ')[0] < 700).join('; ')));
  }
  await b.close();
})();
