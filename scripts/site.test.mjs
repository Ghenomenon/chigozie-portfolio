// Pages call shared functions through window.site. A renamed or removed one breaks a page without any build error.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');
const has = read('assets/site.js').match(/window\.site = \{([^}]*)\}/)[1].split(',').map((s) => s.trim());

test('every shared function a page uses exists in site.js', () => {
  const files = [...readdirSync(root).filter((f) => f.endsWith('.html')), ...readdirSync(new URL('assets/', root)).filter((f) => f.endsWith('.js')).map((f) => 'assets/' + f)];
  for (const f of files) {
    const s = read(f), used = [...s.matchAll(/window\.site\??\.(\w+)/g)].map((m) => m[1]);
    for (const m of s.matchAll(/\{([^{}]*)\} = window\.site/g)) used.push(...m[1].split(',').map((x) => x.trim()));
    for (const name of used) assert.ok(has.includes(name), `${f} uses window.site.${name}, which site.js does not have`);
  }
});
