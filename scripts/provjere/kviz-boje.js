// Kviz: svako od pet pitanja u svojoj boji (točka napretka, okvir odgovora, oznaka pitanja); ✓ / ✗ uz točno i netočno
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  await p.goto(`http://localhost:${process.argv[2] || 8781}/batonnage/kviz`); await p.waitForTimeout(6500);
  const fail = [];
  const cols = [];
  for (let k = 0; k < 5; k++) {
    const info = await p.evaluate(() => {
      const lab = [...document.querySelectorAll('div[dir=auto]')].find((e) => /^Pitanje \d od 5$/.test(e.innerText.trim()));
      const opts = [...document.querySelectorAll('[role=button]')].filter((e) => e.getBoundingClientRect().height >= 50 && e.getBoundingClientRect().width > 300);
      return { lab: lab ? [lab.innerText, getComputedStyle(lab).color] : null, border: opts[0] ? getComputedStyle(opts[0]).borderTopColor : null, n: opts.length, y: opts[0] ? opts[0].getBoundingClientRect().top + 20 : 0 };
    });
    cols.push(info.lab && info.lab[1]);
    console.log(`pitanje ${k + 1}: oznaka ${info.lab && info.lab[1]}, okvir ${info.border}`);
    if (k === 0) await p.screenshot({ path: 'kviz-1.png' });
    // odgovori (prvi ponuđeni) pa dalje
    await p.mouse.click(195, info.y); await p.waitForTimeout(700);
    const mark = await p.evaluate(() => [...document.querySelectorAll('div[dir=auto]')].map((e) => e.innerText).filter((t) => /^[✓✗] /.test(t)).slice(0, 3));
    if (!mark.length) fail.push('nema ✓/✗ u pitanju ' + (k + 1));
    if (k === 1) await p.screenshot({ path: 'kviz-2.png' });
    const next = p.getByRole('button', { name: /Sljedeće pitanje|Gotovo/ }).last();
    const r = await next.boundingBox(); await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(800);
  }
  const distinct = new Set(cols).size;
  console.log(distinct === 5 ? 'OK   pet različitih boja pitanja' : 'FAIL boje pitanja nisu sve različite', JSON.stringify(cols));
  if (distinct !== 5) fail.push('boje');
  const dots = await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => { const r = e.getBoundingClientRect(); return r.height === 13 && (r.width === 13 || r.width === 24); }).map((e) => getComputedStyle(e).borderTopColor));
  console.log('točke napretka:', JSON.stringify(dots));
  await p.screenshot({ path: 'kviz-kraj.png' });
  console.log('palo:', fail.length ? fail : 'ništa', '| errors', errs); await b.close();
})();
