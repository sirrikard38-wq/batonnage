// Odbija li aplikacija prave boce? Pravi izgrađeni kod (nit photoWorker iz gradnje) na stvarnim fotografijama, istim redom kao scanLabel:
// provjera sadržaja, pa čitanje etikete ako boca nije nađena. Obavezno nakon izmjene check() u logic/photoWorker.ts ili isWineLabel.
// Fotografije (scripts/provjere/boce.json) se prvi put preuzmu u <mapa>: 270 vina iz ruke (Open Food Facts, izvorne neizrezane), 69 boca uz čaše i
// na stolu te 200 slika bez boce (Open Images). Pokretanje: NODE_PATH=$(npm root -g) node boce.js <port> <mapa> <mapa gradnje> [svaka n-ta = 5] [pomak = 0]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const { execFile } = require('child_process');
const [, , port = 8783, dir, dist, nth = 5, off = 0] = process.argv;
const J = JSON.parse(fs.readFileSync(path.join(__dirname, 'boce.json'))); const list = [];
for (const [vrsta, s] of Object.entries(J)) s.split(' ').forEach((id, i) => i % +nth === +off && list.push({ vrsta, id }));
const adresa = ({ vrsta, id }) => { if (vrsta !== 'boce') return `https://open-images-dataset.s3.amazonaws.com/${id[0] === 'v' ? 'validation' : 'test'}/${id.slice(2)}.jpg`; const c = id.padStart(13, '0'); return `https://images.openfoodfacts.org/images/products/${c.slice(0, 3)}/${c.slice(3, 6)}/${c.slice(6, 9)}/${c.slice(9)}/1.jpg`; };
const file = ({ id }) => path.join(dir, id.replace('/', '-') + '.jpg');
const uGrupama = async (l, n, f) => { const r = [...l]; await Promise.all(Array.from({ length: n }, async (_, k) => { while (r.length) await f(r.shift(), k); })); };
const ispitaj = async ({ b64, nit, vina }) => {
  const im = new Image(); im.src = 'data:image/jpeg;base64,' + b64; await im.decode(); const base = '/batonnage/models/';
  const tocke = (m) => { const k = Math.min(1, m / Math.max(im.naturalWidth, im.naturalHeight)); const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); return g.getImageData(0, 0, c.width, c.height); };
  const pitaj = (d) => new Promise((ok) => { const w = new Worker(nit); w.onmessage = (e) => { w.terminate(); ok(e.data); }; w.onerror = (e) => { w.terminate(); ok({ error: e.message }); }; w.postMessage({ base: new URL(base, location.href).href, ...d }); });
  const c = await pitaj({ pixels: tocke(1000) }); if (c.problem !== 'nobottle') return { ishod: c.error || c.problem || 'prošla' };
  window.__f ??= await (await fetch(base + 'citac-1.bin')).arrayBuffer(); const { info: i = {}, sure, error } = await pitaj({ pixels: tocke(1600), file: window.__f, wines: vina });
  return { ishod: sure !== undefined || i.sort || i.alcohol || i.region || i.type || i.producer || i.year ? 'prošla (tekst)' : 'nobottle', tekst: error || i.text };
};
(async () => {
  fs.mkdirSync(dir, { recursive: true }); const fali = list.filter((q) => !fs.existsSync(file(q)));
  await uGrupama(fali, 8, (q) => new Promise((ok) => execFile('curl', ['-sf', '--max-time', '30', '-A', 'photo-check-test/1.0', '-o', file(q), adresa(q)], () => ok()))); if (fali.length) console.log('preuzeto', fali.filter((q) => fs.existsSync(file(q))).length, 'od', fali.length);
  const nit = '/batonnage/_expo/static/js/web/' + fs.readdirSync(path.join(dist, '_expo/static/js/web')).find((f) => f.startsWith('photoWorker-')); const vina = JSON.parse(fs.readFileSync(path.join(dist, 'data/wines.json'))).map((r) => `${r[1] || ''}\t${r[2] || ''}\t${r[6]}`).join('\n');
  const b = await chromium.launch(); const P = await Promise.all([0, 1, 2].map(async () => { const p = await b.newPage(); await p.goto(`http://localhost:${port}/batonnage/version.json`); return p; })); const T = {}; let bad = 0;
  await uGrupama(list.filter((q) => fs.existsSync(file(q))), 3, async (q, k) => { const r = await P[k].evaluate(ispitaj, { b64: fs.readFileSync(file(q)).toString('base64'), nit, vina }).catch((e) => ({ ishod: 'greška ' + String(e).slice(0, 90) })); const t = (T[q.vrsta] ??= {}); t[r.ishod] = (t[r.ishod] || 0) + 1;
    if (q.vrsta !== 'druge' && !r.ishod.startsWith('prošla')) { bad++; console.log('PAD  odbijena boca', q.id, r.ishod, '|', (r.tekst || '').replace(/\n/g, ' · ').slice(0, 90)); } });
  for (const [v, t] of Object.entries(T)) console.log(v, JSON.stringify(t)); console.log(bad ? `PAD  odbijeno ${bad}` : 'ok   nijedna boca nije odbijena'); await b.close(); process.exit(bad ? 1 : 0);
})();
