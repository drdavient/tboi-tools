import { createReadStream, statSync } from 'node:fs';
import { dirname, extname, isAbsolute, join, normalize, relative, resolve } from 'node:path';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(import.meta.url);

export const SERVER_ROOT = resolve(dirname(scriptPath), '..');
export const DEFAULT_HOST = '127.0.0.1';

const port = Number.parseInt(process.env.PORT || '4173', 10);

const types = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8']
]);

function isInsideRoot(filePath, root) {
  const relativePath = relative(root, filePath);
  return relativePath === '' || (!relativePath.startsWith('..') && !isAbsolute(relativePath));
}

export function getPath(url, root = SERVER_ROOT) {
  let requested;

  try {
    requested = decodeURIComponent(new URL(url, `http://localhost:${port}`).pathname);
  } catch {
    return null;
  }

  const relativeRequest = requested === '/' ? 'index.html' : requested.slice(1);
  const fullPath = normalize(join(root, relativeRequest));

  if (!isInsideRoot(fullPath, root)) {
    return null;
  }

  return fullPath;
}

export function isServeableFile(filePath) {
  try {
    return statSync(filePath).isFile();
  } catch {
    return false;
  }
}

export function createStaticServer(root = SERVER_ROOT) {
  return createServer((request, response) => {
    const filePath = getPath(request.url, root);

    if (!filePath || !isServeableFile(filePath)) {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('Not found');
      return;
    }

    response.writeHead(200, {
      'content-type': types.get(extname(filePath)) || 'application/octet-stream'
    });
    createReadStream(filePath)
      .on('error', () => {
        if (!response.headersSent) {
          response.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
        }
        response.end('Unable to read file');
      })
      .pipe(response);
  });
}

export function startServer(root = SERVER_ROOT, serverPort = port, host = process.env.HOST || DEFAULT_HOST) {
  const server = createStaticServer(root);

  const onListen = () => {
    const displayHost = host === DEFAULT_HOST ? 'localhost' : host;
    console.log(`Secret Room Finder available at http://${displayHost}:${serverPort}/`);
  };

  server.listen(serverPort, host, onListen);

  return server;
}

if (resolve(process.argv[1] || '') === scriptPath) {
  startServer();
}
