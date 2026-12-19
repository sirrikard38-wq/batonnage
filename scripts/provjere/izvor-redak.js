// Navod izvora podataka („Podaci i slike vina: © Open Food Facts…”) uvijek u jednom retku – u postavkama Podruma,
// na stranici vina i ispod uvećane slike; na uskom i širokom zaslonu, i s duljim tekstom.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const fail = []; const errs = [];
  const check = async (p, where) => p.evaluate((where) => {
    const els = [...document.querySelectorAll('div[dir=auto]')].filter((e) => /Open Food Facts/.test(e.innerText) && e.checkVisibility({ visibilityProperty: true }) && !e.closest('[inert]'));
    return els.map((e) => { const r = e.getBoundingClientRect(); const lh = parseFloat(getComputedStyle(e).lineHeight); return { where, lines: Math.round(r.height / lh), h: Math.round(r.height), w: Math.round(r.width), fs: getComputedStyle(e).fontSize, overflow: e.scrollWidth > e.clientWidth + 1, right: Math.round(r.right), vw: innerWidth }; });
  }, where);
  for (const [name, opts] of [['iPhone 13', { ...devices['iPhone 13'] }], ['uski 320', { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }], ['iPhone 13 en', { ...devices['iPhone 13'] }]]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((en) => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; if (en) localStorage.setItem('batonnage-v1', JSON.stringify({ state: { lang: 'en' }, version: 6 })); }, name.endsWith('en'));
    // Podrum → postavke
    await p.goto('http://localhost:8766/batonnage/podrum'); await p.waitForTimeout(6500);
    const cork = await p.evaluate(() => { const e = [...document.querySelectorAll('[role=button]')].find((x) => /^(Postavke|Settings)$/.test(x.getAttribute('aria-label') || '') && x.checkVisibility()); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + 30]; });
    await p.touchscreen.tap(cork[0], cork[1]); await p.waitForTimeout(2200);
    await p.evaluate(() => { const e = [...document.querySelectorAll('div[dir=auto]')].find((x) => /Open Food Facts/.test(x.innerText)); e && e.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(500);
    const a = await check(p, 'postavke');
    // stranica vina iz baze (Open Food Facts): prvo vino iz kataloga koje nije primjer
    const id = await p.evaluate(() => { const c = window.__bat.useApp.getState().catalog || []; const w = c.find((x) => x.src === 'off' && x.img); return w ? w.id : null; });
    let v = [], z = [];
    if (id) {
      await p.goto('http://localhost:8766/batonnage/vino/' + encodeURIComponent(id)); await p.waitForTimeout(6000);
      v = await check(p, 'vino');
      // uvećana slika
      const img = await p.evaluate((name) => { const e = [...document.querySelectorAll('[role=button]')].find((x) => x.querySelector('img') && x.checkVisibility()); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      if (img) { await p.touchscreen.tap(img[0], img[1]); await p.waitForTimeout(1200); z = await check(p, 'slika'); }
    }
    for (const r of [...a, ...v, ...z]) {
      const ok = r.lines === 1 && !r.overflow && r.right <= r.vw;
      console.log((ok ? 'OK   ' : 'FAIL ') + `${name} · ${r.where}: redaka ${r.lines}, slova ${r.fs}, širina ${r.w}/${r.vw}`);
      if (!ok) fail.push(name + ' ' + r.where);
    }
    if (!a.length) { console.log('FAIL ' + name + ' · postavke: rečenica nije nađena'); fail.push(name + ' postavke'); }
    if (name === 'iPhone 13') await p.screenshot({ path: 'izvor.png' });
    await ctx.close();
  }
  console.log('palo:', fail.length ? fail : 'ništa', '| errors', errs); await b.close();
})();
