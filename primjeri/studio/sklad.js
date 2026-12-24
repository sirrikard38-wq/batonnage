// Izbor u postavkama aplikacije pomiče i klizač (i obrnuto); brisanje započete analize s odbrojavanjem
const { chromium } = require('playwright');
const { B, wait } = require('./zajed.js');
let lose = 0; const ok = (x, t) => { if (!x) lose++; console.log(x ? 'ok ' : 'NE ', t); };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
  p.on('pageerror', (e) => { lose++; console.log('GREŠKA', e.message.slice(0, 300)); });
  const dir = async (f, a) => { const r = await p.evaluate(f, a); if (!r) { lose++; return console.log('nema', String(a)); } await p.touchscreen.tap(r[0], r[1]); };
  const gumb = (ime) => { const e = [...document.querySelectorAll('#root [role=button],#root [role=radio],#root [role=tab]')].filter((x) => (x.getAttribute('aria-label') || x.textContent) === ime && x.getClientRects().length && Math.abs(x.getBoundingClientRect().left) < 390).pop(); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const V = () => p.evaluate(() => ({ ...window.__studio.V }));
  await p.goto(B + 'podrum'); await wait(7500);
  await dir(gumb, 'Postavke'); await wait(2600);
  const v0 = await V();
  for (const ime of ['Boja teme: Crno', 'Boja teme: Rosé', 'Boja teme: Desertno']) { await dir(gumb, ime); await wait(1500); const v = await V(); console.log('  ', ime, v.boja, v.jac, v.svj); }
  const v1 = await V(); ok(v1.boja !== v0.boja || v1.svj !== v0.svj, 'boja teme pomiče klizač Boja');
  await dir(gumb, 'Tema: Puna'); await wait(1500); ok((await V()).isp === 100, 'Puna → Ispuna 100'); await p.screenshot({ path: 'sk-puna.png' });
  await dir(gumb, 'Tema: Prozirna'); await wait(1500); ok((await V()).isp === 0, 'Prozirna → Ispuna 0');
  const velicine = await p.evaluate(() => [...document.querySelectorAll('#root [aria-label]')].map((e) => e.getAttribute('aria-label')).filter((x) => /slova|%/.test(x)).slice(0, 12)); console.log('  veličina slova:', velicine.join(' | '));
  await p.evaluate(() => window.__studio.postavi({ slova: 25 })); await wait(1200); ok((await p.evaluate(() => window.__bat.useApp.getState().textScale)) === 25, 'klizač slova → postavka 25 %');
  await p.evaluate(() => window.__bat.useApp.getState().setTextScale ? window.__bat.useApp.getState().setTextScale(5) : window.__bat.useApp.setState({ textScale: 5 })); await wait(1200); ok((await V()).slova === 5, 'postavka 5 % → klizač slova');
  await p.evaluate(() => window.__studio.postavi({ isp: 100 })); await wait(1200); ok((await p.evaluate(() => window.__bat.useApp.getState().traziPlain)) === false, 'Ispuna 100 → Puna');
  await p.evaluate(() => window.__studio.postavi({ isp: 0, slova: 10, boja: 36, jac: 80, svj: 71 })); await wait(1200);
  // brisanje
  await p.goto(B); await wait(7500);
  await p.screenshot({ path: 'sk-0.png' });
  const kante = () => p.evaluate(() => [...document.querySelectorAll('#root [aria-label]')].filter((e) => /^(Obriši|Vrati)/.test(e.getAttribute('aria-label')) && e.getClientRects().length).map((e) => e.getAttribute('aria-label') + ' «' + e.textContent + '»'));
  console.log('  ', await kante());
  const kanta = () => { const e = [...document.querySelectorAll('#root [aria-label]')].filter((x) => /^Obriši/.test(x.getAttribute('aria-label')) && x.getClientRects().length)[0]; if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  await dir(kanta); await wait(900); await p.screenshot({ path: 'sk-1.png' });
  const t0 = Date.now(); const natpisi = [];
  for (let i = 0; i < 60; i++) { const s = await p.evaluate(() => { const e = [...document.querySelectorAll('#root *')].filter((x) => x.children.length === 0 && /^\d+ s$|^Vrati/.test(x.textContent) && x.getClientRects().length).map((x) => x.textContent).join(' '); return e; }); if (s !== natpisi[natpisi.length - 1]) natpisi.push(s); if (!s && i > 5) break; await wait(200); }
  console.log('  odbrojavanje:', natpisi.join(' → '), ((Date.now() - t0) / 1000 + 0.9).toFixed(1) + ' s');
  await wait(1800); await p.screenshot({ path: 'sk-2.png' });
  await b.close(); console.log(lose ? 'PAD ' + lose : 'PROLAZ');
})();
