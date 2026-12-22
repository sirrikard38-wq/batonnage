// Postavke: redoslijed redova, „Boja teme” (4 boje po vrstama vina; prekidač Pjenušavo ispod njih provjerava pjenusavo.js), „Pristup pokretu” Da/Ne + upozorenje sa sličicom
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  await p.goto('http://localhost:8766/batonnage/podrum'); await p.waitForTimeout(2600); await p.touchscreen.tap(5, 5); await p.waitForTimeout(1800);
  const cork = p.getByRole('button', { name: /^Postavke$/ });
  await cork.evaluate((e) => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(400);
  const cb = await cork.boundingBox(); await p.mouse.click(cb.x + cb.width / 2, cb.y + 30); await p.waitForTimeout(1800);
  const vis = (e) => e.checkVisibility({ visibilityProperty: true });
  const rows = await p.evaluate(() => [...document.querySelectorAll('[role=button][aria-label]')].filter((e) => e.checkVisibility({ visibilityProperty: true }) && /: /.test(e.getAttribute('aria-label')) && e.getBoundingClientRect().left >= 0 && e.getBoundingClientRect().left < 390).map((e) => e.getAttribute('aria-label') + (e.getAttribute('aria-selected') === 'true' ? ' ✓' : '')));
  console.log('redovi:', rows.join(' | '));
  const heads = await p.evaluate(() => [...document.querySelectorAll('div[dir=auto]')].filter((e) => e.checkVisibility({ visibilityProperty: true }) && ['Analiza', 'Tema', 'Boja teme', 'Obrub', 'Pristup pokretu'].includes(e.innerText.trim())).map((e) => e.innerText.trim() + '@' + Math.round(e.getBoundingClientRect().top + window.scrollY)));
  console.log('naslovi:', heads.join(' | '));
  const click = async (label) => { const el = p.locator(`[role=button][aria-label="${label}"]`).first(); await el.evaluate((e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(250); const r = await el.boundingBox(); await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2); };
  const colours = () => p.evaluate(() => {
    const st = window.__bat.useApp.getState();
    const sk = [...document.querySelectorAll('[role=button]')].find((e) => /Škola vina/.test(e.innerText) && e.checkVisibility({ visibilityProperty: true }));
    const tab = [...document.querySelectorAll('[role=tab], [role=button]')].filter((e) => /Podrum/.test(e.innerText) && e.getBoundingClientRect().top > 600)[0];
    const tabText = tab ? getComputedStyle(tab.querySelector('div[dir=auto]')).color : null;
    return { accent: st.accent, skolaBorder: sk ? getComputedStyle(sk).borderTopColor : null, tabText };
  });
  console.log('početno:', JSON.stringify(await colours()));
  for (const [id, name] of [['rose', 'Rosé'], ['crno', 'Crno'], ['desertno', 'Desertno'], ['bijelo', 'Bijelo']]) {
    await click('Boja teme: ' + name); await p.waitForTimeout(1300);
    console.log(name + ':', JSON.stringify(await colours()));
    const el = p.locator('[role=button][aria-label="Boja teme: Rosé"]').first(); await el.evaluate((e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(250);
    await p.screenshot({ path: `boja-${id}.png` });
  }
  await click('Boja teme: Crno'); await p.waitForTimeout(1200);
  // pristup pokretu
  const pref = () => p.evaluate(() => window.__bat.useApp.getState().tiltPref);
  console.log('tiltPref prije:', await pref());
  await click('Pristup pokretu: Ne'); await p.waitForTimeout(900);
  const modal = await p.evaluate(() => { const d = [...document.querySelectorAll('[role=dialog], [aria-modal=true]')][0]; return d ? { text: d.innerText.replace(/\n+/g, ' | ').slice(0, 400), svg: d.querySelectorAll('svg').length } : null; });
  console.log('upozorenje:', JSON.stringify(modal), 'tiltPref:', await pref());
  await p.screenshot({ path: 'pokret-ne-1.png' }); await p.waitForTimeout(700); await p.screenshot({ path: 'pokret-ne-2.png' }); await p.waitForTimeout(800); await p.screenshot({ path: 'pokret-ne-3.png' });
  await p.getByRole('button', { name: 'Ostavi isključeno' }).last().click(); await p.waitForTimeout(600);
  console.log('nakon „Ostavi isključeno”: dijalog', await p.evaluate(() => !!document.querySelector('[role=dialog], [aria-modal=true]')), 'tiltPref:', await pref());
  await p.reload(); await p.waitForTimeout(2600); await p.touchscreen.tap(5, 5); await p.waitForTimeout(1500);
  console.log('nakon ponovnog ulaska: tiltPref', await pref(), 'accent', (await colours()).accent);
  const cork2 = p.getByRole('button', { name: /^Postavke$/ }); await cork2.evaluate((e) => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(400);
  const cb2 = await cork2.boundingBox(); await p.mouse.click(cb2.x + cb2.width / 2, cb2.y + 30); await p.waitForTimeout(1800);
  await click('Pristup pokretu: Ne'); await p.waitForTimeout(600);
  console.log('Ne kad je već Ne: dijalog', await p.evaluate(() => !!document.querySelector('[role=dialog], [aria-modal=true]')));
  await click('Pristup pokretu: Da'); await p.waitForTimeout(600);
  console.log('Da: tiltPref', await pref(), 'dijalog', await p.evaluate(() => !!document.querySelector('[role=dialog], [aria-modal=true]')));
  await click('Pristup pokretu: Ne'); await p.waitForTimeout(700);
  await p.getByRole('button', { name: 'Ipak uključi' }).last().click(); await p.waitForTimeout(600);
  console.log('„Ipak uključi”: tiltPref', await pref(), 'dijalog', await p.evaluate(() => !!document.querySelector('[role=dialog], [aria-modal=true]')));
  await click('Boja teme: Bijelo'); await p.waitForTimeout(600);
  console.log('errors', errs); await b.close();
})();
