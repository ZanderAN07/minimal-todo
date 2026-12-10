import http from 'node:http';
import { readFile } from 'node:fs/promises';
import worker from '../worker/index.js';

export const PORT = 43127;
export const HOST = '127.0.0.1';

export function createLocalServer() {
  return http.createServer(async (request, response) => {
    const host = request.headers.host || '';
    if (!/^127\.0\.0\.1:\d+$/.test(host)) {
      response.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('Forbidden');
      return;
    }

    if (request.url === '/__health') {
      response.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
      response.end('minimal-todo-local-v1');
      return;
    }

    if (request.url === '/focus.js' && (request.method === 'GET' || request.method === 'HEAD')) {
      const script = await readFile(new URL('../worker/focus.js', import.meta.url));
      response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' });
      response.end(request.method === 'HEAD' ? undefined : script);
      return;
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { allow: 'GET, HEAD' });
      response.end();
      return;
    }

    try {
      const result = await worker.fetch(new Request(`http://${host}${request.url}`, { method: request.method }));
      const headers = Object.fromEntries(result.headers);
      headers['x-content-type-options'] = 'nosniff';
      headers['referrer-policy'] = 'no-referrer';
      response.writeHead(result.status, headers);
      response.end(request.method === 'HEAD' ? undefined : Buffer.from(await result.arrayBuffer()));
    } catch (error) {
      console.error(error);
      response.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('Internal error');
    }
  });
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  createLocalServer().listen(PORT, HOST, () => {
    console.log(`Minimal Todo running at http://${HOST}:${PORT}/`);
  });
}
