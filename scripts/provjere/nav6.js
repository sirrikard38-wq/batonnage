// „Natrag” nakon ponovnog učitavanja (nova verzija / iPhone ponovno učita stranicu) i „naprijed”:
// provjerava da natrag nikad ne učitava stranicu iznova (stari unosi povijesti) i da naprijed ne radi ništa.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); let ctx, p; const errs = [];
  const vis = (re) => p.evaluate((src) => { const r = new RegExp(src); return [...document.querySelectorAll('[dir="auto"],[role=button],[role=heading]')].some(e => r.test(e.innerText || '') && !e.closest('[inert]') && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[aria-hidden="true"]') && (() => { const q = e.getBoundingClientRect(); return q.bottom > 0 && q.top < innerHeight && q.right > 0 && q.left < innerWidth; })()); }, re.source);
  const where = async () => {
    const path = await p.evaluate(() => location.pathname.replace('/batonnage', '') || '/').catch(() => '(učitava se)');
    let what = '?';
    if (await vis(/^Spremi analizu$/).catch(() => false)) what = 'urednik analize';
    else if (await vis(/Odaberi ili dodaj/).catch(() => false)) what = 'Analiza: popis vina';
    else if (await vis(/^Traži vina$/).catch(() => false)) what = 'Traži';
    else if (await vis(/^Moj podrum$/).catch(() => false)) what = 'Podrum';
    else if (/vino\//.test(path)) what = 'stranica vina';
    else if (/skola/.test(path)) what = 'Škola';
    else if (/kviz/.test(path)) what = 'Kviz';
    else if (/analiza\//.test(path)) what = 'pregled analize';
    const loads = await p.evaluate(() => { const k = 'bt-test-loads'; return sessionStorage.getItem(k); }).catch(() => '?');
    return what + ' (' + path + ') [učitavanja stranice: ' + loads + ']';
  };
  const step = async (label, fn, ms = 1300) => { await fn(); await p.waitForTimeout(ms); console.log('   ', label.padEnd(34), '→', await where()); };
  const back = () => step('natrag (mobitel)', () => p.goBack({ timeout: 3000 }).catch(() => null));
  const fwd = () => step('naprijed (gesta)', () => p.goForward({ timeout: 3000 }).catch(() => null));
  const click = (re) => p.evaluate((src) => { const r = new RegExp(src); const e = [...document.querySelectorAll('[role=button],[role=tab],a')].find(e => (r.test(e.getAttribute('aria-label') || '') || r.test(e.innerText || '')) && !e.closest('[inert]') && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[aria-hidden="true"]')); if (!e) throw new Error('nema: ' + src); e.click(); }, re.source);
  const tab = (i) => p.locator('[role=tab]').nth(i).click();
  const skipIntro = async () => { await p.waitForTimeout(2500); await p.touchscreen.tap(5, 5).catch(() => null); await p.waitForTimeout(1000); };
  const fresh = async (path = '') => { if (ctx) await ctx.close(); ctx = await b.newContext({ ...devices['Pixel 7'] }); p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { const k = 'bt-test-loads'; sessionStorage.setItem(k, String(Number(sessionStorage.getItem(k) || 0) + 1)); });
    await p.goto('http://localhost:8766/batonnage/' + path); await skipIntro(); console.log('    start'.padEnd(38), '→', await where()); };
  const reload = () => step('PONOVNO UČITAVANJE', async () => { await p.reload(); await skipIntro(); }, 300);

  console.log('R1 Kartice + vino, pa ponovno učitavanje u Podrumu, pa natrag ×4'); await fresh();
  await step('kartica Traži', () => tab(1)); await step('vino Graševina', () => click(/^Graševina/)); await step('gumb ←', () => click(/^Natrag$/)); await step('kartica Podrum', () => tab(2));
  await reload(); await back(); await back(); await back(); await back();

  console.log('R2 Naprijed nakon povratka sa stranice vina'); await fresh();
  await step('kartica Traži', () => tab(1)); await step('vino Pošip', () => click(/^Pošip/)); await back(); await fwd(); await step('kartica Podrum', () => tab(2)); await back(); await fwd(); await back(); await back();

  console.log('R3 Svježe otvaranje: natrag ×2 na Analizi'); await fresh(); await back(); await back();

  console.log('R4 Ponovno učitavanje na stranici vina, pa natrag ×3'); await fresh();
  await step('kartica Traži', () => tab(1)); await step('vino Graševina', () => click(/^Graševina/)); await reload(); await back(); await back(); await back();

  console.log('R5 Urednik otvoren, ponovno učitavanje, natrag ×2'); await fresh();
  await step('+ Nova analiza', () => click(/^\+ Nova analiza$/)); await reload(); await back(); await back();

  console.log('R6 Škola → kviz → ponovno učitavanje → natrag ×3'); await fresh();
  await step('kartica Podrum', () => tab(2)); await step('Škola vina', () => click(/Škola vina/)); await step('Dnevni kviz', () => click(/Dnevni kviz/)); await reload(); await back(); await back(); await back();
  console.log('errors', errs); await b.close();
})();
