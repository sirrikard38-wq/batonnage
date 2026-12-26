// Film brisanja: film.js <mjesto> <10|20> <mapa> <gumb> [potvrda] [razmak ms] [broj] [x,y,š,v]
const { chromium } = require('playwright');
const fs = require('fs');
const [, , I, K, M, SEL, POT = '', RAZ = '120', N = '18', KADAR = ''] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.mkdirSync(M, { recursive: true });
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 763 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'hr-HR' });
  const p = await c.newPage();
  p.on('pageerror', (e) => console.log('GREŠKA', e.message.slice(0, 220)));
  await p.goto('http://localhost:8797/'); await p.waitForFunction(() => window.__ikone && document.querySelector('#st.tu'), null, { timeout: 25000 }); await wait(700);
  await p.evaluate((k) => window.__ikone.stavi(+k), K); await p.evaluate((n) => window.__ikone.idi(+n), I); await wait(2800);
  const naci = (q) => p.evaluate((x) => { const e = [...document.querySelectorAll(x)].find((y) => y.getClientRects().length && !y.closest('[inert]')); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q);
  if (POT) { const r = await naci('#root ' + SEL); await p.touchscreen.tap(r[0], r[1]); await wait(500); }
  const r = await naci(POT ? '#root ' + POT : SEL.startsWith('.st') ? SEL : '#root ' + SEL); console.log('gumb', r);
  // tekst na zaslonu u svakoj sličici (za bljesak „nije pronađeno”)
  await p.evaluate(() => { const o = (window.__tx = []); const t0 = performance.now(); const f = () => { const s = [...document.querySelectorAll('#root *')].filter((e) => e.children.length === 0 && /nije pronađen/i.test(e.textContent || '') && e.getClientRects().length); if (s.length) { let op = 1; for (let e = s[0]; e; e = e.parentElement) op *= +getComputedStyle(e).opacity; o.push(Math.round(performance.now() - t0) + ':' + op.toFixed(2)); } if (performance.now() - t0 < 4000) requestAnimationFrame(f); }; f(); });
  const s = await c.newCDPSession(p); const slike = []; s.on('Page.screencastFrame', (f) => { slike.push([f.metadata.timestamp, f.data]); s.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await s.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 }); await wait(150);
  const t0 = Date.now() / 1000; await p.touchscreen.tap(r[0], r[1]); await wait(+RAZ * +N + 400); await s.send('Page.stopScreencast');
  for (let i = 0; i < +N; i++) { const t = t0 + (i * +RAZ) / 1000; const f = slike.filter((x) => x[0] <= t + 0.005).pop() || slike[0]; fs.writeFileSync(`${M}/${String(i).padStart(2, '0')}.png`, Buffer.from(f[1], 'base64')); }
  console.log('sličica', slike.length, '| „nije pronađeno”:', (await p.evaluate(() => window.__tx)).slice(0, 30).join(' ') || 'nema');
  await b.close();
})();
