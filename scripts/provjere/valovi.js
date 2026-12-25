// Valovi u obrubu neodabranih elemenata (`src/components/rub.tsx`): na svakom zaslonu provjeri da je val točno uz crtu
// svojeg gumba (ne odvaja se od nje i ne strši), da ga odabrani gumbi nemaju, da nigdje nije odrezan, da zamućeni rub niza
// pokriva cijeli niz, da crteži nisu veći od zaslona i da se zbog njih ništa ne pomakne. Uz to ispiše gumbe s crtom koji nemaju val – to nije greška samo po sebi, nego popis za oko.
// Snima se s pravim omjerom piksela (3): Playwrightov `deviceScaleFactor` crte zaokružuje drukčije nego mobitel.
// Izlaz s kodom 1 ako nešto ne valja.
// Pokretanje (STRESS gradnja poslužena na /batonnage/):
//   NODE_PATH=$(npm root -g) node scripts/provjere/valovi.js <port> <mapa za slike | -> <1 = analiza | 2 = Traži, Podrum, postavke | 3 = Akademija, kviz, vino> [širina] [slova %] [crni] [puna]
const { chromium } = require('playwright');
const fs = require('fs');
const [, , PORT = '8783', DIR = '-', PART = '1', WIDTH = '390', LETTERS = '10'] = process.argv;
const BASE = `http://localhost:${PORT}/batonnage`;
const has = (x) => process.argv.includes(x);

const IN_PAGE = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && !e.closest('[inert]') && getComputedStyle(e).visibility !== 'hidden'; };
  // udaljenost točke od vanjskog ruba zaobljenog pravokutnika (− unutra, + vani)
  const dist = (x, y, b) => {
    const r = Math.min(b.r, b.w / 2, b.h / 2);
    const qx = Math.abs(x - b.x - b.w / 2) - b.w / 2 + r;
    const qy = Math.abs(y - b.y - b.h / 2) - b.h / 2 + r;
    return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
  };
  const name = (e) => (e.getAttribute('aria-label') || e.innerText || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 26);
  const chosen = (e) => ['aria-pressed', 'aria-selected', 'aria-checked'].some((a) => e.getAttribute(a) === 'true');
  window.__valovi = () => {
    const out = { crteza: 0, valova: 0, najveci: 0, ukupno: 0, odstupa: [], naOdabranom: [], odrezano: [], bez: [] };
    const marked = new Set();
    for (const svg of document.querySelectorAll('svg[data-rub]')) {
      if (svg.closest('[inert]')) continue;
      const at = svg.getBoundingClientRect();
      if (!at.width) continue;
      out.crteza++;
      out.najveci = Math.max(out.najveci, Math.round(at.height));
      out.ukupno += (at.width * at.height) / (innerWidth * innerHeight);
      const near = [...svg.parentElement.children].filter((c) => c !== svg && c instanceof HTMLElement).map((el) => {
        const b = el.getBoundingClientRect(); const cs = getComputedStyle(el);
        return { el, x: b.x, y: b.y, w: b.width, h: b.height, r: parseFloat(cs.borderTopLeftRadius) || 0, bw: parseFloat(cs.borderTopWidth) || 0 };
      }).filter((b) => b.bw > 0);
      // nitko ne smije stajati točno uz rub koji reže (niz ili popis koji se lista, okvir): tamo bi val bio odrezan
      for (let a = svg.parentElement; a && a !== document.body; a = a.parentElement) {
        const cs = getComputedStyle(a);
        if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
        const o = a.getBoundingClientRect();
        const x = o.left + a.clientLeft - a.scrollLeft;
        const y = o.top + a.clientTop - a.scrollTop;
        for (const b of near) {
          const room = [b.x - x, x + a.scrollWidth - b.x - b.w, b.y - y, y + a.scrollHeight - b.y - b.h];
          const k = room.findIndex((q) => q > -0.5 && q < 0.9);
          if (k >= 0) out.odrezano.push(`${name(b.el)} ${['lijevo', 'desno', 'gore', 'dolje'][k]}`);
        }
      }
      for (const path of svg.children) {
        for (const d of (path.getAttribute('d') || '').split(/(?=M)/)) {
          if (!d) continue;
          out.valova++;
          const v = (d.match(/-?[\d.]+/g) || []).map(Number);
          for (let k = 0; k + 1 < v.length; k += 2) {
            let best = null;
            for (const b of near) { const q = dist(at.x + v[k], at.y + v[k + 1], b); if (!best || Math.abs(q) < Math.abs(best.q)) best = { q, b }; }
            if (!best) { out.odstupa.push('val bez gumba'); break; }
            marked.add(best.b.el);
            // val ide od crte prema van: najviše 0,85 px, uz zaokruženje na piksel zaslona s obje strane
            if (best.q < -0.75 || best.q > 1.35) { out.odstupa.push(`${name(best.b.el)}: ${best.q.toFixed(2)} px`); break; }
          }
        }
      }
    }
    // zamućeni rub niza mora pokriti sve što se u nizu vidi (25. 12. je uz njega virila oštra traka od 2 px)
    for (const l of document.querySelectorAll('[data-edgeblur=l]')) {
      const row = [...l.parentElement.children].find((c) => /auto|scroll/.test(getComputedStyle(c).overflowX));
      const r = l.parentElement.querySelector('[data-edgeblur=r]');
      if (!row || !r || l.closest('[inert]')) continue;
      const a = row.getBoundingClientRect();
      if (a.width && (l.getBoundingClientRect().left > a.left + 0.1 || r.getBoundingClientRect().right < a.right - 0.1)) out.odrezano.push(`oštra traka uz zamućenje: ${name(row)}`);
    }
    out.odrezano = [...new Set(out.odrezano)];
    marked.forEach((e) => { if (chosen(e)) out.naOdabranom.push(name(e)); });
    for (const e of document.querySelectorAll('[role=button],[role=tab],[role=radio],[role=switch],[role=checkbox],[role=link],input,textarea,button')) {
      const cs = getComputedStyle(e);
      if (!vis(e) || marked.has(e) || chosen(e) || !(parseFloat(cs.borderTopWidth) >= 1) || cs.borderTopStyle === 'none' || /, 0\)$|transparent/.test(cs.borderTopColor)) continue;
      out.bez.push(name(e));
    }
    out.ukupno = +out.ukupno.toFixed(2);
    out.bez = [...new Set(out.bez)];
    return out;
  };
  // raspored: gdje je svaki gumb (za usporedbu bez valova)
  // i dokle se svaki niz i stranica daju odlistati
  // [visina ukrasnog slova na ovoj stranici, koliko je stranica odlistana]
  window.__slovo = () => {
    const here = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.left > -1 && r.right < innerWidth + 1 && !e.closest('[inert]') && getComputedStyle(e).visibility !== 'hidden'; };
    const a = [...document.querySelectorAll('[data-textbox]')].filter((e) => here(e) && e.querySelector('svg'));
    const page = [...document.querySelectorAll('div')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4 && e.clientHeight > 300 && here(e));
    return [a.length ? Math.max(...a.map((e) => e.getBoundingClientRect().height)) : 0, page.length ? page[page.length - 1].scrollTop : 0];
  };
  window.__raspored = () => [
    ...[...document.querySelectorAll('[role=button],[role=tab],input,textarea')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return `${name(e)}|${r.x.toFixed(2)}|${r.y.toFixed(2)}|${r.width.toFixed(2)}|${r.height.toFixed(2)}`; }),
    ...[...document.querySelectorAll('div')].filter((e) => vis(e) && /auto|scroll/.test(getComputedStyle(e).overflowX + getComputedStyle(e).overflowY)).map((e, k) => `listanje ${k}|${e.scrollWidth - e.clientWidth}|${e.scrollHeight - e.clientHeight}|${e.clientWidth}|${e.clientHeight}`),
  ];
};

(async () => {
  const b = await chromium.launch({ args: ['--force-device-scale-factor=3', `--window-size=${WIDTH},844`] });
  let bad = 0;
  // raspored po zaslonima, s valovima i bez njih (obje inačice idu istodobno, istim koracima)
  const plain = {};
  const slova = { bez: {} };
  const now = {};
  const run = async (bez) => {
    const c = await b.newContext({ viewport: null, hasTouch: true });
    const p = await c.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    // (izravna adresa stranice na GitHub Pagesu dođe kroz 404.html, pa to nije greška)
    p.on('console', (m) => m.type() === 'error' && !/status of 404/.test(m.text()) && errs.push(m.text().slice(0, 160)));
    p.on('response', (r) => r.status() >= 400 && r.request().resourceType() !== 'document' && errs.push(`${r.status()} ${r.url().slice(-60)}`));
    await p.addInitScript((q) => {
      const ok = () => Promise.resolve('granted');
      window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok;
      window.__savjeti = { only: 'nema' }; window.__bezVala = q;
    }, bez);
    await p.addInitScript(IN_PAGE);
    const wait = (t) => p.waitForTimeout(t);
    const go = async (path) => {
      await p.goto(BASE + path); await wait(6200);
      await p.evaluate(([k, crni, puna]) => window.__bat.useApp.setState({ hints: false, podrumShape: 'label', textScale: k, outline: crni ? 'black' : 'white', traziPlain: !puna }), [+LETTERS, has('crni'), has('puna')]);
      await wait(500);
    };
    const tap = async (re, last) => {
      const l = p.getByRole('button', { name: re }).or(p.getByRole('tab', { name: re }));
      const n = await l.count();
      for (let k = 0; k < n; k++) {
        const e = l.nth(last ? n - 1 - k : k); const r = await e.boundingBox().catch(() => null);
        if (!r || r.x < -5 || r.x > +WIDTH - 5 || (await e.evaluate((x) => !!x.closest('[inert]') || getComputedStyle(x).visibility === 'hidden'))) continue;
        await e.evaluate((x) => x.click()); return true;
      }
      if (!bez) { console.log(`  (nema gumba ${re})`); bad++; }
      return false;
    };
    const scroll = (y) => p.evaluate((y) => { const s = [...document.querySelectorAll('div')].filter((d) => /auto|scroll/.test(getComputedStyle(d).overflowY) && d.scrollHeight > d.clientHeight + 4 && d.clientHeight > 300 && !d.closest('[inert]') && d.getBoundingClientRect().left > -5 && d.getBoundingClientRect().left < 20 && d.offsetParent).pop(); if (s) s.scrollTop = y; }, y);
    const look = async (ime, ms = 3200) => {
      await wait(ms);
      (bez ? plain : now)[ime] = await p.evaluate(() => window.__raspored());
      (bez ? slova.bez : slova)[ime] = await p.evaluate(() => window.__slovo());
      if (bez) return;
      const v = await p.evaluate(() => window.__valovi());
      if (DIR !== '-') await p.screenshot({ path: `${DIR}/${ime}.png`, scale: 'device' });
      const wrong = v.odstupa.length || v.naOdabranom.length || v.odrezano.length || v.najveci > 1100 || v.ukupno > 4;
      if (wrong) bad++;
      console.log(`${wrong ? '✗' : '✓'} ${ime.padEnd(22)} crteža ${String(v.crteza).padStart(2)}, valova ${String(v.valova).padStart(3)}, najviši ${String(v.najveci).padStart(4)} px, zajedno ${v.ukupno} zaslona${v.bez.length ? ` | bez vala: ${v.bez.join(' · ')}` : ''}`);
      if (v.odstupa.length) console.log(`   odstupa: ${v.odstupa.slice(0, 6).join(', ')}`);
      if (v.odrezano.length) console.log(`   odrezano: ${v.odrezano.slice(0, 8).join(', ')}`);
      if (v.naOdabranom.length) console.log(`   val na odabranom: ${v.naOdabranom.join(', ')}`);
    };
    if (PART === '1') {
      await go('/');
      await look('analiza');
      await tap(/^Nova analiza$/); await wait(1500);
      for (const [level, ime] of [[/Početnik/, 'pocetnik'], [/Amater/, 'amater'], [/Profesionalac/, 'profesionalac']]) {
        await tap(level); await wait(900);
        await scroll(0); await look(`nova-${ime}-vrh`);
        await scroll(560); await look(`nova-${ime}-dolje`);
      }
    } else if (PART === '2') {
      await go('/trazi');
      await look('trazi');
      for (const [re, ime] of [[/^Sorta/, 'sorta'], [/^Cijena/, 'cijena']]) { await tap(re); await look(`trazi-${ime}`); await tap(re); await wait(500); }
      // (oblik gumba u Podrumu inače je svaki put drugi)
      await go('/podrum');
      await look('podrum');
      await tap(/^Postavke$/); await wait(2600);
      await look('postavke-1'); await scroll(620); await look('postavke-2'); await scroll(1300); await look('postavke-3'); await scroll(4000); await look('postavke-4');
    } else {
      await go('/skola');
      await look('akademija'); await scroll(700); await look('akademija-dolje');
      await go('/kviz');
      await look('kviz');
      const id = await p.evaluate(() => window.__bat.DEMO_WINES[0].id);
      await go('/vino/' + id);
      await look('vino'); await scroll(500); await look('vino-dolje');
    }
    if (errs.length) { bad++; console.log(`✗ greške (${bez ? 'bez' : 's'} valovima): ${errs.slice(0, 3).join(' | ')}`); }
    await c.close();
  };
  if (DIR !== '-') fs.mkdirSync(DIR, { recursive: true });
  await Promise.all([run(true), run(false)]);
  // raspored s valovima i bez njih: isti gumbi na istom mjestu, i svaki se niz da odlistati jednako daleko
  const byName = (list) => { const n = {}; return new Map(list.map((x) => { const [a, ...v] = x.split('|'); n[a] = (n[a] || 0) + 1; return [`${a} (${n[a]})`, v.map(Number)]; })); };
  for (const ime of Object.keys(now)) {
    const was = byName(plain[ime]);
    const is = byName(now[ime]);
    // (ukrasno slovo naslova kategorije svaki je put drugo: sve ispod njega niže je točno za razliku visine slova, a dok je
    // stranica na dnu pomaknuta je i za razliku listanja)
    const letter = slova[ime][0] - slova.bez[ime][0];
    const rolled = slova[ime][1] - slova.bez[ime][1];
    // (dolistana stranica stoji na cijelom pikselu zaslona, pa se uz drukčije slovo mjesta razlikuju i za to zaokruženje)
    const near = Math.abs(letter) > 0.01 && slova[ime][1] ? 0.5 : 0.06;
    const moved = [...is].filter(([k, v]) => {
      const w = was.get(k);
      if (!w) return Math.abs(letter) < 0.06;
      if (k.startsWith('listanje')) return [0, 2, 3].some((q) => Math.abs(v[q] - w[q]) > 0.06) || ![0, letter].some((d) => Math.abs(v[1] - w[1] - d) <= 1.01);
      return [0, 2, 3].some((q) => Math.abs(v[q] - w[q]) > 0.06) || ![0, letter, -rolled, letter - rolled].some((d) => Math.abs(v[1] - w[1] - d) <= near);
    });
    if (moved.length) { bad++; console.log(`✗ ${ime}: zbog valova pomaknuto ${moved.length} – ${moved.slice(0, 3).map(([k, v]) => `${k}: ${v.join(' · ')} umjesto ${(was.get(k) || ['nema']).join(' · ')}`).join('; ')} (slovo ${letter.toFixed(2)}, listanje ${slova[ime][1].toFixed(2)} prema ${slova.bez[ime][1].toFixed(2)})`); }
  }
  console.log(bad ? `NE VALJA (${bad})` : 'U REDU');
  await b.close();
  process.exit(bad ? 1 : 0);
})();
