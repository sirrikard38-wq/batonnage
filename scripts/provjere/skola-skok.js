// Mali simbol akademije iz svake stavke analize (razina Profesionalac): akademija se otvori tako da je naslov baš te stavke
// na vrhu, odmah ispod trake s lekcijama – već na prvoj sličici, bez naknadnog pomaka.
// Pokretanje: node skola-skok.js <port testne gradnje> <mapa za slike> <vrsta vina> [kategorije, npr. 01] [slova %] [širina]
const { chromium, devices } = require('playwright');
const [, , PORT = '8766', OUT = '.', TYPE = 'crno', CATS = '0123', FS = '10', W = '390'] = process.argv;
const MIN = +(process.env.OD || 1);
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ ...devices['iPhone 13'], viewport: { width: +W, height: 664 } })).newPage();
  let bad = 0;
  let n = 0;
  p.on('pageerror', (e) => { console.log('GREŠKA ', e.message); bad++; });
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  await p.goto(`http://localhost:${PORT}/batonnage/`);
  await p.waitForTimeout(6500);
  await p.evaluate((fs) => window.__bat.useApp.setState({ textScale: +fs }), FS);
  await p.locator('[aria-label="Nova analiza"]').first().evaluate((e) => e.click());
  await p.waitForTimeout(1500);
  await p.evaluate((type) => { const A = window.__bat.useApp; A.setState({ draft: { ...A.getState().draft, type, level: 3 } }); }, TYPE);
  await p.waitForTimeout(1500);
  const live = () => p.evaluate(() => [...document.querySelectorAll('[data-item]')].filter((e) => !e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true })).map((e) => e.dataset.item));
  const NAMES = ['Vidno', 'Mirisno', 'Okusno', 'Zaključno'];
  for (const c of CATS) {
    // (kategorije se listaju po jedna, pa se čeka da stranica stane)
    await p.evaluate((name) => [...document.querySelectorAll('[role=button],[role=tab]')].filter((e) => (e.getAttribute('aria-label') || e.innerText || '').trim().toLowerCase().startsWith(name.toLowerCase()) && e.checkVisibility({ visibilityProperty: true }) && !e.closest('[inert]'))[0]?.click(), NAMES[+c]);
    await p.waitForTimeout(1500);
    const keys = await live();
    if (!keys.length) { console.log('GREŠKA  nema stavki u', NAMES[+c]); bad++; continue; }
    for (const k of keys) {
      const label = await p.evaluate((k) => {
        const it = [...document.querySelectorAll(`[data-item="${k}"]`)].find((e) => !e.closest('[inert]'));
        const more = () => [...it.querySelectorAll('[role=button]')].find((e) => e.querySelector('[data-simbol="mali"]'));
        const title = it.querySelector('[role=button]');
        if (!more()) title.click();
        return new Promise((ok) => setTimeout(() => { const m = more(); const t = (title.getAttribute('aria-label') || title.innerText).split('\n')[0]; m?.click(); ok(m ? t : null); }, 350));
      }, k);
      n++;
      if (!label) { console.log('GREŠKA ', k, 'nema poveznice'); bad++; continue; }
      // položaj naslova na prvoj sličici na kojoj postoji i nakon ulaska
      const at = () => p.evaluate(() => {
        const bar = [...document.querySelectorAll('div')].find((e) => getComputedStyle(e).position === 'sticky' && e.checkVisibility({ visibilityProperty: true }) && !e.closest('[inert]') && /Vidno/.test(e.innerText));
        if (!bar) return null;
        const y = bar.getBoundingClientRect().bottom;
        const hs = [...document.querySelectorAll('[role=heading],h1,h2,h3,[data-odlomak] > [dir=auto]:first-child')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.left >= 0 && r.right <= innerWidth + 1 && r.top > y - 8 && !bar.contains(e); });
        const h = hs.sort((a, c) => a.getBoundingClientRect().top - c.getBoundingClientRect().top)[0];
        return h ? { t: h.innerText, d: Math.round(h.getBoundingClientRect().top - y) } : null;
      });
      let first = null;
      for (let i = 0; i < 40 && !first; i++) { first = await at(); if (!first) await p.waitForTimeout(16); }
      await p.waitForTimeout(700);
      const end = await at();
      const ok = end && end.d < 60 && label.toLowerCase().startsWith(end.t.toLowerCase());
      if (!ok) bad++;
      console.log(ok ? 'u redu ' : 'GREŠKA ', k.padEnd(15), '→', end ? `„${end.t}” ${end.d} px ispod trake` : 'nema naslova', first && end && first.t === end.t ? '' : `(na početku: ${first?.t})`);
      if (n % 9 === 2 || !ok) await p.screenshot({ path: `${OUT}/skok-${TYPE}-${W}-${k}.png` });
      await p.locator('[aria-label="Natrag"]').last().evaluate((e) => e.click());
      await p.waitForTimeout(650);
    }
  }
  await b.close();
  if (n < MIN) { console.log('GREŠKA  premalo stavki:', n); bad++; }
  console.log(bad ? `GREŠAKA: ${bad} (stavki ${n})` : `Svih ${n} stavki vodi na svoj naslov.`);
  process.exit(bad ? 1 : 0);
})();
