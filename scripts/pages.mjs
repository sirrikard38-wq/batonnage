// Priprema dist/ (rezultat `expo export --platform web`) za GitHub Pages:
// naslov, jezik, ikone i manifest za dodavanje na početni zaslon, 404.html za izravne adrese.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';

// oznaka izdanja: aplikacija je uspoređuje s version.json i sama se osvježi kad izađe nova verzija
const build = (process.env.GITHUB_SHA || String(Date.now())).slice(0, 12);

const base = (process.env.EXPO_BASE_URL || '').replace(/\/$/, '');
let html = readFileSync('dist/index.html', 'utf8');

/**
 * Stražar (ugrađen u stranicu, radi i kad se kod aplikacije uopće ne učita): umjesto praznog crnog zaslona
 * pokaže poruku s tekstom greške i gumb „Učitaj ponovno” (dugu poruku moguće je listati; jezik prema postavci).
 *  – Kod aplikacije se nije učitao (npr. stara spremljena stranica traži datoteku koje nakon nove verzije više
 *    nema): jednom se sam ponovno učita novom adresom; ako ni tada ne uspije, poruka.
 *  – Aplikacija se ne javi (window.__BT_UP__) 10 s nakon učitavanja stranice ili se sruši pri pokretanju: poruka.
 *  – Aplikacija se kasnije sruši toliko da se zaslon isprazni: poruka.
 * Piše se starim JavaScriptom da radi i u pregledniku koji novi kod aplikacije ne razumije.
 */
function btGuard() {
  var lang = 'hr';
  try {
    lang = JSON.parse(localStorage.getItem('batonnage-v1:lang')) === 'en' ? 'en' : 'hr';
  } catch (e) {}
  var T = lang === 'en'
    ? { start: 'Bâtonnage did not start', crash: 'Something went wrong', note: 'Your data is saved.', reload: 'Reload', failed: 'Failed to load: ' }
    : { start: 'Bâtonnage se nije pokrenuo', crash: 'Nešto je pošlo po zlu', note: 'Tvoji podaci su spremljeni.', reload: 'Učitaj ponovno', failed: 'Nije se učitalo: ' };
  var errs = [];
  var shown = false;
  var upSeen = false;
  var up = function () { return !!window.__BT_UP__; };
  var note = function (s) {
    errs.push(String(s).slice(0, 300));
    if (errs.length > 5) errs.shift();
  };
  var nav = function () {
    var u = location.href.replace(/([?&])r=\d+(&|$)/, '$1').replace(/[?&]$/, '');
    location.replace(u + (u.indexOf('?') < 0 ? '?' : '&') + 'r=' + new Date().getTime());
  };
  var reload = function () {
    try {
      for (var i = sessionStorage.length - 1; i >= 0; i--) {
        var k = sessionStorage.key(i);
        if (k && (k.indexOf('bt-update-') === 0 || k === 'bt-heal')) sessionStorage.removeItem(k);
      }
    } catch (e) {}
    nav();
  };
  var show = function (title) {
    if (shown) return;
    shown = true;
    var d = document.createElement('div');
    d.setAttribute('role', 'alert');
    d.id = 'bt-guard';
    // dug popis grešaka: poruka se lista (naslov i gumb se uvijek mogu doseći); kratka stoji u sredini (auto rubovi)
    d.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483647;background:#0D070D;color:#F5EDE6;display:flex;flex-direction:column;align-items:center;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:28px;text-align:center;font:16px/1.4 -apple-system,system-ui,sans-serif';
    var h = document.createElement('div');
    h.style.cssText = 'font:26px/1.2 Georgia,serif;margin-top:auto;margin-bottom:10px';
    h.textContent = title;
    var n = document.createElement('div');
    n.style.cssText = 'color:#B8A7B3;font-size:15px;margin-bottom:10px';
    n.textContent = T.note;
    var p = document.createElement('div');
    // (širok koliko ima mjesta, najviše 360 px; duga adresa bez razmaka lomi se unutar zaslona)
    p.style.cssText = 'color:#8C7484;font:12px/1.45 ui-monospace,Menlo,monospace;width:100%;max-width:360px;word-break:break-word;overflow-wrap:anywhere;white-space:pre-wrap;-webkit-user-select:text;user-select:text;margin-bottom:16px';
    p.textContent = errs.join('\n');
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = T.reload;
    b.style.cssText = 'flex-shrink:0;min-height:44px;margin-bottom:auto;padding:0 20px;border-radius:999px;border:1px solid #F0C27B;background:#F0C27B;color:#1A0E12;font:700 15px -apple-system,system-ui,sans-serif';
    b.onclick = reload;
    d.appendChild(h);
    d.appendChild(n);
    if (errs.length) d.appendChild(p);
    d.appendChild(b);
    (document.body || document.documentElement).appendChild(d);
  };
  var heal = function () {
    try {
      if (!sessionStorage.getItem('bt-heal')) {
        sessionStorage.setItem('bt-heal', '1');
        nav();
        return;
      }
    } catch (e) {}
    show(T.start);
  };
  var empty = function () {
    var r = document.getElementById('root');
    return !r || !r.firstElementChild;
  };
  var check = function () {
    if (shown || !up()) return;
    if (!upSeen) {
      upSeen = true;
      try {
        sessionStorage.removeItem('bt-heal');
      } catch (e) {}
    }
    if (empty()) show(T.crash);
  };
  window.addEventListener('error', function (e) {
    var t = e && e.target;
    if (t && t !== window && t.tagName) {
      // datoteka koja se nije učitala: važan je samo kod aplikacije
      if (t.tagName === 'SCRIPT' && /\/entry-/.test(t.src || '')) {
        note(T.failed + String(t.src).split('/').pop());
        if (!up()) heal();
      }
      return;
    }
    note((e && e.message) || 'error');
    setTimeout(function () {
      if (!up()) show(T.start);
      else check();
    }, 1500);
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason;
    note('Promise: ' + ((r && r.message) || r));
  });
  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () {
      if (!up()) show(T.start);
    }, 10000);
    setInterval(check, 2000);
  });
}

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
  `<script>window.__BT_BUILD__=${JSON.stringify(build)};(${btGuard.toString()})()</script>`,
  '<link rel="preconnect" href="https://fonts.googleapis.com">',
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Manrope:wght@400;500;600;700;800&display=swap">'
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
