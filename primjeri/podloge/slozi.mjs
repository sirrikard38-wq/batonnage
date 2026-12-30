// Slaže primjer „Podloga riječi u novoj analizi”: izvezena aplikacija (grana primjer-podloge) + traka → jedna HTML datoteka
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const O = dirname(fileURLToPath(import.meta.url));
const D = join(O, '../wt-podloge/dist');
const str = (x) => readFileSync(join(O, 'str', x), 'utf8');
let html = readFileSync(join(D, 'index.html'), 'utf8');
const src = /<script src="([^"]+)" defer><\/script>/.exec(html)[1];
const app = readFileSync(join(D, src.replace(/^\//, '')), 'utf8').replace(/<\/script/gi, '<\\/script');
const glava = `<title>Podloga riječi – 10 primjera</title>
    <meta name="claude:search" content="Nova analiza u aplikaciji Bâtonnage s deset podloga za odgovore, gumbe i polja: dimljeno i mliječno staklo, samo riječi, etiketa, pluto, kreda, hrastova daska, koža, položena boca i srebro. Nijedna podloga nije u boji vina. Traka na dnu mijenja podlogu i vrstu vina, a sve u analizi radi.">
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
