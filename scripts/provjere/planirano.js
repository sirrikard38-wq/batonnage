// „Planirano analizirati” (vlasnik, 30. i 31. 12. 2026.): vino se sprema sa svoje stranice, u potkategorije koje korisnik sam
// napravi i nazove, a u Podrumu izgleda isto kao u Traži. Sve pravim dodirom, svaka sličica se snima:
//  1 – spremanje iz Traži (nova potkategorija, postojeća, bez nje), dolazak u Podrum (sve je već tamo), isti izgled kao u Traži,
//      otvaranje i zatvaranje potkategorija, povratak sa stranice vina, ostaje li sve nakon ponovnog pokretanja;
//  2 – nova potkategorija, zauzet naziv, preimenovanje, križić uz vino, brisanje potkategorije (vina ostaju), dugi nazivi.
// Ništa ne smije skočiti, iskočiti, preklopiti se ni ostati odrezano.
// Pokretanje (STRESS gradnja), svaki dio ispod minute:
//   NODE_PATH=$(npm root -g) node scripts/provjere/planirano.js <port> <1|2> [širina = 390] [slova % = 10] [visina] [puna] [mapa=…]
// Izlaz s kodom 1 ako nešto ne valja; SVE=1 ispiše i mjere.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [, , PORT = '8783', DIO = '1', ...R] = process.argv;
const [W = 390, SLOVA = 10, H = W < 360 ? 568 : 844] = R.filter((x) => /^\d+$/.test(x)).map(Number);
const PUNA = R.includes('puna');
const MAPA = (R.find((x) => x.startsWith('mapa=')) || '').slice(5);
/** Predug naziv kako ostane: 30 znakova. */
const DUG = 'Bijela vina za ljetne večere na moru'.slice(0, 30).trim();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let lose = 0;
const reci = (ok, ime, jos = '') => {
  if (!ok) lose++;
  console.log((ok ? 'OK     ' : 'GREŠKA ') + ime + (jos && (!ok || process.env.SVE) ? ' | ' + jos : ''));
};
// ——— u stranici ———
const ALAT = () => {
  const A = window.__bat.useApp;
  const vidi = (e) => !!e && e.getClientRects().length > 0 && !e.closest('[inert]') && !e.closest('[aria-hidden=true]') && e.checkVisibility({ visibilityProperty: true });
  /** Prvi vidljivi dio; „[role=button]::tekst” traži i tekst ili ime u njemu; „=tekst” točno taj. Otvoreni prozor je iznad svega. */
  const nadi = (sel) => {
    const [q, tekst = ''] = sel.split('::');
    const ime = (e) => [e.textContent, e.getAttribute('aria-label') || ''];
    const je = (e) => !tekst || (tekst[0] === '=' ? ime(e).includes(tekst.slice(1)) : ime(e).some((x) => x.includes(tekst)));
    const prozor = [...document.querySelectorAll('[aria-modal=true]')].filter(vidi).pop();
    return [...(prozor || document).querySelectorAll(q)].find((e) => vidi(e) && je(e)) || null;
  };
  const mjesto = (sel) => { const e = nadi(sel); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const lista = (e) => { let s = e && e.parentElement; while (s && !(/auto|scroll/.test(getComputedStyle(s).overflowY) && s.scrollHeight > s.clientHeight + 1)) s = s.parentElement; return s; };
  const dijelovi = () => {
    const glava = document.querySelector('[data-savjet="planirano"]');
    const sadrzaj = glava.nextElementSibling;
    return { glava, sadrzaj, blijedi: sadrzaj.firstElementChild.firstElementChild, gumbi: [...glava.lastElementChild.firstElementChild.children], ispod: document.querySelector('[data-savjet="analize"]') };
  };
  const providnost = (e) => { let o = 1; for (let x = e; x && x !== document.body; x = x.parentElement) o *= +getComputedStyle(x).opacity; return o; };
  /** Svaki natpis retka: tekst i mjesto u odnosu na redak. */
  const redak = (e) => {
    const r = e.getBoundingClientRect();
    const out = [];
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { if (!w.currentNode.data.trim()) continue; const g = document.createRange(); g.selectNodeContents(w.currentNode); const q = g.getBoundingClientRect(); out.push([w.currentNode.data.trim(), ...[q.left - r.left, q.top - r.top, q.width, q.height].map((v) => Math.round(v))]); }
    const s = [...e.querySelectorAll('img, svg')].filter((x) => !x.closest('[data-krizic]')).map((x) => { const q = x.getBoundingClientRect(); return [x.tagName, ...[q.left - r.left, q.top - r.top, q.width, q.height].map((v) => Math.round(v))]; });
    return { sirina: Math.round(r.width), visina: Math.round(r.height), out, s };
  };
  const snimaj = () => {
    const o = (window.__sn = { f: [], ide: true });
    const imena = new Map();
    const ime = (e, t) => { if (!imena.has(e)) imena.set(e, t.replace(/ · \d+/, '').slice(0, 22) + '#' + imena.size); return imena.get(e); };
    const korak = (t) => {
      if (!o.ide) return;
      const d = dijelovi();
      const sc = lista(d.glava);
      const rub = d.sadrzaj.getBoundingClientRect();
      const okvir = sc ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight };
      const f = { t, sc: sc ? sc.scrollTop : 0, h: rub.height, y: {} };
      const stavi = (e, tekst, rez) => {
        const r = e.getBoundingClientRect();
        const gore = Math.max(okvir.top, rez ? rez.top : -1e9), dolje = Math.min(okvir.bottom, rez ? rez.bottom : 1e9);
        const viri = Math.max(0, Math.min(r.bottom, dolje) - Math.max(r.top, gore));
        f.y[ime(e, tekst)] = [r.left, r.top, r.width > 4 && r.height > 4 ? providnost(e) : 0, viri];
      };
      stavi(d.ispod, 'Moj podrum');
      d.gumbi.forEach((g) => stavi(g, 'gumb ' + g.textContent));
      d.sadrzaj.querySelectorAll('[data-sloj]').forEach((s) => stavi(s, 'vino ' + s.textContent, rub));
      d.sadrzaj.querySelectorAll('[data-dio] > [role=button]').forEach((s) => stavi(s, 'svod ' + s.textContent, rub));
      o.f.push(f);
      requestAnimationFrame(korak);
    };
    requestAnimationFrame(korak);
  };
  const stani = () => { window.__sn.ide = false; return window.__sn.f; };
  /** Natpisi odjeljka (ili otvorenog prozora) koji izlaze iz svoje kutije, sa zaslona ili leže jedan na drugom. */
  const raspored = () => {
    const prozor = [...document.querySelectorAll('[aria-modal=true]')].filter(vidi).pop();
    const d = dijelovi();
    const gdje = prozor ? [prozor] : [d.glava, d.sadrzaj];
    const listovi = gdje.flatMap((g) => [...g.querySelectorAll('div, textarea, span')]).filter((e) => vidi(e) && ([...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || e.tagName === 'TEXTAREA') && providnost(e) > 0.3);
    const lose = [];
    const pravi = (e) => { if (e.tagName === 'TEXTAREA') return e.getBoundingClientRect(); const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
    const r = listovi.map(pravi);
    listovi.forEach((e, i) => {
      const q = r[i];
      const t = (e.value || e.textContent).slice(0, 30);
      if (q.left < -0.5 || q.right > innerWidth + 0.5) lose.push(`izvan zaslona: ${t}`);
      if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) lose.push(`odrezano: ${t} (${e.scrollWidth} > ${e.clientWidth})`);
      const gumb = e.closest('[role=button]');
      if (gumb) { const g = gumb.getBoundingClientRect(); if (q.left < g.left - 1 || q.right > g.right + 1 || q.top < g.top - 1 || q.bottom > g.bottom + 1) lose.push(`izvan gumba: ${t}`); }
      for (let k = i + 1; k < r.length; k++) {
        const z = r[k];
        const x = Math.min(q.right, z.right) - Math.max(q.left, z.left), y = Math.min(q.bottom, z.bottom) - Math.max(q.top, z.top);
        if (x > 1.5 && y > 3.5 && !e.contains(listovi[k]) && !listovi[k].contains(e)) lose.push(`preklapa se: ${t} / ${(listovi[k].value || listovi[k].textContent).slice(0, 30)}`);
      }
    });
    return lose;
  };
  /** Gumb: svijetli li (podebljan tamni natpis), širina i mjesto. */
  const gumb = (sel) => { const g = nadi(sel); if (!g) return null; const r = g.getBoundingClientRect(); return [+getComputedStyle(g.querySelector('[data-bold]')).fontWeight >= 700, r.width, r.top]; };
  window.__p = { gumb, A, st: () => A.getState(), vidi, nadi, mjesto, lista, dijelovi, redak, snimaj, stani, raspored };
};
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, locale: 'hr-HR', deviceScaleFactor: MAPA ? 2 : 1 })).newPage();
  p.on('pageerror', (e) => reci(false, 'greška na stranici', e.message.slice(0, 200)));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_|net::/.test(m.text())) reci(false, 'konzola', m.text().slice(0, 200)); });
  await p.addInitScript(() => { sessionStorage.setItem('bt-skip-intro', '1'); window.__savjeti = { only: 'nema' }; });
  const kreni = async () => {
    await p.goto(`http://localhost:${PORT}/batonnage/`);
    await p.waitForFunction(() => window.__bat && window.__bat.useApp.persist.hasHydrated() && document.querySelector('#root [data-savjet^="kartica-"]'), null, { timeout: 25000 });
    await p.evaluate(ALAT);
    await wait(2600);
  };
  let slika = 0;
  const slikaj = async (ime) => { if (!MAPA) return; fs.mkdirSync(MAPA, { recursive: true }); await p.screenshot({ path: path.join(MAPA, `${DIO}-${String(++slika).padStart(2, '0')}-${ime}.png`) }); };
  // (dolje je traka kartica, ispod prozora je nema)
  const naZaslonu = async (sel) => { const m = await p.evaluate((q) => window.__p.mjesto(q), sel); return m && m[1] > 12 && m[1] < (await p.evaluate(() => (document.querySelector('[aria-modal=true]') ? innerHeight - 8 : innerHeight - 84))) ? m : null; };
  /** Odlistaj do toga ako se ne vidi (prije snimanja, da se listanje ne snimi). */
  const donesi = async (sel) => { for (let i = 0; i < 30 && !(await p.evaluate((q) => window.__p.mjesto(q), sel)); i++) await wait(50); if (!/kartica-/.test(sel) && !(await naZaslonu(sel))) { await dovedi(sel, 0.45); await wait(350); } };
  const tap = async (sel) => {
    await donesi(sel);
    for (let i = 0; i < 60; i++) {
      const m = /kartica-/.test(sel) ? await p.evaluate((q) => window.__p.mjesto(q), sel) : await naZaslonu(sel);
      if (m) { await p.touchscreen.tap(m[0], m[1]); return true; }
      await wait(50);
    }
    reci(false, 'dodir', 'nema na zaslonu: ' + sel);
    return false;
  };
  const dovedi = (sel, gdje = 0.4) => p.evaluate(([q, g]) => { const e = window.__p.nadi(q); const s = window.__p.lista(e); if (s) Element.prototype.scrollTo.call(s, 0, s.scrollTop + e.getBoundingClientRect().top - s.getBoundingClientRect().top - s.clientHeight * g); return !!e; }, [sel, gdje]);
  const stanje = () => p.evaluate(() => { const s = window.__p.st(); return { vina: s.planned.map((x) => [x.wine.name, (s.planGroups.find((g) => g.id === x.group) || {}).name || null]), grupe: s.planGroups.map((g) => g.name), otvoreno: s.planOpen === 'sve' ? 'sve' : (s.planGroups.find((g) => g.id === s.planOpen) || {}).name || null }; });
  const jest = async (ime, treba) => { const s = await stanje(); const ok = Object.entries(treba).every(([k, v]) => JSON.stringify(s[k]) === JSON.stringify(v)); reci(ok, ime, ok ? '' : `treba ${JSON.stringify(treba)}, a jest ${JSON.stringify(s)}`); };
  const uredno = async (ime) => { const l = await p.evaluate(() => window.__p.raspored()); reci(!l.length, `${ime}: ništa se ne preklapa ni ne reže`, [...new Set(l)].slice(0, 6).join('; ')); };
  /** Napravi `sto` i gleda svaku sličicu: nitko ne skoči, ne iskoči i ne nestane odjednom. */
  const glatko = async (ime, sto, { ms = 1100 } = {}) => {
    if (typeof sto === 'string') await donesi(sto);
    await p.evaluate(() => window.__p.snimaj());
    await (typeof sto === 'string' ? tap(sto) : sto());
    await wait(ms);
    const f = await p.evaluate(() => window.__p.stani());
    const mane = [];
    const mjere = [];
    const skok = (pts) => { let s = 0; for (let i = 1; i < pts.length; i++) s = Math.max(s, (Math.abs(pts[i].v - pts[i - 1].v) * 17) / Math.max(17, pts[i].t - pts[i - 1].t)); return s; };
    const put = (pts) => pts.length ? Math.max(...pts.map((x) => x.v)) - Math.min(...pts.map((x) => x.v)) : 0;
    const Dh = put(f.map((x) => ({ v: x.h })));
    for (const k of new Set(f.flatMap((x) => Object.keys(x.y)))) {
      const sve = f.map((x) => ({ t: x.t, q: x.y[k] }));
      for (const [os, i] of [['x', 0], ['y', 1]]) {
        const pts = sve.filter((x) => x.q && x.q[2] > 0.08 && x.q[3] > 3).map((x) => ({ t: x.t, v: x.q[i] }));
        // (redak koji se premjesti dok je ugašen nije skočio: gledaju se susjedne sličice u kojima se vidi)
        const D = put(pts), s = Math.max(0, ...pts.slice(1).map((x, k) => (x.t - pts[k].t < 60 || f.filter((y) => y.t > pts[k].t && y.t < x.t).length === 0 ? skok([pts[k], x]) : 0)));
        // (na velikom putu je i korak veći; skok je kad ga velik dio prijeđe u jednoj sličici)
        // (Što izađe iz zaslona prijeđe samo dio puta: mjeri se prema cijelom.)
        if (s > Math.max(30, 0.2 * Math.max(D, Dh))) mane.push(`${k} skoči ${s.toFixed(0)} od ${D.toFixed(0)} px (${os})`);
        if (D > 2) mjere.push(`${k} ${os} ${D.toFixed(0)}/${s.toFixed(0)}`);
      }
      // pojavi li se ili nestane odjednom
      // (broji se samo dok se od toga nešto i vidi)
      const o = sve.map((x) => ({ t: x.t, v: x.q ? x.q[2] : 0, vidi: !!x.q && x.q[3] > 3 }));
      const so = Math.max(0, ...o.slice(1).map((x, i) => ((x.v > o[i].v ? x : o[i]).vidi ? skok([o[i], x]) : 0)));
      if (so > 0.4) mane.push(`${k} iskoči (${so.toFixed(2)} u sličici)`);
    }
    const h = skok(f.map((x) => ({ t: x.t, v: x.h })));
    if (h > Math.max(30, 0.2 * Dh)) mane.push(`visina skoči ${h.toFixed(0)} od ${Dh.toFixed(0)} px`);
    const ds = put(f.map((x) => ({ v: x.sc })));
    reci(!mane.length, ime + ': glatko', `${[...new Set(mane)].slice(0, 5).join('; ')}${process.env.SVE ? ` [${f.length} sličica, visina ${Dh.toFixed(0)}/${h.toFixed(0)}, odlistano ${ds.toFixed(0)}; ${mjere.join(', ')}]` : ''}`);
    return f;
  };
  const kartica = async (ime) => { await tap(`[data-savjet="kartica-${ime}"]`); await wait(1000); };
  await kreni();
  await p.evaluate(([s, puna]) => { window.__p.A.setState({ hints: false, tiltPref: false, traziPlain: !puna, outline: 'white' }); window.__p.st().setTextScale(s); }, [SLOVA, PUNA]);
  await wait(500);

  if (DIO === '1') {
    await kartica('podrum');
    await dovedi('[data-savjet="planirano"]', 0.3);
    reci(await p.evaluate(() => /0 vina/.test(window.__p.dijelovi().glava.textContent) && /Traži/.test(window.__p.dijelovi().sadrzaj.textContent)), 'prazan odjeljak kaže što dodirnuti');
    await uredno('prazan odjeljak');
    await slikaj('prazno');
    await kartica('trazi');
    const vina = await p.evaluate(() => [...document.querySelectorAll('[data-savjet="vino"]')].filter(window.__p.vidi).length);
    reci(vina > 0, 'Traži pokazuje vina');
    // prva tri vina iz popisa: izgled retka u Traži
    const uTrazi = await p.evaluate(() => { const prvi = [...document.querySelectorAll('[data-savjet="vino"]')].find(window.__p.vidi); const popis = prvi.closest('[data-sloj]').parentElement; return [...popis.children].filter((x) => x.dataset.sloj).slice(0, 3).map((x) => { const r = x.querySelector('[role=button], [role=link]').closest('[data-sloj]'); return window.__p.redak(r); }); });
    const ime = uTrazi.map((x) => x.out.find((o) => !/^\d|PRIMJER/.test(o[0]))[0]);
    const spremi = async (k, kako) => {
      await dovedi(`[data-sloj]::${ime[k]}`, 0.35);
      await wait(250);
      await tap(`[data-sloj]::${ime[k]}`);
      await wait(1300);
      const prije = await p.evaluate(() => window.__p.gumb('[data-savjet="plan"] [role=button]'));
      reci(!!prije && !prije[0], `${ime[k]}: gumb ne svijetli dok vino nije spremljeno`, JSON.stringify(prije));
      await tap('[data-savjet="plan"] [role=button]');
      await wait(550);
      await uredno(`prozor za ${ime[k]}`);
      await slikaj('prozor');
      await kako();
      await wait(900);
      const poslije = await p.evaluate(() => window.__p.gumb('[data-savjet="plan"] [role=button]'));
      reci(!!poslije && poslije[0] && Math.abs(poslije[1] - prije[1]) < 0.6 && Math.abs(poslije[2] - prije[2]) < 0.6, `${ime[k]}: gumb svijetli, jednako je širok i ostao je na mjestu`, JSON.stringify([prije, poslije]));
      await tap('[data-savjet="natrag"]');
      await wait(900);
    };
    await spremi(0, async () => { await tap('textarea'); await p.keyboard.type('  Bijelo ', { delay: 15 }); await p.keyboard.press('Enter'); });
    reci(await p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle === 'none'), 'nakon upisa oko gumba nema okvira fokusa');
    await jest('nova potkategorija iz prozora', { vina: [[ime[0], 'Bijelo']], grupe: ['Bijelo'], otvoreno: 'Bijelo' });
    await spremi(1, async () => { await tap('[role=button]::=Bijelo'); await wait(250); await tap('[role=button]::=Spremi'); });
    await jest('postojeća potkategorija dodirom', { vina: [[ime[1], 'Bijelo'], [ime[0], 'Bijelo']], grupe: ['Bijelo'] });
    await spremi(2, async () => { await tap('[role=button]::=Spremi'); });
    await jest('vino bez potkategorije', { vina: [[ime[2], null], [ime[1], 'Bijelo'], [ime[0], 'Bijelo']], otvoreno: 'sve' });
    // dolazak: sve je već složeno i ništa se ne miče u odnosu na stranicu
    const f = await (async () => { await p.evaluate(() => window.__p.snimaj()); await tap('[data-savjet="kartica-podrum"]'); await wait(1500); return p.evaluate(() => window.__p.stani()); })();
    const visine = f.map((x) => x.h);
    reci(Math.max(...visine) - Math.min(...visine) < 1 && visine[0] > 100, 'dolazak u Podrum: vina su već tamo', `visina ${Math.min(...visine)}–${Math.max(...visine)}`);
    await dovedi('[data-savjet="planirano"]', 0.02);
    await wait(500);
    await uredno('sva vina');
    await slikaj('sve');
    const uPodrumu = await p.evaluate((n) => { const l = [...window.__p.dijelovi().sadrzaj.querySelectorAll('[data-sloj]')]; return n.map((x) => window.__p.redak(l.find((e) => e.textContent.includes(x)))); }, ime);
    // (visina zadnjeg retka u popisu je veća; cijena prijeđe u novi redak samo ako uz križić ne stane; sve ostalo mora biti isto)
    uTrazi.forEach((a, i) => { const c = uPodrumu[i]; const razlika = a.sirina !== c.sirina ? `širina ${a.sirina} / ${c.sirina}` : [...a.out, ...a.s].map((x, k) => [x, [...c.out, ...c.s][k]]).filter(([x, y]) => !y || x[0] !== y[0] || (x.slice(1).some((v, j) => Math.abs(v - y[j + 1]) > 1) && !(/€/.test(x[0]) && x[1] + x[3] > a.sirina - 34))).map(([x, y]) => `${x} / ${y}`)[0]; reci(!razlika, `${ime[i]} izgleda isto kao u Traži`, String(razlika || '')); });
    await glatko('dodir na „Bijelo”', '[role=button]::Bijelo · 2');
    await jest('otvoreno je „Bijelo”', { otvoreno: 'Bijelo' });
    await uredno('potkategorija');
    await slikaj('bijelo');
    await glatko('dodir na „Sve”', '[role=button]::Sve · 3');
    await glatko('drugi dodir na „Sve” zatvara', '[role=button]::Sve · 3');
    await jest('zatvoreno', { otvoreno: null });
    await glatko('otvaranje iz zatvorenog', '[role=button]::Bijelo · 2');
    // stranica vina i natrag: isto mjesto, isto otvoreno
    await donesi(`[data-dio] [data-sloj]::${ime[0]}`);
    const prije = await p.evaluate(() => window.__p.lista(window.__p.dijelovi().glava).scrollTop);
    await tap(`[data-dio] [data-sloj]::${ime[0]}`);
    await wait(1400);
    reci(await p.evaluate(() => /\/vino\//.test(location.pathname)), 'dodir na vino otvara njegovu stranicu');
    await tap('[data-savjet="natrag"]');
    await wait(1100);
    const poslije = await p.evaluate(() => [window.__p.lista(window.__p.dijelovi().glava).scrollTop, !!window.__p.nadi('[data-savjet="planirano"]')]);
    reci(poslije[1] && Math.abs(poslije[0] - prije) < 1, 'natrag vraća na isto mjesto u Podrumu', `${prije} → ${poslije[0]}`);
    await jest('i dalje je otvoreno', { otvoreno: 'Bijelo' });
    await kreni();
    await jest('nakon ponovnog pokretanja vina i potkategorije su tu, a ništa nije rastvoreno', { vina: [[ime[2], null], [ime[1], 'Bijelo'], [ime[0], 'Bijelo']], grupe: ['Bijelo'], otvoreno: null });
  } else {
    // dvije potkategorije i nekoliko vina, kao da su već spremljena
    await p.evaluate(() => { const s = window.__p.st(); const D = window.__bat.DEMO_WINES; const g = s.addPlanGroup('Bijelo'), c = s.addPlanGroup('Crno'); s.planWine(D[0], g); s.planWine(D[1], g); s.planWine(D[2], g); s.planWine(D[4], c); s.planWine(D[5], null); s.setPlanOpen(g); });
    const [d0, d1, d2, d4, d5] = await p.evaluate(() => [0, 1, 2, 4, 5].map((i) => window.__bat.DEMO_WINES[i].name));
    await wait(400);
    await kartica('podrum');
    await dovedi('[data-savjet="planirano"]', 0.02);
    await wait(400);
    const prozor = async (sel, ime) => { await tap(sel); await wait(650); await uredno(ime); await slikaj('prozor'); };
    await prozor('[role=button]::+ Nova potkategorija', 'prozor nove potkategorije');
    await tap('textarea');
    await p.keyboard.type('bijelo', { delay: 15 });
    await wait(450);
    reci(await p.evaluate(() => { const g = window.__p.nadi('[role=button]::=Spremi'); return !!window.__p.nadi('div::=Takva potkategorija već postoji.') && g.getAttribute('aria-disabled') === 'true'; }), 'zauzet naziv se ne može spremiti i piše zašto');
    await uredno('zauzet naziv');
    await slikaj('zauzeto');
    await p.keyboard.press('Enter');
    await wait(200);
    await jest('ni Enterom', { grupe: ['Bijelo', 'Crno'] });
    for (let i = 0; i < 6; i++) await p.keyboard.press('Backspace');
    await p.keyboard.type('Za poklon', { delay: 15 });
    await glatko('nova potkategorija', () => p.keyboard.press('Enter'), { ms: 1300 });
    await jest('nova je otvorena', { grupe: ['Bijelo', 'Crno', 'Za poklon'], otvoreno: 'Za poklon' });
    await uredno('prazna potkategorija');
    await slikaj('nova-prazna');
    await glatko('natrag na „Bijelo”', '[role=button]::Bijelo · 3');
    await prozor('[role=button]::Uredi potkategoriju: Bijelo', 'prozor potkategorije');
    await tap('textarea');
    await p.keyboard.press('Control+A');
    await p.keyboard.type('Bijela vina za ljetne večere na moru', { delay: 10 });
    await wait(300);
    await uredno('dug naziv u prozoru');
    await tap('[role=button]::=Spremi');
    await wait(900);
    await jest('preimenovano (najviše 30 znakova)', { grupe: [DUG, 'Crno', 'Za poklon'], otvoreno: DUG });
    await uredno('dug naziv');
    await slikaj('dug-naziv');
    // križić uz vino: srednje, pa uz otvoreno „Sve” jedino u potkategoriji
    await glatko(`križić uz ${d1}`, `[role=button]::=Makni: ${d1}`, { ms: 1400 });
    await jest('maknuto je baš to vino', { vina: [[d5, null], [d4, 'Crno'], [d2, DUG], [d0, DUG]] });
    await glatko('dodir na „Sve”', '[role=button]::Sve · 4');
    await dovedi(`[role=button]::=Makni: ${d4}`, 0.5);
    await wait(300);
    await glatko(`križić uz ${d4}, jedino u potkategoriji`, `[role=button]::=Makni: ${d4}`, { ms: 1400 });
    await jest('potkategorija ostaje', { grupe: [DUG, 'Crno', 'Za poklon'] });
    // brisanje potkategorije dok su otvorena sva vina
    await dovedi('[role=button]::Uredi potkategoriju: Bijela', 0.3);
    await wait(300);
    await prozor('[role=button]::Uredi potkategoriju: Bijela', 'prozor pune potkategorije');
    await glatko('brisanje potkategorije uz otvoreno „Sve”', '[role=button]::=Obriši potkategoriju', { ms: 1900 });
    await jest('vina su ostala', { vina: [[d5, null], [d2, null], [d0, null]], grupe: ['Crno', 'Za poklon'], otvoreno: 'sve' });
    await uredno('nakon brisanja');
    await slikaj('nakon-brisanja');
    // brisanje otvorene prazne potkategorije
    await dovedi('[data-savjet="planirano"]', 0.05);
    await glatko('dodir na praznu', '[role=button]::Crno · 0');
    await tap('[role=button]::Uredi potkategoriju: Crno');
    await wait(650);
    await glatko('brisanje otvorene potkategorije', '[role=button]::=Obriši potkategoriju', { ms: 1900 });
    await jest('zatvorena je i maknuta', { grupe: ['Za poklon'], otvoreno: null });
    // zadnje vino: gumb „Sve” ode s njim
    await p.evaluate(() => { const s = window.__p.st(); s.unplanWine(window.__bat.DEMO_WINES[2].id); s.unplanWine(window.__bat.DEMO_WINES[0].id); s.setPlanOpen('sve'); });
    await wait(1100);
    await glatko(`križić uz zadnje vino (${d5})`, `[role=button]::=Makni: ${d5}`, { ms: 1500 });
    await jest('nema više vina', { vina: [], grupe: ['Za poklon'] });
    // najdulji nazivi, i bez razmaka
    await p.evaluate(() => { const s = window.__p.st(); s.deletePlanGroup(s.planGroups[0].id); const g = s.addPlanGroup('Najvrhunskijihvinogradarskihvina'); s.addPlanGroup('WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW'); s.planWine(window.__bat.DEMO_WINES[7], g); });
    await wait(1100);
    await uredno('riječ od 30 slova');
    await slikaj('najdulji-naziv');
    await p.evaluate(() => { const s = window.__p.st(); s.setPlanOpen(s.planGroups[1].id); });
    await wait(1100);
    await uredno('najširi naziv');
    await slikaj('najsiri-naziv');
  }
  await b.close();
  console.log(lose ? `\nNE VALJA: ${lose}` : '\nSVE U REDU');
  process.exit(lose ? 1 : 0);
})().catch((e) => { console.log('PAD', e.message); process.exit(1); });
