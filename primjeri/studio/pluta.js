// Dok sve pluta (3× brže, da se prođe cijeli put): dodiruje li što susjeda, rub ili okvir, i koliki je najveći pomak
// node pluta.js <š> <v> <dio>/<n> [zaslon…]
const { chromium } = require('playwright');
const { B, wait, Z, zad, pregled } = require('./zajed.js');
const [, , W = 390, H = 664, dio = '1/1', ...kojih] = process.argv;
const LICA = [{}, { slova: 35, vel: 120 }, { raz: 40, obr: 4 }, { nepr: 100, fn: 13, ft: 4 }];
(async () => {
  const b = await chromium.launch();
  const [d, od] = dio.split('/').map(Number);
  const red = (kojih.length ? kojih : Object.keys(Z)).filter((_, i) => i % od === d - 1);
  let i = 0, lose = 0;
  const radnik = async () => {
    while (i < red.length) {
      const ime = red[i++], ispis = [];
      const p = await (await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: true, isMobile: true })).newPage();
      p.on('pageerror', (e) => { lose++; console.log(ime, 'GREŠKA', e.message.slice(0, 200)); });
      await p.goto(B + Z[ime][0]); await wait(7000);
      if (Z[ime][1]) await Z[ime][1](p);
      const slab = (s) => s.replace(/\([^)]*\)$/, '').trim();
      for (const L of LICA) {
        // isti izgled dok sve miruje
        await p.evaluate((v) => window.__studio.postavi(v), { ...zad, ...L, plut: 0 });
        await wait(1500);
        const nula = new Set((await p.evaluate(pregled)).map(slab));
        await p.evaluate(() => window.__studio.postavi({ plut: 5, brz: 300 }));
        await wait(1500);
        const novo = new Map(); let max = 0, naj = '', n = 0, px = 0;
        for (let k = 0; k < 14; k++) {
          await wait(230);
          for (const x of await p.evaluate(pregled)) if (!nula.has(slab(x))) novo.set(slab(x), x);
          const s = await p.evaluate(() => { let m = 0, t = '', n = 0, px = 0; window.__studio.plutanje.stanje.forEach((s, el) => { if (!s.vidi) return; const r = el.getBoundingClientRect(); const v = Math.max(r.width, r.height); const p = Math.max(Math.abs(s.x), Math.abs(s.y)); if (p > 0.3) n++; px = Math.max(px, p); if (v > 4 && p / v > m) { m = p / v; t = (el.getAttribute('aria-label') || el.textContent || '').slice(0, 20); } }); return { m, t, n, px }; });
          if (s.m > max) { max = s.m; naj = s.t; } n = Math.max(n, s.n); px = Math.max(px, s.px);
        }
        lose += novo.size + (max > 0.0501 ? 1 : 0);
        ispis.push(`  ${JSON.stringify(L)}: pluta ${n}, najviše ${(max * 100).toFixed(1)} % (${naj}) / ${px.toFixed(1)} px${novo.size ? ' — ' + [...novo.values()].slice(0, 6).join(' | ') : ''}`);
      }
      console.log(`${ime} ${W}×${H}\n${ispis.join('\n')}`);
      await p.context().close();
    }
  };
  await Promise.all([radnik(), radnik()]);
  await b.close();
  console.log(lose ? `PAD (${lose})` : 'PROLAZ');
})();
