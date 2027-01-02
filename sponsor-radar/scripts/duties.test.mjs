import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findDuties, isOfficeTitle } from './duties.mjs';
import { buildJob, titleMatchesRoles, DEFAULT_PROFILE, scoreJob } from './lib.mjs';
import { visaVerdict } from './visa.mjs';

const rules = JSON.parse(readFileSync(new URL('../data/visa-rules.json', import.meta.url), 'utf8'));
const mk = (title, description, o = {}) => buildJob({ id: 'x', title, company: 'Acme', url: 'u', source: 'Reed', posted: '2027-01-01', description, ...o }, {}, new Map([['acme', true]]));
const DATA = 'You will write SQL queries, build Power BI dashboards and check data quality each week. Salary £43,000.';

test('an office title with analyst duties is recognised, and the signs are named', () => {
  const d = findDuties('Administrator', DATA);
  assert.equal(d.as, 'data analyst');
  assert.ok(d.signs.includes('SQL') && d.signs.includes('dashboards'));
  assert.equal(findDuties('Operations Coordinator', 'Gather business requirements, run process mapping sessions, support UAT and work with stakeholders.').as, 'business analyst');
  assert.equal(findDuties('Commercial Executive', 'Own forecasting, review sales performance and carry out competitor analysis for pricing.').as, 'commercial analyst');
});

test('ordinary office work is not mistaken for analysis', () => {
  for (const t of [
    'Answer phones, greet visitors, file papers and take minutes. Excellent Word and Excel skills.',
    'Prepare reports for managers, work with stakeholders and meet your KPIs.',
    'Produce reports, offer insight to stakeholders, track KPIs and improve processes.',
    '',
  ]) assert.equal(findDuties('Administrator', t), null, t);
  assert.equal(findDuties('Warehouse Operative', DATA), null, 'office titles only');
  assert.equal(findDuties('Healthcare Assistant', DATA), null);
  assert.equal(findDuties('Data Analyst', DATA), null, 'the title already says it');
  assert.ok(isOfficeTitle('Remote Project Co-ordinator') && !isOfficeTitle('Care Coordinator'));
});

test('a search for data analyst finds it, unless similar titles are off', () => {
  const p = { ...DEFAULT_PROFILE, roles: ['data analyst'] };
  assert.ok(titleMatchesRoles(mk('Administrator', DATA), p));
  assert.ok(!titleMatchesRoles(mk('Administrator', 'Answer phones and file papers.'), p));
  assert.ok(!titleMatchesRoles(mk('Administrator', DATA), { ...p, similarTitles: false }));
  assert.ok(!titleMatchesRoles(mk('Administrator', DATA), { ...p, roles: ['chef'] }));
});

test('the duties open the visa check, but never make it a yes', () => {
  const good = visaVerdict(mk('Administrator', DATA, { salaryMin: 43000, salaryMax: 43000 }), rules);
  assert.equal(good.level, 'check');
  assert.equal(good.state, 'meets');
  assert.match(good.notes[1], /duties read like data analyst work/);
  assert.match(good.notes[1], /SQL/);
  assert.equal(visaVerdict(mk('Administrator', DATA, { salaryMin: 27000, salaryMax: 28000 }), rules).state, 'low', 'pay still has to reach the level');
  assert.equal(visaVerdict(mk('Administrator', 'Answer phones.'), rules).state, 'type');
  const p = { ...DEFAULT_PROFILE, roles: ['data analyst'], needsSponsorship: true };
  assert.ok(scoreJob(mk('Administrator', DATA, { salaryMin: 43000, salaryMax: 43000 }), p, null, rules).score > 3);
});
