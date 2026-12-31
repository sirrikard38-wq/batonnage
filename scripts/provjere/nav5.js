// Revizija „natrag”: svi glavni putovi kroz aplikaciju, natrag u pregledniku/mobitelu i gumbom ←.
// (Novo sučelje: kartica Analiza ima samo stakleni naslov, čaše bez riječi (dodir otvara novu analizu) i popis
// „Nastavi analizu”; vino se bira u kartici Traži; podsjetnik na kviz je u Podrumu; „Škola vina” se zove
// „Vinska akademija” i otvara se iz Podruma.)
// Pokretanje: NODE_PATH=$(npm root -g) node scripts/provjere/nav5.js [port = 8766] [dio 1 = S1–S5 | 2 = S6–S10; bez toga sve]
const { chromium, devices } = require('playwright');
const PORT = process.argv[2] || 8766;
const DIO = +(process.argv[3] || 0);
(async () => {
  const b = await chromium.launch(); let ctx, p; const errs = [];
  const vis = (re) => p.evaluate((src) => { const r = new RegExp(src); return [...document.querySelectorAll('[dir="auto"],[role=button],[role=heading]')].some(e => r.test(e.innerText || '') && !e.closest('[inert]') && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[aria-hidden="true"]') && (() => { const q = e.getBoundingClientRect(); return q.bottom > 0 && q.top < innerHeight && q.right > 0 && q.left < innerWidth; })()); }, re.source);
  // par čaša na kartici Analiza (bez natpisa; prepozna se po oznaci)
  const casa = () => p.evaluate(() => { const e = document.querySelector('[data-savjet="nova-casa"]'); if (!e || e.closest('[inert]') || e.closest('[aria-hidden="true"]') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false; const q = e.getBoundingClientRect(); return q.bottom > 0 && q.top < innerHeight && q.right > 0 && q.left < innerWidth; });
  const where = async () => {
    const path = await p.evaluate(() => location.pathname.replace('/batonnage', '') || '/');
    let what = '?';
    if (await vis(/^Spremi analizu$/)) what = 'urednik analize';
    else if (await casa()) what = 'Analiza: čaše';
    else if (await vis(/^Traži vina$/)) what = 'Traži';
    // (naslov popisa analiza u Podrumu: „Moj podrum”; prihvaća se i „Moje analize”)
    else if (await vis(/^(Moj podrum|Moje analize)$/)) what = 'Podrum';
    else if (/vino\//.test(path)) what = 'stranica vina';
    else if (/skola/.test(path)) what = 'Škola';
    else if (/kviz/.test(path)) what = 'Kviz';
    else if (/analiza\//.test(path)) what = 'pregled analize';
    return what + ' (' + path + ')';
  };
  // očekivani zaslon (početak opisa iz where()); neprepoznat zaslon („?”) ili izlazak iz aplikacije je uvijek neuspjeh
  const fail = [];
  const check = (label, w, want) => { const bad = w.startsWith('?') || (want && !w.startsWith(want)); if (bad) fail.push(label + ' → ' + w); return bad ? '   ✗ očekivano: ' + (want || 'poznat zaslon') : ''; };
  let scen = '';
  const step = async (label, fn, ms = 1100, want) => { await fn(); await p.waitForTimeout(ms); const w = await where(); console.log('   ', label.padEnd(34), '→', w + check(scen + ' ' + label, w, want)); };
  const back = (want) => step('natrag (mobitel)', () => p.goBack().catch(() => null), 1100, want);
  const outside = async () => { const l = await left(); console.log('    (preglednik)', p.url(), l); if (l) fail.push(scen + ' izašao iz aplikacije'); };
  const click = (re) => p.evaluate((src) => { const r = new RegExp(src); const e = [...document.querySelectorAll('[role=button],[role=tab],a')].find(e => (r.test(e.getAttribute('aria-label') || '') || r.test(e.innerText || '')) && !e.closest('[inert]') && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[aria-hidden="true"]')); if (!e) throw new Error('nema: ' + src); e.click(); }, re.source);
  const tab = (i) => p.locator('[role=tab]').nth(i).click();
  const fresh = async (setup, name) => { scen = name || ''; if (ctx) await ctx.close(); ctx = await b.newContext({ ...devices['Pixel 7'] }); p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://localhost:${PORT}/batonnage/`); await p.waitForTimeout(2500); await p.touchscreen.tap(5, 5); await p.waitForTimeout(900); if (setup) { await p.evaluate(setup); await p.waitForTimeout(800); } console.log('    start'.padEnd(38), '→', await where()); };
  const left = async () => { const u = p.url(); return u.includes(`localhost:${PORT}/batonnage`) ? '' : ' [IZAŠAO IZ APLIKACIJE]'; };
  const reviews = () => { const { useApp, DEMO_REVIEWS } = window.__bat; useApp.setState({ myReviews: DEMO_REVIEWS.slice(0, 5).map((r, i) => ({ ...r, id: 'x' + i, mine: true })) }); };

  // (natrag s kartice bez ičega u povijesti vodi na karticu lijevo od nje – Podrum → Traži → Analiza –, a s Analize
  // nikamo: aplikacija se ne napušta)
  if (DIO !== 2) {
  console.log('S1 Analiza: nova analiza i natrag'); await fresh(null, 'S1');
  await step('Nova analiza', () => click(/^Nova analiza$/), 1100, 'urednik analize (/)'); await back('Analiza: čaše'); await back('Analiza: čaše'); await outside();

  console.log('S2 Otvorena analiza, šetnja po karticama, natrag'); await fresh(null, 'S2');
  await step('Nova analiza', () => click(/^Nova analiza$/), 1100, 'urednik analize (/)'); await step('kartica Traži', () => tab(1), 1100, 'Traži'); await step('kartica Podrum', () => tab(2), 1100, 'Podrum');
  await back('Traži'); await back('urednik analize (/)'); await back('Analiza: čaše'); await back('Analiza: čaše');

  console.log('S3 Traži → vino → nova analiza vina'); await fresh(null, 'S3');
  await step('kartica Traži', () => tab(1), 1100, 'Traži'); await step('vino Graševina', () => click(/^Graševina/), 1100, 'stranica vina');
  await step('Nova analiza ovog vina', () => click(/Nova analiza ovog vina/), 1100, 'urednik analize (/analiza/nova)'); await back('stranica vina'); await back('Traži'); await back('Analiza: čaše');

  console.log('S4 Traži → vino → gumb ←'); await fresh(null, 'S4');
  await step('kartica Traži', () => tab(1), 1100, 'Traži'); await step('vino Pošip', () => click(/^Pošip/), 1100, 'stranica vina'); await step('gumb ← ', () => click(/^Natrag$/), 1100, 'Traži');

  console.log('S5 Podrum → Vinska akademija'); await fresh(null, 'S5');
  await step('kartica Podrum', () => tab(2), 1100, 'Podrum'); await step('Vinska akademija', () => click(/^Vinska akademija/), 1100, 'Škola (/skola)'); await back('Podrum'); await back('Traži');

  }
  if (DIO !== 1) {
  console.log('S6 Podrum → moja analiza'); await fresh(reviews, 'S6');
  await step('kartica Podrum', () => tab(2), 1100, 'Podrum'); await step('moja analiza', () => p.evaluate(() => [...document.querySelectorAll('[role=button]')].filter(e => !e.closest('[inert]') && e.checkVisibility() && /Javno|Privatno/.test(e.innerText) && e.innerText.length > 30).pop().click()), 1100, 'urednik analize (/analiza/'); await back('Podrum'); await back('Traži');

  console.log('S7 Podrum → kviz podsjetnik'); await fresh(null, 'S7');
  await step('kartica Podrum', () => tab(2), 1100, 'Podrum'); await step('podsjetnik na kviz', () => click(/^Dnevni kviz/), 1100, 'Kviz'); await back('Podrum'); await back('Traži');

  console.log('S8 Podrum (prazan) → Nova analiza'); await fresh(null, 'S8');
  await step('kartica Podrum', () => tab(2), 1100, 'Podrum'); await step('Nova analiza (Podrum)', () => click(/^Nova analiza$/), 1100, 'Analiza: čaše'); await back('Analiza: čaše'); await back('Analiza: čaše');

  console.log('S9 Kartice redom pa natrag'); await fresh(null, 'S9');
  await step('kartica Podrum', () => tab(2), 1100, 'Podrum'); await step('kartica Traži', () => tab(1), 1100, 'Traži'); await back('Analiza: čaše'); await back('Analiza: čaše'); await back('Analiza: čaše');

  console.log('S10 Spremanje analize iz Analize');
  await fresh(() => { const { useApp, DEMO_REVIEWS } = window.__bat; const r = DEMO_REVIEWS[0]; const s = useApp.getState(); s.startReview(r.wineId); useApp.setState({ reviewOpen: true }); useApp.setState({ draft: { ...useApp.getState().draft, year: '2021', alcohol: '13', price: 'p2', values: r.values, rating: 4 } }); }, 'S10');
  const w10 = await where(); console.log('    otvoreno'.padEnd(38), '→', w10 + check('S10 otvoreno', w10, 'urednik analize (/)'));
  await step('Spremi analizu', () => click(/^Spremi analizu$/), 1500);
  console.log('    gumbi:', await p.evaluate(() => [...document.querySelectorAll('[role=button]')].filter(e => !e.closest('[inert]') && e.checkVisibility() && !e.closest('[aria-hidden="true"]')).map(e => (e.innerText || e.getAttribute('aria-label') || '').replace(/\n/g,' ')).filter(Boolean).slice(-10).join(' | ').slice(0, 400)));
    console.log('    tekst:', (await p.evaluate(() => document.body.innerText.split('\n').filter(l => /javn|privat|ocjen|spremi/i.test(l)).slice(0, 4).join(' | '))));
  for (const re of [/^Javno$/, /^Spremi javno$/, /javno/i]) { try { await click(re); await p.waitForTimeout(1200); break; } catch {} }
  console.log('    vidljivo:', await p.evaluate(() => [...document.querySelectorAll('[role=button]')].filter(e => !e.closest('[inert]') && e.checkVisibility() && !e.closest('[aria-hidden="true"]')).map(e => e.innerText || e.getAttribute('aria-label')).filter(Boolean).slice(-8).join(' | ').slice(0, 300)));
  const w10b = await where(); console.log('    nakon spremanja'.padEnd(38), '→', w10b + check('S10 nakon spremanja', w10b, 'stranica vina'));
  await back('Analiza: čaše'); await back('Analiza: čaše'); await outside();
  }
  console.log('neuspjelo:', fail.length ? fail : 'ništa'); console.log('errors', errs); await b.close();
  if (fail.length || errs.length) process.exitCode = 1;
})();
