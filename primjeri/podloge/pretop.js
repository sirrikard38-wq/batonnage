// Prijelaz „Sada” ↔ podloga i podloga ↔ podloga, sličica po sličica: prozirnost liste i položaj prvog pitanja.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'hr-HR' });
  const p = await ctx.newPage(); const g = []; p.on('pageerror', (e) => g.push(e.message.slice(0, 200)));
  await p.goto('http://localhost:8798/'); await p.waitForFunction(() => window.__podloge, null, { timeout: 20000 }); await p.waitForTimeout(3800);
  const niz = (na) => p.evaluate((na) => new Promise((r) => {
    const v = [], e = [...document.querySelectorAll('#root [data-item]')].filter((x) => x.getClientRects().length && !x.closest('[inert]') && x.getBoundingClientRect().left > -5 && x.getBoundingClientRect().left < innerWidth)[0];
    let q = e; for (; q; q = q.parentElement) { const o = getComputedStyle(q).overflowY; if ((o === 'auto' || o === 'scroll') && q.scrollHeight > q.clientHeight + 1) break; }
    const t0 = performance.now(); if (Array.isArray(na)) na.forEach((n, i) => setTimeout(() => window.__podloge.stavi(n), i * 90)); else window.__podloge.stavi(na);
    const f = () => { v.push([Math.round(performance.now() - t0), +(+getComputedStyle(q).opacity).toFixed(2), Math.round(e.getBoundingClientRect().top)]); if (performance.now() - t0 < 1000) requestAnimationFrame(f); else r({ v, inline: q.style.opacity + '|' + q.style.transition }); }; requestAnimationFrame(f);
  }), na);
  for (const [ime, na] of [['1 → Sada', 0], ['Sada → 4', 4], ['4 → 9', 9], ['brzo: Sada, 2, Sada, 7', [0, 2, 0, 7]]]) {
    const { v, inline } = await niz(na); let skok = 0; for (let i = 1; i < v.length; i++) if (v[i][1] > 0.25 && v[i - 1][1] > 0.25) skok = Math.max(skok, Math.abs(v[i][1] - v[i - 1][1]));
    const y = v.filter((x) => x[1] > 0.05).map((x) => x[2]); console.log(ime, '| najveći korak prozirnosti', skok.toFixed(2), '| najmanje', Math.min(...v.map((x) => x[1])), '| položaj prvog pitanja dok se vidi', Math.min(...y), '–', Math.max(...y), '| kraj', JSON.stringify(v[v.length - 1]), JSON.stringify(inline), await p.evaluate(() => document.querySelector('.st-ime[aria-pressed=true]').textContent));
    await p.waitForTimeout(400);
  }
  console.log('greške', JSON.stringify(g)); await b.close();
})();
