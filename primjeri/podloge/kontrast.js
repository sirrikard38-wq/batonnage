// Čitljivost: za svaku podlogu i vrstu vina snimi analizu bez slova, pa Python izračuna najslabiji kontrast ispod svake
// riječi. Usput: stoje li gumbi na istom mjestu u svih 10 podloga i je li koji tekst širi od svoje podloge.
// node kontrast.js <mapa> <š> <v> [slova %] [vina]
const { chromium } = require('playwright'); const fs = require('fs');
const [, , OUT = 'k', W = 390, H = 844, SLOVA = '', VINA = 'crno,bijelo,rose,pjenusavo,desertno'] = process.argv;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(); const g = [], sve = [];
  const radi = async (vino) => {
    const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'hr-HR' });
    const p = await ctx.newPage(); p.on('pageerror', (e) => g.push(vino + ': ' + e.message.slice(0, 200)));
    await p.goto('http://localhost:8798/'); await p.waitForFunction(() => window.__podloge, null, { timeout: 20000 }); await p.waitForTimeout(3600);
    if (SLOVA) { await p.evaluate((x) => window.__bat.useApp.setState({ textScale: +x }), SLOVA); await p.waitForTimeout(600); }
    await p.evaluate((v) => window.__podloge.vino(v), vino); await p.waitForTimeout(900);
    let prije = null;
    for (let k = 1; k <= 10; k++) {
      await p.evaluate((i) => window.__podloge.stavi(i), k); await p.waitForTimeout(620);
      const r = await p.evaluate(() => {
        const vid = (e) => e.getClientRects().length && !e.closest('[inert]') && !e.closest('#st');
        const out = [];
        for (const e of document.querySelectorAll('#root [role=button],#root [role=checkbox],#root [role=radio]')) {
          if (!vid(e) || ![...e.children].some((c) => c.style.zIndex === '-1' && c.hasAttribute('aria-hidden'))) continue;
          const q = e.getBoundingClientRect(); if (q.left < -1 || q.right > innerWidth + 1 || q.top < 0 || q.bottom > innerHeight - 74) continue;
          const t = [...e.querySelectorAll('[dir=auto]')].find((x) => x.textContent.trim()); if (!t) continue;
          const o = document.createRange(); o.selectNodeContents(t); const w = o.getBoundingClientRect();
          out.push({ t: t.textContent, g: [q.x, q.y, q.width, q.height].map((v) => +v.toFixed(1)), r: [w.x, w.y, w.width, w.height].map((v) => +v.toFixed(1)), c: getComputedStyle(t).color, o: getComputedStyle(e).opacity });
        }
        return out;
      });
      const mj = JSON.stringify(r.map((x) => [x.t, x.g])); if (prije && mj !== prije) g.push(`${vino} ${k}: gumbi nisu na istom mjestu`); prije = mj;
      const st = await p.addStyleTag({ content: '#root [dir=auto]{color:transparent!important;text-shadow:none!important}' });
      await p.waitForTimeout(260); const f = `${OUT}/${vino}-${k}.png`; await p.screenshot({ path: f }); await st.evaluate((e) => e.remove());
      sve.push({ vino, k, f, r });
    }
    await ctx.close();
  };
  const v = VINA.split(','); for (let i = 0; i < v.length; i += 3) await Promise.all(v.slice(i, i + 3).map((x) => radi(x).catch((e) => g.push(x + ' STALO: ' + e.message.slice(0, 200)))));
  fs.writeFileSync(`${OUT}/sve.json`, JSON.stringify(sve)); console.log('snimljeno', sve.length, 'gumba po slici ~', sve[0] && sve[0].r.length, 'greške:', JSON.stringify(g)); await b.close();
})();
