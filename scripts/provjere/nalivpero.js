// Ispis naziva i podataka u analizi nalivperom (`src/components/pero.ts`):
//   node scripts/provjere/nalivpero.js <port> <1|2|3> [mapa za slike|-] [font, npr. stil (vidi `src/components/pera.ts`); inače nasumičan]
//  1  ulazak: prije pera se ništa ne vidi, trag raste ravnomjerno i na kraju je cijelo slovo, sve na zaslonu gotovo unutar 1,8 s;
//     niz stranicu se svaki naziv napiše jednom, a pri listanju odozdo prema gore više ne; druga kategorija isto
//  2  iznova se piše nakon povratka na karticu i ponovnog otvaranja, a ne nakon Akademije, upisa podatka ni promjene razine gore;
//     „smanji pokrete” = sve odmah stoji; font koji ne stigne = natpisi se svejedno pojave
//  3  320, 390 i 430 px uz slova 0, 10 i 35 %: ništa izvan zaslona, retci se ne preklapaju, naziv ne ide na ikonu
const { chromium } = require('playwright');
const [port = '8783', part = '1', to = '-', font = ''] = process.argv.slice(2);
const map = to === '-' ? '' : to;
let bad = 0;
const say = (ok, what, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? 'u redu' : 'GREŠKA'}  ${what}${more ? '  (' + more + ')' : ''}`);
};

async function open(b, { w = 390, h = 844, text = 10, calm = false, block = null } = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: calm ? 'reduce' : 'no-preference' });
  const p = await c.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  if (block) await p.route(block, (r) => r.abort());
  await p.addInitScript((f) => {
    if (f) window.__pera = f;
  }, font);
  await p.addInitScript(() => {
    sessionStorage.setItem('bt-skip-intro', '1');
    window.__savjeti = { only: 'nema' };
    // svaku sličicu: koji se natpisi vide i koliko
    window.__prati = () => {
      const t0 = performance.now();
      const all = (window.__snimka = []);
      const go = (t) => {
        const st = new Map((window.__pero?.state() || []).map((s) => [s.el, s]));
        const row = [];
        for (const el of document.querySelectorAll('[data-pero]')) {
          const r = el.getBoundingClientRect();
          if (!r.height || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || el.closest('[inert],[aria-hidden="true"]:not([style*="opacity"])')) continue;
          // koliko se vide sama slova natpisa (najslabiji dio, npr. u retku od dva podatka)
          let own = 1;
          const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode(); n; n = walk.nextNode()) own = Math.min(own, +(getComputedStyle(n.parentElement).webkitTextFillColor.match(/^rgba\(.*, ([\d.]+)\)$/)?.[1] ?? 1));
          const run = st.get(el);
          row.push({ text: el.textContent, kind: el.dataset.pero, own: +getComputedStyle(el).opacity * own, pen: run ? run.seen : 0, top: run ? run.top : 0, melt: !!run?.melt });
        }
        all.push({ t: t - t0, row });
        window.__pratiId = requestAnimationFrame(go);
      };
      window.__pratiId = requestAnimationFrame(go);
    };
    window.__skrol = () => {
      let e = [...document.querySelectorAll('[data-nalivpero]')].find((x) => x.getBoundingClientRect().width && !x.closest('[inert]'));
      while (e && !(/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4)) e = e.parentElement;
      return e;
    };
    // sve što je na zaslonu stoji napisano, bez ostataka ispisa
    window.__stoji = () => {
      const out = [];
      for (const el of document.querySelectorAll('[data-nalivpero] [data-pero]')) {
        const r = el.getBoundingClientRect();
        // (natpis koji jedva viri piše se tek kad se vidi bar pola)
        const view = window.__skrol()?.getBoundingClientRect() || { top: 0, bottom: innerHeight };
        const mid = r.top + r.height / 2;
        if (!r.height || mid < view.top || mid > view.bottom || r.right < 0 || r.left > innerWidth || el.closest('[inert]')) continue;
        const cs = getComputedStyle(el);
        if (+cs.opacity < 1 || /^rgba\(.*, 0\)$|transparent/.test(cs.webkitTextFillColor) || el.dataset.pise !== undefined || /gradient/.test(cs.maskImage)) out.push(el.textContent);
      }
      return { out, trag: document.querySelectorAll('[data-trag]').length };
    };
  });
  await p.goto(`http://localhost:${port}/batonnage/`);
  await p.waitForFunction(() => window.__bat && window.__bat.useApp);
  await p.evaluate((t) => window.__bat.useApp.setState({ hints: false, textScale: t, sparkling: false }), text);
  await p.waitForTimeout(2600);
  return p;
}
const shot = async (p, name) => map && (await p.screenshot({ path: `${map}/${name}.png` }));
const logLen = (p) => p.evaluate(() => window.__pero.log.length);
const tapGlass = (p) => p.evaluate(() => [...document.querySelectorAll('[data-savjet="nova-casa"]')].find((e) => e.getBoundingClientRect().height).click());
const stands = async (p, what) => {
  const s = await p.evaluate(() => window.__stoji());
  say(!s.out.length && !s.trag, what, s.out.length || s.trag ? `nevidljivo: ${s.out.join(' | ')}; ostalo tragova ${s.trag}` : '');
};
const scrollTo = async (p, y, ms = 500) => {
  await p.evaluate(({ y, ms }) => new Promise((ok) => {
    const s = window.__skrol();
    const a = s.scrollTop;
    const b = y === 'dno' ? s.scrollHeight - s.clientHeight : y;
    const t0 = performance.now();
    const go = () => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      s.scrollTop = a + (b - a) * (k * k * (3 - 2 * k));
      if (k < 1) requestAnimationFrame(go);
      else ok();
    };
    go();
  }), { y, ms });
};

async function one(b) {
  const p = await open(b);
  await p.evaluate(() => window.__prati());
  const t0 = await p.evaluate(() => performance.now());
  await tapGlass(p);
  await p.waitForTimeout(2600);
  const { rec, log } = await p.evaluate(() => {
    cancelAnimationFrame(window.__pratiId);
    return { rec: window.__snimka, log: window.__pero.log.slice() };
  });
  await shot(p, 'ulazak');
  const names = [...new Set(log.map((e) => e.text))];
  say(names.length === 6, 'pri ulasku se pišu svi podaci na vrhu', names.join(' | '));
  const first = Math.min(...log.map((e) => e.from));
  const last = Math.max(...log.map((e) => e.to));
  say(last - first <= 1800, 'cijeli ispis traje najviše 1,8 s', `${Math.round(last - first)} ms, prvi potez ${Math.round(first - t0)} ms nakon dodira`);
  let early = 0;
  let back = 0;
  let jump = 0;
  let low = 1;
  let end = 1;
  for (const n of names) {
    const rows = rec.map((f) => ({ t: f.t, r: f.row.find((x) => x.text === n) })).filter((x) => x.r);
    let was = null;
    let lastPen = 0;
    for (const { t, r } of rows) {
      const wrote = was && (was.r.pen > 0 || was.r.own > 0.99);
      // sam natpis se vidi tek kad je napisan (u pretapanju)
      if (r.own > 0.02 && !r.melt && !wrote) early++;
      if (was && r.pen > 0 && !r.melt) {
        if (r.pen < was.r.pen - 0.003) back++;
        // (najviše u 50 ms: trag ne smije „iskočiti”)
        const from = rows.findLast((x) => x.t <= t - 50);
        if (from && !from.r.melt) jump = Math.max(jump, (r.pen - from.r.pen) / Math.max(1, (t - from.t) / 50));
        lastPen = r.pen;
      }
      if (r.melt) lastPen = Math.max(lastPen, r.pen);
      // između traga i natpisa nikad praznina: što se zajedno vidi, ne pada
      if (r.melt || (was && was.r.melt)) low = Math.min(low, 1 - (1 - r.own) * (1 - r.top));
      was = { t, r };
    }
    end = Math.min(end, lastPen);
  }
  say(!early, 'prije pera se ništa ne vidi', `${early} sličica`);
  say(!back, 'trag samo raste', `${back} sličica unatrag`);
  say(jump < 0.25, 'raste ravnomjerno, bez skokova', `najviše ${(jump * 100).toFixed(1)} % natpisa u 50 ms`);
  say(end > 0.985, 'na kraju je cijelo slovo na papiru', `najmanje ${(end * 100).toFixed(1)} %`);
  say(low > 0.93, 'pretapanje u natpis bez praznine', `najmanje ${(low * 100).toFixed(1)} % vidljivo`);
  await p.waitForTimeout(200);
  await stands(p, 'nakon ulaska sve na zaslonu stoji napisano');

  // niz stranicu pa natrag
  await p.evaluate(() => (window.__pero.log.length = 0));
  for (let y = 300; y < 6000; y += 420) {
    await scrollTo(p, y, 350);
    await p.waitForTimeout(650);
    if (await p.evaluate(() => { const s = window.__skrol(); return s.scrollTop + s.clientHeight >= s.scrollHeight - 4; })) break;
  }
  await p.waitForTimeout(1300);
  const down = await p.evaluate(() => window.__pero.log.map((e) => e.text));
  say(down.length > 3 && new Set(down).size === down.length, 'niz stranicu se svaki naziv napiše točno jednom', `${down.length}: ${down.join(' | ')}`);
  await stands(p, 'na dnu sve stoji napisano');
  await shot(p, 'dno');
  const n0 = await logLen(p);
  await scrollTo(p, 0, 1200);
  await p.waitForTimeout(900);
  say((await logLen(p)) === n0, 'odozdo prema gore se ništa ne piše ponovno');
  await stands(p, 'na vrhu sve stoji napisano');

  // druga kategorija i natrag
  const pick = (name) => p.evaluate((n) => [...document.querySelectorAll('[role=button],button')].find((x) => x.getAttribute('aria-label') === n && !x.closest('[inert]') && x.getBoundingClientRect().width).click(), name);
  const bottomOfStage = await p.evaluate(() => { const s = window.__skrol(); const el = document.querySelector('[data-ring]'); return s.scrollTop + el.getBoundingClientRect().top - 200; });
  await scrollTo(p, bottomOfStage, 500);
  await p.waitForTimeout(900);
  await p.evaluate(() => (window.__pero.log.length = 0));
  await pick('Mirisno');
  await p.waitForTimeout(2600);
  const other = await p.evaluate(() => window.__pero.log.map((e) => e.text));
  say(other.length > 0 && new Set(other).size === other.length, 'u drugoj kategoriji se nazivi napišu kad dođe na zaslon', other.join(' | '));
  await stands(p, 'druga kategorija stoji napisana');
  const n1 = await logLen(p);
  await pick('Vidno');
  await p.waitForTimeout(1800);
  say((await logLen(p)) === n1, 'povratak u prvu kategoriju ne piše ponovno');
  await stands(p, 'prva kategorija i dalje stoji napisana');
  say(!p.errors.length, 'bez grešaka na stranici', p.errors.join(' | '));
  await p.context().close();
}

async function two(b) {
  const p = await open(b);
  // (pravi dodir: kartice ne slušaju `click`)
  const touch = async (find, arg) => {
    const at = await p.evaluate(([f, a]) => { const e = new Function('a', f)(a); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [find, arg]);
    if (at) await p.touchscreen.tap(...at);
    return !!at;
  };
  const tab = (k) => touch(`return document.querySelector('[data-savjet="kartica-' + a + '"]')`, k);
  await tapGlass(p);
  await p.waitForTimeout(2600);
  const n0 = await logLen(p);
  // upisan podatak (vrijednost dođe odmah, bez pera) i nova razina na vrhu
  await p.evaluate(() => { const s = window.__bat.useApp.getState(); s.setDraft({ info: { producer: 'Vinarija Đakovo', region: 'Hrvatska, Međimurje', type: 'bijelo' }, year: '2023' }); });
  await p.waitForTimeout(250);
  await stands(p, 'upisan podatak stoji odmah');
  await p.evaluate(() => { const s = window.__bat.useApp.getState(); s.setDraft({ info: { name: 'Škrlet', producer: 'Vinarija Đakovo', region: 'Hrvatska, Međimurje', type: 'bijelo' } }); });
  await p.waitForTimeout(700);
  await stands(p, 'upisan naziv stoji');
  say((await logLen(p)) === n0, 'upisano se ne ispisuje ponovno');
  await shot(p, 'upisano');
  // na drugu karticu i natrag
  await tab('trazi');
  await p.waitForTimeout(1600);
  const hidden = await p.evaluate(() => [...document.querySelectorAll('[data-nalivpero] [data-pero]')].filter((e) => e.dataset.napisano !== undefined).length);
  say(!hidden, 'kad kartica ode sa zaslona, sve je opet prazno', `${hidden} napisanih`);
  await p.evaluate(() => (window.__pero.log.length = 0));
  await tab('index');
  await p.waitForTimeout(2600);
  const again = await p.evaluate(() => { const l = window.__pero.log; return { n: l.map((e) => e.text), ms: Math.max(...l.map((e) => e.to)) - Math.min(...l.map((e) => e.from)) }; });
  say(again.n.length >= 5 && again.ms <= 1800, 'povratak na karticu: piše se iznova', `${again.n.join(' | ')}; ${Math.round(again.ms)} ms`);
  await stands(p, 'nakon povratka sve stoji napisano');
  // Akademija i natrag
  const n1 = await logLen(p);
  await p.evaluate(() => { const e = [...document.querySelectorAll('[data-ring] [data-savjet="naziv"]')].find((x) => !x.closest('[inert]')); const s = window.__skrol(); s.scrollTop += e.getBoundingClientRect().top - 300; });
  await p.waitForTimeout(1300);
  await touch(`return [...document.querySelectorAll('[data-ring] [data-savjet="naziv"]')].find((x) => !x.closest('[inert]'))`);
  await p.waitForTimeout(1100);
  const more = await touch(`return [...document.querySelectorAll('[data-simbol="mali"]')].find((x) => !x.closest('[inert]'))?.parentElement`);
  await p.waitForTimeout(2200);
  const inSchool = await p.evaluate(() => location.pathname);
  await p.evaluate(() => history.back());
  await p.waitForTimeout(2200);
  const n2 = await p.evaluate((n) => window.__pero.log.slice(n).map((e) => e.text), n1);
  say(more && /skola/.test(inSchool), 'otvorila se Akademija', inSchool);
  say(!n2.some((t) => /Vinarija|Međimurje|2023/.test(t)), 'povratak iz Akademije ne ispisuje iznova', n2.join(' | '));
  await stands(p, 'nakon Akademije sve stoji napisano');
  // zatvori i otvori istu analizu
  await p.evaluate(() => { const s = window.__bat.useApp.getState(); s.setReviewOpen(false); });
  await p.waitForTimeout(1500);
  await p.evaluate(() => (window.__pero.log.length = 0));
  await p.evaluate(() => { const s = window.__bat.useApp.getState(); s.resumeDraft(s.draft.id || 'new'); });
  await p.waitForTimeout(2600);
  const third = await p.evaluate(() => window.__pero.log.map((e) => e.text));
  say(third.length >= 5, 'ponovno otvorena analiza: piše se iznova', third.join(' | '));
  await stands(p, 'i opet sve stoji napisano');
  say(!p.errors.length, 'bez grešaka na stranici', p.errors.join(' | '));
  await p.context().close();

  const q = await open(b, { calm: true });
  await tapGlass(q);
  await q.waitForTimeout(700);
  await stands(q, '„smanji pokrete”: sve odmah stoji');
  say((await logLen(q)) === 0, '„smanji pokrete”: bez ispisa');
  await q.context().close();

  const r = await open(b, { block: /fonts\.(googleapis|gstatic)\.com/ });
  await tapGlass(r);
  await r.waitForTimeout(2800);
  await stands(r, 'bez fonta (nema mreže): natpisi se svejedno pojave');
  say(!r.errors.length, 'bez grešaka i kad fonta nema', r.errors.join(' | '));
  await r.context().close();
}

async function three(b) {
  for (const [w, h] of [[320, 568], [390, 844], [430, 932]]) {
    for (const text of [0, 10, 35]) {
      const p = await open(b, { w, h, text });
      await p.evaluate(() => {
        const s = window.__bat.useApp.getState();
        s.startNewReview(null, null, true);
        s.setDraft({ level: 3, info: { name: 'Graševina Kasna berba', producer: 'Vinogradarsko-vinarska kuća Đurđević', sort: 'Graševina, Rajnski rizling, Traminac', region: 'Hrvatska, Međimurje', type: 'bijelo' }, year: '2023', alcohol: '12,5', price: 'p2' });
      });
      await p.waitForTimeout(2400);
      await shot(p, `s-${w}-${text}`);
      const top = await p.evaluate((w) => {
        const out = [];
        const box = (el) => { const r = document.createRange(); r.selectNodeContents(el); const q = [...r.getClientRects()].filter((x) => x.width); return { l: Math.min(...q.map((x) => x.left)), r: Math.max(...q.map((x) => x.right)), t: Math.min(...q.map((x) => x.top)), b: Math.max(...q.map((x) => x.bottom)), n: q }; };
        const rows = [...document.querySelectorAll('[data-pero="polje"]')].filter((e) => !e.closest('[inert]') && e.getBoundingClientRect().height).map((e) => ({ e, text: e.textContent.slice(0, 24), ...box(e) })).sort((a, b) => a.t - b.t);
        for (const q of rows) if (q.l < 0 || q.r > w - 4) out.push(`„${q.text}” izvan zaslona (${Math.round(q.r)})`);
        // (osnovne crte redaka: slova susjednih redaka smiju se jedva dotaknuti, ne preklopiti)
        for (let i = 1; i < rows.length; i++) {
          const a = rows[i - 1];
          const size = parseFloat(getComputedStyle(rows[i].e).fontSize);
          if (rows[i].e.getBoundingClientRect().top < a.e.getBoundingClientRect().bottom - 0.5) out.push(`„${a.text}” i „${rows[i].text}” se preklapaju`);
          if (rows[i].n[0].bottom - a.n[a.n.length - 1].bottom < size * 1.05) out.push(`„${a.text}” i „${rows[i].text}” preblizu`);
        }
        return { out, n: rows.length };
      }, w);
      const titles = await p.evaluate((w) => {
        const out = [];
        let n = 0;
        for (const e of document.querySelectorAll('[data-pero="naslov"]')) {
          const page = e.closest('[data-ring] > *') || document.body;
          const x0 = page.getBoundingClientRect().left;
          const r = document.createRange();
          r.selectNodeContents(e);
          const q = [...r.getClientRects()].filter((x) => x.width);
          if (!q.length) continue;
          n++;
          const right = Math.max(...q.map((x) => x.right)) - x0;
          const left = Math.min(...q.map((x) => x.left)) - x0;
          const icon = e.closest('[data-savjet="naziv"]')?.querySelector('[data-bocica]')?.getBoundingClientRect();
          if (left < 4 || right > w - 4) out.push(`„${e.textContent}” izvan zaslona`);
          if (icon && (icon.left - x0 < right + 2 || icon.right - x0 > w)) out.push(`„${e.textContent}” i ikona (${Math.round(right)} / ${Math.round(icon.left - x0)}–${Math.round(icon.right - x0)})`);
        }
        return { out: [...new Set(out)], n };
      }, w);
      say(!top.out.length && !titles.out.length, `${w} px, slova ${text} %: ${top.n} redaka na vrhu, ${titles.n} naziva`, [...top.out, ...titles.out].join('; '));
      say(!p.errors.length, '  bez grešaka na stranici', p.errors.join(' | '));
      await p.context().close();
    }
  }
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
