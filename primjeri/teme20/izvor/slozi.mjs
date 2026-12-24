// Složi sve u jednu datoteku: str/*.js + css + html → izlaz/index.html
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
const D = new URL('../str/', import.meta.url), cit = (f) => readFileSync(new URL(f, D), 'utf8');
const js = ['pozadine.js', 'stroj.js', 'sada.js', 'nove1.js', 'nove2.js', 'nove3.js', 'stranica.js'].filter((f) => existsSync(new URL(f, D)));
let h = cit('stranica.html').replace('/*STIL*/', () => cit('stil.css'));
const f = [...js.map(cit).join('\n').matchAll(/\/\/@font (.+)/g)].map((m) => 'family=' + m[1].trim());
h = h.replace('<!--FONTOVI-->', f.length ? `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${[...new Set(f)].join('&')}&display=swap">` : '');
h = h.replace('<!--SKRIPTE-->', () => js.map((x) => `<script>\n${cit(x).replace(/<\/script/g, '<\\/script')}\n</script>`).join('\n'));
const css = js.filter((x) => !/pozadine|stroj|stranica/.test(x));
mkdirSync(new URL('../izlaz/', import.meta.url), { recursive: true });
writeFileSync(new URL('../izlaz/index.html', import.meta.url), h);
console.log('složeno', js.join(' '), (h.length / 1024).toFixed(0) + ' KB');
