import { createReadStream, existsSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { createServer } from 'node:http';

const root = resolve('.');
const port = Number.parseInt(process.env.PORT || '4173', 10);

const types = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8']
]);

function getPath(url) {
  const requested = decodeURIComponent(new URL(url, `http://localhost:${port}`).pathname);
  const relative = requested === '/' ? 'index.html' : requested.slice(1);
  const fullPath = normalize(join(root, relative));

  if (!fullPath.startsWith(root)) {
    return null;
  }

  return fullPath;
}

createServer((request, response) => {
  const filePath = getPath(request.url);

  if (!filePath || !existsSync(filePath)) {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Not found');
    return;
  }

  response.writeHead(200, {
    'content-type': types.get(extname(filePath)) || 'application/octet-stream'
  });
  createReadStream(filePath).pipe(response);
}).listen(port, () => {
  console.log(`Secret Room Finder available at http://localhost:${port}/`);
});
