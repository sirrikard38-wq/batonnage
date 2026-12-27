// Ekran ostaje gdje jest kad se u Podrumu ili Traži upali / ugasi prekidač, sortiranje ili filtar (vlasnik, 23. 12.).
// Za svaki dodir snima položaj dodirnutog gumba i listanje sličicu po sličicu: ništa se ne smije pomaknuti.
// node ostaje.js <port> [webkit]
const pw = require('playwright');
const [, , PORT = '8781', ENGINE] = process.argv;
let bad = 0;
const say = (ok, s) => { if (!ok) bad++; console.log(ok ? 'u redu ' : 'GREŠKA ', s); };
(async () => {
  const b = await (ENGINE === 'webkit' ? pw.webkit : pw.chromium).launch();
  const p = await (await b.newContext({ ...pw.devices['iPhone 13'], viewport: { width: 390, height: 760 } })).newPage();
  p.on('pageerror', (e) => say(false, e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  await p.goto(`http://localhost:${PORT}/batonnage/`);
  await p.waitForTimeout(6500);
  // 34 javne i 3 privatne analize: dug i kratak popis
  await p.evaluate(() => {
    const A = window.__bat.useApp;
    const ids = A.getState().catalog.slice(0, 37).map((w) => w.id);
    A.setState({ myReviews: ids.map((id, i) => ({ id: 'o' + i, wineId: id, mine: true, year: 2010 + (i % 9), alcohol: 13, price: ['p1', 'p2', 'p3'][i % 3], level: 1, values: {}, notes: '', public: i > 2, rating: 1 + (i % 9) / 2, createdAt: 1.79e12 - i * 9e8, updatedAt: 1.79e12 - i * 9e8 })) });
  });
  // dodirni gumb čiji natpis odgovara izrazu; prije toga ga odlistaj na zadanu visinu zaslona
  const tap = async (name, re, at) => {
    const start = await p.evaluate(async ([re, at]) => {
      const r = new RegExp(re);
      const live = (e) => !e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true });
      const btn = () => [...document.querySelectorAll('[role=button],[role=switch]')].find((e) => live(e) && r.test(e.innerText.trim()));
      const el = btn();
      if (!el) return null;
      let sc = el.parentElement;
      while (sc && !(/auto|scroll/.test(getComputedStyle(sc).overflowY) && sc.clientHeight > 300)) sc = sc.parentElement;
      if (at !== null) sc.scrollTop += el.getBoundingClientRect().top - at;
      await new Promise((ok) => setTimeout(ok, 500));
      window.__sc = sc;
      const w = (window.__o = { log: [], on: true });
      const y0 = el.getBoundingClientRect().top, s0 = sc.scrollTop;
      const step = () => {
        const e = el.isConnected ? el : btn();
        w.log.push([sc.scrollTop - s0, e ? e.getBoundingClientRect().top - y0 : 0]);
        if (w.on) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      const q = el.getBoundingClientRect();
      return { x: q.left + Math.min(q.width / 2, 30), y: q.top + q.height / 2, s: Math.round(s0) };
    }, [re, at]);
    if (!start) return say(false, `${name}: gumb nije nađen`);
    await p.touchscreen.tap(start.x, start.y);
    await p.waitForTimeout(900);
    const r = await p.evaluate(() => { window.__o.on = false; const m = (i) => Math.max(...window.__o.log.map((x) => Math.abs(x[i]))); return { s: m(0), y: m(1), n: window.__o.log.length }; });
    say(r.s < 1.5 && r.y < 1.5, `${name}: listanje ${start.s} px, pomak ekrana ${r.s.toFixed(1)}, gumba ${r.y.toFixed(1)} px (${r.n} sličica)`);
  };
  await p.locator('[aria-label="PODRUM"]').first().click();
  await p.waitForTimeout(2500);
  await tap('Podrum, ugasi Javno (ostanu 3 vina)', '^Javno ·', 60);
  // prazan ostatak ispod kratkog popisa: skida se listanjem gore, a natrag dolje se više ne može u prazno
  {
    const info = () => p.evaluate(() => { const sc = window.__sc; return { top: Math.round(sc.scrollTop), h: sc.scrollHeight, vh: sc.clientHeight, min: sc.firstElementChild.style.minHeight }; });
    await p.waitForTimeout(1100);
    const a = await info();
    await p.mouse.move(195, 400);
    for (let i = 0; i < 5; i++) { await p.mouse.wheel(0, -30); await p.waitForTimeout(80); }
    const c = await info();
    await p.mouse.wheel(0, 600);
    await p.waitForTimeout(400);
    const d = await info();
    say(Math.abs(a.top - c.top - 150) < 2 && c.h < a.h && !c.min && d.top === d.h - d.vh && d.h === c.h, `ostatak se skida: ${JSON.stringify([a, c, d])}`);
  }
  await tap('Podrum, ugasi i Privatno (prazno)', '^Privatno ·', null);
  await tap('Podrum, upali Privatno', '^Privatno ·', null);
  await tap('Podrum, upali Javno', '^Javno ·', null);
  await tap('Podrum, ugasi Privatno', '^Privatno ·', null);
  for (const s of ['Ocjena', 'Ocjena', 'Ocjena', 'Naziv']) await tap(`Podrum, sortiranje ${s}`, `^${s}`, 90);
  await tap('Podrum, otvori filtre', '^Filteri', 60);
  await tap('Podrum, filtar berba 2010', '^2010\\.?$', 200);
  await tap('Podrum, ugasi filtar', '^2010\\.?$', null);
  await tap('Podrum, filtar berba 2011', '^2011\\.?$', null);
  await tap('Podrum, zatvori filtre', '^Filteri', 60);
  await tap('Podrum, poništi filtre', '^(Poništi|Očisti|Makni)', null);
  // (filteri se očiste tek kad se križić povuče i gumb ugasi, ~1 s: sljedeći dodir ne smije pasti usred toga)
  await p.waitForTimeout(1200);
  await tap('Podrum, analiza na dnu u privatne', '^Javno$', 300);
  await p.locator('[aria-label="TRAŽI"]').first().click();
  await p.waitForTimeout(2500);
  const tpl = await p.evaluate(() => [...document.querySelectorAll('[role=button]')].filter((e) => !e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true })).map((e) => e.innerText.trim()).filter(Boolean).slice(0, 14));
  console.log('Traži, gumbi:', tpl.join(' | '));
  const esc = (s) => '^' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$';
  for (const n of (process.env.GUMBI || '').split('|').filter(Boolean)) {
    await tap(`Traži, upali ${n}`, esc(n), 60);
    await tap(`Traži, ugasi ${n}`, esc(n), null);
  }
  await b.close();
  console.log('kraj', bad);
  process.exit(bad ? 1 : 0);
})();
