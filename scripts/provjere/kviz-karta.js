// Dnevni kviz, pravim dodirima: karta ispod odgovora, objašnjenje u odgovoru, iduće pitanje povlačenjem.
// NODE_PATH=$(npm root -g) node scripts/provjere/kviz-karta.js <port> <1|2|3> [širina = 390] [slova % = 10] [visina = 844] [puna] [crni] [dan=2027-02-17] [mapa=…]   (~35 s po dijelu)
//  1  svih pet pitanja po redu: ništa se ne preklapa ni ne reže, karta je gdje treba biti, nakon odgovora zasvijetli točno mjesto,
//     objašnjenje naraste bez skoka, mali mobitel se mekano podigne, točkice prate prst, a stranica s rezultatom ne prekrije pitanje
//  2  preskakanje i povratak: nijedno pitanje se ne mora riješiti po redu, odgovori i niz se broje točno, kviz se otvori na prvom
//     neriješenom, s prvog pitanja udesno = natrag, točkica vodi na svoje pitanje
//  3  podne: nova pitanja stižu u 12:00; kviz započet prije podneva ostane isti do kraja i ne prekine niz dana
const { chromium } = require('playwright'); const fs = require('fs');
const A = process.argv.slice(2); const opt = (k, d) => { const x = A.find((a) => a.startsWith(k + '=')); return x ? x.slice(k.length + 1) : d; };
const nums = A.filter((a) => /^\d+$/.test(a)); const [port, part = '1', W = 390, K = 10, H = 844] = nums; const full = A.includes('puna'); const black = A.includes('crni');
const DAY = opt('dan', '2027-02-17'); const out = opt('mapa', null); const base = `http://localhost:${port}/batonnage/`;

(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
  let bad = 0; const ok = (good, text) => { if (!good) bad++; console.log(good ? 'OK  ' : 'PAD ', text); };
  p.on('pageerror', (e) => ok(false, 'greška na stranici: ' + e.message.slice(0, 160)));
  await p.addInitScript((day) => {
    sessionStorage.setItem('bt-skip-intro', '1'); window.__savjeti = { only: 'nema' };
    // dan kviza = datum 12 sati ranije; sat i dalje teče
    const D = Date; const was = +sessionStorage.getItem('sat'); let at = (was || new D(day).getTime()) - D.now(); sessionStorage.setItem('sat', String(D.now() + at));
    window.__sat = (t) => { at = new D(t).getTime() - D.now(); sessionStorage.setItem('sat', String(D.now() + at)); };
    window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + at); } static now() { return D.now() + at; } };
  }, part === '3' ? DAY + 'T11:40:00' : DAY + 'T18:00:00');
  const open = async (path) => {
    await p.goto(base + path); await p.waitForFunction(() => window.__bat && document.querySelector('[data-ring]'), null, { timeout: 15000 }); await p.waitForTimeout(700);
    await p.evaluate(([k, f, c]) => window.__bat.useApp.setState({ textScale: k, traziPlain: !f, ...(c ? { outline: 'black' } : {}) }), [+K, full, black]); await p.waitForTimeout(1600);
    await p.evaluate(() => {
      const ring = () => document.querySelector('[data-ring]');
      window.__k = {
        ring, page: () => [...ring().children].find((x) => !x.hasAttribute('inert')),
        sc: () => { let e = ring(); while (e && !/auto|scroll/.test(getComputedStyle(e).overflowY)) e = e.parentElement; return e; },
        opts: (c) => [...c.querySelectorAll('button')].filter((x) => /^button$/i.test(x.tagName)),
        sign: (o) => { const s = [...o.querySelectorAll('*')].find((x) => !x.children.length && /^[✓✗]$/.test(x.textContent)); return s && getComputedStyle(s).opacity > 0.5 ? s.textContent : ''; },
        // svjetlo na karti: sloj koji se pali (prijelaz prozirnosti od 850 ms)
        lit: (c) => [...c.querySelectorAll('[data-karta] *')].filter((x) => getComputedStyle(x).transitionDuration === '0.85s').map((x) => +getComputedStyle(x).opacity),
      };
    });
  };
  const store = () => p.evaluate(() => window.__bat.useApp.getState().quiz);
  const at = () => p.evaluate(() => { const c = __k.page(); return c ? [...__k.ring().children].indexOf(c) : -1; });
  const shot = async (name) => { if (out) { fs.mkdirSync(out, { recursive: true }); await p.screenshot({ path: `${out}/${name}.png` }); } };
  const swipe = async (dx, steps = 12, wait = 1000) => {
    const x = dx < 0 ? +W - 60 : 60; const y = +H * 0.5; const send = (type, px) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: px == null ? [] : [{ x: px, y }] });
    await send('touchStart', x); for (let i = 1; i <= steps; i++) { await send('touchMove', x + (dx * i) / steps); await p.waitForTimeout(16); } await send('touchEnd'); await p.waitForTimeout(wait);
  };
  // dodir na k-ti odgovor (po potrebi ga prvo dovede na zaslon)
  const tap = async (k) => {
    const r = await p.evaluate((n) => { const o = __k.opts(__k.page())[n]; const q = o.getBoundingClientRect(); const s = __k.sc(); if (q.bottom > innerHeight - 20) Element.prototype.scrollTo.call(s, 0, s.scrollTop + q.bottom - innerHeight + 40); const z = o.getBoundingClientRect(); return [z.left + z.width / 2, z.top + 24]; }, k);
    await p.touchscreen.tap(r[0], r[1]);
  };
  // snima svaki kadar: visinu objašnjenja, položaj karte i zadnjeg odgovora, svjetlo, pomak zaslona
  const record = (ms) => p.evaluate((t) => new Promise((done) => {
    const c = __k.page(); const o = __k.opts(c); const m = c.querySelector('[data-karta]'); const s = __k.sc(); const L = []; const t0 = performance.now();
    const f = () => { const y = s.scrollTop; L.push({ t: performance.now() - t0, y, h: o.map((x) => x.offsetHeight), last: o[o.length - 1].getBoundingClientRect().top + y, map: m ? m.getBoundingClientRect().top + y : 0, lit: Math.max(0, ...__k.lit(c)) }); if (performance.now() - t0 < t) requestAnimationFrame(f); else done(L); };
    requestAnimationFrame(f);
  }), ms);
  const layout = () => p.evaluate(() => {
    const c = __k.page(); const o = __k.opts(c).map((x) => x.getBoundingClientRect()); const m = c.querySelector('[data-karta]'); const M = m && m.getBoundingClientRect(); const err = []; const R = __k.ring().getBoundingClientRect();
    o.forEach((r, i) => { if (i && r.top < o[i - 1].bottom + 4) err.push('odgovori se preklapaju'); if (r.left < 8 || r.right > innerWidth - 8) err.push('odgovor izlazi sa zaslona'); });
    for (const e of c.querySelectorAll('button [dir=auto], [dir=auto]')) { if (e.closest('[data-karta]')) continue; if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'hidden') err.push('tekst odrezan: ' + e.textContent.slice(0, 30)); }
    let names = [];
    if (M) {
      if (M.top < o[o.length - 1].bottom + 6) err.push('karta preko odgovora'); if (M.left < 8 || M.right > innerWidth - 8) err.push('karta izlazi sa zaslona');
      // (naziv područja čeka nevidljiv, pa se i on gleda)
      names = [...m.querySelectorAll('[dir=auto]')].map((e) => { const g = document.createRange(); g.selectNodeContents(e); const q = [...g.getClientRects()].filter((x) => x.width > 1); return { t: e.textContent.replace(/\n/g, ' '), l: Math.min(...q.map((x) => x.left)), r: Math.max(...q.map((x) => x.right)), a: Math.min(...q.map((x) => x.top)) + 3, b: Math.max(...q.map((x) => x.bottom)) - 3, n: q.length, want: e.textContent.split('\n').length }; });
      names.forEach((x, i) => { if (x.l < M.left - 1 || x.r > M.right + 1 || x.a < M.top - 4 || x.b > M.bottom + 4) err.push('naziv izlazi iz karte: ' + x.t); if (x.n !== x.want) err.push(`naziv se prelomio drukčije: ${x.t} (${x.n}/${x.want})`); names.slice(i + 1).forEach((y) => { if (Math.min(x.r, y.r) - Math.max(x.l, y.l) > 1 && Math.min(x.b, y.b) - Math.max(x.a, y.a) > 1) err.push(`nazivi se preklapaju: ${x.t} / ${y.t}`); }); });
    }
    return { err, map: M ? [Math.round(M.width), Math.round(M.height)] : null, four: m ? m.children.length : 0, names: names.map((x) => x.t), bottom: Math.round((M || o[o.length - 1]).bottom), q: c.innerText.split('\n').filter(Boolean)[1], x: Math.round(c.getBoundingClientRect().left - R.left) };
  });
  const smooth = (L, pick) => { const v = L.map(pick); const a = v[0]; const z = v[v.length - 1]; const d = Math.abs(z - a); let jump = 0; let back = 0; let mid = 0; for (let i = 1; i < v.length; i++) { const s = v[i] - v[i - 1]; jump = Math.max(jump, Math.abs(s) / Math.max(1, (L[i].t - L[i - 1].t) / 17)); if (s * Math.sign(z - a) < (d > 2 ? -1.2 : -0.01)) back++; if (Math.abs(v[i] - a) > d * 0.03 && Math.abs(v[i] - z) > d * 0.03) mid++; } return { d, jump, back, mid, share: d ? jump / d : 0 }; };

  if (part === '1') {
    await open('kviz');
    const n0 = await p.evaluate(() => __k.ring().children.length); ok(n0 === 5 && (await at()) === 0, `otvara se na prvom od ${n0} pitanja`);
    const cols = [];
    for (let i = 0; i < 5; i++) {
      cols.push(await p.evaluate(() => getComputedStyle(__k.page().querySelector('[dir=auto]')).color));
      const L0 = await layout(); ok(!L0.err.length, `${i + 1}. „${L0.q}” – ${L0.map ? `karta ${L0.map.join('×')}${L0.four > 1 ? ', četiri manje' : ''}` : 'bez karte'} ${[...new Set(L0.err)].join('; ')}`);
      const dark = await p.evaluate(() => Math.max(0, ...__k.lit(__k.page()))); ok(dark === 0, '   prije odgovora ništa ne svijetli');
      await shot(`${i + 1}a`);
      const rec = record(1300); await p.waitForTimeout(60); await tap(1); const L = await rec; await p.waitForTimeout(300);
      const a = await p.evaluate(() => { const c = __k.page(); const o = __k.opts(c); const s = o.map(__k.sign); const r = s.indexOf('✓'); const w = o[r]?.querySelector('[dir=auto]:last-of-type'); const box = o[r]?.getBoundingClientRect(); const txt = o[r] && [...o[r].querySelectorAll('[dir=auto]')].map((e) => e.getBoundingClientRect()); return { s, r, top: box?.top, bottom: box?.bottom, inside: txt && txt.every((t) => t.bottom <= box.bottom + 12.5), lit: Math.max(0, ...__k.lit(c)), y: __k.sc().scrollTop, h: w && w.offsetHeight }; });
      ok(a.r >= 0 && a.s.filter(Boolean).length === (a.r === 1 ? 1 : 2) && (a.r === 1 || a.s[1] === '✗'), `   znakovi: ${a.s.map((x) => x || '–').join(' ')}`);
      const grow = smooth(L, (x) => x.h[a.r]); ok(grow.d > 20 && grow.mid >= 8 && !grow.back && grow.share < 0.2, `   objašnjenje naraste ${Math.round(grow.d)} px kroz ${grow.mid} kadrova, najveći korak ${grow.jump.toFixed(1)} px`);
      if (L0.map) { const g = smooth(L, (x) => x.lit); ok(a.lit === 1 && g.mid >= 12 && !g.back && g.share < 0.15, `   mjesto na karti zasvijetli kroz ${g.mid} kadrova`); const m = smooth(L, (x) => x.map); ok(!m.back && m.share < 0.2, `   karta se spusti ${Math.round(m.d)} px bez skoka`); }
      const up = smooth(L, (x) => x.y); if (up.d > 1) ok(!up.back && up.share < 0.2, `   zaslon se mekano podigne ${Math.round(up.d)} px (najveći korak ${up.jump.toFixed(1)})`);
      const L1 = await layout(); ok(!L1.err.length && a.inside, `   nakon odgovora ništa se ne preklapa ni ne reže ${[...new Set(L1.err)].join('; ')}`);
      ok(a.top > 0 && a.bottom < +H, `   točan odgovor je na zaslonu (${Math.round(a.top)}–${Math.round(a.bottom)}), dno karte ${L1.bottom} od ${H}`);
      await shot(`${i + 1}b`);
      if (i === 4) { const n = await p.evaluate(() => __k.ring().children.length); ok(n === 6 && (await at()) === 4 && L1.x === 0, `   rezultat čeka iza zadnjeg pitanja (${n} stranica), a pitanje je ostalo na mjestu (${L1.x})`); }
      // točkice prate prst
      const dots = p.evaluate(() => new Promise((done) => { const D = [...document.querySelectorAll('button[aria-label*=" od 5"] > div, button[aria-label*=" od 5"] > *')].filter((x) => x.getBoundingClientRect().height > 8).slice(0, 5); const L = []; const t0 = performance.now(); const f = () => { L.push(D.map((x) => x.getBoundingClientRect().width)); if (performance.now() - t0 < 1500) requestAnimationFrame(f); else done(L); }; f(); }));
      await swipe(-220, 14, 900); const V = await dots;
      if (i < 4) { const sum = V.map((v) => v.reduce((s, x) => s + x, 0)); const A0 = V[0][i], Z0 = V[V.length - 1][i]; const midN = V.filter((v) => v[i] < A0 - 0.7 && v[i] > Z0 + 0.7).length; ok(Math.max(...sum) - Math.min(...sum) < 1.6 && midN >= 5 && Z0 < A0 - 6, `   točkice prate prst (${midN} kadrova između, zbroj ${Math.min(...sum).toFixed(1)}–${Math.max(...sum).toFixed(1)})`); }
      ok((await at()) === i + 1, `   povlačenje ulijevo → ${i < 4 ? 'iduće pitanje' : 'rezultat'}`);
      const y = await p.evaluate(() => Math.round(__k.sc().scrollTop)); ok(y === 0, `   iduća stranica počinje od vrha (${y})`);
    }
    ok(new Set(cols).size === 5, `svako pitanje u svojoj boji (${new Set(cols).size} različitih)`);
    const z = await store(); const text = await p.evaluate(() => __k.page().innerText.split('\n')[0]); ok(text.includes(`${z.score} od 5`), `rezultat: ${text}`); await shot('6');
    await swipe(-220); ok((await at()) === 5, 'na rezultatu ulijevo nema dalje');
    await swipe(220); const lit = await p.evaluate(() => Math.max(0, ...__k.lit(__k.page()))); const m = await p.evaluate(() => !!__k.page().querySelector('[data-karta]')); ok((await at()) === 4 && (!m || lit === 1), 'natrag na peto pitanje: odgovor i karta već svijetle');
    await open('kviz'); ok((await at()) === 5, 'ponovno otvaranje riješenog kviza: odmah rezultat');
  } else if (part === '3') {
    const next = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); const first = () => p.evaluate(() => __k.page().innerText.split('\n').filter(Boolean)[1]);
    await open('kviz');
    await p.evaluate(([l]) => { const q = window.__bat.useApp.getState().quiz; window.__bat.useApp.setState({ quiz: { ...q, streak: 4, best: 4, lastDone: l } }); }, [next(DAY, -2)]);
    const old = await first(); await tap(0); await p.waitForTimeout(700); let q = await store(); ok(q.day === next(DAY, -1), `u 11:40 pitanja su još jučerašnja (${q.day})`);
    await swipe(-220); await tap(0); await p.waitForTimeout(700); await p.evaluate((t) => window.__sat(t), DAY + 'T12:10:00');
    for (let i = 2; i < 5; i++) { await swipe(-220); await tap(0); await p.waitForTimeout(700); }
    q = await store(); ok(q.day === next(DAY, -1) && q.answers.length === 5 && q.streak === 5 && q.lastDone === q.day, `dovršen u 12:10: isti kviz (${q.day}), niz ${q.streak}`);
    await open('kviz'); ok((await at()) === 0 && (await first()) !== old, 'ponovno otvoren poslije podneva: nova pitanja');
    for (let i = 0; i < 5; i++) { await tap(0); await p.waitForTimeout(700); await swipe(-220); }
    q = await store(); ok(q.day === DAY && q.streak === 6 && q.best === 6 && q.lastDone === DAY, `novi kviz ${q.day}: niz ${q.streak}, najbolji ${q.best}`);
    await p.evaluate((t) => window.__sat(t), next(DAY, 3) + 'T15:00:00'); await open('kviz'); for (let i = 0; i < 5; i++) { await tap(0); await p.waitForTimeout(700); await swipe(-220); }
    q = await store(); ok(q.streak === 1 && q.best === 6, `preskočena dva dana: niz opet ${q.streak}, najbolji ostaje ${q.best}`);
  } else {
    await open('kviz');
    await swipe(-220); await swipe(-220); ok((await at()) === 2, 'neriješena pitanja se mogu preskočiti'); await tap(0); await p.waitForTimeout(700);
    let q = await store(); ok(q.answers[0] == null && q.answers[1] == null && q.answers[2] === 0 && !q.lastDone, `odgovoreno samo treće: ${JSON.stringify(q.answers)}`);
    await swipe(220); await swipe(220); ok((await at()) === 0, 'udesno se vraća na prvo'); await tap(0); await p.waitForTimeout(700);
    await tap(1); await p.waitForTimeout(300); q = await store(); ok(q.answers[0] === 0, 'drugi dodir ne mijenja odgovor');
    await open('kviz'); ok((await at()) === 1, `ponovno otvaranje: prvo neriješeno pitanje (${(await at()) + 1}.)`);
    await tap(0); await p.waitForTimeout(1000); // (na malom mobitelu se zaslon još diže)
    // točkica vodi na svoje pitanje
    const d = await p.evaluate(() => { Element.prototype.scrollTo.call(__k.sc(), 0, 0); const r = [...document.querySelectorAll('button[aria-label*=" od 5"]')][4].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; }); await p.touchscreen.tap(d[0], d[1]); await p.waitForTimeout(1100); ok((await at()) === 4, `peta točkica → peto pitanje (meta ${Math.round(d[2])}×${Math.round(d[3])})`);
    await tap(0); await p.waitForTimeout(700); q = await store(); ok(!q.lastDone && (await p.evaluate(() => __k.ring().children.length)) === 5, 'nije sve riješeno: rezultata još nema');
    await swipe(220); ok((await at()) === 3, 'udesno → četvrto'); await tap(0); await p.waitForTimeout(700); q = await store();
    const right = await p.evaluate(() => [...__k.ring().children].slice(0, 5).filter((c) => __k.opts(c).some((o) => __k.sign(o) === '✓') && !__k.opts(c).some((o) => __k.sign(o) === '✗')).length);
    ok(q.answers.filter((x) => x != null).length === 5 && q.score === right && q.streak === 1 && q.lastDone === DAY, `sve riješeno: ${q.score} točnih (na zaslonu ${right}), niz ${q.streak}, dan ${q.lastDone}`);
    ok((await p.evaluate(() => __k.ring().children.length)) === 6 && (await at()) === 3, 'rezultat se dodao, a pitanje je ostalo na mjestu');
    await swipe(-220); await swipe(-220); ok((await at()) === 5, 'do rezultata povlačenjem');
    const card = await p.evaluate(() => { const r = __k.opts(__k.page())[1].getBoundingClientRect(); return [r.left + 60, r.top + 20]; }); await p.touchscreen.tap(...card); await p.waitForTimeout(1200); ok((await at()) === 1, 'dodir na pitanje u rezultatu otvori to pitanje');
    await swipe(220); ok((await at()) === 0, 'natrag na prvo');
    // s prvog pitanja udesno = natrag u aplikaciju
    await p.evaluate(() => 0); const url = p.url(); await swipe(240, 12, 1600); ok(p.url() !== url, `s prvog pitanja udesno: natrag (${new URL(p.url()).pathname})`);
  }
  await b.close(); console.log(bad ? `GREŠAKA: ${bad}` : 'SVE U REDU'); process.exit(bad ? 1 : 0);
})();
