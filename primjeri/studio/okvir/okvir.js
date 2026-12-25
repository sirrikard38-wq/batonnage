// Kao preglednik artefakata: roditelj na drugoj adresi, primjer u izoliranom okviru (iframe) ispod zaglavlja
const http = require('http');
http.createServer((q, s) => {
  s.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  s.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#222;overflow:hidden}header{height:52px;color:#fff;font:16px sans-serif;display:flex;align-items:center;padding:0 16px}iframe{display:block;border:0;width:100%;height:calc(100% - 52px)}</style><header>Artefakt</header><iframe sandbox="allow-scripts allow-same-origin allow-forms allow-popups" src="http://127.0.0.1:8795/"></iframe>`);
}).listen(8796);
