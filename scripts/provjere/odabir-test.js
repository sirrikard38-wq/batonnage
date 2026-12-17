// Odabir jednog odgovora u analizi BEZ klizanja: stari se ugasi, novi upali na svom mjestu; između njih nema zlatne ispune
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; setInterval(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 70, gamma: 0 })), 100); });
  await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(2200); await p.touchscreen.tap(5, 5); await p.waitForTimeout(2000);
  await p.locator('[role=button]').filter({ hasText: 'Graševina' }).first().click(); await p.waitForTimeout(1800);
  const chips = async () => p.evaluate(() => [...document.querySelectorAll('[role=button]')].filter((e) => !e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true }) && Math.round(e.getBoundingClientRect().height) === 34 && e.getBoundingClientRect().left >= 0 && e.getBoundingClientRect().right <= innerWidth && e.getBoundingClientRect().top > 300).map((e) => { const q = e.getBoundingClientRect(); return { t: (e.getAttribute('aria-label') || '').trim(), x: Math.round(q.left + q.width / 2), y: Math.round(q.top + 17), l: Math.round(q.left), r: Math.round(q.right), top: Math.round(q.top), fw: getComputedStyle(e.querySelector('[dir=auto]')).fontWeight }; }));
  await p.mouse.move(200, 500); await p.mouse.wheel(0, 520); await p.waitForTimeout(900);
  let list = await chips();
  const by = (t) => list.find((c) => c.t === t);
  const first = by('Maglićasto'), far = by('Sjajno'), mid = by('Bistro');
  console.log('odgovori:', list.slice(0, 6).map((c) => c.t).join(' | '));
  const clip = { x: 0, y: first.y - 70, width: 390, height: 150 };
  // zlatni pikseli unutar pravokutnika gumba (u snimci isječka)
  const gold = async (c, file) => { const buf = await p.screenshot({ path: file, clip }); return p.evaluate(async ({ data, box }) => { const img = new Image(); img.src = 'data:image/png;base64,' + data; await img.decode(); const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const g = cv.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(box.x * 2, box.y * 2, box.w * 2, box.h * 2).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 170 && d[i + 2] < 190 && d[i] - d[i + 2] > 50) n++; return Math.round((100 * n) / (d.length / 4)); }, { data: buf.toString('base64'), box: { x: c.l + 4, y: c.top - clip.y + 4, w: c.r - c.l - 8, h: 26 } }); };
  await p.mouse.click(first.x, first.y); await p.waitForTimeout(900);
  console.log('nakon prvog dodira – zlatno % u gumbu: Maglićasto', await gold(first, 'odabir-a.png'), '| Bistro', await gold(mid, 'odabir-a.png'), '| Sjajno', await gold(far, 'odabir-a.png'));
  await p.mouse.click(far.x, far.y);
  for (let k = 1; k <= 6; k++) { await p.waitForTimeout(k === 1 ? 60 : 80); console.log('  +' + (k === 1 ? 60 : 60 + (k - 1) * 80) + ' ms: Maglićasto', await gold(first, `odabir-b${k}.png`), '| Bistro (između)', await gold(mid, `odabir-b${k}.png`), '| Sjajno', await gold(far, `odabir-b${k}.png`)); }
  await p.waitForTimeout(900);
  console.log('na kraju: Maglićasto', await gold(first, 'odabir-c.png'), '| Bistro', await gold(mid, 'odabir-c.png'), '| Sjajno', await gold(far, 'odabir-c.png'));
  list = await chips(); console.log('debljina slova: Maglićasto', by('Maglićasto').fw, '| Sjajno', by('Sjajno').fw);
  await p.mouse.click(far.x, far.y); await p.waitForTimeout(900);
  console.log('nakon poništavanja: Sjajno', await gold(far, 'odabir-d.png'));
  console.log('errors', errs); await b.close();
})();
