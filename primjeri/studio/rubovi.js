// Krajnje vrijednosti svih varijabli na svim zaslonima: node rubovi.js <š> <v> <dio 1..n>/<n> [zaslon…]
// Traži: tekst izvan okvira ili zaslona, odrezan tekst, preklapanje tekstova i okvira. Ispiše samo ono čega nema u zadanom izgledu.
const { chromium } = require('playwright');
const [, , W = 390, H = 664, dio = '1/1', ...kojih] = process.argv;
const { B, wait, Z, zad, LICA, pregled } = require('./zajed.js');
(async () => {
  const b = await chromium.launch();
  const sve = kojih.length ? kojih : Object.keys(Z);
  const [d, od] = dio.split('/').map(Number);
  const red = sve.filter((_, i) => i % od === d - 1);
  let i = 0, ukupno = 0;
  const ispis = [];
  const radnik = async () => {
    while (i < red.length) {
      const ime = red[i++];
      const p = await (await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' })).newPage();
      p.on('pageerror', (e) => console.log(ime, 'GREŠKA', e.message.slice(0, 200)));
      await p.goto(B + Z[ime][0]); await wait(5200);
      if (Z[ime][1]) await Z[ime][1](p);
      let nula = null; const red2 = [];
      const slab = (s) => s.replace(/\([^)]*\)$/, '').trim();
      for (const L of LICA) {
        await p.evaluate((v) => window.__studio.postavi(v), { ...zad, ...L });
        await wait('fn' in L ? 520 : 420);
        const n = await p.evaluate(pregled);
        if (!nula) { nula = new Set(n.map(slab)); if (n.length) red2.push(`  zadano: ${n.join(' | ')}`); continue; }
        const novo = n.filter((x) => !nula.has(slab(x)));
        if (novo.length) { ukupno += novo.length; red2.push(`  ${JSON.stringify(L)}: ${novo.slice(0, 7).join(' | ')}${novo.length > 7 ? ` … još ${novo.length - 7}` : ''}`); }
      }
      ispis.push(`${ime} ${W}×${H}${red2.length ? '\n' + red2.join('\n') : ': u redu'}`);
      await p.context().close();
    }
  };
  await Promise.all([radnik(), radnik()]);
  await b.close();
  console.log(ispis.join('\n')); console.log(ukupno ? `PAD (${ukupno})` : 'PROLAZ');
})();
