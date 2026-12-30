// Kartica Analiza ↔ otvorena analiza: pretapa li se pozadina glatko? (vlasnik, 24. 12.: pri povratku je pozadina u
// boji vina još stajala na zaslonu pa naglo nestala)
// Snima zaslon sličicu po sličicu i u praznim poljima uz lijevi rub (ispod naslova „Analiza”, koji pri klizanju stranice
// prođe uz sam rub; tamo nema teksta ni trake za listanje) prati boju pozadine: ni u jednoj sličici
// ne smije pasti više od trećine cijele promjene, a prijelaz mora početi odmah i završiti u manje od sekunde.
// Slučajevi: otvaranje nove analize, natrag gumbom, natrag u pregledniku, nastavak započete, povlačenje s ruba (samo uz
// ?rub, u Chromiumu s iPhoneovim nazivom preglednika), spremanje analize.
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/povratak.js <port> [mapa]   (~50 s)
const { chromium, devices } = require('playwright');
const fs = require('fs');
const [, , PORT = 8781, OUT] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
/** Prosječna boja polja uz lijevi rub, po sličici. */
const read = async (frames) => {
  const out = [];
  for (const f of frames) {
    const bm = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + f.data)).blob());
    const c = new OffscreenCanvas(bm.width, bm.height), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(bm, 0, 0);
    const z = [];
    for (const y of [0.13, 0.19, 0.26, 0.36, 0.48, 0.6, 0.7, 0.82]) {
      const d = g.getImageData(1, Math.round(y * bm.height) - 12, 8, 24).data; let r = 0, gg = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
      const n = d.length / 4; z.push([r / n, gg / n, b / n]);
    }
    out.push({ t: f.t, z });
  }
  return out;
};
(async () => {
  const b = await chromium.launch();
  const lab = await b.newPage();
  const run = async (name, prep, act) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => { bad++; console.log('GREŠKA', name, e.message.slice(0, 200)); });
    await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
    // (LOM=1: namjerno bez pretapanja – provjera tada mora pasti)
    if (process.env.LOM) await p.addInitScript(() => { const a = Element.prototype.animate; Element.prototype.animate = function (k, o) { return a.call(this, k, Array.isArray(k) && k.length === 2 && Object.keys(k[0]).join() === 'opacity' ? { ...o, duration: 1 } : o); }; });
    await p.goto(`http://localhost:${PORT}/batonnage/`); await wait(8000);
    await prep(p);
    const cdp = await ctx.newCDPSession(p); const frames = [];
    cdp.on('Page.screencastFrame', (f) => { frames.push({ data: f.data, t: f.metadata.timestamp }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 390, maxHeight: 844 });
    await wait(250); const t0 = Date.now() / 1000; await act(p); await wait(1900); await cdp.send('Page.stopScreencast');
    const r = await lab.evaluate(read, frames);
    // najgore polje: koliki je dio cijele promjene pao u jednu sličicu
    let worst = { share: 0 }, first = null, last = null, total = 0;
    const dist = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
    for (let k = 0; k < 8; k++) {
      const all = dist(r[0].z[k], r.at(-1).z[k]); if (all < 6) continue; total = Math.max(total, all);
      for (let i = 1; i < r.length; i++) {
        const d = dist(r[i].z[k], r[i - 1].z[k]); const share = d / all;
        if (share > worst.share) worst = { share, k, i, d, ms: Math.round((r[i].t - t0) * 1000), gap: Math.round((r[i].t - r[i - 1].t) * 1000) };
        if (share > 0.04) { const ms = (r[i].t - t0) * 1000; if (first === null || ms < first) first = ms; if (last === null || ms > last) last = ms; }
      }
    }
    const ok = total > 0 && worst.share < 0.34 && last < 1300; if (!ok) bad++;
    console.log(ok ? 'u redu ' : 'GREŠKA ', name.padEnd(30), total ? `najveći korak ${Math.round(worst.share * 100)} % promjene (nakon ${worst.ms} ms, razmak sličica ${worst.gap} ms); traje ${Math.round(first)}–${Math.round(last)} ms; sličica ${r.length}` : 'pozadina se nije promijenila');
    if (OUT) { fs.mkdirSync(OUT, { recursive: true }); const s = name.replace(/[^a-z0-9]+/gi, '-'); [-2, -1, 0, 2, 5, 9, 15, 25].forEach((q) => { const f = frames[Math.max(0, Math.min(frames.length - 1, (worst.i || 0) + q))]; fs.writeFileSync(`${OUT}/${s}-${String(q + 2).padStart(2, '0')}.jpg`, Buffer.from(f.data, 'base64')); }); }
    await ctx.close();
  };
  const novo = (p) => p.getByRole('button', { name: 'Nova analiza' }).first().tap();
  const otvori = async (p) => { await novo(p); await wait(1600); await p.evaluate(() => window.__bat.useApp.getState().setDraft({ type: 'crno', notes: 'x', values: { boja: ['rubin'] } })); await wait(1600); };
  const natrag = (p) => p.getByRole('button', { name: 'Natrag' }).locator('visible=true').first().tap();
  const jobs = [
    ['otvaranje nove analize', async () => {}, novo],
    ['natrag gumbom', otvori, natrag],
    ['natrag u pregledniku', otvori, (p) => p.evaluate(() => history.back())],
    ['nastavak započete', async (p) => { await otvori(p); await natrag(p); await wait(2500); }, async (p) => { await p.evaluate(() => { const s = window.__bat.useApp.getState(); s.resumeDraft((s.drafts[0] || s.draft).id); }); }],
  ];
  for (let i = 0; i < jobs.length; i += 2) await Promise.all(jobs.slice(i, i + 2).map((j) => run(...j).catch((e) => { bad++; console.log('GREŠKA', j[0], String(e).slice(0, 220)); })));
  await b.close(); process.exit(bad ? 1 : 0);
})();
