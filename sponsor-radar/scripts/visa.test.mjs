import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readSponsorship, legalName, roleCheck, payIsEstimate, visaVerdict } from './visa.mjs';
import { registerHas } from './lib.mjs';

const at = (p) => new URL(p, import.meta.url);
const rules = JSON.parse(readFileSync(at('../data/visa-rules.json'), 'utf8'));
const register = new Uint8Array(readFileSync(at('../data/register.bin')));
const job = (o) => ({ title: 'Data Analyst', company: 'Acme', salaryUnit: 'year', salaryMin: 45000, salaryMax: 45000, summary: 'Salary £45,000', sponsorship: 'unknown', sponsorLicence: 'licensed', agency: false, ...o });

test('wording that turns sponsorship down is read as a refusal', () => {
  for (const t of [
    "We're sorry, but we do not currently offer sponsorship to applicants.",
    'Elizabeth Finn Homes do not currently provide sponsorship, but we welcome applications',
    'We are unable to offer visa sponsorship.',
    'We can\u2019t offer visa sponsorship, but we review sponsorship role by role',
    'This post will not be open to Sponsorship under the UKVI scheme',
    'as we are unable to offer visa sponsorship or 20-hour contracts',
    'Please do not apply if you require sponsorship',
    'We are not able to support applications that require sponsorship',
    'This position does not meet the requirements for sponsorship under current UK immigration guidelines',
    'Unable to offer a job to anyone who needs employer sponsorship',
    'we will be surrendering the Riverside Sponsorship licence',
    'No sponsorship positions available',
    'You must have the right to work in the UK without the need for sponsorship',
    'Sponsorship is not available for this role',
  ]) assert.equal(readSponsorship(t), 'refused', t);
});

test('a real offer is read as an offer, and a vague mention as unclear', () => {
  for (const t of ['Sponsorship - Available', 'Visa sponsorship available. Hybrid.', 'We can offer sponsorship for the right person', 'If you do not have the right to work in the UK, we can provide visa sponsorship'])
    assert.equal(readSponsorship(t), 'offered', t);
  for (const t of ['Sponsorship may be available depending on the role', 'Skilled Worker visa holders welcome']) assert.equal(readSponsorship(t), 'unclear', t);
  for (const t of ['advising corporates, sponsors, lenders and other stakeholders', 'Report to the project sponsor', 'Great benefits', '']) assert.equal(readSponsorship(t), 'unknown', t);
});

test('every trade name on the list leads to an employer that is on the register', () => {
  for (const n of ['Tesco', 'ASDA', 'WM Morrisons', 'Aldi', 'Specsavers', 'Cygnet']) assert.ok(registerHas(register, legalName(n)), n);
  assert.equal(legalName('Tesco Insurance Brokers Leeds'), 'Tesco Insurance Brokers Leeds', 'only an exact trade name is swapped');
});

test('the role needs an eligible job type and enough pay', () => {
  const s = (o) => roleCheck(job(o), rules).state;
  assert.equal(s({}), 'meets');
  assert.equal(s({ salaryMin: 36000, salaryMax: 38000 }), 'reduced', 'only the lower rate for under 26s and recent graduates');
  assert.equal(s({ salaryMin: 28000, salaryMax: 30000 }), 'low');
  assert.equal(s({ salaryMin: 38000, salaryMax: 45000 }), 'range');
  assert.equal(s({ salaryMin: null, salaryMax: null, salaryUnit: null }), 'nopay');
  assert.equal(s({ title: 'Business Analyst', salaryMin: 45000, salaryMax: 45000 }), 'reduced', 'a business analyst needs 50,200');
  assert.equal(s({ title: 'Support Worker' }), 'type');
  assert.equal(s({ title: 'Warehouse Operative' }), 'type');
  assert.equal(s({ title: 'Database Administrator' }), 'check');
  assert.equal(s({ title: 'Registered Care Home Manager' }), 'check');
  assert.equal(s({ title: 'Data Engineer', salaryMin: 50000, salaryMax: 50000 }), 'reduced', 'a data engineer needs 54,900');
  assert.equal(s({ title: 'Data Scientist', salaryMin: 56000, salaryMax: 56000 }), 'meets');
  assert.equal(s({ title: 'Pricing Analyst', salaryMin: 30000, salaryMax: 30000 }), 'low', 'too low under any code');
  assert.match(visaVerdict(job({ title: 'Pricing Analyst' }), rules).notes[1], /depends on the duties/);
  assert.equal(s({ salaryUnit: 'day', rateMin: 400 }), 'contract');
  assert.equal(s({ title: 'Data Analyst Internship' }), 'training');
  assert.equal(roleCheck(job({ title: 'Senior Financial Reporting Analyst' }), rules).kind.code, '2422');
  assert.equal(roleCheck(job({ title: 'Financial Data Analyst' }), rules).kind.code, '3544');
});

test('pay that the job site estimated is not used to pass or fail a role', () => {
  const est = { source: 'Adzuna', salaryMin: 57925, salaryMax: 57925, summary: 'Shape the strategy' };
  assert.ok(payIsEstimate(est));
  assert.ok(!payIsEstimate({ ...est, summary: 'Salary £57,925' }));
  assert.ok(payIsEstimate({ ...est, summary: 'A £2bn business' }), 'a pound sign alone proves nothing');
  assert.ok(!payIsEstimate({ ...est, payEstimated: false }));
  assert.ok(!payIsEstimate({ source: 'Reed', salaryMin: 57925, salaryMax: 57925, summary: '' }));
  assert.equal(roleCheck(job(est), rules).state, 'nopay');
});

test('a licence alone never makes a role look sponsorable', () => {
  const v = (o) => visaVerdict(job(o), rules).level;
  assert.equal(v({}), 'possible');
  assert.equal(v({ sponsorship: 'offered' }), 'strong');
  assert.equal(v({ salaryMin: 28000, salaryMax: 30000 }), 'no');
  assert.equal(v({ title: 'Support Worker', sponsorship: 'offered' }), 'no');
  assert.equal(v({ sponsorship: 'refused' }), 'no');
  assert.equal(v({ sponsorLicence: 'not-found' }), 'check');
  assert.equal(v({ agency: true }), 'check');
  assert.equal(v({ title: 'Pricing Analyst' }), 'check', 'the job code is not known, so it is never called likely');
});
