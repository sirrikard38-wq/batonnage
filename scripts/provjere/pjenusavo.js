// Postavke, „Boja teme”: gornji redak bira boju, a „Pjenušavo” je ispod, u svojem retku – prekidač koji mjehuriće dodaje
// bilo kojoj boji (vlasnik, 22. 12. 2026.).
// 1. stari zapis u kojem je Pjenušavo bilo boja postane Bijelo + Pjenušavo;
// 2. uz svaku boju: dodir pali i gasi samo mjehuriće (boja ostaje), promjena boje ne dira mjehuriće; upaljeno ih stvara,
//    ugašeno ih makne; izbor ostaje i nakon ponovnog ulaska;
// 3. raspored na širinama 320–430 px i sa svim veličinama slova: vrste su u jednom retku, ispod njih nijanse, Pjenušavo samo u svojem, ništa se
//    ne preklapa ni ne izlazi.
// Izlaz s kodom 1 ako nešto ne valja.
// Pokretanje (STRESS gradnja poslužena na /batonnage/), oko 60 s:
//   NODE_PATH=$(npm root -g) node scripts/provjere/pjenusavo.js [port] [mapa za snimke]
const { chromium, devices } = require('playwright');
const fs = require('fs');
const PORT = process.argv[2] || '8767';
const OUT = process.argv[3];
const URL = `http://localhost:${PORT}/batonnage/podrum`;
const COLOURS = [['bijelo', 'Bijelo'], ['rose', 'Rosé'], ['crno', 'Crno'], ['desertno', 'Desertno']];
const bad = [];
const expect = (name, ok, more = '') => {
  console.log(`${ok ? 'u redu ' : 'GREŠKA '} ${name}${more ? '  ' + more : ''}`);
  if (!ok) bad.push(name + (more ? ` (${more})` : ''));
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const state = (p) => p.evaluate(() => { const s = window.__bat.useApp.getState(); return { accent: s.accent, sparkling: s.sparkling }; });

async function page(b, size, before) {
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: size, screen: size, deviceScaleFactor: OUT ? 2 : 1 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => bad.push('greška na stranici: ' + e.message));
  await p.addInitScript(() => {
    const ok = () => Promise.resolve('granted');
    if (window.DeviceOrientationEvent) window.DeviceOrientationEvent.requestPermission = ok;
    if (window.DeviceMotionEvent) window.DeviceMotionEvent.requestPermission = ok;
  });
  if (before) await p.addInitScript(before);
  await p.goto(URL);
  await wait(6500);
  return p;
}
async function openSettings(p) {
  await p.getByRole('button', { name: /^Postavke$/ }).first().click();
  await wait(2600);
  await p.locator('[aria-label="Boja teme: Pjenušavo"]').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await wait(300);
}
const tap = async (p, name) => { await p.locator(`[aria-label="Boja teme: ${name}"]`).click(); await wait(700); };
const bubbles = (p) => p.evaluate(() => window.__pjena.count);

async function behaviour(b) {
  // zapis kakav je spremala prijašnja inačica (6): boja teme „pjenusavo”
  const p = await page(b, { width: 390, height: 844 }, () => {
    if (localStorage.getItem('batonnage-v1')) return;
    localStorage.setItem('batonnage-v1', JSON.stringify({ split: 1, version: 6, keys: ['accent', 'lang'] }));
    localStorage.setItem('batonnage-v1:accent', '"pjenusavo"');
    localStorage.setItem('batonnage-v1:lang', '"hr"');
  });
  const s0 = await state(p);
  expect('stari izbor „Pjenušavo” postane Bijelo + Pjenušavo', s0.accent === 'bijelo' && s0.sparkling === true, JSON.stringify(s0));
  await openSettings(p);
  for (const [id, name] of COLOURS) {
    await tap(p, name);
    let s = await state(p);
    expect(`${name}: boja se promijeni, mjehurići ostanu upaljeni`, s.accent === id && s.sparkling);
    const n = await bubbles(p);
    await wait(5300); // (svaka ispuna rodi mjehurić svakih 1,9–5 s)
    const born = (await bubbles(p)) - n;
    expect(`${name}: mjehurići se dižu`, born > 0, `${born} u 5,3 s`);
    if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await p.screenshot({ path: `${OUT}/${id}-pjenusavo.png` }); }
    await tap(p, 'Pjenušavo');
    s = await state(p);
    const m = await bubbles(p);
    await wait(1600);
    expect(`${name}: dodir ugasi samo mjehuriće`, s.accent === id && !s.sparkling && (await bubbles(p)) === m);
    if (OUT) await p.screenshot({ path: `${OUT}/${id}.png` });
    await tap(p, 'Pjenušavo');
    s = await state(p);
    expect(`${name}: drugi dodir ih opet upali`, s.accent === id && s.sparkling);
  }
  await wait(600);
  await p.reload();
  await wait(6500);
  const s1 = await state(p);
  expect('izbor ostaje i nakon ponovnog ulaska', s1.accent === 'desertno' && s1.sparkling, JSON.stringify(s1));
}

async function layout(b, width) {
  const p = await page(b, { width, height: 844 });
  await openSettings(p);
  for (const scale of [0, 10, 20, 35]) {
    await p.evaluate((k) => window.__bat.useApp.getState().setTextScale(k), scale);
    await wait(500);
    const r = await p.evaluate(() => [...document.querySelectorAll('[aria-label^="Boja teme: "]')].map((e) => { const q = e.getBoundingClientRect(); const t = e.querySelector('div[dir=auto], span') || e; const u = t.getBoundingClientRect(); return { fs: getComputedStyle(t).fontSize.replace('px', ''), n: e.getAttribute('aria-label').slice(11), l: q.left, r: q.right, t: q.top, b: q.bottom, cut: t.scrollWidth > t.clientWidth + 1 || u.right > q.right || u.left < q.left }; }));
    const foam = r.find((x) => x.n === 'Pjenušavo');
    // vrste su u jednom retku; ispod njih (24. 12.) nijanse odabrane vrste, pa Pjenušavo
    const rest = r.filter((x) => COLOURS.some((c) => c[1] === x.n));
    const hues = r.filter((x) => x !== foam && !rest.includes(x));
    const under = hues.length >= 4 && hues.every((x) => rest.every((y) => y.b <= x.t) && x.b <= (foam ? foam.t : 0));
    if (!foam) { expect(`širina ${width}, slova +${scale} %`, false, 'nema gumba Pjenušavo'); continue; }
    const lines = [...new Set(rest.map((x) => Math.round(x.t)))].length;
    const alone = rest.every((x) => x.b <= foam.t);
    const clean = r.every((x) => !x.cut && x.l >= 0 && x.r <= width) && r.every((x, i) => r.every((y, j) => i === j || x.r <= y.l || y.r <= x.l || x.b <= y.t || y.b <= x.t));
    expect(`širina ${width}, slova +${scale} %`, alone && clean && under && lines === 1 && rest.length === 4, `nijansi ${hues.length}${under ? '' : ' (NISU između vrsta i Pjenušavog)'}, vrste u ${lines} ${lines === 1 ? 'retku' : 'retka'}, slova ${rest[0].fs} px, Pjenušavo ${alone ? 'ispod njih, samo' : 'NIJE samo u retku'}`);
    if (OUT) await p.screenshot({ path: `${OUT}/w${width}-${scale}.png` });
  }
}

(async () => {
  const b = await chromium.launch();
  await Promise.all([behaviour(b), (async () => { for (const w of [320, 375]) await layout(b, w); })(), (async () => { for (const w of [390, 430]) await layout(b, w); })()]);
  await b.close();
  if (bad.length) {
    console.log('\nNE VALJA:\n- ' + bad.join('\n- '));
    process.exit(1);
  }
  console.log('\nPjenušavo je prekidač uz bilo koju boju teme.');
})();
