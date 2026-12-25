// Prst na iPhoneu, primjer u okviru (iframe): povlačenje klizača za svaku stvar; koliko palac kasni za prstom i miče li se aplikacija
const { chromium } = require('playwright');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , SPORO = '1', STO = '', URL = 'http://localhost:8796/', SLIKA = ''] = process.argv;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 763 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'hr-HR', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' });
  const p = await ctx.newPage();
  await p.goto(URL); await wait(9000);
  const f = p.frames().find((x) => x.url().includes('8795')) || p.mainFrame();
  const off = f === p.mainFrame() ? 0 : 52;
  const c = await ctx.newCDPSession(p);
  const dod = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + off }] });
  if (SLIKA) await p.screenshot({ path: SLIKA + '-0.png' });
  if (+SPORO > 1) { try { const s = await ctx.newCDPSession(f); await s.send('Emulation.setCPUThrottlingRate', { rate: +SPORO }); } catch { await c.send('Emulation.setCPUThrottlingRate', { rate: +SPORO }); } }
  const imena = await f.evaluate(() => [...document.querySelectorAll('.st-ime')].map((e) => e.textContent));
  for (const ime of imena.filter((x) => x !== 'Moji izgledi' && (!STO || STO.split(',').includes(x)))) {
    await f.evaluate((t) => { [...document.querySelectorAll('.st-ime')].find((e) => e.textContent === t).click(); }, ime); await wait(700);
    const r = await f.evaluate(() => { const q = document.querySelector('.st-kliz').getBoundingClientRect(); return { x: q.left, y: q.top + q.height / 2, w: q.width }; });
    await f.evaluate(() => {
      const M = (window.__m = { f: [], kas: [], put: location.pathname, sel: '' }); let z = performance.now(); let px = null;
      const kl = document.querySelector('.st-kliz'); const pr = document.querySelector('.st-prst');
      window.__pm = (e) => { px = e.touches ? e.touches[0]?.clientX ?? px : e.clientX; }; kl.addEventListener('touchmove', window.__pm, { passive: true });
      const g = (t) => { M.f.push(t - z); z = t; if (px !== null) { const q = pr.getBoundingClientRect(); M.n = (M.n || 0) + 1; if (M.n > 14) M.kas.push(Math.abs(q.left + q.width / 2 - px)); } if (window.__m === M) requestAnimationFrame(g); }; requestAnimationFrame(g);
    });
    const n = 50; const t0 = Date.now();
    await dod('touchStart', r.x + r.w * 0.12, r.y);
    for (let i = 1; i <= n; i++) { const u = 0.12 + 0.76 * (0.5 - 0.5 * Math.cos((Math.PI * i) / n)); await dod('touchMove', r.x + r.w * u, r.y + Math.sin(i / 5) * 3); const cilj = t0 + i * 24; await wait(Math.max(0, cilj - Date.now())); }
    await dod('touchEnd'); const t1 = Date.now() - t0;
    const m = await f.evaluate(() => { const M = window.__m; window.__m = null; document.querySelector('.st-kliz').removeEventListener('touchmove', window.__pm); const s = M.f.slice(2).sort((a, b) => a - b); return { n: s.length, max: Math.round(s[s.length - 1]), p90: Math.round(s[Math.floor(s.length * 0.9)]), kasmin: Math.round(Math.min(...M.kas)), niz: M.kas.filter((_, i) => i % 9 === 0).map((v) => Math.round(v)).join(' '), kas: Math.round(Math.max(...M.kas)), put: location.pathname }; });
    console.log(ime.padEnd(20), `sličica ${String(m.n).padStart(3)} u ${t1} ms, 90 % ispod ${String(m.p90).padStart(3)} ms, najduža ${String(m.max).padStart(4)} ms, palac od prsta ${m.kasmin}–${m.kas} px (${m.niz}), zaslon ${m.put}`);
    await wait(500);
  }
  if (SLIKA) await p.screenshot({ path: SLIKA + '-1.png' });
  await b.close();
})();
