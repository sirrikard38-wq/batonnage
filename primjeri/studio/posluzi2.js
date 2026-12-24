// Poslužuje mapu na zadanim vratima: node posluzi2.js <mapa> <vrata>
const http = require('http'), fs = require('fs'), path = require('path');
const R = path.resolve(process.argv[2]);
http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  let f = path.join(R, u === '/' ? 'index.html' : u);
  if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(R, 'index.html');
  s.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(s);
}).listen(+process.argv[3]);
