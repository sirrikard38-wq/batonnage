// node tekst.js <š> <v> <scene> – u svakom stanju mjeri tekst: manji od 13 px, izlazi preko ruba, preklapa se s drugim
const { chromium } = require('playwright'); const fs = require('fs');
const [, , W = 390, H = 844, SC = '1,2,3,4,5,6,7,8,9,10'] = process.argv;
const PUNO = fs.readFileSync(__dirname + '/slikaj.js', 'utf8').match(/if \(v === 'puno'\) (\{.*?\n?.*?\}) *if \(v === '(?:dno|sva)'\)/s);
const mjeri = () => {
  const N = []; const R0 = document.getElementById('pozornica').getBoundingClientRect();
  const vid = (e) => { let o = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden') return 0; o *= +c.opacity; } return o; };
  const dodaj = (e, svg) => {
    const t = (e.textContent || '').trim(); if (!t) return; const o = vid(e); if (o < 0.25) return; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
    let s = parseFloat(getComputedStyle(e).fontSize); if (svg) { const m = e.getScreenCTM(); s *= Math.hypot(m.a, m.b); }
    N.push({ t: t.slice(0, 30), s: +s.toFixed(1), r: [r.left, r.top, r.right, r.bottom].map((q) => +q.toFixed(1)), svg, u: !!e.closest('#pozornica') });
  };
  document.querySelectorAll('svg text').forEach((e) => dodaj(e, true));
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const vidjeni = new Set(); while (w.nextNode()) { const p = w.currentNode.parentElement; if (!p || p.closest('svg,script,style') || vidjeni.has(p) || !w.currentNode.data.trim()) continue; vidjeni.add(p); dodaj(p, false); }
  const g = [];
  for (const n of N) {
    if (n.s < 12.9) g.push('SITNO ' + n.t + ' ' + n.s);
    if (!document.elementFromPoint) continue; const uTraci = !n.svg && !n.u;
    if (n.u && (n.r[0] < 1.5 || n.r[2] > innerWidth - 1.5)) g.push('RUB ' + n.t + ' ' + n.r[0] + '–' + n.r[2]);
  }
  const P = N.filter((n) => n.u); // (dva natpisa jedan preko drugog; isti natpis u dva sloja = isti tekst na istom mjestu)
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j]; if (a.t === b.t && Math.abs(a.r[0] - b.r[0]) < 4 && Math.abs(a.r[1] - b.r[1]) < 4) continue; const x = Math.min(a.r[2], b.r[2]) - Math.max(a.r[0], b.r[0]), y = Math.min(a.r[3], b.r[3]) - Math.max(a.r[1], b.r[1]); if (x > 2 && y > 0.32 * Math.min(a.r[3] - a.r[1], b.r[3] - b.r[1])) g.push(`PREKO ${a.t} / ${b.t} ${x.toFixed(0)}×${y.toFixed(0)}`); }
  return { g: [...new Set(g)], n: N.length, min: Math.min(...N.map((n) => n.s)), sirina: document.documentElement.scrollWidth };
};
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'hr-HR' });
  let zlo = 0;
  const radi = async (sc) => {
    const p = await ctx.newPage(), izl = []; p.on('pageerror', (e) => izl.push('GREŠKA ' + e.message.slice(0, 200)));
    await p.goto('http://localhost:8799/#' + sc); await p.waitForFunction(() => window.__plan, null, { timeout: 15000 }); await p.waitForTimeout(900);
    const S = { pregled: () => {}, otvoreno: () => __plan.otvori('k3'), zatvoreno: () => __plan.zatvori(), ime: () => { __plan.naPlus(); const u = document.getElementById('ime'); u.value = 'Vina za roštilj i prijatelje'; u.dispatchEvent(new Event('input')); }, biraj: () => { __plan.gotovoIme(); __plan.pocniBirati(VINO[__plan.M.ladica[0]]); }, vino: () => { __plan.A.biraj = null; __plan.prikazi(); __plan.otvori('k3'); setTimeout(() => { __plan.A.vino = __plan.M.kat.find((k) => k.id === 'k3').vina[1]; __plan.prikazi(); }, 500); } };
    for (const [ime, f] of Object.entries(S)) {
      await p.evaluate(`(${f.toString()})()`).catch((e) => izl.push(ime + ' STALO ' + e.message.slice(0, 120))); await p.waitForTimeout(ime === 'pregled' ? 200 : 1400);
      const r = await p.evaluate(mjeri); if (r.sirina > +W) r.g.push('ŠIRINA ' + r.sirina); if (r.g.length) { zlo += r.g.length; izl.push(ime + ': ' + r.g.join(' · ')); } if (ime === 'pregled') izl.unshift(`najmanje ${r.min} px, natpisa ${r.n}`);
      if (r.sirina > +W) zlo++;
    }
    console.log(sc, izl.join('\n   ')); await p.close();
  };
  const L = SC.split(','); for (let i = 0; i < L.length; i += 5) await Promise.all(L.slice(i, i + 5).map((x) => radi(x).catch((e) => { zlo++; console.log(x, 'STALO', e.message.slice(0, 200)); })));
  console.log(W + 'x' + H, zlo ? 'NE VALJA ' + zlo : 'SVE U REDU'); await b.close();
})();
