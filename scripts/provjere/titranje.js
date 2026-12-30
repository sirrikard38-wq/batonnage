// Titra li boja vina u pozadinskoj čaši analize kad se mobitel trese, a stranica stoji na granici na kojoj se vino tek
// otkriva (vlasnik, 23. 12. 2026.: „boja tekućine kao da nasumično svijetli jače pa slabije”).
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/titranje.js <port>   (~45 s)
// Za tri položaja stranice (granica dokle je pozadinska čaša otkrivena tik iznad vina, 45 px i 110 px više) mjeri svjetlinu vina u mirovanju i dok se mobitel
// trese; vino u sredini posude (uvijek ispod površine) smije se mijenjati samo neznatno.
const { chromium, devices } = require('playwright');
const PORT = process.argv[2] || 8786;
const MAX = 4; // najveći dopušteni raspon svjetline (od 255) sredine vina dok se mobitel trese
const bad = [];
(async () => {
  const b = await chromium.launch();
  const run = async (name, over) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const p = await ctx.newPage(); p.on('pageerror', (e) => bad.push('greška na stranici: ' + e.message));
    await p.addInitScript(() => {
      const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok;
      window.__trese = 0;
      setInterval(() => {
        const t = performance.now() / 1000, k = window.__trese;
        window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 62 + k * 3 * Math.sin(t * 17), gamma: k * 4 * Math.sin(t * 13) }));
        const e = new Event('devicemotion'); e.acceleration = { x: k * 3.5 * Math.sin(t * 23), y: 0, z: k * 3.5 * Math.cos(t * 19) }; e.accelerationIncludingGravity = { x: 0, y: -8.6, z: -4.6 }; window.dispatchEvent(e);
      }, 16);
    });
    await p.goto(`http://localhost:${PORT}/batonnage/`); await p.waitForTimeout(6500);
    await p.evaluate(() => document.querySelector('[aria-label="Nova analiza"]').click()); await p.waitForTimeout(1500);
    // (ispunjena analiza: čaša je dovoljno puna da se sredina vina može mjeriti i dok se ziba)
    await p.evaluate(() => { const { useApp, DEMO_REVIEWS } = window.__bat; useApp.getState().setDraft({ values: DEMO_REVIEWS[0].values }); }); await p.waitForTimeout(3000);
    // listaj dok granica otkrivenog (raste od dna) ne dođe `over` px iznad površine vina u pozadini
    const alpha = await p.evaluate(async (over) => {
      const cv = [...document.querySelectorAll('canvas')].find((c) => c.style.top === '-40px' && c.getBoundingClientRect().width > 0);
      let sc = cv; while (sc && !(sc.scrollHeight > sc.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
      const rest = () => new Promise((r) => setTimeout(r, 60));
      for (let y = 0; y < 900; y += 6) { sc.scrollTop = y; await rest(); const v = window.__vino(); const B = v.back; if (B.alpha > 0 && B.bottom + (B.top - 30 - B.bottom) * B.alpha < B.fy + B.S * v.surfY - over) break; }
      return window.__vino().back.alpha;
    }, over);
    await p.waitForTimeout(2500); // (svjetlo se smiri)
    const film = (ms) => p.evaluate(async (ms) => {
      const v0 = window.__vino(); const B = v0.back;
      const cv = [...document.querySelectorAll('canvas')].filter((c) => c.getBoundingClientRect().height > innerHeight * 0.9 && !c.closest('[inert]')).pop();
      const q = cv.getBoundingClientRect(); const k = cv.width / q.width;
      const s = document.createElement('canvas'); s.width = 24; s.height = 12; const g = s.getContext('2d', { willReadFrequently: true });
      const out = []; const t0 = performance.now();
      while (performance.now() - t0 < ms) {
        await new Promise((r) => requestAnimationFrame(r));
        // mrlja u sredini posude, pri dnu vina
        const y = B.fy + B.S * v0.surfY + 34; const x = B.fx;
        g.drawImage(cv, (x - 24 - q.left) * k, (y - q.top) * k, 48 * k, 14 * k, 0, 0, 24, 12);
        const d = g.getImageData(0, 0, 24, 12).data; let m = 0; for (let i = 0; i < d.length; i += 4) m += (d[i] + d[i + 1] + d[i + 2]) / 3;
        out.push(m / (d.length / 4));
      }
      return out;
    }, ms);
    const st = (v) => ({ min: Math.min(...v), max: Math.max(...v), jump: v.slice(1).reduce((m, x, i) => Math.max(m, Math.abs(x - v[i])), 0) });
    const calm = st(await film(1500));
    await p.evaluate(() => { window.__trese = 1; });
    const shake = st(await film(5000));
    await p.screenshot({ path: `titranje-${name}.png` });
    const f = (x) => x.toFixed(1); const r = shake.max - shake.min;
    console.log(`${r <= MAX ? 'u redu ' : 'TITRA  '} vidljivost ${Math.round(alpha * 100)} %: mirno ${f(calm.min)}–${f(calm.max)}, dok se trese ${f(shake.min)}–${f(shake.max)} (raspon ${f(r)}, najveći skok u sličici ${f(shake.jump)})`);
    if (r > MAX) bad.push(name);
    await ctx.close();
  };
  await Promise.all([run('granica', 12), run('blizu', 45)]);
  await run('daleko', 110);
  console.log(bad.length ? 'NE VALJA: ' + bad.join(', ') : 'Boja vina miruje.');
  await b.close(); process.exitCode = bad.length ? 1 : 0;
})();
