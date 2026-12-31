// Sigurnosna kopija (Postavke): sve što je u podrumu mora se vratiti na praznom mobitelu, a na mobitelu u uporabi ništa se
// ne smije izgubiti, prepisati starijim ni udvostručiti.
// Pokretanje (STRESS gradnja poslužena na /batonnage/, ~40 s po tijeku):
//   NODE_PATH=$(npm root -g) node scripts/provjere/kopija.js <port> <mapa za slike> <tijek 1–3>
//   1 = spremi pa vrati na prazan mobitel; 2 = vrati na mobitel u uporabi, loše i stare datoteke; 3 = izbornik mobitela, raspored, puno fotografija
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const [, , PORT = '8784', OUT = '.', RUN = '1'] = process.argv;
const URL = `http://localhost:${PORT}/batonnage/`;
fs.mkdirSync(OUT, { recursive: true });
let bad = 0;
const ok = (name, yes, more = '') => {
  if (!yes) bad++;
  console.log(`${yes ? 'u redu ' : 'GREŠKA '} ${name}${yes ? '' : '   ' + more}`);
};
const PX = 'data:image/jpeg;base64,' + Buffer.from('slika'.repeat(20)).toString('base64');
const T0 = Date.UTC(2026, 10, 1);
const wine = (id, name, more) => ({ id, name, producer: 'Vinarija ' + id, sort: 'Plavac', region: 'Pelješac', type: 'crno', createdAt: T0, ...more });
const review = (id, wineId, at, more) => ({ id, wineId, mine: true, year: 2020, alcohol: 13.5, price: 'p1', level: 2, values: { boja: ['rubin'], seceri: ['suho'] }, notes: 'bilješka ' + id, public: false, rating: 4.25, createdAt: T0 + at * 1000, updatedAt: T0 + at * 1000, ...more });
const draft = (id, wineId, at, more) => ({ id, wineId, type: 'crno', year: '2021', alcohol: '13', price: '', priceExact: '', level: 2, glass: null, photo: null, values: { boja: ['rubin'] }, notes: '', public: true, updatedAt: T0 + at * 1000, ...more });
const FULL = {
  myWines: [wine('v1', 'Dingač'), wine('v2', 'Postup')],
  myReviews: [review('r3', 'v2', 30), review('r2', 'v1', 20, { photo: 'ph-a1' }), review('r1', 'v1', 10)],
  draft: draft('d1', 'v1', 50, { photo: 'ph-b2' }),
  drafts: [draft('d2', 'new', 40, { info: { name: 'Zlatan' } })],
  myTemplates: [{ id: 't1', name: '#1', active: ['seceri'], vals: { seceri: ['suho'] }, modes: {} }],
  planGroups: [{ id: 'g1', name: 'Crna' }, { id: 'g2', name: 'Za zimu' }],
  planned: [{ wine: wine('v2', 'Postup'), group: 'g2', at: T0 + 80000 }, { wine: wine('v1', 'Dingač'), group: 'g1', at: T0 + 70000 }, { wine: wine('off-111', 'Iz baze', { src: 'off' }), group: null, at: T0 + 60000 }],
  quiz: { day: '2026-12-20', answers: [1, 2], score: 1, streak: 4, lastDone: '2026-12-19', best: 6, daily: { '2026-12-19': 5 } },
  studySeconds: 600, accent: 'crno', accentHue: null, sparkling: true, textScale: 20, currency: 'CHF', defaultPublic: false, tiltPref: false, scanPhoto: 'ph-c3'
};
const PHOTOS = { 'ph-a1': PX + 'AA', 'ph-b2': PX + 'BB', 'ph-c3': PX + 'CC' };

const open = async (b, { state, photos, phone, w = 390, h = 844 } = {}) => {
  const c = await b.newContext({ ...(phone ? devices['iPhone 13'] : {}), viewport: { width: w, height: h }, acceptDownloads: true });
  const p = await c.newPage();
  p.errs = [];
  p.on('pageerror', (e) => p.errs.push(String(e).slice(0, 200)));
  await p.addInitScript(() => {
    window.__savjeti = { only: 'nema' };
    // poruka ispod gumba (prvi sljedeći dio stranice koji se čita naglas)
    window.__poruka = () => { let e = document.querySelector('[role=button][aria-label="Sigurnosna kopija: Vrati"]'); while (e && !e.nextElementSibling?.matches('[aria-live]')) e = e.parentElement; return e && e.nextElementSibling; };
    const yes = () => Promise.resolve('granted');
    if (window.DeviceOrientationEvent) window.DeviceOrientationEvent.requestPermission = yes;
    if (window.DeviceMotionEvent) window.DeviceMotionEvent.requestPermission = yes;
  });
  await p.goto(URL);
  await p.waitForFunction(() => window.__bat && window.__bat.useApp.persist.hasHydrated(), null, { timeout: 20000 });
  await p.evaluate(async ([s, ph]) => {
    if (s) window.__bat.useApp.setState(s);
    if (!ph) return;
    const db = await new Promise((r) => { const q = indexedDB.open('batonnage-photos', 1); q.onupgradeneeded = () => q.result.createObjectStore('photos'); q.onsuccess = () => r(q.result); });
    const t = db.transaction('photos', 'readwrite');
    Object.entries(ph).forEach(([k, v]) => t.objectStore('photos').put(v, k));
    await new Promise((r) => (t.oncomplete = r));
    db.close();
  }, [state, photos]);
  await p.waitForTimeout(5200);
  await p.locator('[aria-label="PODRUM"], [aria-label="CELLAR"]').first().click();
  await p.waitForTimeout(900);
  await p.locator('[role=button][aria-label="Postavke"]').first().click();
  await p.waitForTimeout(3200);
  return p;
};
const saveBtn = (p) => p.locator('[role=button][aria-label="Sigurnosna kopija: Spremi"]');
const backBtn = (p) => p.locator('[role=button][aria-label="Sigurnosna kopija: Vrati"]');
const get = (p) => p.evaluate(() => { const s = window.__bat.useApp.getState(); const { myWines, myReviews, draft, drafts, planned, planGroups, myTemplates, quiz, studySeconds, accent, sparkling, textScale, currency, defaultPublic, tiltPref, scanPhoto } = s; return JSON.parse(JSON.stringify({ myWines, myReviews, draft, drafts, planned, planGroups, myTemplates, quiz, studySeconds, accent, sparkling, textScale, currency, defaultPublic, tiltPref, scanPhoto })); });
const pics = (p) => p.evaluate(async () => {
  const db = await new Promise((r) => { const q = indexedDB.open('batonnage-photos', 1); q.onupgradeneeded = () => q.result.createObjectStore('photos'); q.onsuccess = () => r(q.result); });
  const s = db.transaction('photos').objectStore('photos');
  const [k, v] = await Promise.all([s.getAllKeys(), s.getAll()].map((q) => new Promise((r) => (q.onsuccess = () => r(q.result)))));
  db.close();
  return Object.fromEntries(k.map((x, i) => [x, v[i]]));
});
const note = async (p) => { await p.waitForTimeout(900); return p.evaluate(() => window.__poruka().innerText.replace(/\u00a0/g, ' ')); };
const give = async (p, file) => { const [c] = await Promise.all([p.waitForEvent('filechooser'), backBtn(p).click()]); await c.setFiles(file); return note(p); };
const asFile = (x, name = 'kopija.json') => ({ name, mimeType: 'application/json', buffer: Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)) });
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const copyOf = (state, photos = {}, version = 7) => asFile({ app: 'batonnage', version, at: new Date(T0).toISOString(), state, photos });

const T = {
  async 1(b) {
    const a = await open(b, { state: FULL, photos: PHOTOS });
    await saveBtn(a).scrollIntoViewIfNeeded();
    const [d] = await Promise.all([a.waitForEvent('download'), saveBtn(a).click()]);
    const file = path.join(OUT, d.suggestedFilename());
    await d.saveAs(file);
    ok('datoteka se zove po datumu, bez podvlaka', /^batonnage-kopija-\d{4}-\d\d-\d\d\.json$/.test(d.suggestedFilename()), d.suggestedFilename());
    const x = JSON.parse(fs.readFileSync(file, 'utf8'));
    ok('u datoteci su vina, analize, započete, predlošci i kviz', x.state.myWines.length === 2 && x.state.myReviews.length === 3 && x.state.draft.id === 'd1' && x.state.drafts.length === 1 && x.state.myTemplates.length === 1 && x.state.quiz.best === 6);
    ok('u datoteci su obje fotografije iz analiza, a skenirana etiketa koja čeka nije', eq(Object.keys(x.photos).sort(), ['ph-a1', 'ph-b2']) && !('scanPhoto' in x.state), Object.keys(x.photos) + ' ' + ('scanPhoto' in x.state));
    let m = await note(a);
    ok('poruka kaže što je u kopiji', m === 'U kopiji: vina 2, analize 3, započete 2, planirana vina 3, fotografije 2, predlošci 1.', m);
    await a.screenshot({ path: path.join(OUT, 'spremljeno.png') });
    const before = await get(a);
    m = await give(a, file);
    ok('vraćanje na istom mobitelu ništa ne udvostruči', m === 'Sve iz kopije već je ovdje.' && eq(await get(a), before), m);
    ok('bez grešaka (1. mobitel)', !a.errs.length, a.errs.join(' | '));
    await a.context().close();

    const c = await open(b);
    m = await give(c, file);
    ok('na praznom mobitelu vrati sve', m === 'Vraćeno: vina 2, analize 3, započete 2, planirana vina 3, fotografije 2, predlošci 1.', m);
    await c.screenshot({ path: path.join(OUT, 'vraceno.png') });
    const s = await get(c);
    ok('vina i analize su iste', eq(s.myWines, before.myWines) && eq(s.myReviews, before.myReviews), JSON.stringify(s.myReviews).slice(0, 300));
    ok('planirana vina i potkategorije su iste', eq(s.planned, before.planned) && eq(s.planGroups, before.planGroups), JSON.stringify([s.planned, s.planGroups]).slice(0, 400));
    ok('planirano vino kojeg nema u bazi može se otvoriti', await c.evaluate(() => window.__bat.useApp.getState().catalog.some((w) => w.id === 'off-111')));
    ok('započete analize su iste (redoslijed ne smeta)', eq([s.draft, ...s.drafts].filter((q) => q.wineId).map((q) => q.id).sort(), ['d1', 'd2']));
    ok('dopuštenje za pokret ostaje ono s ovog mobitela', s.tiltPref !== false && !('tiltPref' in x.state), String(s.tiltPref));
    ok('postavke su iz kopije', s.accent === 'crno' && s.sparkling && s.textScale === 20 && s.currency === 'CHF' && s.defaultPublic === false, JSON.stringify([s.accent, s.sparkling, s.textScale, s.currency, s.defaultPublic]));
    ok('kviz i vrijeme učenja su iz kopije', s.quiz.best === 6 && s.quiz.streak === 4 && s.studySeconds === 600);
    const ph = await pics(c);
    ok('fotografije su iste', ph['ph-a1'] === PHOTOS['ph-a1'] && ph['ph-b2'] === PHOTOS['ph-b2'] && !ph['ph-c3']);
    await c.waitForTimeout(700);
    await c.reload();
    await c.waitForTimeout(2500);
    const again = await get(c);
    ok('i nakon ponovnog otvaranja sve je tu', eq(again.planned, s.planned) && eq(again.planGroups, s.planGroups) && eq(again.myReviews, s.myReviews) && eq(again.myWines, s.myWines) && again.accent === 'crno' && [again.draft, ...again.drafts].filter((q) => q.wineId).length === 2);
    ok('bez grešaka (2. mobitel)', !c.errs.length, c.errs.join(' | '));
  },

  async 2(b) {
    // mobitel u uporabi: r1 je ovdje mijenjana poslije kopije, r2 je obrisana, d2 je dovršena, Dingač je upisan ručno još jednom
    const here = {
      myWines: [wine('v9', 'dingač ', { producer: 'VINARIJA V1' }), wine('v5', 'Malvazija'), wine('v7', 'Zlatan')],
      myReviews: [review('r8', 'v7', 90, { values: { boja: ['rubin'], seceri: ['suho'] } }), review('r1', 'v9', 10, { notes: 'novije', updatedAt: T0 + 95000 })],
      planGroups: [{ id: 'h1', name: 'za  ZIMU' }, { id: 'h2', name: 'Ljeto' }],
      planned: [{ wine: wine('off-111', 'Iz baze', { src: 'off' }), group: 'h2', at: T0 + 90000 }, { wine: wine('v2', 'Postup'), group: null, at: T0 + 50000 }],
      draft: draft('d5', 'v5', 96), drafts: [], myTemplates: [{ id: 't7', name: '#1', active: ['vrsta'], vals: { vrsta: ['bijelo'] }, modes: {} }],
      accent: 'rose', textScale: 0, currency: 'EUR', studySeconds: 900,
      quiz: { day: '2026-12-21', answers: [0], score: 1, streak: 1, lastDone: '2026-12-21', best: 3, daily: { '2026-12-19': 2, '2026-12-21': 4 } }
    };
    const p = await open(b, { state: here });
    let m = await give(p, copyOf(FULL, PHOTOS));
    let s = await get(p);
    ok('dodano je samo ono čega nema', m === 'Vraćeno: vina 1, analize 2, započete 1, planirana vina 1, fotografije 2, predlošci 1.', m);
    ok('isto vino upisano ručno ostaje jedno, a analize prijeđu na njega', s.myWines.length === 4 && s.myReviews.find((r) => r.id === 'r2').wineId === 'v9', JSON.stringify(s.myWines.map((w) => w.id)));
    ok('novija analiza s mobitela nije prepisana starijom', s.myReviews.find((r) => r.id === 'r1').notes === 'novije');
    ok('ništa s mobitela nije nestalo', ['r8', 'r1'].every((x) => s.myReviews.some((r) => r.id === x)) && ['v9', 'v5', 'v7'].every((x) => s.myWines.some((w) => w.id === x)) && s.draft.id === 'd5');
    ok('analize idu od najnovije', eq(s.myReviews.map((r) => r.id), ['r8', 'r3', 'r2', 'r1']), s.myReviews.map((r) => r.id).join());
    ok('dovršena analiza ne vraća se među započete', !s.drafts.some((d) => d.id === 'd2') && s.drafts.some((d) => d.id === 'd1'), s.drafts.map((d) => d.id).join());
    ok('postavke mobitela ostaju', s.accent === 'rose' && s.textScale === 0 && s.currency === 'EUR');
    ok('kviz: najbolje od oboje', s.quiz.streak === 1 && s.quiz.best === 6 && s.quiz.daily['2026-12-19'] === 5 && s.quiz.daily['2026-12-21'] === 4 && s.studySeconds === 900, JSON.stringify(s.quiz));
    ok('potkategorija istog naziva ostaje jedna, nova se doda', eq(s.planGroups.map((g) => g.name), ['za  ZIMU', 'Ljeto', 'Crna']), JSON.stringify(s.planGroups));
    ok('vino koje je ovdje već planirano ostaje gdje jest; Dingač prijeđe na ovdašnji zapis', eq(s.planned.map((x) => [x.wine.id, x.group]), [['off-111', 'h2'], ['v9', 'g1'], ['v2', null]]), JSON.stringify(s.planned.map((x) => [x.wine.id, x.group])));
    ok('predlošci nemaju isto ime', eq(s.myTemplates.map((x) => x.name), ['#1', '#2']), s.myTemplates.map((x) => x.name).join());
    m = await give(p, copyOf(FULL, PHOTOS));
    ok('drugi put isto: ništa novo', m === 'Sve iz kopije već je ovdje.' && eq(await get(p), s), m);
    // novija inačica iz kopije (npr. s drugog mobitela) zamijeni stariju
    m = await give(p, copyOf({ ...FULL, myReviews: [review('r1', 'v1', 10, { notes: 'najnovije', updatedAt: T0 + 99000 })], draft: draft('d5', 'v5', 97, { notes: 'dalje' }), drafts: [] }));
    s = await get(p);
    ok('novije iz kopije zamijeni starije', s.myReviews.find((r) => r.id === 'r1').notes === 'najnovije' && s.draft.notes === 'dalje', m);
    const before = JSON.stringify(s);
    for (const [name, f] of [['obična datoteka', asFile('nije kopija')], ['tuđi JSON', asFile({ a: 1 })], ['prazna', asFile('')], ['prekinuta', asFile(JSON.stringify({ app: 'batonnage', version: 7, state: FULL }).slice(0, 400))], ['slika', { name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([255, 216, 255, 0, 1]) }]]) {
      m = await give(p, f);
      ok(`${name}: jasna poruka, ništa se ne mijenja`, m === 'Ovo nije kopija iz Bâtonnagea.' && JSON.stringify(await get(p)) === before, m);
    }
    await p.screenshot({ path: path.join(OUT, 'nije-kopija.png') });
    ok('bez grešaka (mobitel u uporabi)', !p.errs.length, p.errs.join(' | '));
    await p.context().close();
    // stara i oštećena kopija na praznom mobitelu
    const q = await open(b);
    m = await give(q, copyOf({ ...FULL, accent: 'pjenusavo', sparkling: undefined, myWines: [null, 5, FULL.myWines[0]], myReviews: [{}, FULL.myReviews[1], { id: 'r7' }], draft: null, drafts: 'x', quiz: 4 }, { 'ph-a1': 'https://primjer.hr/x.jpg', 'ph-b2': PX }, 6));
    s = await get(q);
    ok('stara kopija: Pjenušavo postane Bijelo i mjehurići', s.accent === 'bijelo' && s.sparkling === true, s.accent + ' ' + s.sparkling);
    ok('oštećeni zapisi se preskoče', s.myWines.length === 1 && s.myReviews.length === 1 && s.quiz.best === 0, JSON.stringify([s.myWines.length, s.myReviews.length]));
    ok('fotografija koja nije slika iz aplikacije ne ulazi', !Object.keys(await pics(q)).length, m);
    ok('bez grešaka (oštećena kopija)', !q.errs.length, q.errs.join(' | '));
    await q.context().close();
    // samo postavke (i polja koja aplikacija ne poznaje), a današnji kviz riješen je na starom mobitelu
    const z = await open(b);
    const day = await z.evaluate(() => { const q = window.__bat.useApp.getState().quiz; window.__bat.useApp.setState({ quiz: { ...q, day: '2026-12-25', answers: [] } }); return '2026-12-25'; });
    m = await give(z, copyOf({ accent: 'desertno', textScale: 25, setAccent: 'x', nesto: 1, quiz: { day, answers: [1, 1, 0, 2, 1], score: 4, streak: 2, lastDone: day, best: 2 } }));
    s = await get(z);
    ok('samo postavke: jasna poruka', m === 'Vraćene su postavke.' && s.accent === 'desertno' && s.textScale === 25, m);
    ok('nepoznata polja ne ulaze u aplikaciju', await z.evaluate(() => typeof window.__bat.useApp.getState().setAccent === 'function' && !('nesto' in window.__bat.useApp.getState())));
    ok('današnji kviz ostaje riješen', s.quiz.answers.length === 5 && s.quiz.streak === 2, JSON.stringify(s.quiz));
    ok('bez grešaka (samo postavke)', !z.errs.length, z.errs.join(' | '));
  },

  async 3(b) {
    // 60 fotografija kao s mobitela (~150 kB) i oponašan izbornik mobitela
    const big = 'data:image/jpeg;base64,' + 'q'.repeat(150000);
    const many = Array.from({ length: 60 }, (_, i) => review('m' + i, 'v1', i, { photo: 'ph-m' + i }));
    const p = await open(b, { state: { ...FULL, myReviews: many }, photos: { ...PHOTOS, ...Object.fromEntries(many.map((r) => [r.photo, big + String(r.id).length])) }, phone: true, w: 320, h: 568 });
    await p.evaluate(() => {
      window.__app = window.__bat.useApp;
      window.__app.getState().setTextScale(35);
      window.__shares = []; window.__how = [];
      navigator.canShare = (d) => !!(d && d.files && d.files.length);
      navigator.share = async (d) => { window.__shares.push({ name: d.files[0].name, type: d.files[0].type, size: d.files[0].size, keys: Object.keys(d).join() }); const h = window.__how.shift(); if (h) throw new DOMException('x', h); };
    });
    await p.waitForTimeout(700);
    await saveBtn(p).scrollIntoViewIfNeeded();
    await p.waitForTimeout(500);
    const tap = async (l) => { const r = await l.boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
    await p.evaluate(() => { window.__how = ['AbortError']; });
    await tap(saveBtn(p));
    let m = await note(p);
    ok('odustajanje u izborniku: bez poruke', m === '' && (await p.evaluate(() => window.__shares.length)) === 1, m);
    await p.evaluate(() => { window.__how = ['NotAllowedError']; });
    await tap(saveBtn(p));
    m = await note(p);
    ok('mobitel traži novi dodir: poruka', m === 'Kopija je spremna. Dodirni Spremi još jednom.', m);
    await p.screenshot({ path: path.join(OUT, 'jos-jednom.png') });
    const t0 = Date.now();
    await tap(saveBtn(p));
    await p.waitForFunction(() => window.__shares.length === 3, null, { timeout: 3000 });
    ok(`drugi dodir odmah otvori izbornik (${Date.now() - t0} ms)`, Date.now() - t0 < 400);
    m = await note(p);
    ok('spremljeno je sve, i svih 61 fotografija', m === 'U kopiji: vina 2, analize 60, započete 2, planirana vina 3, fotografije 61, predlošci 1.', m);
    const sh = await p.evaluate(() => window.__shares[2]);
    ok('izborniku ide samo datoteka (bez teksta koji bi se spremio posebno)', sh.keys === 'files' && sh.type === 'application/json' && sh.size > 9e6, JSON.stringify(sh));
    // mobitel ni iz novog dodira ne dopusti izbornik: datoteka se preuzme
    await p.evaluate(() => { window.__how = ['NotAllowedError', 'NotAllowedError']; });
    await tap(saveBtn(p));
    await note(p);
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 4000 }).catch(() => null), tap(saveBtn(p))]);
    m = await note(p);
    ok('izbornik nije dopušten: datoteka se preuzme', !!dl && /^U kopiji: /.test(m), m);
    // raspored na najmanjem zaslonu s najvećim slovima; poruka se otvara glatko
    const fit = await p.evaluate(() => {
      const out = [];
      const all = [...window.__poruka().parentElement.querySelectorAll('[dir=auto], h2, [role=heading]')].filter((e) => e.innerText.trim());
      for (const e of all) { const r = e.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth || e.scrollWidth > e.clientWidth + 1) out.push(e.innerText); }
      return out;
    });
    ok('na 320 px uz najveća slova ništa nije odrezano', !fit.length, fit.join(' | '));
    await p.screenshot({ path: path.join(OUT, 'mali-zaslon.png') });
    await p.evaluate(() => { window.__how = ['AbortError']; });
    await p.evaluate(() => {
      const box = window.__poruka().firstElementChild;
      window.__h = [];
      const f = () => { window.__h.push([box.getBoundingClientRect().height, +getComputedStyle(box.firstElementChild).opacity]); window.__raf = requestAnimationFrame(f); };
      f();
    });
    await tap(saveBtn(p));
    await p.waitForTimeout(1500);
    await tap(saveBtn(p));
    await p.waitForTimeout(2500);
    const h = await p.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__h; });
    const full = Math.max(...h.map((x) => x[0]));
    const jump = Math.max(...h.slice(1).map((x, i) => Math.abs(x[0] - h[i][0])));
    const fade = Math.max(...h.slice(1).map((x, i) => Math.abs(x[1] - h[i][1])));
    ok(`poruka se glatko otvara i zatvara (najveći korak ${jump.toFixed(1)} od ${full.toFixed(0)} px, vidljivost ${fade.toFixed(2)})`, full > 20 && jump < full * 0.3 && fade < 0.35);
    // dva brza dodira: jedan izbornik
    const n0 = await p.evaluate(() => window.__shares.length);
    await tap(saveBtn(p)); await tap(saveBtn(p));
    await p.waitForTimeout(1500);
    const n1 = await p.evaluate(() => window.__shares.length);
    ok('dva brza dodira otvore najviše jedan izbornik po slaganju', n1 - n0 >= 1 && n1 - n0 <= 2, `${n1 - n0}`);
    ok('bez grešaka', !p.errs.length, p.errs.join(' | '));
  }
};

(async () => {
  const b = await chromium.launch();
  try {
    await T[RUN](b);
  } catch (e) {
    ok('tijek je došao do kraja', false, String(e).slice(0, 400));
  }
  await b.close();
  console.log(bad ? `\nNE VALJA: ${bad}` : '\nSVE U REDU');
  process.exit(bad ? 1 : 0);
})();
