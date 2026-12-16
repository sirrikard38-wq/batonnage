// Priprema dist/ (rezultat `expo export --platform web`) za GitHub Pages:
// naslov, jezik, ikone i manifest za dodavanje na početni zaslon, 404.html za izravne adrese.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';

// oznaka izdanja: aplikacija je uspoređuje s version.json i sama se osvježi kad izađe nova verzija
const build = (process.env.GITHUB_SHA || String(Date.now())).slice(0, 12);

const base = (process.env.EXPO_BASE_URL || '').replace(/\/$/, '');
let html = readFileSync('dist/index.html', 'utf8');

const head = [
  '<meta name="description" content="Bâtonnage – vinski dnevnik i degustacijske analize.">',
  '<meta name="theme-color" content="#140B14">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-title" content="Bâtonnage">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="black">',
  `<link rel="manifest" href="${base}/manifest.webmanifest">`,
  `<link rel="apple-touch-icon" href="${base}/icons/apple-touch-icon.png">`,
  `<link rel="icon" type="image/png" href="${base}/icons/icon-192.png">`,
  `<script>window.__BT_BUILD__=${JSON.stringify(build)}</script>`,
  '<link rel="preconnect" href="https://fonts.googleapis.com">',
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Manrope:wght@400;500;600;700&display=swap">'
].join('\n    ');

html = html
  .replace('<html lang="en">', '<html lang="hr">')
  .replace(/<link rel="icon"[^>]*>/, '')
  .replace('</title>', '</title>\n    ' + head)
  .replace('html,\n      body {\n        height: 100%;\n      }', 'html,\n      body {\n        height: 100%;\n        background: #0D070D;\n        overflow-x: hidden;\n      }\n      html {\n        -webkit-text-size-adjust: 100%;\n        text-size-adjust: 100%;\n      }')
  // iPhone se nakon okretanja u vodoravno i natrag ne smije sam povećati (stranica bi bježala u stranu)
  .replace(/<meta name="viewport" content="[^"]*"\s*\/?>/, '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, shrink-to-fit=no" />');

writeFileSync('dist/index.html', html);
copyFileSync('dist/index.html', 'dist/404.html');
writeFileSync('dist/.nojekyll', '');
writeFileSync('dist/version.json', JSON.stringify({ id: build }));
console.log('dist spreman za GitHub Pages' + (base ? ' (putanja ' + base + ')' : ''));
