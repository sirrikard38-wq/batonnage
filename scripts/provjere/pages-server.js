// Oponaša GitHub Pages: /batonnage/* iz dist, nepostojeće putanje dobivaju 404.html
const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..', '..', 'dist');
const types = { '.html': 'text/html', '.js': 'application/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.ico': 'image/x-icon', '.ttf': 'font/ttf' };
http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (!u.startsWith('/batonnage')) { res.writeHead(404); return res.end('no'); }
  let p = path.join(root, u.replace(/^\/batonnage/, '') || '/');
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) { res.writeHead(404, { 'Content-Type': 'text/html' }); return res.end(fs.readFileSync(path.join(root, '404.html'))); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(fs.readFileSync(p));
}).listen(8766);
