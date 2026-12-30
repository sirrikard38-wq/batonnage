// Križić „obriši” (`PenCross`, 27. 12. 2026.) na svih devet mjesta, pravim dodirom: povuče li se iznova, nestane li ono što se
// briše glatko (bez skoka u jednoj sličici), je li obrisano baš to i prima li zaslon poslije dodir. Dio 3 su prekidi: izlazak iz
// analize ili početak nove dok se križić još povlači.
// Pokretanje (STRESS gradnja), svaki dio ispod minute:
//   NODE_PATH=$(npm root -g) node scripts/provjere/krizic.js <port> <1|2|3|slike> [širina = 390] [slova % = 10] [puna] [mapa=…]
const { chromium } = require('playwright');
const [, , PORT = '8783', DIO = '1', ...R] = process.argv;
const [W = 390, SLOVA = 10] = R.filter((x) => /^\d+$/.test(x)).map(Number);
const PUNA = R.includes('puna');
const MAPA = (R.find((x) => x.startsWith('mapa=')) || 'mapa=krizic').slice(5);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let lose = 0;
const reci = (ok, ime, jos = '') => {
  // (kod slikanja se ništa ne briše: javljaju se samo greške)
  if (DIO === 'slike' && !/^(prekid|greška|konzola)/.test(ime)) return;
  if (!ok) lose++;
  console.log((ok ? 'OK     ' : 'GREŠKA ') + ime + (jos ? ' | ' + jos : ''));
};
// ——— u stranici ———
const ALAT = () => {
  const A = window.__bat.useApp;
  const st = () => A.getState();
  const vidi = (e) => !!e && e.getClientRects().length > 0 && !e.closest('[inert]') && !e.closest('[aria-hidden=true]');
  /** Prvi vidljivi dio; „[role=button]::tekst” traži i tekst u njemu. */
  const nadi = (sel) => { const [q, tekst] = sel.split('::'); return [...document.querySelectorAll(q.split(', ').map((x) => '#root ' + x).join(', '))].find((e) => vidi(e) && (!tekst || e.textContent.includes(tekst))); };
  const lista = (e) => {
    let s = e && e.parentElement;
    while (s && !(/auto|scroll/.test(getComputedStyle(s).overflowY) && s.scrollHeight > s.clientHeight + 1)) s = s.parentElement;
    return s;
  };
  const etiketa = (boja) => {
    const c = document.createElement('canvas');
    c.width = 300; c.height = 400;
    const x = c.getContext('2d');
    x.fillStyle = '#3a2c22'; x.fillRect(0, 0, 300, 400); x.fillStyle = '#efe5d0'; x.fillRect(60, 150, 180, 190); x.fillStyle = boja; x.fillRect(75, 165, 150, 60);
    return c.toDataURL('image/jpeg', 0.8);
  };
  const slika = (id, boja) => new Promise((ok, zlo) => {
    const q = indexedDB.open('batonnage-photos', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('photos');
    q.onsuccess = () => { const t = q.result.transaction('photos', 'readwrite'); t.objectStore('photos').put(etiketa(boja), id); t.oncomplete = () => ok(q.result.close()); t.onerror = zlo; };
    q.onerror = zlo;
  });
  const imaSliku = (id) => new Promise((ok) => { const q = indexedDB.open('batonnage-photos', 1); q.onsuccess = () => { const r = q.result.transaction('photos').objectStore('photos').get(id); r.onsuccess = () => { q.result.close(); ok(!!r.result); }; }; });
  const analize = (n) => window.__bat.DEMO_REVIEWS.filter((r, i, l) => r.values && l.findIndex((q) => q.wineId === r.wineId) === i).slice(0, n)
    .map((r, i) => ({ ...r, id: 'proba-' + i, mine: true, public: i % 2 === 0, rating: 4.35 - i * 0.3, createdAt: Date.now() - i * 864e5, updatedAt: Date.now() - i * 864e5 }));
  const dovedi = (sel, gdje = 0.5) => {
    const e = nadi(sel);
    const s = lista(e);
    // (samo lista: `scrollIntoView` pomakne i skriveni okvir kruga kategorija)
    if (s) s.scrollTop += e.getBoundingClientRect().top - s.getBoundingClientRect().top - s.clientHeight * gdje;
    return !!e;
  };
  /** Sredina dijela; uz „::tekst” sredina samog teksta (sredina retka zna biti prekidač Javno/Privatno). */
  const mjesto = (sel) => { let e = nadi(sel); if (!e) return null; const tekst = sel.split('::')[1]; if (tekst) e = [...e.querySelectorAll('*')].filter((x) => x.textContent.includes(tekst)).pop() || e; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  /** Sličicu po sličicu: križić koji se miče, visina liste i mjesto prvog dijela ispod onoga što se briše. */
  const snimaj = (sel, ispod) => {
    const g = nadi(sel);
    const s = lista(g);
    const k = g.querySelector('[data-krizic]');
    const sidro = ispod ? nadi(ispod) : null;
    const o = (window.__sn = { r: [], ide: true });
    const t0 = performance.now();
    const korak = (t) => {
      if (!o.ide) return;
      o.r.push([Math.round(t - t0), s ? s.scrollHeight : 0, k && k.isConnected ? k.getAnimations({ subtree: true }).length : -1, sidro && sidro.isConnected ? Math.round((sidro.getBoundingClientRect().top + (s ? s.scrollTop : 0)) * 10) / 10 : null]);
      requestAnimationFrame(korak);
    };
    requestAnimationFrame(korak);
    return !!k;
  };
  window.__k = { A, st, nadi, lista, slika, imaSliku, analize, dovedi, mjesto, snimaj, etiketa };
};
(async () => {
  const b = await chromium.launch();
  const otvori = async (put = '', visina = 844) => {
    const p = await (await b.newContext({ viewport: { width: W, height: visina }, hasTouch: true, isMobile: true, locale: 'hr-HR', deviceScaleFactor: DIO === 'slike' ? 2 : 1 })).newPage();
    p.on('pageerror', (e) => reci(false, 'greška na stranici', e.message.slice(0, 200)));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_|net::/.test(m.text())) reci(false, 'konzola', m.text().slice(0, 200)); });
    await p.addInitScript(() => { sessionStorage.setItem('bt-skip-intro', '1'); window.__savjeti = { only: 'nema' }; });
    await p.goto(`http://localhost:${PORT}/batonnage/${put}`);
    await p.waitForFunction(() => window.__bat && window.__bat.useApp.persist.hasHydrated() && document.querySelector('#root [data-savjet^="kartica-"]'), null, { timeout: 25000 });
    await p.evaluate(ALAT);
    await p.evaluate(([s, puna]) => { window.__k.A.setState({ hints: false, tiltPref: false, traziPlain: !puna, outline: 'white' }); window.__k.st().setTextScale(s); }, [SLOVA, PUNA]);
    await wait(2600);
    return p;
  };
  const tap = async (p, sel) => { const m = await p.evaluate((q) => window.__k.mjesto(q), sel); if (!m) return false; await p.touchscreen.tap(m[0], m[1]); return true; };
  const kartica = async (p, ime) => { await tap(p, `[data-savjet="kartica-${ime}"]`); await wait(1100); };
  const stanje = (p) => p.evaluate(() => { const s = window.__k.st(); return { sorta: s.search.f && s.search.f.sort, krit: s.search.active.join(), predl: s.myTemplates.length, ukljuceni: s.search.tpls.join(), sken: s.scanPhoto, slika: s.draft.photo, moje: s.myReviews.map((r) => r.id).join(), filt: Object.keys(s.podrumView.sel || {}).length, zap: s.drafts.length + (s.draft.wineId ? 1 : 0) }; });
  /** Dodirni križić i prati: pokret, skok i kraj. `ispod` = dio koji se mora glatko primaknuti; `treba` = provjera stanja poslije. */
  const obrisi = async (p, ime, sel, { ispod, treba, prvi, ms = 1900, gdje, bezPokreta }) => {
    if (!(await p.evaluate(([q, g]) => window.__k.dovedi(q, g), [sel, gdje]))) return reci(false, ime, 'nema križića ' + sel);
    await wait(450);
    if (DIO === 'slike') { require('fs').mkdirSync(MAPA, { recursive: true }); await p.screenshot({ path: `${MAPA}/${ime.replace(/[^a-zčćšđž0-9]+/gi, '-').toLowerCase()}-${W}-${SLOVA}${PUNA ? '-puna' : ''}.png` }); }
    if (prvi) { await tap(p, sel); await wait(420); sel = prvi; if (DIO === 'slike') await p.screenshot({ path: `${MAPA}/${ime.replace(/[^a-zčćšđž0-9]+/gi, '-').toLowerCase()}-potvrda-${W}-${SLOVA}${PUNA ? '-puna' : ''}.png` }); }
    if (DIO === 'slike') return;
    const ima = await p.evaluate(([q, i]) => window.__k.snimaj(q, i), [sel, ispod]);
    await tap(p, sel);
    await wait(ms);
    const r = await p.evaluate(() => { window.__sn.ide = false; return window.__sn.r; });
    const s = await stanje(p);
    const rad = r.filter((x) => x[2] > 0);
    // skok: koliko se dio ispod pomaknuo u jednoj sličici, prema cijelom putu (glatko skupljanje ide kroz dvadesetak sličica)
    const y = r.filter((x) => x[3] !== null);
    const put = y.length ? Math.abs(y[y.length - 1][3] - y[0][3]) : 0;
    let skok = 0;
    for (let i = 1; i < y.length; i++) if (y[i][0] - y[i - 1][0] < 40) skok = Math.max(skok, Math.abs(y[i][3] - y[i - 1][3]));
    const glatko = put < 4 || skok <= Math.max(3, put * 0.2);
    const gotovo = treba(s);
    reci(ima && gotovo && glatko && (bezPokreta || rad.length > 5), ime, `križić ${rad.length ? rad[0][0] + '–' + rad[rad.length - 1][0] + ' ms' : 'miruje'}; ispod se primaknulo ${Math.round(put)} px, najviše ${skok.toFixed(1)} px u sličici${gotovo ? '' : '; NIJE obrisano: ' + JSON.stringify(s)}`);
  };
  const trazilica = (p) => p.evaluate(async () => {
    const { A, st, slika } = window.__k;
    await slika('proba-etiketa', '#8a6a1f');
    A.setState({ search: { ...st().search, f: { ...st().search.f, name: '', sort: 'Plavac mali', type: 'crno', producer: '', year: '2019', alc: '', rating: '', price: '40' }, active: ['svjezina'], vals: { svjezina: ['umjerena'] }, tpls: ['proba-predlozak'], tpl: null }, myTemplates: [{ id: 'proba-predlozak', name: '#1', active: ['svjezina'], vals: { svjezina: ['umjerena'] }, modes: {} }] });
    st().setScanPhoto('proba-etiketa', null);
  });
  const dijelovi = {
    1: [
      async () => {
        const p = await otvori('trazi');
        await trazilica(p); await wait(700);
        const ispodEtikete = '[aria-label="Naziv"]';
        await obrisi(p, 'Traži: slikana etiketa', '[aria-label="Ukloni sliku"]', { ispod: ispodEtikete, treba: (s) => !s.sken, gdje: 0.2 });
        reci(!(await p.evaluate(() => window.__k.imaSliku('proba-etiketa'))), 'Traži: slika maknute etikete nije ostala u uređaju');
        await obrisi(p, 'Traži: polje Sorta', '[aria-label="× Sorta"]', { treba: (s) => s.sorta === '', ms: 1000 });
        const jos = await p.evaluate(() => !!window.__k.nadi('[aria-label="× Sorta"]'));
        reci(!jos, 'Traži: u praznom polju nema križića');
        await p.evaluate(() => { const { st } = window.__k; st().setSearch({ f: { ...st().search.f, sort: 'Pošip' } }); }); await wait(900);
        const cijel = await p.evaluate(() => { const e = window.__k.nadi('[aria-label="× Sorta"]'); return !!e && [...e.querySelectorAll('path')].every((q) => parseFloat(getComputedStyle(q).strokeDashoffset) === 0) && +getComputedStyle(e.firstElementChild).opacity > 0.8; });
        reci(cijel, 'Traži: ponovno ispunjeno polje ima cijeli križić');
        await obrisi(p, 'Traži: vlastiti predložak', '[aria-label="× Moj predložak 1"]', { ispod: '[aria-label^="×  "]', treba: (s) => s.predl === 0 });
        await trazilica(p); await wait(700);
        await obrisi(p, 'Traži: kriterij (i križić predloška)', '[aria-label^="×  "]', { ispod: '[data-savjet="kriterij"]', treba: (s) => s.krit === '' && s.ukljuceni === '' && s.predl === 1 });
        await p.context().close();
      },
      async () => {
        const p = await otvori('podrum');
        await p.evaluate(() => { const { A, st, analize } = window.__k; A.setState({ myReviews: analize(5) }); st().setPodrumView({ sel: { type: ['crno', 'rose'] } }); }); await wait(900);
        await obrisi(p, 'Podrum: Očisti filtere', '[aria-label="Očisti filtere"]', { ispod: '[aria-label^="Filteri"]', treba: (s) => s.filt === 0 });
        await p.evaluate(() => window.__k.dovedi('[data-savjet="postavke"]')); await wait(400);
        await tap(p, '[data-savjet="postavke"]'); await wait(1700);
        const potvrda = '[aria-label="Sigurno? Dodirni ponovno za brisanje."]';
        await obrisi(p, 'Postavke: Obriši sve moje podatke', '[aria-label="Obriši sve moje podatke"]', { prvi: potvrda, treba: (s) => s.moje === '' && s.zap === 0, ms: 1500 });
        reci(await p.evaluate(() => !!window.__k.nadi('[aria-label="Obriši sve moje podatke"]')), 'Postavke: gumb se vratio na početni natpis');
        await p.context().close();
      },
    ],
    2: [
      async () => {
        const p = await otvori('');
        await p.evaluate(async () => { const { st, slika } = window.__k; await slika('proba-slika', '#7b1e33'); st().startReview('demo-plavac', null, true); st().setDraft({ photo: 'proba-slika' }); }); await wait(2600);
        await obrisi(p, 'Nova analiza: fotografija (vino bez slike)', '[aria-label="Ukloni sliku"]', { treba: (s) => !s.slika, gdje: 0.3 });
        const t = await p.evaluate(() => { const e = window.__k.nadi('[role=button]::Skeniraj'); return { ima: !!e, vidljivo: e ? +getComputedStyle(e.firstElementChild).opacity : 0, krizic: !!window.__k.nadi('[aria-label="Ukloni sliku"]') }; });
        reci(t.ima && t.vidljivo > 0.95 && !t.krizic, 'Nova analiza: na mjestu slike opet stoji „Skeniraj”', JSON.stringify(t));
        await p.context().close();
      },
      async () => {
        const p = await otvori('');
        await p.evaluate(async () => { const { A, st, slika, etiketa } = window.__k; await slika('proba-slika', '#7b1e33'); const w = window.__bat.DEMO_WINES[0]; A.setState({ myWines: [{ ...w, id: 'proba-vino', name: 'Vino sa slikom', img: etiketa('#1e5b7b') }] }); st().startReview('proba-vino', null, true); st().setDraft({ photo: 'proba-slika' }); }); await wait(2600);
        // (ikona skeniranja lijevo od križića mora glatko doći u sredinu, ne preskočiti)
        const prije = await p.evaluate(() => { const e = window.__k.nadi('[aria-label="Ukloni sliku"]'); const l = e && e.previousElementSibling; if (!l) return null; const o = (window.__vod = []); const k = (n) => { o.push(Math.round(l.getBoundingClientRect().left * 10) / 10); if (n) requestAnimationFrame(() => k(n - 1)); }; window.__vodi = () => k(150); return l.getBoundingClientRect().left; });
        await p.evaluate(() => window.__vodi());
        await obrisi(p, 'Nova analiza: fotografija (vino ima svoju sliku)', '[aria-label="Ukloni sliku"]', { treba: (s) => !s.slika, gdje: 0.3 });
        const v = await p.evaluate(() => window.__vod); let sk = 0; for (let i = 1; i < v.length; i++) sk = Math.max(sk, Math.abs(v[i] - v[i - 1]));
        reci(Math.abs(v[v.length - 1] - prije - 23) < 1.5 && sk < 9, 'Nova analiza: ikona skeniranja glatko dođe u sredinu', `${prije} → ${v[v.length - 1]}, najviše ${sk.toFixed(1)} px u sličici`);
        await p.context().close();
      },
      async () => {
        const p = await otvori('podrum');
        await p.evaluate(() => { const { A, analize } = window.__k; A.setState({ myReviews: analize(4) }); }); await wait(900);
        const ime = await p.evaluate(() => { const r = window.__k.st().myReviews[1]; return window.__bat.DEMO_WINES.find((w) => w.id === r.wineId).name; });
        await otvoriAnalizu(p, ime);
        await obrisi(p, 'Spremljena analiza: Obriši analizu', '[aria-label="Obriši analizu"]', { prvi: '[aria-label="Sigurno obrisati? Dodirni ponovno."]', treba: (s) => s.moje === 'proba-0,proba-2,proba-3', ms: 2200 });
        reci(/\/podrum$/.test(await p.evaluate(() => location.pathname)), 'Spremljena analiza: nakon brisanja opet Podrum');
        await p.context().close();
      },
    ],
    3: [
      ...[['strelicom ←', 120, async (p) => tap(p, '[aria-label="Natrag"]')], ['gestom preglednika', 120, async (p) => p.goBack({ waitUntil: 'commit', timeout: 3000 }).catch(() => {})], ['strelicom u zadnji čas', 260, async (p) => tap(p, '[aria-label="Natrag"]')]].map(([kako, kad, izadi]) => async () => {
        const p = await otvori('podrum');
        await p.evaluate(() => { const { A, analize } = window.__k; A.setState({ myReviews: analize(4) }); }); await wait(900);
        const ime = await p.evaluate(() => { const r = window.__k.st().myReviews[1]; return window.__bat.DEMO_WINES.find((w) => w.id === r.wineId).name; });
        await otvoriAnalizu(p, ime);
        await p.evaluate(() => window.__k.dovedi('[aria-label="Obriši analizu"]', 0.4)); await wait(350);
        await tap(p, '[aria-label="Obriši analizu"]'); await wait(400);
        const v = await p.evaluate(() => { const e = window.__k.nadi('[aria-label="Sigurno obrisati? Dodirni ponovno."]'); const s = window.__k.lista(e); return !!s; });
        // potvrda i odmah izlazak: gumb ← je na vrhu stranice, pa se dodirne programski (kao vrlo brz drugi prst)
        await tap(p, '[aria-label="Sigurno obrisati? Dodirni ponovno."]'); await wait(kad);
        if (/strelicom/.test(kako)) await p.evaluate(() => { const e = [...document.querySelectorAll('#root [aria-label="Natrag"]')].find((x) => x.getClientRects().length && !x.closest('[inert]')); e.click(); });
        else await izadi(p);
        await wait(2200);
        const s = await stanje(p); const put = await p.evaluate(() => location.pathname);
        reci(v && s.moje === 'proba-0,proba-2,proba-3' && /\/podrum$/.test(put), `Obriši analizu, pa za ${kad} ms izlazak ${kako}: obrisana je, a natrag se otišlo samo jednom`, `${s.moje} ${put}`);
        const zivo = await tap(p, '[data-savjet="kartica-trazi"]'); await wait(1300);
        reci(zivo && /\/trazi$/.test(await p.evaluate(() => location.pathname)), `… i zaslon prima dodir (${kako}, ${kad} ms)`);
        await p.context().close();
      }),
      async () => {
        // slika maknuta u jednoj analizi, a odmah zatim otvorena druga: druga zadrži svoju, prva ostane bez svoje
        const p = await otvori('');
        await p.evaluate(async () => { const { st, slika } = window.__k; await slika('proba-a', '#7b1e33'); await slika('proba-b', '#1e5b7b'); st().startReview('demo-posip', null, false); st().setDraft({ photo: 'proba-b', notes: 'x' }); st().startReview('demo-plavac', null, true); st().setDraft({ photo: 'proba-a', notes: 'x' }); }); await wait(2600);
        await tap(p, '[aria-label="Ukloni sliku"]'); await wait(200);
        await p.evaluate(() => { const { st } = window.__k; const d = st().drafts.find((x) => x.photo === 'proba-b'); st().resumeDraft(d.id || d.wineId); }); await wait(2200);
        const r = await p.evaluate(async () => { const { st, imaSliku } = window.__k; const s = st(); return { otvorena: s.draft.photo, druga: s.drafts.map((d) => d.photo).join(), a: await imaSliku('proba-a'), b: await imaSliku('proba-b') }; });
        reci(r.otvorena === 'proba-b' && !/proba-a/.test(r.druga) && !r.a && r.b, 'Ukloni sliku pa odmah druga analiza: svaka ima točno svoje', JSON.stringify(r));
        await p.context().close();
      },
      async () => {
        // etiketa maknuta iz tražilice pa odmah nova analiza: slika više ne smije otići u nju
        const p = await otvori('trazi');
        await trazilica(p); await p.evaluate(() => { const { st } = window.__k; st().setSearch({ f: { ...st().search.f, name: 'nema takvog vina', sort: '', type: '', year: '', price: '' }, active: [], vals: {}, tpls: [] }); }); await wait(1300);
        const gumb = '[aria-label="+ Nova analiza"]';
        await tap(p, '[aria-label="Ukloni sliku"]'); await wait(120);
        await p.evaluate((q) => { const e = window.__k.nadi(q); if (e) e.click(); }, gumb); await wait(2400);
        const r = await p.evaluate(() => ({ put: location.pathname, slika: window.__k.st().draft.photo || null, sken: window.__k.st().scanPhoto }));
        reci(/nova$/.test(r.put) && !r.slika && !r.sken, 'Makni etiketu pa odmah „+ Nova analiza”: slika nije otišla u nju', JSON.stringify(r));
        await p.context().close();
      },
      async () => {
        // kriterij se miče, a usput se poništi cijela tražilica; pa dvostruki dodir na isti križić
        const p = await otvori('trazi');
        await trazilica(p); await wait(700);
        await p.evaluate(() => window.__k.dovedi('[aria-label^="×  "]')); await wait(400);
        await tap(p, '[aria-label^="×  "]'); await wait(80); await tap(p, '[aria-label^="×  "]'); await wait(200);
        await p.evaluate(() => { const { st } = window.__k; st().setSearch({ f: {}, q: '', active: [], vals: {}, modes: {}, tpl: null, tpls: [] }); }); await wait(1600);
        const s = await stanje(p);
        reci(s.krit === '' && s.predl === 1, 'Kriterij: dvostruki dodir i poništavanje usred pokreta', JSON.stringify(s));
        await p.context().close();
      },
    ],
  };
  async function otvoriAnalizu(p, ime) {
    const sel = '[role=button]::' + ime;
    await p.evaluate((q) => window.__k.dovedi(q, 0.4), sel); await wait(350); await tap(p, sel);
    await p.waitForFunction(() => /\/analiza\//.test(location.pathname), null, { timeout: 8000 }); await wait(1500);
    // (na malom zaslonu s velikim slovima kategorije su ispod ruba)
    await p.evaluate(() => window.__k.dovedi('[aria-label^="Zaključno"]', 0.6)); await wait(300);
    await tap(p, '[aria-label^="Zaključno"]'); await wait(1100);
  }
  const redom = DIO === 'slike' ? [...dijelovi[1], ...dijelovi[2]] : dijelovi[DIO];
  // (najviše dvije stranice odjednom: snimanje sličica ne smije kasniti zbog drugih)
  const ceka = [...redom];
  await Promise.all([0, 1].map(async () => { while (ceka.length) { const f = ceka.shift(); await f().catch((e) => reci(false, 'prekid provjere', e.message.slice(0, 300))); } }));
  await b.close();
  console.log(lose ? `NE VALJA: ${lose}` : 'SVE U REDU');
  process.exit(lose ? 1 : 0);
})();
