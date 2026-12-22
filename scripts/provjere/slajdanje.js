// Listanje kategorija/stranica prstom na svim zaslonima koji ga imaju: nova analiza, otvorena analiza, stranica vina
// (kategorije u krugu) i Akademija (lekcije u nizu) – sve vodi Ring. Prst se oponaša u samoj stranici (svaku sličicu pomak), a u svakoj sličici se
// bilježe visina okvira, duljina štapa za listanje (BatonScroll, desno) i položaj svjetla kategorije u pozadini (__vino).
// Ništa se ne smije trznuti: ni dok prst vuče, ni kad stane usred puta, ni kad ga pusti (stranica se dovrši ili vrati).
// Slučajevi: cijeli prijelaz naprijed i natrag, djelomičan prijelaz (40 %) koji se vrati, zastoj prsta usred puta (pola
// sekunde) pa dovršetak, prijelaz preko kraja kruga (zadnja → prva). Izlaz s kodom 1 ako ijedan ne valja.
// Prijeđe li svako povlačenje točno jednu kategoriju, i brzo jedno za drugim, provjerava krug.js.
// Pokretanje (STRESS gradnja poslužena na /batonnage/): NODE_PATH=$(npm root -g) node scripts/provjere/slajdanje.js [port] [zaslon 1–4]
// (bez zaslona ide sve, oko 6 minuta; po zaslonima – svaki u svojem procesu – oko minute i pol)
const { chromium, devices } = require('playwright');
const PORT = process.argv[2] || '8767';
const ONLY = +(process.argv[3] || 0);
const BASE = `http://localhost:${PORT}/batonnage`;

// u stranici: oponašanje prsta i bilježenje svake sličice
const IN_PAGE = () => {
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const ring = () => [...document.querySelectorAll('[data-ring]')].find((d) => d.offsetParent !== null && d.clientWidth > 200);
  // (štap baš one stranice u kojoj se lista – popis ispod nje ima svoj)
  const stick = () => { const pg = ring(); return [...document.querySelectorAll('div')].find((d) => d.style.position === 'absolute' && d.style.right === '3px' && d.offsetParent !== null && (!pg || d.parentElement.contains(pg))); };
  // (sh: visine svih mjesta – stranica – u okviru, da se zna kolika bi visina okvira trebala biti na položaju x)
  // štap (BatonScroll): gdje je i koliki je, i gdje bi po stanju stranice morao biti (vidi BatonScroll.tsx:
  // duljina = vh²/ch u granicama 44 … vh − 16, mjesto = 8 + pomak/(ch − vh) × (vh − 16 − duljina))
  const stickInfo = (st) => {
    const wrap = st.parentElement;
    const sc = wrap && wrap.children[0];
    if (!sc) return {};
    const vh = sc.clientHeight;
    const ch = sc.scrollHeight;
    const len = Math.max(44, Math.min(vh - 16, (vh * vh) / ch));
    const track = Math.max(0, vh - 16 - len);
    const top = 8 + Math.max(0, Math.min(1, sc.scrollTop / Math.max(1, ch - vh))) * track;
    const r = st.getBoundingClientRect();
    // (štap su tri dijela – glava, drška i lopatica – pa je duljina do dna najnižeg)
    const bottom = Math.max(r.bottom, ...[...st.children].map((c) => c.getBoundingClientRect().bottom));
    return { s: bottom - r.top, st: r.top - wrap.getBoundingClientRect().top, el: len, et: top };
  };
  const vscroll = () => { const st = stick(); return st && st.parentElement ? st.parentElement.children[0] : null; };
  // krug: položaj je „kategorija · dio puta do sljedeće”, a visine su redom od nje (pa je i prijelaz 4. → 1. običan korak)
  const sampleRing = (node) => {
    const st = stick();
    const v = window.__vino ? window.__vino() : null;
    const o = node.getBoundingClientRect();
    const at = [...node.children].map((c) => (c.getBoundingClientRect().left - o.left) / o.width);
    const left = at.reduce((b, x, i) => (x <= 0.0005 && x > at[b] ? i : at[b] > 0.0005 ? i : b), 0);
    const next = at.findIndex((x, i) => i !== left && Math.abs(x - at[left] - 1) < 0.02);
    const hs = [node.children[left].offsetHeight, (node.children[next] || node.children[left]).offsetHeight];
    return { h: o.height, x: -at[left] * node.clientWidth, sh: hs, left, ...(st ? stickInfo(st) : { s: null }), c: v ? v.cat : null };
  };
  const CATS = ['Vidno', 'Mirisno', 'Okusno', 'Zaključno'];
  const one = () => new Promise((r) => requestAnimationFrame(r));
  // dodir na naziv: kategorija ili (Akademija) lekcija u gornjoj traci
  const pick = (node, i) => {
    const cat = [...document.querySelectorAll(`[aria-label="${CATS[i % 4]}"]`)].filter((e) => e.offsetParent !== null).pop();
    if (node.children.length === 4) return cat.click();
    const y = node.getBoundingClientRect().top - 27;
    const name = [120, 150, 180, 210, 90].map((x) => document.elementFromPoint(x, y).closest('[role="button"]')).find(Boolean);
    name.parentElement.children[i].click();
  };
  // Povlačenje: na polaznu stranicu se dođe dodirom na naziv, zatim prst (dodiri kakve šalje mobitel).
  // from/to su stranice, reach = koliki dio puta prst prijeđe; down: stranica je prije listanja odlistana toliko px niže –
  // tada štap mora i putovati, ne samo mijenjati duljinu
  window.__swipe = async (from, to, reach = 1, pauseMs = 0, down = 0) => {
    const node = ring();
    if (!node) return null;
    const W = node.clientWidth;
    const rec = [];
    const at0 = vscroll();
    if (at0) at0.scrollTop = 0;
    await frame();
    pick(node, from);
    await new Promise((r) => setTimeout(r, 1200));
    const vs = vscroll();
    if (vs) vs.scrollTop = down;
    await frame();
    await frame();
    rec.push({ ...sampleRing(node), ph: 'start' });
    const r0 = node.getBoundingClientRect();
    const y = Math.max(r0.top + 40, 300);
    const target = document.elementFromPoint(r0.left + W / 2, Math.min(y, innerHeight - 120)) || node;
    const send = (type, x) => {
      const t = new Touch({ identifier: 1, target, clientX: x, clientY: y, pageX: x, pageY: y, radiusX: 8, radiusY: 8, force: 0.5 });
      const end = type === 'touchend';
      target.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: end ? [] : [t], targetTouches: end ? [] : [t], changedTouches: [t] }));
    };
    const dir = Math.sign(to - from);
    const x0 = r0.left + (dir > 0 ? W - 10 : 40);
    // (prvih 8 px samo odluči da je potez vodoravan; „cijeli put” je 90 % širine – prst ne može preko ruba zaslona)
    const X = (k) => x0 - dir * (8 + Math.min(0.9, reach) * W * k);
    send('touchstart', x0);
    const N = 44;
    for (let k = 1; k <= N; k++) {
      send('touchmove', X(k / N));
      await one();
      rec.push({ ...sampleRing(node), ph: 'drag' });
      if (pauseMs && k === Math.round(N * 0.55)) {
        const t0 = performance.now();
        while (performance.now() - t0 < pauseMs) { await one(); rec.push({ ...sampleRing(node), ph: 'pause' }); }
      }
    }
    // (djelomičan potez: prst prije puštanja stane, inače bi brzina odlučila za dalje)
    if (reach < 1) await new Promise((r) => setTimeout(r, 160));
    send('touchend', X(1));
    const t1 = performance.now();
    while (performance.now() - t1 < 1500) { await one(); rec.push({ ...sampleRing(node), ph: performance.now() - t1 < 700 ? 'snap' : 'rest' }); }
    return { W, rec };
  };
};

// najveći skok između dviju sličica (visina okvira / štap) i ostale greške jednog listanja
function judge(name, r, { light, goal }) {
  const bad = [];
  if (!r) return [`${name}: nema okvira za listanje`];
  const rec = r.rec;
  const W = r.W;
  const hs = rec.map((q) => q.h);
  // u svakoj sličici visina okvira mora biti ona stvarnog položaja: razmjerno između dviju susjednih stranica
  let off = 0;
  let worst = null;
  for (const q of rec) {
    const f = q.x / W;
    const a = Math.max(0, Math.min(q.sh.length - 1, Math.floor(f)));
    const b2 = Math.min(q.sh.length - 1, a + 1);
    const want = q.sh[a] + (q.sh[b2] - q.sh[a]) * Math.max(0, Math.min(1, f - a));
    const d = Math.abs(q.h - want);
    if (d > off) { off = d; worst = { f: f.toFixed(2), h: Math.round(q.h), want: Math.round(want), ph: q.ph }; }
  }
  if (off > 4) bad.push(`${name}: visina okvira nije ona položaja stranice – odstupi ${Math.round(off)} px (na ${worst.f}: ${worst.h} umjesto ${worst.want}, ${worst.ph})`);
  let jump = 0;
  for (let i = 1; i < rec.length; i++) jump = Math.max(jump, Math.abs(rec[i].h - rec[i - 1].h));
  // štap za listanje se mijenja samo s visinom (smije kasniti jednu sličicu), nikad sam od sebe
  let sj = 0;
  for (let i = 2; i < rec.length; i++) {
    if (rec[i].s == null || rec[i - 1].s == null) continue;
    const ds = Math.abs(rec[i].s - rec[i - 1].s);
    const dh = Math.max(Math.abs(rec[i].h - rec[i - 1].h), Math.abs(rec[i - 1].h - rec[i - 2].h));
    sj = Math.max(sj, ds - dh - 2);
  }
  if (sj > 0) bad.push(`${name}: štap za listanje skoči sam od sebe (${Math.round(sj)} px više nego što se promijenila visina)`);
  // štap je u svakoj sličici na svom mjestu i svoje duljine (smije kasniti jednu sličicu)
  let miss = 0;
  let missAt = null;
  for (let i = 1; i < rec.length; i++) {
    const q = rec[i];
    if (q.et == null) continue;
    const d = (e) => Math.max(Math.abs(q.st - e.et), Math.abs(q.s - e.el));
    const m = Math.min(d(q), rec[i - 1].et == null ? Infinity : d(rec[i - 1]));
    if (m > miss) { miss = m; missAt = q; }
  }
  if (miss > 2) bad.push(`${name}: štap nije na svom mjestu ili nije svoje duljine – odstupi ${Math.round(miss)} px (${missAt.ph})`);
  // zastoj prsta: stranica se ne smije sama pomaknuti
  const ps = rec.filter((q) => q.ph === 'pause');
  if (ps.length > 1 && Math.max(...ps.map((q) => q.x)) - Math.min(...ps.map((q) => q.x)) > 2) bad.push(`${name}: dok prst stoji, stranica se sama pomakne`);
  // na kraju stoji točno stranica do koje je prst poslao (djelomičan potez: ona od koje je krenuo)
  if ((rec[rec.length - 1].left !== goal || Math.abs(rec[rec.length - 1].x) > 0.5)) bad.push(`${name}: na kraju stoji ${rec[rec.length - 1].left + 1}. stranica umjesto ${goal + 1}.`);
  // na kraju mirno: visina se više ne mijenja
  const tail = rec.slice(-12).map((q) => q.h);
  if (Math.max(...tail) - Math.min(...tail) > 1) bad.push(`${name}: visina se ni nakon listanja ne smiri`);
  // svjetlo kategorije: nakon puštanja ide samo prema cilju, nikad natrag
  if (light) {
    const after = rec.filter((q) => q.ph === 'snap' || q.ph === 'rest').map((q) => q.c).filter((v) => v != null);
    const goalCat = rec[rec.length - 1].left;
    const dist = (c) => { let d = Math.abs((((c - goalCat) % 4) + 4) % 4); if (d > 2) d = 4 - d; return d; };
    let back = 0;
    for (let i = 1; i < after.length; i++) back = Math.max(back, dist(after[i]) - dist(after[i - 1]));
    if (back > 0.03) bad.push(`${name}: svjetlo kategorije se nakon puštanja vrati unatrag (${back.toFixed(2)})`);
    if (after.length && dist(after[after.length - 1]) > 0.05) bad.push(`${name}: svjetlo ne stigne do kategorije (ostane ${dist(after[after.length - 1]).toFixed(2)})`);
  }
  console.log(`${bad.length ? 'GREŠKA ' : 'u redu '} ${name.padEnd(44)} visina ${Math.round(Math.min(...hs))}–${Math.round(Math.max(...hs))}, odstupanje od položaja ${off.toFixed(1)} px, najveća promjena u sličici ${jump.toFixed(0)} px`);
  return bad;
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  await p.addInitScript(IN_PAGE);
  const bad = [];
  // zasloni: kako se otvore, je li stranica u krugu (4 kategorije) i ima li svjetlo kategorije
  const screens = [
    { name: 'nova analiza', open: async () => { await p.goto(BASE + '/'); await p.waitForTimeout(7500); await p.locator('[aria-label="Nova analiza"]').first().click(); }, loop: true, light: true },
    {
      name: 'otvorena analiza',
      open: async () => {
        await p.goto(BASE + '/'); await p.waitForTimeout(7500);
        const id = await p.evaluate(() => { const { useApp, DEMO_REVIEWS } = window.__bat; const r = { ...DEMO_REVIEWS[0], id: 'slaj1', mine: true, updatedAt: Date.now() }; useApp.setState({ myReviews: [r, ...useApp.getState().myReviews] }); return r.id; });
        await p.goto(BASE + '/analiza/' + id);
      },
      loop: true, light: true,
    },
    { name: 'stranica vina', open: async () => { await p.goto(BASE + '/'); await p.waitForTimeout(7500); const id = await p.evaluate(() => window.__bat.DEMO_WINES[0].id); await p.goto(BASE + '/vino/' + id); }, loop: true, light: true },
    { name: 'Akademija', open: async () => { await p.goto(BASE + '/skola'); }, loop: false, light: false },
  ];
  for (const sc of ONLY ? screens.slice(ONLY - 1, ONLY) : screens) {
    await sc.open();
    await p.waitForTimeout(7000); // stranice se slože i izmjere
    const has = await p.evaluate(() => !!window.__swipe);
    if (!has) { bad.push(`${sc.name}: provjera se nije učitala`); continue; }
    const cases = [[0, 1, 1, 0, 0, 'naprijed'], [1, 0, 1, 0, 0, 'natrag'], [1, 2, 0.25, 0, 0, 'četvrtina puta pa natrag'], [2, 3, 1, 500, 0, 'zastoj prsta usred puta'], ...(sc.loop ? [[3, 4, 1, 0, 0, 'preko kraja kruga (zadnja → prva)']] : [[7, 6, 1, 0, 0, 'sa zadnje natrag']]), [1, 2, 1, 0, 450, 'naprijed, stranica odlistana dolje'], [2, 1, 1, 0, 450, 'natrag, stranica odlistana dolje']];
    for (const [from, to, reach, pause, down, label] of cases) {
      const r = await p.evaluate(([f, t, re, pa, dn]) => window.__swipe(f, t, re, pa, dn), [from, to, reach, pause, down]);
      bad.push(...judge(`${sc.name}: ${label}`, r, { light: sc.light, goal: sc.loop ? (reach < 1 ? from : to) % 4 : reach < 1 ? from : to }));
    }
  }
  if (errs.length) bad.push('greške na stranici: ' + errs.slice(0, 3).join(' | '));
  await b.close();
  if (bad.length) { console.log('\nNE VALJA:\n- ' + bad.join('\n- ')); process.exit(1); }
  console.log(ONLY ? `\nListanje je glatko: ${screens[ONLY - 1].name}.` : '\nListanje je glatko na svim zaslonima.');
})();
