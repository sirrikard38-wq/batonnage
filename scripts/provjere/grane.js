// Loza na Analizi: grane se nikad ne preklapaju, ne prolaze ni iza čaša, ni iza započetih analiza ni njihova naslova, a na dnu ih
// je najviše tri (uz analize dvije). Bez preglednika (~10 s):
//   node --no-warnings scripts/provjere/grane.js [koliko rasporeda po veličini, zadano 120]
// Slaže iste loze kao aplikacija (vinesFor, rowsFor iz bg/etiketa.ts) i mjeri najmanji razmak između njih i do onoga iza
// čega ne smiju proći. Kod 0 = dobro, 1 = nešto se preklapa. Pokrenuti nakon svake promjene u `src/components/bg/etiketa.ts`.
const { registerHooks } = require('node:module');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
// (.ts se učita bez prevođenja; uvozi u aplikaciji nemaju nastavak)
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith('.') && ctx.parentURL?.startsWith('file:')) {
      const base = new URL(spec, ctx.parentURL);
      for (const end of ['.ts', '.tsx', '/index.ts']) if (fs.existsSync(new URL(base.href + end))) return { url: base.href + end, shortCircuit: true, format: 'module-typescript' };
    }
    return next(spec, ctx);
  },
});
const N = +process.argv[2] || 120;
// Izmjereno u aplikaciji: [zaslon, širina i visina platna (bez donje trake), par čaša bez analiza i s analizama [vrh, dno, širina
// okvira], vrh naslova „Nastavi analizu”, vrh prvog reda analiza]
const SCREENS = [
  ['320×568', 320, 497, [126, 446, 128], [163, 307, 54], 389, 430],
  ['375×667', 375, 596, [143, 467, 129], [172, 378, 80], 465, 508],
  ['390×664', 390, 593, [142, 466, 129], [172, 376, 79], 463, 506],
  ['390×844', 390, 773, [187, 511, 129], [187, 511, 129], 607, 651],
  ['430×932', 430, 861, [209, 533, 129], [209, 533, 129], 634, 677],
  ['768×1024', 480, 953, [232, 556, 129], [232, 556, 129], 661, 702],
  ['1280×800', 480, 729, [176, 500, 129], [176, 500, 129], 594, 638],
  ['1024×1366', 480, 1295, [318, 642, 129], [318, 642, 129], 752, 795],
];
// koliki dio okvira zauzmu čaše (od uske za pjenušac do najšire moguće)
const WIDE = [0.24, 0.37, 0.49, 0.69, 0.92];
/** Par čaša i natpisi iznad i ispod njega („Skeniraj”, „Nova analiza”). */
const casa = (w, [t, b, okvir]) => {
  const u = (sirina, vrh, dno) => ({ l: (w - sirina) / 2, t: vrh, r: (w + sirina) / 2, b: dno });
  return [u(okvir * WIDE[Math.floor(Math.random() * WIDE.length)], t, b), u(74, t - 30, t), u(108, b, b + 30)];
};
/** Naslov i `n` započetih analiza (dvije u redu, neparna zadnja je u sredini), kako ih složi StartedDrafts.tsx. */
const zapocete = (w, naslov, red, n) => {
  const c = (w - 48) / 2;
  const out = [{ l: w / 2 - 103, t: naslov, r: w / 2 + 103, b: naslov + 36 }];
  for (let i = 0; i < n; i++) {
    const t = red + 73 * Math.floor(i / 2);
    const l = i % 2 ? w - 20 - c : i === n - 1 ? (w - c) / 2 : 20;
    out.push({ l, t, r: l + c, b: t + 65 });
  }
  return out;
};
(async () => {
  global.window = { localStorage: { getItem: () => '', setItem() {} } };
  const m = await import(pathToFileURL(path.join(__dirname, '../../src/components/bg/etiketa.ts')).href);
  let bad = 0;
  let najdulje = 0;
  const red = (ime, w, h, sto, smeta, prazno) => {
    const koliko = {};
    let min = Infinity;
    let od = Infinity;
    let najmanja = Infinity;
    let nema = 0;
    for (let i = 0; i < N; i++) {
      const mjesta = m.pickPlaces();
      const iza = smeta();
      const t0 = performance.now();
      const loze = m.vinesFor(w, h, mjesta, iza, !prazno);
      const stalne = loze.filter((v, k) => v && mjesta[k].vd > 0);
      const dolje = prazno ? m.rowsFor(w, h, h - prazno, stalne, iza) : loze.filter((v, k) => v && mjesta[k].vd < 0);
      najdulje = Math.max(najdulje, performance.now() - t0);
      const sve = [...stalne, ...dolje];
      koliko[dolje.length] = (koliko[dolje.length] || 0) + 1;
      if (stalne.length < 4) nema++;
      for (const v of stalne) najmanja = Math.min(najmanja, v.sc);
      for (let a = 0; a < sve.length; a++) {
        for (let b = 0; b < a; b++) min = Math.min(min, m.between(sve[a], sve[b]));
        for (const b of iza) od = Math.min(od, m.away(sve[a], b));
      }
    }
    const los = min < 0 || od < 0 || nema > 0 || Object.keys(koliko).some((k) => k > (prazno ? 3 : 2));
    if (los) bad++;
    console.log(`${los ? 'GREŠKA ' : 'u redu '} ${ime.padEnd(9)} ${sto.padEnd(13)} razmak grana ${min.toFixed(1).padStart(5)} px, do čaša i analiza ${od.toFixed(1).padStart(5)} px, na dnu ${Object.entries(koliko).map(([k, n]) => `${k} (${Math.round((100 * n) / N)} %)`).join(', ')}, najmanja stalna ${najmanja.toFixed(2)}${nema ? `, bez svih stalnih ${nema}×` : ''}`);
  };
  for (const [ime, w, h, sama, uz, naslov, prvi] of SCREENS) {
    for (const n of [1, 2, 3, 4]) red(ime, w, h, `${n} započet${n === 1 ? 'a' : 'e'}`, () => [...casa(w, uz), ...zapocete(w, naslov, prvi, n)], 0);
    const [t, b, okvir] = sama;
    red(ime, w, h, 'bez analiza', () => casa(w, sama), h - b - 30);
    for (const prazno of [60, 100, 150, 215, 260]) red(ime, w, h, `prazno ${prazno} px`, () => casa(w, [Math.max(100, h - prazno - 30 - (b - t)), h - prazno - 30, okvir]), prazno);
  }
  console.log(`${bad ? `\n${bad} GREŠAKA` : '\nSVE U REDU'} (najdulje slaganje ${najdulje.toFixed(0)} ms)`);
  process.exit(bad ? 1 : 0);
})();
