// Simbol Vinske akademije (AcademyMark.tsx, bg/simbol.ts) na STRESS gradnji:
//   node scripts/provjere/simbol.js <port> <1|2|3> [širina = 390] [slova % = 10] [visina = 844] [puna] [mapa=…]
// 1 = crtež: 1–6 znamenki stane u čašu, ništa nije odrezano ni ne dira susjede, promjena pred očima je glatka, u Podrumu više nema
//     natpisa, a u postavkama se bira samo oblik kviza (~35 s);
// 2 = vino: vodoravno u svakom nagibu (i preko 180°), zaljulja se i smiri, ne izlazi iz čaše; kad miruje, kad je simbol izvan zaslona ili
//     na drugoj kartici ne crta se ništa; uz smanjeno kretanje stoji (~45 s);
// 3 = mali simbol uz opis podkategorije (ljulja se isto kao čaša u pozadini, otvara svoj odlomak) i povratak iz akademije strelicom i
//     prstom s ruba: broj je gotov prije nego što se Podrum vidi (~45 s).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const [PORT = '8783', PART = '1', ...rest] = process.argv.slice(2);
const nums = rest.filter((x) => /^\d+$/.test(x)).map(Number);
const [W = 390, TEXT = 10, H = 844] = nums;
const FULL = rest.includes('puna');
const OUT = (rest.find((x) => x.startsWith('mapa=')) || '').slice(5);
if (OUT) fs.mkdirSync(OUT, { recursive: true });
let bad = 0;
const say = (ok, what, info = '') => {
  if (!ok) bad++;
  console.log(ok ? 'u redu ' : 'GREŠKA ', what, info === '' ? '' : `(${info})`);
};
const deg = (r) => (r * 180) / Math.PI;
// razlika dvaju kutova u stupnjevima, najkraćim putem
const off = (a, b) => { const d = a - b; return Math.abs(d - Math.round(d / 360) * 360); };

(async () => {
  const b = await chromium.launch();
  const open = async (path, { calm = false, phone = false, state = {} } = {}) => {
    // (povlačenje s ruba vodi aplikacija samo na iPhoneu)
    const ctx = await b.newContext({ ...(phone ? { userAgent: devices['iPhone 13'].userAgent } : {}), viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: calm ? 'reduce' : 'no-preference' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => say(false, 'greška u aplikaciji', String(e).slice(0, 200)));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|404/.test(m.text())) say(false, 'greška u konzoli', m.text().slice(0, 200)); });
    await p.addInitScript(() => {
      sessionStorage.setItem('bt-skip-intro', '1');
      window.__savjeti = { only: 'nema' };
      window.__roll = 0;
      // mobitel okrenut za toliko stupnjeva oko osi kroz zaslon (+ = udesno, 180 = naopako)
      setInterval(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 90 - Math.abs(window.__roll), gamma: window.__roll < 0 ? -89.9 : 89.9 })), 25);
    });
    await p.goto(`http://localhost:${PORT}/batonnage${path}`, { waitUntil: 'load' });
    await p.waitForFunction(() => window.__bat, null, { timeout: 20000 });
    await p.evaluate((s) => window.__bat.useApp.setState(s), { hints: false, guideSeen: true, textScale: TEXT, traziPlain: !FULL, podrumShape: 'oak', ...state });
    await p.waitForTimeout(2600);
    return p;
  };
  const big = (p) => p.evaluate(() => window.__simbol.big());
  const mini = (p) => p.evaluate(() => window.__simbol.mini());
  const roll = (p, r) => p.evaluate((x) => (window.__roll = x), r);
  const shot = async (p, name, sel = '[data-savjet="akademija"]') => {
    if (!OUT) return;
    const r = await p.evaluate((s) => { const q = [...document.querySelectorAll(s)].filter((e) => !e.closest('[inert]')).pop().getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }, sel);
    await p.screenshot({ path: `${OUT}/${name}.png`, clip: { x: Math.max(0, r[0] - 130), y: Math.max(0, r[1] - 90), width: Math.min(260, W), height: 180 } });
  };
  /** Platno simbola: gdje su znamenke, vino i zlatni obris (u pikselima platna). */
  const pixels = (p) => p.evaluate(() => {
    const el = [...document.querySelectorAll('[data-savjet="akademija"]')].pop();
    const cv = el.querySelector('canvas');
    const { width: w, height: h } = cv;
    const d = cv.getContext('2d').getImageData(0, 0, w, h).data;
    const near = (i, c, t) => d[i + 3] > 200 && Math.abs(d[i] - c[0]) <= t && Math.abs(d[i + 1] - c[1]) <= t && Math.abs(d[i + 2] - c[2]) <= t;
    const gold = [240, 194, 123];
    const mid = w >> 1;
    let ink = 0, leak = 0, wine = 0, gap = 1e9, edge = 0;
    // unutrašnjost čaše: sve do čega se od sredine znamenaka dođe bez prelaska zlatnog obrisa
    const inside = new Uint8Array(w * h);
    const go = [Math.round(h * 0.5) * w + mid];
    while (go.length) {
      const q = go.pop();
      if (q < 0 || q >= w * h || inside[q] || near(q * 4, gold, 60)) continue;
      inside[q] = 1;
      const x = q % w;
      if (x) go.push(q - 1);
      if (x < w - 1) go.push(q + 1);
      go.push(q - w, q + w);
    }
    const open = inside[0];
    for (let y = 0; y < h; y++) {
      let L = -1, R = -1;
      // stijenke čaše u tom retku: prvo zlato od sredine ulijevo i udesno (kapa, stalak i znamenke u sredini ne smetaju)
      for (let x = mid; x >= 0; x--) if (near((y * w + x) * 4, gold, 26)) { L = x; break; }
      for (let x = mid; x < w; x++) if (near((y * w + x) * 4, gold, 26)) { R = x; break; }
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if ((!x || !y || x === w - 1 || y === h - 1) && d[i + 3] > 8) edge++;
        if (near(i, [245, 237, 230], 12)) { ink++; if (L >= 0) gap = Math.min(gap, x - L); if (R >= 0) gap = Math.min(gap, R - x); }
        if (near(i, [126, 32, 54], 3)) { wine++; if (!inside[y * w + x]) leak++; }
      }
    }
    return { ink, wine, leak: open ? -1 : leak, edge, gap: gap / (w / parseFloat(cv.style.width)) };
  });

  if (PART === '1') {
    const p = await open('/podrum', { state: { studySeconds: 7 } });
    await p.evaluate(() => [...document.querySelectorAll('[data-savjet="akademija"]')].pop().scrollIntoView({ block: 'center' }));
    for (const v of [7, 42, 356, 4812, 12345, 123456]) {
      // (gleda se svaka sličica: broj i širina idu glatko do nove vrijednosti)
      const film = await p.evaluate((v) => new Promise((ok) => {
        const out = []; const t0 = performance.now();
        window.__bat.useApp.setState({ studySeconds: v });
        const f = (t) => { out.push(window.__simbol.big().n); if (t - t0 < 3000) requestAnimationFrame(f); else ok(out); };
        requestAnimationFrame(f);
      }), v);
      const step = Math.max(...film.slice(1).map((n, i) => Math.abs(n - film[i])));
      const s = await big(p);
      const q = await pixels(p);
      const g = await p.evaluate(() => {
        const r = (m) => [...document.querySelectorAll(`[data-savjet="${m}"]`)].pop().getBoundingClientRect();
        const a = r('akademija'), k = r('kviz'), c = r('cep');
        return { left: a.left, right: innerWidth - a.right, down: k.top - a.bottom, up: a.top - c.bottom, w: a.width, h: a.height, mid: Math.abs((a.left + a.right) / 2 - innerWidth / 2), label: [...document.querySelectorAll('[data-savjet="akademija"]')].pop().getAttribute('aria-label') };
      });
      const d = String(v).length;
      say(s.shown === v && s.n === d, `${v}: broj i širina`, `širina za ${s.n}, najveći korak ${step.toFixed(3)} znamenke`);
      say(step <= 0.25, `${v}: širi se glatko`);
      say(q.ink > 60 * d && q.gap >= 1.5, `${v}: znamenke stanu u čašu`, `do stijenke ${q.gap.toFixed(1)} px`);
      say(!q.edge && !q.leak, `${v}: crtež nije odrezan`, `rub ${q.edge}, vino izvan čaše ${q.leak}`);
      say(g.left >= 8 && g.right >= 8 && g.down >= 8 && g.up >= 0 && g.mid < 1 && g.w >= 44 && g.h >= 44, `${v}: mjesto u Podrumu`, `${Math.round(g.w)} × ${Math.round(g.h)}, do čepa ${Math.round(g.up)}, do kviza ${Math.round(g.down)}`);
      say(new RegExp(`: ${v} s$`).test(g.label), `${v}: naziv za čitač zaslona`, g.label);
      await shot(p, `znamenke-${d}`);
    }
    const text = await p.evaluate(() => [...document.querySelectorAll('div,span')].filter((e) => !e.childElementCount && /akademij|academy|vrijeme učenja/i.test(e.textContent) && e.checkVisibility({ visibilityProperty: true })).map((e) => e.textContent));
    say(!text.length, 'u Podrumu nema natpisa akademije', text.join(' | '));
    await p.evaluate(() => [...document.querySelectorAll('[data-savjet="postavke"]')].pop().click());
    await p.waitForTimeout(2200);
    const set = await p.evaluate(() => {
      const live = (e) => e.checkVisibility({ visibilityProperty: true });
      const head = [...document.querySelectorAll('[role=heading],h1,h2,h3,div[dir=auto]')].filter((e) => !e.childElementCount && live(e)).map((e) => e.textContent);
      return { old: head.filter((t) => /akademij|academy/i.test(t)), quiz: head.filter((t) => t === 'Kviz').length, picks: [...document.querySelectorAll('[aria-label^="Kviz: "]')].map((e) => ({ l: e.getAttribute('aria-label').slice(6), h: e.getBoundingClientRect().height })) };
    });
    say(!set.old.length && set.quiz === 1, 'postavke: samo „Kviz”, bez akademije', set.old.join(' | '));
    say(set.picks.map((x) => x.l).join() === 'Ogrlica,Hrastov list,Vrpca,Boca,Medalja,Nasumično', 'postavke: pet oblika kviza i „Nasumično”', set.picks.map((x) => `${x.l} ${Math.round(x.h)}`).join(', '));
    if (OUT) { await p.evaluate(() => document.querySelector('[aria-label="Kviz: Hrastov list"]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/postavke.png` }); }
  }

  if (PART === '2') {
    const p = await open('/podrum', { state: { studySeconds: 4812 } });
    await p.evaluate(() => [...document.querySelectorAll('[data-savjet="akademija"]')].pop().scrollIntoView({ block: 'center' }));
    await p.waitForTimeout(500);
    // naglo nagnut mobitel: vino prebaci preko, pa se smiri vodoravno
    const swing = await p.evaluate(() => new Promise((ok) => {
      const out = []; const t0 = performance.now(); window.__roll = 30;
      const f = (t) => { out.push((window.__simbol.big().angle * 180) / Math.PI); if (t - t0 < 2600) requestAnimationFrame(f); else ok(out); };
      requestAnimationFrame(f);
    }));
    const top = Math.max(...swing);
    say(top > 31 && top < 50, 'vino se zaljulja preko vodoravnog', `najviše ${top.toFixed(1)}° pri nagibu 30°`);
    say(Math.max(...swing.slice(1).map((a, i) => Math.abs(a - swing[i]))) < 9, 'ljulja se glatko, bez skoka');
    for (const r of [30, -30, 60, -90, 135, 175, -175, -120, -45, 0]) {
      await roll(p, r);
      await p.waitForTimeout(2300);
      const s = await big(p);
      const q = await pixels(p);
      say(off(deg(s.angle), r) < 1.2, `nagib ${r}°: površina je vodoravna`, `${(deg(s.angle) - 360 * Math.round((deg(s.angle) - r) / 360)).toFixed(1)}°`);
      say(!q.leak && !q.edge && q.wine > 300, `nagib ${r}°: vino ostaje u čaši`, `izvan ${q.leak}`);
      if (Math.abs(r) <= 90) await shot(p, `nagib-${r}`);
    }
    // miruje: ništa se ne crta
    await p.waitForTimeout(5200);
    const a = await big(p); await p.waitForTimeout(1500); const z = await big(p);
    say(a.paints === z.paints, 'mobitel miruje: ne crta se ništa', `${z.paints - a.paints} crtanja u 1,5 s`);
    // izvan zaslona i na drugoj kartici
    await p.evaluate(() => { const e = document.createElement('div'); Object.assign(e.style, { height: '2400px', flexShrink: 0 }); const x = [...document.querySelectorAll('[data-savjet="akademija"]')].pop(); let s = x.parentElement; while (s && !(/auto|scroll/.test(getComputedStyle(s).overflowY) && s.clientHeight > 300)) s = s.parentElement; s.appendChild(e); s.scrollTop = 1600; });
    await p.waitForTimeout(500);
    const o0 = await big(p); await roll(p, 25); await p.waitForTimeout(900); const o1 = await big(p);
    say(!o1.seen && o1.paints === o0.paints, 'izvan zaslona se ne crta', `${o1.paints - o0.paints}`);
    await p.evaluate(() => [...document.querySelectorAll('[data-savjet="akademija"]')].pop().scrollIntoView({ block: 'center' }));
    await p.waitForTimeout(2000);
    say(off(deg((await big(p)).angle), 25) < 1.2, 'kad se vrati na zaslon, vino opet prati mobitel');
    await p.evaluate(() => document.querySelector('[data-savjet="kartica-trazi"]').click());
    await p.waitForTimeout(1400);
    const t0 = await big(p); await roll(p, -25); await p.waitForTimeout(900); const t1 = await big(p);
    say(t1.paints === t0.paints, 'na drugoj kartici se ne crta', `${t1.paints - t0.paints}`);
    await p.context().close();
    const c = await open('/podrum', { calm: true, state: { studySeconds: 356 } });
    await roll(c, 40); await c.waitForTimeout(1200);
    const s = await big(c);
    say(Math.abs(s.angle) < 0.002 && s.shown === 356, 'uz smanjeno kretanje vino stoji vodoravno', `${deg(s.angle).toFixed(2)}°`);
  }

  if (PART === '3') {
    const p = await open('/');
    await p.evaluate(() => window.__bat.useApp.getState().startNewReview());
    await p.waitForTimeout(3000);
    const titles = () => p.evaluate(() => [...document.querySelectorAll('[data-item] [data-savjet="naziv"]')].filter((e) => !e.closest('[inert]')).slice(0, 2).forEach((e) => e.click()));
    await titles();
    await p.waitForTimeout(1500);
    const info = await p.evaluate(() => [...document.querySelectorAll('[data-simbol="mali"]')].filter((e) => !e.closest('[inert]')).map((e) => { const r = e.parentElement.getBoundingClientRect(); return { l: e.parentElement.getAttribute('aria-label'), w: Math.round(r.width), h: Math.round(r.height), text: e.parentElement.innerText.trim() }; }));
    say(info.length === 2 && info.every((x) => x.w >= 44 && x.h >= 44 && !x.text && /^Vinska akademija: ./.test(x.l)), 'mali simbol uz opise, bez riječi', info.map((x) => `${x.l} ${x.w} × ${x.h}`).join(', '));
    await p.evaluate(() => [...document.querySelectorAll('[data-simbol="mali"]')].find((e) => !e.closest('[inert]')).scrollIntoView({ block: 'center' }));
    for (const r of [20, -35]) {
      await roll(p, r);
      await p.waitForTimeout(2300);
      const m = await mini(p);
      const glass = await p.evaluate(() => window.__vino().ea);
      say(off(deg(m.angle), r) < 1.2 && off(deg(m.angle), deg(glass)) < 2, `mali simbol, nagib ${r}°: isto kao čaša u pozadini`, `${deg(m.angle).toFixed(1)}° i ${deg(glass).toFixed(1)}°`);
      await shot(p, `mali-${r}`, '[data-simbol="mali"]');
    }
    await roll(p, 0);
    const name = info[0].l.replace(/^[^:]+: /, '');
    await p.evaluate(() => [...document.querySelectorAll('[data-simbol="mali"]')].find((e) => !e.closest('[inert]')).parentElement.click());
    await p.waitForTimeout(1500);
    const at = await p.evaluate(() => location.pathname + location.search);
    say(/\/skola\?.*s=/.test(at), `dodir na mali simbol otvara odlomak „${name}”`, at);
    await p.context().close();

    // povratak iz akademije: od trenutka kad se Podrum počne vidjeti broj se više ne mijenja
    const q = await open('/podrum', { phone: true, state: { studySeconds: 97 } });
    const cdp = await q.context().newCDPSession(q);
    const film = (ms) => q.evaluate((ms) => new Promise((ok) => {
      const mark = [...document.querySelectorAll('[data-savjet="akademija"]')].pop();
      // koliko se gornji zaslon još vidi: od naslova stranice do korijena najmanja prozirnost i najveći pomak
      const back = [...document.querySelectorAll('[aria-label="Natrag"]')].pop();
      const out = []; const t0 = performance.now();
      const f = (t) => {
        let o = 1, x = 0;
        for (let e = back; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); o = Math.min(o, +s.opacity); if (s.transform !== 'none') x = Math.max(x, new DOMMatrix(s.transform).m41); }
        out.push({ t: Math.round(t - t0), v: window.__simbol.big().shown, open: !back.isConnected || o < 0.98 || x > 2, n: window.__simbol.big().n, seen: !!mark.isConnected });
        if (t - t0 < ms) requestAnimationFrame(f); else ok(out);
      };
      requestAnimationFrame(f);
    }), ms);
    const judge = async (what, frames, before) => {
      const open = frames.findIndex((f) => f.open);
      const after = frames.slice(open);
      const real = await q.evaluate(() => Math.floor(window.__bat.useApp.getState().studySeconds));
      say(open >= 0 && after.every((f) => f.v === after[0].v && f.n === after[0].n), `${what}: broj je gotov prije nego što se Podrum vidi`, `${before} → ${after[0]?.v}, vidi se od ${frames[open]?.t} ms`);
      say(after[after.length - 1].v === real && real >= before + 3, `${what}: broj odgovara vremenu učenja`, `${real}`);
    };
    const enter = async () => { await q.evaluate(() => [...document.querySelectorAll('[data-savjet="akademija"]')].pop().click()); await q.waitForTimeout(6700); };
    await enter();
    let go = film(1500); await q.waitForTimeout(150);
    await q.evaluate(() => [...document.querySelectorAll('[aria-label="Natrag"]')].pop().click());
    await judge('strelica natrag', await go, 97);
    await shot(q, 'povratak');
    const was = (await big(q)).shown;
    await enter();
    go = film(2200); await q.waitForTimeout(150);
    const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 420 }] });
    await touch('touchStart', 4);
    for (let i = 1; i <= 16; i++) { await touch('touchMove', 4 + i * W * 0.045); await q.waitForTimeout(22); }
    await touch('touchEnd', 0);
    await judge('povlačenje s ruba', await go, was);
    say(await q.evaluate(() => /podrum$/.test(location.pathname)), 'vratilo se na Podrum');
  }

  await b.close();
  console.log(bad ? `GREŠAKA: ${bad}` : 'SVE U REDU');
  process.exit(bad ? 1 : 0);
})();
