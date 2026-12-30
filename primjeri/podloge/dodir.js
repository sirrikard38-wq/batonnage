// Pravi dodiri na traci: povlačenje naziva ne smije listati aplikaciju, dodir na naziv i na vino mora promijeniti izgled,
// a dodir na odgovor u aplikaciji upaliti ga u svakoj podlozi.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'hr-HR' });
  const p = await ctx.newPage(); const g = []; p.on('pageerror', (e) => g.push(e.message.slice(0, 200)));
  await p.goto('http://localhost:8798/'); await p.waitForFunction(() => window.__podloge, null, { timeout: 20000 }); await p.waitForTimeout(3800);
  const c = await ctx.newCDPSession(p);
  const povuci = async (x0, x1, y) => { await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] }); for (let i = 1; i <= 12; i++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + ((x1 - x0) * i) / 12, y: y + (i % 2) }] }); await p.waitForTimeout(16); } await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(700); };
  const stanje = () => p.evaluate(() => { const e = [...document.querySelectorAll('#root [data-item]')].filter((x) => x.getClientRects().length && !x.closest('[inert]') && x.getBoundingClientRect().left >= -5 && x.getBoundingClientRect().left < innerWidth)[0]; return { put: location.hash + location.pathname, prva: e && e.dataset.item, x: e && Math.round(e.getBoundingClientRect().left), imena: Math.round(document.querySelector('.st-imena').scrollLeft), ime: document.querySelector('.st-ime[aria-pressed=true]').textContent, vino: document.querySelector('.st-vina [aria-pressed=true]').textContent, tip: window.__bat.useApp.getState().draft?.type }; });
  const a = await stanje(); const y = await p.evaluate(() => { const q = document.querySelector('.st-imena').getBoundingClientRect(); return q.top + q.height / 2; });
  await povuci(330, 60, y); const d = await stanje(); console.log('povlačenje naziva:', JSON.stringify(a), '→', JSON.stringify(d));
  if (d.prva !== a.prva || d.x !== a.x) g.push('aplikacija se pomaknula'); if (d.imena <= a.imena) g.push('nazivi se ne listaju');
  const vy = await p.evaluate(() => { const q = document.querySelector('.st-vina').getBoundingClientRect(); return q.top + q.height / 2; });
  await povuci(300, 80, vy); const e = await stanje(); if (e.prva !== a.prva || e.x !== a.x || e.vino !== a.vino) g.push('povlačenje po vinima nešto mijenja ' + JSON.stringify(e));
  for (let i = 0; i <= 10; i++) {
    const q = await p.evaluate((i) => { const n = document.querySelectorAll('.st-ime')[i]; n.scrollIntoView({ inline: 'center', block: 'nearest' }); const r = n.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, i); await p.waitForTimeout(250);
    const r = await p.evaluate((i) => { const r = document.querySelectorAll('.st-ime')[i].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, i);
    await p.touchscreen.tap(r[0], r[1]); await p.waitForTimeout(700); const s = await stanje(); if (!s.ime.startsWith(i ? String(i) : 'Sada')) g.push('naziv ' + i + ' → ' + s.ime);
    // odgovor u aplikaciji: „Kristalno” se upali, pa ugasi
    const t = async () => p.evaluate(() => { const e = [...document.querySelectorAll('#root [role=button]')].filter((x) => x.getAttribute('aria-label') === 'Kristalno' && x.getClientRects().length && !x.closest('[inert]'))[0]; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, on: e.getAttribute('aria-pressed') || e.getAttribute('aria-selected') }; });
    const p0 = await t(); await p.touchscreen.tap(p0.x, p0.y); await p.waitForTimeout(420); const p1 = await t(); if (p1.on === p0.on) g.push(`izgled ${i}: odgovor se ne mijenja (${p0.on})`);
  }
  for (let i = 0; i < 5; i++) { const r = await p.evaluate((i) => { const r = document.querySelectorAll('.st-vina button')[i].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, i); await p.touchscreen.tap(r[0], r[1]); await p.waitForTimeout(700); const s = await stanje(); console.log(s.vino, '→', s.tip); }
  console.log(g.length ? 'NEUSPJEH: ' + g.join(' | ') : 'SVE U REDU'); await b.close();
})();
