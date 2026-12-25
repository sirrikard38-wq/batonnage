// Slike primjera u okviru kao u aplikaciji Claude: node okvir/izgled.js – 390×763 i 320×568, početak / Zaobljenost / Moji izgledi / skupljeno
const { chromium } = require('playwright'); const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => { const b = await chromium.launch(); const red = [[390, 763], [320, 620]];
  await Promise.all(red.map(async ([W, H]) => { const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'hr-HR' })).newPage();
    await p.goto('http://localhost:8796/'); await wait(8500); const f = p.frames().find((x) => x.url().includes('8795')); const s = (n) => p.screenshot({ path: `okvir/izg-${W}-${n}.png` });
    const ime = async (t) => { await f.evaluate((t) => { const e = [...document.querySelectorAll('.st-ime')].find((e) => e.textContent === t); e.scrollIntoView({ inline: 'center' }); e.click(); }, t); await wait(700); };
    await s(0); await ime('Zaobljenost'); await f.evaluate(() => window.__studio.postavi({ zaob: 95 })); await wait(1100); await s(1);
    await ime('Moji izgledi'); await f.evaluate(() => [...document.querySelectorAll('#st button')].find((e) => /Spremi/.test(e.getAttribute('aria-label') || e.textContent)).click()); await wait(900); await s(2);
    await f.evaluate(() => [...document.querySelectorAll('#st button')].find((e) => /Sakrij/.test(e.getAttribute('aria-label') || '')).click()); await wait(1700); await s(3); }));
  await b.close(); })();
