// Prima li aplikacija dodire nakon svakog ulaska i povratka: traži elemente koji su ostali „neaktivni” (`inert`) iako
// oznake više nema ni na njima ni iznad njih.
// Zašto: 25. 12. 2026. – Chromium elementu koji je prije bio animiran (`el.animate`) zna vratiti stari, zapamćeni stil u
// kojem je zaslon još bio neaktivan (ispod otvorene stranice). Događa se kad u međuvremenu počisti memoriju, dakle
// nasumično: u oko 15 % prvih povrataka sa stranice vina cijela aplikacija, i donja traka, prestane primati dodire.
// Ovdje se memorija čisti namjerno prije svakog koraka, pa se kvar vidi svaki put. Animacije zato idu kroz `play` (components/play.ts).
// Pokretanje (STRESS gradnja poslužena na /batonnage/):
//   NODE_PATH=$(npm root -g) node scripts/provjere/smrznuto.js [port] [1 = stranice iznad kartica | 2 = analiza | 3 = započete analize i Traži]
// (svaki dio ~40 s, mogu ići istodobno). Izlaz s kodom 1 ako ijedan element ostane neaktivan.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const [, , PORT = '8767', PART = '1'] = process.argv;

// sve animacije elemenata moraju ići kroz `play` – osim ukrasa koji dodir ne primaju ni inače
const DECOR = ['play.ts', 'LiveBackground.tsx', 'Puddle.tsx', 'pjena.tsx'];
const src = path.join(__dirname, '../../src');
const raw = fs.readdirSync(src, { recursive: true }).filter((f) => /\.tsx?$/.test(f) && !DECOR.includes(path.basename(f)))
  .flatMap((f) => fs.readFileSync(path.join(src, f), 'utf8').split('\n').flatMap((l, i) => (/\.animate\??\.?\(/.test(l) ? [`${f}:${i + 1}`] : [])));

(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--expose-gc'] });
  const p = await (await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })).newPage();
  let bad = 0;
  p.on('pageerror', (e) => { bad++; console.log('GREŠKA U APLIKACIJI', e.message); });
  await p.addInitScript(() => {
    const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok;
    window.__savjeti = { only: 'nema' };
    const here = (e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.left + r.width / 2 > 0 && r.left + r.width / 2 < innerWidth && !e.closest('[inert]') && getComputedStyle(e).visibility !== 'hidden'; };
    window.__p = {
      klik: (q) => { const e = [...document.querySelectorAll(q)].find(here); if (!e) return false; e.click(); return true; },
      // najviši elementi koji su neaktivni bez oznake (svi ispod njih su onda također)
      zaostali: () => [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).interactivity === 'inert' && !e.closest('[inert]') && getComputedStyle(e.parentElement).interactivity !== 'inert')
        .map((e) => { const r = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()} ${Math.round(r.width)}×${Math.round(r.height)}${e.querySelector('[role="tab"]') ? ' (cijela aplikacija s donjom trakom)' : ''} „${(e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').slice(0, 40)}”`; }),
    };
  });
  await p.goto(`http://localhost:${PORT}/batonnage/`); await p.waitForTimeout(6600);
  if (!(await p.evaluate(() => CSS.supports('interactivity', 'inert') && typeof gc === 'function'))) { console.log('ovaj preglednik ne zna `interactivity` ili nema `gc`'); process.exit(1); }
  await p.evaluate(() => { const { useApp, DEMO_REVIEWS } = window.__bat; useApp.setState({ hints: false, myReviews: DEMO_REVIEWS.slice(0, 6).map((r, i) => ({ ...r, id: 'x' + i, public: true })) }); });
  const wait = (ms) => p.waitForTimeout(ms);
  const smece = async () => { for (let i = 0; i < 3; i++) { await p.evaluate(() => gc({ type: 'major', execution: 'sync' })); await wait(40); } };
  let n = 0;
  const step = async (name, act, ms = 1500) => {
    await smece();
    const ok = await act(); await wait(ms);
    const z = await p.evaluate(() => window.__p.zaostali()); n++;
    if (ok === false) { bad++; console.log(`✗ ${name}: nema se što dodirnuti`); } else if (z.length) { bad++; console.log(`✗ ${name}: ne prima dodire – ${z.slice(0, 3).join(' | ')}${z.length > 3 ? ` i još ${z.length - 3}` : ''}`); } else console.log(`✓ ${name}`);
  };
  const click = (q) => () => p.evaluate((q) => window.__p.klik(q), q);
  const mark = (at) => click(`[data-savjet="${at}"]`);
  const tab = (at) => click(`[data-savjet="kartica-${at}"]`);
  const back = click('[aria-label="Natrag"]');
  const native = async () => { await p.evaluate(() => history.back()); return true; };
  const drafts = (k) => p.evaluate((k) => { const { useApp, DEMO_WINES } = window.__bat; const w = DEMO_WINES.slice(0, k); useApp.setState({ drafts: w.map((x, i) => ({ ...useApp.getState().draft, id: 'proba-' + i, wineId: x.id, level: 2, values: { a: ['1'] }, updatedAt: Date.now() - i * 1000 })) }); }, k);

  if (PART === '1') {
    for (const [k, go] of [['natrag (gumb)', back], ['natrag (sustav)', native]]) {
      await step('Traži', tab('trazi')); await step('  stranica vina', mark('vino'), 1900); await step(`  ${k}`, go); await step('Podrum', tab('podrum'));
      await step('  Akademija', mark('akademija'), 1900); await step(`  ${k}`, go); await step('  Kviz', mark('kviz'), 1900); await step(`  ${k}`, go);
    }
  } else if (PART === '2') {
    await drafts(2); await step('Analiza', tab('index'));
    await step('nova analiza', mark('nova-casa'), 1900);
    for (const c of ['Mirisno', 'Okusno', 'Zaključno', 'Vidno']) await step(`  ${c}`, click(`[aria-label="${c}"]`));
    await step('  Akademija iz analize', async () => { await p.evaluate(() => window.__p.klik('[aria-label^="Refleksij"], [aria-label^="Bistrina"], [aria-expanded="false"]')); await wait(500); return p.evaluate(() => { const e = [...document.querySelectorAll('[role="button"], [role="link"]')].find((x) => /akademij/i.test((x.getAttribute('aria-label') || '') + x.innerText) && !x.closest('[inert]') && x.getBoundingClientRect().width > 4); if (!e) return false; e.click(); return true; }); }, 1900);
    await step('  natrag u analizu', native);
    for (const c of ['Mirisno', 'Okusno', 'Vidno']) await step(`  ${c}`, click(`[aria-label="${c}"]`));
    await step('natrag na popis', back); await step('Podrum', tab('podrum')); await step('Analiza', tab('index'));
  } else {
    await drafts(6); await step('Analiza sa 6 započetih', tab('index'));
    const obrisi = () => p.evaluate(() => window.__p.klik('[aria-label^="Obriši"], [aria-label^="Ukloni"], [aria-label^="Makni"]'));
    await step('  obriši jednu', obrisi, 1600); await wait(10500); await step('  ostale su se pomaknule', async () => true);
    await step('Traži', tab('trazi')); await step('  stranica vina', mark('vino'), 1900); await step('  natrag', back); await step('Analiza', tab('index'));
    await step('  obriši još jednu', obrisi, 1600); await wait(10500); await step('  ostale su se pomaknule', async () => true);
  }
  if (PART === '1') { if (raw.length) { bad++; console.log(`✗ animacija mimo \`play\`: ${raw.join(', ')}`); } else console.log('✓ sve animacije idu kroz `play`'); }
  await b.close(); console.log(bad ? `NE VALJA (${bad})` : `SVE U REDU (${n} koraka)`); process.exit(bad ? 1 : 0);
})();
