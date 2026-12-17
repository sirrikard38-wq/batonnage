// iPhoneovo pitanje za pokret (oponašano): bez dodira odbije poziv, na dodir „visi” dok korisnik ne odgovori.
// Provjera: prvi dodir samo postavi pitanje (stranica se NE otvara dok pitanje traje), a nakon odgovora se odradi.
const { chromium, devices } = require('playwright');
const run = async (answer, label, elsewhere) => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => {
    window.__asks = 0; window.__open = null;
    const req = () => {
      if (window.__answer) return Promise.resolve(window.__answer);
      if (!navigator.userActivation.isActive) return Promise.reject(new DOMException('gesture', 'NotAllowedError'));
      window.__asks++;
      return new Promise((res) => { window.__open = (a) => { window.__answer = a; window.__open = null; res(a); }; });
    };
    window.DeviceOrientationEvent.requestPermission = req; window.DeviceMotionEvent.requestPermission = req;
  });
  await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(5200);
  const st = () => p.evaluate(() => ({ editor: window.__bat.useApp.getState().reviewOpen, path: location.pathname.replace('/batonnage', '') || '/', asks: window.__asks, open: !!window.__open, pref: window.__bat.useApp.getState().tiltPref, hist: history.length, notice: !!document.querySelector('[role=alert]') }));
  console.log(`\n== ${label} ==`); console.log('prije dodira:', JSON.stringify(await st()));
  const btn = p.getByRole('button', { name: /Nova analiza/ }).first();
  const r = await btn.boundingBox();
  await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(700);
  console.log('dodir na „Nova analiza”, pitanje otvoreno:', JSON.stringify(await st()));
  // dok je pitanje otvoreno korisnik (oponašano) dira još nešto: karticu Traži
  if (elsewhere) {
    await p.touchscreen.tap(195, 630); await p.waitForTimeout(700);
    console.log('dodir na Traži dok pitanje traje:', JSON.stringify(await st()));
  }
  await p.evaluate((a) => window.__open && window.__open(a), answer); await p.waitForTimeout(1500);
  console.log(`odgovor „${answer}”:`, JSON.stringify(await st()));
  // dalje sve radi normalno, bez novog pitanja
  await p.goBack().catch(() => {}); await p.waitForTimeout(900);
  await p.touchscreen.tap(325, 630); await p.waitForTimeout(900);
  console.log('nakon toga (Podrum):', JSON.stringify(await st()));
  console.log('errors', errs); await b.close();
};
(async () => { await run('granted', 'korisnik dopusti'); await run('denied', 'korisnik odbije'); await run('granted', 'dopusti, a u međuvremenu je otišao na Traži', true); })();
