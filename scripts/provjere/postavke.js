// Podrum: riječ „Postavke” ispod vadičepa (nestane kad se otvori, vrati se kad se zatvori; dodir na riječ otvara),
// viseća kapljica dotiče tipke za jezik, klizni izbor jezika
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; setInterval(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 70, gamma: 0 })), 100); });
  await p.goto('http://localhost:8766/batonnage/podrum'); await p.waitForTimeout(2200); await p.touchscreen.tap(5, 5); await p.waitForTimeout(2000);
  const cork = p.getByRole('button', { name: /^Postavke$/ });
  await cork.evaluate((e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(500);
  const word = () => p.evaluate(() => { const e = [...document.querySelectorAll('[role=button][aria-label="Postavke"] div[dir=auto], [role=button][aria-label="Settings"] div[dir=auto]')].find((x) => /^(POSTAVKE|SETTINGS)$/.test(x.innerText.trim())); if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e.parentElement); return { op: +(+cs.opacity).toFixed(2), h: Math.round(e.parentElement.getBoundingClientRect().height), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });
  const open = () => p.evaluate(() => !!document.querySelector('[role=button][aria-label="Hrvatski"]'));
  const shot = async (name) => { const r = await p.getByRole('button', { name: /^(Postavke|Settings)$/ }).boundingBox(); await p.screenshot({ path: name, clip: { x: 60, y: Math.max(0, r.y - 30), width: 270, height: 250 } }); };
  const w0 = await word(); console.log('zatvoreno: riječ', JSON.stringify(w0), 'postavke otvorene:', await open());
  await shot('post-0.png');
  // dodir na samu riječ
  await p.mouse.click(w0.x, w0.y); await p.waitForTimeout(250);
  console.log('250 ms nakon dodira na riječ:', JSON.stringify(await word()));
  await p.waitForTimeout(1600);
  console.log('otvoreno: riječ', JSON.stringify(await word()), 'postavke otvorene:', await open());
  const m = await p.evaluate(() => { const host = [...document.querySelectorAll('div')].find((d) => (getComputedStyle(d).animationName || '').includes('bt-hang')); const dr = host.getBoundingClientRect(); const hr = document.querySelector('[role=button][aria-label="Hrvatski"]').getBoundingClientRect(); const en = document.querySelector('[role=button][aria-label="English"]').getBoundingClientRect(); const svg = document.querySelector('[role=button][aria-label="Postavke"] svg').getBoundingClientRect(); return { vadicep_dno: Math.round(svg.bottom), kap_vrh: Math.round(dr.top), kap_dno: Math.round(dr.bottom), kap_x: Math.round(dr.left + dr.width / 2), tipke_vrh: Math.round(hr.top), hr_desno: Math.round(hr.right), en_lijevo: Math.round(en.left) }; });
  console.log('kapljica:', JSON.stringify(m));
  await shot('post-1.png');
  // klizni izbor jezika: English
  const en = await p.locator('[role=button][aria-label="English"]').boundingBox();
  await p.mouse.click(en.x + en.width / 2, en.y + en.height / 2); await p.waitForTimeout(140); await shot('post-2.png');
  await p.waitForTimeout(1200); await shot('post-3.png');
  const hr = await p.locator('[role=button][aria-label="Hrvatski"]').boundingBox();
  await p.mouse.click(hr.x + hr.width / 2, hr.y + hr.height / 2); await p.waitForTimeout(1200);
  // zatvori dodirom na vadičep
  const cb = await p.getByRole('button', { name: /^(Postavke|Settings)$/ }).boundingBox();
  await p.mouse.click(cb.x + cb.width / 2, cb.y + 30); await p.waitForTimeout(350);
  console.log('350 ms nakon zatvaranja:', JSON.stringify(await word()));
  await p.waitForTimeout(1200);
  console.log('zatvoreno opet: riječ', JSON.stringify(await word()), 'postavke otvorene:', await open());
  await shot('post-4.png');
  console.log('errors', errs); await b.close();
})();
