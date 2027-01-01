// The private area at /private: one password, a signed cookie, and notes and files kept in
// Netlify Blobs. Nothing private lives in this repository, because the repository is public.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const MIN_PASSWORD = 16;
export const MAX_FILE = 4 * 1024 * 1024;      // a function accepts about 4.5 MB
export const MAX_FAILS = 8, FAIL_WINDOW = 15 * 60e3;
const SESSION = 7 * 86400e3, COOKIE = '__Host-private', ID = /^[a-f0-9]{24}$/;

// What each kind of file is served as. Anything not listed downloads instead of opening.
const TYPES = {
  html: 'text/html; charset=utf-8', htm: 'text/html; charset=utf-8', pdf: 'application/pdf', txt: 'text/plain; charset=utf-8',
  md: 'text/plain; charset=utf-8', csv: 'text/plain; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif',
};

const hash = (s) => createHash('sha256').update(s).digest();
const same = (a, b) => timingSafeEqual(hash(a), hash(b));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const sign = (password, until) => createHmac('sha256', `private-area:${password}`).update(String(until)).digest('hex');

// Changing the password signs every device out, because the signature depends on it.
export const makeSession = (password, now) => `${now + SESSION}.${sign(password, now + SESSION)}`;
export function sessionOk(value, password, now) {
  const [until, mark, extra] = String(value || '').split('.');
  return extra === undefined && /^\d{1,16}$/.test(until) && Number(until) > now && Boolean(mark) && same(mark, sign(password, until));
}
const cookieOf = (req) => (req.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
const setCookie = (value, age) => `${COOKIE}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;

const BASE = {
  'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin', 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains', 'Cross-Origin-Resource-Policy': 'same-origin',
};
const PAGE_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";
// A stored web page runs in a sealed box: its scripts cannot reach this site or its cookies.
const FILE_CSP = "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";

const ic = (i) => `<svg class="ic" aria-hidden="true"><use href="/assets/icons.svg#i-${i}"/></svg>`;
const shell = (title, main, signedIn) => `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>${esc(title)} | Chigozie Nkwopara</title><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<script src="/assets/private.js?v=1"></script><link rel="stylesheet" href="/assets/theme.css?v=16"><link rel="stylesheet" href="/assets/private.css?v=1"></head>
<body class="vault"><a class="skip" href="#main">Skip to content</a>
<header class="bar"><a href="/">${ic('arrow-left')}Portfolio</a>${signedIn ? '<form method="post" action="/private"><button class="plain" name="do" value="logout">Sign out</button></form>' : ''}</header>
<main id="main">${main}</main></body></html>`;
const page = (status, title, main, { signedIn = false, headers = {} } = {}) =>
  new Response(shell(title, main, signedIn), { status, headers: { ...BASE, 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': PAGE_CSP, ...headers } });
const go = (to, headers = {}) => new Response(null, { status: 303, headers: { ...BASE, Location: to, ...headers } });

const login = (status, problem = '') => page(status, 'Private area', `<div class="door"><h1>Private area</h1><p>Notes and files that are not on the public site.</p>
<form method="post" action="/private"><input type="hidden" name="do" value="login"><input class="away" type="text" name="username" value="chigozie" autocomplete="username" tabindex="-1" aria-hidden="true" readonly>
<label for="pw">Password</label><input id="pw" name="password" type="password" autocomplete="current-password" required${problem ? ' aria-invalid="true" aria-describedby="pw-e"' : ''}>${problem ? `<p class="bad" id="pw-e" role="alert">${esc(problem)}</p>` : ''}
<button class="btn main">Open private area</button></form></div>`);

const size = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`);
const day = (ms) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/London' });
const ext = (name) => (/\.([a-z0-9]{1,8})$/i.exec(name)?.[1] || '').toLowerCase();

async function items(store) {
  const { blobs } = await store.list({ prefix: 'item/' });
  const all = await Promise.all(blobs.map(async ({ key }) => ({ id: key.slice(5), ...(await store.getMetadata(key))?.metadata })));
  return all.filter((i) => i.title).sort((a, b) => b.at - a.at);
}
const act = (name, id, label) => `<form method="post" action="/private"><input type="hidden" name="id" value="${id}"><button class="plain" name="do" value="${name}">${label}</button></form>`;
const row = (i) => `<li><a href="/private/item/${i.id}">${ic(i.kind === 'note' ? 'file-text' : 'download')}<span>${esc(i.title)}<small>${i.kind === 'note' ? 'Note' : esc(ext(i.name).toUpperCase() || 'File')}, ${size(i.size)}, ${day(i.at)}</small></span></a>${act('trash', i.id, `Delete<span class="away"> ${esc(i.title)}</span>`)}</li>`;
// Public pages that the homepage does not show.
const ALSO = [['/rotary-hybrid/', 'Rotary engine simulator'], ['/work-with-me', 'Work with me'], ['/tools', 'Tools'], ['/jobs/', 'Job Radar'], ['/sponsor-radar/', 'Sponsor Radar']];

async function dashboard(store, { status = 200, problem = '', at = '' } = {}) {
  const all = await items(store), live = all.filter((i) => !i.gone), bin = all.filter((i) => i.gone);
  const bad = (where) => (at === where && problem ? `<p class="bad" role="alert">${esc(problem)}</p>` : '');
  return page(status, 'Private area', `<h1>Private area</h1>
<section aria-labelledby="h-saved"><h2 id="h-saved">Saved</h2>${live.length ? `<ul class="rows">${live.map(row).join('')}</ul>` : '<p class="empty">Nothing saved yet. Add a file or write a note.</p>'}</section>
<div class="adds"><section aria-labelledby="h-file"><h2 id="h-file">Add a file</h2><form method="post" action="/private" enctype="multipart/form-data"><input type="hidden" name="do" value="file">
<label for="file">File, up to 4 MB</label><input id="file" name="file" type="file" required>${bad('file')}<button class="btn main">Save file</button></form></section>
<section aria-labelledby="h-note"><h2 id="h-note">Write a note</h2><form method="post" action="/private"><input type="hidden" name="do" value="note">
<label for="title">Title</label><input id="title" name="title" maxlength="120" required><label for="text">Note</label><textarea id="text" name="text" rows="6" maxlength="100000" required></textarea>${bad('note')}<button class="btn">Save note</button></form></section></div>
<section aria-labelledby="h-also"><h2 id="h-also">Pages the homepage leaves out</h2><p class="hint">These are public. Anyone with the link can open them.</p><ul class="rows">${ALSO.map(([h, n]) => `<li><a href="${h}">${ic('arrow-right')}<span>${n}</span></a></li>`).join('')}</ul></section>
${bin.length ? `<details><summary>Bin (${bin.length})</summary><ul class="rows">${bin.map((i) => `<li><span class="gone">${esc(i.title)}</span>${act('restore', i.id, `Restore<span class="away"> ${esc(i.title)}</span>`)}${act('erase', i.id, `Delete for good<span class="away"> ${esc(i.title)}</span>`)}</li>`).join('')}</ul></details>` : ''}`, { signedIn: true });
}

async function open(store, id) {
  const got = ID.test(id) ? await store.getWithMetadata(`item/${id}`, { type: 'arrayBuffer' }) : null;
  if (!got || got.metadata.gone) return page(404, 'Not found', '<h1>That item is not here.</h1><p>It may be in the bin.</p><p><a class="btn" href="/private">Back to private area</a></p>', { signedIn: true });
  const { kind, title, name } = got.metadata;
  if (kind === 'note') {
    return page(200, title, `<p><a href="/private">All saved items</a></p><h1>Edit note</h1><form method="post" action="/private"><input type="hidden" name="do" value="note"><input type="hidden" name="id" value="${id}">
<label for="title">Title</label><input id="title" name="title" maxlength="120" required value="${esc(title)}"><label for="text">Note</label><textarea id="text" name="text" rows="18" maxlength="100000" required>\n${esc(Buffer.from(got.data).toString('utf8'))}</textarea><button class="btn main">Save note</button></form>`, { signedIn: true });
  }
  const type = TYPES[ext(name)], web = type?.startsWith('text/html');
  return new Response(got.data, { headers: { ...BASE, 'Content-Type': type || 'application/octet-stream',
    'Content-Security-Policy': web ? FILE_CSP : "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; object-src 'self'; frame-ancestors 'none'",
    'Content-Disposition': `${type ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}` } });
}

// Each wrong password is its own record, so guesses sent at the same moment all count.
async function recentFails(store, who, now) {
  const { blobs } = await store.list({ prefix: `fail/${who}/` });
  const old = blobs.filter((b) => now - Number(b.key.split('/')[2].split('-')[0]) > FAIL_WINDOW);
  await Promise.all(old.map((b) => store.delete(b.key)));
  return blobs.length - old.length;
}

export async function handle(req, { store, password = '', ip = '', now = Date.now() }) {
  const url = new URL(req.url), path = url.pathname.replace(/\/$/, '');
  if (password.length < MIN_PASSWORD) return page(503, 'Private area', '<div class="door"><h1>Private area</h1><p>This area is not set up yet.</p></div>');
  const inside = sessionOk(cookieOf(req), password, now);

  if (req.method === 'GET' || req.method === 'HEAD') {
    if (!inside) return login(path === '/private' ? 200 : 401);
    if (path === '/private') return dashboard(store);
    return open(store, path.replace(/^\/private\/item\//, ''));
  }
  if (req.method !== 'POST' || path !== '/private') return new Response(null, { status: 405, headers: { ...BASE, Allow: 'GET, HEAD, POST' } });

  // Only this site's own forms may post here.
  let from = ''; try { from = new URL(req.headers.get('origin')).host; } catch { /* missing or null */ }
  if (from !== url.host) return new Response('Forbidden', { status: 403, headers: BASE });

  if (!inside) {
    if (Number(req.headers.get('content-length') || 0) > 4096) return login(413, 'Sign in first.');
    const form = new URLSearchParams(await req.text());
    if (form.get('do') !== 'login') return login(401, 'You were signed out. Sign in again.');
    const who = hash(`ip:${ip}`).toString('hex').slice(0, 24);
    if (await recentFails(store, who, now) >= MAX_FAILS) return login(429, 'Too many wrong passwords. Try again in 15 minutes.');
    if (!same(form.get('password') || '', password)) {
      await store.set(`fail/${who}/${now}-${randomBytes(6).toString('hex')}`, '1');
      return login(401, 'That password is not right. Check it and try again.');
    }
    return go('/private', { 'Set-Cookie': setCookie(makeSession(password, now), SESSION / 1000) });
  }

  if (Number(req.headers.get('content-length') || 0) > MAX_FILE + 65536) return dashboard(store, { status: 413, at: 'file', problem: 'That file is over 4 MB. Make it smaller and try again.' });
  const form = await req.formData(), what = form.get('do'), id = String(form.get('id') || '');
  if (what === 'login') return go('/private');
  if (what === 'logout') return go('/private', { 'Set-Cookie': setCookie('', 0) });
  if (what === 'note') {
    const title = String(form.get('title') || '').trim().slice(0, 120), text = String(form.get('text') || '').slice(0, 100000);
    if (!title || !text.trim()) return dashboard(store, { status: 400, at: 'note', problem: 'Add a title and some text.' });
    if (id && (!ID.test(id) || (await store.getMetadata(`item/${id}`))?.metadata.kind !== 'note')) return go('/private');
    await store.set(`item/${id || randomBytes(12).toString('hex')}`, text, { metadata: { kind: 'note', title, size: Buffer.byteLength(text), at: now } });
    return go('/private');
  }
  if (what === 'file') {
    const file = form.get('file');
    if (!file || typeof file === 'string' || !file.size) return dashboard(store, { status: 400, at: 'file', problem: 'Choose a file that is not empty.' });
    if (file.size > MAX_FILE) return dashboard(store, { status: 413, at: 'file', problem: 'That file is over 4 MB. Make it smaller and try again.' });
    const name = (file.name || 'file').replace(/[\u0000-\u001f/\\]/g, '').slice(-120) || 'file';
    await store.set(`item/${randomBytes(12).toString('hex')}`, await file.arrayBuffer(), { metadata: { kind: 'file', title: name, name, size: file.size, at: now } });
    return go('/private');
  }
  if (ID.test(id) && ['trash', 'restore', 'erase'].includes(what)) {
    const key = `item/${id}`, got = await store.getWithMetadata(key, { type: 'arrayBuffer' });
    if (got && what === 'erase' && got.metadata.gone) await store.delete(key);
    if (got && what !== 'erase') await store.set(key, got.data, { metadata: { ...got.metadata, gone: what === 'trash' } });
  }
  return go('/private');
}
