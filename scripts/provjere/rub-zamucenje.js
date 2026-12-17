// Zamućenje na rubu vodoravnih nizova: jača postupno s odmakom od ruba i stišava se kako mu se prilazi
// (desno dok ima još desno, lijevo čim se niz odskrola); mekan prijelaz, dodiri prolaze.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  const FIND = `const sc = [...document.querySelectorAll('div')].filter((d) => /auto|scroll/.test(getComputedStyle(d).overflowX) && !d.closest('[inert]') && d.checkVisibility({ visibilityProperty: true }) && re.test(d.innerText) && d.getBoundingClientRect().height < 140 && d.getBoundingClientRect().left >= 0 && d.getBoundingClientRect().left < 390)[0];`;
  const edges = (re) => p.evaluate(new Function('src', `const re = new RegExp(src); ${FIND} if (!sc) return null; const host = sc.parentElement; const e = (s) => { const el = host.querySelector('[data-edgeblur="' + s + '"]'); return el ? +(+getComputedStyle(el).opacity).toFixed(2) : null; }; const el = host.querySelector('[data-edgeblur]'); const r = sc.getBoundingClientRect(); return { x: Math.round(sc.scrollLeft), max: Math.round(sc.scrollWidth - sc.clientWidth), l: e('l'), r: e('r'), y: Math.round(r.top), h: Math.round(r.height), trans: getComputedStyle(el).transitionDuration, w: Math.round(el.getBoundingClientRect().width) };`), re.source);
  const scrollTo = (re, x) => p.evaluate(new Function('a', `const [src, x] = a; const re = new RegExp(src); ${FIND} sc.scrollLeft = x === 'end' ? sc.scrollWidth : x;`), [re.source, x]);
  const run = async (name, re, shot) => {
    const a = await edges(re); if (!a) return console.log(name, '– niz nije nađen');
    console.log(`${name}: širina ruba ${a.w} px, prijelaz ${a.trans}, najveći pomak ${a.max} px`);
    const row = [];
    // postupno od lijevog ruba: jačina lijevog zamućenja raste s odmakom
    for (const x of [0, 8, 16, 24, 32, 48, 64, 90]) { await scrollTo(re, x); await p.waitForTimeout(700); const e = await edges(re); row.push(`${e.x}px→${e.l}`); }
    console.log('   lijevi rub po odmaku:', row.join('  '));
    const row2 = [];
    for (const d of [90, 64, 48, 32, 24, 16, 8, 0]) { await scrollTo(re, a.max - d); await p.waitForTimeout(700); const e = await edges(re); row2.push(`${d}px do kraja→${e.r}`); }
    console.log('   desni rub pri prilasku kraju:', row2.join('  '));
    // mekan prijelaz: nakon skoka s početka na sredinu prozirnost ne skoči odmah
    await scrollTo(re, 0); await p.waitForTimeout(800);
    await scrollTo(re, Math.round(a.max / 2)); const steps = []; for (let k = 0; k < 6; k++) { await p.waitForTimeout(80); steps.push((await edges(re)).l); }
    console.log('   skok na sredinu, lijevi rub svakih 80 ms:', steps.join(' → '));
    await p.waitForTimeout(500); const m = await edges(re);
    await p.screenshot({ path: `rub-${shot}.png`, clip: { x: 0, y: Math.max(0, m.y - 30), width: 390, height: m.h + 60 } });
    await scrollTo(re, 0); await p.waitForTimeout(500);
  };
  await p.goto('http://localhost:8766/batonnage/trazi'); await p.waitForTimeout(6500);
  await p.evaluate(() => { const e = [...document.querySelectorAll('div[dir=auto]')].find((d) => d.innerText.trim() === 'PREDLOŠCI' && d.checkVisibility({ visibilityProperty: true })); if (e) e.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(500);
  await run('Traži – predlošci', /Spremi kao predložak/, 'predlosci');
  await p.goto('http://localhost:8766/batonnage/skola'); await p.waitForTimeout(7000);
  await run('Škola – nazivi kategorija', /Kako kušati/, 'skola');
  console.log('errors', errs); await b.close();
})();
