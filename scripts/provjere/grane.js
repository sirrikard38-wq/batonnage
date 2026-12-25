// Loza na Analizi: grane se nikad ne preklapaju, a na dnu ih je najviše tri. Bez preglednika (~10 s):
//   node --no-warnings scripts/provjere/grane.js [koliko rasporeda po zaslonu]
// Za svaki zaslon složi mnogo nasumičnih loza točno kao aplikacija (vinesFor, rowsFor iz bg/etiketa.ts) i izmjeri razmak.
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
const N = +process.argv[2] || 400;
// [širina, visina platna (bez donje trake), gdje počinje prazno mjesto] – mjesto kao u (tabs)/index.tsx
const SCREENS = [['320×568', 320, 497], ['375×667', 375, 596], ['390×664', 390, 593], ['390×844', 390, 773], ['430×932', 430, 861], ['768×1024', 768, 953], ['1280×800', 1280, 729]];
(async () => {
  global.window = { localStorage: { getItem: () => '', setItem() {} } };
  const m = await import(pathToFileURL(path.join(__dirname, '../../src/components/bg/etiketa.ts')).href);
  let bad = 0;
  for (const [ime, w, h] of SCREENS)
    for (const prazno of [0, 60, 100, 150, 215, 260]) {
      const top = prazno ? h - prazno : null;
      const koliko = {};
      let min = Infinity;
      let manje = 0;
      let bez = 0;
      for (let i = 0; i < N; i++) {
        const mjesta = m.pickPlaces();
        const uz = m.vinesFor(w, h, mjesta);
        const glavne = uz.filter((v) => !v.low);
        const sve = top === null ? uz : [...glavne, ...m.rowsFor(w, h, top, glavne)];
        const dolje = top === null ? uz.filter((v) => v.low).length : sve.length - glavne.length;
        koliko[dolje] = (koliko[dolje] || 0) + 1;
        if (top === null && uz.length < mjesta.length) bez++;
        if (glavne.length < 4) manje++;
        for (let a = 0; a < sve.length; a++) for (let b = 0; b < a; b++) min = Math.min(min, m.between(sve[a], sve[b]));
      }
      const los = min < 0 || manje > 0 || Object.keys(koliko).some((k) => k > 3);
      if (los) bad++;
      console.log(`${los ? 'GREŠKA ' : 'u redu '} ${ime.padEnd(9)} ${top === null ? 'uz „Nastavi analizu”' : `prazno ${String(prazno).padStart(3)} px     `}  najmanji razmak ${min === Infinity ? '–' : min.toFixed(1)} px, grana na dnu: ${Object.entries(koliko).map(([k, n]) => `${k} (${Math.round((100 * n) / N)} %)`).join(', ')}${bez ? `, ${bez}× nema mjesta za jednu` : ''}`);
    }
  console.log(bad ? `\n${bad} GREŠAKA` : '\nSVE U REDU');
  process.exit(bad ? 1 : 0);
})();
