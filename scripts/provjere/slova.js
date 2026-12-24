// Ukrasna prva slova: moraju se iscrtati i (1) kad se aplikacija otvori bez uvoda (tihi prijelaz na novu verziju) i
// (2) kad se kategorija promijeni dok je njezin naslov ispod ruba zaslona pa se tek onda doskrola do njega.
//   NODE_PATH=$(npm root -g) node scripts/provjere/slova.js [adresa]   (testna gradnja, EXPO_PUBLIC_STRESS=1)
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:8781/batonnage/';
// nedovršene crte vidljivih slova (0 = slovo je do kraja nacrtano)
const left = (p) => p.evaluate(() => [...document.querySelectorAll('[data-textbox] > svg')].filter((s) => { const r = s.getBoundingClientRect(); return r.width && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight - 90 && !s.closest('[inert]'); }).map((s) => [...s.querySelectorAll('*')].filter((e) => parseFloat(e.style.strokeDashoffset) > 0.5).length));
let bad = 0;
const say = (name, l) => { const ok = l.length > 0 && l.every((n) => n === 0); if (!ok) bad++; console.log(ok ? 'OK   ' : 'GREŠKA', name, JSON.stringify(l)); };
(async () => {
  const b = await chromium.launch();
  const open = async (h) => { const p = await (await b.newContext({ viewport: { width: 390, height: h }, isMobile: true, hasTouch: true })).newPage(); await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; }); p.on('pageerror', (e) => { bad++; console.log('GREŠKA stranice', e.message.slice(0, 200)); }); return p; };
  const start = (p) => p.evaluate(() => window.__bat.useApp.getState().startNewReview(null, 'Plavac', true));
  await Promise.all([
    (async () => {
      const p = await open(844);
      await p.goto(base); await p.waitForTimeout(6500);
      await start(p); await p.waitForTimeout(800);
      await p.evaluate(() => { window.__bat.useApp.getState().setDraft({ year: '2020' }); sessionStorage.setItem('bt-skip-intro', '1'); });
      await p.waitForTimeout(900);
      await p.reload(); await p.waitForTimeout(6000);
      say('„Nastavi analizu” bez uvoda', await left(p));
    })(),
    (async () => {
      // spor font: naslov ode sa zaslona prije nego što font stigne, pa se vrati
      const p = await open(844);
      await p.route('**/fonts.gstatic.com/**', async (r) => { await new Promise((k) => setTimeout(k, 1800)); r.continue().catch(() => {}); });
      await p.goto(base); await p.waitForTimeout(9000);
      await start(p); await p.waitForTimeout(500);
      const to = (y) => p.evaluate((v) => { const l = [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 200 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.getBoundingClientRect().width > 300 && !e.closest('[inert]')); l[l.length - 1].scrollTop = v; }, y);
      await to(1100); await p.waitForTimeout(3500);
      await to(620); await p.waitForTimeout(1800);
      say('spor font, naslov kratko izvan zaslona', await left(p));
    })(),
    ...[false, true].map(async (finger) => {
      const p = await open(664);
      await p.goto(base); await p.waitForTimeout(6500);
      await start(p); await p.waitForTimeout(2500);
      if (finger) {
        // započeto pa vraćeno listanje dok je naslov ispod ruba: kategorija ostaje ista, slovo mora biti tu
        const c = await p.context().newCDPSession(p);
        const t0 = Date.now() / 1000;
        const send = (type, x, dt) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 420 }], timestamp: t0 + dt });
        send('touchStart', 300, 0);
        for (let k = 1; k <= 40; k++) { await p.waitForTimeout(14); send('touchMove', 300 - (k < 20 ? k : 40 - k) * 4, k * 0.016); }
        await p.waitForTimeout(14); await send('touchEnd', 0, 0.7);
        await p.waitForTimeout(1200);
        await p.evaluate(() => { const l = [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 200 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.getBoundingClientRect().width > 300 && !e.closest('[inert]')); l[l.length - 1].scrollTop = 620; });
        await p.waitForTimeout(1800);
        say('prst krene pa se vrati, pa skrolano do naslova', await left(p));
      }
      for (const name of ['Mirisno', 'Okusno', 'Zaključno', 'Vidno']) {
        await p.evaluate(() => { const s = [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 200 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.getBoundingClientRect().width > 300 && !e.closest('[inert]')); window.__s = s[s.length - 1]; window.__s.scrollTop = 0; });
        await p.waitForTimeout(250);
        if (finger) {
          // prst zdesna ulijevo po čaši na vrhu (raspored s oznakama vremena, bez čekanja odgovora)
          const c = await p.context().newCDPSession(p);
          const t0 = Date.now() / 1000;
          const send = (type, x, dt) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 420 }], timestamp: t0 + dt });
          send('touchStart', 300, 0);
          for (let k = 1; k <= 12; k++) { await p.waitForTimeout(14); send('touchMove', 300 - k * 17, k * 0.016); }
          await p.waitForTimeout(14); await send('touchEnd', 0, 0.21);
        } else await p.getByText(name, { exact: true }).locator('visible=true').first().click({ force: true });
        await p.waitForTimeout(1500);
        await p.evaluate(() => { window.__s.scrollTop = 620; });
        await p.waitForTimeout(1800);
        say(`${finger ? 'prstom' : 'dodirom'} ${name}: odabrano gore, pa skrolano do naslova`, await left(p));
        if (process.argv[3]) await p.screenshot({ path: `${process.argv[3]}-${finger ? 'p' : 'd'}-${name}.png` });
      }
    }),
  ]);
  await b.close();
  console.log(bad ? `NIJE PROŠLO (${bad})` : 'PROŠLO');
  process.exit(bad ? 1 : 0);
})();
