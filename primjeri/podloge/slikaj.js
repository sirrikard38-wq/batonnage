// Slike primjera: node slikaj.js <mapa> <š> <v> [vino] [podloge zarezom]
const { chromium } = require('playwright'); const fs = require('fs');
const [, , OUT = 's', W = 390, H = 844, VINO = '', KOJE = '0,1,2,3,4,5,6,7,8,9,10', DPR = 2] = process.argv;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +DPR, hasTouch: true, isMobile: true, locale: 'hr-HR' });
  const p = await ctx.newPage(); const g = [];
  p.on('pageerror', (e) => g.push(e.message.slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) g.push(m.text().slice(0, 200)); });
  await p.goto('http://localhost:8798/'); await p.waitForFunction(() => window.__podloge, null, { timeout: 20000 }); await p.waitForTimeout(3800);
  if (VINO) { await p.evaluate((v) => window.__podloge.vino(v), VINO); await p.waitForTimeout(1100); }
  for (const k of KOJE.split(',')) { await p.evaluate((i) => window.__podloge.stavi(i), +k); await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/${String(k).padStart(2, '0')}${VINO ? '-' + VINO : ''}.png` }); }
  console.log('greške:', JSON.stringify(g)); await b.close();
})();
