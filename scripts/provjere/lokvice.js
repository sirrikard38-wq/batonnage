// Dira li tekst ili križić obris lokvice („Nastavi analizu”)? Svih 12 oblika, dugački i kratki nazivi; prati ~10 s jer se obris giba.
// Zatim ih sve odjednom obriše: i „Obrisano”, „Vrati” i sat moraju stati u svaki oblik.
// Ispiše najmanji razmak do crte (px, bez debljine crte; za križić do njegova okvira, pa je stvarni razmak veći). Kod 1 = dodiruje.
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/lokvice.js <port> [širina] [slova %] [slika.png]   (~28 s)
const { chromium } = require('playwright');
const [, , PORT = 8781, W = 390, SL = 10, OUT = ''] = process.argv;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: +W, height: 1500 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'hr-HR' });
  const p = await c.newPage();
  await p.addInitScript(() => { window.__savjeti = { only: 'nema' }; });
  await p.goto(`http://localhost:${PORT}/batonnage/`); await p.waitForTimeout(6500);
  await p.evaluate((sl) => { const { useApp, DEMO_WINES } = window.__bat; const s = useApp.getState(); const N = ['Graševina', 'Pjenušac Brut', 'Malvazija', 'Crljenak kaštelanski', 'Pošip', 'Dingač barrique', 'Žlahtina', 'Vrhunsko vino Zlatan Plavac', 'Rosé', 'Teran', 'Cabernet Sauvignon', 'Muškat žuti']; const mine = N.map((ime, i) => ({ ...DEMO_WINES[i % DEMO_WINES.length], id: 'lok-' + i, name: ime, sort: ['Graševina', 'Chardonnay, Pinot crni', 'Malvazija istarska', 'Crljenak', 'Pošip', 'Plavac mali'][i % 6], producer: ['Vinarija Brijeg', 'Podrum Zagorje', 'Vina Istra'][i % 3] })); const all = mine.map((w, i) => ({ ...s.draft, id: 'proba-' + i, wineId: w.id, type: w.type, values: { bistroca: 'bistro' }, updatedAt: Date.now() - i * 1000 })); useApp.setState({ myWines: mine, textScale: sl, draft: all[0], drafts: all.slice(1), reviewOpen: false }); }, +SL);
  await p.waitForTimeout(2500);
  const mjeri = () => p.evaluate(() => {
    const out = [];
    document.querySelectorAll('[data-smeta] [data-wave]').forEach((w) => {
      const path = w.querySelector('path'); if (!path) return;
      const box = w.getBoundingClientRect(); const cell = w.closest('[data-smeta]'); const L = path.getTotalLength(); const pts = [];
      for (let i = 0; i < 240; i++) { const q = path.getPointAtLength((L * i) / 240); pts.push([box.left + (q.x / 100) * box.width, box.top + (q.y / 100) * box.height]); }
      const rub = (r) => { let m = 1e9; for (const [x, y] of pts) { const dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom); m = Math.min(m, Math.hypot(dx, dy)); } return m; };
      const dom = document.createRange(); const red = [];
      cell.querySelectorAll('[dir=auto]').forEach((t) => { if (getComputedStyle(t.closest('[aria-hidden]') || t).opacity === '0') return; dom.selectNodeContents(t); const vrpca = /^\d(\n\d)+$/.test(t.textContent); for (const r of vrpca ? [t.parentElement.parentElement.getBoundingClientRect()] : dom.getClientRects()) { const f = parseFloat(getComputedStyle(t).fontSize); const cy = (r.top + r.bottom) / 2; red.push([vrpca ? 'sat' : t.textContent.slice(0, 26), rub({ left: r.left, right: r.right, top: cy - f * 0.36, bottom: cy + f * 0.42 }) - 0.9, f]); } });
      const kd = [...cell.querySelectorAll('svg')].filter((q) => !q.closest('[data-wave]')).flatMap((q) => [...q.querySelectorAll('path')]).map((q) => q.getBoundingClientRect()); if (kd.length) red.push(['križić', rub({ left: Math.min(...kd.map((r) => r.left)), right: Math.max(...kd.map((r) => r.right)), top: Math.min(...kd.map((r) => r.top)), bottom: Math.max(...kd.map((r) => r.bottom)) }) - 1.7, 0]);
      out.push([w.dataset.wave, red]);
    });
    return out;
  });
  const naj = {}; const vel = {};
  for (let i = 0; i < 8; i++) { for (const [k, red] of await mjeri()) for (const [t, d, f] of red) { const kljuc = `${k}|${t}`; naj[kljuc] = Math.min(naj[kljuc] ?? 99, d); vel[kljuc] = f; } await p.waitForTimeout(1200); }
  if (OUT) await p.screenshot({ path: OUT, clip: { x: 0, y: 700, width: +W, height: 560 } });
  await p.evaluate(() => document.querySelectorAll('[aria-label^="Obriši započetu"]').forEach((e) => e.getClientRects().length && !e.closest('[inert]') && e.click())); await p.waitForTimeout(1000);
  const obrisane = await p.evaluate(() => [...document.querySelectorAll('[dir=auto]')].filter((e) => e.textContent === 'Vrati' && e.getClientRects().length).length);
  for (let i = 0; i < 7; i++) { if (OUT && i === 2) await p.screenshot({ path: OUT.replace('.png', '-vrati.png'), clip: { x: 0, y: 700, width: +W, height: 560 } }); for (const [k, red] of await mjeri()) for (const [t, d] of red) { const kljuc = `${k}|${t}`; naj[kljuc] = Math.min(naj[kljuc] ?? 99, d); } await p.waitForTimeout(850); }
  const l = Object.entries(naj).sort((a, b) => a[1] - b[1]);
  console.log(`širina ${W}, slova +${SL} %:`, l.slice(0, 9).map(([k, d]) => `${k} ${d.toFixed(1)}`).join('; '));
  console.log(`„Vrati” u ${obrisane} lokvica:`, l.filter(([k]) => /\|(Obrisano|Vrati|sat|s|,)$/.test(k)).slice(0, 5).map(([k, d]) => `${k} ${d.toFixed(1)}`).join('; '));
  await b.close();
  const lose = l.filter(([k, d]) => d < (k.endsWith('križić') ? -1 : 1));
  console.log(l.length < 20 || obrisane !== 12 ? 'GREŠKA: premalo izmjerenih redaka' : lose.length ? 'GREŠKA: tekst ili križić dodiruju obris' : 'SVE U REDU');
  process.exit(l.length < 20 || obrisane !== 12 || lose.length ? 1 : 0);
})();
