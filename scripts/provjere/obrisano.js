// Brisanje započete analize na mjestu: „Obrisano · Vrati” u istoj kućici, vraćanje na isto mjesto, glatko gašenje nakon isteka
// (Na novoj kartici Analiza popis „Nastavi analizu” stoji ispod dviju velikih čaša, pa njegov drugi redak može biti
// ispod donje trake s karticama – gumb se zato prije dodira dovede u vidljivi dio, inače bi dodir pogodio karticu Traži.)
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; setInterval(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 70, gamma: 0 })), 100); });
  await p.goto(`http://localhost:${process.argv[2] || 8781}/batonnage/`); await p.waitForTimeout(6500);
  // četiri započete analize: A (trenutna), B, C, D
  await p.evaluate(() => { const s = window.__bat.useApp.getState(); for (const [id, note] of [['demo-malvazija', 'd'], ['demo-plavac', 'c'], ['demo-posip', 'b'], ['demo-grasevina', 'a']]) { s.startReview(id); window.__bat.useApp.getState().setDraft({ notes: note }); } window.__bat.useApp.setState({ reviewOpen: false }); });
  await p.waitForTimeout(1200);
  // stanje kućica: naziv (ili „Obrisano”), položaj i prozirnost
  const cells = () => p.evaluate(() => {
    const btn0 = [...document.querySelectorAll('[role=button]')].find((e) => /^(Nastavi analizu|Vrati analizu): /.test(e.getAttribute('aria-label') || '') && e.getClientRects().length && !e.closest('[inert]'));
    if (!btn0) return 'nema popisa';
    let grid = btn0; while (getComputedStyle(grid).flexWrap !== 'wrap') grid = grid.parentElement;
    const op = (e) => (e ? Number(getComputedStyle(e).opacity) : 0);
    return [...grid.children].map((c) => {
      const q = c.getBoundingClientRect(); const open = c.querySelector('[aria-label^="Nastavi analizu"]'); const un = c.querySelector('[aria-label^="Vrati analizu"]');
      const liveOp = op(open.parentElement), goneOp = un ? op(un.parentElement) : 0;
      return `${open.getAttribute('aria-label').replace('Nastavi analizu: ', '')}${goneOp > 0.5 ? ' [Obrisano·Vrati]' : ''}@${Math.round(q.left)},${Math.round(q.top - grid.getBoundingClientRect().top)} š${Math.round(q.width)} živo${liveOp.toFixed(2)}/obr${goneOp.toFixed(2)} kućica${op(c).toFixed(2)}`;
    });
  });
  const store = () => p.evaluate(() => { const s = window.__bat.useApp.getState(); return [s.draft.wineId, ...s.drafts.map((d) => d.wineId)].map((x) => String(x).replace('demo-', '')).join(' > '); });
  // gumb po nazivu; ako nije cijeli u vidljivom dijelu (ispod naslova, iznad donje trake), prvo se pomakne u sredinu
  const btnAt = (src) => p.evaluate((src) => { const r = new RegExp(src); const e = [...document.querySelectorAll('[role=button]')].find((x) => r.test(x.getAttribute('aria-label') || '') && x.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !x.closest('[aria-hidden="true"]')); if (!e) return null; const bar = document.querySelector('[role=tab]'); const bottom = bar ? bar.getBoundingClientRect().top - 4 : innerHeight; const q = e.getBoundingClientRect(); const shown = q.top >= 60 && q.bottom <= bottom; return [q.left + q.width / 2, q.top + q.height / 2, shown]; }, src);
  const tapBtn = async (re) => { let pt = await btnAt(re.source); if (pt && !pt[2]) { await p.evaluate((src) => { const r = new RegExp(src); const e = [...document.querySelectorAll('[role=button]')].find((x) => r.test(x.getAttribute('aria-label') || '') && x.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !x.closest('[aria-hidden="true"]')); e.scrollIntoView({ block: 'center' }); }, re.source); await p.waitForTimeout(400); pt = await btnAt(re.source); } if (!pt) { console.log('   (nema gumba ' + re.source + ')'); return false; } await p.touchscreen.tap(pt[0], pt[1]); return true; };
  // ispis kućica (ili „nema popisa”, ako popis nije vidljiv) – vraća popis kućica za provjere
  const show = async (n) => { const c = await cells(); if (!Array.isArray(c)) { console.log('      ', c); return []; } c.slice(0, n).forEach((x) => console.log('     ', x)); return c; };
  const fail = []; const expect = (name, cond) => { console.log('   ' + (cond ? 'OK   ' : 'FAIL ') + name); if (!cond) fail.push(name); };
  // kućica: naziv, je li obrisana (stoji „Obrisano · Vrati”) i mjesto u popisu
  const cell = (list, name) => { const c = list.find((x) => x.startsWith(name)); return c ? { gone: c.includes('[Obrisano·Vrati]'), at: /@(-?\d+,-?\d+)/.exec(c)[1] } : null; };
  console.log('0) početak:', await store()); const c0 = await show();
  const at0 = Object.fromEntries(['Graševina', 'Pošip', 'Plavac mali', 'Malvazija'].map((n) => [n, cell(c0, n)?.at]));
  expect('četiri započete analize, redom', (await store()) === 'grasevina > posip > plavac > malvazija' && c0.length === 4);
  // 1) obriši drugu (Pošip): na istom mjestu „Obrisano · Vrati”
  await tapBtn(/^Obriši započetu analizu: Pošip$/);
  await p.waitForTimeout(120); console.log('1) 120 ms nakon dodira na čašu (prijelaz u tijeku):'); await show(2);
  await p.waitForTimeout(600); console.log('   nakon prijelaza:', await store()); const c1 = await show();
  expect('obrisani Pošip: „Obrisano · Vrati” na istom mjestu', (await store()) === 'grasevina > plavac > malvazija' && cell(c1, 'Pošip')?.gone && cell(c1, 'Pošip')?.at === at0['Pošip']);
  await p.screenshot({ path: 'obrisano-1.png', clip: { x: 0, y: 150, width: 390, height: 190 } });
  // 2) Vrati: natrag na isto mjesto
  await tapBtn(/^Vrati analizu: Pošip$/); await p.waitForTimeout(700);
  console.log('2) nakon „Vrati”:', await store()); const c2 = await show();
  expect('„Vrati”: Pošip opet na istom mjestu', (await store()) === 'grasevina > posip > plavac > malvazija' && cell(c2, 'Pošip')?.gone === false && cell(c2, 'Pošip')?.at === at0['Pošip']);
  // 3) obriši prvu (trenutnu) i treću, vrati prvu
  await tapBtn(/^Obriši započetu analizu: Graševina$/); await p.waitForTimeout(300); await tapBtn(/^Obriši započetu analizu: Plavac/); await p.waitForTimeout(700);
  console.log('3) obrisane prva i treća:', await store()); const c3 = await show();
  expect('obrisane prva i treća: obje „Obrisano · Vrati” na svojim mjestima', (await store()) === 'null > posip > malvazija' && cell(c3, 'Graševina')?.gone && cell(c3, 'Graševina')?.at === at0['Graševina'] && cell(c3, 'Plavac mali')?.gone && cell(c3, 'Plavac mali')?.at === at0['Plavac mali']);
  await p.screenshot({ path: 'obrisano-2.png', clip: { x: 0, y: 150, width: 390, height: 190 } });
  await tapBtn(/^Vrati analizu: Graševina$/); await p.waitForTimeout(700);
  console.log('   vraćena prva:', await store()); const c3b = await show();
  expect('vraćena prva: Graševina opet prva, na istom mjestu', (await store()) === 'grasevina > posip > malvazija' && cell(c3b, 'Graševina')?.gone === false && cell(c3b, 'Graševina')?.at === at0['Graševina']);
  // 4) treća se ne vraća: nakon isteka se glatko ugasi i nestane
  const t0 = Date.now(); const fade = [];
  while (Date.now() - t0 < 11000) { await p.waitForTimeout(60); const c = await cells(); const x = Array.isArray(c) ? c.find((q) => /Plavac/.test(q)) : null; fade.push(x ? Number(/kućica([\d.]+)/.exec(x)[1]) : -1); }
  const seq = fade.filter((v, i) => i === 0 || v !== fade[i - 1]);
  console.log('4) prozirnost kućice „Plavac” do nestanka (−1 = maknuta):', seq.join(' → '));
  console.log('   na kraju:', await store()); const c4 = await show();
  // glatko: kućica prođe kroz nekoliko razina prozirnosti prije nego što nestane
  const steps = seq.filter((v) => v > 0 && v < 1).length;
  expect(`„Plavac” se glatko ugasi (međurazina: ${steps}) i nestane`, steps >= 3 && seq[seq.length - 1] === -1);
  // (sama u svojem redu stoji u sredini)
  const mv = c4.find((x) => x.startsWith('Malvazija')) || ''; const mid = Number(/@(-?\d+),/.exec(mv)?.[1]) + Number(/ š(\d+)/.exec(mv)?.[1]) / 2;
  expect(`na kraju: tri analize, Malvazija u drugom redu u sredini (${mid} od 390)`, (await store()) === 'grasevina > posip > malvazija' && c4.length === 3 && Math.abs(mid - 195) <= 1.5 && cell(c4, 'Malvazija')?.at.split(',')[1] === at0['Plavac mali'].split(',')[1]);
  console.log('neuspjelo:', fail.length ? fail : 'ništa'); console.log('errors', errs); await b.close();
  if (fail.length || errs.length) process.exitCode = 1;
})();
