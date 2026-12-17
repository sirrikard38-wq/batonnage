// Mutna slova: nađi svaki tekst s tamnim obrubom (text-shadow) koji je sam taman ILI stoji na svijetloj / obojenoj podlozi.
// Prolazi kroz kartice i analizu, u više stanja i položaja skrolanja; ispisuje sumnjive tekstove.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; setInterval(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 70, gamma: 0 })), 100); });
  await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(2200); await p.touchscreen.tap(195, 400); await p.waitForTimeout(1800);
  await p.evaluate(() => { const { useApp, DEMO_REVIEWS } = window.__bat; useApp.setState({ myReviews: DEMO_REVIEWS.slice(0, 8).map((r, i) => ({ ...r, id: 'm' + i, mine: true, public: i % 2 === 0, updatedAt: Date.now() - i * 1000, createdAt: Date.now() - i * 1000 })) }); });
  await p.waitForTimeout(900);
  const found = new Map(); let checked = 0;
  // jedna provjera trenutnog zaslona: tekstovi s obrubom, njihova boja i podloga oko njih (iz snimke)
  const audit = async (where) => {
    const shot = (await p.screenshot()).toString('base64');
    const res = await p.evaluate(async ({ data }) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + data; await img.decode();
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
      const S = img.width / innerWidth;
      const lum = (r, gg, bb) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(gg) + 0.0722 * f(bb); };
      const out = []; let n = 0;
      for (const el of document.querySelectorAll('[dir="auto"]')) {
        if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || el.closest('[inert]') || el.closest('[aria-hidden="true"]')) continue;
        const cs = getComputedStyle(el); if (cs.textShadow === 'none') continue;
        // samo slova koja su izravno u ovom elementu (omotač s ugniježđenim tekstom ima svoju, nevidljivu boju)
        const txt = [...el.childNodes].filter((c) => c.nodeType === 3).map((c) => c.nodeValue).join('').trim(); if (!txt) continue;
        const q = el.getBoundingClientRect(); if (q.width < 4 || q.bottom < 4 || q.top > innerHeight - 4 || q.right < 2 || q.left > innerWidth - 2) continue;
        // tekst mora biti stvarno vidljiv (ne ispod trake ili drugog sloja)
        const mid = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(2, q.left + q.width / 2)), Math.min(innerHeight - 2, Math.max(2, q.top + q.height / 2)));
        if (mid && !(el.contains(mid) || mid.contains(el))) continue;
        n++;
        const m = /rgba?\((\d+), (\d+), (\d+)/.exec(cs.color); const lt = m ? lum(+m[1], +m[2], +m[3]) : 1;
        // podloga: pojas 2–4 px oko okvira teksta
        const x0 = Math.max(0, Math.floor((q.left - 4) * S)), y0 = Math.max(0, Math.floor((q.top - 3) * S)), x1 = Math.min(img.width - 1, Math.ceil((q.right + 4) * S)), y1 = Math.min(img.height - 1, Math.ceil((q.bottom + 3) * S));
        let sr = 0, sg = 0, sb = 0, c = 0;
        const add = (x, y) => { const d = g.getImageData(x, y, 1, 1).data; sr += d[0]; sg += d[1]; sb += d[2]; c++; };
        const stepX = Math.max(1, Math.floor((x1 - x0) / 14)), stepY = Math.max(1, Math.floor((y1 - y0) / 6));
        for (let x = x0; x <= x1; x += stepX) { add(x, y0); add(x, y1); }
        for (let y = y0; y <= y1; y += stepY) { add(x0, y); add(x1, y); }
        const lb = lum(sr / c, sg / c, sb / c);
        if (lt < 0.15 || lb > 0.07) out.push({ t: txt.slice(0, 28), boja: cs.color.replace(/\s/g, ''), svjetlinaTeksta: +lt.toFixed(2), svjetlinaPodloge: +lb.toFixed(3), x: Math.round(q.left), y: Math.round(q.top) });
      }
      return { out, n };
    }, { data: shot });
    checked += res.n;
    for (const o of res.out) { const k = where + ' | ' + o.t; if (!found.has(k)) found.set(k, o); }
  };
  const scroller = () => p.evaluate(() => { const els = [...document.querySelectorAll('div')].filter((e) => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest('[inert]') && !e.closest('[aria-hidden="true"]')); els.sort((a, c) => c.clientHeight - a.clientHeight); window.__sc = els[0] || null; return els[0] ? els[0].scrollHeight - els[0].clientHeight : 0; });
  const sweep = async (where, maxSteps = 7) => { const max = await scroller(); for (let y = 0, i = 0; i < maxSteps; i++, y += 560) { await p.evaluate((yy) => { if (window.__sc) window.__sc.scrollTop = yy; }, Math.min(y, max)); await p.waitForTimeout(450); await audit(where); if (y >= max) break; } await p.evaluate(() => { if (window.__sc) window.__sc.scrollTop = 0; }); await p.waitForTimeout(200); };
  const click = async (re, opt) => { const pt = await p.evaluate((src) => { const r = new RegExp(src); const all = [...document.querySelectorAll('[role=button],[role=tab],a')].filter(e => (r.test(e.getAttribute('aria-label') || '') || r.test(e.innerText || '')) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[aria-hidden="true"]') && !e.closest('[inert]')); if (!all.length) return null; const inView = (e) => { const q = e.getBoundingClientRect(); return q.top > 60 && q.bottom < innerHeight - 90 && q.left >= 0 && q.right <= innerWidth; }; let e = all.find(inView); if (!e) { e = all[0]; e.scrollIntoView({ block: 'center' }); } const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, re.source); if (!pt) { if (!opt) console.log('   (nema gumba ' + re.source + ')'); return false; } await p.waitForTimeout(80); await p.touchscreen.tap(pt[0], pt[1]); return true; };
  const tab = async (i) => { const bb = await p.locator('[role=tab]').nth(i).boundingBox(); await p.touchscreen.tap(bb.x + bb.width / 2, bb.y + 10); };

  // --- Analiza: popis, s otvorenim „Moje analize” i filterima
  await sweep('Analiza popis');
  if (await click(/^MOJE ANALIZE/)) { await p.waitForTimeout(700); await sweep('Analiza: moje analize'); if (await click(/^Filteri/, true)) { await p.waitForTimeout(600); await sweep('Analiza: moje analize, filteri'); } }
  // --- nova analiza: razine (brojevi), odgovori, kategorije
  await click(/^\+ Nova analiza$/); await p.waitForTimeout(2200);
  await sweep('Nova analiza');
  for (const lv of ['Početnik', 'Profesionalac', 'Amater']) { if (await click(new RegExp('^' + lv))) { await p.waitForTimeout(350); await audit('Razine: dodir na ' + lv); console.log('   brojevi uz razine nakon dodira na', lv + ':', await p.evaluate(() => [...document.querySelectorAll('[dir=auto]')].filter((e) => /^\d{1,2}$/.test((e.innerText || '').trim()) && e.checkVisibility({ opacityProperty: true }) && !e.closest('[inert]') && e.getBoundingClientRect().height < 20).map((e) => (e.innerText || '').trim() + ':' + getComputedStyle(e).textShadow.slice(0, 12) + '/' + getComputedStyle(e).color.replace(/\s/g, '')).join('  '))); await p.waitForTimeout(900); } }
  for (const a of ['Kristalno', 'Duboko', 'Slamnatožuta']) { if (await click(new RegExp('^' + a + '$'), true)) await p.waitForTimeout(500); }
  await sweep('Nova analiza s odgovorima');
  for (const c of ['Mirisno', 'Okusno', 'Zaključno']) { await p.evaluate(() => { if (window.__sc) window.__sc.scrollTop = 420; }); await p.waitForTimeout(300); if (await click(new RegExp('^' + c + '$'))) { await p.waitForTimeout(1300); for (const a of ['Čisto', 'Suho', 'Srednje', 'Izvrstan', 'Riba']) { if (await click(new RegExp('^' + a + '$'), true)) await p.waitForTimeout(350); } await sweep('Analiza: ' + c, 9); } }
  // podaci o vinu (kotačići) i spremanje
  for (const f of ['Berba', 'Alkohol', 'Cijena', 'Vinarija']) { await p.evaluate(() => { if (window.__sc) window.__sc.scrollTop = 0; }); await p.waitForTimeout(200); const pt = await p.evaluate((f) => { const e = [...document.querySelectorAll('[dir=auto]')].find((x) => (x.innerText || '').trim() === f && x.checkVisibility() && !x.closest('[inert]')); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, f); if (pt) { await p.touchscreen.tap(pt[0], pt[1]); await p.waitForTimeout(800); await audit('Analiza: polje ' + f); } }
  if (await click(/^Spremi analizu$/)) { await p.waitForTimeout(800); await audit('Analiza: spremanje'); await click(/^Odustani$/, true); await p.waitForTimeout(500); }
  await click(/^Natrag$/); await p.waitForTimeout(1200);
  // --- Traži
  await tab(1); await p.waitForTimeout(2200); await sweep('Traži');
  if (await click(/^Uz ribu$/, true)) { await p.waitForTimeout(900); await sweep('Traži: predložak Uz ribu'); }
  for (const f of ['Dodaj kriterij', '\\+ Kriterij', 'Kriteriji']) { if (await click(new RegExp('^' + f), true)) { await p.waitForTimeout(800); await sweep('Traži: ' + f.replace(/\\/g, '')); break; } }
  // --- Podrum
  await tab(2); await p.waitForTimeout(2200); await sweep('Podrum');
  if (await click(/^Postavke$/)) { await p.waitForTimeout(1600); await sweep('Podrum: postavke'); }
  console.log('provjereno tekstova s obrubom:', checked, '| sumnjivih:', found.size);
  [...found.entries()].forEach(([k, o]) => console.log('  ', k.padEnd(58), JSON.stringify(o)));
  console.log('errors', errs); await b.close();
})();
