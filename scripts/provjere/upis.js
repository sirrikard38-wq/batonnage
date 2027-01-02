// Upis podataka o vinu u novoj analizi (vlasnik, 30. 12. 2026.: „dok unesem ime vina … cijela aplikacija ide gore dolje, ne, već se
// linija samo glatko mora prilagoditi”). Snima se svaka sličica:
//  – dok se piše, ništa se ne smije pomaknuti; crta se sa svakim slovom produlji za širinu najšireg znaka, glatko;
//  – kad se podatak potvrdi (Enter), odmah je spremno sljedeće polje, a svaki dio stranice najviše jednom glatko dođe na novo
//    mjesto: samo u jednu stranu, bez skoka, i ništa ne iskoči niti nestane odjednom. Isto i kotačići (berba, alkohol, cijena).
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/upis.js <port> [š = 390] [v = 844] [slova %] [stil ukrasnog slova 0–4]
// (~40 s; provjeri i 320 568 35). Izlaz s kodom 1 ako nešto ne valja; SVE=1 ispiše i ono što je u redu.
const { chromium, devices } = require('playwright');
const [PORT = 8783, W = 390, H = 844, SL = '', STIL = ''] = process.argv.slice(2);
const TXT = { Naziv: 'Plavac mali Dingač', Vinarija: 'Vinogradarsko-vinarska zadruga', Sorta: 'Plavac', Podrijetlo: 'Dalm' };
let bad = 0;
const say = (ok, s) => { if (!ok) bad += 1; if (!ok || process.env.SVE) console.log((ok ? '    ' : 'PAD ') + s); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: +W, height: +H }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => say(false, 'greška na stranici: ' + e.message));
  await p.addInitScript(() => { sessionStorage.setItem('bt-skip-intro', '1'); window.__savjeti = { only: 'nema' }; });
  await p.goto(`http://localhost:${PORT}/batonnage/`);
  await p.waitForTimeout(3300);
  if (SL) { await p.evaluate((k) => window.__bat.useApp.setState({ textScale: +k }), SL); await p.waitForTimeout(500); }
  // (ukrasno slovo bira se nasumično; `stil` ga odredi)
  if (STIL) await p.evaluate((k) => { const f = Math.random; Math.random = () => (+k + 0.5) / 5; setTimeout(() => (Math.random = f), 1200); }, STIL);
  await p.evaluate(() => document.querySelector('[data-savjet="nova-casa"]').click());
  await p.waitForTimeout(1700);
  await p.locator('textarea').first().click();
  await p.waitForTimeout(300);
  await p.evaluate(() => {
    window.__film = [];
    const root = document.querySelector('[data-savjet="razine"]').parentElement;
    const sc = root.parentElement;
    const names = new Map(); let n = 0;
    const id = (el) => { if (!names.has(el)) names.set(el, (el.dataset.savjet || el.querySelector('textarea')?.getAttribute('aria-label') || (el.textContent || el.tagName).trim().slice(0, 14) || 'dio') + '#' + n++); return names.get(el); };
    const op = (el) => { let o = 1; for (let x = el; x && x !== sc; x = x.parentElement) o *= +getComputedStyle(x).opacity; return o; };
    const stick = [...sc.parentElement.children].find((d) => d.style.position === 'absolute' && d.style.right === '3px');
    const go = (t) => {
      const ta = document.querySelector('textarea'); const line = ta && ta.nextElementSibling;
      const f = { t, y: {}, st: Math.round(sc.scrollTop), w: line ? line.getBoundingClientRect().width : 0, n: ta ? ta.value.length : 0 };
      for (const el of [...root.children, ...root.querySelectorAll('[data-red]')]) { const r = el.getBoundingClientRect(); if (r.height) f.y[id(el)] = [+r.top.toFixed(1), +r.height.toFixed(0), +op(el).toFixed(2)]; }
      if (stick) f.stick = +stick.lastElementChild.getBoundingClientRect().bottom.toFixed(1);
      window.__film.push(f);
      requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  });
  const film = () => p.evaluate(() => window.__film.splice(0));
  // najveći pomak u sličici, sveden na 17 ms (sporija sličica na opterećenom računalu nije skok)
  const biggest = (pts) => { let s = 0; for (let i = 1; i < pts.length; i++) s = Math.max(s, (Math.abs(pts[i].y - pts[i - 1].y) * 17) / Math.max(17, pts[i].t - pts[i - 1].t)); return s; };
  const report = (what, f, still) => {
    const before = bad;
    for (const k of new Set(f.flatMap((x) => Object.keys(x.y)))) {
      const pts = f.filter((x) => x.y[k]).map((x) => ({ t: x.t, y: x.y[k][0], o: x.y[k][2] }));
      const vis = pts.filter((x) => x.y < +H && x.o > 0.05);
      if (vis.length < 2) continue;
      let up = 0, down = 0;
      for (let i = 1; i < vis.length; i++) { const d = vis[i].y - vis[i - 1].y; if (d > 0.6) down += d; if (d < -0.6) up -= d; }
      const step = biggest(vis);
      const a = f.find((x) => x.y[k]), z = [...f].reverse().find((x) => x.y[k]);
      const popIn = a !== f[0] && a.y[k][2] > 0.35 && a.y[k][0] < +H, popOut = z !== f[f.length - 1] && z.y[k][2] > 0.35 && z.y[k][0] < +H;
      const back = Math.min(up, down);
      const ok = back <= 3 && step <= 34 && !popIn && !popOut && (!still || up + down <= 1);
      if (!ok || up + down > 3) say(ok, `${what} – ${k}: ${vis[0].y.toFixed(0)} → ${vis[vis.length - 1].y.toFixed(0)}, najveći korak ${step.toFixed(0)} px${back > 3 ? `, natrag ${back.toFixed(0)} px` : ''}${popIn ? ', iskoči' : ''}${popOut ? ', nestane odjednom' : ''}`);
    }
    // štap uz desni rub: mijenja duljinu glatko
    const st = f.filter((x) => x.stick !== undefined).map((x) => ({ t: x.t, y: x.stick }));
    if (st.length > 1) { const s = biggest(st); say(s <= 6, `${what} – štap uz rub: najveći korak ${s.toFixed(1)} px`); }
    console.log(`${bad === before ? 'u redu' : 'PAD   '} ${what} (${f.length} sličica, odlistano ${f[0].st} → ${f[f.length - 1].st})`);
  };
  for (const [label, txt] of Object.entries(TXT)) {
    const ph = (await p.locator('textarea').count()) ? await p.locator('textarea').first().getAttribute('aria-label') : 'ništa';
    if (ph !== label) { say(false, `otvoreno je „${ph}” umjesto „${label}”`); break; }
    const seen = await p.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return [document.activeElement.tagName, Math.round(r.top), Math.round(r.bottom)]; });
    say(seen[0] === 'TEXTAREA' && seen[1] >= 0 && seen[2] <= +H - 70, `polje „${label}” spremno je za upis i vidi se (${seen})`);
    const widths = [];
    for (const ch of txt) { await p.keyboard.type(ch); await p.waitForTimeout(label === 'Naziv' ? 290 : 40); widths.push(await p.evaluate(() => window.__film[window.__film.length - 1].w)); }
    await p.waitForTimeout(500);
    const f = await film();
    // (prijedlozi za sortu i podrijetlo pojave se jednom, kad se upišu dva slova)
    report('upis ' + label, f, label === 'Naziv' || label === 'Vinarija');
    if (label === 'Naziv') {
      const grow = widths.map((x, i) => (i ? x - widths[i - 1] : 0));
      const per = Math.max(...grow);
      const lineStep = biggest(f.map((x) => ({ t: x.t, y: x.w })));
      // (na početku je najmanje trećina zaslona, na kraju najviše cijela širina; između raste svaki put jednako)
      say(per > 10 && grow.every((g, i) => g >= -0.5 && (g < 1 || Math.abs(g - per) < 2 || i < 6 || widths[i] >= widths[widths.length - 1] - 1)), `crta po slovu raste jednako: ${grow.map((g) => g.toFixed(0)).join(' ')}`);
      say(lineStep <= 8, `crta raste glatko: najviše ${lineStep.toFixed(1)} px u sličici`);
    }
    await p.keyboard.press('Enter');
    await p.waitForTimeout(700);
    report('potvrda ' + label, await film());
  }
  // kotačići: odabir (dodir na stavku desno od sredine), sam prelazak na sljedeći i na kraju zatvaranje
  for (const what of bad ? [] : ['berba', 'alkohol', 'cijena']) {
    const at = await p.evaluate(() => {
      const wheel = document.querySelector('[data-savjet="razine"]').previousElementSibling;
      const sc = [...wheel.querySelectorAll('div')].find((e) => e.scrollWidth > e.clientWidth + 40 && /auto|scroll/.test(getComputedStyle(e).overflowX));
      if (!sc) return null;
      const r = sc.getBoundingClientRect();
      return { x: r.left + r.width / 2 + 90, y: r.top + r.height / 2 };
    });
    if (!at) { say(false, 'nema kotačića: ' + what); break; }
    await p.touchscreen.tap(at.x, at.y);
    await p.waitForTimeout(2050);
    report('kotačić ' + what, await film());
  }
  console.log(bad ? `PAD: ${bad}` : 'Sve u redu.');
  await b.close();
  process.exit(bad ? 1 : 0);
})();
