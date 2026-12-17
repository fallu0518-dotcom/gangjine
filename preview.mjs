// dist\ 를 하위 경로(/snack/)로 띄워 상대 주소가 맞는지 본다. 사용: node preview.mjs [포트]  (기본 4317)
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('./dist/', import.meta.url));
const port = Number(process.argv[2] || process.env.PORT || 4317);
const base = '/snack/';
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json' };

createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let path = decodeURIComponent(url.pathname);
  if (path === '/' || path === base.slice(0, -1)) { res.writeHead(302, { location: base }); return res.end(); }
  const send = (code, file) => { res.writeHead(code, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(file)); };
  const notFound = () => send(404, join(dist, '404.html'));
  if (!path.startsWith(base)) return notFound();
  const file = normalize(join(dist, path.slice(base.length)));
  if (!file.startsWith(dist.replace(/[\\/]$/, '') + sep) && file !== dist) return notFound();
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!path.endsWith('/')) { res.writeHead(301, { location: path + '/' }); return res.end(); }
    const index = join(file, 'index.html');
    return existsSync(index) ? send(200, index) : notFound();
  }
  return existsSync(file) ? send(200, file) : notFound();
}).listen(port, '127.0.0.1', () => console.log(`미리보기: http://localhost:${port}${base}`));
