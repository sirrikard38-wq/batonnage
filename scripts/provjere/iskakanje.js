// Iskače li što na dolasku na karticu ili stranicu? Pravilo vlasnika: sve ulazi i izlazi glatko, a ono što treba biti
// ondje (npr. zamućeni rub niza) već je tu kad se zaslon pojavi.
// Snima zaslon sličicu po sličicu (screencast) od trenutka kad se kartica/stranica zaustavi. Žive pozadine (platna) su
// skrivene, pa je svaka promjena promjena sučelja. „Iskočilo” = komad zaslona koji se promijeni gotovo sav u jednoj
// sličici; postupno pojavljivanje raspodijeli promjenu na više sličica i prolazi.
// Pokretanje (STRESS gradnja, vidi STANJE.md): NODE_PATH=$(npm root -g) node scripts/provjere/iskakanje.js <port> [mapa]
const { chromium, devices } = require('playwright');
const fs = require('fs');
const PORT = process.argv[2] || 8786;
const OUT = process.argv[3] || '';
const BASE = `http://localhost:${PORT}/batonnage`;
const B = 13; // stranica polja (px)
const STEP = 5; // najmanja promjena polja u jednoj sličici (0–255) koja se broji
const SHARE = 0.62; // udio ukupne promjene polja koji smije pasti na jednu sličicu
const AREA = 6; // najmanje polja zajedno da se javi

/** Usporedba sličica (u praznoj stranici preglednika – bez dodatnih paketa). */
const analyse = async ({ frames, t0, B, STEP, SHARE, AREA }) => {
  const imgs = [];
  for (const f of frames) {
    const bm = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + f.data)).blob());
    const c = new OffscreenCanvas(bm.width, bm.height);
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(bm, 0, 0);
    imgs.push({ t: f.t, d: g.getImageData(0, 0, bm.width, bm.height).data, w: bm.width, h: bm.height });
  }
  if (imgs.length < 2) return { n: imgs.length, pops: [] };
  const { w, h } = imgs[0];
  const bw = Math.floor(w / B), bh = Math.floor(h / B);
  const diff = (a, b) => {
    const o = new Float32Array(bw * bh);
    for (let y = 0; y < bh * B; y++) for (let x = 0; x < bw * B; x++) { const i = (y * w + x) * 4; o[Math.floor(y / B) * bw + Math.floor(x / B)] += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); }
    for (let k = 0; k < o.length; k++) o[k] /= 3 * B * B;
    return o;
  };
  const steps = [];
  for (let i = 1; i < imgs.length; i++) steps.push(diff(imgs[i - 1].d, imgs[i].d));
  const total = new Float32Array(bw * bh);
  steps.forEach((s) => s.forEach((v, k) => { if (v > 0.6) total[k] += v; }));
  const pops = [];
  steps.forEach((s, i) => {
    if (imgs[i].t < t0 - 0.002) return; // (korak koji je počeo prije dolaska još je samo klizanje)
    const hit = [];
    for (let k = 0; k < s.length; k++) if (s[k] >= STEP && s[k] / total[k] >= SHARE) hit.push(k);
    if (hit.length < AREA) return;
    const xs = hit.map((k) => k % bw), ys = hit.map((k) => Math.floor(k / bw));
    pops.push({ ms: Math.round((imgs[i + 1].t - t0) * 1000), gap: Math.round((imgs[i + 1].t - imgs[i].t) * 1000), n: hit.length, x: Math.min(...xs) * B, y: Math.min(...ys) * B, x2: (Math.max(...xs) + 1) * B, y2: (Math.max(...ys) + 1) * B, a: i, b: i + 1, max: Math.round(Math.max(...hit.map((k) => s[k]))) });
  });
  return { n: imgs.length, pops };
};

(async () => {
  const b = await chromium.launch();
  const lab = await b.newPage();
  const bad = [];
  /** Jedan tijek: otvori aplikaciju, pripremi, pa redom prijelazi [naziv, radnja, tekst koji mora stati na mjesto]. */
  const run = async (prep, moves) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    await p.addInitScript(() => {
      const ok = () => Promise.resolve('granted');
      window.DeviceOrientationEvent.requestPermission = ok;
      window.DeviceMotionEvent.requestPermission = ok;
      // kad se traženi tekst (ili element zadan oznakom u uglatim zagradama) zaustavi – tri sličice na istom mjestu, unutar
      // zaslona – zaslon je „stigao”
      window.__stop = (re) => new Promise((res) => {
        const r = re[0] === '[' ? null : new RegExp(re); let last = null, same = 0; const t0 = performance.now();
        const loop = () => {
          const el = [...document.querySelectorAll(r ? 'div,span' : re)].find((d) => (!r || (d.childElementCount === 0 && r.test(d.textContent))) && d.getBoundingClientRect().width > 0 && getComputedStyle(d).visibility !== 'hidden');
          const q = el ? el.getBoundingClientRect() : null;
          const on = q && q.left >= 0 && q.right <= innerWidth + 1;
          if (on && last !== null && Math.abs(q.left - last) < 0.3) same++; else same = 0;
          last = q ? q.left : null;
          if (same === 1) window.__arr = Date.now() / 1000;
          if (same >= 3) return res(window.__arr);
          if (performance.now() - t0 > 4000) return res(null);
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      });
    });
    await p.goto(BASE + '/'); await p.waitForTimeout(8000);
    await p.addStyleTag({ content: 'canvas{visibility:hidden!important}' });
    if (prep) await prep(p);
    const cdp = await ctx.newCDPSession(p);
    let frames = [];
    cdp.on('Page.screencastFrame', (f) => { frames.push({ data: f.data, t: f.metadata.timestamp }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
    for (const [name, act, re] of moves) {
      frames = [];
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: 390, maxHeight: 844 });
      const stop = p.evaluate((re) => window.__stop(re), re);
      await act(p);
      const t0 = await stop;
      await p.waitForTimeout(1500);
      await cdp.send('Page.stopScreencast');
      if (t0 === null) { bad.push(`${name}: zaslon nije stigao (nema „${re}”)`); console.log(`GREŠKA  ${name}: zaslon nije stigao`); continue; }
      const seen = frames.filter((f) => f.t >= t0 - 0.02);
      const r = await lab.evaluate(analyse, { frames: seen, t0, B, STEP, SHARE, AREA });
      console.log(`${r.pops.length ? 'ISKAČE ' : 'u redu '} ${name.padEnd(34)} sličica nakon dolaska ${r.n}${r.pops.map((q) => `\n          ${q.ms} ms: ${q.x}–${q.x2} × ${q.y}–${q.y2} px, ${q.n} polja, jačina ${q.max} (razmak sličica ${q.gap} ms)`).join('')}`);
      r.pops.forEach((q) => {
        bad.push(`${name}: nakon ${q.ms} ms na ${q.x}–${q.x2} × ${q.y}–${q.y2} px`);
        if (OUT) { const s = name.replace(/[^a-zčćžšđ0-9]+/gi, '-') + '-' + q.ms; fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(`${OUT}/${s}-prije.jpg`, Buffer.from(seen[q.a].data, 'base64')); fs.writeFileSync(`${OUT}/${s}-poslije.jpg`, Buffer.from(seen[q.b].data, 'base64')); }
      });
      await p.waitForTimeout(400);
    }
    await ctx.close();
  };
  // dodir na natpis u donjoj traci
  const tab = (t) => async (p) => { const q = await p.evaluate((t) => { const el = [...document.querySelectorAll('div,span')].filter((d) => d.childElementCount === 0 && d.textContent === t).map((d) => d.getBoundingClientRect()).find((r) => r.width && r.top > innerHeight * 0.8); return el ? { x: el.left + el.width / 2, y: el.top + el.height / 2 } : null; }, t); await p.touchscreen.tap(q.x, q.y); };
  const markTap = (m) => async (p) => { await p.locator(`[data-savjet="${m}"]`).first().click({ timeout: 4000 }); };
  const label = (l) => async (p) => { await p.locator(`[aria-label="${l}"]`).first().click({ timeout: 4000 }); };
  const textTap = (re) => async (p) => { await p.evaluate((re) => { const r = new RegExp(re); let el = [...document.querySelectorAll('div,span')].find((d) => d.childElementCount === 0 && r.test(d.textContent) && d.getBoundingClientRect().width > 0 && getComputedStyle(d).visibility !== 'hidden' && d.getBoundingClientRect().left >= 0 && d.getBoundingClientRect().left < innerWidth); while (el && el.getAttribute('role') !== 'button') el = el.parentElement; el.click(); }, re.source); };
  const seed = async (p) => { await p.evaluate(() => { const { useApp, DEMO_REVIEWS } = window.__bat; useApp.setState({ myReviews: DEMO_REVIEWS.slice(0, 8).map((r, i) => ({ ...r, id: 'isk' + i, public: i % 2 === 0, updatedAt: Date.now() - i * 86400000 * 9 })) }); }); await p.waitForTimeout(700); };
  // (tekst po kojem se zna da je zaslon stigao mora postojati samo na njemu: „Dnevni kviz” piše i na gumbu u Podrumu)
  const only = process.argv[4]; // (jedan tijek: 1, 2 ili 3)
  const flows = [
    () => run(seed, [['Analiza → Traži', tab('TRAŽI'), 'Traži vina'], ['Traži → Podrum', tab('PODRUM'), 'Moj podrum'], ['Podrum → Traži', tab('TRAŽI'), 'Traži vina'], ['Traži → Analiza', tab('ANALIZA'), '[data-savjet="nova-casa"]']]),
    () => run(async (p) => { await seed(p); await tab('PODRUM')(p); await p.waitForTimeout(1500); }, [['Podrum → Akademija', markTap('akademija'), 'Kako kušati'], ['Akademija → natrag', label('Natrag'), 'Moj podrum'], ['Podrum → Dnevni kviz', textTap(/Dnevni kviz/), '^Pitanje']]),
    () => run(async (p) => { await seed(p); await tab('TRAŽI')(p); await p.waitForTimeout(1500); }, [['Traži → stranica vina', textTap(/^(Plavac mali|Graševina|Pošip|Malvazija)/), 'Početnik'], ['stranica vina → natrag', label('Natrag'), 'Traži vina'], ['Traži → Podrum (2)', tab('PODRUM'), 'Moj podrum']]),
  ];
  await Promise.all((only ? [flows[+only - 1]] : flows).map((f) => f().catch((e) => { bad.push('tijek je stao: ' + e.message.split('\n')[0]); console.log('GREŠKA  tijek je stao:', e.message.split('\n')[0]); })));
  console.log(bad.length ? '\nNE VALJA:\n- ' + bad.join('\n- ') : '\nNišta ne iskače: sve ulazi i izlazi glatko.');
  await b.close();
  process.exit(bad.length ? 1 : 0);
})();
