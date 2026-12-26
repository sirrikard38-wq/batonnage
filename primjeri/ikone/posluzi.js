// Poslužuje izlaz/ na vratima 8797 (samo za provjere)
const http = require('http'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, 'izlaz');
http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  let f = path.join(R, u === '/' ? 'index.html' : u);
  if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(R, 'index.html');
  s.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(s);
}).listen(8797);
