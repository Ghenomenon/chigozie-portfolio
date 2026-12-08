// GET or POST /.netlify/functions/goal-sync
// Keeps the goal tracker's payments, week numbers and ticked tasks in one place so the
// iPhone and the tablet agree. Needs the GOAL_SYNC_TOKEN environment variable.
// Send the token as "Authorization: Bearer <token>". POST body: { "state": { ... } }.
import { getStore } from '@netlify/blobs';
import { handleSync } from '../lib/goal-sync.mjs';

const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };

export default async (req) => {
  const blobs = getStore('goal-sync');
  const store = { get: () => blobs.get('state', { type: 'json' }), set: (state) => blobs.setJSON('state', state) };
  const body = req.method === 'POST' ? await req.text() : '';
  const { status, json } = await handleSync({
    method: req.method,
    authorization: req.headers.get('authorization') || '',
    body,
    store,
    expected: process.env.GOAL_SYNC_TOKEN || '',
  });
  return new Response(JSON.stringify(json), { status, headers });
};

// At most 30 calls a minute per address. Slows down anyone guessing the token.
export const config = { rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
