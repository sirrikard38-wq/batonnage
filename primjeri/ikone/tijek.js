// Tijek visina oko obrisanog bloka: tijek.js <mjesto> <gumb> [10|20]
const { chromium } = require('playwright');
const [, , I, SEL, K = '10', DVA = ''] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 763 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'hr-HR' })).newPage();
  p.on('pageerror', (e) => console.log('GREŠKA', e.message.slice(0, 220)));
  await p.goto('http://localhost:8797/'); await p.waitForFunction(() => window.__ikone && document.querySelector('#st.tu'), null, { timeout: 25000 }); await wait(700);
  await p.evaluate((k) => window.__ikone.stavi(+k), K); await p.evaluate((n) => window.__ikone.idi(+n), I); await wait(2600);
  const naci = (q) => p.evaluate((x) => { const e = [...document.querySelectorAll('#root ' + x)].find((y) => y.getClientRects().length && !y.closest('[inert]')); if (!e) return null; const c = e.getBoundingClientRect(); return [c.left + c.width / 2, c.top + c.height / 2, e.getAttribute('aria-label')]; }, q);
  let r = await naci(SEL); console.log('gumb', r);
  await p.evaluate((x) => {
    const g = [...document.querySelectorAll('#root ' + x)].find((y) => y.getClientRects().length && !y.closest('[inert]'));
    let s = g; while (s && !(/(auto|scroll)/.test(getComputedStyle(s).overflowY) && s.scrollHeight > s.clientHeight + 1)) s = s.parentElement;
    const z = s.firstElementChild; const lanac = []; for (let e = g; e && e !== s; e = e.parentElement) lanac.push(e);
    const o = (window.__t = []); const t0 = performance.now();
    window.__lanac = lanac.map((e) => e.offsetHeight + (e.nextElementSibling ? ' ↓' + Math.round(e.nextElementSibling.getBoundingClientRect().top) : '') + ' gap=' + getComputedStyle(e).rowGap);
    const prati = lanac.map((e) => e.nextElementSibling).filter(Boolean);
    const f = () => { o.push([Math.round(performance.now() - t0), s.scrollHeight, z.offsetHeight, ...prati.map((e) => (e.isConnected ? Math.round(e.getBoundingClientRect().top) : -1))].join(' ')); if (performance.now() - t0 < 2300) requestAnimationFrame(f); };
    f();
  }, SEL);
  await p.touchscreen.tap(r[0], r[1]);
  if (DVA) { await wait(+DVA); r = await naci('[aria-label^="Sigurno"]'); console.log('potvrda', r); await p.screenshot({ path: 's1/potvrda.png' }); if (r) await p.touchscreen.tap(r[0], r[1]); }
  await wait(2500);
  const o = await p.evaluate(() => [window.__lanac, window.__t]); console.log(o[0].join('\n'));
  let z = ''; for (const x of o[1]) { const m = x.split(' ').slice(1).join(' '); if (m !== z) console.log(x); z = m; }
  await p.screenshot({ path: 's1/tijek.png' });
  await b.close();
})();
