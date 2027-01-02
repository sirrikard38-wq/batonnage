// Boca i čaša uz naziv podkategorije u analizi (`src/components/Bocica.tsx`, crtež `bg/bocica.ts`):
//   node scripts/provjere/bocica.js <port> <1|2|3>
//  1, 2  po pet načina: prva sličica je ista kao u mirovanju (bez skoka), ikona nikad ne nestane ni na sličicu, čep izleti kad treba i
//        nigdje nije odrezan, pa boca toči; nakon punog kruga (četiri dodira) ikona je točno kao na početku i ne crta se dalje
//  3     način je nasumičan i nikad isti dvaput zaredom; brzi dodiri; druga kartica usred animacije; „smanji pokrete”
const { chromium, devices } = require('playwright');
const [port = '8783', part = '1'] = process.argv.slice(2);
const WAYS = ['drhtaj', 'vrije', 'njihalo', 'poskoci', 'polako', 'pjena', 'ucasu', 'poslovima', 'vadicep', 'vodoskok'];
let bad = 0;
const say = (ok, what, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? 'u redu' : 'GREŠKA'}  ${what}${more ? '  (' + more + ')' : ''}`);
};
async function open(b, calm = false) {
  const c = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: calm ? 'reduce' : 'no-preference' });
  const p = await c.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  await p.addInitScript(() => {
    sessionStorage.setItem('bt-skip-intro', '1');
    window.__savjeti = { only: 'nema' };
    window.__pera = 'playball';
  });
  await p.goto(`http://localhost:${port}/batonnage/`);
  await p.waitForFunction(() => window.__bat && window.__bat.useApp);
  await p.evaluate(() => {
    window.__bat.useApp.setState({ hints: false, textScale: 10, sparkling: false });
    const s = window.__bat.useApp.getState();
    s.startNewReview(null, null, true);
    s.setDraft({ level: 3, type: 'crno', info: { name: 'Plavac', type: 'crno' } });
    let el = null;
    window.__blok = () => (el?.isConnected ? el : (el = [...document.querySelectorAll('[data-item="boja"]')].find((x) => !x.closest('[inert]'))));
    window.__ikona = () => window.__blok().querySelector('[data-bocica]');
    // otisak ikone u njezinu okviru (isti izrez bez obzira na veličinu platna) i rub platna
    window.__otisak = () => {
      const box = window.__ikona();
      const cv = box.querySelector('canvas');
      const k = cv.width / parseFloat(cv.style.width);
      const l = -parseFloat(cv.style.left) - 8;
      const t = -parseFloat(cv.style.top) - 3;
      const g = cv.getContext('2d');
      const d = g.getImageData(Math.round(l * k), Math.round(t * k), Math.round(42 * k), Math.round(37 * k)).data;
      let ink = 0;
      for (let i = 3; i < d.length; i += 4) ink += d[i];
      const W = cv.width;
      const H = cv.height;
      let edge = 0;
      for (const [x, y, w, h] of [[0, 0, W, 1], [0, H - 1, W, 1], [0, 0, 1, H], [W - 1, 0, 1, H]]) {
        const q = g.getImageData(x, y, w, h).data;
        for (let i = 3; i < q.length; i += 4) edge = Math.max(edge, q[i]);
      }
      // (najviša obojena točka iznad ikone: koliko je čep odletio)
      let top = 0;
      if (t > 10) {
        const up = g.getImageData(0, 0, W, Math.round(t * k));
        find: for (let y = 0; y < up.height; y++) for (let x = 0; x < W; x++) if (up.data[(y * W + x) * 4 + 3] > 60) { top = (up.height - y) / k; break find; }
      }
      return { d, ink, edge, top, wide: parseFloat(cv.style.width) > 60 };
    };
    window.__razlika = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) n += Math.abs(a[i] - b[i]); return n / a.length; };
  });
  await p.waitForTimeout(2600);
  await p.evaluate(() => {
    let s = window.__blok().parentElement;
    while (s && !/auto|scroll/.test(getComputedStyle(s).overflowY)) s = s.parentElement;
    s.scrollTop += window.__blok().getBoundingClientRect().top - 330;
  });
  await p.waitForTimeout(1200);
  return p;
}
const at = (p) => p.evaluate(() => { const r = window.__blok().querySelector('[data-savjet="naziv"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
const tap = async (p) => p.touchscreen.tap(...(await at(p)));

async function ways(b, list) {
  const p = await open(b);
  await p.evaluate(() => { window.__mir = window.__otisak(); });
  for (const w of list) {
    await p.evaluate((w) => {
      window.__bocica = w;
      const rest = window.__mir;
      const all = (window.__film = []);
      let was = rest;
      const go = (now) => {
        const q = window.__otisak();
        all.push({ t: now, ink: q.ink / rest.ink, edge: q.edge, top: q.top, wide: q.wide, off: window.__razlika(q.d, was.d), rest: window.__razlika(q.d, rest.d) });
        was = q;
        window.__filmId = requestAnimationFrame(go);
      };
      window.__filmId = requestAnimationFrame(go);
    }, w);
    await tap(p);
    await p.waitForTimeout(2700);
    const film = await p.evaluate(() => { cancelAnimationFrame(window.__filmId); return window.__film; });
    const first = film.findIndex((f) => f.wide);
    const start = film[first];
    say(first > 0 && start.rest < 1.2, `${w}: prva sličica kao u mirovanju`, `razlika ${start ? start.rest.toFixed(2) : '–'}`);
    say(Math.min(...film.map((f) => f.ink)) > 0.6, `${w}: ikona se vidi u svakoj sličici`, `najmanje ${(100 * Math.min(...film.map((f) => f.ink))).toFixed(0)} %, ${film.length} sličica`);
    say(Math.max(...film.map((f) => f.edge)) < 40, `${w}: ništa nije odrezano rubom platna`, `rub ${Math.max(...film.map((f) => f.edge))}/255`);
    const high = Math.max(...film.map((f) => f.top));
    say(high > 7, `${w}: čep izleti`, `${high.toFixed(0)} px iznad ikone`);
    // još tri dodira: uspravi, prevrne čašu, uspravi
    const pour = await p.evaluate(() => window.__razlika(window.__otisak().d, window.__mir.d));
    // (u vodoskoku boca ostane uspravna, mijenja se samo čaša)
    say(pour > (w === 'vodoskok' ? 3 : 8), `${w}: boca toči`, `razlika prema mirovanju ${pour.toFixed(1)}`);
    const now = () => p.evaluate(() => window.__razlika(window.__otisak().d, window.__mir.d));
    const after = [];
    for (const ms of [1900, 1500, 1800]) {
      await tap(p);
      await p.waitForTimeout(ms);
      after.push(await now());
    }
    say(after[0] > 1 && after[1] > 8, `${w}: vino ostane u čaši, pa se čaša prevrne`, after.map((x) => x.toFixed(1)).join(' → '));
    const end = await p.evaluate(async () => {
      const q = window.__otisak();
      const cv = window.__ikona().querySelector('canvas');
      const g = cv.getContext('2d');
      let n = 0;
      const own = g.clearRect;
      g.clearRect = function (...a) { n++; return own.apply(this, a); };
      await new Promise((ok) => setTimeout(ok, 350));
      delete g.clearRect;
      return { rest: window.__razlika(q.d, window.__mir.d), wide: q.wide, n };
    });
    say(end.rest < 0.6 && !end.wide && !end.n, `${w}: nakon punog kruga kao na početku i miruje`, `razlika ${end.rest.toFixed(2)}, ${end.wide ? 'platno još veliko, ' : ''}crta se ${end.n}×`);
  }
  say(!p.errors.length, 'bez grešaka na stranici', p.errors.join(' | '));
  await p.context().close();
}

async function other(b) {
  const p = await open(b);
  const seen = [];
  for (let i = 0; i < 9; i++) {
    await tap(p);
    await p.waitForTimeout(160);
    seen.push(await p.evaluate(() => window.__ikona().dataset.nacin));
    for (let k = 0; k < 3; k++) {
      await tap(p);
      await p.waitForTimeout(330);
    }
    await p.waitForTimeout(1700);
  }
  say(seen.every((w, i) => WAYS.includes(w) && w !== seen[i - 1]), 'nikad isti način dvaput zaredom', seen.join(', '));
  say(new Set(seen).size >= 5, 'načini su nasumični', `${new Set(seen).size} različitih u ${seen.length}`);
  await p.waitForTimeout(900);
  const calm = await p.evaluate(() => { const q = window.__otisak(); return { wide: q.wide, ink: q.ink }; });
  say(!calm.wide && calm.ink > 0, 'nakon brzih dodira ikona je opet mirna');
  // na drugu karticu usred animacije
  await p.evaluate(() => { window.__bocica = 'vadicep'; });
  await tap(p);
  await p.waitForTimeout(900);
  const tab = async (k) => p.touchscreen.tap(...(await p.evaluate((k) => { const r = document.querySelector(`[data-savjet="kartica-${k}"]`).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, k)));
  await tab('trazi');
  await p.waitForTimeout(1500);
  const a = await p.evaluate(() => window.__otisak().top);
  await p.waitForTimeout(500);
  const c = await p.evaluate(() => window.__otisak().top);
  say(a === c, 'dok je kartica skrivena, sve stoji', `${a} / ${c}`);
  await tab('index');
  await p.waitForTimeout(3400);
  const back = await p.evaluate(() => { const q = window.__otisak(); return { top: q.top, ink: q.ink }; });
  say(back.top === 0 && back.ink > 0, 'nakon povratka animacija se dovrši', `iznad ikone ${back.top}`);
  say(!p.errors.length, 'bez grešaka na stranici', p.errors.join(' | '));
  await p.context().close();

  const q = await open(b, true);
  await q.evaluate(() => { window.__mir = window.__otisak(); });
  await tap(q);
  await q.waitForTimeout(250);
  const one = await q.evaluate(() => { const o = window.__otisak(); return { off: window.__razlika(o.d, window.__mir.d), top: o.top }; });
  await q.waitForTimeout(700);
  const two = await q.evaluate(() => window.__razlika(window.__otisak().d, window.__mir.d));
  say(one.off > 8 && one.top < 3 && Math.abs(one.off - two) < 0.5, '„smanji pokrete”: odmah toči, bez čepa u zraku', `${one.off.toFixed(1)} → ${two.toFixed(1)}`);
  say(!q.errors.length, 'bez grešaka i uz „smanji pokrete”', q.errors.join(' | '));
  await q.context().close();
}

(async () => {
  const b = await chromium.launch();
  try {
    await { 1: () => ways(b, WAYS.slice(0, 5)), 2: () => ways(b, WAYS.slice(5)), 3: () => other(b) }[part]();
  } catch (e) {
    say(false, 'provjera je pala', e.message);
  }
  await b.close();
  console.log(`GREŠAKA: ${bad}`);
  process.exit(bad ? 1 : 0);
})();
