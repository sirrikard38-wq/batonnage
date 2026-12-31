// Dimljeno staklo u analizi (`src/components/Smoke.tsx`; vlasnik, 31. 12. 2026.: neodabrano je dimljeno staklo čiji se obrub
// jako sporo giba kao tekućina, odabrano je tekućina u boji vina, a slova su bijela). Na sve četiri kategorije provjeri:
//  – ima li svaki neodabrani element svoj obrub od prve sličice u kojoj se vidi (ništa ne smije iskočiti);
//  – dira li obrub slova u elementu ili susjedni element (prati ga dok se giba) i ostaje li uz rub svojeg elementa;
//  – nema li odabrani element stakla i jesu li slova bijela, a na odabranom i čitljiva (boja ispune, omjer);
//  – koliko se brzo crta giba: najviše koliko i obrub lokvice u „Nastavi analizu”.
// Izlaz s kodom 1 ako nešto ne valja.
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/staklo.js <port> [širina] [slova %] [boja vina] [puna] [crni]   (~35 s)
const { chromium } = require('playwright');
const [, , PORT = '8783', W = '390', SLOVA = '10', BOJA = 'slamnatozuta'] = process.argv;
const has = (x) => process.argv.includes(x);
const VRSTA = { zelenkastozuta: 'bijelo', slamnatozuta: 'bijelo', zlatnozuta: 'bijelo', jantarnozuta: 'desertno', svijetloruzicasta: 'rose', losos: 'rose', kozica_luka: 'rose', tresnja: 'rose' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const say = (ok, name, more = '') => {
  if (!ok) bad++;
  console.log((ok ? 'OK     ' : 'GREŠKA ') + name + (more ? ' | ' + more : ''));
};

const IN_PAGE = () => {
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && !e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true }); };
  const name = (e) => (e.getAttribute('aria-label') || e.innerText || e.querySelector('textarea,input')?.placeholder || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 28);
  /** Točke obrisa na zaslonu (na krivulji: krajevi svakog zavoja). */
  const outline = (svg) => {
    const d = svg.querySelector('path').getAttribute('d') || '';
    const r = svg.getBoundingClientRect();
    return [...d.matchAll(/Q\S+ \S+ (\S+) ([^QZ]+)/g)].map((m) => [r.x + +m[1], r.y + +m[2]]);
  };
  const inside = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const seg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
  const gap = (x, y, p) => { let m = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) m = Math.min(m, seg(x, y, p[i], p[j])); return m * (inside(x, y, p) ? 1 : -1); };
  /** Okviri slova u elementu (bez praznog mjesta iznad i ispod slova). */
  const letters = (host) => {
    const out = []; const w = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      if (!w.currentNode.data.trim()) continue;
      const g = document.createRange(); g.selectNodeContents(w.currentNode);
      for (const r of g.getClientRects()) if (r.width > 1) out.push([r.left, r.top + r.height * 0.24, r.right, r.bottom - r.height * 0.2]);
    }
    return out;
  };
  const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  window.__staklo = () => {
    const out = { ukupno: 0, bez: [], uz: 1e9, uzTko: '', rub: 0, rubTko: '', susjed: 1e9, susjedTko: '', odabrano: 0, odabranoLose: [], slova: [], omjer: 9, crte: {} };
    const all = [];
    for (const svg of document.querySelectorAll('svg[data-k]')) {
      const host = svg.parentElement;
      if (!seen(host)) continue;
      const o = +getComputedStyle(svg).opacity; const b = host.getBoundingClientRect(); const p = outline(svg);
      out.ukupno++;
      if (o > 0.02 && p.length < 12) { out.bez.push(name(host)); continue; }
      const txt = [...host.querySelectorAll('[dir=auto]')].find((e) => e.textContent.trim());
      const col = txt && getComputedStyle(txt).color.match(/[\d.]+/g).slice(0, 3).map(Number);
      const danger = col && col[0] === 224 && col[1] === 122;
      if (col && !danger && col.some((v) => v < 254)) out.slova.push(name(host) + ' ' + col.join(','));
      const chosen = o < 0.02;
      if (chosen) {
        out.odabrano++;
        const f = [...host.querySelectorAll('svg path')].filter((e) => !svg.contains(e)).map((e) => getComputedStyle(e).fill.match(/[\d.]+/g)).find((v) => v && (v.length < 4 || +v[3] > 0.9));
        if (!f) out.odabranoLose.push(name(host) + ' bez tekućine');
        else out.omjer = Math.min(out.omjer, 1.05 / (lum(f.slice(0, 3).map(Number)) + 0.05));
        continue;
      }
      if (o < 0.98) continue;
      out.crte[svg.dataset.k] = p.map((q) => [q[0] - b.x, q[1] - b.y]);
      for (const [x, y] of p) {
        const far = Math.max(b.left - x, x - b.right, b.top - y, y - b.bottom);
        if (far > out.rub) { out.rub = far; out.rubTko = name(host); }
      }
      const sign = host.innerText?.trim().length === 1;
      for (const [l, t, r, bt] of letters(host)) for (const [x, y] of sign ? [[l, (t + bt) / 2], [r, (t + bt) / 2]] : [[l, t], [r, t], [l, bt], [r, bt], [(l + r) / 2, t], [(l + r) / 2, bt]]) {
        const g = gap(x, y, p); if (g < out.uz) { out.uz = g; out.uzTko = name(host); }
      }
      all.push({ host, b, p });
    }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const A = all[i], B = all[j];
      if (A.host.contains(B.host) || B.host.contains(A.host)) continue;
      if (A.b.left - 9 > B.b.right || B.b.left - 9 > A.b.right || A.b.top - 9 > B.b.bottom || B.b.top - 9 > A.b.bottom) continue;
      for (const [x, y] of A.p) { const g = -gap(x, y, B.p); if (g < out.susjed) { out.susjed = g; out.susjedTko = name(A.host) + ' / ' + name(B.host); } }
    }
    return out;
  };
  // prve sličice: prati svaki novi element od trenutka kad se pojavi na zaslonu
  window.__prve = () => {
    const known = new Set(); const late = [];
    window.__kasno = late;
    // (ovdje se gleda prije iscrtavanja: novi element provjeri se sličicu kasnije, kad je njegova prva sličica već na zaslonu)
    let fresh = [];
    const step = () => {
      for (const svg of fresh) if (svg.isConnected && !(svg.querySelector('path').getAttribute('d') || '').length) late.push(name(svg.parentElement));
      fresh = [];
      for (const svg of document.querySelectorAll('svg[data-k]')) {
        if (known.has(svg)) continue;
        if (!svg.parentElement.getBoundingClientRect().width) continue;
        known.add(svg);
        fresh.push(svg);
      }
      window.__prati = requestAnimationFrame(step);
    };
    step();
  };
};

(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: +W, height: 844 }, hasTouch: true, isMobile: true, locale: 'hr-HR' })).newPage();
  p.on('pageerror', (e) => say(false, 'greška na stranici', e.message.slice(0, 200)));
  await p.addInitScript(() => { sessionStorage.setItem('bt-skip-intro', '1'); window.__savjeti = { only: 'nema' }; });
  await p.addInitScript(IN_PAGE);
  await p.goto(`http://localhost:${PORT}/batonnage/`);
  await p.waitForFunction(() => window.__bat && window.__bat.useApp.persist.hasHydrated(), null, { timeout: 20000 });
  await wait(2200);
  await p.evaluate(([slova, puna, crni]) => window.__bat.useApp.setState({ hints: false, tiltPref: false, textScale: +slova, traziPlain: !puna, outline: crni ? 'black' : 'white' }), [SLOVA, has('puna'), has('crni')]);
  // brzina obruba lokvice, za usporedbu (px u sekundi, najbrža točka)
  await p.evaluate(() => { const s = window.__bat.useApp.getState(); s.startNewReview(null, 'Teran', false); window.__bat.useApp.getState().setDraft({ type: 'crno' }); });
  await wait(1800);
  const speed = (read) => p.evaluate(async (read) => {
    const get = new Function('return (' + read + ')()'); const t0 = performance.now(); let a = get(), ta = t0; let top = 0;
    while (performance.now() - t0 < 4500) { await new Promise((r) => setTimeout(r, 650)); const c = get(), tc = performance.now(); for (const k in a) if (c[k] && c[k].length === a[k].length) for (let i = 0; i < a[k].length; i++) top = Math.max(top, Math.hypot(c[k][i][0] - a[k][i][0], c[k][i][1] - a[k][i][1]) / ((tc - ta) / 1000)); a = c; ta = tc; }
    return top;
  }, read.toString());
  const puddle = await speed(() => {
    const s = [...document.querySelectorAll('[data-smeta] [data-wave] svg')].find((x) => x.getBoundingClientRect().width);
    if (!s) return {};
    const r = s.getBoundingClientRect(); return { l: [...s.querySelector('path').getAttribute('d').matchAll(/Q\S+ \S+ (\S+) ([^QZ]+)/g)].map((m) => [(+m[1] * r.width) / 100, (+m[2] * r.height) / 100]) };
  });
  await p.evaluate(() => window.__prve());
  await p.evaluate(([boja, vrsta]) => {
    const A = window.__bat.useApp; A.getState().startNewReview(null, 'Plavac Mali Dingač', true);
    A.getState().setDraft({ type: vrsta, level: 3, year: '2019', alcohol: '13,5', price: 'p2', info: { name: 'Plavac Mali Dingač', producer: 'Kuća Rt', sort: 'Plavac mali', region: 'Dalmacija', type: vrsta }, values: { boja: [boja], bistroca: ['bistro'], obojenost: ['srednje'], suze: ['spore_guste', 'brojne'] } });
  }, [BOJA, VRSTA[BOJA] || 'crno']);
  await wait(2600);
  let n = 0; const min = { uz: 1e9, uzTko: '', rub: 0, rubTko: '', susjed: 1e9, susjedTko: '', omjer: 9 }; const bez = new Set(), slova = new Set(), lose = new Set(); let odabrano = 0;
  const take = (o) => {
    n += o.ukupno; odabrano += o.odabrano; o.bez.forEach((x) => bez.add(x)); o.slova.forEach((x) => slova.add(x)); o.odabranoLose.forEach((x) => lose.add(x)); min.omjer = Math.min(min.omjer, o.omjer);
    if (o.uz < min.uz) { min.uz = o.uz; min.uzTko = o.uzTko; } if (o.rub > min.rub) { min.rub = o.rub; min.rubTko = o.rubTko; } if (o.susjed < min.susjed) { min.susjed = o.susjed; min.susjedTko = o.susjedTko; }
  };
  const scroller = () => { const e = [...document.querySelectorAll('svg[data-k]')].find((x) => { const r = x.parentElement.getBoundingClientRect(); return r.width && r.left >= 0 && r.left < innerWidth && !x.closest('[inert]'); }); let s = e.parentElement; while (s && !(/auto|scroll/.test(getComputedStyle(s).overflowY) && s.scrollHeight > s.clientHeight + 1)) s = s.parentElement; return s; };
  for (const cat of ['Vidno', 'Mirisno', 'Okusno', 'Zaključno']) {
    if (cat !== 'Vidno') {
      const c = await p.evaluate(async ([f, cat]) => {
        const s = new Function('return (' + f + ')()')(); s.scrollTop = 0; await new Promise((r) => setTimeout(r, 250));
        const e = [...document.querySelectorAll('[aria-label^="' + cat + '"]')].find((x) => x.checkVisibility() && !x.closest('[inert]') && x.getBoundingClientRect().width > 20); if (!e) return null;
        s.scrollTop += Math.max(0, e.getBoundingClientRect().bottom - innerHeight * 0.7); await new Promise((r) => setTimeout(r, 250));
        const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];
      }, [scroller.toString(), cat]);
      if (!c) { say(false, cat, 'nema gumba kategorije'); continue; }
      await p.touchscreen.tap(...c); await wait(1000);
    }
    const h = await p.evaluate((f) => { const s = new Function('return (' + f + ')()')(); return s ? s.scrollHeight - s.clientHeight : 0; }, scroller.toString());
    for (let y = 0; ; y += 560) {
      await p.evaluate(([f, y]) => { const s = new Function('return (' + f + ')()')(); if (s) s.scrollTop = y; }, [scroller.toString(), Math.min(y, h)]);
      await wait(260); take(await p.evaluate(() => window.__staklo())); await wait(520); take(await p.evaluate(() => window.__staklo()));
      if (y >= h) break;
    }
  }
  const fast = await speed(() => window.__staklo().crte);
  const late = await p.evaluate(() => { cancelAnimationFrame(window.__prati); return [...new Set(window.__kasno)]; });
  const f = (x) => (Math.round(x * 100) / 100).toString().replace('.', ',');
  const ime = `${W} px, slova ${SLOVA} %, ${BOJA}${has('puna') ? ', puna' : ''}${has('crni') ? ', crni obrub' : ''}: `;
  say(n > 60 && odabrano > 3, ime + 'pregledano', `${n} snimaka elemenata, ${odabrano} odabranih`);
  say(!bez.size && !late.length, ime + 'obrub je nacrtan od prve sličice', [...bez, ...late].slice(0, 6).join(' · '));
  say(min.uz > 2.5, ime + 'obrub ne dira slova', `najmanje ${f(min.uz)} px (${min.uzTko})`);
  say(min.rub < 2.2, ime + 'obrub ostaje uz element', `najviše ${f(min.rub)} px izvan (${min.rubTko})`);
  say(min.susjed > 1.2, ime + 'susjedni obrubi se ne diraju', `najmanje ${f(min.susjed)} px (${min.susjedTko})`);
  say(!slova.size, ime + 'slova su bijela', [...slova].slice(0, 6).join(' · '));
  say(!lose.size && min.omjer >= 1.9, ime + 'odabrano: tekućina i čitljiva bijela slova', `omjer ${f(min.omjer)} ${[...lose].slice(0, 5).join(' · ')}`);
  say(puddle > 0 && fast > 0.05 && fast <= puddle * 1.6 + 0.3, ime + 'giba se sporo kao lokvica', `staklo do ${f(fast)} px/s, lokvica do ${f(puddle)} px/s`);
  await b.close();
  process.exit(bad ? 1 : 0);
})();
