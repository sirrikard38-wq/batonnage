// node glatko.js <scene> [usporenje=4]: trajanje sličica u mirovanju, pri otvaranju i pri spremanju (procesor usporen kao stariji mobitel)
const { chromium } = require('playwright');
const [, , SC = '1,2', SP = 4] = process.argv;
(async () => {
  const b = await chromium.launch();
  for (const sc of SC.split(',')) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await ctx.newPage(), c = await ctx.newCDPSession(p);
    await p.goto('http://localhost:8799/#' + sc); await p.waitForFunction(() => window.__plan); await p.waitForTimeout(700); await c.send('Emulation.setCPUThrottlingRate', { rate: +SP }); await p.waitForTimeout(300);
    const m = await p.evaluate(async () => {
      const mj = (ms) => new Promise((r) => { const t = [], z = [], k = window.kadar; let s = null, a = null; const f = (x) => { if (s === null) s = x; if (a !== null) t.push(x - a); a = x; if (x - s < ms) requestAnimationFrame(f); else r(t); }; requestAnimationFrame(f); void k; void z; });
      const js = () => { const t0 = performance.now(); for (let i = 0; i < 20; i++) window.__kadar(performance.now() + i * 16); return (performance.now() - t0) / 20; };
      const q = window.__plan, o = {}, sr = (t) => { const s = [...t].sort((x, y) => x - y); return [Math.round(s[s.length >> 1] * 10) / 10, Math.round(s[Math.floor(s.length * 0.95)] * 10) / 10, Math.round(s[s.length - 1])]; };
      o.mir = sr(await mj(1600)); q.otvori('k3'); o.otv = sr(await mj(1200)); q.zatvori(); await mj(900); q.spremi(VINO[q.M.ladica[0]], 'k2'); o.spremi = sr(await mj(1500)); void js; return o;
    });
    console.log(sc, 'srednja/95 %/najdulja ms  mirno', m.mir.join('/'), ' otvaranje', m.otv.join('/'), ' spremanje', m.spremi.join('/')); await ctx.close();
  }
  await b.close();
})();
