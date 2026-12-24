// Podrum: riječ „Postavke” ispod vadičepa (nestane kad se otvori, vrati se kad se zatvori; dodir na riječ otvara),
// viseća kapljica seže do naslova „Jezik”, klizni izbor jezika, a čep ispod vadičepa postavke otvara i zatvara.
// (Postavke su sada na vrhu Podruma: vadičep „Postavke” i ispod njega čep. Dok su zatvorene, i čep se zove
// „Postavke”, pa je vadičep uvijek PRVI gumb tog naziva; otvorene, čep se zove „Zatvori”.)
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; setInterval(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 70, gamma: 0 })), 100); });
  await p.goto(`http://localhost:${process.argv[2] || 8781}/batonnage/podrum`); await p.waitForTimeout(2200); await p.touchscreen.tap(5, 5); await p.waitForTimeout(2000);
  const cork = p.getByRole('button', { name: /^Postavke$/ }).first();
  await cork.evaluate((e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(500);
  const word = () => p.evaluate(() => { const e = [...document.querySelectorAll('[role=button][aria-label="Postavke"] div[dir=auto], [role=button][aria-label="Settings"] div[dir=auto]')].find((x) => /^(POSTAVKE|SETTINGS)$/.test(x.innerText.trim())); if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e.parentElement); return { op: +(+cs.opacity).toFixed(2), h: Math.round(e.parentElement.getBoundingClientRect().height), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });
  const open = () => p.evaluate(() => !!document.querySelector('[role=button][aria-label="Hrvatski"]'));
  const screw = () => p.getByRole('button', { name: /^(Postavke|Settings)$/ }).first();
  const shot = async (name) => { const r = await screw().boundingBox(); await p.screenshot({ path: name, clip: { x: 60, y: Math.max(0, r.y - 30), width: 270, height: 250 } }); };
  // ishod provjera (uz ispis), da se neuspjeh vidi i u izlaznom kodu
  const fail = []; const expect = (name, cond) => { console.log('   ' + (cond ? 'OK   ' : 'FAIL ') + name); if (!cond) fail.push(name); };
  const lang = () => p.evaluate(() => window.__bat.useApp.getState().lang);
  const shownWord = (w) => !!w && w.op >= 0.9 && w.h >= 10;
  const goneWord = (w) => !w || w.op <= 0.1 || w.h <= 2;
  const w0 = await word(); console.log('zatvoreno: riječ', JSON.stringify(w0), 'postavke otvorene:', await open());
  expect('zatvoreno: riječ „Postavke” ispod vadičepa', shownWord(w0) && !(await open()));
  await shot('post-0.png');
  // dodir na samu riječ
  await p.mouse.click(w0.x, w0.y); await p.waitForTimeout(250);
  console.log('250 ms nakon dodira na riječ:', JSON.stringify(await word()));
  await p.waitForTimeout(1600);
  const w1 = await word(); console.log('otvoreno: riječ', JSON.stringify(w1), 'postavke otvorene:', await open());
  expect('dodir na riječ otvara postavke, riječ nestane', goneWord(w1) && (await open()));
  const m = await p.evaluate(() => { const host = [...document.querySelectorAll('div')].find((d) => (getComputedStyle(d).animationName || '').includes('bt-hang')); const dr = host.getBoundingClientRect(); const hr = document.querySelector('[role=button][aria-label="Hrvatski"]').getBoundingClientRect(); const en = document.querySelector('[role=button][aria-label="English"]').getBoundingClientRect(); const svg = document.querySelector('[role=button][aria-label="Postavke"] svg').getBoundingClientRect(); return { vadicep_dno: Math.round(svg.bottom), kap_vrh: Math.round(dr.top), kap_dno: Math.round(dr.bottom), kap_x: Math.round(dr.left + dr.width / 2), jezik: (() => { const h = [...document.querySelectorAll('div[dir=auto]')].filter((e) => e.childElementCount === 0 && e.innerText.trim() === 'Jezik' && e.checkVisibility({ visibilityProperty: true })).pop(); const q = h && h.getBoundingClientRect(); return q ? { vrh: Math.round(q.top), l: Math.round(q.left), d: Math.round(q.right) } : null; })(), tipke_vrh: Math.round(hr.top), hr_desno: Math.round(hr.right), en_lijevo: Math.round(en.left) }; });
  console.log('kapljica:', JSON.stringify(m));
  // (od 23. 12. iznad tipaka stoji naslov „Jezik”: kapljica visi do njega, iznad njegove sredine)
  expect('kapljica visi s vadičepa do naslova „Jezik”', Math.abs(m.kap_vrh - m.vadicep_dno) <= 4 && !!m.jezik && m.kap_dno <= m.jezik.vrh + 6 && m.jezik.vrh - m.kap_dno <= 24 && m.kap_x >= m.jezik.l && m.kap_x <= m.jezik.d);
  await shot('post-1.png');
  // klizni izbor jezika: English
  const en = await p.locator('[role=button][aria-label="English"]').boundingBox();
  await p.mouse.click(en.x + en.width / 2, en.y + en.height / 2); await p.waitForTimeout(140); await shot('post-2.png');
  await p.waitForTimeout(1200); await shot('post-3.png');
  expect('izbor jezika: English', (await lang()) === 'en');
  const hr = await p.locator('[role=button][aria-label="Hrvatski"]').boundingBox();
  await p.mouse.click(hr.x + hr.width / 2, hr.y + hr.height / 2); await p.waitForTimeout(1200);
  expect('izbor jezika: natrag na Hrvatski', (await lang()) === 'hr');
  // zatvori dodirom na vadičep
  const cb = await screw().boundingBox();
  await p.mouse.click(cb.x + cb.width / 2, cb.y + 30); await p.waitForTimeout(350);
  console.log('350 ms nakon zatvaranja:', JSON.stringify(await word()));
  await p.waitForTimeout(1200);
  const w4 = await word(); console.log('zatvoreno opet: riječ', JSON.stringify(w4), 'postavke otvorene:', await open());
  expect('dodir na vadičep zatvara postavke, riječ se vrati', shownWord(w4) && !(await open()));
  await shot('post-4.png');
  // čep ispod vadičepa: dodir otvara postavke, dodir na otvoreni čep („Zatvori”) ih zatvara i vraća stranicu na vrh
  const corkBtn = async (re) => { const r = await p.evaluate((src) => { const re = new RegExp(src); const all = [...document.querySelectorAll('[role=button]')].filter((e) => re.test(e.getAttribute('aria-label') || '') && e.checkVisibility({ visibilityProperty: true })); const e = all[all.length - 1]; if (!e) return null; e.scrollIntoView({ block: 'center' }); return 1; }, re.source); if (!r) return null; await p.waitForTimeout(400); return p.evaluate((src) => { const re = new RegExp(src); const all = [...document.querySelectorAll('[role=button]')].filter((e) => re.test(e.getAttribute('aria-label') || '') && e.checkVisibility({ visibilityProperty: true })); const q = all[all.length - 1].getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2, all.length]; }, re.source); };
  const c1 = await corkBtn(/^(Postavke|Settings)$/);
  expect('čep ispod vadičepa (drugi gumb „Postavke”)', !!c1 && c1[2] >= 2);
  if (c1 && c1[2] >= 2) {
    await p.mouse.click(c1[0], c1[1]); await p.waitForTimeout(1600);
    const o1 = await open(); console.log('čep dodirnut: postavke otvorene:', o1, '| riječ', JSON.stringify(await word()));
    expect('dodir na čep otvara postavke', o1);
    const c2 = await corkBtn(/^(Zatvori|Close)$/);
    expect('otvorene postavke: čep se zove „Zatvori”', !!c2);
    if (c2) {
      await p.mouse.click(c2[0], c2[1]); await p.waitForTimeout(1600);
      const y = await p.evaluate(() => { const els = [...document.querySelectorAll('div')].filter((e) => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.checkVisibility()); els.sort((a, c) => c.clientHeight - a.clientHeight); return els[0] ? Math.round(els[0].scrollTop) : null; });
      const o2 = await open(); const w5 = await word(); console.log('čep „Zatvori” dodirnut: postavke otvorene:', o2, '| riječ', JSON.stringify(w5), '| stranica pomaknuta za', y, 'px (vrh = 0)');
      expect('„Zatvori” zatvara postavke i vraća stranicu na vrh', !o2 && shownWord(w5) && (y === null || y <= 2));
    }
  }
  console.log('neuspjelo:', fail.length ? fail : 'ništa'); console.log('errors', errs); await b.close();
  if (fail.length || errs.length) process.exitCode = 1;
})();
