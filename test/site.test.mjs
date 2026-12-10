import test from 'node:test';
import assert from 'node:assert/strict';
import { Script } from 'node:vm';
import worker from '../worker/index.js';

test('serves Chinese todo app with local task controls', async () => {
  const res = await worker.fetch(new Request('https://example.com/'));
  const html = await res.text();
  assert.equal(res.status, 200);
  assert.match(html, /收件箱/);
  assert.match(html, /今天/);
  assert.match(html, /localStorage/);
  assert.match(html, /添加任务/);
});

test('offers top-level groups without decorative copy', async () => {
  const res = await worker.fetch(new Request('https://example.com/'));
  const html = await res.text();
  assert.match(html, /新建分组/);
  assert.match(html, /taskGroup/);
  assert.match(html, /groupBackdrop/);
  assert.doesNotMatch(html, /为重要的事留出空间|任务仅保存在当前浏览器|YOUR SPACE|把想做的事，放在这里/);
});

test('has a start workspace with a next step and focus controls', async () => {
  const res = await worker.fetch(new Request('https://example.com/'));
  const html = await res.text();
  assert.match(html, /data-view="focus"/);
  assert.match(html, /function startSession\(/);
  assert.doesNotMatch(html, /from '\/focus\.js'/);
  assert.match(html, /id="nextStep"/);
  assert.match(html, /id="focusClock"/);
  assert.match(html, /id="focusStart"/);
  assert.match(html, /id="focusPause"/);
});

test('English and Chinese views share task storage and keep the start workspace', async () => {
  const english = await (await worker.fetch(new Request('https://example.com/?lang=en'))).text();
  const chinese = await (await worker.fetch(new Request('https://example.com/'))).text();
  assert.match(english, /<html lang="en">/);
  assert.match(english, /Inbox/);
  assert.match(english, /Add task/);
  assert.match(english, /Start/);
  assert.match(english, /Next step/);
  assert.match(english, /Search results/);
  assert.match(english, /Delete project “/);
  assert.match(english, /Its tasks will move to the Inbox/);
  assert.match(english, /href="\/" lang="zh-CN">中文/);
  assert.match(chinese, /href="\/\?lang=en" lang="en">English/);
  for (const html of [english, chinese]) {
    const [, script] = html.match(/<script>([\s\S]*?)<\/script>/);
    assert.match(script, /KEY='minimal-todo-v1'/);
    assert.doesNotThrow(() => new Script(script));
  }
});

test('rejects private preview targets', async () => {
  for (const url of ['http://localhost/', 'http://127.0.0.1/', 'https://192.168.1.1/', 'file:///etc/passwd']) {
    const res = await worker.fetch(new Request('https://example.com/api/preview?url=' + encodeURIComponent(url)));
    assert.equal(res.status, 400, url);
  }
});

test('extracts safe metadata from a public page', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('<html><head><title>Example Title</title><meta property="og:description" content="Example summary"><meta property="og:image" content="/cover.png"></head></html>', {headers:{'content-type':'text/html'}});
  try {
    const res = await worker.fetch(new Request('https://example.com/api/preview?url=https%3A%2F%2Fexample.org%2Farticle'));
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.title, 'Example Title');
    assert.equal(data.description, 'Example summary');
    assert.equal(data.image, 'https://example.org/cover.png');
  } finally { globalThis.fetch = originalFetch; }
});
