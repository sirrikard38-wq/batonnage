// Potezi na traci s klizačem ne smiju micati aplikaciju: na svakom zaslonu povuci klizač, nazive i izglede – polako i
// naglo, lijevo i desno – i u svakoj sličici gledaj je li se išta u aplikaciji pomaknulo ili promijenilo mjesto.
//   node odvojeno.js <vrata> [iphone | ''] [zaslon…]
const { chromium } = require('playwright');
const [, , VRATA = '8795', KAO, ...SAMO] = process.argv;
const B = `http://localhost:${VRATA}/`; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tapI = (p, ime) => p.getByRole('button', { name: ime }).first().tap();
const ZASLONI = {
  analiza: ['', null], trazi: ['trazi', null], podrum: ['podrum', null],
  'nova analiza': ['', async (p) => { await tapI(p, /^Nastavi analizu/); await wait(2200); }],
  akademija: ['skola', null], vino: ['vino/demo-plavac', null]
};
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
(async () => {
  const b = await chromium.launch(); let lose = 0;
  const jedan = async (ime) => {
    const [put, prije] = ZASLONI[ime];
    const ctx = await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true, ...(KAO === 'iphone' ? { userAgent: UA } : null) });
    const p = await ctx.newPage(); const gr = [];
    p.on('pageerror', (e) => gr.push('GREŠKA ' + e.message.slice(0, 160)));
    await p.goto(B + put); await wait(7500); if (prije) await prije(p);
    const c = await ctx.newCDPSession(p);
    const dod = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    // svaka sličica: položaj velikih ploha aplikacije (kartice, stranice, nizovi) i što je odabrano
    await p.evaluate(() => {
      const R = document.getElementById('root'); const veliki = () => [...R.querySelectorAll('div')].filter((e) => { const r = e.getBoundingClientRect(); return r.width >= 330 && r.height >= 260; });
      const E = veliki();
      const stanje = () => ({ x: E.map((e) => Math.round(e.getBoundingClientRect().left)), s: E.map((e) => e.scrollLeft), o: [...R.querySelectorAll('[aria-selected="true"]')].map((e) => e.getAttribute('aria-label') || e.textContent).join('|'), put: location.pathname });
      window.__od = { stanje, prvo: stanje(), pomak: 0, gdje: '' };
      const f = () => { const O = window.__od, s = stanje(); s.x.forEach((v, i) => { const d = Math.max(Math.abs(v - O.prvo.x[i]), Math.abs(s.s[i] - O.prvo.s[i])); if (d > O.pomak) { O.pomak = d; } }); if (s.o !== O.prvo.o) O.gdje = O.prvo.o + ' → ' + s.o; if (s.put !== O.prvo.put) O.gdje = O.prvo.put + ' → ' + s.put; requestAnimationFrame(f); }; f();
    });
    const okv = (q) => p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.left, y: r.top + r.height / 2, w: r.width }; }, q);
    const vuci = async (q, od, doo, n, ms) => { const r = await okv(q); await dod('touchStart', r.x + r.w * od, r.y); for (let i = 1; i <= n; i++) { await dod('touchMove', r.x + r.w * (od + (doo - od) * i / n), r.y + Math.sin(i) * 2); await wait(ms); } await dod('touchEnd'); };
    const presuda = async (sto) => { await wait(900); const r = await p.evaluate(() => { const O = window.__od; const q = { pomak: O.pomak, gdje: O.gdje }; O.pomak = 0; O.gdje = ''; O.prvo = O.stanje(); return q; }); const dobro = r.pomak < 2 && !r.gdje; if (!dobro) { lose++; gr.push(`✗ ${sto}: aplikacija se pomaknula ${r.pomak} px ${r.gdje}`); } };
    const ime2 = async (t) => { await p.evaluate((t) => { const g = [...document.querySelectorAll('.st-ime')].find((e) => e.textContent === t); g.scrollIntoView({ inline: 'center' }); g.click(); }, t); await wait(420); };
    let prom = 0;
    for (const [naz, id] of [['Boja', 'boja'], ['Obrub', 'obr'], ['Plutanje', 'plut']]) {
      await ime2(naz); const v0 = await p.evaluate((id) => window.__studio.V[id], id);
      await vuci('.st-kliz', 0.1, 0.9, 24, 16); await presuda(`${naz}: polako udesno`);
      const v1 = await p.evaluate((id) => window.__studio.V[id], id); if (v1 !== v0) prom++;
      await vuci('.st-kliz', 0.9, 0.1, 24, 16); await presuda(`${naz}: polako ulijevo`);
      await vuci('.st-kliz', 0.15, 0.95, 5, 14); await presuda(`${naz}: naglo udesno`);
      await vuci('.st-kliz', 0.95, 0.15, 5, 14); await presuda(`${naz}: naglo ulijevo`);
    }
    await vuci('.st-imena', 0.9, 0.1, 6, 14); await presuda('nazivi: naglo ulijevo'); await vuci('.st-imena', 0.1, 0.9, 6, 14); await presuda('nazivi: naglo udesno'); await vuci('.st-imena', 0.1, 0.9, 6, 14); await presuda('nazivi: na početku niza, udesno');
    await ime2('Moji izgledi'); await vuci('.st-izgledi', 0.9, 0.1, 6, 14); await presuda('izgledi: naglo ulijevo'); await vuci('.st-izgledi', 0.1, 0.9, 6, 14); await presuda('izgledi: naglo udesno');
    if (prom !== 3) { lose++; gr.push(`✗ klizač nije promijenio vrijednost (${prom}/3)`); }
    // aplikacija sama i dalje sluša prst
    if (ime === 'analiza') { await dod('touchStart', 320, 300); for (let i = 1; i <= 10; i++) { await dod('touchMove', 320 - i * 26, 300); await wait(14); } await dod('touchEnd'); await wait(1300); const gdje = await p.evaluate(() => location.pathname); if (!/trazi/.test(gdje)) { lose++; gr.push('✗ potez po aplikaciji više ne lista kartice: ' + gdje); } else gr.push('  potez po samoj aplikaciji i dalje lista kartice'); }
    console.log(ime, gr.length ? '\n  ' + gr.join('\n  ') : 'mirno'); await ctx.close();
  };
  const red = SAMO.length ? SAMO : Object.keys(ZASLONI); await Promise.all([0, 1].map(async () => { while (red.length) await jedan(red.shift()); }));
  await b.close(); console.log(lose ? `PAD (${lose})` : 'PROLAZ'); process.exit(lose ? 1 : 0);
})();
