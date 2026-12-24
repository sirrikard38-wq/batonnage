// Popisi vina kao slojevi (Traži, Moj podrum): dodir na fotografiju otvara je, dodir na redak otvara vino / analizu,
// dodir na Javno / Privatno premjesti analizu i ne otvara je, sortiranje ne mijenja val vina, ništa se ne preklapa.
// Pokretanje: node slojevi.js <port testne gradnje> <mapa za slike>
const { chromium, devices } = require('playwright');
const [, , PORT = '8766', OUT = '.'] = process.argv;
(async () => {
  const proxy = process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost' } } : {};
  const b = await chromium.launch(proxy);
  const p = await (await b.newContext({ ...devices['iPhone 13'], ignoreHTTPSErrors: true })).newPage();
  // (pokret je već dopušten, inače nakon naslova sve prekrije pitanje za dozvolu)
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  let bad = 0;
  const say = (ok, t) => { console.log(ok ? 'u redu ' : 'GREŠKA ', t); if (!ok) bad++; };
  p.on('pageerror', (e) => say(false, e.message));
  await p.goto(`http://localhost:${PORT}/batonnage/`);
  await p.waitForTimeout(6500);
  await p.evaluate(() => {
    const A = window.__bat.useApp;
    const cat = A.getState().catalog.filter((w) => w.thumb);
    const ids = ['demo-plavac', cat[3].id, 'demo-grasevina', cat[40].id, 'demo-rose'];
    A.setState({ myReviews: ids.map((id, i) => ({ id: 'proba' + i, wineId: id, mine: true, year: 2015 + i, alcohol: 13, price: 'p2', level: 1, values: {}, notes: '', public: i < 3, rating: 3 + i * 0.3, createdAt: 1.79e12 - i * 9e8, updatedAt: 1.79e12 - i * 9e8 })) });
  });
  // vidljivi retci: naziv, val (putanja slike) i mjesto
  const rows = () => p.evaluate(() => [...document.querySelectorAll('svg[width="90"]')].map((s) => {
    const row = s.closest('[role=button]'); const r = row.getBoundingClientRect();
    const name = row.querySelector('[role=heading],h1,h2,h3')?.textContent || row.innerText.split('\n')[0];
    return { name, wave: s.closest('[data-wave]').dataset.wave, x: r.x, y: r.y, h: r.height, photo: !!s.querySelector('image'), live: !row.closest('[inert]') && row.checkVisibility({ visibilityProperty: true }) && r.x >= 0 && r.right <= innerWidth };
  }).filter((x) => x.live));
  const go = async (l) => { await p.locator(`[aria-label="${l}"]`).first().click(); await p.waitForTimeout(2000); };
  const toRow = async (photo) => {
    await p.evaluate((photo) => { const s = [...document.querySelectorAll('svg[width="90"]')].filter((s) => s.checkVisibility({ visibilityProperty: true }) && !s.closest('[inert]') && s.getBoundingClientRect().x >= 0 && s.getBoundingClientRect().x < innerWidth && (!photo || s.querySelector('image')))[0]; s.scrollIntoView({ block: 'center' }); }, photo);
    await p.waitForTimeout(900);
    return (await rows()).find((r) => r.y > 60 && r.y < 560 && (!photo || r.photo));
  };
  await go('TRAŽI');
  let r = await toRow(true);
  await p.touchscreen.tap(r.x + 40, r.y + 45);
  await p.waitForTimeout(900);
  say(await p.locator('[aria-modal=true] img').count() > 0 && !/\/vino\//.test(p.url()), 'Traži: dodir na fotografiju otvori je');
  await p.touchscreen.tap(195, 330);
  await p.waitForTimeout(900);
  r = await toRow(true);
  await p.touchscreen.tap(r.x + 200, r.y + 40);
  await p.waitForTimeout(1500);
  say(/\/vino\//.test(p.url()), 'Traži: dodir na redak otvori vino');
  await p.goBack();
  await p.waitForTimeout(1500);
  await go('PODRUM');
  await toRow(false);
  const before = await rows();
  say(before.length === 5, `Podrum: ${before.length} redaka`);
  await p.screenshot({ path: `${OUT}/slojevi-podrum.png` });
  const sw = p.locator('[role=switch][aria-label*="Javno"]').first();
  const q = await sw.boundingBox();
  await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2);
  await p.waitForTimeout(900);
  const pub = await p.evaluate(() => window.__bat.useApp.getState().myReviews.filter((x) => x.public).length);
  say(pub === 2 && !/\/analiza\//.test(p.url()), `Podrum: dodir na Javno premjesti analizu (${pub} javne), ne otvori je`);
  console.log(`  dodirna površina ${Math.round(q.width)} × ${Math.round(q.height)}`);
  await p.evaluate(() => window.__bat.useApp.getState().setPodrumView({ sorts: [{ k: 'name', desc: true }] }));
  await p.waitForTimeout(900);
  const after = await rows();
  say(before.every((x) => after.find((y) => y.name === x.name)?.wave === x.wave), 'Podrum: val vina isti nakon sortiranja');
  const s = [...after].sort((a, c) => a.y - c.y);
  say(s.every((x, i) => !i || x.y >= s[i - 1].y + s[i - 1].h - 1), 'Podrum: retci se ne preklapaju');
  r = await toRow(false);
  await p.touchscreen.tap(r.x + 200, r.y + 25);
  await p.waitForTimeout(1500);
  say(/\/analiza\//.test(p.url()), 'Podrum: dodir na redak otvori analizu');
  await b.close();
  console.log(bad ? `GREŠAKA: ${bad}` : 'Slojevi rade.');
  process.exit(bad ? 1 : 0);
})();
