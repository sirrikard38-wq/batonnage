// Slaže primjer „Ikona za brisanje svuda”: izvezena aplikacija (grana primjer-ikone) + traka → jedna HTML datoteka
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const O = dirname(fileURLToPath(import.meta.url));
const D = join(O, '../wt-ikone/dist');
const str = (x) => readFileSync(join(O, 'str', x), 'utf8');
let html = readFileSync(join(D, 'index.html'), 'utf8');
const src = /<script src="([^"]+)" defer><\/script>/.exec(html)[1];
const app = readFileSync(join(D, src.replace(/^\//, '')), 'utf8').replace(/<\/script/gi, '<\\/script');
const glava = `<title>Ikona za brisanje – cijela aplikacija</title>
    <meta name="claude:search" content="Primjer cijele aplikacije Bâtonnage s istom ikonom za brisanje na svim mjestima. Prekidač na dnu mijenja ikonu 10 (križić povučen perom) i 20 (boca s križićem), a nazivi mjesta vode ravno do nje: započete analize, tražilica, kriterij, predložak, slikana etiketa, fotografija, moja analiza, filteri i svi podaci.">
    <style>
${str('traka.css')}</style>
    <script>
${str('prije.js')}</script>`;
html = html
  .replace('<html lang="en">', '<html lang="hr">')
  .replace('<meta httpEquiv="X-UA-Compatible" content="IE=edge" />', '')
  .replace('<link rel="icon" href="/favicon.ico"/>', '')
  .replace('<title>Bâtonnage</title>', '')
  .replace('</head>', () => glava + '\n</head>')
  .replace(/<script src="[^"]+" defer><\/script>/, () => `<div id="st"></div>\n<script>${app}</script>\n<script>\n${str('traka.js')}</script>`);
mkdirSync(join(O, 'izlaz'), { recursive: true });
writeFileSync(join(O, 'izlaz/index.html'), html);
console.log('izlaz/index.html', (html.length / 1048576).toFixed(2) + ' MB');
