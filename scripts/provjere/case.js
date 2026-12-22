// Analiza, dvije čaše (pješčani sat od vina, bg/kapi.ts): par se NIKAD ne okreće, a smjer kapanja se izmjenjuje.
// Zašto: 22. 12. 2026. se par na kraju prelijevanja okretao za 180°, što vlasnik nije tražio.
// Dva puna kruga (sat ubrzan, `__kapiBrzina`), u oba početna smjera. U svakoj sličici se čita platno i provjerava:
// obris čaša stoji na istom mjestu; vino je uvijek uz dno svoje čaše; kad se čaša napuni, vino ~5 s miruje, pa krene u
// suprotnom smjeru; u trenutku kad krene natrag na zaslonu se ne promijeni ništa (ni u sekundama prije i poslije nema skoka).
// Izlaz s kodom 1 ako nešto ne valja.
// Pokretanje (STRESS gradnja poslužena na /batonnage/), oko 50 s:
//   NODE_PATH=$(npm root -g) node scripts/provjere/case.js [port] [mapa za snimke]
const { chromium, devices } = require('playwright');
const fs = require('fs');
const PORT = process.argv[2] || '8767';
const OUT = process.argv[3];
const BASE = `http://localhost:${PORT}/batonnage`;

const IN_PAGE = () => {
  const cv = () => document.querySelector('[data-glass] canvas');
  // snimanje: u svakoj sličici umanjena slika platna (dva reda razlike) i stanje sata
  window.__snimi = (ms, fast) => new Promise((res) => {
    const el = cv();
    const W = 66;
    const H = Math.round((W * el.height) / el.width);
    const small = document.createElement('canvas');
    small.width = W;
    small.height = H;
    const g = small.getContext('2d', { willReadFrequently: true });
    const out = [];
    let prev = null;
    let first = null;
    const t0 = performance.now();
    window.__kapiBrzina = fast;
    const frame = (t) => {
      const k = window.__kapi();
      // (oko promjene smjera i tijekom mirovanja sat ide pravom brzinom, da se skok ne sakrije u ubrzanom vremenu)
      window.__kapiBrzina = k.miruje > 4.2 || (k.smjena && k.gore > 0.985) ? 1 : fast;
      g.clearRect(0, 0, W, H);
      g.drawImage(el, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H).data;
      let diff = 0;
      let worst = 0;
      const sum = [0, 0];
      for (let i = 0; i < W * H; i++) {
        const a = d[i * 4 + 3];
        // (koliko je ispunjena gornja, a koliko donja polovica platna: vino je gušće od stakla)
        if (a > 60) sum[i < (W * H) / 2 ? 0 : 1] += 1;
        if (prev) {
          const q = Math.max(Math.abs(a - prev[i * 4 + 3]), (Math.abs(d[i * 4] - prev[i * 4]) * Math.max(a, prev[i * 4 + 3])) / 255);
          diff += q;
          if (q > worst) worst = q;
        }
      }
      prev = d;
      if (!first) first = d;
      out.push({ t: Math.round(t - t0), gore: k.gore, uvis: k.uvis, miruje: k.miruje, smjena: k.smjena, diff: diff / (W * H), worst, sum, kapi: k.kapi.length });
      if (t - t0 < ms) requestAnimationFrame(frame);
      else res(out);
    };
    requestAnimationFrame(frame);
  });
  // obris: alfa na rubovima posuda (izvan vina) – stopa i dno obiju čaša moraju biti uvijek na istom mjestu
  window.__obris = () => {
    const el = cv();
    const g = el.getContext('2d');
    const { width: w, height: h } = el;
    const rows = [Math.round(h * 0.012), Math.round(h * 0.988), Math.round(h * 0.09), Math.round(h * 0.91)];
    return rows.map((y) => {
      const d = g.getImageData(0, y, w, 1).data;
      const on = [];
      for (let x = 0; x < w; x++) if (d[x * 4 + 3] > 50) on.push(x);
      return on.length ? [on[0], on[on.length - 1]] : [];
    });
  };
};

(async () => {
  const b = await chromium.launch();
  const bad = [];
  const one = async (dir) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => bad.push(`${dir}: greška na stranici: ${e.message}`));
    await p.addInitScript((d) => {
      const ok = () => Promise.resolve('granted');
      if (window.DeviceOrientationEvent) window.DeviceOrientationEvent.requestPermission = ok;
      if (window.DeviceMotionEvent) window.DeviceMotionEvent.requestPermission = ok;
      window.__kapiSmjer = d;
    }, dir);
    await p.addInitScript(IN_PAGE);
    await p.goto(BASE + '/');
    await p.waitForTimeout(7000);
    const o0 = await p.evaluate(() => window.__obris());
    const shots = [];
    const card = p.locator('[data-glass]').first();
    const snap = async (name) => { if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await card.screenshot({ path: `${OUT}/${dir}-${name}.png` }); shots.push(name); } };
    await snap('0');
    const job = p.evaluate((a) => window.__snimi(...a), [30000, 16]);
    const outlines = [];
    for (let i = 0; i < 14; i++) {
      await p.waitForTimeout(2050);
      outlines.push(await p.evaluate(() => window.__obris()));
      if (i % 2) await snap(String(i + 1));
    }
    const f = await job;
    const turns = [];
    for (let i = 1; i < f.length; i++) if (f[i].smjena !== f[i - 1].smjena) turns.push(i);
    if (turns.length < 2) bad.push(`${dir}: u snimci su samo ${turns.length} promjene smjera`);
    // obris stoji (±1 px)
    let moved = 0;
    for (const o of outlines) o.forEach((r, k) => r.forEach((x, j) => { moved = Math.max(moved, Math.abs(x - (o0[k][j] ?? x))); }));
    if (moved > 1) bad.push(`${dir}: obris čaša se pomaknuo ${moved} px`);
    // smjer: prvi kako je zadano, zatim naizmjence
    const dirs = [f[0].uvis, ...turns.map((i) => f[i].uvis)];
    if (dirs[0] !== (dir === 'uvis') || dirs.some((d, k) => k && d === dirs[k - 1])) bad.push(`${dir}: smjerovi nisu naizmjence (${dirs})`);
    // vino: na početku u čaši iz koje kapa, na kraju kruga u drugoj
    const side = (s) => (s[0] > s[1] ? 'gore' : 'dolje');
    if (side(f[2].sum) !== (dir === 'uvis' ? 'dolje' : 'gore')) bad.push(`${dir}: na početku vino nije u pravoj čaši`);
    for (const i of turns) {
      // mirovanje ~5 s, a u trenutku kad krene natrag slika se ne mijenja više nego inače
      const rest = f[i - 1].miruje;
      if (rest < 4.8 || rest > 5.1) bad.push(`${dir}: vino miruje ${rest.toFixed(1)} s umjesto 5`);
      const near = f.slice(Math.max(1, i - 12), i).concat(f.slice(i + 1, i + 13)).map((x) => x.worst).sort((x, y) => x - y);
      const usual = near[Math.floor(near.length * 0.8)];
      if (f[i].worst > Math.max(10, usual * 2)) bad.push(`${dir}: pri promjeni smjera slika skoči (${f[i].worst.toFixed(0)}, inače ${usual.toFixed(0)})`);
      if (side(f[i].sum) !== side(f[i - 1].sum)) bad.push(`${dir}: pri promjeni smjera vino preskoči u drugu čašu`);
      console.log(`${dir}: krene natrag nakon ${rest.toFixed(1)} s, najveća promjena točke ${f[i].worst.toFixed(0)} (inače oko te sličice ${usual.toFixed(0)}), smjer sada ${f[i].uvis ? 'uvis' : 'dolje'}`);
    }
    // nigdje u dva kruga nema skoka (dio slike koji se naglo pojavi ili nestane)
    const top = Math.max(...f.slice(1).map((x) => x.diff));
    console.log(`${dir}: obris se pomaknuo ${moved} px, najveća promjena cijele slike u sličici ${top.toFixed(2)}, sličica ${f.length}`);
    if (top > 6) bad.push(`${dir}: slika se u jednoj sličici naglo promijeni (${top.toFixed(1)})`);
    await ctx.close();
  };
  await Promise.all(['dolje', 'uvis'].map(one));
  await b.close();
  if (bad.length) {
    console.log('\nNE VALJA:\n- ' + bad.join('\n- '));
    process.exit(1);
  }
  console.log('\nČaše stoje, a vino ide naizmjence dolje i uvis.');
})();
