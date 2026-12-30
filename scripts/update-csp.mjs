// Lists every inline script on the site by fingerprint in the Content-Security-Policy,
// so the browser runs those and refuses any script an attacker manages to inject.
// Run after changing an inline <script>: node scripts/update-csp.mjs
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export function pages(dir = root) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((f) => {
    if (f.name.startsWith('.') || f.name === 'node_modules') return [];
    const p = join(dir, f.name);
    return f.isDirectory() ? pages(p) : f.name.endsWith('.html') ? [p] : [];
  });
}

export function inlineHashes() {
  const out = new Set();
  for (const p of pages()) {
    for (const [, attrs, code] of readFileSync(p, 'utf8').replace(/\r\n?/g, '\n').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (/\ssrc\s*=/i.test(attrs) || /application\/ld\+json/i.test(attrs)) continue;
      out.add(`'sha256-${createHash('sha256').update(code).digest('base64')}'`);
    }
  }
  return [...out].sort();
}

export const scriptSrc = () => `script-src 'self' ${inlineHashes().join(' ')};`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = join(root, 'netlify.toml');
  const before = readFileSync(file, 'utf8');
  const after = before.replace(/script-src [^;"]*;/, () => scriptSrc());
  if (after !== before) writeFileSync(file, after);
  console.log(after === before ? 'Already up to date' : 'netlify.toml updated');
}
