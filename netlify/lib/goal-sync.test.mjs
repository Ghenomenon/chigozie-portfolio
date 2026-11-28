import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitize, mergeState, tokenOk, handleSync, emptyState } from './goal-sync.mjs';

const pay = (id, ts, extra = {}) => ({ id, date: '2026-12-02', amount: 750, client: 'Acme', ts, ...extra });
const memory = (initial = null) => { let v = initial; return { get: async () => v, set: async (s) => { v = s; }, peek: () => v }; };

test('sanitize drops malformed records and keeps good ones', () => {
  const s = sanitize({
    payments: [pay('a', 1), { id: 'bad id!', date: '2026-12-02', amount: 5, ts: 1 }, { id: 'b', date: 'tomorrow', amount: 5, ts: 1 }, { id: 'c', date: '2026-12-02', amount: -4, ts: 1 }, { id: 'd', deleted: true, ts: 9 }, null],
    weeks: { '2026-11-30': { messages: 12, replies: 1.5, calls: 'x', paid: 0, ts: 5 }, nope: { messages: 1 } },
    done: { '2026-11-30': { items: [1, 1, 0, -1, 'a', 99], ts: 3 }, '2026-12-01': { items: 'no' } },
  });
  assert.deepEqual(s.payments.map((p) => p.id), ['a', 'd']);
  assert.deepEqual(s.weeks['2026-11-30'], { messages: 12, replies: 0, calls: 0, paid: 0, ts: 5 });
  assert.deepEqual(Object.keys(s.weeks), ['2026-11-30']);
  assert.deepEqual(s.done['2026-11-30'].items, [0, 1]);
  assert.deepEqual(Object.keys(s.done), ['2026-11-30']);
});

test('sanitize copes with junk input', () => {
  for (const v of [null, undefined, 5, 'x', [], { payments: 3, weeks: [], done: 'z' }]) assert.deepEqual(sanitize(v), emptyState());
});

test('the newer record wins, for every kind of record', () => {
  const a = { payments: [pay('p', 10, { amount: 100 })], weeks: { '2026-11-30': { messages: 5, ts: 10 } }, done: { '2026-11-30': { items: [0], ts: 10 } } };
  const b = { payments: [pay('p', 20, { amount: 200 })], weeks: { '2026-11-30': { messages: 9, ts: 5 } }, done: { '2026-11-30': { items: [0, 1], ts: 20 } } };
  const m = mergeState(a, b);
  assert.equal(m.payments[0].amount, 200);
  assert.equal(m.weeks['2026-11-30'].messages, 5);
  assert.deepEqual(m.done['2026-11-30'].items, [0, 1]);
});

test('records that only one side has are all kept', () => {
  const m = mergeState({ payments: [pay('a', 1)], weeks: { '2026-11-30': { messages: 1, ts: 1 } } }, { payments: [pay('b', 2)], done: { '2026-12-01': { items: [0], ts: 2 } } });
  assert.deepEqual(m.payments.map((p) => p.id), ['a', 'b']);
  assert.ok(m.weeks['2026-11-30'] && m.done['2026-12-01']);
});

test('a delete beats the payment it deletes, from either side', () => {
  const live = { payments: [pay('p', 10)] }, dead = { payments: [{ id: 'p', deleted: true, ts: 15 }] };
  assert.equal(mergeState(live, dead).payments[0].deleted, true);
  assert.equal(mergeState(dead, live).payments[0].deleted, true);
  // a payment re-saved after the delete comes back
  assert.equal(mergeState({ payments: [pay('p', 30)] }, dead).payments[0].deleted, undefined);
  // same time: the delete wins
  assert.equal(mergeState({ payments: [pay('p', 15)] }, dead).payments[0].deleted, true);
});

test('merging is repeatable and order does not matter', () => {
  const a = { payments: [pay('a', 1), pay('b', 5)], weeks: { '2026-11-30': { messages: 3, ts: 4 } }, done: {} };
  const b = { payments: [pay('b', 7, { amount: 1 }), { id: 'a', deleted: true, ts: 3 }], weeks: { '2026-11-30': { messages: 8, ts: 9 } }, done: { '2026-12-01': { items: [2], ts: 1 } } };
  assert.deepEqual(mergeState(a, b), mergeState(b, a));
  const once = mergeState(a, b);
  assert.deepEqual(mergeState(once, once), once);
  assert.deepEqual(mergeState(once, a), once);
});

test('token check', () => {
  assert.ok(tokenOk('Bearer s3cret', 's3cret'));
  assert.ok(!tokenOk('Bearer wrong', 's3cret'));
  assert.ok(!tokenOk('s3cret', 's3cret'));
  assert.ok(!tokenOk('Bearer ', 's3cret'));
  assert.ok(!tokenOk('Bearer s3cret', ''));
  assert.ok(!tokenOk(undefined, 's3cret'));
});

test('requests are refused without the right token, and nothing is stored', async () => {
  const store = memory();
  const base = { method: 'POST', body: JSON.stringify({ state: { payments: [pay('a', 1)] } }), store, expected: 'tok' };
  assert.equal((await handleSync({ ...base, authorization: '' })).status, 401);
  assert.equal((await handleSync({ ...base, authorization: 'Bearer nope' })).status, 401);
  assert.equal((await handleSync({ ...base, authorization: 'Bearer tok', expected: '' })).status, 503);
  assert.equal(store.peek(), null);
});

test('two devices end up with the same data', async () => {
  const store = memory();
  const call = (state) => handleSync({ method: 'POST', authorization: 'Bearer tok', body: JSON.stringify({ state }), store, expected: 'tok' });
  const phone = await call({ payments: [pay('a', 1)], weeks: {}, done: {} });
  assert.equal(phone.status, 200);
  const tablet = await call({ payments: [pay('b', 2)], weeks: { '2026-11-30': { messages: 4, ts: 2 } }, done: {} });
  assert.deepEqual(tablet.json.state.payments.map((p) => p.id), ['a', 'b']);
  const again = await handleSync({ method: 'GET', authorization: 'Bearer tok', store, expected: 'tok' });
  assert.deepEqual(again.json.state, tablet.json.state);
});

test('bad bodies are rejected', async () => {
  const store = memory();
  const call = (body, method = 'POST') => handleSync({ method, authorization: 'Bearer tok', body, store, expected: 'tok' });
  assert.equal((await call('{not json')).status, 400);
  assert.equal((await call('{"state":5}')).status, 400);
  assert.equal((await call('x'.repeat(300000))).status, 413);
  assert.equal((await call('', 'PUT')).status, 405);
});
