// Izrađuje ikone aplikacije iz loga (lukovi vrtloga u obliku bačve + štap).
// Pokretanje: node scripts/make-icons.js  (treba Playwright s Chromiumom)
const { chromium } = require('playwright');
const path = require('path');

function arcs() {
  const rows = [[31, 13, 200], [42, 18.5, 260], [53, 18.5, 320], [64, 13, 20]];
  return rows.map(([yc, rx, a0]) => {
    let d = '';
    for (let k = 0; k <= 40; k++) {
      const a = ((a0 + (300 * k) / 40) * Math.PI) / 180;
      d += (k ? ' L' : 'M') + (32 + rx * Math.cos(a)).toFixed(1) + ' ' + (yc + 3.8 * Math.sin(a)).toFixed(1);
    }
    return d;
  }).join(' ');
}

// mark: viewBox 64x72; scale = koliko piksela visine zauzima znak
function svg(size, { bg, ink, accent, scale, round }) {
  const h = size * scale;
  const w = (h * 64) / 72;
  const x = (size - w) / 2;
  const y = (size - h) / 2;
  const rect = bg ? `<rect width="${size}" height="${size}" rx="${round ? size * 0.22 : 0}" fill="${bg}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${rect}
    <g transform="translate(${x} ${y}) scale(${w / 64})">
      <path d="M32 7 V26" stroke="${ink}" stroke-width="3" stroke-linecap="round" fill="none"/>
      <circle cx="32" cy="5" r="3.2" fill="${ink}"/>
      <path d="${arcs()}" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>
    </g></svg>`;
}

const out = (f) => path.join(__dirname, '..', f.includes('/') ? f : path.join('assets', f));
const jobs = [
  ['icon.png', 1024, { bg: '#8A2442', ink: '#FFFFFF', accent: '#FFFFFF', scale: 0.62 }],
  ['android-icon-foreground.png', 512, { ink: '#FFFFFF', accent: '#FFFFFF', scale: 0.42 }],
  ['android-icon-background.png', 512, { bg: '#8A2442', ink: '#8A2442', accent: '#8A2442', scale: 0.0001 }],
  ['android-icon-monochrome.png', 432, { ink: '#FFFFFF', accent: '#FFFFFF', scale: 0.42 }],
  ['splash-icon.png', 1024, { ink: '#F5EDE6', accent: '#F0C27B', scale: 0.4 }],
  ['favicon.png', 48, { bg: '#8A2442', ink: '#FFFFFF', accent: '#FFFFFF', scale: 0.72, round: true }],
  // web aplikacija (dodavanje na početni zaslon)
  ['public/icons/icon-192.png', 192, { bg: '#8A2442', ink: '#FFFFFF', accent: '#FFFFFF', scale: 0.62 }],
  ['public/icons/icon-512.png', 512, { bg: '#8A2442', ink: '#FFFFFF', accent: '#FFFFFF', scale: 0.62 }],
  ['public/icons/icon-512-maskable.png', 512, { bg: '#8A2442', ink: '#FFFFFF', accent: '#FFFFFF', scale: 0.5 }],
  ['public/icons/apple-touch-icon.png', 180, { bg: '#8A2442', ink: '#FFFFFF', accent: '#FFFFFF', scale: 0.62 }]
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const [file, size, opt] of jobs) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg(size, opt)}</body></html>`);
    await page.locator('svg').screenshot({ path: out(file), omitBackground: true });
    console.log('ok', file);
  }
  await browser.close();
})();
