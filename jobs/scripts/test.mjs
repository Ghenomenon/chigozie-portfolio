import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { placeCoords, milesBetween, distanceMiles } from './geo.mjs';
import {
  normCompany, titleOk, sponsorshipFromText, buildJob, dropReason, mergeJobs,
  sponsorMapFromCsv, parseCsv, parseReedDate, scoreJob, cleanText, isAgency, inboxToRaw, isPaidCourse, recheck,
} from './lib.mjs';

const cfg = JSON.parse(readFileSync(new URL('../config.json', import.meta.url), 'utf8'));
const today = '2026-11-25';

test('company names match across suffixes', () => {
  assert.equal(normCompany('Barbour Ltd'), normCompany('BARBOUR'));
  assert.equal(normCompany('Ashley & McDonough Ltd'), 'ashley and mcdonough');
});

test('title filter keeps target roles and drops senior ones', () => {
  assert.ok(titleOk('Junior Data Analyst', cfg));
  assert.ok(titleOk('Supply Chain Analyst', cfg));
  assert.ok(!titleOk('Senior Data Analyst', cfg));
  assert.ok(!titleOk('Data Analyst Apprenticeship', cfg));
  assert.ok(!titleOk('Fraud Analyst', cfg));
  assert.ok(!titleOk('Warehouse Operative', cfg));
});

test('explicit refusal wins over offered wording', () => {
  assert.equal(sponsorshipFromText('We are unable to sponsor visas.', cfg), 'refused');
  assert.equal(sponsorshipFromText('We do not offer sponsorship, but offer sponsorship for senior roles', cfg), 'refused');
  assert.equal(sponsorshipFromText('Skilled Worker visa sponsorship available', cfg), 'offered');
  assert.equal(sponsorshipFromText('Great team and benefits', cfg), 'unknown');
});

test('jobs that refuse sponsorship are dropped', () => {
  const j = buildJob({ id: 'a', title: 'Data Analyst', company: 'X', url: 'u', source: 's',
    description: 'No sponsorship available.', posted: today }, cfg, null, today);
  assert.equal(dropReason(j, cfg, today), 'no-sponsorship');
});

test('pay rules', () => {
  const low = buildJob({ id: 'b', title: 'Data Analyst', company: 'X', url: 'u', source: 's', salaryMin: 20000, salaryMax: 24000, posted: today }, cfg, null, today);
  assert.equal(dropReason(low, cfg, today), 'below-floor');
  const high = buildJob({ id: 'c', title: 'Data Analyst', company: 'X', url: 'u', source: 's', salaryMin: 67000, salaryMax: 83000, posted: today }, cfg, null, today);
  assert.equal(dropReason(high, cfg, today), 'above-range');
  const ok = buildJob({ id: 'd', title: 'Data Analyst', company: 'X', url: 'u', source: 's', salaryMin: 28000, salaryMax: 32000, posted: today }, cfg, null, today);
  assert.equal(dropReason(ok, cfg, today), null);
  assert.ok(ok.score > low.score);
});

test('old postings are dropped', () => {
  const j = buildJob({ id: 'e', title: 'Data Analyst', company: 'X', url: 'u', source: 's', posted: '2026-10-01' }, cfg, null, today);
  assert.equal(dropReason(j, cfg, today), 'too-old');
});

test('sponsor register parsing and lookup', () => {
  const csv = [
    'Organisation Name,Town/City,County,Type & Rating,Route',
    '"Barbour Limited",South Shields,Tyne and Wear,Worker (A rating),Skilled Worker',
    '"Old Co Ltd",Leeds,,Worker (B rating),Skilled Worker',
    '"Creative Co",London,,Worker (A rating),Creative Worker',
  ].join('\n');
  const map = sponsorMapFromCsv(csv);
  assert.ok(map.has(normCompany('Barbour')));
  assert.ok(!map.has(normCompany('Old Co')));
  assert.ok(!map.has(normCompany('Creative Co')));
  const j = buildJob({ id: 'f', title: 'Business Intelligence Analyst', company: 'Barbour', location: 'South Shields', url: 'u', source: 's', posted: today }, cfg, map, today);
  assert.equal(j.sponsorLicence, 'licensed');
  assert.ok(j.reasons.includes('North East'));
});

test('csv quotes and Reed dates', () => {
  assert.deepEqual(parseCsv('a,"b,c","d ""e"""\n1,2,3'), [['a', 'b,c', 'd "e"'], ['1', '2', '3']]);
  assert.equal(parseReedDate('24/11/2026'), '2026-11-24');
});

test('merge keeps first seen and drops stale jobs', () => {
  const a = { id: '1', title: 'A', posted: '2026-11-20', score: 3 };
  const b = { id: '2', title: 'B', posted: '2026-11-24', score: 4 };
  const stale = { id: '3', title: 'C', posted: '2026-09-01', score: 5 };
  const first = mergeJobs([], [a, b], '2026-11-24', 45);
  const second = mergeJobs([...first, stale], [{ ...a, score: 3.5 }], '2026-11-25', 45);
  assert.equal(second.find((j) => j.id === '1').firstSeen, '2026-11-24');
  assert.ok(!second.find((j) => j.id === '3'));
  assert.ok(second.find((j) => j.id === '2'));
});

test('score stays between 0 and 5', () => {
  const j = { title: 'Junior Data Analyst', salaryMin: 28000, salaryMax: 32000, workMode: 'remote', location: 'Newcastle', sponsorship: 'offered', sponsorLicence: 'licensed' };
  const { score } = scoreJob(j, cfg);
  assert.ok(score >= 0 && score <= 5);
});

test('advert text is cleaned and capped for the apply prompt', () => {
  assert.equal(cleanText('<p>Build <b>reports</b>&nbsp;in Excel</p><ul><li>SQL</li></ul>'), 'Build reports in Excel\nSQL');
  const j = buildJob({ id: 'g', title: 'Data Analyst', company: 'X', url: 'u', source: 's', posted: today, description: 'a'.repeat(5000) }, cfg, null, today);
  assert.equal(j.summary.length, 1800);
});

test('recruiters are flagged from the name and the advert wording', () => {
  for (const c of ['Harnham - Data & Analytics Recruitment', 'Hays Specialist Recruitment Limited', 'Adecco', 'ITOL Recruit', 'Reed']) assert.ok(isAgency({ company: c }), c);
  for (const c of ['Barbour', 'Reed Smith LLP', 'Aviva']) assert.ok(!isAgency({ company: c }), c);
  assert.ok(isAgency({ company: 'Northern Analytics', summary: 'We are recruiting on behalf of our client.' }));
});

test('a recruiter licence earns no bonus in the score', () => {
  const map = new Map([[normCompany('Adecco'), true], [normCompany('Barbour'), true]]);
  const mk = (company) => buildJob({ id: company, title: 'Data Analyst', company, url: 'u', source: 's', posted: today }, cfg, map, today);
  const rec = mk('Adecco'), emp = mk('Barbour');
  assert.equal(rec.agency, true);
  assert.equal(emp.agency, false);
  assert.ok(rec.reasons.includes('Recruiter: ask who the employer is'));
  assert.ok(emp.reasons.includes('Employer holds a sponsor licence'));
});

// ---------- distance from you ----------
const places = JSON.parse(readFileSync(new URL('../data/places.json', import.meta.url), 'utf8'));

test('miles between London and Manchester is about 163', () => {
  const m = milesBetween([51.51, -0.12], [53.48, -2.24]);
  assert.ok(m > 155 && m < 170, String(m));
});

test('full postcodes without a space, towns and districts all resolve', () => {
  const near = (text, [lat, lon], within = 8) => {
    const c = placeCoords(text, places);
    assert.ok(c, `no coordinates for ${text}`);
    assert.ok(milesBetween(c, [lat, lon]) < within, `${text} landed ${Math.round(milesBetween(c, [lat, lon]))} miles off`);
  };
  near('NN72QA', [52.23, -0.9], 6);      // Northampton area
  near('G11AB', [55.86, -4.25], 4);      // Glasgow
  near('BT365QA', [54.68, -5.95], 6);    // Belfast area
  near('London', [51.51, -0.12], 6);
  near('Milford Haven', [51.71, -5.04]);
});

test('places that cannot be measured give null', () => {
  for (const t of ['United Kingdom', 'Dublin', '', 'Remote']) assert.equal(placeCoords(t, places), null, t);
  assert.equal(distanceMiles({ location: 'London' }, null, places), null);
});

test('the place formats Reed and Adzuna use can be measured, and country-wide ones cannot', () => {
  // A fixed sample, so a change in the live list can never fail the daily job.
  const named = ['London', 'Milford Haven', 'NN72QA', 'G11AB', 'GL501QA', 'BT365QA', 'S12HH', 'Leeds, West Yorkshire', 'Birmingham, West Midlands', 'Manchester', 'Cardiff', 'Belfast'];
  const placed = named.filter((t) => distanceMiles({ location: t }, [51.5, -0.12], places) !== null).length;
  assert.equal(placed, named.length, 'every named place in the sample is measured');
  for (const t of ['UK', 'Dublin']) assert.equal(distanceMiles({ location: t }, [51.5, -0.12], places), null, t);
});

// ---------- the inbox ----------

test('inbox items become adverts with a stable id, and unsafe or incomplete ones are skipped', () => {
  const items = [
    { title: 'Data Analyst', company: 'Acme Ltd', location: 'Leeds', url: 'https://uk.indeed.com/viewjob?jk=abc', source: 'Indeed', posted: '2026-11-25', snippet: 'Build reports.' },
    { title: 'Reporting Analyst', company: 'Beta plc', url: 'https://www.linkedin.com/jobs/view/123456789', source: 'LinkedIn' },
    { title: 'No link', company: 'Gamma', url: 'javascript:alert(1)' },
    { title: 'Plain http', company: 'Gamma', url: 'http://example.com/job' },
    { title: '', company: 'Delta', url: 'https://example.com/x' },
    { company: 'Epsilon', url: 'https://example.com/y' },
    null,
  ];
  const raw = inboxToRaw(items, '2026-11-26');
  assert.equal(raw.length, 2);
  assert.equal(raw[0].source, 'Indeed');
  assert.equal(raw[0].posted, '2026-11-25');
  assert.equal(raw[1].posted, '2026-11-26', 'no date means today');
  assert.equal(raw[0].id, inboxToRaw([items[0]], '2030-01-01')[0].id, 'same link, same id');
  assert.notEqual(raw[0].id, raw[1].id);
  assert.deepEqual(inboxToRaw(undefined, '2026-11-26'), []);
  assert.equal(inboxToRaw([{ title: 'T', company: 'C', url: 'https://x.example/1', source: 'Somewhere' }], '2026-11-26')[0].source, 'Job alert');
});

test('inbox adverts go through the same filters and sponsor check as any other', () => {
  const [raw] = inboxToRaw([{ title: 'Data Analyst', company: 'Acme Care Ltd', url: 'https://uk.indeed.com/viewjob?jk=abc', source: 'Indeed', snippet: 'No sponsorship available.' }], today);
  const sponsors = new Map([['acme care', true]]);
  const job = buildJob(raw, cfg, sponsors, today);
  assert.equal(job.sponsorLicence, 'licensed');
  assert.equal(job.sponsorship, 'refused');
  assert.equal(dropReason(job, cfg, today), 'no-sponsorship');
});

test('well-known UK recruiters and hiring platforms are tagged as agencies', () => {
  for (const c of ['Harvey Nash', 'Goodman Masson', 'Oliver James Associates', 'Hackajob Ltd']) assert.ok(isAgency({ company: c, title: '' }), c);
  assert.ok(!isAgency({ company: 'Monzo Bank', title: '' }));
});

// ---------- pay range, map and Tracker summary ----------
// These modules draw with the page's document, so the tests hand them the few parts they touch on load.
globalThis.document ??= { addEventListener() {}, documentElement: { getAttribute: () => null } };
const { payFits, payBins, payLabel } = await import('./pay.mjs');
const { townOf, groupByPlace } = await import('./map.mjs');
const { followUps, calendar, stageCounts } = await import('./progress.mjs');
const spots = { d: { NE6: [54.98, -1.58] }, t: { london: [51.51, -0.1], liverpool: [53.41, -2.93], swindon: [51.56, -1.78], shaw: [53.58, -2.09], newcastle: [54.97, -1.61], croydon: [51.37, -0.1], durham: [54.78, -1.57] } };

test('pay range keeps roles whose pay touches it, and drops unstated pay once it is narrowed', () => {
  const all = { lo: 20000, hi: 100000 };
  assert.ok(payFits({}, all));
  assert.ok(!payFits({}, { lo: 30000, hi: 100000 }));
  assert.ok(payFits({ salaryMin: 28000, salaryMax: 32000 }, { lo: 30000, hi: 40000 }));
  assert.ok(!payFits({ salaryMin: 45000 }, { lo: 30000, hi: 40000 }));
  assert.ok(payFits({ salaryMin: 156000 }, { lo: 90000, hi: 100000 }), 'the top setting has no upper limit');
  assert.equal(payBins([{ salaryMax: 20000 }, { salaryMin: 156000 }, {}]).reduce((a, b) => a + b), 2);
  assert.equal(payLabel(all), 'Any pay');
});

test('the map places a role in the last town its advert names', () => {
  assert.equal(townOf('Shaw, Swindon', spots).name, 'swindon');
  assert.equal(townOf('Liverpool Street, Central London', spots).name, 'london');
  assert.equal(townOf('Durham, County Durham', spots).name, 'durham');
  assert.deepEqual(townOf('NE62RP', spots), { name: null, at: [54.98, -1.58] });
  assert.equal(townOf('', spots), null);
});

test('nearby towns share a pin, and every role is counted once', () => {
  const role = (location, workMode = 'onsite') => ({ location, workMode });
  const list = [role('London'), role('London'), role('Croydon'), role('NE62RP'), role('Newcastle'), role('London', 'remote'), role('Nowhere')];
  const { groups, unplaced } = groupByPlace(list, spots);
  assert.deepEqual(groups.map((g) => [g.name, g.jobs.length]), [['London', 3], ['Newcastle', 2]]);
  assert.equal(unplaced, 2);
});

test('follow-ups fall due a week after applying and stop once done', () => {
  const t = { a: { status: 'Applied', applied: '2026-12-20', job: {} }, b: { status: 'Applied', applied: '2026-12-27', job: {} }, c: { status: 'Applied', applied: '2026-12-01', followed: '2026-12-09', job: {} }, d: { status: 'Interview', applied: '2026-12-01', job: {} }, e: { status: 'Applied', job: {} } };
  assert.deepEqual(followUps(t, '2026-12-29').map((x) => [x.ago, x.in]), [[9, -2], [2, 5]]);
  assert.deepEqual(stageCounts(t).map((x) => x.n), [0, 4, 1, 0, 0]);
});

test('the calendar runs in whole weeks and holds what was sent and what is due', () => {
  const c = calendar({ x: { status: 'Applied', applied: '2026-12-28' }, y: { status: 'Applied', applied: '2026-12-10' }, z: { applied: '2026-10-01' } }, '2026-12-29');
  assert.equal(c.days.length, 35);
  assert.equal(c.days[0].date, '2026-12-07');
  const on = (d) => c.days.find((x) => x.date === d);
  assert.equal(on('2026-12-29').today, true);
  assert.equal(on('2026-12-29').due, 1, 'an overdue follow-up sits on today');
  assert.equal(on('2027-01-04').due, 1);
  assert.equal(c.total, 2);
});

const { choosePicks, picksFor, because } = await import('./today.mjs');
test('picks lead with their own reasons, one per employer, and leave out recruiters and weak matches', () => {
  const j = (id, company, score, posted, salaryMin, reasons = ['Pay in your range']) => ({ id, company, score, posted, salaryMin, reasons });
  const jobs = [j('a', 'A', 5, '2026-12-01', 30000), j('a2', 'A', 5, '2026-12-28', 60000), j('b', 'B', 4, '2026-12-02', 45000), j('c', 'C', 3.9, '2026-12-27', 90000, ['Pay above range, likely more senior']), j('d', 'D', 2, '2026-12-29', 99000), j('r', 'R', 5, '2026-12-29', 99000)];
  const picks = choosePicks(jobs, { isRecruiter: (x) => x.id === 'r' });
  assert.deepEqual(picks.map((p) => [p.id, p.why]), [['a2', 'Strongest match'], ['b', 'Best starting pay'], ['c', 'Fresh in']]);
});
test('picks stay the same all day and do not come round again', () => {
  const jobs = Array.from({ length: 13 }, (_, i) => ({ id: `j${i}`, company: `C${i}`, score: 4, posted: '2026-12-20', salaryMin: 30000, reasons: ['Pay in your range'] }));
  const one = picksFor('2026-12-29', null, jobs);
  assert.equal(picksFor('2026-12-29', one, jobs.slice().reverse()), one);
  const two = picksFor('2026-12-30', one, jobs);
  assert.equal(one.picks.length, 8);
  assert.equal(two.picks.length, 5);
  assert.equal(new Set(one.picks.map((p) => p.id)).size, 8);
  assert.equal(picksFor('2026-12-29', { ...one, most: 3, picks: one.picks.slice(0, 3) }, jobs).picks.length, 8, 'a short row saved by an older version is made again');
  assert.ok(two.picks.every((p) => !one.picks.some((q) => q.id === p.id)));
});

const { offset, shortest, copies, curve, depth } = await import('./peek.mjs');
test('a quiet day makes the row up to five with weaker roles, and says so', () => {
  const jobs = Array.from({ length: 9 }, (_, i) => ({ id: `q${i}`, company: `Q${i}`, score: i < 2 ? 4 : i < 7 ? 3.2 : 2, posted: '2026-12-20' }));
  const picks = choosePicks(jobs);
  assert.equal(picks.length, 5);
  assert.deepEqual(picks.map((p) => p.why).slice(-3), ['Worth a look', 'Worth a look', 'Worth a look']);
});
const { joinPicks } = await import('./today.mjs');
test('a fresh feed puts strong new roles at the front and keeps the rest in place', () => {
  const day = '2026-12-29';
  const old = Array.from({ length: 8 }, (_, i) => ({ id: `o${i}`, company: `O${i}`, score: 4 + i / 10, posted: '2026-12-20', firstSeen: '2026-12-20' }));
  const add = [{ id: 'n1', company: 'N1', score: 4.9, posted: day, firstSeen: day }, { id: 'n2', company: 'N2', score: 3.9, posted: day, firstSeen: day }, { id: 'n3', company: 'O7', score: 5, posted: day, firstSeen: day }, { id: 'n4', company: 'N4', score: 5, posted: '2026-12-28', firstSeen: '2026-12-28' }];
  const one = picksFor(day, null, old, { stamp: 'a' });
  assert.equal(picksFor(day, one, [...old, ...add], { stamp: 'a' }), one, 'the same feed changes nothing');
  const two = picksFor(day, one, [...old, ...add], { stamp: 'b' });
  assert.deepEqual(two.picks[0], { id: 'n1', why: 'New today' });
  assert.equal(two.picks.length, 8);
  assert.equal(two.joined, 1, 'a weaker new role, a second role at one employer and an older role stay out');
  assert.ok(!two.picks.some((p) => p.id === 'o0'), 'the weakest card made way');
  assert.deepEqual(two.picks.slice(1), one.picks.filter((p) => p.id !== 'o0'));
});
test('cards not looked at make way first, and at most three seen cards do', () => {
  const day = '2026-12-29', mk = (id, score, firstSeen) => ({ id, company: id, score, posted: '2026-12-20', firstSeen });
  const old = Array.from({ length: 8 }, (_, i) => mk(`o${i}`, 4 + i / 10, '2026-12-20')), row = old.map((j) => ({ id: j.id, why: 'Strong match' }));
  const fresh = Array.from({ length: 6 }, (_, i) => mk(`n${i}`, 5, day));
  const one = joinPicks({ day, picks: row, seen: ['o0', 'o1', 'o2', 'o3', 'o4', 'o5', 'o6'] }, [...old, fresh[0]]);
  assert.ok(!one.picks.some((p) => p.id === 'o7') && one.picks.some((p) => p.id === 'o0'), 'the only unseen card goes first');
  const all = joinPicks({ day, picks: row, seen: old.map((j) => j.id) }, [...old, ...fresh]);
  assert.equal(all.joined, 3);
  assert.deepEqual(all.gone, ['o0', 'o1', 'o2']);
});
test('a fresh feed refills the places of roles already dealt with', () => {
  const day = '2026-12-29', jobs = Array.from({ length: 14 }, (_, i) => ({ id: `r${i}`, company: `R${i}`, score: 4, posted: '2026-12-20', firstSeen: '2026-12-20' }));
  const one = picksFor(day, null, jobs, { stamp: 'a' }), done = new Set(one.picks.slice(0, 3).map((p) => p.id));
  const two = picksFor(day, one, jobs, { stamp: 'b', skip: (j) => done.has(j.id) });
  assert.equal(two.picks.length, 8);
  assert.equal(new Set(two.picks.map((p) => p.id)).size, 8);
  assert.ok(!two.picks.some((p) => done.has(p.id)));
});
test('the feed is fetched once a day, by the first run to start after 04:00 UTC', async () => {
  const { isDue } = await import('./due.mjs');
  const at = (t) => new Date(`2026-12-31T${t}:00Z`);
  assert.equal(isDue('2026-12-30T14:36:50Z', at('02:17')), false, 'too early for the day\'s adverts');
  assert.equal(isDue('2026-12-30T14:36:50Z', at('04:17')), true);
  assert.equal(isDue('2026-12-31T04:20:00Z', at('08:17')), false);
  assert.equal(isDue('2026-12-30T14:36:50Z', at('15:40')), true, 'a late run still counts');
  assert.equal(isDue('', at('05:00')), true);
});
test('the row of picks wraps with no ends and takes the short way round', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((i) => offset(i, 0, 6)), [0, 1, 2, -3, -2, -1]);
  assert.equal(offset(0, 5.5, 6), .5);
  assert.deepEqual([shortest(0, 2, 3), shortest(2, 0, 3), shortest(1, 6, 8), shortest(0, 3, 8)], [-1, 1, -3, 3]);
  assert.deepEqual([1, 2, 3, 4, 5, 8].map((m) => m * copies(m)), [1, 6, 6, 8, 5, 8]);
});

const { blocks, opening } = await import('./role.mjs');
test('adverts read as short paragraphs and lists', () => {
  assert.deepEqual(blocks('About us\n- One\n• Two\nEnd'), [{ text: 'About us' }, { list: ['One', 'Two'] }, { text: 'End' }]);
  const long = blocks('This is a sentence that says a little about the job. '.repeat(20));
  assert.ok(long.length > 2 && long.every((b) => b.text.length <= 320));
  assert.deepEqual(blocks(''), []);
  assert.equal(opening('Job Description About the role: You will build reports for the sales team.'), 'You will build reports for the sales team.');
  assert.equal(opening('Data Analyst - Make data count for the whole country.', 'Data Analyst'), 'Make data count for the whole country.');
  assert.equal(opening('Overview'), '');
  assert.equal(because({ reasons: ['Core analyst title', 'Entry-level title'] }), 'Core analyst role, entry level.');
});
test('a move starts slowly, lands faster, and cards stay small as they pass', () => {
  const f = curve(.6, .8);
  assert.equal(f(0), 0); assert.equal(f(1), 1);
  assert.ok(f(.05) < .01 && f(.95) > .97, 'flat at both ends');
  assert.ok(Math.abs(f(.65) - .5) < .001, 'halfway at 65% of the time');
  assert.equal(depth(0), 1); assert.equal(depth(.5), 0); assert.equal(depth(1), 0);
});

test('shared parts serve Sponsor Radar too: many places, other lanes, a search in the day', () => {
  const j = { location: 'Near NE6 and 1 more', locations: ['Near NE6', 'London'], workMode: 'onsite' };
  assert.deepEqual(groupByPlace([j], spots).groups.map((g) => g.jobs.length), [1, 1]);
  const jobs = [{ id: 'a', company: 'A', score: 3.1, posted: '2026-12-01' }, { id: 'b', company: 'B', score: 3, posted: '2026-12-02' }];
  const lanes = [{ why: 'Any', ok: () => true, by: (a, b) => b.score - a.score }];
  const one = picksFor('2026-12-29 data', null, jobs, { lanes, good: 3 });
  assert.deepEqual(one.picks, [{ id: 'a', why: 'Any' }, { id: 'b', why: 'Worth a look' }]);
  assert.deepEqual(picksFor('2026-12-29 care', one, jobs, { lanes, good: 3 }).picks, one.picks, 'a new search does not use up the old picks');
  assert.deepEqual(blocks('Pay &#163;13.10 &amp; more'), [{ text: 'Pay £13.10 & more' }]);
});

test('greeting: uses the first name, and stays friendly without one', async () => {
  const { greeting, nameFromCv } = await import('./today.mjs');
  assert.equal(greeting('chigozie '), 'Hi Chigozie');
  assert.equal(greeting(''), 'Hi there');
  assert.equal(nameFromCv('# CV: Chigozie R. Nkwopara\nAnalyst'), 'Chigozie');
  assert.equal(nameFromCv(''), '');
});

test('lights: the view flies to the town of the pick, and shows the whole country for a remote role', async () => {
  const { viewOf, flight } = await import('./lights.mjs');
  const places = { d: {}, t: { york: [53.96, -1.08], leeds: [53.8, -1.55] } };
  const york = viewOf({ location: 'Allerthorpe, York' }, places), all = viewOf({ location: 'York', workMode: 'remote' }, places);
  assert.deepEqual([york.lat, york.lon, york.town], [53.96, -1.08, true]);
  assert.equal(all.town, false);
  assert.ok(all.zoom < york.zoom);
  assert.equal(viewOf({ location: 'Nowhere' }, places).town, false);
  const end = flight(all, york, 1);
  assert.ok(Math.abs(end.lat - york.lat) < 1e-9 && Math.abs(end.zoom - york.zoom) < 1e-6);
});

test('map: adverts with only a postcode are named after their nearest town, one name each', async () => {
  const { groupByPlace } = await import('./map.mjs');
  const places = { d: { CB4: [52.22, 0.13], EX1: [50.73, -3.5] }, t: { cambridge: [52.2, 0.12], exeter: [50.72, -3.53] } };
  const { groups } = groupByPlace([{ location: 'Near CB4' }, { location: 'Near EX1' }], places);
  assert.deepEqual(groups.map((g) => g.name).sort(), ['Cambridge', 'Exeter']);
});

test('CV: skills are found by name, and look-alike words are not', async () => {
  const { skillsIn } = await import('./cv.mjs');
  assert.deepEqual(skillsIn('Power BI, SQL Server, Excel, R, Tableau'), ['Power BI', 'SQL', 'Tableau', 'Excel', 'R']);
  assert.deepEqual(skillsIn('You will excel in a busy R&D team. Excel in your career. Career prospects.'), []);
});

test('CV: shared skills lift a score by 0.2 each, never past 0.8 or 5, and never lower it', async () => {
  const { withCv, skillsIn } = await import('./cv.mjs');
  const job = { title: 'Analyst', summary: 'SQL and Power BI', score: 3, reasons: ['Core analyst title'] };
  const out = withCv(job, ['SQL', 'Power BI', 'Python']);
  assert.equal(out.score, 3.4);
  assert.deepEqual(out.fits, ['SQL', 'Power BI']);
  assert.ok(out.reasons.includes('Matches your CV: SQL, Power BI'));
  assert.equal(withCv(job, []), job);
  assert.equal(withCv(job, ['Forklift']), job);
  assert.equal(withCv({ ...job, score: 4.9 }, ['SQL', 'Power BI']).score, 5);
  const many = 'SQL Power BI Python Tableau DAX Looker'; assert.equal(withCv({ ...job, summary: many }, skillsIn(many)).score, 3.8);
});

test('CV: one saved copy serves both apps, an older one still counts, and removing can be undone', async () => {
  const { savedCv, saveCv, removeCv, clearCv, isCleared, olderCv } = await import('./cv.mjs');
  const kept = new Map(), before = globalThis.localStorage;
  globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) };
  try {
    kept.set('jr.cv', JSON.stringify('My old CV'));
    assert.equal(savedCv('jr.cv').text, 'My old CV');
    assert.equal(savedCv('sr.cv'), null);
    const cv = saveCv('My new CV', 'cv.pdf');
    assert.equal(savedCv('jr.cv').text, 'My new CV');
    assert.equal(savedCv('sr.cv').text, 'My new CV');
    assert.equal(olderCv({ from: cv.stamp }, 'My  new CV'), false);
    assert.equal(olderCv({ from: cv.stamp }, 'Another CV'), true);
    assert.equal(olderCv({ updated: '2020-01-01' }, 'My new CV'), true);
    const back = removeCv();
    assert.equal(savedCv('jr.cv'), null);
    back();
    assert.equal(savedCv('sr.cv').text, 'My new CV');
    const undo = clearCv();
    assert.equal(savedCv('jr.cv'), null);
    assert.equal(isCleared(), true);
    undo();
    assert.equal(savedCv('jr.cv').text, 'My new CV');
    assert.equal(isCleared(), false);
  } finally { globalThis.localStorage = before; }
});

test('CV: Word text keeps headings and bullets, and an unreadable file says why', async () => {
  const { wordText, tidy, readCvFile } = await import('./cv.mjs');
  const xml = '<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Skills</w:t></w:r></w:p><w:p><w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr><w:r><w:t xml:space="preserve">SQL &amp; </w:t></w:r><w:r><w:t>Excel</w:t></w:r></w:p>';
  assert.equal(tidy(wordText(xml)), '## Skills\n- SQL & Excel');
  await assert.rejects(readCvFile(new File(['x'], 'cv.pages')), /\.pages file will not open/);
  await assert.rejects(readCvFile(new File(['short'], 'cv.txt')), /No words were found/);
});

test('CV: the first pick is the role that asks for the most of its skills', async () => {
  const { choosePicks, CV_LANE, LANES } = await import('./today.mjs');
  const role = (id, score, fits) => ({ id, company: id, title: 'Analyst', score, fits, posted: '2026-12-30', reasons: [] });
  const picks = choosePicks([role('a', 5), role('b', 4.5, ['SQL', 'Excel', 'Power BI']), role('c', 5, ['SQL'])], { lanes: [CV_LANE, ...LANES] });
  assert.deepEqual(picks.slice(0, 2), [{ id: 'b', why: 'Best for your CV' }, { id: 'c', why: 'Strongest match' }]);
});

test('advert text: codes become the characters they stand for', async () => {
  const { decodeCodes, readable } = await import('./text.mjs');
  assert.equal(decodeCodes('&#163;30k &#43; bonus&#xa0;&amp; pension &amp;#163;5 &pound;2 R&D &madeup;'), '£30k + bonus & pension £5 £2 R&D &madeup;');
  assert.equal(cleanText('<p>Up to &#163;90</p>'), 'Up to £90');
  const job = { title: 'A', company: 'B', location: 'C', summary: 'plain' };
  assert.equal(readable(job), job);
  assert.equal(readable({ ...job, summary: '&#163;5' }).summary, '£5');
});

test('picks: contract day-rate roles take two cards at most, at the start and when new roles arrive', async () => {
  const { choosePicks, joinPicks, isDayRate } = await import('./today.mjs');
  const role = (id, over = {}) => ({ id, company: id, title: 'Analyst', score: 5, posted: '2026-12-30', reasons: [], ...over });
  const day = (id, over = {}) => role(id, { salaryUnit: 'day', salaryMin: 180000, salaryMax: 180000, ...over });
  const pool = [...Array.from({ length: 9 }, (_, i) => day(`d${i}`)), ...Array.from({ length: 9 }, (_, i) => role(`p${i}`, { score: 4 }))];
  const count = (picks) => picks.filter((p) => p.id.startsWith('d')).length;
  const picks = choosePicks(pool);
  assert.equal(picks.length, 8);
  assert.equal(count(picks), 2);
  const late = [day('dnew', { firstSeen: '2026-12-31' }), day('dnew2', { firstSeen: '2026-12-31' })];
  assert.equal(count(joinPicks({ day: '2026-12-31', picks, past: [], seen: [] }, [...pool, ...late]).picks), 2);
  const few = joinPicks({ day: '2026-12-31', picks: picks.slice(0, 2), past: [], seen: [] }, [...pool, ...late]).picks;
  assert.equal(few.length, 8);
  assert.equal(count(few), 2);
  assert.equal(isDayRate({ title: 'Data Analyst - Contract' }), true);
  assert.equal(isDayRate({ title: 'Business Analyst', summary: '£500 per day, outside IR35' }), true);
  for (const ok of [{ title: 'Data Analyst 12 Month Fixed Term Contract' }, { title: 'Contract Support Analyst' }, { title: 'Carer', salaryUnit: 'hour', summary: 'Sleep-ins £120 per day' }]) assert.equal(isDayRate(ok), false, ok.title);
});

test('paid courses are dropped, and real jobs that offer training stay', () => {
  const job = (over) => ({ title: 'Trainee Data Analyst', company: 'Acme', posted: today, sponsorship: 'unknown', summary: '', ...over });
  assert.equal(dropReason(job({ company: 'ITOL Recruit' }), cfg, today), 'company');
  assert.equal(dropReason(job({ summary: 'This is a self funded training programme and fees apply.' }), cfg, today), 'paid-course');
  assert.ok(isPaidCourse({ summary: 'Complete the programme and get a job, or get your course fees back.' }));
  for (const ok of ['Full training given. We pay your course fees.', 'A self-funded charity needs an analyst.', 'You will report on tuition fees.']) assert.equal(dropReason(job({ summary: ok }), cfg, today), null, ok);
});

test('recruiters are spotted by name and by advert wording', () => {
  for (const company of ['Nigel Wright Group', 'Tenth Revolution Group', 'Zachary Daniels']) assert.ok(isAgency({ company }), company);
  assert.ok(isAgency({ company: 'Acme', summary: 'We are working with an established manufacturing business in Leeds.' }));
  assert.ok(isAgency({ company: 'Acme', summary: 'Helping a bank in their search for a Data Analyst.' }));
  for (const summary of ['You will enjoy working with a wide range of teams across the business.', 'We are recruiting for a Data Analyst to join our growing team.']) assert.ok(!isAgency({ company: 'Acme', summary }), summary);
});

test('stored roles are checked against new rules', () => {
  const base = { title: 'Data Analyst', location: 'Leeds', workMode: 'onsite', sponsorship: 'unknown', sponsorLicence: 'licensed', agency: false, summary: '', salaryMin: 30000, salaryMax: 32000, score: 4.8, reasons: [], firstSeen: today };
  const out = recheck([{ ...base, id: 'a', company: 'ITOL Recruit' }, { ...base, id: 'b', company: 'Zachary Daniels' }, { ...base, id: 'c', company: 'Acme' }], cfg);
  assert.deepEqual(out.map((j) => j.id), ['b', 'c']);
  assert.equal(out[0].agency, true);
  assert.equal(out[0].score, 4.2);
  assert.equal(out[0].firstSeen, today);
  assert.equal(out[1].score, 4.8);
});

test('picks: a role found to be a recruiter loses its place the same day', async () => {
  const { picksFor } = await import('./today.mjs');
  const jobs = Array.from({ length: 10 }, (_, i) => ({ id: `j${i}`, company: `c${i}`, title: 'Analyst', score: 4, posted: today, reasons: [] }));
  const saved = picksFor(today, null, jobs, { stamp: 's' });
  const bad = saved.picks[0].id, isRecruiter = (j) => j.id === bad;
  const next = picksFor(today, saved, jobs, { stamp: 's', isRecruiter });
  assert.equal(next.picks.length, 8);
  assert.ok(!next.picks.some((p) => p.id === bad));
  assert.equal(picksFor(today, next, jobs, { stamp: 's', isRecruiter }), next);
});

test('repeats: copies of one advert become one role that lists its places', async () => {
  const { foldRepeats } = await import('./repeats.mjs');
  const job = (id, over = {}) => ({ id, title: 'BI Developer', company: 'Data Story', location: 'London, UK', summary: 'Turn railway data into dashboards.', score: 4, posted: '2026-12-20', firstSeen: '2026-12-21', ...over });
  const [one, ...rest] = foldRepeats([job('a'), job('b', { location: 'LS11AA', town: 'Leeds', posted: '2026-12-28', firstSeen: '2026-12-28' }), job('c', { location: 'Derby', company: 'Data Story Ltd' }), job('d', { location: 'UK' })]);
  assert.equal(rest.length, 0);
  assert.deepEqual([...one.towns].sort(), ['Derby', 'Leeds', 'London']);
  assert.deepEqual([...one.ids].sort(), ['a', 'b', 'c', 'd']);
  assert.equal(one.posted, '2026-12-28');
  assert.equal(one.firstSeen, '2026-12-21');
  // London and "UK" are not two places, and the named one is shown
  const pair = foldRepeats([job('d', { location: 'UK', score: 5 }), job('a')]);
  assert.equal(pair.length, 1);
  assert.equal(pair[0].towns, undefined);
  assert.equal(pair[0].location, 'London, UK');
  // the copy already saved stands for the group
  assert.equal(foldRepeats([job('a', { score: 5 }), job('b')], (id) => id === 'b')[0].id, 'b');
  // parts of one town are one place
  const { townIn } = await import('./repeats.mjs');
  for (const [place, town] of [['Chester, Cheshire', 'Chester'], ['Higher Ferry, Chester', 'Chester'], ['London, England, United Kingdom', 'London'], ['The City, Central London', 'London'], ['Milton Keynes Office', 'Milton Keynes'], ['Spennymoor, County Durham', 'Spennymoor'], ['West Bromwich', 'West Bromwich']]) assert.equal(townIn(place), town);
  assert.equal(foldRepeats([job('a', { location: 'Chester' }), job('b', { location: 'Higher Ferry, Chester' })])[0].towns, undefined);
  // different work stays apart
  assert.equal(foldRepeats([job('a'), job('b', { summary: 'Another job in finance.' }), job('c', { title: 'Data Analyst' }), job('e', { company: 'Other' })]).length, 4);
  const bare = (id, location) => job(id, { summary: '', location });
  assert.equal(foldRepeats([bare('a', 'Leeds'), bare('b', 'Derby')]).length, 2);
});

test('age: a role is old after 30 days', async () => {
  const { isOld } = await import('./repeats.mjs');
  assert.equal(isOld({ posted: '2026-12-02' }, '2027-01-01'), false);
  assert.equal(isOld({ posted: '2026-12-01' }, '2027-01-01'), true);
});

test('towns: a bare postcode becomes a town, and other places are left alone', async () => {
  const { townFor, withTown } = await import('./towns.mjs');
  const is = (code, town) => assert.equal(townFor(code, places), town, code);
  is('NE100EY', 'Gateshead'); is('WC2A 1AA', 'London'); is('CW71AA', 'Winsford'); is('SN55AA', 'Swindon'); is('RH101AA', 'Crawley'); is('SA11AA', 'Swansea');
  is('Leeds', null); is('', null); is('Spennymoor, County Durham', null);
  const job = { location: 'Leeds' };
  assert.equal(withTown(job, places), job);
  assert.equal(townFor('NE100EY', null), null);
});

test('CV: in Job Radar the shared skills decide the top of the list', async () => {
  const { scoreWithCv } = await import('./cv.mjs');
  const job = { title: 'Analyst', summary: 'SQL, Power BI and stakeholders', score: 4.2, reasons: [] };
  assert.equal(scoreWithCv(job, []), job);
  assert.equal(scoreWithCv({ ...job, id: 1 }, ['Forklift']).score, 3.5);
  const two = scoreWithCv({ ...job, id: 2 }, ['SQL', 'Power BI', 'Stakeholder engagement']);
  assert.equal(two.score, 4.3);
  assert.equal(two.fits.length, 3);
  const all = 'SQL Power BI Python Tableau DAX Looker';
  assert.equal(scoreWithCv({ ...job, id: 3, summary: all, score: 3 }, ['SQL', 'Power BI', 'Python', 'Tableau', 'DAX', 'Looker']).score, 3.8);
  assert.equal(scoreWithCv({ ...job, id: 4, summary: all, score: 5 }, ['SQL', 'Power BI', 'Python', 'Tableau', 'DAX']).score, 5);
});

test('picks: a copy of a role shown before is not picked again', async () => {
  const { picksFor } = await import('./today.mjs');
  const role = (id, ids) => ({ id, ids, company: id, title: 'Analyst', score: 4, posted: today, reasons: [] });
  const saved = { day: '2026-11-24', picks: [{ id: 'x1' }], past: [] };
  const next = picksFor(today, saved, [role('x2', ['x1', 'x2']), role('y')]);
  assert.deepEqual(next.picks.map((p) => p.id), ['y']);
});
