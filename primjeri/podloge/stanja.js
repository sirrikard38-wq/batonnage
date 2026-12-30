// Stanja analize u svakom primjeru: node stanja.js <mapa> <š> <v> <podloge> <stanja> [slova %] [vino]
const { chromium } = require('playwright'); const fs = require('fs');
const [, , OUT = 't', W = 390, H = 844, KOJE = '1,2,3,4,5,6,7,8,9,10', STANJA = 'vrh,arome,kraj,svoj,ocjena', SLOVA = '', VINO = ''] = process.argv;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(); const g = [];
  const radi = async (stanje) => {
    const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'hr-HR' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => g.push(stanje + ': ' + e.message.slice(0, 200)));
    await p.goto('http://localhost:8798/'); await p.waitForFunction(() => window.__podloge, null, { timeout: 20000 }); await p.waitForTimeout(3600);
    if (SLOVA) { await p.evaluate((x) => window.__bat.useApp.setState({ textScale: +x }), SLOVA); await p.waitForTimeout(700); }
    if (VINO) { await p.evaluate((v) => window.__podloge.vino(v), VINO); await p.waitForTimeout(900); }
    const kut = async (ime) => { await p.evaluate((ime) => { const e = [...document.querySelectorAll('#root [aria-label]')].filter((x) => x.getAttribute('aria-label') === ime && x.getClientRects().length && !x.closest('[inert]')); e[0]?.click(); }, ime); await p.waitForTimeout(1500); };
    const lista = (f) => p.evaluate((f) => { const vid = (e) => e.getClientRects().length && !e.closest('[inert]') && e.getBoundingClientRect().left >= -5 && e.getBoundingClientRect().left < innerWidth; const e = [...document.querySelectorAll('#root [data-item]')].filter(vid)[0]; let q = e; for (; q; q = q.parentElement) { const o = getComputedStyle(q).overflowY; if ((o === 'auto' || o === 'scroll') && q.scrollHeight > q.clientHeight + 1) break; } Element.prototype.scrollTo.call(q, { top: f === 'vrh' ? 0 : f === 'kraj' ? 99999 : q.scrollTop + (+f), behavior: 'instant' }); }, f);
    if (stanje === 'vrh') await lista('vrh');
    if (stanje === 'arome') { await kut('Mirisno'); await lista('420'); }
    if (stanje === 'kraj') { await kut('Zaključno'); await lista('kraj'); }
    if (stanje === 'svoj') { await p.evaluate(() => { const e = [...document.querySelectorAll('#root [role=button]')].filter((x) => /Dodaj|Upiši|svoj/i.test(x.textContent) && x.getClientRects().length && !x.closest('[inert]')); window.__svoj = e.map((x) => x.textContent); }); console.log('gumbi za vlastiti odgovor:', JSON.stringify(await p.evaluate(() => window.__svoj))); await kut('Mirisno'); await p.evaluate(() => { const e = [...document.querySelectorAll('#root [role=button]')].filter((x) => /^\+/.test(x.textContent.trim()) && x.getClientRects().length && !x.closest('[inert]') && x.getBoundingClientRect().left > 0 && x.getBoundingClientRect().right < innerWidth + 1 && x.getBoundingClientRect().top > 0)[0]; e?.scrollIntoView({ block: 'center' }); e?.click(); }); await p.waitForTimeout(700); }
    if (stanje === 'ocjena') { await p.evaluate(() => { const A = window.__bat.useApp, r = window.__bat.DEMO_REVIEWS.find((x) => x.wineId === 'demo-plavac'); A.getState().setDraft({ values: r.values, year: '2019', alcohol: '14,5', price: 'p2', priceExact: '15' }); }); await p.waitForTimeout(700); await lista('vrh'); await p.waitForTimeout(300); await p.evaluate(() => { const e = [...document.querySelectorAll('#root [role=button]')].filter((x) => /^Spremi analizu$/.test(x.textContent.trim()) && x.getClientRects().length && !x.closest('[inert]'))[0]; e?.click(); }); await p.waitForTimeout(900); }
    await p.waitForTimeout(500);
    for (const k of KOJE.split(',')) { await p.evaluate((i) => window.__podloge.stavi(i), +k); await p.waitForTimeout(650); await p.screenshot({ path: `${OUT}/${stanje}-${String(k).padStart(2, '0')}.png` }); }
    await ctx.close();
  };
  const s = STANJA.split(','); for (let i = 0; i < s.length; i += 3) await Promise.all(s.slice(i, i + 3).map((x) => radi(x).catch((e) => g.push(x + ' STALO: ' + e.message.slice(0, 200)))));
  console.log('greške:', JSON.stringify(g)); await b.close();
})();
