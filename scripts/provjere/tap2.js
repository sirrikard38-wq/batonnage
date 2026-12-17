const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const tap = async (x, y) => { await touch('touchStart', x, y); await p.waitForTimeout(60); await touch('touchEnd'); };
  const scrollFrom = async (x, y, dy) => { await touch('touchStart', x, y); for (let i = 1; i <= 8; i++) { await touch('touchMove', x, y - dy * i / 8); await p.waitForTimeout(16); } await touch('touchEnd'); };
  await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(2500); await p.touchscreen.tap(5, 5); await p.waitForTimeout(1000);
  const box = await p.locator('[role=tab]').nth(1).boundingBox(); await tap(box.x + box.width / 2, box.y + 10); await p.waitForTimeout(1200);
  const rows = () => p.evaluate(() => [...document.querySelectorAll('[role=button]')].filter(e => e.offsetParent && !e.closest('[inert]') && e.getBoundingClientRect().height > 50 && /·/.test(e.innerText)).map(e => { const r = e.getBoundingClientRect(); return { y: Math.round(r.top + r.height / 2), name: e.innerText.split('\n')[0] }; }).filter(r => r.y > 120 && r.y < 760));
  let ok = 0, bad = 0;
  for (let k = 0; k < 8; k++) {
    // skrolanje koje počne na jednom retku, pa odmah dodir na drugi redak
    let rs = await rows(); if (rs.length < 3) { await scrollFrom(200, 600, -400); await p.waitForTimeout(500); rs = await rows(); }
    await scrollFrom(200, rs[0].y, k % 2 ? 50 : -50); await p.waitForTimeout(150);
    rs = await rows(); const target = rs[Math.min(rs.length - 1, 1 + (k % 2))];
    await tap(200, target.y); await p.waitForTimeout(1300);
    const title = await p.evaluate(() => location.pathname.includes('/vino/') ? ([...document.querySelectorAll('[dir=auto]')].filter((h) => !h.closest('[inert]') && h.checkVisibility() && (h.innerText || '').trim().length > 2).map((h) => h.innerText.trim())[0]) : 'nije otvoreno');
    const hit = title && title.includes(target.name.split(' ')[0]);
    hit ? ok++ : bad++;
    if (!hit) console.log('  krivo: htio', target.name, '→ dobio', title);
    await p.goBack(); await p.waitForTimeout(900);
  }
  console.log('Traži: točno', ok, 'krivo', bad, 'errors', errs);
  await b.close();
})();
