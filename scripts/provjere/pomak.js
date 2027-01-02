// Nova analiza: nakon odgovora stranica se sama pomakne do sljedeće stavke (vlasnik, 2. 1. 2027.: „jako naglo to napravi i nasilno …
// mora biti malo otmjenija”). Snima se svaka sličica:
// 1 = kategorije Vidno i Okusno: pokret polako krene i polako stane, ide samo naprijed i bez skoka, nikad brže od 520 px/s, a sljedeća
//     stavka dođe na trećinu zaslona (ili stranica do svog kraja);
// 2 = prst na stranici odmah je zaustavi; odgovor dodirnut usred pokreta vrijedi i povede stranicu dalje; otvorena se analiza sama ne
//     pomiče; uz smanjeno kretanje nema pomaka.
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/pomak.js <port> <1|2> [š = 390] [v = 844] [slova % = 10]
// (~45 s po dijelu; provjeri i 320 568 35). Izlaz s kodom 1 ako nešto ne valja.
const { chromium, devices } = require('playwright');
const [PORT = 8783, PART = '1', W = 390, H = 844, SL = 10] = process.argv.slice(2).map(Number).map((x, i) => (Number.isNaN(x) ? undefined : x));
const TOP = 520;
let bad = 0;
const say = (ok, what, more = '') => { if (!ok) bad += 1; console.log(`${ok ? 'u redu' : 'PAD   '} ${what}${more ? ` (${more})` : ''}`); };

(async () => {
  const b = await chromium.launch();
  const open = async (calm) => {
    const c = await b.newContext({ ...devices['iPhone 13'], viewport: { width: W, height: H }, deviceScaleFactor: 3, reducedMotion: calm ? 'reduce' : 'no-preference' });
    const p = await c.newPage();
    p.on('pageerror', (e) => say(false, 'greška na stranici', e.message));
    await p.addInitScript(() => { sessionStorage.setItem('bt-skip-intro', '1'); window.__savjeti = { only: 'nema' }; });
    await p.goto(`http://localhost:${PORT}/batonnage/`);
    await p.waitForFunction(() => window.__bat, null, { timeout: 20000 });
    await p.evaluate((k) => window.__bat.useApp.setState({ hints: false, textScale: k }), SL);
    await p.evaluate(() => {
      const W = innerWidth;
      const seen = (e) => { const r = e.getBoundingClientRect(); return !e.closest('[inert]') && r.height > 0 && r.left >= -2 && r.left < W - 2; };
      window.__items = () => [...document.querySelectorAll('[data-item]')].filter(seen);
      window.__page = (el) => { let s = el.parentElement; while (s && !/auto|scroll/.test(getComputedStyle(s).overflowY)) s = s.parentElement; return s; };
      // (mjesto na zaslonu, ne `scrollTop`: broji se i dio piksela)
      window.__watch = (el, ms) => new Promise((ok) => {
        const out = []; const t0 = performance.now();
        const f = (t) => { out.push([t - t0, el.getBoundingClientRect().top]); if (t - t0 < ms) requestAnimationFrame(f); else ok(out); };
        requestAnimationFrame(f);
      });
    });
    return p;
  };
  const begin = (p) => p.evaluate(() => {
    const s = window.__bat.useApp.getState();
    s.startNewReview();
    s.setDraft({ level: 3, type: 'crno', wineId: 'new', year: '2020', alcohol: '13', price: 'p2', info: { name: 'Proba', producer: 'X', sort: 'Y', region: 'Z', type: 'crno' } });
  });
  /** Dovedi stavku `i` na visinu `y` i vrati gdje joj je prvi odgovor i što je ispod nje. */
  const put = async (p, i, y) => {
    await p.evaluate(([i, y]) => { const el = window.__items()[i]; window.__page(el).scrollTop += el.getBoundingClientRect().top - y; }, [i, y]);
    await p.waitForTimeout(450);
    return p.evaluate((i) => {
      const [el, next] = window.__items().slice(i);
      const r = [...el.querySelectorAll('button')].find((x) => !x.closest('[data-savjet="naziv"]')).getBoundingClientRect();
      const sc = window.__page(el);
      return { key: el.dataset.item, x: r.left + r.width / 2, y: r.top + r.height / 2, next: next?.getBoundingClientRect().top, left: sc.scrollHeight - sc.clientHeight - sc.scrollTop };
    }, i);
  };
  const watch = (p, i, ms) => p.evaluate(([i, ms]) => window.__watch(window.__items()[i], ms), [i, ms]);
  /** Put stranice: od prve do zadnje sličice u kojoj se mijenja. */
  const path = (f) => {
    const a = f.findIndex((x) => Math.abs(x[1] - f[0][1]) > 0.05);
    if (a < 0) return null;
    let z = f.length - 1;
    while (Math.abs(f[z][1] - f[f.length - 1][1]) < 0.05) z -= 1;
    const mv = f.slice(a - 1, z + 2).map(([t, y]) => [t - f[a - 1][0], f[0][1] - y]);
    const steps = mv.slice(1).map(([, y], i) => y - mv[i][1]);
    const at = (ms) => mv.filter((x) => x[0] <= Math.max(0, ms)).pop()[1];
    const long = mv[mv.length - 1][0], all = mv[mv.length - 1][1];
    // (brzina kroz barem 45 ms: kad jedna sličica zakasni, pomak se vidi tek u sljedećoj)
    const fast = Math.max(...mv.map(([t, y], i) => { const e = mv.slice(i).find((x) => x[0] - t >= 45); return e ? (Math.abs(e[1] - y) * 1000) / (e[0] - t) : 0; }));
    return { all, long, first: at(150), last: all - at(long - 150), back: Math.min(0, ...steps), step: Math.max(...steps), fast };
  };
  const smooth = (what, r, more) => {
    const text = `${r.all.toFixed(0)} px za ${(r.long / 1000).toFixed(1)} s, najbrže ${r.fast.toFixed(0)} px/s, najveći korak ${r.step.toFixed(0)} px, prvih 150 ms ${r.first.toFixed(1)} px, zadnjih ${r.last.toFixed(1)} px${more ? `, ${more}` : ''}`;
    say(r.back > -0.5 && r.fast <= TOP && r.step <= TOP * 0.042 && r.first <= 9 && r.last <= 7 && r.long >= 600, what, text);
  };

  if (PART === 1) {
    const p = await open();
    await begin(p);
    await p.waitForTimeout(4200);
    for (const [cat, name] of [[0, 'Vidno'], [2, 'Okusno']]) {
      if (cat) { await p.evaluate((c) => document.querySelector('[data-savjet="vrh"]').querySelectorAll('[role="button"],button')[c].click(), cat); await p.waitForTimeout(2200); }
      const list = await p.evaluate(() => window.__items().length);
      let moved = 0;
      for (let i = 0; i < list - 1 && moved < 4; i++) {
        const s = await put(p, i, H * 0.62);
        // (dolje je traka s karticama: odgovor se mora moći dodirnuti)
        if (s.y > H - 100 || s.y < 60) continue;
        const film = watch(p, i, 3000);
        await p.touchscreen.tap(s.x, s.y);
        const r = path(await film);
        const now = await p.evaluate((i) => { const n = window.__items()[i + 1]; const sc = window.__page(n); return { top: n.getBoundingClientRect().top, left: sc.scrollHeight - sc.clientHeight - sc.scrollTop, chosen: Object.keys(window.__bat.useApp.getState().draft.values || {}).length }; }, i);
        if (s.next < H * 0.55 || !r) { if (r) say(false, `${name}, ${s.key}: sljedeća je već visoko, a stranica se pomaknula`); continue; }
        moved += 1;
        smooth(`${name}, ${s.key}`, r);
        const there = Math.abs(now.top - H * 0.34) <= 2 || Math.abs(r.all - H * 0.5) <= 2 || now.left <= 2;
        say(there, `${name}, ${s.key}: stane gdje treba`, `sljedeća na ${Math.round((now.top / H) * 100)} % visine${now.left <= 2 ? ', kraj stranice' : ''}`);
      }
      say(moved >= 2, `${name}: stranica se pomaknula nakon odgovora`, `${moved} puta`);
    }
  }

  if (PART === 2) {
    const p = await open();
    await begin(p);
    await p.waitForTimeout(1200);
    const tops = await p.evaluate(() => new Promise((ok) => {
      const sc = window.__page(window.__items()[0]); const out = new Set(); const t0 = performance.now();
      const f = (t) => { out.add(sc.scrollTop); if (t - t0 < 3200) requestAnimationFrame(f); else ok([...out]); };
      requestAnimationFrame(f);
    }));
    say(tops.length === 1 && tops[0] === 0, 'otvorena se analiza sama ne pomiče');
    const cdp = await p.context().newCDPSession(p);
    const finger = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await p.evaluate(() => document.querySelector('[data-savjet="vrh"]').querySelectorAll('[role="button"],button')[2].click());
    await p.waitForTimeout(2200);
    // prst usred pokreta: stranica stane odmah i ostane
    let i = 0;
    let s = await put(p, i, H * 0.62);
    while (s.next < H * 0.6 || s.y > H - 100) s = await put(p, ++i, H * 0.62);
    let film = watch(p, i, 2600);
    await p.touchscreen.tap(s.x, s.y);
    await p.waitForTimeout(900);
    await finger('touchStart', W - 14, H * 0.5);
    const held = await p.evaluate((i) => window.__items()[i].getBoundingClientRect().top, i);
    await p.waitForTimeout(700);
    await finger('touchEnd');
    const f = await film;
    const rest = f[f.length - 1][1];
    say(Math.abs(rest - held) <= 1.5 && f[0][1] - rest > 20 && f[0][1] - rest < s.next - H * 0.34 - 20, 'prst odmah zaustavi stranicu', `stala nakon ${(f[0][1] - rest).toFixed(0)} px, poslije ${Math.abs(rest - held).toFixed(1)} px`);
    // odgovor dodirnut usred pokreta: vrijedi, a stranica mirno krene dalje od mjesta na kojem je stala
    let j = i + 1;
    s = await put(p, j, H * 0.5);
    while (s.y > H - 100 || s.next < H * 0.6) s = await put(p, ++j, H * 0.5);
    await p.touchscreen.tap(s.x, s.y);
    await p.waitForTimeout(800);
    const two = await p.evaluate((i) => { const el = window.__items()[i]; const r = [...el.querySelectorAll('button')].find((x) => !x.closest('[data-savjet="naziv"]')).getBoundingClientRect(); return { key: el.dataset.item, x: r.left + r.width / 2, y: r.top + r.height / 2, low: r.top < innerHeight - 90 }; }, j + 1);
    if (two.low) {
      film = watch(p, j + 1, 3200);
      await p.touchscreen.tap(two.x, two.y);
      const g = await film;
      const values = await p.evaluate((k) => (window.__bat.useApp.getState().draft.values || {})[k] || [], two.key);
      say(values.length === 1, 'odgovor dodirnut usred pokreta vrijedi', `${two.key}: ${values}`);
      const r = path(g);
      if (r) say(r.back > -0.5 && r.fast <= TOP, 'i nakon njega stranica ide mirno', `${r.all.toFixed(0)} px, najbrže ${r.fast.toFixed(0)} px/s`);
    }
    await p.context().close();

    // uz smanjeno kretanje stranica ostaje gdje jest
    const c = await open(true);
    await begin(c);
    await c.waitForTimeout(2600);
    const q = await put(c, 1, H * 0.62);
    film = watch(c, 1, 1800);
    await c.touchscreen.tap(q.x, Math.min(q.y, H - 100));
    say(!path(await film), 'uz smanjeno kretanje nema pomaka');
    await c.context().close();
  }

  await b.close();
  console.log(bad ? `NE VALJA: ${bad}` : 'SVE U REDU');
  process.exit(bad ? 1 : 0);
})();
