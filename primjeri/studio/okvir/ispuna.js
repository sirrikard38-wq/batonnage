// „Ispuna” preko polovice: što se na Postavkama mijenja i mijenja li se glatko (najveća promjena u jednoj sličici)
const { chromium } = require('playwright'); const { B, wait, Z, zad } = require('../zajed.js');
(async () => { const b = await chromium.launch(); await Promise.all(['no-preference', 'reduce'].map(async (rm) => { const p = await (await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true, reducedMotion: rm })).newPage();
  await p.goto(B + Z.postavke[0]); await wait(6000); if (Z.postavke[1]) await Z.postavke[1](p); await wait(600);
  await p.evaluate((v) => window.__studio.postavi(v), { ...zad, plut: 0, isp: 49.8 }); await wait(1500);
  const r = await p.evaluate(() => new Promise((ok) => {
    const SV = ['color', 'backgroundColor', 'borderTopColor', 'fill', 'stroke', 'opacity'];
    const el = [...document.querySelectorAll('#root *')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && q.height && q.top < 540 && q.bottom > 0 && q.left < 390 && q.right > 0; });
    const cit = () => el.map((e) => { const c = getComputedStyle(e); return SV.map((k) => c[k]); });
    const film = [[performance.now(), cit()]];
    window.__studio.postavi({ isp: 50.2 });
    const g = (t) => { film.push([t, cit()]); if (film.length < 40) requestAnimationFrame(g); else {
      const br = (c) => (String(c).match(/[\d.]+/g) || []).map(Number); const nal = {};
      el.forEach((e, i) => SV.forEach((k, j) => { const a = br(film[0][1][i][j]), z = br(film[film.length - 1][1][i][j]); const uk = Math.max(0, ...a.map((v, q) => Math.abs(v - (z[q] ?? 0)))); if (uk < 12 && !(k === 'opacity' && uk > 0.1)) return; let naj = 0; for (let f = 1; f < film.length; f++) { const x = br(film[f - 1][1][i][j]), y = br(film[f][1][i][j]); naj = Math.max(naj, ...x.map((v, q) => Math.abs(v - (y[q] ?? 0)))); } const id = `${k} ${film[0][1][i][j]} → ${film[film.length - 1][1][i][j]}`; const o = (nal[id] = nal[id] || { n: 0, uk, naj: 0, sto: (e.textContent || e.tagName).trim().slice(0, 24) }); o.n++; o.naj = Math.max(o.naj, naj); }));
      ok({ ms: Math.round((film[film.length - 1][0] - film[0][0]) / film.length), nal }); } }; requestAnimationFrame(g); }));
  console.log(`— ${rm} (${r.ms} ms po sličici)\n` + Object.entries(r.nal).map(([k, o]) => `  ${k}: ${o.n}×, ukupno ${o.uk.toFixed(1)}, najviše u sličici ${o.naj.toFixed(1)} · „${o.sto}”`).join('\n')); })); await b.close(); })();
