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

test('homepage leads with current credentials and preserves decision evidence', () => {
  const home = read('index.html');
  const hero = home.match(/<section class="uh"[\s\S]*?<\/section>/)[0];
  assert.match(hero, /Newcastle upon Tyne/);
  assert.match(hero, /Right to work in the UK/);
  assert.doesNotMatch(hero, /nearly eight years|moving into a UK analyst role/);
  for (const id of ['quality-proof','process-proof','pricing-proof','race','cut']) assert.match(home, new RegExp('id="' + id + '"'));
  for (const phrase of ['Other activity may have contributed.', 'An observed difference, not proof of cause.', '3,204 simulated SKUs in Power BI. No savings are claimed.', 'Maps and requirement reconstructed for this portfolio.']) assert.ok(home.includes(phrase), phrase);
  assert.doesNotMatch(home, /Rotary engine simulator/);
  assert.match(read('tools.html'), /Other engineering experiment: rotary engine simulator/);
  assert.match(home, /class="bi-preview"/);
  assert.match(home, /name="twitter:image"/);
});
