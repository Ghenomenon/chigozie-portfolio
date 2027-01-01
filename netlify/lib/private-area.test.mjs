import test from 'node:test';
import assert from 'node:assert/strict';
import { handle, makeSession, sessionOk, MAX_FAILS, MAX_FILE } from './private-area.mjs';

const PW = 'a test phrase for tests only', HOST = 'https://example.test', NOW = 1.8e12;
const memory = () => {
  const m = new Map();
  return { m, async set(k, v, o = {}) { m.set(k, { data: typeof v === 'string' ? new TextEncoder().encode(v).buffer : v, metadata: o.metadata || {} }); },
    async getWithMetadata(k) { return m.get(k) || null; }, async getMetadata(k) { return m.get(k) || null; }, async delete(k) { m.delete(k); },
    async list({ prefix }) { return { blobs: [...m.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; } };
};
const cookie = `__Host-private=${makeSession(PW, NOW)}`;
const call = (store, path, { body, headers = {}, password = PW, now = NOW, ip = '1.1.1.1', method } = {}) =>
  handle(new Request(HOST + path, { method: method || (body ? 'POST' : 'GET'), body, headers: { ...(body ? { origin: HOST } : {}), ...headers } }), { store, password, now, ip });
const form = (o) => new URLSearchParams(o);
const firstItem = (s) => [...s.m.keys()].find((k) => k.startsWith('item/')).slice(5);

test('stays shut without a password, or with a short one', async () => {
  for (const password of ['', 'short']) assert.equal((await call(memory(), '/private', { password, headers: { cookie } })).status, 503);
});
test('shows nothing private without a session', async () => {
  const s = memory(); await call(s, '/private', { body: form({ do: 'note', title: 'Secret title', text: 'x' }), headers: { cookie } });
  const home = await call(s, '/private'); assert.ok(!(await home.text()).includes('Secret title'));
  const item = await call(s, `/private/item/${firstItem(s)}`); assert.equal(item.status, 401); assert.ok(!(await item.text()).includes('Secret title'));
  const before = s.m.size; assert.equal((await call(s, '/private', { body: form({ do: 'note', title: 'a', text: 'b' }) })).status, 401); assert.equal(s.m.size, before);
});
test('the right password gives a locked-down cookie', async () => {
  const r = await call(memory(), '/private', { body: form({ do: 'login', password: PW }) });
  assert.equal(r.status, 303); assert.match(r.headers.get('set-cookie'), /^__Host-private=.*HttpOnly; Secure; SameSite=Strict$/);
});
test('sessions expire, and forged or old-password ones fail', () => {
  const v = makeSession(PW, NOW);
  assert.ok(sessionOk(v, PW, NOW)); assert.ok(!sessionOk(v, PW, NOW + 8 * 86400e3)); assert.ok(!sessionOk(v, `${PW}!`, NOW));
  for (const bad of ['', '9999999999999.', `9999999999999.${v.split('.')[1]}`, `${v}.x`]) assert.ok(!sessionOk(bad, PW, NOW), bad);
});
test('wrong passwords lock that address out, even the right one, then it reopens', async () => {
  const s = memory(), t = (password, o) => call(s, '/private', { body: form({ do: 'login', password }), ...o });
  for (let i = 0; i < MAX_FAILS; i++) assert.equal((await t('wrong')).status, 401);
  assert.equal((await t(PW)).status, 429); assert.equal((await t(PW, { ip: '2.2.2.2' })).status, 303);
  assert.equal((await t(PW, { now: NOW + 16 * 60e3 })).status, 303);
});
test('posts from other sites are refused', async () => {
  for (const origin of ['https://evil.test', 'null']) assert.equal((await call(memory(), '/private', { body: form({ do: 'logout' }), headers: { cookie, origin } })).status, 403);
});
test('notes are escaped, edited, binned, restored and erased', async () => {
  const s = memory(), h = { cookie }; await call(s, '/private', { body: form({ do: 'note', title: '<b>T</b>', text: '</textarea><script>x</script>' }), headers: h });
  const id = firstItem(s), view = await (await call(s, `/private/item/${id}`, { headers: h })).text();
  assert.ok(!view.includes('<script>x')); assert.ok(!view.includes('<b>T'));
  await call(s, '/private', { body: form({ do: 'note', id, title: 'New', text: 'two' }), headers: h }); assert.equal(s.m.size, 1); assert.equal(s.m.get(`item/${id}`).metadata.title, 'New');
  const go = (what) => call(s, '/private', { body: form({ do: what, id }), headers: h });
  await go('erase'); assert.equal(s.m.size, 1, 'only the bin can erase'); await go('trash');
  assert.equal((await call(s, `/private/item/${id}`, { headers: h })).status, 404);
  await go('restore'); assert.equal((await call(s, `/private/item/${id}`, { headers: h })).status, 200); await go('trash'); await go('erase'); assert.equal(s.m.size, 0);
});
test('a stored web page is sealed off, and unknown files download', async () => {
  const s = memory(), h = { cookie }, up = async (name) => { s.m.clear(); const f = new FormData(); f.set('do', 'file'); f.set('file', new File(['<p>hi'], name, { type: 'text/html' })); await call(s, '/private', { body: f, headers: h }); return call(s, `/private/item/${firstItem(s)}`, { headers: h }); };
  const web = await up('old.html'); assert.match(web.headers.get('content-security-policy'), /^sandbox allow-scripts/); assert.doesNotMatch(web.headers.get('content-security-policy'), /allow-same-origin/);
  const odd = await up('a.svg'); assert.equal(odd.headers.get('content-type'), 'application/octet-stream'); assert.match(odd.headers.get('content-disposition'), /^attachment/);
});
test('large files are refused, and every reply stays out of search and caches', async () => {
  const f = new FormData(); f.set('do', 'file'); f.set('file', new File([new Uint8Array(MAX_FILE + 1)], 'big.pdf'));
  const s = memory(); assert.equal((await call(s, '/private', { body: f, headers: { cookie } })).status, 413); assert.equal(s.m.size, 0);
  for (const r of [await call(s, '/private'), await call(s, '/private', { headers: { cookie } })]) { assert.match(r.headers.get('x-robots-tag'), /noindex/); assert.match(r.headers.get('cache-control'), /no-store/); }
});
