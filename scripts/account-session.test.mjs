import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

function moduleUrl(source) {
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText;
  return `data:text/javascript;base64,${Buffer.from(js).toString('base64')}`;
}

test('checking the session preserves the same account, drops stale writes and resets CSRF on account change', async t => {
  const previousWindow = globalThis.window;
  globalThis.window = new EventTarget();
  t.after(() => {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  });
  const apiUrl = moduleUrl(readFileSync(new URL('../src/api.ts', import.meta.url), 'utf8'));
  const { api, verifySession } = await import(apiUrl);
  const { auth, restore } = await import(moduleUrl(readFileSync(new URL('../src/auth.ts', import.meta.url), 'utf8')
    .replace("from './api'", `from '${apiUrl}'`)
    .replace("from 'vue'", `from '${import.meta.resolve('vue')}'`)));

  const writes = [];
  let active = 1;
  let checks = 0;
  let slow;
  t.mock.method(globalThis, 'fetch', async (path, opts) => {
    if (path === '/api/me') { checks++; return Response.json({ id: active }); }
    if (path === '/api/auth/csrf') return Response.json({ headerName: 'X-CSRF', token: 'token-' + active });
    if (path === '/api/slow') return new Promise(resolve => { slow = resolve; });
    writes.push(opts.headers.get('X-CSRF'));
    return new Response(null, { status: 204 });
  });
  const save = () => api('/learning/plan', { method: 'PUT' });
  await restore();
  await save();
  const check = verifySession(restore);
  assert.equal(verifySession(restore), check);
  await Promise.all([check, save()]);
  assert.equal(checks, 2);
  assert.deepEqual(writes, ['token-1', 'token-1']);

  const oldRead = api('/slow');
  active = 2;
  const changed = verifySession(restore);
  await assert.rejects(save(), { name: 'AbortError' });
  await changed;
  slow(new Response(null, { status: 401 }));
  await assert.rejects(oldRead, { name: 'AbortError' });
  assert.equal(auth.user.id, 2);
  await save();
  assert.deepEqual(writes, ['token-1', 'token-1', 'token-2']);
});
