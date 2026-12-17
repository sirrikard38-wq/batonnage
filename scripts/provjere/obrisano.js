// Brisanje započete analize na mjestu: „Obrisano · Vrati” u istoj kućici, vraćanje na isto mjesto, glatko gašenje nakon isteka
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; setInterval(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 70, gamma: 0 })), 100); });
  await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(2200); await p.touchscreen.tap(195, 400); await p.waitForTimeout(1800);
  // četiri započete analize: A (trenutna), B, C, D
  await p.evaluate(() => { const s = window.__bat.useApp.getState(); for (const [id, note] of [['demo-malvazija', 'd'], ['demo-plavac', 'c'], ['demo-posip', 'b'], ['demo-grasevina', 'a']]) { s.startReview(id); window.__bat.useApp.getState().setDraft({ notes: note }); } window.__bat.useApp.setState({ reviewOpen: false }); });
  await p.waitForTimeout(1200);
  // stanje kućica: naziv (ili „Obrisano”), položaj i prozirnost
  const cells = () => p.evaluate(() => { const label = [...document.querySelectorAll('[dir=auto]')].find((e) => (e.innerText || '').trim() === 'NASTAVI ANALIZU' && e.checkVisibility({ opacityProperty: true })); if (!label) return 'nema popisa'; const grid = label.parentElement.nextElementSibling; return [...grid.children].map((c) => { const q = c.getBoundingClientRect(); const open = c.querySelector('[role=button][aria-label^="Nastavi analizu"]'); const liveOp = Number(getComputedStyle(c.children[0]).opacity); const goneOp = Number(getComputedStyle(c.children[1]).opacity); const name = (open.getAttribute('aria-label') || '').replace('Nastavi analizu: ', ''); return `${name}${goneOp > 0.5 ? ' [Obrisano·Vrati]' : ''}@${Math.round(q.left)},${Math.round(q.top - grid.getBoundingClientRect().top)} š${Math.round(q.width)} živo${liveOp.toFixed(2)}/obr${goneOp.toFixed(2)} kućica${Number(getComputedStyle(c).opacity).toFixed(2)}`; }); });
  const store = () => p.evaluate(() => { const s = window.__bat.useApp.getState(); return [s.draft.wineId, ...s.drafts.map((d) => d.wineId)].map((x) => String(x).replace('demo-', '')).join(' > '); });
  const tapBtn = async (re) => { const pt = await p.evaluate((src) => { const r = new RegExp(src); const e = [...document.querySelectorAll('[role=button]')].find((x) => r.test(x.getAttribute('aria-label') || '') && x.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !x.closest('[aria-hidden="true"]')); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, re.source); if (!pt) { console.log('   (nema gumba ' + re.source + ')'); return false; } await p.touchscreen.tap(pt[0], pt[1]); return true; };
  console.log('0) početak:', await store()); (await cells()).forEach((c) => console.log('     ', c));
  // 1) obriši drugu (Pošip): na istom mjestu „Obrisano · Vrati”
  await tapBtn(/^Obriši započetu analizu: Pošip$/);
  await p.waitForTimeout(120); console.log('1) 120 ms nakon dodira na čašu (prijelaz u tijeku):'); (await cells()).slice(0, 2).forEach((c) => console.log('     ', c));
  await p.waitForTimeout(600); console.log('   nakon prijelaza:', await store()); (await cells()).forEach((c) => console.log('     ', c));
  await p.screenshot({ path: 'obrisano-1.png', clip: { x: 0, y: 150, width: 390, height: 190 } });
  // 2) Vrati: natrag na isto mjesto
  await tapBtn(/^Vrati analizu: Pošip$/); await p.waitForTimeout(700);
  console.log('2) nakon „Vrati”:', await store()); (await cells()).forEach((c) => console.log('     ', c));
  // 3) obriši prvu (trenutnu) i treću, vrati prvu
  await tapBtn(/^Obriši započetu analizu: Graševina$/); await p.waitForTimeout(300); await tapBtn(/^Obriši započetu analizu: Plavac/); await p.waitForTimeout(700);
  console.log('3) obrisane prva i treća:', await store()); (await cells()).forEach((c) => console.log('     ', c));
  await p.screenshot({ path: 'obrisano-2.png', clip: { x: 0, y: 150, width: 390, height: 190 } });
  await tapBtn(/^Vrati analizu: Graševina$/); await p.waitForTimeout(700);
  console.log('   vraćena prva:', await store()); (await cells()).forEach((c) => console.log('     ', c));
  // 4) treća se ne vraća: nakon isteka se glatko ugasi i nestane
  const t0 = Date.now(); const fade = [];
  while (Date.now() - t0 < 7600) { await p.waitForTimeout(110); const c = await cells(); const x = Array.isArray(c) ? c.find((q) => /Plavac/.test(q)) : null; fade.push(x ? Number(/kućica([\d.]+)/.exec(x)[1]) : -1); }
  const seq = fade.filter((v, i) => i === 0 || v !== fade[i - 1]);
  console.log('4) prozirnost kućice „Plavac” do nestanka (−1 = maknuta):', seq.join(' → '));
  console.log('   na kraju:', await store()); (await cells()).forEach((c) => console.log('     ', c));
  console.log('errors', errs); await b.close();
})();
