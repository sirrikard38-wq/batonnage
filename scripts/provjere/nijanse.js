// Boja teme: vrsta pa nijansa. Nova vrsta ugasi stare nijanse, visina se glatko promijeni, upale se nove; ništa ispod ne
// skoči; izbor ostaje nakon ponovnog ulaska; neispravan zapis se odbaci. Testna gradnja (EXPO_PUBLIC_STRESS=1), ~40 s.
// Pokretanje: NODE_PATH=$(npm root -g) node scripts/provjere/nijanse.js <port> [mapa]
const { chromium, devices } = require('playwright');
const [, , port = 8781, OUT] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0; const ok = (n, c, x = '') => { console.log(c ? 'u redu ' : 'GREŠKA ', n, x); if (!c) bad++; };
const N = { bijelo: ['Bijelo', 4], rose: ['Rosé', 4], crno: ['Crno', 5], desertno: ['Desertno', 4] };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 });
  const p = await ctx.newPage(); p.on('pageerror', (e) => ok('bez pogrešaka', false, e.message.slice(0, 200)));
  await p.addInitScript(() => { const f = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = f; window.DeviceMotionEvent.requestPermission = f; });
  const enter = async () => { await p.goto(`http://localhost:${port}/batonnage/podrum`); await wait(6500); await p.getByRole('button', { name: 'Postavke' }).first().tap(); await wait(2600); };
  const st = () => p.evaluate(() => { const s = window.__bat.useApp.getState(); return [s.accent, s.accentHue]; });
  const btn = (n) => p.getByRole('button', { name: 'Boja teme: ' + n, exact: true });
  await enter();
  // visina i položaj onoga ispod, sličicu po sličicu
  const watch = (ms) => p.evaluate((ms) => new Promise((res) => { const el = [...document.querySelectorAll('[aria-label="Boja teme: Pjenušavo"]')].pop(); const t0 = performance.now(); const a = []; const f = () => { a.push([performance.now() - t0, el.getBoundingClientRect().top, getComputedStyle(el).backgroundColor]); performance.now() - t0 < ms ? requestAnimationFrame(f) : res(a); }; f(); }), ms);
  for (const full of [false, true]) {
    await p.evaluate((f) => window.__bat.useApp.getState().setTraziPlain(!f), full); await wait(1200);
    for (const k of ['crno', 'rose', 'desertno', 'bijelo']) {
      await btn(N[k][0]).scrollIntoViewIfNeeded(); const w = watch(1300); await btn(N[k][0]).tap(); const a = await w;
      let jump = 0; for (let i = 1; i < a.length; i++) { const dt = Math.max(16, a[i][0] - a[i - 1][0]); jump = Math.max(jump, (Math.abs(a[i][1] - a[i - 1][1]) / dt) * 16); }
      const n = await p.locator('[aria-label^="Boja teme:"]').count();
      ok(`${full ? 'puna' : 'prozirna'}, ${N[k][0]}: nijanse vrste, bez skoka`, n === 4 + N[k][1] + 1 && jump < 9 && (await st())[1] === null, `gumba ${n}, put ${(a.at(-1)[1] - a[0][1]).toFixed(0)} px, najveći korak ${jump.toFixed(1)} px, boja podloge u ${new Set(a.map((x) => x[2])).size} koraka`);
      if (OUT && full) await p.screenshot({ path: `${OUT}/nijanse-${k}.png` });
    }
  }
  await btn('Crno').tap(); await wait(900); await btn('Ljubičasta').tap(); await wait(900); ok('nijansa odabrana', String(await st()) === 'crno,ljubicasta'); if (OUT) await p.screenshot({ path: `${OUT}/nijanse-ljubicasta.png` });
  await enter(); ok('ostaje nakon ponovnog ulaska', String(await st()) === 'crno,ljubicasta' && (await btn('Ljubičasta').getAttribute('aria-pressed')) === 'true');
  await btn('Ljubičasta').tap(); await wait(600); ok('ponovni dodir vraća osnovnu boju vrste', (await st())[1] === null);
  await p.evaluate(() => { const s = window.__bat.useApp.getState(); s.setAccentHue('losos'); }); await wait(1500); await enter(); ok('kriva nijansa u zapisu se odbaci', (await st())[1] === null, String(await st()));
  await b.close(); process.exit(bad ? 1 : 0);
})();
