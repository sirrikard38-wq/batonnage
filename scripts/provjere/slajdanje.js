// Listanje kategorija/stranica prstom na svim zaslonima koji ga imaju: nova analiza, otvorena analiza, stranica vina
// (kategorije u krugu, Ring) i Škola (Pager). Prst se oponaša u samoj stranici (svaku sličicu pomak), a u svakoj sličici se
// bilježe visina okvira, duljina štapa za listanje (BatonScroll, desno) i položaj svjetla kategorije u pozadini (__vino).
// Ništa se ne smije trznuti: ni dok prst vuče, ni kad stane usred puta, ni kad ga pusti (stranica se dovrši ili vrati).
// Slučajevi: cijeli prijelaz naprijed i natrag, djelomičan prijelaz (40 %) koji se vrati, zastoj prsta usred puta (pola
// sekunde) pa dovršetak, prijelaz preko kraja kruga (zadnja → prva). Izlaz s kodom 1 ako ijedan ne valja.
// (Škola ima „magnetno” listanje – scroll-snap: programski pomak bi se odmah zalijepio za stranicu, zato se, kao pod
// prstom, lijepljenje za vrijeme dodira isključi, a dovršetak nakon puštanja odigra sam. Krug prima dodire kao na mobitelu.)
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
  const pager = () => ring() || [...document.querySelectorAll('div')].find((d) => { const s = getComputedStyle(d); return (s.overflowX === 'auto' || s.overflowX === 'scroll') && d.scrollWidth > d.clientWidth * 2.5 && d.offsetParent !== null && d.clientWidth > 200; });
  // (štap baš one stranice u kojoj se lista – popis ispod nje ima svoj)
  const stick = () => { const pg = pager(); return [...document.querySelectorAll('div')].find((d) => d.style.position === 'absolute' && d.style.right === '3px' && d.offsetParent !== null && (!pg || d.parentElement.contains(pg))); };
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
  // (h = visina omotača koji obrezuje stranice – ona prati prst; fh = visina samog okvira koji se lista – ne smije se
  // mijenjati dok se lista, inače se na iPhoneu poremeti listanje)
  const sample = (node) => { const st = stick(); const v = window.__vino ? window.__vino() : null; const box = node.children[0]; return { h: node.parentElement.getBoundingClientRect().height, fh: node.getBoundingClientRect().height, x: node.scrollLeft, sh: box ? [...box.children].map((c) => c.getBoundingClientRect().height) : [], ...(st ? stickInfo(st) : { s: null }), c: v ? v.cat : null }; };
  // krug: položaj je „kategorija · dio puta do sljedeće”, a visine su redom od nje (pa je i prijelaz 4. → 1. običan korak)
  const sampleRing = (node) => {
    const st = stick();
    const v = window.__vino ? window.__vino() : null;
    const o = node.getBoundingClientRect();
    const at = [...node.children].map((c) => (c.getBoundingClientRect().left - o.left) / o.width);
    const left = at.reduce((b, x, i) => (x <= 0.0005 && x > at[b] ? i : at[b] > 0.0005 ? i : b), 0);
    const next = at.findIndex((x, i) => i !== left && Math.abs(x - at[left] - 1) < 0.02);
    const hs = [node.children[left].offsetHeight, (node.children[next] || node.children[left]).offsetHeight];
    return { h: o.height, fh: 0, x: -at[left] * node.clientWidth, sh: hs, left, ...(st ? stickInfo(st) : { s: null }), c: v ? v.cat : null };
  };
  const CATS = ['Vidno', 'Mirisno', 'Okusno', 'Zaključno'];
  const one = () => new Promise((r) => requestAnimationFrame(r));
  // povlačenje u krugu: na polaznu kategoriju se dođe dodirom na naziv, zatim prst (dodiri kakve šalje mobitel)
  const swipeRing = async (node, from, to, reach, pauseMs, down) => {
    const W = node.clientWidth;
    const rec = [];
    [...document.querySelectorAll(`[aria-label="${CATS[(from - 1) % 4]}"]`)].filter((e) => e.offsetParent !== null).pop().click();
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
    return { W, rec, ring: true };
  };
  // pravi dodir (s točkom dodira), kakav šalje mobitel
  const touch = (node, type) => {
    const r = node.getBoundingClientRect();
    const t = new Touch({ identifier: 1, target: node, clientX: r.left + r.width / 2, clientY: r.top + 40, pageX: r.left + r.width / 2, pageY: r.top + 40, radiusX: 8, radiusY: 8, force: 0.5 });
    const end = type === 'touchend';
    node.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: end ? [] : [t], targetTouches: end ? [] : [t], changedTouches: [t] }));
  };
  // from/to su mjesta (stranice u okviru; u krugu je prva kopija na 0); reach = koliki dio puta prst prijeđe
  window.__swipe = async (from, to, reach = 1, pauseMs = 0, down = 0) => {
    const node = pager();
    if (!node) return null;
    if (ring()) return swipeRing(node, from, to, reach, pauseMs, down);
    const W = node.clientWidth;
    const rec = [];
    // (down: stranica je prije listanja odlistana toliko px niže – tada štap mora i putovati, ne samo mijenjati duljinu)
    const vs = vscroll();
    if (vs) vs.scrollTop = down;
    node.scrollLeft = from * W;
    await frame();
    await new Promise((r) => setTimeout(r, 400));
    rec.push({ ...sample(node), ph: 'start' });
    // dok je prst na zaslonu, preglednik ne lijepi stranicu za najbližu (scroll-snap čeka puštanje) – isto i ovdje
    node.style.scrollSnapType = 'none';
    touch(node, 'touchstart');
    const N = 22;
    for (let k = 1; k <= N; k++) {
      node.scrollLeft = (from + (to - from) * reach * (k / N)) * W;
      await frame();
      rec.push({ ...sample(node), ph: 'drag' });
      if (pauseMs && k === Math.round(N * 0.55)) {
        const t0 = performance.now();
        while (performance.now() - t0 < pauseMs) { await frame(); rec.push({ ...sample(node), ph: 'pause' }); }
      }
    }
    touch(node, 'touchend');
    // pušten prst: preglednik stranicu dovrši (ili vrati) do najbliže – kao „magnetni” korak od ~0,3 s
    const x0 = node.scrollLeft;
    const goal = Math.round(x0 / W) * W;
    const t0 = performance.now();
    for (;;) {
      const u = Math.min(1, (performance.now() - t0) / 300);
      node.scrollLeft = x0 + (goal - x0) * (1 - Math.pow(1 - u, 3));
      await frame();
      rec.push({ ...sample(node), ph: 'snap' });
      if (u >= 1) break;
    }
    node.style.scrollSnapType = '';
    const t1 = performance.now();
    while (performance.now() - t1 < 1300) { await frame(); rec.push({ ...sample(node), ph: 'rest' }); }
    return { W, rec };
  };
};

// najveći skok između dviju sličica (visina okvira / štap) i ostale greške jednog listanja
function judge(name, r, { light, wrapCat, goal }) {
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
  // okvir koji se lista ne mijenja veličinu dok se lista (prst, zastoj, dovršetak)
  const fhs = rec.filter((q) => q.ph !== 'rest' && q.ph !== 'start').map((q) => q.fh);
  if (fhs.length && Math.max(...fhs) - Math.min(...fhs) > 1) bad.push(`${name}: okvir koji se lista mijenja veličinu dok se lista (${Math.round(Math.min(...fhs))}–${Math.round(Math.max(...fhs))} px)`);
  // zastoj prsta: stranica se ne smije sama pomaknuti
  const ps = rec.filter((q) => q.ph === 'pause');
  if (ps.length > 1 && Math.max(...ps.map((q) => q.x)) - Math.min(...ps.map((q) => q.x)) > 2) bad.push(`${name}: dok prst stoji, stranica se sama pomakne`);
  // krug: na kraju stoji točno kategorija do koje je prst poslao (djelomičan potez: ona od koje je krenuo)
  if (r.ring && (rec[rec.length - 1].left !== goal || Math.abs(rec[rec.length - 1].x) > 0.5)) bad.push(`${name}: na kraju stoji ${rec[rec.length - 1].left + 1}. kategorija umjesto ${goal + 1}.`);
  // na kraju mirno: visina se više ne mijenja
  const tail = rec.slice(-12).map((q) => q.h);
  if (Math.max(...tail) - Math.min(...tail) > 1) bad.push(`${name}: visina se ni nakon listanja ne smiri`);
  // svjetlo kategorije: nakon puštanja ide samo prema cilju, nikad natrag
  if (light) {
    const after = rec.filter((q) => q.ph === 'snap' || q.ph === 'rest').map((q) => q.c).filter((v) => v != null);
    const W = r.W;
    const last = rec[rec.length - 1];
    const goalCat = r.ring ? last.left : (((Math.round(last.x / W) - (wrapCat ? 1 : 0)) % 4) + 4) % 4;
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
    { name: 'Škola', open: async () => { await p.goto(BASE + '/skola'); }, loop: false, light: false },
  ];
  // (Prava gesta preko CDP-a – Input.synthesizeScrollGesture, dodir – u Chromiumu bez zaslona ne lista stranice ni
  // stare inačice, pa nije mjerodavna; zato se prst oponaša u stranici, a provjerava se i da okvir koji se lista ne
  // mijenja veličinu dok se lista – to je na iPhoneu remetilo listanje, 21. 12.)
  for (const sc of ONLY ? screens.slice(ONLY - 1, ONLY) : screens) {
    await sc.open();
    await p.waitForTimeout(7000); // stranice se slože i izmjere
    const has = await p.evaluate(() => !!window.__swipe);
    if (!has) { bad.push(`${sc.name}: provjera se nije učitala`); continue; }
    const o = sc.loop ? 1 : 0;
    const cases = sc.loop
      ? [[o, o + 1, 1, 0, 0, 'naprijed'], [o + 1, o, 1, 0, 0, 'natrag'], [o + 1, o + 2, 0.25, 0, 0, 'četvrtina puta pa natrag'], [o + 2, o + 3, 1, 500, 0, 'zastoj prsta usred puta'], [o + 3, o + 4, 1, 0, 0, 'preko kraja kruga (zadnja → prva)'], [o + 1, o + 2, 1, 0, 450, 'naprijed, stranica odlistana dolje'], [o + 2, o + 1, 1, 0, 450, 'natrag, stranica odlistana dolje']]
      : [[0, 1, 1, 0, 0, 'naprijed'], [1, 0, 1, 0, 0, 'natrag'], [1, 2, 0.4, 0, 0, 'pola puta pa natrag'], [1, 2, 1, 500, 0, 'zastoj prsta usred puta'], [0, 1, 1, 0, 450, 'naprijed, stranica odlistana dolje'], [1, 0, 1, 0, 450, 'natrag, stranica odlistana dolje']];
    for (const [from, to, reach, pause, down, label] of cases) {
      const r = await p.evaluate(([f, t, re, pa, dn]) => window.__swipe(f, t, re, pa, dn), [from, to, reach, pause, down]);
      bad.push(...judge(`${sc.name}: ${label}`, r, { light: sc.light, wrapCat: sc.loop, goal: ((reach < 1 ? from : to) + 3) % 4 }));
    }
  }
  if (errs.length) bad.push('greške na stranici: ' + errs.slice(0, 3).join(' | '));
  await b.close();
  if (bad.length) { console.log('\nNE VALJA:\n- ' + bad.join('\n- ')); process.exit(1); }
  console.log(ONLY ? `\nListanje je glatko: ${screens[ONLY - 1].name}.` : '\nListanje je glatko na svim zaslonima.');
})();
