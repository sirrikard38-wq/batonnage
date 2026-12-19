// Analiza: nakon prvog odgovora na stavku s jednim odgovorom stranica se lagano pomakne do sljedeće stavke;
// promjena odgovora i stavke s više odgovora ne pomiču ništa.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(6500);
  await p.evaluate(() => { const s = window.__bat.useApp.getState(); s.startNewReview(null, 'Test'); s.setDraft({ level: 3 }); }); await p.waitForTimeout(1600);
  const live = `!e.closest('[inert]') && e.getBoundingClientRect().left >= -2 && e.getBoundingClientRect().left < 388`;
  const info = (key) => p.evaluate(new Function('key', `const el = [...document.querySelectorAll('[data-item="' + key + '"]')].find((e) => ${live}); if (!el) return null; let sc = el.parentElement; while (sc && !(/auto|scroll/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight + 4)) sc = sc.parentElement; const chips = [...el.querySelectorAll('[role=button]')].filter((c) => c.getBoundingClientRect().height === 34 || c.getBoundingClientRect().height === 40).map((c) => { const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); const nx = el.nextElementSibling; return { y: sc ? Math.round(sc.scrollTop) : -1, top: Math.round(el.getBoundingClientRect().top), next: nx ? [nx.getAttribute('data-item'), Math.round(nx.getBoundingClientRect().top)] : null, chips };`), key);
  const show = async (key) => { await p.evaluate(new Function('key', `const el = [...document.querySelectorAll('[data-item="' + key + '"]')].find((e) => ${live}); el.scrollIntoView({ block: 'end' });`), key); await p.waitForTimeout(500); };
  const answer = async (key, n, label) => { const a = await info(key); const c = a.chips[n]; await p.touchscreen.tap(c[0], c[1]); await p.waitForTimeout(1300); const z = await info(key); console.log(`${label}: pomak ${z.y - a.y} px | sljedeća stavka (${a.next && a.next[0]}) s ${a.next && a.next[1]} na ${z.next && z.next[1]} (zaslon ${664})`); return z.y - a.y; };
  const keys = await p.evaluate(new Function(`return [...document.querySelectorAll('[data-item]')].filter((e) => ${live}).map((e) => e.getAttribute('data-item'));`));
  console.log('stavke na stranici:', keys.join(', '));
  await show(keys[0]);
  const d1 = await answer(keys[0], 0, `prvi odgovor na „${keys[0]}” (stavka pri dnu zaslona)`);
  const d2 = await answer(keys[0], 1, 'promjena odgovora na istoj stavci');
  await show('suze'); const d3 = await answer('suze', 0, 'stavka s više odgovora („suze”)');
  // stavka pri vrhu zaslona: sljedeća je već vidljiva → bez pomaka
  await p.evaluate(new Function(`const el = [...document.querySelectorAll('[data-item="${keys[1]}"]')].find((e) => ${live}); el.scrollIntoView({ block: 'start' });`)); await p.waitForTimeout(500);
  const d4 = await answer(keys[1], 0, `prvi odgovor na „${keys[1]}” kad je sljedeća već u gornjem dijelu`);
  console.log('ishod:', d1 > 20 && d1 <= 332 ? 'pomak nakon prvog odgovora OK' : 'NEMA pomaka nakon prvog odgovora', '|', d2 === 0 ? 'promjena ne pomiče OK' : 'promjena POMIČE', '|', d3 === 0 ? 'više odgovora ne pomiče OK' : 'više odgovora POMIČE', '| errors', errs);
  await b.close();
})();
