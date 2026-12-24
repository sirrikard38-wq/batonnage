// „Obrisano · Vrati 9 s”: stoji nasumično 8,5–10 s (s gašenjem), sekunde teku točno, na kraju se polako ugasi (~0,84 s), a
// ostale lokvice glatko dođu na njezino mjesto; „Vrati” radi i usred gašenja. Kad nestane zadnja, čaše i natpisi glatko
// dođu na novo mjesto i u novu veličinu (vlasnik, 24. 12.: ništa ne smije skočiti).
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/gasenje.js <port> [š v]   (~55 s)
const { chromium } = require('playwright');
const [, , PORT = 8781, W = 390, H = 760] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const ok = (x, t) => { if (!x) bad++; console.log(x ? 'u redu ' : 'GREŠKA ', t); };
const f2 = (x) => (Math.round(x * 100) / 100).toFixed(2);
(async () => {
  const b = await chromium.launch();
  const open = async (ids) => {
    const p = await (await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: true, isMobile: true })).newPage();
    p.on('pageerror', (e) => { bad++; console.log('GREŠKA u stranici', e.message.slice(0, 200)); });
    await p.addInitScript(() => { const g = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = g; window.DeviceMotionEvent.requestPermission = g; });
    await p.goto(`http://localhost:${PORT}/batonnage/`); await wait(6500);
    await p.evaluate((ids) => { for (const id of ids) { window.__bat.useApp.getState().startReview(id); window.__bat.useApp.getState().setDraft({ notes: 'x' }); } window.__bat.useApp.setState({ reviewOpen: false }); }, ids);
    await wait(2200);
    // svaku sličicu: prozirnost lokvice, položaji lokvica, napisane sekunde, natpisi uz čaše
    await p.evaluate(() => {
      window.__log = [];
      const vidi = (e) => e.getClientRects().length && !e.closest('[inert]');
      const kor = () => {
        requestAnimationFrame(kor);
        const g = [...document.querySelectorAll('[role=button]')].filter((e) => /^(Nastavi analizu|Vrati analizu): /.test(e.getAttribute('aria-label') || '') && vidi(e));
        let red = g[0]; while (red && getComputedStyle(red).flexWrap !== 'wrap') red = red.parentElement;
        const lok = {};
        if (red) for (const c of red.children) { const e = c.querySelector('[aria-label^="Nastavi analizu"],[aria-label^="Vrati analizu"]'); const u = c.querySelector('[aria-label^="Vrati analizu"]'); const r = c.getBoundingClientRect(); const s = u && [...u.querySelectorAll('[dir=auto]')].filter((x) => /^\d+$/.test(x.textContent) && +getComputedStyle(x).opacity > 0.5)[0]; lok[e.getAttribute('aria-label').replace(/^.*?: /, '')] = { o: +getComputedStyle(c).opacity, x: r.left, y: r.top, s: s ? +s.textContent : null, w: r.width }; }
        const nat = (t) => { const e = [...document.querySelectorAll('[dir=auto]')].filter((x) => x.textContent === t && vidi(x)).pop(); return e ? e.getBoundingClientRect().top : null; };
        const cv = document.querySelector('[data-glide="2"]');
        window.__log.push({ t: performance.now(), lok, sk: nat('Skeniraj'), no: nat('Nova analiza'), h: cv ? cv.getBoundingClientRect().height : null });
      };
      requestAnimationFrame(kor);
    });
    await wait(200);
    const dir = async (ime) => { const q = await p.evaluate((ime) => { const e = [...document.querySelectorAll('[role=button]')].filter((x) => x.getAttribute('aria-label') === ime && x.getClientRects().length && !x.closest('[inert]') && !x.closest('[aria-hidden="true"]'))[0]; if (!e) return null; const bar = document.querySelector('[role=tab]').getBoundingClientRect().top; let r = e.getBoundingClientRect(); if (r.bottom > bar - 4 || r.top < 60) { e.scrollIntoView({ block: 'center' }); r = e.getBoundingClientRect(); } return [r.left + r.width / 2, r.top + r.height / 2]; }, ime); if (!q) return ok(false, 'nema gumba „' + ime + '”'); await wait(120); await p.evaluate(() => { window.__log = []; }); const t = await p.evaluate(() => performance.now()); await p.touchscreen.tap(q[0], q[1]); return t; };
    return { p, dir, log: () => p.evaluate(() => window.__log) };
  };
  /** Od dodira do nestanka jedne lokvice. */
  const tijek = (l, t0, ime) => {
    const r = l.map((q) => ({ s: (q.t - t0) / 1000, ...q }));
    const dim = r.find((q) => q.s > 1 && q.lok[ime] && q.lok[ime].o < 0.98), kraj = r.find((q) => q.s > 1 && !q.lok[ime]);
    if (!dim || !kraj) return ok(false, `${ime}: ne ugasi se`);
    const o = r.filter((q) => q.s >= dim.s && q.lok[ime]).map((q) => [q.s, q.lok[ime].o]); let korak = 0; for (let i = 1; i < o.length; i++) korak = Math.max(korak, Math.abs(o[i][1] - o[i - 1][1]) / Math.max(1, (o[i][0] - o[i - 1][0]) / 0.0167));
    ok(kraj.s > 8.4 && kraj.s < 10.35, `${ime}: stoji ${f2(kraj.s)} s (8,5–10)`);
    ok(kraj.s - dim.s > 0.6 && kraj.s - dim.s < 1.1 && korak < 0.06, `${ime}: gasi se ${f2(kraj.s - dim.s)} s, najveći korak prozirnosti ${f2(korak)}`);
    // sekunde: napisani broj uvijek je onoliko cijelih sekundi koliko još preostaje (zaokruženo naviše)
    const n = r.filter((q) => q.lok[ime] && q.lok[ime].s !== null && q.s > 0.5); let krivo = 0; for (const q of n) { const jos = kraj.s - q.s; if (q.lok[ime].s < jos - 0.35 || q.lok[ime].s > jos + 1.35) krivo++; }
    const niz = n.map((q) => q.lok[ime].s).filter((x, i, a) => !i || x !== a[i - 1]);
    ok(n.length && !krivo && niz.every((x, i) => !i || x === niz[i - 1] - 1), `${ime}: odbrojava ${niz.join(' ')} s`);
    return { r, kraj: kraj.s };
  };
  const skok = (r, od, uzmi, sto, max) => { const q = r.filter((x) => x.s >= od && uzmi(x) !== null && uzmi(x) !== undefined).map((x) => [x.s, uzmi(x)]); let m = 0; for (let i = 1; i < q.length; i++) m = Math.max(m, Math.abs(q[i][1] - q[i - 1][1]) / Math.max(1, (q[i][0] - q[i - 1][0]) / 0.0167)); ok(m <= max, `${sto}: ukupno ${Math.round(Math.abs(q.at(-1)[1] - q[0][1]))} px, najveći korak ${f2(m)} px`); };
  const tri = async () => {
    const { p, dir, log } = await open(['demo-malvazija', 'demo-posip', 'demo-grasevina']);
    let t0 = await dir('Obriši započetu analizu: Pošip'); await wait(11200);
    const a = tijek(await log(), t0, 'Pošip');
    if (a) { skok(a.r, a.kraj - 0.1, (x) => x.lok['Malvazija'] && x.lok['Malvazija'].x, 'Malvazija dolazi na mjesto Pošipa (vodoravno)', 26); skok(a.r, a.kraj - 0.1, (x) => x.lok['Malvazija'] && x.lok['Malvazija'].y, 'Malvazija dolazi na mjesto Pošipa (okomito)', 14); }
    // „Vrati” usred gašenja
    t0 = await dir('Obriši započetu analizu: Graševina');
    await p.evaluate(() => new Promise((g) => { const k = () => { const l = window.__log.at(-1), x = l && l.lok['Graševina']; x && x.o < 0.7 && performance.now() - window.__log[0].t > 2000 ? g() : setTimeout(k, 5); }; k(); }));
    const usred = await p.evaluate(() => { const e = [...document.querySelectorAll('[aria-label="Vrati analizu: Graševina"]')][0].getBoundingClientRect(); return [e.left + e.width / 2, e.top + e.height / 2, window.__log.at(-1).lok['Graševina'].o]; });
    await p.touchscreen.tap(usred[0], usred[1]); await wait(1000);
    const nakon = await p.evaluate(() => { const s = window.__bat.useApp.getState(); return [window.__log.at(-1).lok['Graševina'], [s.draft, ...s.drafts].filter((d) => d.notes).map((d) => d.wineId).join()]; });
    ok(nakon[0] && nakon[0].o > 0.98 && nakon[1] === 'demo-grasevina,demo-malvazija', `„Vrati” usred gašenja (prozirnost ${f2(usred[2])}): opet tu, na istom mjestu`);
    await p.context().close();
  };
  const jedna = async () => {
    const { p, dir, log } = await open(['demo-posip']);
    const s0 = await p.evaluate(() => { const l = window.__log.at(-1).lok['Pošip']; return l && [l.x + l.w / 2, l.w]; });
    ok(s0 && Math.abs(s0[0] - W / 2) < 1 && s0[1] < W * 0.5, `jedina započeta: u sredini, široka ${Math.round(s0[1])} px (kao i kad ih je više)`);
    const t0 = await dir('Obriši započetu analizu: Pošip'); await wait(11600);
    const a = tijek(await log(), t0, 'Pošip');
    if (a) { skok(a.r, a.kraj - 0.2, (x) => x.sk, '„Skeniraj”', 14); skok(a.r, a.kraj - 0.2, (x) => x.no, '„Nova analiza”', 14); skok(a.r, a.kraj - 0.2, (x) => x.h, 'visina čaša', 14); }
    await p.context().close();
  };
  await Promise.all([tri(), jedna()].map((x) => x.catch((e) => { bad++; console.log('GREŠKA', String(e).slice(0, 300)); })));
  await b.close(); console.log(bad ? `PAD (${bad})` : 'PROLAZ'); process.exit(bad ? 1 : 0);
})();
