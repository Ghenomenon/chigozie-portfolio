// GET or POST /private: notes and files that only the site owner can open.
// Needs the PRIVATE_PASSWORD environment variable, at least 16 characters. Without it the area stays shut.
import { getStore } from '@netlify/blobs';
import { handle } from '../lib/private-area.mjs';

export default async (req, context) => {
  try {
    // Previews keep their own store, so testing one never touches the real items.
    const name = context.deploy?.context === 'production' ? 'private-area' : 'private-area-preview';
    return await handle(req, { store: getStore({ name, consistency: 'strong' }), password: process.env.PRIVATE_PASSWORD || '', ip: context.ip || '' });
  } catch (e) {
    console.error('private-area failed', e);   // details stay in the private log
    return new Response('Something went wrong. Try again in a minute.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
  }
};

export const config = { path: ['/private', '/private/item/:id'] };
