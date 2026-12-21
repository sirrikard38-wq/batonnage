// Nova analiza: svaka od 10 čaša mora se nacrtati svojim oblikom (pozadinska čaša na vrhu stranice).
// Klikne svaku čašu u redu „Čaša”, provjeri da je odabir spremljen (draft.glass) i da pozadinska čaša crta baš taj
// oblik (window.__vino().kind, STRESS gradnja), te da su svi oblici različiti. Izlaz s kodom 1 ako ijedna ne valja.
// Pokretanje (STRESS gradnja poslužena na /batonnage/): NODE_PATH=$(npm root -g) node scripts/provjere/case-oblik.js [port]
const { chromium, devices } = require('playwright');
const PORT = process.argv[2] || '8767';
// id čaše (data/glasses.ts) → oblik koji se mora crtati (kind u data/glasses.ts)
const WANT = { iso: 'iso', bordeaux: 'bordeaux', burgundija: 'burgundy', tulipan: 'tulipan', flauta: 'flute', coupe: 'coupe', bez_stalka: 'bez_stalka', dekanter: 'dekanter', kristal: 'kristal', desertna: 'desertna' };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  await p.goto(`http://localhost:${PORT}/batonnage/`);
  await p.waitForTimeout(7500);
  await p.locator('[aria-label="Nova analiza"]').first().click(); // čaša-gumb „Nova analiza”
  await p.waitForTimeout(2500);
  const top = () => p.evaluate(() => { const el = [...document.querySelectorAll('div')].filter((d) => d.scrollHeight > d.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(d).overflowY) && d.getBoundingClientRect().height > 400)[0]; if (el) el.scrollTop = 0; });
  await top();
  await p.waitForTimeout(600);
  const icons = await p.evaluate(() => [...document.querySelectorAll('[aria-label]')].map((e) => { const r = e.getBoundingClientRect(); return { l: e.getAttribute('aria-label'), x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; }).filter((o) => o.y > 300 && o.y < 560 && o.w < 60));
  const bad = [];
  const seen = new Map();
  if (icons.length !== 10) bad.push(`u redu „Čaša” je ${icons.length} čaša, a ne 10`);
  for (const ic of icons) {
    await top();
    await p.waitForTimeout(300);
    await p.mouse.click(ic.x, ic.y);
    await p.waitForTimeout(1200);
    const r = await p.evaluate(() => ({ glass: window.__bat.useApp.getState().draft.glass, kind: window.__vino ? window.__vino().kind : null }));
    const want = WANT[r.glass];
    const ok = want && r.kind === want;
    if (!ok) bad.push(`${ic.l}: odabrano ${r.glass}, crta se ${r.kind}, a treba ${want}`);
    if (seen.has(r.kind)) bad.push(`${ic.l} i ${seen.get(r.kind)} crtaju isti oblik (${r.kind})`);
    seen.set(r.kind, ic.l);
    console.log((ok ? 'u redu  ' : 'GREŠKA  ') + ic.l.padEnd(22) + ' ' + r.glass + ' → ' + r.kind);
  }
  if (errs.length) bad.push('greške na stranici: ' + errs.slice(0, 3).join(' | '));
  await b.close();
  if (bad.length) { console.log('\nNE VALJA:\n- ' + bad.join('\n- ')); process.exit(1); }
  console.log('\nSvih 10 čaša crta se svojim oblikom.');
})();
