// GET or POST /.netlify/functions/goal-sync
// Keeps the goal tracker's payments, week numbers and ticked tasks in one place so the
// iPhone and the tablet agree. Needs the GOAL_SYNC_TOKEN environment variable.
// Send the token as "Authorization: Bearer <token>". POST body: { "state": { ... } }.
import { getStore } from '@netlify/blobs';
import { handleSync, tokenOk } from '../lib/goal-sync.mjs';

const headers = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
};

const reply = (status, json) => new Response(JSON.stringify(json), { status, headers });

async function sync(req) {
  const expected = process.env.GOAL_SYNC_TOKEN || '';
  const authorization = req.headers.get('authorization') || '';
  const blobs = getStore('goal-sync');
  const store = { get: () => blobs.get('state', { type: 'json' }), set: (state) => blobs.setJSON('state', state) };
  // Only read what was sent once the token checks out.
  const body = req.method === 'POST' && tokenOk(authorization, expected) ? await req.text() : '';
  const { status, json } = await handleSync({
    method: req.method,
    authorization,
    body,
    store,
    expected,
  });
  return reply(status, json);
}

export default async (req) => {
  try {
    return await sync(req);
  } catch (e) {
    console.error('goal-sync failed', e);   // details stay in the private log
    return reply(500, { ok: false, reason: 'server' });
  }
};

// At most 30 calls a minute per address. Slows down anyone guessing the token.
export const config = { rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
