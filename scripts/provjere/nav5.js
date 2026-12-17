// Revizija „natrag”: svi glavni putovi kroz aplikaciju, natrag u pregledniku/mobitelu i gumbom ←.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); let ctx, p; const errs = [];
  const vis = (re) => p.evaluate((src) => { const r = new RegExp(src); return [...document.querySelectorAll('[dir="auto"],[role=button],[role=heading]')].some(e => r.test(e.innerText || '') && !e.closest('[inert]') && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[aria-hidden="true"]') && (() => { const q = e.getBoundingClientRect(); return q.bottom > 0 && q.top < innerHeight && q.right > 0 && q.left < innerWidth; })()); }, re.source);
  const where = async () => {
    const path = await p.evaluate(() => location.pathname.replace('/batonnage', '') || '/');
    let what = '?';
    if (await vis(/^Spremi analizu$/)) what = 'urednik analize';
    else if (await vis(/Odaberi ili dodaj/)) what = 'Analiza: popis vina';
    else if (await vis(/^Traži vina$/)) what = 'Traži';
    else if (await vis(/^Moj podrum$/)) what = 'Podrum';
    else if (/vino\//.test(path)) what = 'stranica vina';
    else if (/skola/.test(path)) what = 'Škola';
    else if (/kviz/.test(path)) what = 'Kviz';
    else if (/analiza\//.test(path)) what = 'pregled analize';
    return what + ' (' + path + ')';
  };
  const step = async (label, fn, ms = 1100) => { await fn(); await p.waitForTimeout(ms); console.log('   ', label.padEnd(34), '→', await where()); };
  const back = () => step('natrag (mobitel)', () => p.goBack().catch(() => null));
  const click = (re) => p.evaluate((src) => { const r = new RegExp(src); const e = [...document.querySelectorAll('[role=button],[role=tab],a')].find(e => (r.test(e.getAttribute('aria-label') || '') || r.test(e.innerText || '')) && !e.closest('[inert]') && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[aria-hidden="true"]')); if (!e) throw new Error('nema: ' + src); e.click(); }, re.source);
  const tab = (i) => p.locator('[role=tab]').nth(i).click();
  const fresh = async (setup) => { if (ctx) await ctx.close(); ctx = await b.newContext({ ...devices['Pixel 7'] }); p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(2500); await p.touchscreen.tap(5, 5); await p.waitForTimeout(900); if (setup) { await p.evaluate(setup); await p.waitForTimeout(800); } console.log('    start'.padEnd(38), '→', await where()); };
  const left = async () => { const u = p.url(); return u.includes('localhost:8766/batonnage') ? '' : ' [IZAŠAO IZ APLIKACIJE]'; };
  const reviews = () => { const { useApp, DEMO_REVIEWS } = window.__bat; useApp.setState({ myReviews: DEMO_REVIEWS.slice(0, 5).map((r, i) => ({ ...r, id: 'x' + i, mine: true })) }); };

  console.log('S1 Analiza: nova analiza i natrag'); await fresh();
  await step('+ Nova analiza', () => click(/^\+ Nova analiza$/)); await back(); await back(); console.log('    (preglednik)', p.url(), await left());

  console.log('S2 Otvorena analiza, šetnja po karticama, natrag'); await fresh();
  await step('+ Nova analiza', () => click(/^\+ Nova analiza$/)); await step('kartica Traži', () => tab(1)); await step('kartica Podrum', () => tab(2));
  await back(); await back(); await back(); await back();

  console.log('S3 Traži → vino → nova analiza vina'); await fresh();
  await step('kartica Traži', () => tab(1)); await step('vino Graševina', () => click(/^Graševina/));
  await step('Nova analiza ovog vina', () => click(/Nova analiza ovog vina/)); await back(); await back(); await back();

  console.log('S4 Traži → vino → gumb ←'); await fresh();
  await step('kartica Traži', () => tab(1)); await step('vino Pošip', () => click(/^Pošip/)); await step('gumb ← ', () => click(/^Natrag$/));

  console.log('S5 Podrum → Škola → Kviz'); await fresh();
  await step('kartica Podrum', () => tab(2)); await step('Škola vina', () => click(/^Škola vina/)); await step('Kviz', () => click(/kviz/i)); await back(); await back(); await back();

  console.log('S6 Podrum → moja analiza'); await fresh(reviews);
  await step('kartica Podrum', () => tab(2)); await step('moja analiza', () => p.evaluate(() => [...document.querySelectorAll('[role=button]')].filter(e => !e.closest('[inert]') && e.checkVisibility() && /Javno|Privatno/.test(e.innerText) && e.innerText.length > 30).pop().click())); await back(); await back();

  console.log('S7 Analiza → kviz podsjetnik'); await fresh();
  await step('podsjetnik na kviz', () => click(/Današnji kviz/)); await back(); await back();

  console.log('S8 Podrum (prazan) → Nova analiza'); await fresh();
  await step('kartica Podrum', () => tab(2)); await step('Nova analiza (Podrum)', () => click(/^Nova analiza$/)); await back(); await back();

  console.log('S9 Kartice redom pa natrag'); await fresh();
  await step('kartica Podrum', () => tab(2)); await step('kartica Traži', () => tab(1)); await back(); await back(); await back();

  console.log('S10 Spremanje analize iz Analize');
  await fresh(() => { const { useApp, DEMO_REVIEWS } = window.__bat; const r = DEMO_REVIEWS[0]; const s = useApp.getState(); s.startReview(r.wineId); useApp.setState({ reviewOpen: true }); useApp.setState({ draft: { ...useApp.getState().draft, year: '2021', alcohol: '13', price: 'p2', values: r.values, rating: 4 } }); });
  console.log('    otvoreno'.padEnd(38), '→', await where());
  await step('Spremi analizu', () => click(/^Spremi analizu$/), 1500);
  console.log('    gumbi:', await p.evaluate(() => [...document.querySelectorAll('[role=button]')].filter(e => !e.closest('[inert]') && e.checkVisibility() && !e.closest('[aria-hidden="true"]')).map(e => (e.innerText || e.getAttribute('aria-label') || '').replace(/\n/g,' ')).filter(Boolean).slice(-10).join(' | ').slice(0, 400)));
    console.log('    tekst:', (await p.evaluate(() => document.body.innerText.split('\n').filter(l => /javn|privat|ocjen|spremi/i.test(l)).slice(0, 4).join(' | '))));
  for (const re of [/^Javno$/, /^Spremi javno$/, /javno/i]) { try { await click(re); await p.waitForTimeout(1200); break; } catch {} }
  console.log('    vidljivo:', await p.evaluate(() => [...document.querySelectorAll('[role=button]')].filter(e => !e.closest('[inert]') && e.checkVisibility() && !e.closest('[aria-hidden="true"]')).map(e => e.innerText || e.getAttribute('aria-label')).filter(Boolean).slice(-8).join(' | ').slice(0, 300)));
  console.log('    nakon spremanja'.padEnd(38), '→', await where());
  await back(); await back(); console.log('    ', p.url(), await left());
  console.log('errors', errs); await b.close();
})();
