// Sitna strelica uz zadnju podkategoriju u analizi (`src/components/NaVrh.tsx`; vlasnik, 2. 1. 2027.: „sitna, nonšalantna … da nimalo ne
// utječe na duljinu stranice … samopojavi se, smooth tranzicija”):
//   node scripts/provjere/navrh.js <port> <1–5> [š = 390] [v = 844] [slova % = 10] [font | svi]
//  1  mjesto: sve vrste vina × razine × kategorije (uz „svi” svih deset fontova): strelica je unutar stranice, ne dira ni odgovor ni
//     naziv ni ijedan natpis, mjesto za prst ne prelazi preko odgovora, a stranica je jednako duga kao i bez nje. Isto i uz otvoren
//     opis, otvoren upis vlastitog odgovora i dodan vlastiti odgovor
//  2  pojavljivanje: dok zadnja podkategorija nema odgovora, strelice nema i ne prima dodir; kad ga dobije, pretopi se na mjestu (ništa
//     se ne pomakne), a kad ga izgubi, izblijedi. Uz otvoren opis ostane uz svoj redak; na drugo mjesto ide samo dok se ne vidi
//  3, 4  put do vrha: traje 0,8 s po podkategoriji i 0,35 s za svaki daljnji redak, jednoliko, a čep izleti iz svake boce
//  5  dodir put zaustavi i ništa drugo ne napravi, dvaput dotaknuta strelica ga ne prekine; miš i kotačić; uz „smanji pokrete” stranica je
//     odmah na vrhu
// (dodiri su pravi i na iPhoneovu pregledniku, pa se usput vidi i radi li dodir na ikonu uz sam rub zaslona, `edgeBack.ts`)
// Pokretanje na STRESS gradnji, uz NODE_PATH=$(npm root -g); 25–60 s po dijelu, dva odjednom. Provjeri i 320 568 35 i 430 932 0.
const { chromium, devices } = require('playwright');
const [port = '8783', part = '1', w = '390', h = '844', sl = '10', font = ''] = process.argv.slice(2);
const [W, H, SL] = [w, h, sl].map(Number);
const PENS = ['playball', 'berkshire', 'norican', 'dmserif', 'playfair', 'courgette', 'damion', 'stil', 'dancing', 'parisienne'];
const TYPES = ['crno', 'bijelo', 'rose', 'pjenusavo', 'desertno'];
const CATS = ['Vidno', 'Mirisno', 'Okusno', 'Zaključno'];
let bad = 0;
const say = (ok, what, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? 'u redu' : 'PAD   '}  ${what}${more ? `  (${more})` : ''}`);
};

async function open(b, { calm = false, mouse = false, pen = font === 'svi' ? '' : font } = {}) {
  const dev = { ...devices['iPhone 13'], viewport: { width: W, height: H }, deviceScaleFactor: 2, reducedMotion: calm ? 'reduce' : 'no-preference' };
  const c = await b.newContext(mouse ? { viewport: { width: W, height: H }, deviceScaleFactor: 2 } : dev);
  const p = await c.newPage();
  p.on('pageerror', (e) => say(false, 'greška na stranici', e.message));
  await p.addInitScript((f) => {
    sessionStorage.setItem('bt-skip-intro', '1');
    window.__savjeti = { only: 'nema' };
    if (f) window.__pera = f;
  }, pen);
  await p.goto(`http://localhost:${port}/batonnage/`);
  await p.waitForFunction(() => window.__bat?.useApp, null, { timeout: 20000 });
  await p.evaluate((k) => {
    window.__bat.useApp.setState({ hints: false, textScale: k });
    const s = window.__bat.useApp.getState();
    s.startNewReview();
    s.setDraft({ level: 3, type: 'crno', wineId: 'new', year: '2020', alcohol: '13', price: 'p2', info: { name: 'Proba', producer: 'X', sort: 'Y', region: 'Z', type: 'crno' } });
    /** Stranice kategorija (i one koje se ne vide), svaka sa svojim podkategorijama. */
    window.__pages = () => {
      const m = new Map();
      for (const e of document.querySelectorAll('[data-item]')) if (e.offsetHeight) m.set(e.parentElement, [...(m.get(e.parentElement) || []), e]);
      return [...m].map(([page, items]) => ({ page, items, last: items[items.length - 1] }));
    };
    window.__now = () => window.__pages().find((q) => !q.page.closest('[inert]') && Math.abs(q.page.getBoundingClientRect().left - document.querySelector('[data-ring]').getBoundingClientRect().left) < 2);
    window.__chips = (el) => [...el.querySelectorAll('[data-savjet="odgovori"] button, button[aria-pressed]')];
    window.__scroller = () => {
      let s = window.__now().page;
      while (s && !/auto|scroll/.test(getComputedStyle(s).overflowY)) s = s.parentElement;
      return s;
    };
    window.__arrow = () => window.__now().last.querySelector('[data-navrh]');
    // prozirnost kakva se vidi (i kad je neki okvir iznad blijed), 0 ako je skriveno
    window.__seen = (el) => {
      if (getComputedStyle(el).visibility === 'hidden') return 0;
      let o = 1;
      for (let n = el; n; n = n.parentElement) o *= +getComputedStyle(n).opacity;
      return o;
    };
  }, SL);
  await p.waitForTimeout(3600);
  return p;
}
const cat = async (p, c) => {
  await p.evaluate((c) => document.querySelector('[data-savjet="vrh"]').querySelectorAll('[role="button"],button')[c].click(), c);
  await p.waitForTimeout(1300);
};
/** Dno stranice: zadnja podkategorija je iznad donje trake. */
const bottom = async (p) => {
  await p.evaluate(() => {
    const s = window.__scroller();
    const r = window.__now().last.getBoundingClientRect();
    s.scrollTop += r.bottom - s.getBoundingClientRect().bottom + 40;
  });
  await p.waitForTimeout(700);
};
const middle = (p, what) => p.evaluate((what) => { const r = window[what]().getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, what);
const tap = async (p, xy) => p.touchscreen.tap(xy[0], xy[1]);

/** Mjere strelice na svim stranicama. */
const measure = (p) =>
  p.evaluate(() =>
    window.__pages().map(({ page, last }) => {
      const arrow = last.querySelector('[data-navrh]');
      const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
      const a = R(arrow.querySelector('svg'));
      const hit = R(arrow);
      const q = R(page);
      const away = (x, y) => Math.max(y.l - x.r, x.l - y.r, y.t - x.b, x.t - y.b);
      const others = [...page.querySelectorAll('button, input, textarea, [data-bocica]')].filter((e) => !arrow.contains(e) && e.offsetWidth);
      const texts = [];
      for (const e of page.querySelectorAll('[dir="auto"]')) {
        if (arrow.contains(e)) continue;
        const g = document.createRange();
        g.selectNodeContents(e);
        texts.push(...[...g.getClientRects()].filter((r) => r.width > 1).map((r) => ({ l: r.left, r: r.right, t: r.top, b: r.bottom })));
      }
      const near = Math.min(...others.map((e) => away(a, R(e))), ...texts.map((r) => away(a, r)));
      const over = Math.min(...others.map((e) => away(hit, R(e))));
      const high = page.offsetHeight;
      arrow.style.display = 'none';
      const without = page.offsetHeight;
      arrow.style.display = '';
      const rows = window.__chips(last).map(R);
      const mid = (a.t + a.b) / 2;
      const title = R(last.querySelector('[data-savjet="naziv"]'));
      const by = rows.some((r) => mid > r.t && mid < r.b) ? 'redak' : mid > title.t && mid < title.b ? 'naziv' : mid > Math.max(...rows.map((r) => r.b)) ? 'ispod' : 'NIGDJE';
      return { key: last.dataset.item, by, near, over, edge: q.r - a.r, in: a.l >= q.l && hit.b <= q.b + 0.5 && hit.r <= q.r + 0.5, grows: high - without, size: [a.r - a.l, a.b - a.t], hit: [hit.r - hit.l, hit.b - hit.t], on: arrow.dataset.navrh, seen: window.__seen(arrow) };
    })
  );
const wrong = (m) =>
  [m.near < 4 && `do najbližeg ${m.near.toFixed(1)} px`, m.over < 0 && `prst prelazi preko odgovora ${m.over.toFixed(1)} px`, m.edge < 17 && `do ruba ${m.edge.toFixed(1)} px`, !m.in && 'izlazi iz stranice', m.grows && `stranica dulja za ${m.grows} px`, m.by === 'NIGDJE' && 'nije uz podkategoriju', m.on !== '1' && 'ne vidi se'].filter(Boolean);

async function place(b) {
  const p = await open(b);
  const count = { redak: 0, naziv: 0, ispod: 0 };
  let least = 99;
  let small = 99;
  const fails = [];
  const look = async (what) => {
    for (const m of await measure(p)) {
      count[m.by] = (count[m.by] || 0) + 1;
      least = Math.min(least, m.near);
      small = Math.min(small, m.hit[0], m.hit[1]);
      const e = wrong(m);
      if (e.length) fails.push(`${what} · ${m.key} (${m.by}): ${e.join(', ')}`);
    }
  };
  // (jedan po jedan: dodiri u istom trenu pregazili bi jedan drugoga)
  const answer = () =>
    p.evaluate(async () => {
      for (let c = 0; c < 4; c++) {
        const list = window.__chips(window.__pages()[c].last).filter((x) => x.hasAttribute('aria-pressed'));
        if (list.some((x) => x.getAttribute('aria-pressed') === 'true')) continue;
        list[Math.min(1, list.length - 1)].click();
        await new Promise((ok) => setTimeout(ok, 40));
      }
    });
  const set = (type, level) => p.evaluate(([type, level]) => window.__bat.useApp.getState().setDraft({ level, type, info: { name: 'Proba', producer: 'X', sort: 'Y', region: 'Z', type } }), [type, level]);
  await p.waitForFunction(() => window.__pages().length === 4, null, { timeout: 15000 });
  const fonts = font === 'svi' ? PENS : [font];
  for (const f of fonts) {
    if (font === 'svi') {
      await p.evaluate((f) => { window.__pera = f; const A = window.__bat.useApp; A.setState({ reviewOpen: true, openSeq: A.getState().openSeq + 1 }); }, f);
      await p.waitForTimeout(1500);
      await p.waitForFunction(() => window.__pages().length === 4, null, { timeout: 15000 });
    }
    for (const type of font === 'svi' ? ['crno', 'pjenusavo'] : TYPES)
      for (const level of [1, 2, 3]) {
        await set(type, level);
        await p.waitForTimeout(350);
        await answer();
        await p.waitForTimeout(450);
        await look(`${f ? `${f} · ` : ''}${type} ${level}`);
      }
  }
  say(!fails.length, `strelica ima svoje mjesto u svim stanjima`, `uz redak ${count.redak}, uz naziv ${count.naziv}, ispod ${count.ispod}; do najbližeg najmanje ${least.toFixed(1)} px, za prst najmanje ${small.toFixed(0)} px`);
  fails.slice(0, 12).forEach((f) => console.log('        ' + f));
  if (font !== 'svi') {
    // otvoren opis, upis vlastitog odgovora i dodan vlastiti odgovor
    fails.length = 0;
    for (const level of [1, 2, 3]) {
      await set('crno', level);
      await p.waitForTimeout(400);
      await answer();
      await p.evaluate(() => window.__pages().forEach(({ last }) => last.querySelector('[data-savjet="naziv"]').click()));
      await p.waitForTimeout(500);
      await look(`otvoren opis, razina ${level}`);
      await p.evaluate(() => window.__pages().forEach(({ last }) => last.querySelector('[data-savjet="naziv"]').click()));
      await p.waitForTimeout(300);
      for (const key of ['mane', 'uskl']) {
        const has = await p.evaluate((key) => window.__pages().some(({ last }) => last.dataset.item === key), key);
        if (!has) continue;
        for (const own of ['Kvasac', 'Dimljena šunka s hrenom', 'Trulo voće']) {
          await p.evaluate((key) => { const it = window.__pages().find(({ last }) => last.dataset.item === key).last; window.__chips(it).find((x) => !x.hasAttribute('aria-pressed'))?.click(); }, key);
          await p.waitForTimeout(400);
          await look(`upis, ${key}, razina ${level}`);
          await p.evaluate(([key, own]) => { const s = window.__bat.useApp.getState(); s.setDraft({ values: { ...s.draft.values, [key]: [...(s.draft.values[key] || []), 'x:' + own] } }); }, [key, own]);
          await p.waitForTimeout(1300);
          await look(`vlastiti odgovor „${own}”, ${key}, razina ${level}`);
        }
      }
    }
    say(!fails.length, 'i uz otvoren opis, upis i vlastite odgovore');
    fails.slice(0, 12).forEach((f) => console.log('        ' + f));
  }
  await p.context().close();
}

/** Svaka sličica: koliko se strelica vidi, gdje je na zaslonu i prema prvom odgovoru svojeg retka, i gdje je stranica. */
const film = (p, ms) =>
  p.evaluate(
    (ms) =>
      new Promise((ok) => {
        const out = [];
        const arrow = window.__arrow();
        const sc = window.__scroller();
        const svg = arrow.querySelector('svg');
        const t0 = performance.now();
        const f = (t) => {
          const r = svg.getBoundingClientRect();
          const y = (r.top + r.bottom) / 2;
          const row = window.__chips(window.__now().last).map((x) => x.getBoundingClientRect()).reduce((m, x) => { const c = (x.top + x.bottom) / 2; return Math.abs(c - y) < Math.abs(m) ? y - c : m; }, 999);
          out.push({ t: t - t0, o: window.__seen(arrow), x: r.left, y, row, s: sc.scrollTop, all: sc.scrollHeight });
          if (t - t0 < ms) requestAnimationFrame(f);
          else ok(out);
        };
        requestAnimationFrame(f);
      }),
    ms
  );
const spread = (f, k) => Math.max(...f.map((x) => x[k])) - Math.min(...f.map((x) => x[k]));
const jump = (f) => Math.max(0, ...f.slice(1).map((x, i) => (Math.abs(x.o - f[i].o) / Math.max(16, x.t - f[i].t)) * 16.7));

async function appear(b) {
  const p = await open(b);
  const last = (k) => p.evaluate((k) => { const r = window.__chips(window.__now().last)[k].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, k);
  for (const c of [0, 1, 2, 3]) {
    if (c) await cat(p, c);
    await bottom(p);
    const before = await p.evaluate(() => {
      const a = window.__arrow();
      const r = a.getBoundingClientRect();
      return { seen: window.__seen(a), hit: document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).includes(a) };
    });
    say(before.seen === 0 && !before.hit, `${CATS[c]}: dok nema odgovora, strelice nema`);
    const run = film(p, 1500);
    await p.waitForTimeout(150);
    await tap(p, await last(1));
    // (u Zaključnom se nakon odgovora stranica sama pomakne do bilješki, pa se ondje gleda samo mjesto uz redak)
    const f = await run;
    const a = f.findIndex((x) => x.o > 0);
    const z = f.findIndex((x) => x.o >= 0.995);
    const long = z > 0 ? f[z].t - f[a].t : -1;
    const drop = f.slice(a).some((x, i, l) => i && x.o < l[i - 1].o - 0.005);
    say(a > 0 && long > 600 && long < 1150 && !drop && jump(f) < 0.09 && spread(f, 'x') < 0.6 && spread(f, 'row') < 0.6 && spread(f, 'all') < 0.6 && (c === 3 || spread(f, 's') < 0.6), `${CATS[c]}: pretopi se na svojem mjestu, a ništa drugo se ne pomakne`, `${(long / 1000).toFixed(2)} s, najviše ${(jump(f) * 100).toFixed(0)} % po sličici, pomak ${spread(f, 'x').toFixed(1)} / ${spread(f, 'row').toFixed(1)} px, stranica ${spread(f, 'all').toFixed(1)} px`);
    if (c === 3) await p.waitForTimeout(900);
    // odgovor maknut: izblijedi i više ne prima dodir
    const off = film(p, 1000);
    await p.waitForTimeout(120);
    await tap(p, await last(1));
    const g = await off;
    const end = g[g.length - 1];
    say(end.o === 0 && jump(g) < 0.14 && !g.slice(1).some((x, i) => x.o > g[i].o + 0.005), `${CATS[c]}: bez odgovora izblijedi`, `najviše ${(jump(g) * 100).toFixed(0)} % po sličici`);
    await tap(p, await last(1));
    await p.waitForTimeout(1200);
    // otvoren pa zatvoren opis: strelica ide sa svojim retkom
    const op = film(p, 1100);
    await p.waitForTimeout(120);
    await p.evaluate(() => window.__now().last.querySelector('[data-savjet="naziv"]').click());
    await p.waitForTimeout(500);
    await p.evaluate(() => window.__now().last.querySelector('[data-savjet="naziv"]').click());
    const q = await op;
    const by = await p.evaluate(() => Math.abs(window.__chips(window.__now().last).reduce((m, x) => { const r = x.getBoundingClientRect(); const s = window.__arrow().querySelector('svg').getBoundingClientRect(); const d = (s.top + s.bottom) / 2 - (r.top + r.bottom) / 2; return Math.abs(d) < Math.abs(m) ? d : m; }, 999)) < 2);
    if (by) say(spread(q, 'row') < 1 && jump(q) < 0.02, `${CATS[c]}: uz otvoren i zatvoren opis ostane uz svoj redak`, `odmak ${spread(q, 'row').toFixed(1)} px`);
  }
  // vlastiti odgovor popuni redak uz koji stoji: izblijedi, pa se pretopi na drugom mjestu (Mane vina su zadnje kod Amatera)
  await p.evaluate(() => window.__bat.useApp.getState().setDraft({ level: 2 }));
  await p.waitForTimeout(500);
  await cat(p, 1);
  await p.evaluate(() => { const l = window.__chips(window.__now().last).filter((x) => x.hasAttribute('aria-pressed')); if (!l.some((x) => x.getAttribute('aria-pressed') === 'true')) l[0].click(); });
  await p.waitForTimeout(1100);
  await bottom(p);
  let moved = 0;
  for (const own of ['Kvasac', 'Dimljena šunka s hrenom', 'Trulo voće', 'Plijesan', 'Mokri pas i stara krpa']) {
    const run = film(p, 1500);
    await p.waitForTimeout(100);
    await p.evaluate((own) => { const s = window.__bat.useApp.getState(); s.setDraft({ values: { ...s.draft.values, mane: [...(s.draft.values.mane || []), 'x:' + own] } }); }, own);
    const f = await run;
    const jumps = f.slice(1).filter((x, i) => Math.abs(x.y - f[i].y) > 1.5 && Math.min(x.o, f[i].o) > 0.06);
    const went = spread(f, 'y') > 1.5;
    if (went) moved++;
    say(!jumps.length && jump(f) < 0.25 && f[f.length - 1].o > 0.99, `Mirisno: vlastiti odgovor „${own}”${went ? ', strelica prijeđe na drugo mjesto dok se ne vidi' : ', strelica ostaje gdje je'}`, `najviše ${(jump(f) * 100).toFixed(0)} % po sličici`);
  }
  console.log(`        (premjestila se ${moved} puta)`);
  // maknu se svi odgovori odjednom, a retci se pritom preslože: dok blijedi, ostaje gdje je
  const run = film(p, 1000);
  await p.waitForTimeout(100);
  await p.evaluate(() => { const s = window.__bat.useApp.getState(); s.setDraft({ values: { ...s.draft.values, mane: [] } }); });
  const f = await run;
  const jumps = f.slice(1).filter((x, i) => Math.abs(x.y - f[i].y) > 1.5 && Math.min(x.o, f[i].o) > 0.06);
  say(!jumps.length && f[f.length - 1].o === 0 && !f.slice(1).some((x, i) => x.o > f[i].o + 0.005), 'Mirisno: kad se maknu svi odgovori, izblijedi na svojem mjestu', `najviše ${(jump(f) * 100).toFixed(0)} % po sličici`);
  await p.context().close();
}

/** Koliko bi put do vrha trebao trajati (s). */
const plan = (p) => p.evaluate(() => {
  let s = 0;
  for (const part of window.__now().page.children) {
    const ys = new Set(window.__chips(part).map((x) => { const r = x.getBoundingClientRect(); return Math.round((r.top + r.bottom) / 2); }));
    if (ys.size) s += 0.8 + 0.35 * (ys.size - 1);
  }
  return Math.max(0.9, s);
});

async function travel(b, list) {
  const p = await open(b);
  const fill = () => p.evaluate(() => { const l = window.__chips(window.__now().last).filter((x) => x.hasAttribute('aria-pressed')); if (!l.some((x) => x.getAttribute('aria-pressed') === 'true')) l[0].click(); });
  /** Mjesto stranice u svakoj sličici, dok se ne smiri ili ne prođe `ms`. */
  const path = (ms) => p.evaluate((ms) => new Promise((ok) => {
    const sc = window.__scroller();
    const el = window.__now().page;
    const y0 = el.getBoundingClientRect().top + sc.scrollTop;
    const out = [];
    let still = 0;
    const f = (t) => {
      const y = y0 - el.getBoundingClientRect().top;
      still = out.length && Math.abs(out[out.length - 1][1] - y) < 0.05 ? still + 1 : 0;
      out.push([t, y]);
      if ((out.length > 60 && still > 30) || t - out[0][0] > ms) ok(out);
      else requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }), ms);
  for (const [c, level] of list) {
    await p.evaluate(([level, c]) => { const s = window.__bat.useApp.getState(); s.setDraft({ level, values: c === 1 ? { ...s.draft.values, grupe: ['vocne'] } : s.draft.values }); }, [level, c]);
    await p.waitForTimeout(400);
    await cat(p, c);
    await fill();
    // (u Zaključnom se stranica nakon odgovora sama pomakne do bilješki)
    await p.waitForTimeout(c === 3 ? 2600 : 900);
    await bottom(p);
    const s = await plan(p);
    const n = await p.evaluate(() => { const l = [...window.__now().page.querySelectorAll('[data-bocica]')]; l.forEach((x) => delete x.dataset.nacin); return l.length; });
    const at = await middle(p, '__arrow');
    const run = path((s + 3) * 1000);
    await p.waitForTimeout(150);
    await tap(p, at);
    const f = await run;
    const a = f.findIndex((x) => Math.abs(x[1] - f[0][1]) > 0.05) - 1;
    if (a < 0) { say(false, `${CATS[c]}, razina ${level}: dodir na strelicu stranicu ne pomakne`); continue; }
    let z = f.length - 1;
    while (z && Math.abs(f[z][1] - f[f.length - 1][1]) < 0.05) z--;
    const long = (f[z + 1][0] - f[a][0]) / 1000;
    const all = f[a][1];
    const back = f.slice(1).some((x, i) => x[1] > f[i][1] + 0.3);
    // u sredini puta brzina je stalna (kroz barem 120 ms)
    const mid = f.filter((x) => x[0] > f[a][0] + long * 1000 * 0.36 && x[0] < f[a][0] + long * 1000 * 0.6);
    const v = mid.map((x, i) => { const e = mid.slice(i).find((y) => y[0] - x[0] >= 120); return e ? (x[1] - e[1]) / ((e[0] - x[0]) / 1000) : null; }).filter((x) => x !== null);
    const mean = v.reduce((q, x) => q + x, 0) / v.length;
    const off = Math.max(...v.map((x) => Math.abs(x / mean - 1)));
    const popped = await p.evaluate(() => [...window.__now().page.querySelectorAll('[data-bocica]')].filter((x) => x.dataset.nacin).length);
    const top = await p.evaluate(() => window.__scroller().scrollTop);
    say(top === 0 && !back && long > s - 0.35 && long < s * 1.12 + 0.1 && off < 0.16 && popped === n, `${CATS[c]}, razina ${level}: put do vrha`, `${all.toFixed(0)} px za ${long.toFixed(2)} s (po formuli ${s.toFixed(2)} s), ${mean.toFixed(0)} px/s ± ${(off * 100).toFixed(0)} %, čep izletio iz ${popped} od ${n} boca`);
  }
  await p.context().close();
}

async function touch(b) {
  const p = await open(b);
  // dodir usred puta: stranica stane, a odgovor pod prstom ostane kakav je bio; sljedeći dodir opet vrijedi
  await cat(p, 2);
  await p.evaluate(() => window.__chips(window.__now().last).find((x) => x.hasAttribute('aria-pressed')).click());
  await p.waitForTimeout(1100);
  await bottom(p);
  // (lijevi dio mjesta za prst: izvan pojasa uz rub, pa dodir ide običnim putem)
  await tap(p, await p.evaluate(() => { const r = window.__arrow().getBoundingClientRect(); return [r.left + 5, r.top + r.height / 2]; }));
  await p.waitForTimeout(1900);
  const hit = await p.evaluate(() => {
    const box = window.__scroller().getBoundingClientRect();
    const el = window.__now().items.flatMap((i) => window.__chips(i)).find((x) => { const r = x.getBoundingClientRect(); return r.top > box.top + 260 && r.bottom < box.bottom - 120 && x.getAttribute('aria-pressed') === 'false'; });
    window.__hit = el;
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2 + 6];
  });
  await tap(p, hit);
  await p.waitForTimeout(60);
  const y1 = await p.evaluate(() => window.__scroller().scrollTop);
  await p.waitForTimeout(600);
  const y2 = await p.evaluate(() => [window.__scroller().scrollTop, window.__now().items.flatMap((i) => window.__chips(i)).filter((x) => x.getAttribute('aria-pressed') === 'true').length]);
  say(y1 > 40 && Math.abs(y1 - y2[0]) < 1.1, 'dodir usred puta odmah zaustavi stranicu', `stala na ${y1.toFixed(0)} px`);
  const under = await p.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y)?.closest('button[aria-pressed]'); window.__hit = el; return el?.getAttribute('aria-pressed') ?? null; }, hit);
  const pick = await p.evaluate(() => { const el = window.__now().items.flatMap((i) => window.__chips(i)).find((x) => { const r = x.getBoundingClientRect(); return r.top > 200 && r.bottom < innerHeight - 150 && x.getAttribute('aria-pressed') === 'false'; }); window.__hit = el; const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await tap(p, pick);
  await p.waitForTimeout(250);
  const after = await p.evaluate(() => [window.__now().items.flatMap((i) => window.__chips(i)).filter((x) => x.getAttribute('aria-pressed') === 'true').length, window.__hit.getAttribute('aria-pressed')]);
  say(after[1] === 'true', 'sljedeći dodir opet odabere odgovor', `pod prstom koji je zaustavio: ${under === null ? 'prazno' : under === 'true' ? 'ODABRANO' : 'neodabrano'}, odabranih ${y2[1]} → ${after[0]}`);
  // dodir baš na odgovor: izmjeri se na istom mjestu puno puta, da se sigurno pogodi
  let chosen = 0;
  let tries = 0;
  for (let i = 0; i < 4; i++) {
    await p.waitForTimeout(500);
    await bottom(p);
    await tap(p, await middle(p, '__arrow'));
    await p.waitForTimeout(1000 + i * 350);
    const count = () => p.evaluate(() => JSON.stringify(window.__bat.useApp.getState().draft.values));
    const was = await count();
    // (odgovor pod prstom u trenutku dodira)
    const xy = await p.evaluate(() => {
      const el = window.__now().items.flatMap((i) => window.__chips(i)).find((x) => { const r = x.getBoundingClientRect(); return r.top > 250 && r.bottom < innerHeight - 200; });
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    });
    if (!xy) continue;
    tries++;
    await tap(p, xy);
    await p.waitForTimeout(450);
    if ((await count()) !== was) chosen++;
  }
  say(tries > 1 && chosen === 0, 'dodir koji zaustavi stranicu ne mijenja nijedan odgovor', `${tries} dodira`);
  // dvaput brzo dotaknuta strelica
  await bottom(p);
  const xy = await middle(p, '__arrow');
  await tap(p, xy);
  await p.waitForTimeout(130);
  await tap(p, xy);
  await p.waitForTimeout(((await plan(p)) + 1) * 1000);
  say((await p.evaluate(() => window.__scroller().scrollTop)) === 0, 'dvaput dotaknuta strelica put ne prekine');
  await p.context().close();

  // mišem i kotačićem na računalu
  const q = await open(b, { mouse: true });
  await q.evaluate(() => window.__chips(window.__now().last).find((x) => x.hasAttribute('aria-pressed')).click());
  await q.waitForTimeout(1100);
  await bottom(q);
  const m = await middle(q, '__arrow');
  await q.mouse.click(m[0], m[1]);
  await q.waitForTimeout(1400);
  await q.mouse.move(m[0] - 150, 400);
  await q.mouse.wheel(0, 40);
  await q.waitForTimeout(200);
  const w1 = await q.evaluate(() => window.__scroller().scrollTop);
  await q.waitForTimeout(500);
  const w2 = await q.evaluate(() => window.__scroller().scrollTop);
  say(w1 > 20 && Math.abs(w1 - w2) < 1.1, 'kotačić miša također zaustavi put', `${w1.toFixed(0)} → ${w2.toFixed(0)} px`);
  await q.context().close();

  const r = await open(b, { calm: true });
  await r.evaluate(() => window.__chips(window.__now().last).find((x) => x.hasAttribute('aria-pressed')).click());
  await r.waitForTimeout(1100);
  await bottom(r);
  const low = await r.evaluate(() => window.__scroller().scrollTop);
  await tap(r, await middle(r, '__arrow'));
  await r.waitForTimeout(120);
  say(low > 100 && (await r.evaluate(() => window.__scroller().scrollTop)) === 0, 'uz „smanji pokrete” stranica je odmah na vrhu');
  await r.context().close();
}

(async () => {
  const b = await chromium.launch();
  console.log(`${W}×${H}, slova +${SL} %`);
  await [place, appear, (x) => travel(x, [[0, 1], [0, 3], [2, 3]]), (x) => travel(x, [[1, 2], [3, 3]]), touch][Number(part) - 1](b);
  await b.close();
  console.log(bad ? `GREŠAKA: ${bad}` : 'PROŠLO');
  process.exit(bad ? 1 : 0);
})();
