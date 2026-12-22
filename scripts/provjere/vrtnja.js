// Vrtnja vina u čaši na vrhu otvorene analize i stranice vina. Pravilo vlasnika (22. 12. 2026.): vino se vrti samo na
// pokret mobitela; ako je pokret isključen ili nije dopušten, vrti se samo svakih 11–25 s nasumično. Dodir ga ne vrti.
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/vrtnja.js <port> <1|2>
//   1 = bez pokreta (nije dopušten / isključen u postavkama / nema senzora): dodir ništa, razmaci 11–25 s
//   2 = s pokretom: mirno držanje 27 s bez vrtnje, kruženje mobitelom zavrti, isključivanje vrati samu vrtnju
// (~65 s svaki; mogu istodobno). Vrtnja se mjeri i na slici čaše: mirno vino mijenja sliku ~0,01, vrtnja ~0,10. Na staroj
// gradnji (prije ovog pravila) oba dijela moraju pasti – tako se zna da provjera vrtnju stvarno vidi.
const { chromium, devices } = require('playwright');
const PORT = process.argv[2] || 8786;
const PART = process.argv[3] || '1';
const SEEN = 0.05; // promjena slike (iznad mirnog vina) od koje se vrtnja smatra vidljivom
const BASE = `http://localhost:${PORT}/batonnage`;
const bad = [];
const say = (ok, t) => { console.log(`${ok ? 'u redu ' : 'GREŠKA '} ${t}`); if (!ok) bad.push(t); };

(async () => {
  const b = await chromium.launch();
  /** Otvori analizu ili stranicu vina; `perm` = što iPhone odgovori na pitanje za pokret, `off` = isključeno u postavkama. */
  const open = async ({ perm = 'granted', off = false, wine = false, sensor = false }) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const p = await ctx.newPage(); p.on('pageerror', (e) => bad.push('greška na stranici: ' + e.message));
    await p.addInitScript(({ perm, sensor }) => {
      const ans = () => Promise.resolve(perm);
      window.DeviceOrientationEvent.requestPermission = ans; window.DeviceMotionEvent.requestPermission = ans;
      window.__vrtnje = []; window.__krug = false;
      // senzor kao na mobitelu: javlja se stalno, i kad mobitel miruje; kruženje = ubrzanje koje se vrti (čaša u ruci)
      if (sensor) setInterval(() => {
        const a = performance.now() / 1000 * 2 * Math.PI * 1.25, k = window.__krug ? 3 : 0;
        window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 62, gamma: 0 }));
        const e = new Event('devicemotion'); e.acceleration = { x: k * Math.cos(a), y: 0, z: k * Math.sin(a) }; e.accelerationIncludingGravity = { x: 0, y: -8.6, z: -4.6 }; window.dispatchEvent(e);
      }, 16);
    }, { perm, sensor });
    await p.goto(BASE + '/'); await p.waitForTimeout(6500);
    if (off) await p.evaluate(() => window.__bat.useApp.setState({ tiltPref: false }));
    if (wine) {
      const id = await p.evaluate(() => window.__bat.DEMO_WINES[0].id); await p.goto(`${BASE}/vino/${id}`);
      if (off) await p.waitForFunction(() => window.__bat && window.__bat.useApp.getState().tiltPref === false, null, { timeout: 9000 });
    } else await p.evaluate(() => document.querySelector('[aria-label="Nova analiza"]').click());
    // koliko se slika čaše mijenja (prosječna razlika prema slici 100 ms prije)
    await p.waitForFunction(() => [...document.querySelectorAll('canvas')].some((c) => c.style.top === '-40px' && c.getBoundingClientRect().width > 0), null, { timeout: 9000 });
    const t0 = await p.evaluate(() => performance.now()); // čaša se upravo pojavila: od sada se broji do prve vrtnje
    await p.evaluate(() => {
      const cv = [...document.querySelectorAll('canvas')].find((c) => c.style.top === '-40px' && c.getBoundingClientRect().width > 0);
      const s = document.createElement('canvas'); s.width = 90; s.height = 120; const g = s.getContext('2d', { willReadFrequently: true }); let last = null; window.__mov = [];
      setInterval(() => { const w = cv.width, h = cv.height; g.clearRect(0, 0, 90, 120); g.drawImage(cv, w * 0.36, h * 0.12, w * 0.28, h * 0.6, 0, 0, 90, 120); const d = g.getImageData(0, 0, 90, 120).data; if (last) { let m = 0; for (let i = 0; i < d.length; i += 4) m += Math.abs(d[i] - last[i]) + Math.abs(d[i + 1] - last[i + 1]) + Math.abs(d[i + 2] - last[i + 2]); window.__mov.push([performance.now(), m / (90 * 120 * 3)]); } last = d; }, 100);
    });
    return { p, t0, close: () => ctx.close() };
  };
  const moved = (p, from, to) => p.evaluate(([a, z]) => { const v = window.__mov.filter(([t]) => t >= a && t <= z).map((q) => q[1]); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : NaN; }, [from, to]);
  /** Najjača promjena slike u bilo kojih 1,5 s (jedna vrtnja u dugom mirovanju ne smije se izgubiti u prosjeku). */
  const peak = async (p, from, to) => { let m = 0; for (let t = from; t + 1500 <= to; t += 500) m = Math.max(m, (await moved(p, t, t + 1500)) || 0); return m; };
  const now = (p) => p.evaluate(() => performance.now());
  const swirls = (p) => p.evaluate(() => window.__vrtnje.slice());
  const f = (v) => v.toFixed(2);

  const noMotion = async (name, how, wait) => {
    const { p, t0, close } = await open(how);
    await p.waitForTimeout(3200); // (vino se natoči i smiri)
    const a = await now(p); await p.waitForTimeout(1500); const calm = await moved(p, a, a + 1500);
    // dodir čaše
    const y = await p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].find((c) => c.style.top === '-40px' && c.getBoundingClientRect().width > 0).getBoundingClientRect(); return c.top + c.height * 0.4; });
    const t1 = await now(p); await p.touchscreen.tap(195, y); await p.waitForTimeout(2300); const tapped = await peak(p, t1 + 200, t1 + 2300);
    say((await swirls(p)).length === 0 && tapped < calm + SEEN, `${name}: dodir čaše ne vrti vino (promjena slike mirno ${f(calm)}, nakon dodira ${f(tapped)})`);
    await p.waitForTimeout(wait);
    const s = await swirls(p); const gaps = [s[0] - t0, ...s.slice(1).map((t, i) => t - s[i])].map((v) => v / 1000);
    const during = s.length ? await moved(p, s[0] + 300, s[0] + 2300) : NaN;
    say(s.length >= 1 && gaps.every((g, i) => g >= (i ? 10.9 : 10) && g <= (i ? 25.6 : 27)), `${name}: sama vrtnja nakon ${gaps.map(f).join(' s, ')} s (mora biti 11–25)`);
    say(during > calm + SEEN, `${name}: vrtnja se vidi (promjena slike ${f(during)} prema ${f(calm)} dok miruje)`);
    await close(); return gaps;
  };

  if (PART === '1') {
    const all = await Promise.all([
      noMotion('nije dopušten', { perm: 'denied' }, 38000).catch((e) => { say(false, 'nije dopušten: ' + e.message.split('\n')[0]); return []; }),
      noMotion('isključen u postavkama', { off: true }, 38000).catch((e) => { say(false, 'isključen: ' + e.message.split('\n')[0]); return []; }),
      noMotion('stranica vina, nema senzora', { wine: true }, 38000).catch((e) => { say(false, 'nema senzora: ' + e.message.split('\n')[0]); return []; }),
    ]);
    const g = all.flat(); say(new Set(g.map((v) => Math.round(v * 2))).size > 1, `razmaci su različiti (${g.map(f).join(', ')})`);
  } else {
    const still = async () => {
      const { p, close } = await open({ sensor: true }); await p.waitForTimeout(3200);
      const a = await now(p); await p.waitForTimeout(27000); const calm = await peak(p, a, a + 27000);
      say((await swirls(p)).length === 0 && calm < SEEN, `s pokretom: mobitel miruje 27 s, vino se ne vrti samo (najjača promjena slike ${f(calm)})`);
      const t1 = await now(p); await p.evaluate(() => { window.__krug = true; }); await p.waitForTimeout(3000); const go = await moved(p, t1 + 500, t1 + 3000);
      say(go > calm + SEEN, `s pokretom: kruženje mobitelom zavrti vino (promjena slike ${f(go)} prema ${f(calm)})`); await close();
    };
    const toggle = async () => {
      const { p, close } = await open({ sensor: true, wine: true }); await p.waitForTimeout(6000); const n0 = (await swirls(p)).length;
      await p.evaluate(() => window.__bat.useApp.setState({ tiltPref: false })); const t1 = await now(p); await p.waitForTimeout(26500);
      const s = await swirls(p); say(n0 === 0 && s.length >= 1 && (s[0] - t1) / 1000 >= 10.9 && (s[0] - t1) / 1000 <= 25.6, `stranica vina, isključivanje pokreta: vino se samo zavrti nakon ${s.length ? f((s[0] - t1) / 1000) : '–'} s (mora biti 11–25)`);
      await p.evaluate(() => { window.__vrtnje.length = 0; window.__bat.useApp.setState({ tiltPref: true }); }); await p.waitForTimeout(12000);
      say((await swirls(p)).length === 0, 'stranica vina, ponovno uključivanje: sama vrtnja prestane'); await close();
    };
    await Promise.all([still().catch((e) => say(false, 'mirno: ' + e.message.split('\n')[0])), toggle().catch((e) => say(false, 'prekidač: ' + e.message.split('\n')[0]))]);
  }
  await b.close();
  console.log(bad.length ? '\nNE VALJA:\n- ' + bad.join('\n- ') : '\nVrtnja je po pravilu.');
  process.exit(bad.length ? 1 : 0);
})();
