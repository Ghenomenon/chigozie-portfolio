import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { root, pages, scriptSrc } from '../../scripts/update-csp.mjs';

const toml = readFileSync(join(root, 'netlify.toml'), 'utf8');

test('the security policy lists every inline script', () => {
  assert.ok(toml.includes(scriptSrc()), 'An inline script changed. Run: node scripts/update-csp.mjs');
  assert.ok(!/script-src[^;]*unsafe/.test(toml));
});

test('no page uses inline event handlers, which the policy blocks', () => {
  for (const p of pages()) {
    const html = readFileSync(p, 'utf8').replace(/<script\b[\s\S]*?<\/script>/gi, '');
    assert.ok(!/<[^>]+\son[a-z]+\s*=\s*["']/i.test(html), p);
  }
});

test('internal files are blocked on the live site', () => {
  const rules = [...toml.matchAll(/from = "([^"]+)"\s+to = "\/404\.html"\s+status = 404\s+force = true/g)].map((m) => m[1]);
  const blocked = (p) => rules.some((r) => (r.endsWith('/*') ? p.startsWith(r.slice(0, -1)) : p === r));
  const open = new Set(['/jobs/cv.md', '/sponsor-radar/cv.md']);   // the two apps load these
  const files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).trim().split('\n').map((f) => `/${f}`);
  const internal = files.filter((f) => /^\/\.|\/\.|\.(md|toml|ya?ml|py|cjs|lock|env|db)$|\.test\.mjs$|^\/package/.test(f) && !open.has(f));
  assert.deepEqual(internal.filter((f) => !blocked(f)), []);
});
