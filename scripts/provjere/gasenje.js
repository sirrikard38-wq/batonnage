// Dodir na križić: odmah nestane i jednom se brzo povuče (0,34 s), a naziv dotad stoji i brzi drugi dodir ne vraća obrisano.
// Onda „Obrisano · Vrati 8,7 s”: stoji nasumično 8,5–10 s (s gašenjem), sat (sekunde i desetinke) teče točno i bez prestanka,
// znamenke samo klize i nijedna se ne gasi (vlasnik, 27. 12.), na kraju se lokvica polako ugasi (~0,84 s), a
// ostale lokvice glatko dođu na njezino mjesto; „Vrati” radi i usred gašenja. Kad nestane zadnja, čaše i natpisi glatko
// dođu na novo mjesto i u novu veličinu (vlasnik, 24. 12.: ništa ne smije skočiti).
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/gasenje.js <port> [š v]   (~55 s)
const { chromium } = require('playwright');
const [, , PORT = 8781, W = 390, H = 760] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const KRIZIC = 0.34; // s, koliko se križić povlači (DRAW_MS u PenCross.tsx)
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
      // naziv i križić (z), „Obrisano · Vrati” (v), koliko je kojeg poteza križića povučeno (p: 0–1)
      const kriz = (c, u) => {
        const sad = c.querySelector('[aria-label^="Nastavi analizu"]');
        const p = [...c.querySelectorAll('[aria-label^="Obriši"] path')].map((e) => { const s = getComputedStyle(e), d = parseFloat(s.strokeDasharray); return d ? Math.max(0, 1 - parseFloat(s.strokeDashoffset) / d) : 1; });
        return { z: sad ? +getComputedStyle(sad.parentElement).opacity : null, v: u ? +getComputedStyle(u.parentElement).opacity : 0, p };
      };
      const vidi = (e) => e.getClientRects().length && !e.closest('[inert]');
      // sat: mjesto obiju vrpci (koja je znamenka u prozoru, s razlomkom dok klizi) i najmanja prozirnost od znamenke do gumba
      const sat = (u) => {
        const v = [...u.querySelectorAll('[dir=auto]')].filter((x) => /^\d(\n\d)+$/.test(x.textContent));
        if (v.length !== 2) return null;
        const [s, d] = v.map((x) => -new DOMMatrix(getComputedStyle(x.parentElement).transform).m42 / (x.offsetHeight / x.textContent.split('\n').length));
        let o = 1; for (const x of v) for (let e = x; e !== u; e = e.parentElement) o = Math.min(o, +getComputedStyle(e).opacity);
        const r = v.map((x) => x.parentElement.parentElement.getBoundingClientRect());
        return { s, d: d - 1, o, sir: r[1].right - r[0].left, od: r[0].left - u.getBoundingClientRect().left };
      };
      const kor = () => {
        requestAnimationFrame(kor);
        const g = [...document.querySelectorAll('[role=button]')].filter((e) => /^(Nastavi analizu|Vrati analizu): /.test(e.getAttribute('aria-label') || '') && vidi(e));
        let red = g[0]; while (red && getComputedStyle(red).flexWrap !== 'wrap') red = red.parentElement;
        const lok = {};
        if (red) for (const c of red.children) { const e = c.querySelector('[aria-label^="Nastavi analizu"],[aria-label^="Vrati analizu"]'); const u = c.querySelector('[aria-label^="Vrati analizu"]'); const r = c.getBoundingClientRect(); lok[e.getAttribute('aria-label').replace(/^.*?: /, '')] = { o: +getComputedStyle(c).opacity, x: r.left, y: r.top, sat: u ? sat(u) : null, w: r.width, ...kriz(c, u) }; }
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
    const stoji = kraj.s - KRIZIC;
    ok(stoji > 8.4 && stoji < 10.35, `${ime}: „Vrati” stoji ${f2(stoji)} s (8,5–10)`);
    // križić: oba poteza odmah nestanu pa se redom povuku, samo jednom; dotad se ništa drugo ne mijenja
    const k = r.filter((q) => q.s >= 0 && q.lok[ime] && q.s < KRIZIC + 0.7).map((q) => ({ ...q.lok[ime], s: q.s }));
    const poc = (k.find((q) => q.p.length && q.p[0] < 0.999) || { s: 0 }).s; // (od dodira do prvog pomaka prođe koja sličica)
    const crta = k.filter((q) => q.s < poc + KRIZIC - 0.03), potezi = k.filter((q) => q.s < poc + KRIZIC + 0.05), naj = [0, 1].map((i) => Math.min(...potezi.map((q) => q.p[i])));
    const gotov = [0, 1].map((i) => { const x = potezi.findIndex((q) => q.p[i] < 0.05); const y = potezi.findIndex((q, j) => j > x && q.p[i] > 0.97); return y < 0 ? null : potezi[y].s - poc; });
    ok(poc && poc < 0.2 && k[0].p.length === 2 && naj.every((x) => x < 0.05) && gotov[0] && gotov[1] > gotov[0] && gotov[1] < KRIZIC + 0.03, `${ime}: križić odmah nestane pa se povuče, prvi potez gotov nakon ${f2(gotov[0] || 0)} s, drugi nakon ${f2(gotov[1] || 0)} s`);
    const iza = potezi.filter((q) => q.s >= poc);
    ok(iza.length > 4 && iza[0].p.every((x) => x < 0.02) && iza.every((q, i) => !i || q.p.every((x, j) => x >= iza[i - 1].p[j] - 0.001)), `${ime}: oba poteza nestanu u istoj sličici, a poslije samo rastu`);
    ok(crta.every((q) => q.z > 0.99 && q.v < 0.01), `${ime}: dok se križić povlači, naziv stoji, a „Vrati” se ne vidi`);
    const dolazi = k.find((q) => q.v > 0.98), oba = Math.max(...k.map((q) => Math.min(q.z, q.v)));
    ok(dolazi && dolazi.s < poc + KRIZIC + 0.6 && oba < 0.2, `${ime}: „Obrisano · Vrati” gotovo nakon ${f2(dolazi ? dolazi.s : 0)} s, oba teksta odjednom najviše ${f2(oba)}`);
    ok(kraj.s - dim.s > 0.6 && kraj.s - dim.s < 1.1 && korak < 0.06, `${ime}: gasi se ${f2(kraj.s - dim.s)} s, najveći korak prozirnosti ${f2(korak)}`);
    // sat: broj u prozoru uvijek je vrijeme koje još preostaje (na desetinku), vrpce idu samo prema nuli i nikad se ne gase
    const n = r.filter((q) => q.lok[ime] && q.lok[ime].sat && q.s > poc + KRIZIC + 0.05).map((q) => ({ ...q.lok[ime].sat, jos: kraj.s - 0.03 - q.s, t: q.s }));
    const pise = (q) => Math.round(q.s) + (((Math.round(q.d) % 10) + 10) % 10) / 10;
    // (usred prijelaza znamenka je između dviju: tada vrijedi i jedna i druga)
    const krivo = n.filter((q) => q.jos > 0.1 && Math.abs(q.d - Math.round(q.d)) < 0.2 && Math.abs(q.s - Math.round(q.s)) < 0.2 && Math.abs(pise(q) + 0.05 - q.jos) > 0.1);
    const natrag = n.filter((q, i) => i && (q.s > n[i - 1].s + 0.01 || (q.d > n[i - 1].d + 0.01 && q.d - n[i - 1].d < 9)));
    const stoji1 = n.filter((q) => Math.abs(q.d - Math.round(q.d)) < 0.12).length / n.length;
    ok(n.length > 300 && !krivo.length, `${ime}: sat ${pise(n[0] || { s: 0, d: 0 }).toFixed(1)} → ${pise(n.at(-1) || { s: 0, d: 0 }).toFixed(1)} s, krivih sličica ${krivo.length} od ${n.length}${krivo[0] ? ' ' + JSON.stringify(krivo[0]) : ''}`);
    ok(n.every((q) => q.o > 0.999) && !natrag.length, `${ime}: znamenke se nikad ne gase i ne vraćaju (desetinka miruje u ${Math.round(stoji1 * 100)} % sličica)`);
    ok(Math.max(...n.map((q) => q.od)) - Math.min(...n.map((q) => q.od)) < 0.6 && Math.max(...n.map((q) => q.sir)) - Math.min(...n.map((q) => q.sir)) < 0.6, `${ime}: sat stoji na mjestu, uvijek jednako širok`);
    return { r, kraj: kraj.s };
  };
  const skok = (r, od, uzmi, sto, max) => { const q = r.filter((x) => x.s >= od && uzmi(x) !== null && uzmi(x) !== undefined).map((x) => [x.s, uzmi(x)]); let m = 0; for (let i = 1; i < q.length; i++) m = Math.max(m, Math.abs(q[i][1] - q[i - 1][1]) / Math.max(1, (q[i][0] - q[i - 1][0]) / 0.0167)); ok(m <= max, `${sto}: ukupno ${Math.round(Math.abs(q.at(-1)[1] - q[0][1]))} px, najveći korak ${f2(m)} px`); };
  const tri = async () => {
    const { p, dir, log } = await open(['demo-malvazija', 'demo-posip', 'demo-grasevina']);
    let t0 = await dir('Obriši započetu analizu: Pošip');
    // brzi drugi dodir na isto mjesto, dok se križić još povlači
    const ima = () => p.evaluate(() => { const s = window.__bat.useApp.getState(); return [s.draft, ...s.drafts].some((d) => d.wineId === 'demo-posip'); });
    await p.evaluate(() => { const r = document.querySelector('[aria-label="Vrati analizu: Pošip"]').getBoundingClientRect(); window.__dvaput = [r.right - 24, r.top + r.height / 2]; });
    const [dx, dy] = await p.evaluate(() => window.__dvaput); await wait(120); await p.touchscreen.tap(dx, dy); await wait(180); await p.touchscreen.tap(dx, dy); await wait(250);
    ok(!(await ima()), 'brzi drugi i treći dodir na križić: analiza ostaje obrisana');
    await wait(11600);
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
    const t0 = await dir('Obriši započetu analizu: Pošip'); await wait(12200);
    const a = tijek(await log(), t0, 'Pošip');
    if (a) { skok(a.r, a.kraj - 0.2, (x) => x.sk, '„Skeniraj”', 14); skok(a.r, a.kraj - 0.2, (x) => x.no, '„Nova analiza”', 14); skok(a.r, a.kraj - 0.2, (x) => x.h, 'visina čaša', 14); }
    await p.context().close();
  };
  await Promise.all([tri(), jedna()].map((x) => x.catch((e) => { bad++; console.log('GREŠKA', String(e).slice(0, 300)); })));
  await b.close(); console.log(bad ? `PAD (${bad})` : 'PROLAZ'); process.exit(bad ? 1 : 0);
})();
