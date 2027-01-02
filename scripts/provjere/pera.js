// Font pera u analizi (`src/components/pera.ts`): pri svakom ulasku drugi od deset.
//   node scripts/provjere/pera.js <port> 1 [fontovi, npr. playball,stil] [ispis]   slova se nigdje ne dodiruju
//   node scripts/provjere/pera.js <port> <2|3>                                     odabir, ispisivanje i mirna stranica
//  1  svaki font, pet veličina zaslona i slova, oba jezika, crno i pjenušavo, sve četiri kategorije: otisak svakog retka (nacrtan na
//     platno) ne dodiruje drugi redak, odgovore, ikonu ni rub zaslona
//  2  osam otvaranja: nikad isti font dvaput zaredom, pri ulasku je spreman i natpisi se odmah ispišu perom; dok se sljedeći preuzima,
//     na stranici se ništa ne mijenja
//  3  povratak s druge kartice donese novi font (dok se ništa ne vidi), a izlazak iz aplikacije i Akademija ne; kad Googleovih fontova
//     nema, natpisi se svejedno pojave; kad zapne samo jedan, uzme se neki koji je stigao
const { chromium } = require('playwright');
const [port = '8783', part = '1', which = '', verbose] = process.argv.slice(2);
const ALL = ['playball', 'berkshire', 'norican', 'dmserif', 'playfair', 'courgette', 'damion', 'stil', 'dancing', 'parisienne'];
let bad = 0;
const say = (ok, what, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? 'u redu' : 'GREŠKA'}  ${what}${more ? '  (' + more + ')' : ''}`);
};
async function open(b, { font = null, w = 390, h = 844, text = 10, block = null } = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await c.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  if (block) await p.route(block, (r) => r.abort());
  await p.addInitScript((f) => {
    sessionStorage.setItem('bt-skip-intro', '1');
    window.__savjeti = { only: 'nema' };
    if (f) window.__pera = f;
  }, font);
  await p.goto(`http://localhost:${port}/batonnage/`);
  await p.waitForFunction(() => window.__bat && window.__bat.useApp);
  await p.evaluate((t) => window.__bat.useApp.setState({ hints: false, textScale: t, sparkling: false }), text);
  await p.waitForTimeout(1500);
  return p;
}
const INFO = { name: 'Graševina Kasna berba', producer: 'Vinogradarsko-vinarska kuća Đurđević', sort: 'Graševina, Rajnski rizling, Traminac', region: 'Hrvatska, Međimurje' };
const begin = (p, type = 'crno', level = 3) =>
  p.evaluate(([info, type, level]) => {
    const s = window.__bat.useApp.getState();
    s.startNewReview(null, null, true);
    s.setDraft({ level, type, info: { ...info, type }, year: '2023', alcohol: '12,5', price: 'p2' });
  }, [INFO, type, level]);

/** U stranici: otisak svakog retka svakog natpisa i što dodiruje. */
const touching = () => {
  const K = 3;
  const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w * K), height: Math.ceil(h * K) });
  const lines = [];
  const W = innerWidth;
  const range = document.createRange();
  const meter = mk(1, 1).getContext('2d');
  const labels = [...document.querySelectorAll('[data-pero]')].filter((e) => e.getBoundingClientRect().height);
  const pageOf = (e) => e.closest('[data-ring] > *') || document.body;
  for (const el of labels) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const runs = [];
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const cs = getComputedStyle(n.parentElement);
      const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      meter.font = font;
      const m = meter.measureText('x');
      const s = n.nodeValue || '';
      for (let i = 0; i < s.length; ) {
        const ch = String.fromCodePoint(s.codePointAt(i));
        range.setStart(n, i);
        range.setEnd(n, (i += ch.length));
        const r = [...range.getClientRects()].reverse().find((q) => q.width);
        if (!r) continue;
        const y = r.top + (r.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
        const last = runs[runs.length - 1];
        if (last && last.n === n && Math.abs(last.y - y) < 2) Object.assign(last, { s: last.s + ch, r: r.right });
        else runs.push({ n, s: ch, x: r.left, r: r.right, y, font, size: parseFloat(cs.fontSize) });
      }
    }
    // (jedan redak može biti od više dijelova)
    const rows = [];
    for (const q of runs) {
      const row = rows.find((x) => Math.abs(x.y - q.y) < 6);
      if (row) row.runs.push(q);
      else rows.push({ y: q.y, runs: [q] });
    }
    rows.forEach((row, i) => {
      const size = Math.max(...row.runs.map((q) => q.size));
      const x0 = Math.min(...row.runs.map((q) => q.x)) - size;
      const y0 = row.y - size * 1.4;
      const w = Math.max(...row.runs.map((q) => q.r)) + size - x0;
      const h = size * 2.2;
      const g = mk(w, h).getContext('2d');
      g.scale(K, K);
      for (const q of row.runs) {
        g.font = q.font;
        g.fillText(q.s, q.x - x0, q.y - y0);
      }
      const d = g.getImageData(0, 0, g.canvas.width, g.canvas.height);
      const on = (x, y) => {
        const X = Math.round((x - x0) * K);
        const Y = Math.round((y - y0) * K);
        return X >= 0 && Y >= 0 && X < d.width && Y < d.height && d.data[(Y * d.width + X) * 4 + 3] > 110;
      };
      let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
      for (let Y = 0; Y < d.height; Y++) for (let X = 0; X < d.width; X++) if (d.data[(Y * d.width + X) * 4 + 3] > 110) { const x = x0 + X / K, y = y0 + Y / K; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
      lines.push({ el, page: pageOf(el), i, text: row.runs.map((q) => q.s).join('').trim(), on, l, r, t, b });
    });
  }
  const out = [];
  const area = (a, l, r, t, b, test) => {
    let n = 0;
    for (let y = Math.max(a.t, t); y <= Math.min(a.b, b); y += 1 / K) for (let x = Math.max(a.l, l); x <= Math.min(a.r, r); x += 1 / K) if (a.on(x, y) && test(x, y)) n++;
    return n / K / K;
  };
  for (let i = 0; i < lines.length; i++) {
    const a = lines[i];
    const x0 = a.page === document.body ? 0 : a.page.getBoundingClientRect().left;
    if (a.l - x0 < 1 || a.r - x0 > W - 1) out.push({ what: `„${a.text}” ide do ruba`, px: Math.round(Math.max(1 - a.l + x0, a.r - x0 - W + 1)) });
    for (let j = i + 1; j < lines.length; j++) {
      const q = lines[j];
      if (q.page !== a.page || q.t > a.b || q.b < a.t || q.l > a.r || q.r < a.l) continue;
      const px = area(a, q.l, q.r, q.t, q.b, q.on);
      if (px > 0.4) out.push({ what: `„${a.text}” i „${q.text}”`, px: +px.toFixed(1) });
    }
    const block = a.el.closest('[data-item]');
    const title = a.el.closest('[data-savjet="naziv"]');
    const near = [];
    if (title) for (const e of title.querySelectorAll('[data-bocica]')) near.push([e, 'ikona']);
    const from = block || (a.el.dataset.pero === 'naslov' ? a.el.parentElement : null);
    if (from) for (const e of from.querySelectorAll('[role="button"],button,textarea')) if (!e.contains(a.el)) near.push([e, (e.textContent || 'polje').slice(0, 20)]);
    for (const [e, name] of near) {
      const r = e.getBoundingClientRect();
      const px = area(a, r.left, r.right, r.top, r.bottom, () => true);
      if (px > 0.4) out.push({ what: `„${a.text}” i ${name}`, px: +px.toFixed(1) });
    }
  }
  let s = document.querySelector('[data-nalivpero]');
  while (s && !(/auto|scroll/.test(getComputedStyle(s).overflowY) && s.scrollHeight > s.clientHeight + 4)) s = s.parentElement;
  const wrapped = {};
  for (const q of lines) if (q.i) wrapped[q.el.textContent.slice(0, 30)] = q.i + 1;
  return { out, n: lines.length, tall: s ? s.scrollHeight : 0, wrapped };
};

async function one(b) {
  const SIZES = [[320, 568, 35], [320, 568, 0], [360, 740, 20], [390, 844, 10], [430, 932, 35]];
  for (const font of which && which !== '-' ? which.split(',') : ALL) {
    const p = await open(b, { font, w: 320, h: 568 });
    const bads = new Map();
    let n = 0;
    for (const type of ['crno', 'pjenusavo']) {
      await begin(p, type);
      for (const lang of ['hr', 'en']) {
        for (const [w, h, text] of SIZES) {
          await p.setViewportSize({ width: w, height: h });
          await p.evaluate(([t, lang]) => window.__bat.useApp.setState({ textScale: t, lang }), [text, lang]);
          await p.waitForTimeout(450);
          const got = await p.evaluate(touching);
          n += got.n;
          for (const q of got.out) bads.set(`${q.what}`, [...(bads.get(q.what) || []), `${w}/${text}:${q.px}`]);
          if (verbose) console.log(`   ${font} ${type} ${lang} ${w}/${text}: ${got.n} redaka, stranica ${got.tall}, prelomljeno ${JSON.stringify(got.wrapped)}`);
        }
      }
    }
    const used = await p.evaluate(() => { const e = document.querySelector('[data-pero="naslov"]'); const cs = getComputedStyle(e); return { f: cs.fontFamily.split(',')[0], ok: document.fonts.check(`${cs.fontStyle} 20px ${cs.fontFamily.split(', ').slice(0, -3).join(', ')}`, 'Ač') }; });
    say(!bads.size && n > 300 && used.ok, `${font}: ${n} redaka nigdje ne dodiruje ništa drugo`, `${used.f}${used.ok ? '' : ' NIJE UČITAN'}${bads.size ? '; ' + [...bads].map(([k, v]) => `${k} ${v.join(' ')}`).join('; ') : ''}`);
    if (p.errors.length) say(false, 'greške na stranici', p.errors.join(' | '));
    await p.context().close();
  }
}

/** Font natpisa koji se vide (ime iz popisa). */
const fontNow = (p) =>
  p.evaluate(() => {
    const e = [...document.querySelectorAll('[data-nalivpero] [data-pero="naslov"]')].find((x) => x.getBoundingClientRect().height);
    if (!e) return null;
    const cs = getComputedStyle(e);
    const own = cs.fontFamily.split(', ').slice(0, -3).join(', ');
    return { name: own.replace(/"/g, '').replace('Batonnage Pero, ', '') + (cs.fontStyle === 'italic' ? ' kosi' : ''), ready: document.fonts.check(`${cs.fontStyle} 20px ${own}`, 'Ač') };
  });
const unwritten = (p) => p.evaluate(() => [...document.querySelectorAll('[data-nalivpero] [data-pero="polje"]')].filter((e) => e.getBoundingClientRect().height && e.dataset.napisano === undefined).map((e) => e.textContent));
const touch = async (p, find) => p.touchscreen.tap(...(await p.evaluate((f) => { const r = new Function(f)().getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, find)));
const tab = (p, k) => touch(p, `return document.querySelector('[data-savjet="kartica-${k}"]')`);

async function two(b) {
  const p = await open(b);
  const seen = [];
  const waits = [];
  let calm = true;
  for (let i = 0; i < 8; i++) {
    await p.evaluate(() => { window.__pero.log.length = 0; window.__ulaz = performance.now(); });
    await begin(p);
    await p.waitForTimeout(1900);
    const q = await p.evaluate(() => ({ n: window.__pero.log.length, wait: Math.min(...window.__pero.log.map((e) => e.from)) - window.__ulaz }));
    const f = await fontNow(p);
    seen.push(f.name);
    waits.push(q.n ? Math.round(q.wait) : -1);
    if (!f.ready || !q.n || (await unwritten(p)).length) calm = false;
    // dok se preuzima idući font, na stranici se ništa ne mijenja
    const moved = await p.evaluate(async () => {
      // (susjedne kategorije slažu se naknadno, izvan zaslona: gleda se samo ona koja se vidi i gornja polja)
      const root = [...document.querySelectorAll('[data-nalivpero]')].find((e) => e.getBoundingClientRect().height);
      const labels = [...root.querySelectorAll('[data-pero]')].filter((e) => e.getBoundingClientRect().height && !e.closest('[inert]'));
      const place = () => labels.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), e.isConnected].join(); }).join(' ');
      let n = 0;
      let fonts = 0;
      // (trag pera koji se pretopio u natpis smije nestati)
      const mo = new MutationObserver((l) => { n += l.filter((m) => [...m.addedNodes, ...m.removedNodes].some((x) => x.dataset?.trag === undefined) && labels.some((e) => m.target.contains(e) || e.contains(m.target)) && !m.target.querySelector?.('[data-ring]')).length; });
      mo.observe(root, { childList: true, subtree: true });
      const on = () => fonts++;
      document.fonts.addEventListener('loadingdone', on);
      const was = place();
      await new Promise((ok) => setTimeout(ok, 1900));
      mo.disconnect();
      document.fonts.removeEventListener('loadingdone', on);
      return { n, fonts, same: was === place() };
    });
    if (moved.n || !moved.same) say(false, 'preuzimanje idućeg fonta mijenja stranicu', JSON.stringify(moved));
    await p.evaluate(() => window.__bat.useApp.getState().setReviewOpen(false));
    await p.waitForTimeout(700);
  }
  say(seen.every((x, i) => x !== seen[i - 1]), 'nikad isti font dvaput zaredom', seen.join(', '));
  say(new Set(seen).size >= 4, 'fontovi su nasumični', `${new Set(seen).size} različitih u ${seen.length}`);
  say(calm, 'pri ulasku je font spreman i sve se ispiše perom');
  say(Math.max(...waits) < 700 && Math.min(...waits) >= 0, 'pisanje krene odmah', `ms nakon otvaranja: ${waits.join(', ')}`);
  say(!p.errors.length, 'bez grešaka na stranici', p.errors.join(' | '));
  await p.context().close();
}

async function three(b) {
  const p = await open(b);
  await begin(p);
  await p.waitForTimeout(4200);
  const names = [(await fontNow(p)).name];
  for (let i = 0; i < 3; i++) {
    await tab(p, i % 2 ? 'podrum' : 'trazi');
    await p.waitForTimeout(1500);
    await p.evaluate(() => { window.__pero.log.length = 0; });
    await tab(p, 'index');
    await p.waitForTimeout(2200);
    names.push((await fontNow(p)).name);
    const n = await p.evaluate(() => window.__pero.log.length);
    const left = await unwritten(p);
    if (!n || left.length) say(false, 'nakon povratka se sve ispiše', `${n} natpisa, ostalo ${left.join(' | ')}`);
    await p.waitForTimeout(2300);
  }
  say(names.every((x, i) => x !== names[i - 1]), 'povratak na karticu svaki put donese drugi font', names.join(' → '));
  // izlazak iz aplikacije
  const was = (await fontNow(p)).name;
  await p.evaluate(async () => {
    const set = (v) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (v ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); };
    set(true);
    await new Promise((ok) => setTimeout(ok, 700));
    set(false);
  });
  await p.waitForTimeout(900);
  say((await fontNow(p)).name === was && !(await unwritten(p)).length, 'povratak u aplikaciju: isti font i sve stoji napisano', was);
  // Akademija i natrag
  await p.evaluate(() => { const e = [...document.querySelectorAll('[data-item="boja"] [data-savjet="naziv"]')].find((x) => !x.closest('[inert]')); let s = e.parentElement; while (s && !/auto|scroll/.test(getComputedStyle(s).overflowY)) s = s.parentElement; s.scrollTop += e.getBoundingClientRect().top - 300; });
  await p.waitForTimeout(1200);
  await touch(p, `return [...document.querySelectorAll('[data-item="boja"] [data-savjet="naziv"]')].find((x) => !x.closest('[inert]'))`);
  await p.waitForTimeout(1300);
  await touch(p, `return [...document.querySelectorAll('[data-simbol="mali"]')].find((x) => !x.closest('[inert]')).parentElement`);
  await p.waitForTimeout(1900);
  const there = await p.evaluate(() => location.pathname);
  await p.evaluate(() => history.back());
  await p.waitForTimeout(1900);
  say(/skola/.test(there) && (await fontNow(p)).name === was, 'Akademija i natrag: isti font', there);
  say(!p.errors.length, 'bez grešaka na stranici', p.errors.join(' | '));
  await p.context().close();

  const q = await open(b, { block: /fonts\.(googleapis|gstatic)\.com/ });
  await begin(q);
  await q.waitForTimeout(2900);
  say(!(await unwritten(q)).length, 'bez Googleovih fontova natpisi se svejedno pojave');
  say(!q.errors.length, 'bez grešaka i tada', q.errors.join(' | '));
  await q.context().close();

  // stigao je samo prvi font; svaki sljedeći zapne
  const r = await open(b);
  await begin(r);
  await r.waitForTimeout(1500);
  const first = (await fontNow(r)).name;
  let stuck = 0;
  await r.route(/fonts\.gstatic\.com/, () => { stuck++; });
  await r.waitForTimeout(2200);
  await r.evaluate(() => window.__bat.useApp.getState().setReviewOpen(false));
  await r.waitForTimeout(700);
  await begin(r);
  await r.waitForTimeout(2900);
  say(!(await unwritten(r)).length, 'kad idući font zapne, natpisi se svejedno pojave', `${first} → ${(await fontNow(r)).name}, zapelih datoteka ${stuck}`);
  await r.context().close();
}

(async () => {
  const b = await chromium.launch();
  try {
    await { 1: one, 2: two, 3: three }[part](b);
  } catch (e) {
    say(false, 'provjera je pala', e.message);
  }
  await b.close();
  console.log(`GREŠAKA: ${bad}`);
  process.exit(bad ? 1 : 0);
})();
