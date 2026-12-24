// Slaže primjer „Studio”: izvezena aplikacija + traka s klizačem → jedna HTML datoteka
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const O = dirname(fileURLToPath(import.meta.url));
const D = join(O, '../wt-studio/dist');
const str = (x) => readFileSync(join(O, 'str', x), 'utf8');
let html = readFileSync(join(D, 'index.html'), 'utf8');
const src = /<script src="([^"]+)" defer><\/script>/.exec(html)[1];
const app = readFileSync(join(D, src.replace(/^\//, '')), 'utf8').replace(/<\/script/gi, '<\\/script');
const alat = str('alat.js').replace('/*PLUTANJE*/', () => str('plutanje.js')).replace('/*TRAKA*/', () => str('traka.js')).replace('/*PODACI*/', () => str('podaci.js'));
const vina = existsSync(join(O, 'str/vina.json')) ? str('vina.json') : '[]';
const FONTOVI = ['DM+Serif+Display', 'Manrope:wght@200..800', 'Playfair+Display:wght@400..900', 'Marcellus', 'Forum', 'Yeseva+One', 'Kurale', 'Josefin+Sans:wght@100..700', 'Comfortaa:wght@300..700', 'Baloo+2:wght@400..800', 'Rowdies:wght@300;400;700', 'Berkshire+Swash', 'Courgette', 'Marck+Script', 'Caveat:wght@400..700', 'Metamorphous', 'Big+Shoulders+Stencil:wght@100..900', 'Rubik:wght@300..900', 'Gabarito:wght@400..900', 'Shantell+Sans:wght@300..800', 'Bellota+Text:wght@300;400;700', 'Alegreya:wght@400..900', 'Vollkorn:wght@400..900', 'Zilla+Slab:wght@300;400;500;600;700'];
const glava = `<title>Cijela aplikacija – plutanje i klizač</title>
    <meta name="claude:search" content="Primjer cijele aplikacije Bâtonnage u kojem sve što se može odabrati lagano pluta, svaki element svojim ritmom. Donji klizač odmah mijenja boju, fontove, veličine, oblik, obrub, ispunu, razmake, sjaj, pozadinu i plutanje. Namješteni izgled može se spremiti kao predložak za daljnju doradu.">
    <link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?${FONTOVI.map((f) => 'family=' + f).join('&')}&display=swap">
    <style>
${str('alat.css')}</style>
    <script>
${str('prije.js')}</script>`;
html = html
  .replace('<html lang="en">', '<html lang="hr">')
  .replace('<meta httpEquiv="X-UA-Compatible" content="IE=edge" />', '')
  .replace('<link rel="icon" href="/favicon.ico"/>', '')
  .replace('<title>Bâtonnage</title>', '')
  .replace('</head>', () => glava + '\n</head>')
  .replace(/<script src="[^"]+" defer><\/script>/, () => `<div id="st"></div>\n<script>window.__vina=${vina.replace(/</g, '\\u003c')};</script>\n<script>${app}</script>\n<script>\n${alat}</script>`);
mkdirSync(join(O, 'izlaz'), { recursive: true });
writeFileSync(join(O, 'izlaz/index.html'), html);
console.log('izlaz/index.html', (html.length / 1048576).toFixed(2) + ' MB');
