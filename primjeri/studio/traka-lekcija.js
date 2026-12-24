// Traka lekcija: ide li kapljica (platno) točno s nazivom dok pluta i dok prelazi; mjeri na slici rub zlatne mrlje
const { chromium } = require('playwright');
const { dekodiraj } = require('./slika.js');
const { B, wait } = require('./zajed.js');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
  p.on('pageerror', (e) => console.log('GREŠKA', e.message.slice(0, 300)));
  await p.goto(B + 'skola'); await wait(7500);
  // skriveni okvir odabranog naziva: kapljica ga mora točno prekriti
  const stanje = () => p.evaluate(() => {
    const cv = [...document.querySelectorAll('#root canvas')].find((c) => c.style.height === '56px');
    const g = cv.getContext('2d'), w = cv.width, h = cv.height, k = w / parseFloat(cv.style.width);
    const d = g.getImageData(0, 0, w, h).data;
    let L = 1e9, R = -1, T = 1e9, D = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 128) { if (x < L) L = x; if (x > R) R = x; if (y < T) T = y; if (y > D) D = y; }
    const o = cv.getBoundingClientRect();
    const red = cv.parentElement.parentElement.firstElementChild;
    const m = o.left + (L + R + 1) / 2 / k;
    let naj = null, best = 1e9;
    for (const c of red.children) { const r = c.getBoundingClientRect(); const u = Math.abs((r.left + r.right) / 2 - m); if (u < best) { best = u; naj = c; } }
    const r = naj.getBoundingClientRect();
    return { ime: naj.textContent, plut: naj.style.translate, dl: +(o.left + L / k - r.left).toFixed(2), dr: +(o.left + (R + 1) / k - r.right).toFixed(2), dt: +(o.top + T / k - r.top).toFixed(2), dd: +(o.top + (D + 1) / k - r.bottom).toFixed(2) };
  });
  for (let i = 0; i < 6; i++) { console.log(JSON.stringify(await stanje())); await wait(700); }
  // brže plutanje, veća odstupanja se vide
  await p.evaluate(() => window.__studio.postavi({ brz: 300 }));
  for (let i = 0; i < 5; i++) { await wait(600); console.log('brzo', JSON.stringify(await stanje())); }
  await p.screenshot({ path: 'tl-0.png', clip: { x: 0, y: 0, width: 390, height: 200 } });
  // dodir na treći naziv: snimaj svaku sličicu mrlje – ne smije skočiti
  const put = p.evaluate(() => new Promise((ok) => {
    const cv = [...document.querySelectorAll('#root canvas')].find((c) => c.style.height === '56px');
    const g = cv.getContext('2d'), out = []; const k = cv.width / parseFloat(cv.style.width); const t0 = performance.now();
    const kor = () => { const d = g.getImageData(0, 0, cv.width, cv.height).data; let sx = 0, sy = 0, n = 0; for (let y = 0; y < cv.height; y += 2) for (let x = 0; x < cv.width; x += 2) if (d[(y * cv.width + x) * 4 + 3] > 128) { sx += x; sy += y; n++; } out.push([Math.round(performance.now() - t0), +(sx / n / k).toFixed(1), +(sy / n / k).toFixed(1)]); performance.now() - t0 < 1500 ? requestAnimationFrame(kor) : ok(out); }; kor();
  }));
  await wait(150);
  { const r = await p.evaluate(() => { const e = [...document.querySelectorAll('[data-f="x"]')].find((x) => x.textContent === 'Okusno').getBoundingClientRect(); return [e.left + e.width / 2, e.top + e.height / 2]; }); await p.touchscreen.tap(r[0], r[1]); }
  const l = await put; let mx = 0, my = 0; for (let i = 1; i < l.length; i++) { mx = Math.max(mx, Math.abs(l[i][1] - l[i - 1][1]) / Math.max(1, (l[i][0] - l[i - 1][0]) / 16.7)); my = Math.max(my, Math.abs(l[i][2] - l[i - 1][2])); }
  console.log('put', l.length, 'sličica; od', l[0].slice(1), 'do', l[l.length - 1].slice(1), 'najveći korak x/16,7 ms', mx.toFixed(1), 'y', my.toFixed(1));
  await wait(400); console.log('nakon', JSON.stringify(await stanje()));
  await p.screenshot({ path: 'tl-1.png', clip: { x: 0, y: 0, width: 390, height: 200 } });
  await p.evaluate(() => { const s = [...document.querySelectorAll('#root div')].filter((e) => e.scrollHeight > e.clientHeight + 100 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.getBoundingClientRect().width > 250 && document.elementsFromPoint(195, 400).some((x) => e.contains(x))).sort((a, b) => b.scrollHeight - a.scrollHeight)[0]; s.scrollTop = 1e5; });
  await wait(2500);
  console.log('dolje plutaju:', await p.evaluate(() => { const o = []; window.__studio.plutanje.stanje.forEach((s, el) => { if (s.vidi && s.cx + s.cy > 0.3) o.push((el.getAttribute('aria-label') || el.textContent).slice(0, 18) + ' ' + s.cx.toFixed(1) + '/' + s.cy.toFixed(1)); }); return o.join(' | '); }));
  await p.screenshot({ path: 'tl-2.png' });
  await b.close();
})();
