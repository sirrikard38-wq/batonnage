// Slaže izlaz/: index.html s popisom svih scena + js + css (datoteke ostaju čitljive)
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const O = dirname(fileURLToPath(import.meta.url)); mkdirSync(join(O, 'izlaz'), { recursive: true }); cpSync(join(O, 'str'), join(O, 'izlaz'), { recursive: true });
const s = readdirSync(join(O, 'str/js')).filter((f) => /^s\d\d\.js$/.test(f)).sort();
writeFileSync(join(O, 'izlaz/index.html'), readFileSync(join(O, 'str/index.html'), 'utf8').replace('<!-- scene -->', '<script src="js/dijelovi.js"></script>\n' + s.map((f) => `<script src="js/${f}"></script>`).join('\n')));
console.log('scena:', s.length);
