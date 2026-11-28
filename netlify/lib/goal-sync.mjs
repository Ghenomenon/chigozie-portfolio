// Merge rules and request handling for the goal tracker sync.
// State shape (the same on the server, the tablet page and the iPhone scripts):
//   payments: [{ id, date, amount, client, ts, deleted? }]
//   weeks:    { "YYYY-MM-DD": { messages, replies, calls, paid, ts } }   key = Monday of the week
//   done:     { "YYYY-MM-DD": { items: [0, 1], ts } }                    key = the day
// The record with the higher ts wins. A deleted payment stays as a tombstone so
// the delete reaches every device.
import { createHash, timingSafeEqual } from 'node:crypto';

export const LIMITS = { payments: 5000, weeks: 300, done: 1000, body: 262144 };
const ID = /^[A-Za-z0-9_-]{1,64}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const emptyState = () => ({ payments: [], weeks: {}, done: {} });

const num = (v, max) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? v : null);
const count = (v) => (Number.isInteger(v) && v >= 0 && v <= 100000 ? v : 0);
const stamp = (v) => (Number.isInteger(v) && v >= 0 && v <= 8.64e15 ? v : 0);

// Keep only well-formed records. Anything else is dropped, never repaired.
export function sanitize(input) {
  const out = emptyState();
  const s = input && typeof input === 'object' ? input : {};
  for (const p of Array.isArray(s.payments) ? s.payments.slice(0, LIMITS.payments) : []) {
    if (!p || typeof p.id !== 'string' || !ID.test(p.id)) continue;
    if (p.deleted === true) { out.payments.push({ id: p.id, deleted: true, ts: stamp(p.ts) }); continue; }
    const amount = num(p.amount, 1e8);
    if (amount === null || amount <= 0 || typeof p.date !== 'string' || !DAY.test(p.date)) continue;
    out.payments.push({ id: p.id, date: p.date, amount, client: typeof p.client === 'string' ? p.client.slice(0, 80) : '', ts: stamp(p.ts) });
  }
  const weeks = s.weeks && typeof s.weeks === 'object' ? Object.entries(s.weeks).slice(0, LIMITS.weeks) : [];
  for (const [k, w] of weeks) {
    if (!DAY.test(k) || !w || typeof w !== 'object') continue;
    out.weeks[k] = { messages: count(w.messages), replies: count(w.replies), calls: count(w.calls), paid: count(w.paid), ts: stamp(w.ts) };
  }
  const done = s.done && typeof s.done === 'object' ? Object.entries(s.done).slice(0, LIMITS.done) : [];
  for (const [k, d] of done) {
    if (!DAY.test(k) || !d || !Array.isArray(d.items)) continue;
    const items = [...new Set(d.items.filter((i) => Number.isInteger(i) && i >= 0 && i < 30))].sort((a, b) => a - b);
    out.done[k] = { items, ts: stamp(d.ts) };
  }
  return out;
}

const newer = (a, b) => (a.ts !== b.ts ? a.ts > b.ts : false);

export function mergeState(a, b) {
  const x = sanitize(a), y = sanitize(b);
  const byId = new Map();
  for (const p of [...x.payments, ...y.payments]) {
    const cur = byId.get(p.id);
    if (!cur || newer(p, cur) || (p.ts === cur.ts && p.deleted && !cur.deleted)) byId.set(p.id, p);
  }
  const payments = [...byId.values()].sort((m, n) => m.ts - n.ts || (m.id < n.id ? -1 : 1));
  const pick = (m, n) => {
    const out = {};
    for (const k of new Set([...Object.keys(m), ...Object.keys(n)])) {
      out[k] = !m[k] ? n[k] : !n[k] ? m[k] : newer(n[k], m[k]) ? n[k] : m[k];
    }
    return out;
  };
  return { payments, weeks: pick(x.weeks, y.weeks), done: pick(x.done, y.done) };
}

const digest = (s) => createHash('sha256').update(String(s)).digest();
export function tokenOk(header, expected) {
  if (!expected || typeof header !== 'string') return false;
  const m = /^Bearer (.+)$/.exec(header.trim());
  return !!m && timingSafeEqual(digest(m[1]), digest(expected));
}

// store: { get(): Promise<object|null>, set(state): Promise<void> }
export async function handleSync({ method, authorization, body, store, expected }) {
  if (!expected) return { status: 503, json: { ok: false, reason: 'not-configured' } };
  if (!tokenOk(authorization, expected)) return { status: 401, json: { ok: false, reason: 'unauthorised' } };
  if (method !== 'GET' && method !== 'POST') return { status: 405, json: { ok: false, reason: 'method' } };
  const stored = sanitize(await store.get());
  if (method === 'GET') return { status: 200, json: { ok: true, state: stored } };
  if (typeof body !== 'string' || body.length > LIMITS.body) return { status: 413, json: { ok: false, reason: 'too-large' } };
  let parsed;
  try { parsed = JSON.parse(body); } catch { return { status: 400, json: { ok: false, reason: 'bad-json' } }; }
  if (!parsed || typeof parsed !== 'object' || typeof parsed.state !== 'object') return { status: 400, json: { ok: false, reason: 'bad-state' } };
  const merged = mergeState(stored, parsed.state);
  await store.set(merged);
  return { status: 200, json: { ok: true, state: merged } };
}
