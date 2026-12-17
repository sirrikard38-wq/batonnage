// Provjera baze kviza: broj pitanja po vrstama, jedinstvenost, ispravnost odgovora, raspored po danima.
// Pokretanje iz korijena projekta:  node scripts/provjere/kviz-baza.js
const ts = require('typescript'); const fs = require('fs'); const path = require('path'); const os = require('os');
const root = path.join(__dirname, '..', '..'); const out = fs.mkdtempSync(path.join(os.tmpdir(), 'kviz-'));
for (const f of ['logic/quiz.ts', 'logic/quizBank.ts', 'data/svijet.ts', 'data/form.ts', 'data/kvizBaza.ts']) {
  fs.mkdirSync(path.join(out, path.dirname(f)), { recursive: true });
  fs.writeFileSync(path.join(out, f.replace('.ts', '.js')), ts.transpileModule(fs.readFileSync(path.join(root, 'src', f), 'utf8'), { compilerOptions: { module: 'commonjs', target: 'es2020' } }).outputText);
}
const q = require(path.join(out, 'logic/quiz.js')); const baza = require(path.join(out, 'data/kvizBaza.js'));
const rng = (seed) => { let x = seed % 2147483647; if (x <= 0) x += 2147483646; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
const problems = [];
// 1) sorte iz područja postoje u popisu sorti; oznake država i područja postoje
const G = new Map(baza.SORTE.split('\n').map((x) => x.trim()).filter(Boolean).map((r) => [r.split('|')[0], r.split('|')]));
const names = new Set();
for (const row of baza.PODRUCJA.split('\n').map((x) => x.trim()).filter(Boolean)) {
  const [n, land, area, grape, type, also] = row.replace(/^\*/, '').split('|');
  if (row.split('|').length !== 6) problems.push('polja: ' + row);
  if (names.has(n)) problems.push('dvostruko područje: ' + n); names.add(n);
  if (!baza.LAND[land]) problems.push('država? ' + row);
  if (area && !baza.AREA[area]) problems.push('područje? ' + row);
  if (grape && !G.has(grape)) problems.push('sorta? ' + grape + ' u ' + n);
  for (const a of (also || '').split(',').filter(Boolean)) if (!G.has(a)) problems.push('sorta (uz)? ' + a + ' u ' + n);
  if (type && !'cbrpsf'.includes(type)) problems.push('vrsta? ' + row);
}
const gn = new Set();
for (const [name, r] of G) { if (r.length !== 4) problems.push('polja sorte: ' + r.join('|')); if (gn.has(name)) problems.push('dvostruka sorta ' + name); gn.add(name); if (!'bc'.includes(r[1])) problems.push('boja? ' + name); const [land, not] = (r[2] || '').split('-'); if (land && !baza.LAND[land]) problems.push('država sorte? ' + name); for (const x of (not || '').split(',').filter(Boolean)) if (!baza.LAND[x]) problems.push('država (ne)? ' + name + ' ' + x); for (const s of (r[3] || '').split(';').filter(Boolean)) if (!baza.LAND[s.split('=')[1]]) problems.push('država imena? ' + name + ' ' + s); }
// 2) sva pitanja: po danima kroz cijeli krug (novi raspored kreće 18. 12. 2026.)
const N = q.quizSize(); const ids = new Map(); const stems = new Map(); const fam = {};
const start = Date.UTC(2026, 11, 18); const days = Math.floor(N / 5); const all = [];
for (let d = 0; d < days; d++) {
  const five = q.dailyQuiz(new Date(start + d * 86400000).toISOString().slice(0, 10));
  if (five.length !== 5) problems.push('dan ' + d + ' ima ' + five.length);
  for (const x of five) {
    all.push(x); ids.set(x.id, (ids.get(x.id) || 0) + 1);
    const f = x.id.split(':')[0]; fam[f] = (fam[f] || 0) + 1;
    const key = x.q.hr + ' → ' + x.options[x.answer].hr;
    if (stems.has(key) && stems.get(key) !== x.id) problems.push('isto pitanje pod dva imena: ' + key);
    stems.set(key, x.id);
    if (x.answer < 0 || x.answer >= x.options.length) problems.push('odgovor izvan popisa: ' + x.id);
    const hr = x.options.map((o) => o.hr); const en = x.options.map((o) => o.en);
    if (new Set(hr).size !== hr.length || new Set(en).size !== en.length) problems.push('dvostruki odgovori: ' + x.id + ' ' + hr.join(' / '));
    if (x.options.length < 2) problems.push('premalo odgovora: ' + x.id);
    if (!x.q.hr || !x.q.en || !x.why.hr || !x.why.en) problems.push('prazan tekst: ' + x.id);
    if (/undefined|null|NaN/.test(JSON.stringify(x))) problems.push('undefined u pitanju: ' + x.id);
  }
}
console.log('različitih pitanja:', N, '| dana bez ponavljanja:', days, '| ponovljenih unutar kruga:', [...ids.values()].filter((n) => n > 1).length);
console.log('po vrstama:', JSON.stringify(fam));
console.log('17. 12. (stari raspored):', q.dailyQuiz('2026-12-17').map((x) => x.id).join(', '));
console.log('18. 12. (novi):', q.dailyQuiz('2026-12-18').map((x) => x.id).join(', '));
console.log('problemi:', problems.length ? problems.slice(0, 40) : 'nema');
// primjeri (dodaj „sve” za ispis svih pitanja:  node scripts/provjere/kviz-baza.js sve)
const show = (x) => console.log(`[${x.id}] ${x.q.hr}  →  ${x.options.map((o, i) => (i === x.answer ? '✔' : '') + o.hr).join(' | ')}`);
if (process.argv[2] === 'sve') all.forEach(show);
else { const r = rng(7); for (const f of ['pc', 'pa', 'pg', 'pt', 'sb', 'so', 'sy']) { const xs = all.filter((x) => x.id.startsWith(f + ':')); for (let k = 0; k < 2; k++) show(xs[Math.floor(r() * xs.length)]); } }
process.exitCode = problems.length ? 1 : 0;
