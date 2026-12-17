// Kaos: stotine brzih nasumičnih radnji u recenziji i Školi, pa provjera da je stanje dosljedno
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 300)));
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/404|Download the React DevTools/.test(m.text())) errors.push(m.type() + ': ' + m.text().slice(0, 300)); });
  let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  await page.goto('http://localhost:8766/batonnage/', { waitUntil: 'load' }); await page.waitForTimeout(2200);
  await page.getByText('Plavac mali', { exact: true }).first().click(); await page.waitForTimeout(1200);
  const state = () => page.evaluate(() => {
    const sel = [...document.querySelectorAll('[role=button][aria-selected=true]')].map((b) => b.getAttribute('aria-label'));
    const cats = ['Vidno', 'Mirisno', 'Okusno', 'Zaključno'];
    const dialSel = [...document.querySelectorAll('[role=button]')].filter((b) => cats.includes(b.getAttribute('aria-label')) && b.getAttribute('aria-selected') === 'true').map((b) => b.getAttribute('aria-label'));
    const titles = [...document.querySelectorAll('div[dir=auto]')].filter((d) => cats.includes(d.textContent) && getComputedStyle(d).fontSize === '40px' && d.getBoundingClientRect().left >= 0 && d.getBoundingClientRect().left < innerWidth - 10).map((d) => d.textContent);
    const modal = !!document.querySelector('[aria-modal=true]');
    return { dialSel, titles, modal, nsel: sel.length };
  });
  const actions = {
    chip: async () => { const ls = await page.evaluate(() => [...document.querySelectorAll('[role=button]')].filter((b) => b.offsetParent && b.style.borderRadius === '999px' && b.getBoundingClientRect().top > 80 && b.getBoundingClientRect().bottom < innerHeight - 90).map((b) => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })); if (ls.length) { const p = ls[Math.floor(rnd() * ls.length)]; await page.mouse.click(p[0], p[1]); } },
    dial: async () => { const c = ['Vidno', 'Mirisno', 'Okusno', 'Zaključno'][Math.floor(rnd() * 4)]; const b = page.getByRole('button', { name: c, exact: true }).first(); if (await b.isVisible()) await b.click({ timeout: 1500 }).catch(() => {}); },
    level: async () => { const l = ['Početnik', 'Amater', 'Profesionalac'][Math.floor(rnd() * 3)]; const b = page.getByText(l, { exact: true }).first(); if (await b.isVisible()) await b.click({ timeout: 1500 }).catch(() => {}); },
    swipe: async () => { const y = 500 + rnd() * 200; const dir = rnd() < 0.5 ? -1 : 1; await page.mouse.move(195 - dir * 120, y); await page.mouse.down(); for (let k = 1; k <= 5; k++) { await page.mouse.move(195 - dir * 120 + dir * k * 50, y); await page.waitForTimeout(10); } await page.mouse.up(); },
    scroll: async () => { await page.mouse.move(195, 500); await page.mouse.wheel(0, (rnd() - 0.4) * 1400); },
    glass: async () => { const ls = await page.evaluate(() => [...document.querySelectorAll('[role=button]')].filter((b) => /čaša|Čaša|flauta|Flauta|ISO|Bordeaux|Burgundija|Tulipan|balon|Desertna|Dekanter|Coupe/i.test(b.getAttribute('aria-label') || '') && b.offsetParent).map((b) => b.getAttribute('aria-label'))); if (ls.length) await page.locator(`[role=button][aria-label="${ls[Math.floor(rnd() * ls.length)]}"]`).first().click({ timeout: 1500 }).catch(() => {}); },
    wheel: async () => { const w = ['Berba', 'Alkohol', 'Cijena'][Math.floor(rnd() * 3)]; await page.getByRole('button', { name: new RegExp('^' + w) }).first().click({ timeout: 1500 }).catch(() => {}); },
    cork: async () => { const ls = await page.evaluate(() => [...document.querySelectorAll('[role=button][aria-expanded]')].filter((b) => b.offsetParent && b.getBoundingClientRect().top > 80 && b.getBoundingClientRect().bottom < innerHeight - 90).map((b) => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })); if (ls.length) { const p = ls[Math.floor(rnd() * ls.length)]; await page.mouse.click(p[0], p[1]); } },
    save: async () => { await page.getByText('Spremi', { exact: true }).first().click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(100); const o = page.getByText('Odustani', { exact: true }); if (await o.count()) await o.first().click().catch(() => {}); }
  };
  const names = Object.keys(actions); const weights = { chip: 8, dial: 3, level: 2, swipe: 3, scroll: 3, glass: 1, wheel: 1, cork: 2, save: 1 };
  const bag = names.flatMap((n) => Array(weights[n]).fill(n));
  const t0 = Date.now(); const counts = {};
  for (let i = 0; i < 400; i++) {
    const a = bag[Math.floor(rnd() * bag.length)]; counts[a] = (counts[a] || 0) + 1;
    try { await actions[a](); } catch (e) { errors.push('action ' + a + ': ' + e.message.split('\n')[0]); }
    await page.waitForTimeout(rnd() < 0.7 ? 15 : 120);
    if (i % 50 === 49) { await page.waitForTimeout(900); const s = await state(); if (s.dialSel.length !== 1 || (s.titles.length && s.titles[0] !== s.dialSel[0]) || s.modal) errors.push(`INCONSISTENT at ${i}: ${JSON.stringify(s)}`); }
  }
  await page.waitForTimeout(1200);
  const s = await state();
  console.log('actions', JSON.stringify(counts), 'in', Date.now() - t0, 'ms');
  console.log('final', JSON.stringify(s));
  await page.screenshot({ path: __dirname + '/chaos-review.png' });
  // Škola: brzi dodiri i povlačenja
  await page.goto('http://localhost:8766/batonnage/skola', { waitUntil: 'load' }); await page.waitForTimeout(2000);
  const lessons = ['Kako kušati', 'Vidno', 'Mirisno', 'Okusno', 'Zaključno', 'Mane vina'];
  for (let i = 0; i < 120; i++) {
    if (rnd() < 0.5) { const l = lessons[Math.floor(rnd() * lessons.length)]; await page.getByRole('button', { name: l, exact: true }).first().click({ timeout: 1500 }).catch(() => {}); }
    else { const dir = rnd() < 0.5 ? -1 : 1; await page.mouse.move(195 - dir * 140, 600); await page.mouse.down(); for (let k = 1; k <= 4; k++) { await page.mouse.move(195 - dir * 140 + dir * k * 70, 600); await page.waitForTimeout(8); } await page.mouse.up(); }
    await page.waitForTimeout(rnd() < 0.6 ? 20 : 200);
  }
  await page.waitForTimeout(1500);
  const sk = await page.evaluate(() => {
    const sel = [...document.querySelectorAll('[role=button][aria-selected=true]')].map((b) => b.getAttribute('aria-label'));
    const title = [...document.querySelectorAll('div[dir=auto]')].filter((d) => getComputedStyle(d).fontSize === '40px' && d.getBoundingClientRect().left >= -1 && d.getBoundingClientRect().left < 60).map((d) => d.textContent);
    return { sel, title };
  });
  console.log('skola final', JSON.stringify(sk));
  await page.screenshot({ path: __dirname + '/chaos-skola.png', clip: { x: 0, y: 0, width: 390, height: 300 } });
  console.log('errors', errors.length, errors.slice(0, 12));
  await browser.close();
})();
