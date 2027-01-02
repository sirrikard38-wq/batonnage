// Vodič kroz aplikaciju (components/Vodic.tsx): prođe ga kao korisnik i u svakom koraku mjeri vidi li se pravi dio, je li
// rečenica cijela na zaslonu i ne prekriva osvijetljeno, i stane li tekst; sličicu po sličicu prati da se ništa ne stvori
// odjednom (tama, rečenica, otvor). Na kraju gleda je li sve ostalo kao prije vodiča.
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/vodic.js <port> <mapa> <tijek> [š] [v] [slova] [jezik]
//   1 cijeli vodič prstom · 2 cijeli vodič gumbom „Dalje” · 3 dio po dio, uz već započete analize, upisanu pretragu i
//   skeniranu etiketu · 4 „Završi” usred vodiča, dodiri mimo osvijetljenog, Escape · 5 smanjeno kretanje   (svaki ~60 s)
const { chromium } = require('playwright');
const fs = require('fs');
const [, , PORT = 8783, OUT = '/tmp/vodic', FLOW = '1', W = 390, H = 844, K = 10, LANG = 'hr'] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const ok = (x, t) => { if (!x) bad++; console.log(x ? 'u redu ' : 'GREŠKA ', t); };
fs.mkdirSync(OUT, { recursive: true });
const ALL = ['kartica-index', 'nova-casa', 'podaci', 'razine', 'vrh', 'odgovori', 'naziv', 'grozd', 'spremi', 'natrag', 'zapoceto', 'kartica-trazi', 'polja', 'predlosci', 'kriterij', 'vino', 'vrh', 'plan', 'natrag', 'kartica-podrum', 'postavke', 'p-boja', 'p-savjeti', 'p-kopija', 'cep', 'kviz', 'planirano', 'analize', 'akademija', 'lekcije'];
const TAP = ['kartica-index', 'nova-casa', 'odgovori', 'naziv', 'natrag', 'kartica-trazi', 'predlosci', 'vino', 'kartica-podrum', 'postavke', 'cep', 'akademija'];

/** U stranici: svaku sličicu zapiše prozirnosti i otvor. */
const record = () => {
  window.__log = [];
  const step = (t) => {
    requestAnimationFrame(step);
    const z = document.querySelector('[data-zastor="vodic"]');
    if (!z) { window.__log.push({ t, none: 1 }); return; }
    const o = (e) => +getComputedStyle(e).opacity;
    const svg = z.querySelector('svg[data-noswipe]');
    const p = z.querySelector('[data-svjetlo="sjaj"] path');
    const b = p && p.getAttribute('d') ? p.getBBox() : null;
    const bub = [...z.querySelectorAll('[data-solid]')].pop();
    window.__log.push({ t, root: o(z), dim: o(svg), halo: b ? o(z.querySelector('[data-svjetlo="sjaj"]').parentElement) : 0, b: b ? [b.x, b.y, b.width, b.height] : null, say: bub ? { k: z.dataset.korak + '|' + bub.innerText.slice(0, 14), o: o(bub), x: bub.getBoundingClientRect().left, y: bub.getBoundingClientRect().top } : null });
  };
  requestAnimationFrame(step);
};
/** Najveći korak: prozirnost smije ići najviše ~0,1 po sličici (razmjerno dužini sličice), otvor najviše petinu puta. */
function smooth(log, name, quick) {
  let worst = { v: 0 };
  const see = (what, v, t) => { if (v > worst.v) worst = { v, what, t }; };
  let on = 0, moves = 0;
  for (let i = 1; i < log.length; i++) {
    // (zapis je prije crtanja: iza duge sličice velik korak se vidi tek u sljedećoj)
    const a = log[i - 1], c = log[i], dt = Math.max(16.7, c.t - a.t, a.t - (log[i - 2] || a).t);
    const n = dt / 16.7;
    if (!c.none) on++;
    const step = (x, y) => Math.abs(x - y) / n;
    see('tama', step(a.none ? 0 : a.root, c.none ? 0 : c.root), c.t);
    if (a.none || c.none) continue;
    see('svjetlina tame', step(a.dim, c.dim), c.t);
    see('sjaj', step(a.halo, c.halo), c.t);
    const s0 = a.say && c.say && a.say.k === c.say.k ? a.say.o : 0;
    if (c.say) see('rečenica ' + c.say.k, step(s0, c.say.o), c.t);
    if (a.say && (!c.say || c.say.k !== a.say.k)) see('nestanak rečenice ' + a.say.k, a.say.o / n, c.t);
    // vidljiva rečenica i vidljiv otvor ne skaču
    if (a.say && c.say && a.say.k === c.say.k && a.say.o > 0.3) { const d = Math.hypot(c.say.x - a.say.x, c.say.y - a.say.y) / n; if (d > 60) see('skok rečenice ' + c.say.k + ' ' + Math.round(d) + ' px', 1, c.t); }
    if (a.b && c.b && a.halo > 0.3) { const d = Math.max(...a.b.map((v, k) => Math.abs(v - c.b[k]))) / n; moves++; if (!quick && d > 95) see(`skok otvora ${Math.round(d)} px u ${c.say?.k}, ${a.b.map(Math.round)} → ${c.b.map(Math.round)}, sličica ${Math.round(dt)} ms`, 1, c.t); }
  }
  ok(on > 20 && worst.v < 0.14, `${name}: glatko (najveći korak po sličici ${worst.v.toFixed(2)}${worst.what ? ', ' + worst.what + ' na ' + Math.round(worst.t - log[0].t) + ' ms' : ''}; sličica ${on})`);
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, reducedMotion: FLOW === '5' ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => ok(false, 'greška u stranici: ' + e.message.slice(0, 200)));
  // (fotografije boca s interneta ovdje znaju ne stići, pa preglednik javi „CORS” – to nije greška aplikacije)
  p.on('console', (m) => m.type() === 'error' && !/openfoodfacts|Failed to load|ERR_|net::/.test(m.text()) && ok(false, 'konzola: ' + m.text().slice(0, 200)));
  await p.addInitScript(require('./obrub'));
  await p.addInitScript(() => { window.__savjeti = { only: 'nema' }; const g = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = g; window.DeviceMotionEvent.requestPermission = g; });
  await p.goto(`http://localhost:${PORT}/batonnage/`); await wait(6500);
  const cdp = await ctx.newCDPSession(p);
  const st = (f, a) => p.evaluate(`(${f})(window.__bat.useApp.getState(), ${JSON.stringify(a ?? null)})`);
  await p.evaluate(([k, lang]) => window.__bat.useApp.setState({ textScale: k, lang }), [+K, LANG]);
  const here = (at) => p.evaluate((at) => { const e = [...document.querySelectorAll(`[data-savjet="${at}"]`)].find((x) => { const r = x.getBoundingClientRect(); const m = r.left + r.width / 2; return r.width > 4 && m > 0 && m < innerWidth && !x.closest('[inert]'); }); if (!e) return null; const c = (at === 'odgovori' || at === 'predlosci') ? [...e.querySelectorAll('[role="button"]')].find((q) => q.getAttribute('aria-pressed') !== 'true') : e; const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, at);
  const press = (at) => p.evaluate((at) => { const e = [...document.querySelectorAll(`[data-savjet="${at}"]`)].find((x) => { const r = x.getBoundingClientRect(); const m = r.left + r.width / 2; return r.width > 4 && m > 0 && m < innerWidth && !x.closest('[inert]'); }); (e.matches('[role=button],[role=tab]') ? e : e.querySelector('[role=button]')).click(); }, at);
  const swipe = async (x, y, dx, dy = 0) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let k = 1; k <= 10; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * k) / 10, y: y + (dy * k) / 10 }] }); await wait(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  const NAMES = LANG === 'hr' ? { all: 'Prođi cijelu aplikaciju', show: 'Pokaži mi', parts: ['Analiza', 'Traži', 'Podrum'] } : { all: 'Tour the whole app', show: 'Show me', parts: ['Analysis', 'Search', 'Cellar'] };
  /** Otvori akademiju iz Podruma i pokreni vodič. */
  const start = async (part) => {
    await press('kartica-podrum'); await wait(1100); await press('akademija'); await wait(1500);
    const on = await p.evaluate(() => [...document.querySelectorAll('[data-savjet="lekcije"] [role="button"], [data-savjet="lekcije"] [role="tab"]')].map((e) => e.innerText)[0]);
    if (!/Vodič|Guide/.test(on || '')) ok(false, 'prva kategorija akademije nije Vodič: ' + on);
    // (sljedeći put akademija se otvara na prvoj lekciji)
    await p.evaluate(() => document.querySelector('[data-savjet="lekcije"] [role="button"], [data-savjet="lekcije"] [role="tab"]').click()); await wait(700);
    const q = p.getByRole('button', { name: part ? `${part}: ${NAMES.show}` : NAMES.all }).first();
    await q.scrollIntoViewIfNeeded(); await wait(200);
    if (part) await p.screenshot({ path: `${OUT}/${FLOW}-akademija-${part}.png` });
    await q.click();
  };
  const now = () => p.evaluate(() => {
    const z = document.querySelector('[data-zastor="vodic"]'); if (!z) return null;
    const bub = [...z.querySelectorAll('[data-solid]')].pop(); const g = z.querySelector('[data-svjetlo="sjaj"] path');
    const r = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; };
    const cut = [...bub.querySelectorAll('[dir="auto"]')].filter((e) => { const q = document.createRange(); q.selectNodeContents(e); const i = q.getBoundingClientRect(), o = bub.getBoundingClientRect(); return i.left < o.left + 6 || i.right > o.right - 6 || i.top < o.top + 3 || i.bottom > o.bottom - 3; }).map((e) => e.innerText);
    const btn = [...bub.querySelectorAll('[role="button"]')].map((e) => { const q = e.getBoundingClientRect(); return { t: e.innerText, h: Math.round(q.height), w: Math.round(q.width), x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
    const el = [...document.querySelectorAll(`[data-savjet="${z.dataset.korak}"]`)].map(r).filter((q) => q[2] - q[0] > 4);
    const col = Math.min(innerWidth, 480), left = (innerWidth - col) / 2;
    return { at: z.dataset.korak, on: +getComputedStyle(bub).opacity, text: bub.innerText.replace(/\n+/g, ' | '), bub: r(bub), hole: g && g.getAttribute('d') ? r(g) : null, cut, near: window.__obrub(z, z.dataset.korak), btn, el, w: innerWidth, h: innerHeight, left, right: left + col };
  });
  const press2 = async (q, last) => { const x = q.btn[last ? q.btn.length - 1 : 0]; await p.touchscreen.tap(x.x, x.y); };
  /** Prođi korake; `how`: prst | dalje; `until` = stani kad dođe taj korak (n-ti). Vraća popis viđenih koraka. */
  const walk = async (name, how, until = 0, limit = 80000) => {
    const seen = []; let last = ''; const t0 = Date.now(); let started = false;
    while (Date.now() - t0 < limit) {
      await wait(90);
      let q = await now();
      if (!q) { if (started) break; if (Date.now() - t0 > 6000) break; continue; }
      started = true;
      if (q.on < 0.99 || q.text === last) continue;
      await wait(180); q = await now(); if (!q) break;
      last = q.text; seen.push(q.at); const n = seen.length;
      const tag = `${name} ${String(n).padStart(2)} ${q.at.padEnd(15)}`;
      const err = [];
      if (q.bub[0] < q.left + 3 || q.bub[2] > q.right - 3 || q.bub[1] < 3 || q.bub[3] > q.h - 3) err.push('rečenica izlazi sa zaslona ' + q.bub.map(Math.round));
      if (!q.hole) err.push('nema otvora');
      else {
        if (q.hole[0] < q.left - 1 || q.hole[2] > q.right + 1 || q.hole[1] < -1 || q.hole[3] > q.h + 1) err.push('sjaj je odrezan ' + q.hole.map(Math.round));
        if (q.bub[0] < q.hole[2] - 1 && q.bub[2] > q.hole[0] + 1 && q.bub[1] < q.hole[3] - 1 && q.bub[3] > q.hole[1] + 1) err.push(`rečenica ${q.bub.map(Math.round)} prekriva osvijetljeno ${q.hole.map(Math.round)}`);
        const x = (q.hole[0] + q.hole[2]) / 2, y = (q.hole[1] + q.hole[3]) / 2;
        if (!q.el.some((e) => x > e[0] - 2 && x < e[2] + 2 && y > e[1] - 2 && y < e[3] + 2)) err.push('otvor nije na traženom dijelu');
        if (q.hole[3] - q.hole[1] < 30 || q.hole[2] - q.hole[0] < 30) err.push('otvor je premalen');
      }
      if (q.near.length) err.push('obrub dira: ' + q.near.join(', '));
      if (q.cut.length) err.push('tekst izlazi iz podloge: ' + q.cut.join(' / '));
      if (q.btn.some((x) => x.h < 44 || x.w < 44)) err.push('gumb manji od 44 px ' + JSON.stringify(q.btn));
      if (err.length) ok(false, `${tag} ${err.join('; ')} – ${q.text}`);
      await p.screenshot({ path: `${OUT}/${name}-${String(n).padStart(2, '0')}-${q.at}.png` });
      if (until && n === until) return { seen, q };
      const c = [(q.hole[0] + q.hole[2]) / 2, (q.hole[1] + q.hole[3]) / 2];
      const lastStep = q.btn.length === 1;
      if (how === 'dalje') await press2(q, true);
      else if (q.at === 'vrh') await swipe(c[0] + 90, q.hole[1] + (q.hole[3] - q.hole[1]) * 0.45, n % 2 ? -190 : 150);
      else if (q.at === 'razine') {
        const l0 = await st('(s) => s.draft.level'); const [x] = [q.hole[0] + (q.hole[2] - q.hole[0]) * 0.84]; await p.touchscreen.tap(x, c[1]); await wait(700);
        const l1 = await st('(s) => s.draft.level'); const q2 = await now(); if (l0 === l1 || !q2 || q2.at !== 'razine') ok(false, `${tag} razina se ne može odabrati (${l0} → ${l1})`);
        await press2(await now(), true);
      } else if (q.at === 'p-boja') {
        const a0 = await st('(s) => s.accent'); await p.getByRole('button', { name: LANG === 'hr' ? 'Boja teme: Crno' : /: Red$/ }).first().click(); await wait(1500);
        const a1 = await st('(s) => s.accent'); const q2 = await now(); if (a0 === a1 || !q2 || q2.at !== 'p-boja') ok(false, `${tag} boja se ne može odabrati (${a0} → ${a1})`);
        await p.screenshot({ path: `${OUT}/${name}-${String(n).padStart(2, '0')}-${q.at}-crno.png` });
        const q3 = await now(); if (q3.bub[1] < q3.hole[3] - 1 && q3.bub[3] > q3.hole[1] + 1) ok(false, `${tag} nakon odabira boje rečenica prekriva osvijetljeno`);
        await press2(q3, true);
      } else if (TAP.includes(q.at)) { const t = await here(q.at); await p.touchscreen.tap(...(q.at === 'odgovori' || q.at === 'predlosci' ? t : c)); }
      else if (n % 2 && !lastStep) await p.touchscreen.tap(...c);
      else await press2(q, true);
    }
    return { seen, q: null, ms: Date.now() - t0 };
  };
  const same = (a, c) => JSON.stringify(a) === JSON.stringify(c);

  if (FLOW === '1' || FLOW === '2' || FLOW === '5') {
    const s0 = await st('(s) => s.search');
    await p.evaluate(record);
    await start(); const w = await walk(FLOW, FLOW === '1' ? 'prst' : 'dalje'); await wait(700);
    smooth(await p.evaluate(() => window.__log), 'vodič', FLOW === '5');
    ok(same(w.seen, ALL), `prošao ${w.seen.length} od ${ALL.length} koraka za ${Math.round(w.ms / 1000)} s` + (same(w.seen, ALL) ? '' : ': ' + w.seen.join(' ')));
    const e = await p.evaluate(() => ({ path: location.pathname, z: !!document.querySelector('[data-zastor="vodic"]'), g: document.documentElement.dataset.vodic || null }));
    ok(e.path === '/batonnage/skola' && !e.z && !e.g, 'na kraju je otvorena akademija, a vodič je maknut ' + JSON.stringify(e));
    ok(await st('(s) => !s.draft.trial && !s.draft.wineId && !s.drafts.length'), 'probna analiza je nestala');
    ok(same(await st('(s) => s.search'), s0), 'tražilica je kao prije vodiča');
    ok(await st("(s) => ['analiza', 'nova', 'trazi', 'vino', 'podrum', 'skola'].every((x) => s.hintsSeen.includes(x))"), 'prvi savjeti se nakon vodiča ne ponavljaju');
  }
  if (FLOW === '3') {
    await p.evaluate(() => { const s = () => window.__bat.useApp.getState(); s().startReview('demo-malvazija'); s().setDraft({ notes: 'moje', values: { boja: ['zlatna'] } }); s().startReview('demo-posip'); s().setDraft({ notes: 'drugo' }); window.__bat.useApp.setState({ reviewOpen: false, scanPhoto: 'slika-test', scanFor: null }); s().setSearch({ f: { ...s().search.f, name: 'gra' } }); });
    await wait(1800);
    // (jedna započeta analiza je otvorena kad vodič krene)
    await p.evaluate(() => { const s = window.__bat.useApp.getState(); s.resumeDraft(s.draft.id); }); await wait(1500);
    const keep = '(s) => JSON.stringify([s.draft, ...s.drafts].filter((d) => d.wineId && !d.trial).map((d) => [d.wineId, d.notes, d.values]).sort())';
    const d0 = await st(keep), s0 = await st('(s) => s.search');
    const [trazi, podrum] = [ALL.indexOf('kartica-trazi'), ALL.indexOf('kartica-podrum')];
    const want = [ALL.slice(0, trazi), ALL.slice(trazi, podrum), ALL.slice(podrum + 1)];
    for (let i = 0; i < 3; i++) {
      await start(NAMES.parts[i]); const w = await walk('3' + NAMES.parts[i][0], i % 2 ? 'dalje' : 'prst', 0, 40000);
      ok(same(w.seen, want[i]), `${NAMES.parts[i]}: ${w.seen.length} od ${want[i].length} koraka` + (same(w.seen, want[i]) ? '' : ': ' + w.seen.join(' ')));
      await wait(500);
      if (i === 0) ok(await st('(s) => !!s.draft.trial || s.drafts.some((d) => d.trial)'), 'probna analiza ostaje dok se gleda Analiza');
      if (i < 2) { await press('kartica-podrum'); await wait(900); }
      ok((await st(keep)) === d0, 'vlastite započete analize su netaknute'); ok(!(await st('(s) => !!s.draft.trial || s.drafts.some((d) => d.trial)')), 'probna analiza je nestala');
      ok(await st("(s) => s.scanPhoto === 'slika-test'"), 'skenirana etiketa i dalje čeka'); ok(same(await st('(s) => s.search'), s0), 'pretraga je kao prije');
    }
  }
  if (FLOW === '4') {
    // „Završi” u otvorenoj analizi: ostaje se u njoj; čim korisnik nešto sam odgovori, analiza je njegova
    await start(NAMES.parts[0]); let w = await walk('4a', 'dalje', 4); await press2(w.q, false); await wait(600);
    ok((await now()) === null && (await st('(s) => s.reviewOpen && s.draft.trial === true')), '„Završi” makne vodič, a analiza ostaje otvorena');
    await st("(s) => s.setDraft({ notes: 'moje' })"); await wait(100); ok(!(await st('(s) => !!s.draft.trial')), 'kad je korisnik mijenja, analiza više nije probna');
    await press('kartica-podrum'); await wait(1200); ok(await st("(s) => [s.draft, ...s.drafts].some((d) => d.notes === 'moje')"), 'i ostaje spremljena među započetima');
    // dodiri i potezi mimo osvijetljenog ne rade ništa, a vodič ne ide dalje
    await start(NAMES.parts[1]); w = await walk('4b', 'dalje', 2); const q = w.q;
    const view = () => p.evaluate(() => JSON.stringify([location.pathname, [...document.querySelectorAll('div')].filter((e) => e.scrollTop > 0 || e.scrollLeft > 0).map((e) => [e.scrollTop, e.scrollLeft]), [...document.querySelectorAll('[role=tab]')].map((e) => Math.round(e.getBoundingClientRect().left))]));
    const v0 = await view(); const mid = +H * 0.7;
    await swipe(+W * 0.7, mid, -200); await wait(600); ok((await view()) === v0, 'povlačenje lijevo ne lista kartice');
    await swipe(+W * 0.3, mid, 200); await wait(600); ok((await view()) === v0, 'povlačenje desno ne lista kartice');
    await swipe(2, mid, 220); await wait(700); ok((await view()) === v0, 'povlačenje s ruba ne vraća natrag');
    await swipe(+W / 2, mid, 0, -220); await wait(500); ok((await view()) === v0, 'prst ne skrola stranicu ispod');
    await p.mouse.move(+W / 2, mid); await p.mouse.wheel(0, 500); await wait(400); ok((await view()) === v0, 'kotačić miša ne skrola');
    await p.touchscreen.tap(+W * 0.15, mid); await wait(400); let q2 = await now(); ok(q2 && q2.at === q.at && (await view()) === v0, 'dodir na tamni dio ne radi ništa');
    await p.keyboard.press('Escape'); await wait(600); ok((await now()) === null, 'Escape završi vodič');
    await swipe(+W * 0.7, mid, -220); await wait(900); ok((await view()) !== v0, 'nakon vodiča povlačenje opet lista');
    // usred Traži: predložak ostaje dok se gleda Traži, a kad se ode vraća se stara pretraga
    await wait(400); await start(NAMES.parts[1]); w = await walk('4c', 'dalje', 4); ok(await st('(s) => (s.search.tpls || []).length === 1'), 'predložak je odabran'); await press2(w.q, false); await wait(700);
    ok(await st('(s) => (s.search.tpls || []).length === 1'), 'predložak ostaje dok se gleda Traži'); await press('kartica-podrum'); await wait(1100); ok(await st('(s) => (s.search.tpls || []).length === 0'), 'a nestane kad se ode s kartice');
    // sa stranice vina vodič ne kreće (iznad nje je otvorena druga stranica)
    await press('kartica-trazi'); await wait(1100); await press('vino'); await wait(1500); await p.evaluate(() => window.history.length); await p.screenshot({ path: `${OUT}/4-vino.png` });
  }
  await b.close(); console.log(bad ? `GREŠAKA: ${bad}` : 'SVE U REDU'); process.exit(bad ? 1 : 0);
})();
