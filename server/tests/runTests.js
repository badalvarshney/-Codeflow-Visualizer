import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/index.js';

const app = createApp();
const server = http.createServer(app);

async function request(method, path, body) {
  const port = server.address().port;
  const res = await fetch(`http://127.0.0.1:${port}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

try {
  // 1. Health check
  const health = await request('GET', '/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.ok, true);

  // 2. Valid JS execution
  const validExec = await request('POST', '/api/execute', {
    language: 'javascript',
    code: 'const x = 6 * 7; console.log("Answer:", x); x;',
  });
  assert.equal(validExec.status, 200);
  assert.equal(validExec.data.ok, true);
  assert.equal(validExec.data.logs[0].message, 'Answer: 42');
  assert.equal(validExec.data.result, '42');

  // 3. Infinite loop timeout protection
  const timeoutExec = await request('POST', '/api/execute', {
    language: 'javascript',
    code: 'while (true) {}',
  });
  assert.equal(timeoutExec.status, 422);
  assert.equal(timeoutExec.data.ok, false);
  assert.match(timeoutExec.data.error.name, /Error/);

  // 4. Blocked host access (process / require)
  const blockedExec = await request('POST', '/api/execute', {
    language: 'javascript',
    code: 'process.exit(1);',
  });
  assert.equal(blockedExec.status, 422);
  assert.equal(blockedExec.data.ok, false);

  // 5. Unsupported server language
  const unsupportedExec = await request('POST', '/api/execute', {
    language: 'python',
    code: 'print("hello")',
  });
  assert.equal(unsupportedExec.status, 400);
  assert.equal(unsupportedExec.data.unsupported, true);

  // 6. Snippet save & retrieve
  const created = await request('POST', '/api/snippets', {
    techId: 'javascript',
    title: 'Closure test',
    code: 'function outer() { return 1; }',
  });
  assert.equal(created.status, 201);
  const id = created.data.snippet.id;
  const fetched = await request('GET', `/api/snippets/${id}`);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.data.snippet.title, 'Closure test');

  console.log('All 6 backend API & sandbox security tests passed.');
} finally {
  server.close();
}
