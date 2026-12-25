// Postoci ispod grozdova na stranici vina: dodiruju li se međusobno ili diraju li susjedni grozd.
//   NODE_PATH=$(npm root -g) node scripts/provjere/postoci.js <vrata STRESS gradnje> [koliko nasumičnih raspodjela = 4] [samo ova širina]
// Vino dobije nasumične analize (razne raspodjele odgovora), a gledaju se sve stavke svih kategorija na užim i širim
// zaslonima, s najmanjim i najvećim slovima.
const { chromium } = require('playwright');
const [, , VRATA = '8783', KOLIKO = '4', SIRINA] = process.argv;
const B = `http://localhost:${VRATA}/batonnage/`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const RED = [[320, 35], [320, 10], [360, 35], [390, 35], [390, 0], [430, 35]].filter(([w]) => !SIRINA || w === +SIRINA);
const pregled = () => {
  const lose = [];
  let n = 0;
  let uz = 99;
  for (const svg of document.querySelectorAll('svg')) {
    const brojevi = [...svg.querySelectorAll('text')].filter((t) => /^\d+\s%$/.test(t.textContent.trim()));
    if (!brojevi.length) continue;
    // svaki grozd je skupina s pomakom, nagibom i veličinom
    const grozdovi = [...svg.querySelectorAll('g')].filter((g) => /scale\(/.test(g.getAttribute('transform') || ''));
    const kutije = brojevi.map((t) => {
      const r = t.getBoundingClientRect();
      const f = parseFloat(getComputedStyle(t).fontSize) || +t.getAttribute('font-size');
      const y = r.top + r.height / 2;
      return { t: t.textContent.trim(), l: r.left, d: r.right, g: y - f * 0.37, o: y + f * 0.37 };
    });
    n += kutije.length;
    kutije.forEach((a, i) => {
      kutije.slice(i + 1).forEach((b) => {
        const x = Math.max(a.l, b.l) - Math.min(a.d, b.d);
        const y = Math.max(a.g, b.g) - Math.min(a.o, b.o);
        if (y < 1) uz = Math.min(uz, x);
        if (x < 2.5 && y < 1) lose.push(`„${a.t}” i „${b.t}”: vodoravno ${x.toFixed(1)}, okomito ${y.toFixed(1)}`);
      });
      // točke po rubu broja (uz 1 px zalihe): je li koja na nekom grozdu
      const tocke = [];
      for (let k = 0; k <= 8; k++) for (const y of [a.g - 1, (a.g + a.o) / 2, a.o + 1]) tocke.push([a.l - 1 + ((a.d - a.l + 2) * k) / 8, y]);
      for (const g of grozdovi) {
        const q = g.getBoundingClientRect();
        if (q.right < a.l - 2 || q.left > a.d + 2 || q.bottom < a.g - 2 || q.top > a.o + 2) continue;
        for (const o of g.querySelectorAll('path,circle,ellipse')) {
          const m = o.getScreenCTM();
          if (!m || !o.isPointInFill) continue;
          const inv = m.inverse();
          if (tocke.some(([x, y]) => o.isPointInFill(new DOMPoint(x, y).matrixTransform(inv)))) {
            lose.push(`„${a.t}” dira grozd`);
            break;
          }
        }
      }
    });
  }
  return { n, lose, uz };
};
(async () => {
  const b = await chromium.launch();
  let i = 0;
  let pad = 0;
  const radnik = async () => {
    while (i < RED.length) {
      const [W, slova] = RED[i++];
      const p = await (await b.newContext({ viewport: { width: W, height: 700 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' })).newPage();
      p.on('pageerror', (e) => { pad++; console.log('GREŠKA', e.message.slice(0, 160)); });
      await p.goto(B);
      await wait(6000);
      await p.evaluate((s) => window.__bat.useApp.setState({ textScale: s, hints: false }), slova);
      await wait(200);
      await p.goto(B + 'vino/demo-plavac');
      await wait(6000);
      const sve = new Set();
      let brojeva = 0;
      let uz = 99;
      for (let k = 0; k < +KOLIKO; k++) {
        await p.evaluate((k) => {
          let x = 7919 * (k + 1);
          const r = () => (x = (x * 48271) % 2147483647) / 2147483647;
          const { useApp, DEMO_REVIEWS } = window.__bat;
          const moguce = {};
          DEMO_REVIEWS.forEach((v) => Object.entries(v.values).forEach(([key, o]) => o.forEach((id) => (moguce[key] = moguce[key] || new Set()).add(id))));
          const uzor = DEMO_REVIEWS.find((v) => v.wineId === 'demo-plavac') || DEMO_REVIEWS[0];
          // svaka raspodjela ima svoje „omiljene” odgovore, pa je jednom jedan grozd velik, a drugi put su svi jednaki
          const tezine = {};
          Object.entries(moguce).forEach(([key, ids]) => (tezine[key] = [...ids].map((id) => [id, Math.pow(r(), 1 + (k % 3))])));
          const biraj = (key) => { const t = tezine[key]; let u = r() * t.reduce((a, q) => a + q[1], 0); for (const [id, q] of t) { u -= q; if (u <= 0) return id; } return t[0][0]; };
          const nove = Array.from({ length: 14 + k * 9 }, (_, j) => ({ ...uzor, id: `pos-${k}-${j}`, wineId: 'demo-plavac', mine: true, public: true, level: 2, updatedAt: Date.now() - j * 1000, values: Object.fromEntries(Object.keys(moguce).map((key) => [key, [biraj(key)]])) }));
          useApp.setState({ myReviews: nove });
        }, k);
        await wait(1500);
        for (let kat = 0; kat < 4; kat++) {
          const m = await p.evaluate(pregled);
          brojeva += m.n;
          uz = Math.min(uz, m.uz);
          m.lose.forEach((q) => sve.add(`${k}: ${q}`));
          const z = p.getByRole('tab').nth((kat + 1) % 4);
          if (k === 0 && kat < 3 && (await z.count())) { await z.evaluate((e) => e.click()); await wait(900); } else break;
        }
      }
      if (sve.size) pad += sve.size;
      console.log(`${W} px, slova ${slova} %: ${brojeva} brojeva, najmanji razmak na istoj visini ${uz.toFixed(1)} px`, sve.size ? `– LOŠE ${sve.size}\n   ` + [...sve].slice(0, 12).join('\n   ') : '');
      await p.context().close();
    }
  };
  await Promise.all([radnik(), radnik()]);
  await b.close();
  console.log(pad ? `PAD (${pad})` : 'SVE U REDU');
  process.exit(pad ? 1 : 0);
})();
