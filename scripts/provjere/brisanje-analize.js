// Brisanje spremljene analize („Obriši analizu” → „Sigurno obrisati?”): dok se stranica zatvara mora ostati ono što je na
// njoj bilo, a ne poruka „Vino nije pronađeno” (26. 12. 2026.: poruka se vidjela dok stranica nestaje).
// U svakoj sličici traži tu poruku i pazi da gumb i ostatak stranice ne nestanu prije nego što se stranica ugasi; zatim
// provjeri da je obrisana samo ta analiza i da ekran ispod prima dodir. Slučajevi: iz Podruma, sa stranice vina i dvostruki
// brzi dodir na potvrdu.
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/brisanje-analize.js <port> [ispis]   (~35 s)
const { chromium } = require('playwright');
const PORT = process.argv[2] || 8767;
const ISPIS = process.argv.includes('ispis');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const say = (ok, name, more = '') => {
  if (!ok) bad++;
  console.log((ok ? 'OK     ' : 'GREŠKA ') + name + (more ? ' | ' + more : ''));
};
/** Prvi vidljiv i dostupan element koji odgovara izboru i tekstu; vrati mu sredinu. */
const find = ([sel, text, scroll]) => {
  const e = [...document.querySelectorAll('#root ' + sel)].find((x) => x.getClientRects().length && !x.closest('[inert]') && (!text || (x.textContent || '').includes(text)));
  if (!e) return null;
  // (samo lista: `scrollIntoView` pomakne i skriveni okvir kruga kategorija)
  if (scroll) {
    let s = e.parentElement;
    while (s && !(/auto|scroll/.test(getComputedStyle(s).overflowY) && s.scrollHeight > s.clientHeight + 1)) s = s.parentElement;
    if (s) s.scrollTop += e.getBoundingClientRect().top - innerHeight * 0.55;
  }
  const r = e.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};
(async () => {
  const b = await chromium.launch();
  const run = async (name, { fromWine, twice }) => {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'hr-HR' })).newPage();
    p.on('pageerror', (e) => say(false, name + ': greška', e.message.slice(0, 200)));
    const tap = async (sel, text) => {
      if (!(await p.evaluate(find, [sel, text, true]))) return false;
      await wait(250);
      const r = await p.evaluate(find, [sel, text, false]);
      await p.touchscreen.tap(r[0], r[1]);
      return true;
    };
    await p.addInitScript(() => sessionStorage.setItem('bt-skip-intro', '1'));
    await p.goto(`http://localhost:${PORT}/batonnage/`);
    await p.waitForFunction(() => window.__bat && window.__bat.useApp.persist.hasHydrated() && document.querySelector('[data-savjet="kartica-podrum"]'), null, { timeout: 20000 });
    await wait(2500);
    await p.evaluate(() => {
      const some = window.__bat.DEMO_REVIEWS.filter((r) => r.wineId === 'demo-plavac' || r.wineId === 'demo-teran');
      const pick = [some.find((r) => r.wineId === 'demo-plavac'), some.find((r) => r.wineId === 'demo-teran')];
      window.__bat.useApp.setState({ hints: false, tiltPref: false, myReviews: pick.map((r, i) => ({ ...r, id: 'moja-' + i, mine: true, public: true, createdAt: Date.now() - i * 864e5, updatedAt: Date.now() - i * 864e5 })) });
    });
    if (fromWine) {
      await tap('[data-savjet="kartica-trazi"]'); await wait(900);
      if (!(await tap('[role=button]', 'Plavac mali'))) return say(false, name, 'nema vina u popisu');
      await wait(2200);
    } else {
      await tap('[data-savjet="kartica-podrum"]'); await wait(900);
    }
    if (!(await tap('[role=button]', fromWine ? 'Uredi' : 'Plavac mali'))) return say(false, name, 'nema analize u popisu');
    await wait(1800);
    if (!/\/analiza\/moja-0/.test(p.url())) return say(false, name, 'otvorilo se ' + p.url());
    await tap('[aria-label^="Zaključno"]'); await wait(900);
    if (!(await tap('[aria-label="Obriši analizu"]'))) return say(false, name, 'nema gumba „Obriši analizu”');
    await wait(350);
    await p.evaluate(() => {
      const btn = [...document.querySelectorAll('#root [aria-label^="Sigurno obrisati"]')].find((x) => x.getClientRects().length);
      const o = (window.__f = []);
      const t0 = performance.now();
      const op = (e) => { let k = e && e.isConnected && e.getClientRects().length ? 1 : 0; for (; k && e; e = e.parentElement) k *= +getComputedStyle(e).opacity; return k; };
      const step = () => {
        const msg = [...document.querySelectorAll('#root *')].filter((e) => !e.children.length && /Vino nije pronađeno/.test(e.textContent || ''));
        o.push([Math.round(performance.now() - t0), +op(btn).toFixed(2), Math.max(0, ...msg.map(op))]);
        if (performance.now() - t0 < 1700) requestAnimationFrame(step);
      };
      step();
    });
    const r = await p.evaluate(find, ['[aria-label^="Sigurno obrisati"]', '', false]);
    await p.touchscreen.tap(r[0], r[1]);
    if (twice) await p.touchscreen.tap(r[0], r[1]);
    await wait(2000);
    const f = await p.evaluate(() => window.__f);
    const msg = f.filter((x) => x[2] > 0.02);
    say(!msg.length, name + ': bez poruke „Vino nije pronađeno”', msg.length ? `vidi se od ${msg[0][0]} do ${msg[msg.length - 1][0]} ms` : '');
    // gumb se smije samo stišavati zajedno sa stranicom (gasi se ~200 ms, najbrže oko 1 % u ms); nagli nestanak je ≥ 3 % u ms
    const drop = Math.max(...f.slice(1).map((x, i) => (100 * (f[i][1] - x[1])) / Math.max(16, x[0] - f[i][0])));
    say(drop <= 1.8, name + ': sadržaj se stiša sa stranicom', `najbrže ${drop.toFixed(2)} % u ms`);
    if (ISPIS) console.log(f.filter((x) => x[1] < 1).slice(0, 25).map((x) => x[0] + ':' + x[1]).join(' '));
    const left = await p.evaluate(() => window.__bat.useApp.getState().myReviews.map((x) => x.id).join());
    say(left === 'moja-1', name + ': obrisana je samo ta analiza', left);
    say(fromWine ? /\/vino\//.test(p.url()) : /\/podrum/.test(p.url()), name + ': vraća na prethodni ekran', p.url().replace(/^.*batonnage/, ''));
    if (!fromWine) {
      await tap('[data-savjet="kartica-trazi"]'); await wait(700);
      say(/\/trazi/.test(p.url()), name + ': ekran ispod prima dodir');
    }
    await p.close();
  };
  await Promise.all([run('iz Podruma', {}), run('sa stranice vina', { fromWine: true }), run('dvostruki dodir', { twice: true })]);
  await b.close();
  console.log(bad ? 'PALO: ' + bad : 'SVE U REDU');
  process.exit(bad ? 1 : 0);
})();
