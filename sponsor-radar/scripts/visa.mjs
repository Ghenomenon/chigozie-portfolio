// Three separate questions about visa sponsorship: can the company sponsor, does the role qualify, and will they do it?
// A licence answers only the first. Runs in Node (daily fetch) and in the browser. Used by Sponsor Radar and Job Radar.

import { findDuties } from './duties.mjs';

// ---------- will they? the advert's wording ----------

// Bump this when the reading changes, so stored adverts are read again.
export const READING = 2;

const NO = "(?:\\bnot\\b|n't\\b|\\bunable\\b|\\bcannot\\b|\\bnever\\b|\\bineligible\\b)";
// Words between the "no" and "sponsor". "do not have the right to work, we can sponsor" is not a refusal, so have, hold and has end the chain.
const GAP = "(?:\\s+(?!have\\b|hold\\b|has\\b|only\\b)[\\w'-]+){0,12}?";
const REFUSED = [
  new RegExp(`${NO}${GAP}\\s+sponsor`),
  /\bno\s+(?:[\w-]+\s+){0,2}sponsor/,
  /\bwithout\b[^.;!?]{0,40}\bsponsor/,
  /\bsponsorship\b[^.;!?]{0,30}(?:\bis|\bare|\bwill|\bcan)(?:\s*not\b|n't\b)/,
  /\bsponsorship\b[^.;!?]{0,20}\bunavailable\b/,
  /\bsurrender\w*\b[^.;!?]{0,40}\bsponsorship\b/,
  /\bunable\b[^.;!?]{0,120}\bneeds?\b[^.;!?]{0,20}\bsponsorship\b/,
];
const OFFERED = [
  /\b(?:can|will|able to|happy to|pleased to|we)\s+(?:also\s+)?(?:offer|provide|support|consider)\s+(?:[\w-]+\s+){0,2}sponsorship\b/,
  /\bsponsorship\s*(?:[-:\u2013]\s*)?(?:is\s+)?(?:available|offered|provided)\b/,
  /\b(?:can|will|able to|happy to)\s+sponsor\s+(?:(?:your|a|the)\s+)?(?:[\w-]+\s+)?(?:visa|applicant|candidate)/,
];
const MENTIONED = /\b(?:visa sponsorship|sponsorship|certificate of sponsorship|skilled worker)\b/;
const ABOUT_WORK = /\b(?:visa|ukvi|right to work|work permit|skilled worker|certificate of sponsorship|immigration|depending on the role)\b/;

// 'refused', 'offered', 'unclear' (mentioned, but the wording does not settle it) or 'unknown' (not mentioned). A refusal always wins.
export function readSponsorship(text) {
  const t = String(text || '').toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ');
  if (!/sponsor|skilled worker/.test(t)) return 'unknown';
  if (REFUSED.some((re) => re.test(t))) return 'refused';
  if (OFFERED.some((re) => re.test(t))) return 'offered';
  return MENTIONED.test(t) && ABOUT_WORK.test(t) ? 'unclear' : 'unknown';
}

// An entry stored under the old reading. Its full text is gone, so an old "offered" counts as unclear until the advert is read again.
export function rereadStored(job) {
  if (job.reading === READING) return job;
  const now = readSponsorship(job.summary);
  const kept = job.sponsorship === 'refused' ? 'refused' : job.sponsorship === 'offered' && now === 'unknown' ? 'unclear' : now;
  const duties = job.duties || findDuties(job.title, job.summary);
  return { ...job, sponsorship: kept, ...(duties ? { duties } : {}) };
}

// ---------- can they? the company ----------

// Trade names whose legal name differs on the Home Office register. Each one is checked against the register in visa.test.mjs.
// Only an exact trade name is swapped. Add one only when you know which legal company hires under it.
const TRADE_NAMES = {
  tesco: 'Tesco Stores Limited',
  asda: 'Asda Stores Limited',
  morrisons: 'Wm Morrison Supermarkets Limited',
  'wm morrisons': 'Wm Morrison Supermarkets Limited',
  aldi: 'Aldi Stores Limited',
  specsavers: 'Specsavers Optical Superstores Ltd',
  cygnet: 'Cygnet Health Care Limited',
};
export const legalName = (company) => TRADE_NAMES[String(company || '').trim().toLowerCase()] || company;

// ---------- does the role qualify? job type and pay ----------

// Adzuna fills in a figure when the advert gives none. New entries carry the site's own flag. For older ones, a single uneven figure
// that the advert never mentions is treated as an estimate.
export function payIsEstimate(job) {
  if (typeof job.payEstimated === 'boolean') return job.payEstimated;
  if (job.source !== 'Adzuna' || !job.salaryMin || job.salaryMin !== job.salaryMax || job.salaryMin % 50 === 0) return false;
  return !String(job.summary || '').replace(/,/g, '').includes(String(job.salaryMin));
}

const HIRES_ABROAD_RARELY = /\b(support worker|care assistant|care worker|carer|health ?care assistant|customer (service|support)|administrator|receptionist|data entry|warehouse|operative|driver|picker|packer|logistics coordinator|kitchen|chef|retail assistant|sales assistant|waiter|waitress|team member)\b/i;
const MAY_BE_SENIOR = /\b(manager|head of|director|database|systems?|network|nurse)\b/i;

// state: type (job type closed), low, reduced (only the lower rate), range (only the top passes), meets, nopay, contract, check
export function roleCheck(job, rules) {
  if (!rules?.jobs) return { state: 'check' };
  const title = String(job.title || '');
  const kind = rules.jobs.find((k) => new RegExp(k.match, 'i').test(title));
  const near = !kind && rules.near && (Boolean(job.duties) || new RegExp(rules.near.match, 'i').test(title));
  if (!kind && !near) return { state: HIRES_ABROAD_RARELY.test(title) && !MAY_BE_SENIOR.test(title) ? 'type' : 'check' };
  // A nearby role has no clear code. Every code needs at least the general figure, so that much can still be tested.
  const need = Math.max(rules.general, kind?.rate || 0), least = Math.max(rules.reduced, kind?.reduced || 0);
  const out = { kind, near, need, least };
  if (/\b(intern|internship|placement|apprentice\w*)\b/i.test(title)) return { ...out, state: 'training' };
  if (job.salaryUnit === 'day') return { ...out, state: 'contract' };
  const lo = job.salaryMin || job.salaryMax, hi = job.salaryMax || job.salaryMin;
  if (!hi || payIsEstimate(job)) return { ...out, state: 'nopay' };
  if (lo >= need) return { ...out, state: 'meets' };
  if (hi >= need) return { ...out, state: 'range' };
  return { ...out, state: hi >= least ? 'reduced' : 'low' };
}

const gbp = (n) => `\u00a3${n.toLocaleString('en-GB')}`;

// The three answers in words, and one overall level: no, check, possible or strong.
export function visaVerdict(job, rules) {
  const r = roleCheck(job, rules);
  const company = job.agency ? 'Company: a recruiter placed this advert. Ask who the employer is.'
    : job.sponsorLicence === 'licensed' ? 'Company: holds a sponsor licence, so it can sponsor.'
      : job.sponsorLicence === 'not-found' ? 'Company: no match on the sponsor register under this name. Check its legal name.'
        : 'Company: not checked yet.';
  const as = r.kind ? `Role: counted as ${r.kind.name.toLowerCase()} (${r.kind.code}), which usually needs ${gbp(r.need)} a year, or ${gbp(r.least)} for some under-26s and recent graduates.`
    : r.near && job.duties ? `Role: the title does not say it, but the duties read like ${job.duties.as} work (${job.duties.signs.join(', ')}). The visa job code follows the duties, so ask the employer which code they would use. It needs at least ${gbp(r.need)} a year, or ${gbp(r.least)} for some under-26s and recent graduates.`
    : r.near ? `Role: close to data analysis, but the visa job code depends on the duties. Ask for it. Any code needs at least ${gbp(r.need)} a year, or ${gbp(r.least)} for some under-26s and recent graduates.` : '';
  const role = {
    type: 'Role: this type of job is usually closed to new visa applicants, even when the company has a licence.',
    check: 'Role: we cannot tell the visa job code from this title. Ask the employer for it.',
    meets: `${as} The advertised pay meets that.`,
    range: `${as} Only the top of the advertised range meets it.`,
    reduced: `${as} The advertised pay meets only the lower figure.`,
    low: `${as} The advertised pay is too low.`,
    nopay: `${as} The advert gives no pay, so ask.`,
    training: 'Role: a placement, internship or apprenticeship. These rarely qualify for a Skilled Worker visa.',
    contract: `${as} Day-rate contracts are rarely sponsored.`,
  }[r.state];
  const advert = { refused: 'Advert: says no to sponsorship.', offered: 'Advert: says sponsorship is available.', unclear: 'Advert: mentions sponsorship, but not clearly. Read it in full.' }[job.sponsorship] || 'Advert: says nothing we have read about sponsorship.';
  const closed = r.state === 'type' || r.state === 'low' || job.sponsorship === 'refused';
  const passes = ['meets', 'range', 'reduced'].includes(r.state);
  const level = closed ? 'no' : job.agency || job.sponsorLicence !== 'licensed' || !passes || r.near ? 'check' : job.sponsorship === 'offered' && r.state === 'meets' ? 'strong' : 'possible';
  return { level, state: r.state, notes: [company, role, advert] };
}
