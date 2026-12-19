// Novi raspored: Analiza (stakleni naslov, čaše „Skeniraj” / „Nova analiza”, započete analize u magli pri dnu),
// Podrum (postavke na vrhu s čepom za zatvaranje, akademija, kviz, analize u skupinama Javno / Privatno)
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  const live = `!e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().left >= -2 && e.getBoundingClientRect().left < 390`;
  const tab = async (i) => { await p.touchscreen.tap([65, 195, 325][i], 630); await p.waitForTimeout(1400); };
  const box = (src) => p.evaluate(new Function('src', `const re = new RegExp(src); const e = [...document.querySelectorAll('[role=button],[role=switch],[role=header]')].find((e) => re.test(e.getAttribute('aria-label') || (e.innerText || '').trim()) && ${live}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };`), src);
  await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(6500);
  console.log('ANALIZA  naslov:', JSON.stringify(await box('^Analiza$')), '| Skeniraj:', JSON.stringify(await box('^Skeniraj$')), '| Nova analiza:', JSON.stringify(await box('^\\+ Nova analiza$')));
  console.log('  tražilica na kartici:', await p.evaluate(new Function(`return [...document.querySelectorAll('input')].filter((e) => ${live}).length`)), '| čaša:', await p.evaluate(() => { const e = document.querySelector('[data-glass]'); return e ? e.getAttribute('data-glass') + ' ' + JSON.stringify(e.getBoundingClientRect().toJSON ? [Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)] : []) : null; }));
  await p.screenshot({ path: 'nr-analiza-0.png' });
  // tri započete analize (nova analiza → odgovor → natrag), pa izgled dna
  for (const name of ['Plavac', 'Pošip', 'Teran', 'Babić']) { await p.evaluate((n) => { const s = window.__bat.useApp.getState(); s.startNewReview(null, n, false); s.setDraft({ values: { boja: ['rubin'] } }); }, name); }
  await p.evaluate(() => { const s = window.__bat.useApp.getState(); s.startNewReview(null, '', false); }); await p.waitForTimeout(900);
  const dr = await p.evaluate(new Function(`const s = window.__bat.useApp.getState(); const lab = [...document.querySelectorAll('div[dir=auto]')].find((e) => /NASTAVI ANALIZU/i.test(e.innerText) && ${live}); const eb = document.querySelector('[data-edgeblur="b"]'); return { zapocetih: s.drafts.length, natpisY: lab ? Math.round(lab.getBoundingClientRect().top) : null, vidljivo: innerHeight, magla: eb ? { op: +(+getComputedStyle(eb).opacity).toFixed(2), h: Math.round(eb.getBoundingClientRect().height), y: Math.round(eb.getBoundingClientRect().top) } : null };`));
  console.log('  započete analize:', JSON.stringify(dr)); await p.waitForTimeout(600); await p.screenshot({ path: 'nr-analiza-1.png' });
  await p.mouse.move(195, 400); await p.mouse.wheel(0, 900); await p.waitForTimeout(900);
  console.log('  nakon skrolanja do kraja – magla:', await p.evaluate(() => +(+getComputedStyle(document.querySelector('[data-edgeblur="b"]')).opacity).toFixed(2)));
  await p.screenshot({ path: 'nr-analiza-2.png' }); await p.mouse.wheel(0, -900); await p.waitForTimeout(600);
  // dodir na donju čašu otvara novu analizu
  const nb = await box('^\\+ Nova analiza$'); await p.touchscreen.tap(nb.x + nb.w / 2, nb.y + 40); await p.waitForTimeout(1500);
  console.log('  dodir na čašu → analiza otvorena:', await p.evaluate(() => window.__bat.useApp.getState().reviewOpen)); await p.goBack(); await p.waitForTimeout(1200);
  // PODRUM
  await p.evaluate(() => { const s = window.__bat.useApp.getState(); const D = window.__bat.DEMO_REVIEWS || []; });
  await tab(2);
  const order = await p.evaluate(new Function(`const pick = (re) => { const e = [...document.querySelectorAll('[role=button],div[dir=auto]')].find((e) => re.test(e.getAttribute('aria-label') || (e.innerText || '').trim()) && ${live}); return e ? Math.round(e.getBoundingClientRect().top + document.scrollingElement.scrollTop) : null; }; return { postavke: pick(/^Postavke$/), akademija: pick(/^Sommelierska akademija/), kviz: pick(/Današnji kviz čeka/), mojPodrum: pick(/^Moj podrum$/) };`));
  console.log('PODRUM  redoslijed (y):', JSON.stringify(order));
  await p.screenshot({ path: 'nr-podrum-0.png' });
  const cork = await box('^Postavke$'); await p.touchscreen.tap(cork.x + cork.w / 2, cork.y + 30); await p.waitForTimeout(1800);
  const close = await p.evaluate(new Function(`const e = [...document.querySelectorAll('[role=button]')].find((e) => e.getAttribute('aria-label') === 'Zatvori' && ${live.replace("&& e.getBoundingClientRect().left < 390", "")}); if (!e) return null; e.scrollIntoView({ block: 'center' }); return true;`)); await p.waitForTimeout(600);
  await p.screenshot({ path: 'nr-podrum-1.png' });
  const cb = await box('^Zatvori$'); console.log('  čep „Zatvori” na dnu postavki:', JSON.stringify(cb));
  if (cb) { await p.touchscreen.tap(cb.x + cb.w / 2, cb.y + cb.h / 2); await p.waitForTimeout(1600); console.log('  nakon čepa: postavke otvorene =', await p.evaluate(() => !!document.querySelector('[role=button][aria-label="Hrvatski"]')), '| vadičep na zaslonu:', JSON.stringify(await box('^Postavke$'))); }
  console.log('errors', errs); await b.close();
})();
