// Riječi kategorija u pozadinskoj čaši (vlasnik, 1. 1. 2027.: „neka se sve 4 kategorije upale zajedno … razmjerno sa time kako se riječ
// koja je trenutno kategorija na ekranu kada nestane tada se pojave sve 4 kategorije maksimalne svjetline”): u novoj analizi i na stranici
// vina, za sve četiri kategorije, koliko je naslova kategorije otišlo preko vrha zaslona toliko su riječi upaljene – a na slici pozadine sve
// četiri moraju biti jednako jasne. Uz to brzi zamah: svjetlina se ne smije promijeniti u jednoj sličici za više od petine.
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/rijeci-pozadine.js <port> [š = 390] [v = 844] [mapa za slike]   (~45 s)
const { chromium, devices } = require('playwright');
const [PORT = 8783, W = 390, H = 844, DIR = ''] = process.argv.slice(2);
let bad = 0;
const ok = (what, c, extra = '') => { if (!c) bad += 1; console.log(`${c ? 'u redu' : 'PAD   '} ${what} ${extra}`); };
const NAMES = ['Vidno', 'Mirisno', 'Okusno', 'Zaključno'];
const scroller = () => { const cv = [...document.querySelectorAll('canvas')].find((c) => c.style.top === '-40px' && c.getBoundingClientRect().width > 0 && !c.closest('[inert]')); let sc = cv; while (sc && !(sc.scrollHeight > sc.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement; return sc; };
async function measure(p, where) {
  let full = 0;
  for (const [c, n] of NAMES.entries()) {
    await p.evaluate(([n]) => { const e = [...document.querySelectorAll('[role=button]')].find((x) => x.getAttribute('aria-label') === n && !x.closest('[inert]')); e && e.click(); }, [n]);
    await p.waitForTimeout(1500);
    const r = await p.evaluate(async ([src]) => {
      const sc = new Function('return (' + src + ')()')(); const wait = (ms) => new Promise((g) => setTimeout(g, ms));
      const title = () => [...document.querySelectorAll('[data-naslov]')].find((e) => { const b = e.getBoundingClientRect(); return !e.closest('[inert]') && b.width > 0 && b.left >= -2 && b.right <= innerWidth + 2; });
      const y0 = sc.scrollTop; const b0 = title().getBoundingClientRect(); const at = b0.top + y0 - 0; const top = 0;
      const out = [];
      for (const f of [-0.6, 0, 0.25, 0.5, 0.75, 1, 1.5, 0.5, -0.6]) {
        sc.scrollTop = at - top + b0.height * f; await wait(900);
        const b = title().getBoundingClientRect(); const want = Math.max(0, Math.min(1, -b.top / b.height));
        out.push([want, window.__vino().words, Math.abs(sc.scrollTop - (at + b0.height * f)) < 2]);
      }
      return { out, h: b0.height, text: title().innerText.replace(/\s+/g, '') };
    }, [scroller.toString()]);
    const worst = Math.max(...r.out.map(([a, b]) => Math.abs(a - b)));
    // (na kratkoj stranici naslov ne može otići s vrha: tada se riječi i ne pale)
    if (r.out.some(([a]) => a > 0.99)) full += 1;
    ok(`${where}: ${n}`, worst < 0.08, r.out.map(([a, b]) => `${(a * 100).toFixed(0)}→${(b * 100).toFixed(0)}`).join(', '));
  }
  ok(`${where}: naslov je bar jednom otišao do kraja`, full > 0);
  // jednaka jasnoća: zabilježi čime su riječi nacrtane u istoj sličici
  const k = await p.evaluate(async ([src, names]) => {
    const sc = new Function('return (' + src + ')()')(); const wait = (ms) => new Promise((g) => setTimeout(g, ms));
    sc.scrollTop += 120; await wait(1200);
    const o = CanvasRenderingContext2D.prototype.fillText; const seen = {};
    CanvasRenderingContext2D.prototype.fillText = function (t, x, y) { if (names.includes(t)) seen[t] = [+this.globalAlpha.toFixed(3), this.fillStyle, this.font.split(' ')[1], Math.round(x), Math.round(y)]; return o.apply(this, arguments); };
    await wait(300); CanvasRenderingContext2D.prototype.fillText = o; return seen;
  }, [scroller.toString(), NAMES]);
  const v = Object.values(k);
  ok(`${where}: sve četiri nacrtane jednako jasno i istom bojom`, v.length === 4 && new Set(v.map((x) => x[0] + x[1])).size === 1 && v[0][0] > 0.42, JSON.stringify(k));
  // brzi zamah preko naslova: bez skoka
  const j = await p.evaluate(async ([src]) => {
    const sc = new Function('return (' + src + ')()')(); const t = [...document.querySelectorAll('[data-naslov]')].find((e) => { const b = e.getBoundingClientRect(); return !e.closest('[inert]') && b.width > 0 && b.left >= -2 && b.right <= innerWidth + 2; });
    const at = t.getBoundingClientRect().top + sc.scrollTop; const wait = (ms) => new Promise((g) => setTimeout(g, ms)); const res = [];
    for (const [a, b] of [[at - 150, at + 250], [at + 250, at - 150]]) {
      sc.scrollTop = a; await wait(1300); sc.scrollTop = b; let last = window.__vino().words; let tl = performance.now(); let m = 0; const t0 = tl;
      while (performance.now() - t0 < 1200) { await new Promise((g) => requestAnimationFrame(g)); const w = window.__vino().words; const n = performance.now(); m = Math.max(m, Math.abs(w - last) / Math.max(1, (n - tl) / 16.7)); last = w; tl = n; }
      res.push([+m.toFixed(3), +last.toFixed(3)]);
    }
    return res;
  }, [scroller.toString()]);
  ok(`${where}: brzi zamah, najveća promjena u sličici`, j.every(([m]) => m < 0.2) && j[0][1] > 0.97 && j[1][1] < 0.03, JSON.stringify(j));
}
(async () => {
  const b = await chromium.launch();
  const run = async (open, where) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: +W, height: +H }, deviceScaleFactor: 1 });
    const p = await ctx.newPage(); p.on('pageerror', (e) => { bad += 1; console.log('PAD greška na stranici: ' + e.message); });
    await p.addInitScript(() => { sessionStorage.setItem('bt-skip-intro', '1'); window.__savjeti = { only: 'nema' }; });
    await p.goto(`http://localhost:${PORT}/batonnage/`); await p.waitForTimeout(3300); await open(p); await measure(p, where);
    if (DIR) await p.screenshot({ path: `${DIR}/rijeci-${where.replace(/\s/g, '-')}-${W}.png` });
    await ctx.close();
  };
  await Promise.all([
    run(async (p) => {
      await p.evaluate(() => document.querySelector('[data-savjet="nova-casa"]').click()); await p.waitForTimeout(1200);
      await p.evaluate(() => { const { useApp, DEMO_REVIEWS } = window.__bat; useApp.getState().setDraft({ info: { name: 'Plavac', type: 'crno' }, type: 'crno', level: 3, values: DEMO_REVIEWS[0].values }); });
      await p.waitForTimeout(1500);
    }, 'analiza'),
    run(async (p) => { await p.evaluate(() => { const { useApp, DEMO_REVIEWS } = window.__bat; useApp.setState({ hints: false, myReviews: DEMO_REVIEWS.map((r) => ({ ...r, wineId: 'demo-plavac', level: 3 })) }); }); await p.waitForTimeout(600); await p.goto(`http://localhost:${PORT}/batonnage/vino/demo-plavac`); await p.waitForTimeout(4200); }, 'vino'),
  ]);
  console.log(bad ? `PAD: ${bad}` : 'Sve u redu.');
  await b.close(); process.exit(bad ? 1 : 0);
})();
