import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import { uiServer } from '../docker/serve.mjs';

test('build, runtime settings and SPA routes are available with no development server', async (t) => {
  const server = uiServer('http://localhost:3002');
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = 'http://127.0.0.1:' + address.port;
  const page = await fetch(base + '/logs');
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-security-policy') ?? '', /sha256-/);
  const html = await page.text();
  const script = html.match(/href="(\/_app\/immutable\/[^"]+\.js)"/)?.[1];
  assert.ok(script);
  const asset = await fetch(base + script, { method: 'HEAD' });
  assert.equal(asset.status, 200);
  assert.match(asset.headers.get('cache-control') ?? '', /immutable/);
  const runtime = await fetch(base + '/runtime-env.js');
  assert.equal(runtime.headers.get('cache-control'), 'no-store');
  assert.equal(await runtime.text(), 'window.__RUNTIME_ENV__ = {"PUBLIC_CONSOLE_API_URL":"http://localhost:3002"};');
  assert.equal((await fetch(base + '/package.json')).status, 404);
  assert.equal((await fetch(base + '/logs', { method: 'POST' })).status, 405);
});

test('reject invalid public API configuration', () => {
  for (const entry of ['//example.com', 'https://secret@example.com', 'x', 'https://example.com?token=hidden']) {
    assert.throws(() => uiServer(entry));
  }
});
