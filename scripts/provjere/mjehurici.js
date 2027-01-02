// Mjehurići („Pjenušavo”) i tekućina u odabranim elementima (vlasnik, 1. 1. 2027.). Mjeri na stvarnoj analizi:
//  1. svaki mjehurić živi 2,5–8,4 s i tek onda pukne – i mali i veliki, i oni na dodir; u prosjeku ih je ~1,55 po elementu (prije 1,93);
//     petina izađe; 75–100 % boje tekućine zamijenjeno je sivom, u različitim jačinama; u elementu su ispred natpisa, a vani ispred svega;
//  2. tekućina se naginje s mobitelom: uspravno 0, na 90° 15 % visine, nikad više (ni pri drmanju), i nikad ne izađe iz elementa;
//     mjehurići ostanu kad se promijeni nešto drugo, a kad se Pjenušavo ugasi, polako nestanu;
//  3. s dna duge kategorije prstom u kraću: stranica je odmah kratka iako su mjehurići prethodne još u zraku (2. 1. 2027.: držali su je
//     dugom, pa je zaslon do 8 s bio prazan).
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/mjehurici.js <port>   (~55 s)
const { chromium, devices } = require('playwright');
const [PORT = 8783] = process.argv.slice(2);
let bad = 0;
const ok = (what, c, extra = '') => { if (!c) bad += 1; console.log(`${c ? 'u redu' : 'PAD   '} ${what} ${extra}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rgb = (s) => (s.startsWith('#') ? [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) : s.match(/[\d.]+/g).slice(0, 3).map(Number));
const chroma = (s) => { const c = rgb(s); return Math.max(...c) - Math.min(...c); };

async function open(b, type, h, y = 0) {
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: h }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => { bad += 1; console.log('PAD greška na stranici: ' + e.message); });
  await p.addInitScript(() => { sessionStorage.setItem('bt-skip-intro', '1'); window.__savjeti = { only: 'nema' }; });
  await p.goto(`http://localhost:${PORT}/batonnage/`);
  await wait(3300);
  await p.evaluate((t) => {
    const { useApp, DEMO_REVIEWS, DEMO_WINES } = window.__bat;
    const of = DEMO_REVIEWS.find((r) => DEMO_WINES.find((w) => w.id === r.wineId)?.type === t);
    useApp.setState({ sparkling: true, hints: false });
    useApp.getState().startNewReview();
    useApp.getState().setDraft({ info: { name: 'Plavac', type: t }, type: t, level: 3, values: of.values });
  }, type);
  await wait(2600);
  await p.evaluate((y) => [...document.querySelectorAll('*')].filter((e) => { const o = getComputedStyle(e).overflowY; return (o === 'auto' || o === 'scroll') && e.clientHeight > 400 && e.scrollHeight > e.clientHeight + 200 && e.getBoundingClientRect().left === 0 && !e.closest('[inert]'); }).forEach((e) => (e.scrollTop = y)), y);
  return p;
}

async function lives(b, type) {
  const p = await open(b, type, 2400);
  await wait(6000);
  const r = await p.evaluate(async () => {
    const from = performance.now(); const n = []; let front = 0; let seen = 0; let wrong = '';
    while (performance.now() - from < 30000) {
      await new Promise((f) => setTimeout(f, 250));
      const fills = window.__pjena.fills.filter((f) => f.vis && !f.paused);
      n.push(fills.reduce((s, f) => s + f.alive, 0) / Math.max(1, fills.length));
      for (const f of fills) {
        if (!f.el.childElementCount) continue;
        seen++;
        // (ispred svega u elementu: zadnji je među braćom i ima najviši z-index)
        const bros = [...f.el.parentElement.children]; const z = (e) => +getComputedStyle(e).zIndex || 0;
        if (bros.every((e) => e === f.el || z(e) < z(f.el) || (z(e) === z(f.el) && bros.indexOf(e) < bros.indexOf(f.el)))) front++; else wrong = f.el.parentElement.textContent;
      }
    }
    const layers = [...document.querySelectorAll('[data-mjehurici]')].map((l) => [[...l.parentElement.children].every((e) => e === l || (+getComputedStyle(e).zIndex || 0) < +getComputedStyle(l).zIndex), +getComputedStyle(l).zIndex]);
    // (na dodir: odgovori se biraju dok iz nekog ne izađu mjehurići; tko je bio u starom odgovoru, nestane s njim)
    const cut = performance.now();
    const names = ['Kristalno', 'Sjajno', 'Slabo', 'Srednje', 'Izrazito', 'Duboko', 'Bistro'];
    for (let k = 0; k < 80 && !window.__pjena.log.some((l) => l.tap); k++) {
      [...document.querySelectorAll('[role=button], [role=radio], button')].find((e) => e.textContent.trim() === names[k % names.length] && !e.closest('[inert]'))?.click();
      await new Promise((f) => setTimeout(f, 100));
    }
    await new Promise((f) => setTimeout(f, 9300));
    return { n: n.reduce((a, q) => a + q, 0) / n.length, front, seen, wrong, layers, cut, log: window.__pjena.log, left: document.querySelectorAll('[data-mjehurici] > *').length };
  });
  const own = r.log.filter((l) => !l.tap);
  const tap = r.log.filter((l) => l.tap);
  const done = r.log.filter((l) => l.end && (l.tap || l.end < r.cut));
  const late = done.map((l) => l.end - l.at - l.life);
  const mid = [...late].sort((a, q) => a - q)[late.length >> 1];
  const len = r.log.map((l) => l.life);
  ok(`${type}: svaki živi 2,5–8,4 s`, len.every((v) => v >= 2500 && v <= 8400) && Math.min(...len) < 3300 && Math.max(...len) > 7600, `(${len.length} mjehurića, ${(Math.min(...len) / 1000).toFixed(1)}–${(Math.max(...len) / 1000).toFixed(1)} s)`);
  // (pod opterećenjem preglednik koji puta javi kraj malo kasnije)
  ok(`${type}: pukne točno tada`, done.length > own.length * 0.6 && mid < 80 && late.every((v) => v > -40 && v < 900), `(obično ${mid.toFixed(0)} ms kasnije, najviše ${Math.max(...late).toFixed(0)}; ${done.length} puklo)`);
  ok(`${type}: prosječno ih je 20 % manje`, r.n > 1.3 && r.n < 1.75, `(${r.n.toFixed(2)} po elementu, prije 1,93)`);
  const out = own.filter((l) => l.out).length / own.length;
  ok(`${type}: petina izađe`, out > 0.1 && out < 0.32, `(${(out * 100).toFixed(0)} % od ${own.length})`);
  const grey = r.log.map((l) => 1 - chroma(l.rim) / chroma(l.colour));
  ok(`${type}: boja je 75–100 % siva, različito jako`, grey.every((v) => v > 0.73) && Math.min(...grey) < 0.82 && Math.max(...grey) > 0.95, `(${(Math.min(...grey) * 100).toFixed(0)}–${(Math.max(...grey) * 100).toFixed(0)} %)`);
  ok(`${type}: u elementu su ispred natpisa`, r.seen > 50 && r.front === r.seen, `(${r.front}/${r.seen}) ${r.wrong}`);
  ok(`${type}: izvan elementa su ispred svega`, r.layers.length > 0 && r.layers.every(([last, z]) => last && z > 1e9));
  ok(`${type}: na dodir ih izađe 2–5`, tap.length >= 2 && tap.length <= 5, `(${tap.length})`);
  await p.context().close();
}

async function tilt(b) {
  const p = await open(b, 'crno', 844, 560);
  await p.evaluate(() => {
    window.__kut = 0;
    setInterval(() => { const r = typeof window.__kut === 'function' ? window.__kut(performance.now() / 1000) : window.__kut; const a = Math.max(-89.9, Math.min(89.9, r)); window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 90 - Math.abs(a), gamma: a > 0 ? 89.9 : a < 0 ? -89.9 : 0 })); }, 25);
    // ispuna odabranog odgovora: gornji rub na lijevom i desnom kraju, i najviša točka (udio visine)
    window.__razina = () => window.__pjena.fills.filter((f) => f.vis && f.h > 24).map((f) => {
      const path = [...f.el.parentElement.querySelectorAll('svg path')].filter((e) => e.getAttribute('fill') !== '#16111A' && !e.closest('[data-rub]') && e.getAttribute('fill')?.startsWith('#')).pop();
      const n = path.getAttribute('d').split(' C')[0].match(/-?[\d.]+/g).map(Number); const y = n.filter((_, i) => i % 2); const d = path.getAttribute('d').match(/-?[\d.]+/g).map(Number).filter((_, i) => i % 2);
      return { l: (y[0] + 0.5) / (f.h + 1), r: (y[y.length - 1] + 0.5) / (f.h + 1), top: Math.min(...d), bot: Math.max(...d) - f.h };
    });
  });
  const at = async (k, ms = 3200) => { await p.evaluate((k) => (window.__kut = k), k); await wait(ms); return p.evaluate(() => window.__razina()); };
  const show = (q) => q.map((v) => `${(v.l * 100).toFixed(1)}/${(v.r * 100).toFixed(1)}`).join(' ');
  const close = (v, want) => Math.abs(v - want) < 0.012;
  let q = await at(0, 1500);
  ok('uspravno: razina je vodoravna', q.length >= 3 && q.every((v) => close(v.l, 0) && close(v.r, 0)), show(q));
  q = await at(90);
  ok('90° udesno: lijevo 15 % niže, desno puno', q.every((v) => close(v.l, 0.15) && close(v.r, 0)), show(q));
  q = await at(-90);
  ok('90° ulijevo: desno 15 % niže, lijevo puno', q.every((v) => close(v.r, 0.15) && close(v.l, 0)), show(q));
  q = await at(20);
  ok('20° udesno: 5 %', q.every((v) => close(v.l, 0.051) && close(v.r, 0)), show(q));
  const wild = await p.evaluate(async () => {
    window.__kut = (t) => 89 * Math.sin(t * 5.5); const from = performance.now(); let most = 0; let out = 0; let jump = 0; let last = null; let seen = from;
    while (performance.now() - from < 5000) {
      await new Promise((f) => requestAnimationFrame(f));
      const s = window.__razina()[0]; const k = s.l - s.r; most = Math.max(most, Math.abs(k)); out = Math.max(out, -0.5 - s.top, s.bot - 0.5); 
      // (crta se ~15 puta u sekundi; korak se mjeri od zadnje promjene)
      const now = performance.now(); if (last !== null && k !== last) { jump = Math.max(jump, (Math.abs(k - last) * 66) / Math.max(66, now - seen)); seen = now; } last = k;
    }
    window.__kut = 0;
    return { most, out, jump };
  });
  ok('pri drmanju nikad više od 15 % ni izvan elementa, bez skoka', wild.most > 0.1 && wild.most < 0.1505 && wild.out < 1 && wild.jump < 0.1, `(najviše ${(wild.most * 100).toFixed(1)} %, izvan ${wild.out.toFixed(2)} px, najveći korak ${(wild.jump * 100).toFixed(1)} %)`);
  const keep = await p.evaluate(async () => {
    const balls = () => window.__pjena.fills.flatMap((f) => [...f.el.children]); const first = balls();
    [...document.querySelectorAll('[role=button], [role=radio], button')].find((e) => e.textContent.trim() === 'Slabo' && !e.closest('[inert]')).click();
    await new Promise((f) => setTimeout(f, 200));
    const stay = first.filter((e) => e.isConnected).length;
    window.__bat.useApp.setState({ sparkling: false }); const o = []; const from = performance.now(); const el = window.__pjena.fills.find((f) => f.vis)?.el;
    while (performance.now() - from < 700) { await new Promise((f) => requestAnimationFrame(f)); o.push(el?.isConnected ? +getComputedStyle(el).opacity : 0); }
    return { first: first.length, stay, step: Math.max(...o.map((v, i) => (i ? Math.abs(v - o[i - 1]) : 0))), end: o[o.length - 1], left: window.__pjena.alive };
  });
  ok('promjena odgovora ne dira mjehuriće drugih', keep.first > 1 && keep.stay >= keep.first - 3, `(${keep.stay} od ${keep.first} ostalo)`);
  ok('kad se Pjenušavo ugasi, polako nestanu', keep.end === 0 && keep.step < 0.3 && keep.left === 0, `(najveći korak ${keep.step.toFixed(2)})`);
  await p.context().close();
}

async function leave(b) {
  const p = await open(b, 'crno', 844);
  await p.evaluate(() => {
    window.__krug = () => [...document.querySelectorAll('[data-ring]')].filter((e) => e.offsetHeight && !e.closest('[inert]')).pop();
    window.__sc = () => { let s = window.__krug(); while (!/auto|scroll/.test(getComputedStyle(s).overflowY)) s = s.parentElement; return s; };
    // (koliko stranica seže ispod zadnje podkategorije, vidi li se ona i koliko je mjehurića u zraku)
    window.__dno = () => { const s = window.__sc(); const q = window.__krug().getBoundingClientRect(); const t = s.getBoundingClientRect(); return { ispod: Math.round(s.scrollHeight - s.scrollTop - (q.bottom - t.top)), vidi: q.bottom > t.top + 200, zrak: document.querySelectorAll('[data-mjehurici] > *').length }; };
    document.querySelector('[data-savjet="vrh"]').querySelectorAll('[role="button"],button')[1].click();
  });
  await wait(1500);
  // (u dnu duge kategorije odabrani su odgovori iz kojih mjehurići izlaze)
  for (let k = 0; k < 4; k++) { await p.evaluate((k) => { const l = [...document.querySelectorAll('[data-item]')].filter((e) => e.offsetHeight && !e.closest('[inert]')).pop().querySelectorAll('button[aria-pressed="false"]'); l[k % l.length]?.click(); }, k); await wait(60); }
  await p.evaluate(() => { const s = window.__sc(); s.scrollTop = s.scrollHeight; });
  await p.evaluate(() => { const t = setInterval(() => window.__pjena.force(), 300); setTimeout(() => clearInterval(t), 3800); });
  await wait(4200);
  const was = await p.evaluate(() => window.__dno());
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 430 }] });
  await touch('touchStart', 300);
  for (let i = 1; i <= 12; i++) { await touch('touchMove', 300 - i * 18); await wait(12); }
  await touch('touchEnd');
  await wait(900);
  const now = await p.evaluate(() => window.__dno());
  ok('s dna duge kategorije u kraću: stranica je odmah kratka', now.zrak > 0 && now.vidi && Math.abs(now.ispod - was.ispod) <= 3, `(ispod zadnje podkategorije ${was.ispod} → ${now.ispod} px, u zraku još ${now.zrak})`);
  await p.context().close();
}

(async () => {
  const b = await chromium.launch();
  await Promise.all([lives(b, 'bijelo'), lives(b, 'crno'), tilt(b).then(() => leave(b))]);
  await b.close();
  console.log(bad ? `PAD: ${bad}` : 'Mjehurići i tekućina su kako treba.');
  process.exit(bad ? 1 : 0);
})();
