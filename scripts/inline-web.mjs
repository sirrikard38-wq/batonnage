// Iz `expo export --platform web` (mapa dist/) slaže jednu samostalnu HTML datoteku
// (dist-single/index.html) s ugrađenim JavaScriptom – za pregled preko jednog linka.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
let html = readFileSync(join(dist, 'index.html'), 'utf8');

html = html.replace(/<script src="([^"]+)" defer><\/script>/g, (_, src) => {
  const js = readFileSync(join(dist, src.replace(/^\//, '')), 'utf8').replace(/<\/script/gi, '<\\/script');
  return `<script>${js}</script>`;
});
html = html
  .replace('<html lang="en">', '<html lang="hr">')
  .replace('<meta httpEquiv="X-UA-Compatible" content="IE=edge" />', '')
  .replace('<link rel="icon" href="/favicon.ico"/>', '')
  .replace(
    '<title>Bâtonnage</title>',
    '<title>Bâtonnage – prototip</title>\n    <meta name="claude:search" content="Prototip aplikacije Bâtonnage za degustacijske recenzije vina. Korisnik bira vino i čašu, ispunjava obrazac po kategorijama Vidno, Mirisno, Okusno i Zaključno, a aplikacija pokazuje medijan svih recenzija i traži vina po odabranim kriterijima. Tamni, otmjeni izgled s kotačem kategorija i čašom koja se puni.">\n    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Manrope:wght@400;500;600;700&display=swap">'
  )
  .replace('html,\n      body {\n        height: 100%;\n      }', 'html,\n      body {\n        height: 100%;\n        background: #0D070D;\n      }');

mkdirSync('dist-single', { recursive: true });
writeFileSync(join('dist-single', 'index.html'), html);
console.log('dist-single/index.html', (html.length / 1024 / 1024).toFixed(2) + ' MB');
