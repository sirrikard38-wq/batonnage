// Pretvara izdvojena vina iz Open Food Facts (jsonl) u sažetu bazu za aplikaciju: public/data/wines.json
// Redak: [barkod, naziv, proizvođač, vrsta (b/r/c/p/d), zemlja (hr), slika (dio adrese bez .400.jpg), berba?, alkohol?]
// Uporaba: node convert.js <wines.jsonl> <izlaz.json> <moderation.js> [ocr.jsonl]
// ocr.jsonl (neobavezno): berba/alkohol pročitani s fotografija butelja ({code, year, alcohol} po retku)
const fs = require('fs');
const [, , input, output, moderationPath, ocrPath] = process.argv;
// pročitano s etiketa (fotografije iz baze) – koristi se kad u nazivu i podacima nema berbe/alkohola
const OCR = new Map();
if (ocrPath && fs.existsSync(ocrPath)) for (const l of fs.readFileSync(ocrPath, 'utf8').split('\n')) if (l) { try { const o = JSON.parse(l); OCR.set(o.code, o); } catch {} }
const { findBlocked } = require(moderationPath);

const COUNTRY = {
  'France': 'Francuska', 'Italy': 'Italija', 'Spain': 'Španjolska', 'Germany': 'Njemačka', 'Portugal': 'Portugal', 'Croatia': 'Hrvatska', 'Slovenia': 'Slovenija',
  'Austria': 'Austrija', 'Hungary': 'Mađarska', 'Greece': 'Grčka', 'Switzerland': 'Švicarska', 'Belgium': 'Belgija', 'Netherlands': 'Nizozemska', 'United Kingdom': 'Ujedinjeno Kraljevstvo',
  'United States': 'SAD', 'Canada': 'Kanada', 'Chile': 'Čile', 'Argentina': 'Argentina', 'Australia': 'Australija', 'New Zealand': 'Novi Zeland', 'South Africa': 'Južna Afrika',
  'Romania': 'Rumunjska', 'Bulgaria': 'Bugarska', 'Serbia': 'Srbija', 'Bosnia and Herzegovina': 'Bosna i Hercegovina', 'Montenegro': 'Crna Gora', 'North Macedonia': 'Sjeverna Makedonija',
  'Moldova': 'Moldavija', 'Georgia': 'Gruzija', 'Czech Republic': 'Češka', 'Czechia': 'Češka', 'Slovakia': 'Slovačka', 'Poland': 'Poljska', 'Sweden': 'Švedska', 'Denmark': 'Danska',
  'Norway': 'Norveška', 'Finland': 'Finska', 'Ireland': 'Irska', 'Luxembourg': 'Luksemburg', 'Mexico': 'Meksiko', 'Brazil': 'Brazil', 'Uruguay': 'Urugvaj', 'Israel': 'Izrael', 'Lebanon': 'Libanon',
  'Japan': 'Japan', 'China': 'Kina', 'Morocco': 'Maroko', 'Tunisia': 'Tunis', 'Cyprus': 'Cipar', 'Malta': 'Malta', 'Turkey': 'Turska', 'Ukraine': 'Ukrajina', 'Russia': 'Rusija'
};

// vrsta vina iz kategorija, a ako je nema – iz naziva
const has = (tags, words) => tags.some((t) => words.some((w) => t.includes(w)));
function typeOf(tags, name) {
  const n = ' ' + name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + ' ';
  if (has(tags, ['sparkling', 'champagne', 'prosecco', 'cava', 'cremant', 'spumante', 'sekt', 'mousseux', 'petillant', 'asti'])) return 'p';
  if (has(tags, ['dessert-wine', 'sweet-wine', 'fortified', 'port-wine', 'ports', 'porto', 'sherr', 'madeira', 'marsala', 'vins-doux', 'vin-doux', 'sauternes', 'tokaj', 'liqueur-wine', 'ice-wine', 'vin-de-paille'])) return 'd';
  if (has(tags, ['rose-wine', 'rose-wines', 'roses-'])) return 'r';
  if (has(tags, ['red-wine'])) return 'c';
  if (has(tags, ['white-wine'])) return 'b';
  if (/ (champagne|prosecco|cava|cremant|spumante|sekt|brut|pjenusac|frizzante|mousseux|lambrusco) /.test(n)) return 'p';
  if (/ (porto|port|sherry|jerez|madeira|marsala|sauternes|tokaji|prosek|dessert|desertno) /.test(n)) return 'd';
  if (/ (rose|rosado|rosato|ruzica|opolo|blush|white zinfandel) /.test(n)) return 'r';
  // izričita boja ima prednost pred sortom („Cabernet Sauvignon” je crno iako sadrži „sauvignon”)
  if (/ (rouge|rosso|tinto|red|crno|crveno|rot|rotwein|negre|vermell) /.test(n)) return 'c';
  if (/ (blanc|bianco|blanco|white|bijelo|weiss|weisswein|blanco) /.test(n)) return 'b';
  if (/ (cabernet|merlot|syrah|shiraz|pinot noir|tempranillo|malbec|plavac|teran|babic|zinfandel|primitivo|sangiovese|chianti|rioja|bordeaux|medoc|saint emilion|cotes du rhone|beaujolais|nebbiolo|barolo|montepulciano|grenache|garnacha|frankovka|vranac|dingac|postup|carmenere|pinotage|zweigelt|blaufrankisch|corbieres|minervois|cahors|bourgogne rouge) /.test(n)) return 'c';
  if (/ (chardonnay|sauvignon|riesling|grasevina|malvazija|posip|muscadet|chablis|pinot grigio|pinot gris|gewurztraminer|vermentino|albarino|verdejo|gruner|traminac|grk|vugava|kujundzusa|debit|silvanac|moscato|muskat|viognier|chenin|semillon|soave|vinho verde) /.test(n)) return 'b';
  return null;
}

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const IMG = 'https://images.openfoodfacts.org/images/products/';
// GS1 prefiks barkoda = zemlja u kojoj je proizvođač registriran (dobra procjena podrijetla kad ono nije upisano)
const GS1 = [[0, 139, 'United States'], [300, 379, 'France'], [380, 380, 'Bulgaria'], [383, 383, 'Slovenia'], [385, 385, 'Croatia'], [387, 387, 'Bosnia and Herzegovina'], [389, 389, 'Montenegro'],
  [400, 440, 'Germany'], [484, 484, 'Moldova'], [486, 486, 'Georgia'], [500, 509, 'United Kingdom'], [520, 521, 'Greece'], [529, 529, 'Cyprus'], [531, 531, 'North Macedonia'], [535, 535, 'Malta'],
  [539, 539, 'Ireland'], [540, 549, 'Belgium'], [560, 560, 'Portugal'], [594, 594, 'Romania'], [599, 599, 'Hungary'], [600, 601, 'South Africa'], [690, 699, 'China'], [729, 729, 'Israel'],
  [754, 755, 'Canada'], [760, 769, 'Switzerland'], [770, 771, 'Colombia'], [773, 773, 'Uruguay'], [779, 779, 'Argentina'], [780, 780, 'Chile'], [789, 790, 'Brazil'], [800, 839, 'Italy'],
  [840, 849, 'Spain'], [858, 858, 'Slovakia'], [859, 859, 'Czech Republic'], [860, 860, 'Serbia'], [869, 869, 'Turkey'], [870, 879, 'Netherlands'], [900, 919, 'Austria'], [930, 939, 'Australia'], [940, 949, 'New Zealand']];
function originOf(p) {
  const o = (p.origins_en || '').split(',')[0].trim();
  if (o && COUNTRY[o]) return COUNTRY[o];
  const code = String(p.code || '');
  if (code.length === 13 || code.length === 12) {
    const pre = parseInt(code.padStart(13, '0').slice(0, 3), 10);
    const hit = GS1.find(([a, b]) => pre >= a && pre <= b);
    if (hit) return COUNTRY[hit[2]] || hit[2];
  }
  return '';
}
const cap = (s) => (s ? s.charAt(0).toLocaleUpperCase('hr') + s.slice(1) : s);
const lines = fs.readFileSync(input, 'utf8').split('\n').filter(Boolean);
const seen = new Set();
const rows = [];
const stats = { year: 0, alc: 0, yearOcr: 0, alcOcr: 0, total: lines.length, noName: 0, blocked: 0, noType: 0, dup: 0, notAlcoholic: 0, kept: 0, withImg: 0, hr: 0 };
for (const line of lines) {
  let p;
  try { p = JSON.parse(line); } catch { continue; }
  const name = (p.product_name || '').replace(/\s+/g, ' ').trim();
  if (name.length < 2 || name.length > 80) { stats.noName++; continue; }
  const tags = (p.categories_tags || '').split(',').filter(Boolean);
  // ocat, umaci i slično ponekad nose i oznaku vina – samo alkoholna pića
  if (!tags.includes('en:alcoholic-beverages') || has(tags, ['vinegar', 'sauce', 'non-alcoholic', 'alcohol-free', 'grape-juice'])) { stats.notAlcoholic++; continue; }
  const producer = (p.brands || '').split(',')[0].replace(/\s+/g, ' ').trim().slice(0, 60);
  if (findBlocked(name) || findBlocked(producer)) { stats.blocked++; continue; }
  const t = typeOf(tags, name);
  if (!t) { stats.noType++; continue; }
  const key = norm(name) + '|' + norm(producer);
  if (seen.has(key)) { stats.dup++; continue; }
  seen.add(key);
  const country = originOf(p);
  let img = '';
  if (p.image_url && p.image_url.startsWith(IMG) && p.image_url.endsWith('.400.jpg')) img = p.image_url.slice(IMG.length, -'.400.jpg'.length);
  // berba iz naziva (npr. „Graševina 2020 premium”), alkohol iz podataka ili naziva („12,5 %”)
  const ym = name.match(/(?:^|\D)(19[5-9]\d|20[0-2]\d)(?!\d)/);
  const year = ym && +ym[1] <= 2026 ? +ym[1] : 0;
  let alc = parseFloat(String(p.alcohol_100g || p.alcohol_value || '').replace(',', '.'));
  if (!(alc >= 5 && alc <= 25)) {
    const am = name.match(/(\d{1,2}(?:[.,]\d{1,2})?)\s*%/);
    alc = am ? parseFloat(am[1].replace(',', '.')) : 0;
  }
  if (!(alc >= 5 && alc <= 25)) alc = 0;
  alc = Math.round(alc * 10) / 10;
  const o = OCR.get(p.code);
  let yr = year;
  if (!yr && o && o.year && +o.year >= 2010 && +o.year <= 2025) { yr = +o.year; stats.yearOcr++; }
  if (!alc && o && o.alcohol) { const v = parseFloat(String(o.alcohol).replace(',', '.')); if (v >= 8 && v <= 20) { alc = v; stats.alcOcr++; } }
  const row = [p.code, cap(name), cap(producer), t, country, img];
  if (yr || alc) row.push(yr, alc);
  rows.push(row);
  if (yr) stats.year++;
  if (alc) stats.alc++;
  stats.kept++;
  if (img) stats.withImg++;
  if (country === 'Hrvatska') stats.hr++;
}
// redoslijed: hrvatska vina, pa vina sa slikom, pa po nazivu
rows.sort((a, b) => (b[4] === 'Hrvatska') - (a[4] === 'Hrvatska') || (b[5] ? 1 : 0) - (a[5] ? 1 : 0) || a[1].localeCompare(b[1], 'hr'));
fs.writeFileSync(output, JSON.stringify(rows));
const types = rows.reduce((m, r) => ((m[r[3]] = (m[r[3]] || 0) + 1), m), {});
console.log(JSON.stringify({ ...stats, types, bytes: fs.statSync(output).size }));
