// node film.js <izlaz.png> <tema> <radnja> [ms,ms,…] [w] [h]: sličice usred pokreta (radnja npr. g1 ili v1 ili o0,3)
const { chromium } = require('playwright');
(async () => {
  const [, , out, id, rad, ms = '120,260,400,560,760,1000', W = '390', H = '700', prije = ''] = process.argv;
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +W, height: +H } });
  const gr = new Set(); p.on('pageerror', (e) => gr.add(String(e).slice(0, 200)));
  await p.goto('file://' + __dirname + '/izlaz/index.html#' + id);
  await p.waitForFunction(() => document.querySelector('.scena.on'), null, { timeout: 15000 });
  await p.waitForTimeout(900);
  const radi = (r) => p.evaluate((r) => { const T = window.__teme.scena, [a, c] = r.slice(1).split(',').map(Number); if (r[0] === 'g') T.otvori(a); if (r[0] === 'v') T.idi(a); if (r[0] === 'o') T.biraj(a, c); if (r[0] === 'k') T.razina(a); if (r[0] === 's') T.spremi(); }, r);
  if (prije) { for (const r of prije.split('+')) await radi(r); await p.waitForTimeout(1800); }
  // vrijeme ide korakom, ne satom: slika točno u zadanom trenutku
  await p.evaluate(() => { const T = window.__teme.scena; T._k = T.korak.bind(T); T.korak = () => {}; });
  await radi(rad);
  const sl = []; let t = 0;
  for (const m of ms.split(',').map(Number)) { await p.evaluate(([a, b]) => { const T = window.__teme.scena; for (let x = a; x < b; x += 16) T._k(100 + x / 1000, 0.016, 1); }, [t, m]); t = m; sl.push((await p.screenshot()).toString('base64')); }
  const q = await b.newPage({ viewport: { width: sl.length * (+W + 6), height: +H } });
  await q.setContent(`<body style="margin:0;background:#888;display:flex;gap:6px">${sl.map((s) => `<img src="data:image/png;base64,${s}">`).join('')}`);
  await q.waitForTimeout(200); await q.screenshot({ path: out });
  console.log(gr.size ? [...gr].join('|') : 'bez grešaka'); await b.close();
})();
