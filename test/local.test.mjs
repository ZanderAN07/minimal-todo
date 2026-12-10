import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createLocalServer } from '../local/server.mjs';

test('local app serves the todo UI only on loopback', async () => {
  const server = createLocalServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const port = server.address().port;
    const res = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /添加任务/);
    const focusModule = await fetch(`http://127.0.0.1:${port}/focus.js`);
    assert.equal(focusModule.status, 200);
    assert.match(await focusModule.text(), /export function startSession/);
    const badHostStatus = await new Promise((resolve, reject) => {
      http.get({ hostname: '127.0.0.1', port, path: '/', headers: { Host: 'evil.example' } }, res => {
        res.resume();
        resolve(res.statusCode);
      }).on('error', reject);
    });
    assert.equal(badHostStatus, 403);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
