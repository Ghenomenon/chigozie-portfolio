// Why Sponsor Radar picks a role for the day.
import { isRecruiter, isHardToSponsor, belowSponsorThreshold } from './lib.mjs';

const newer = (a, b) => (b.posted > a.posted ? 1 : b.posted < a.posted ? -1 : 0);
const shared = (j) => j.fits?.length || 0;
const floor = (j) => j.salaryMin || j.salaryMax || 0;
// Each pick is chosen for a different reason. Someone who needs sponsorship gets a role where that looks most likely, in place of the best paid one.
export function lanesFor(profile, thresholds) {
  const second = profile.needsSponsorship
    ? {
      why: 'Sponsor on the list',
      ok: (j) => !isRecruiter(j) && (j.sponsorship === 'offered' || (j.sponsorLicence === 'licensed' && !isHardToSponsor(j) && !belowSponsorThreshold(j, thresholds))),
      by: (a, b) => (b.sponsorship === 'offered') - (a.sponsorship === 'offered') || b.score - a.score || shared(b) - shared(a) || newer(a, b),
    }
    : { why: 'Best starting pay', ok: (j) => floor(j) > 0 && !(j.reasons || []).includes('Pay above your range'), by: (a, b) => floor(b) - floor(a) || b.score - a.score };
  return [
    { why: 'Strongest match', ok: () => true, by: (a, b) => b.score - a.score || shared(b) - shared(a) || newer(a, b) },
    second,
    { why: 'Fresh in', ok: () => true, by: (a, b) => newer(a, b) || b.score - a.score },
  ];
}
// What the picks depend on besides the date, so a changed search brings new ones.
export const searchKey = (p) => [p.roles, p.exclude, p.salaryFloor, p.hourlyFloor, p.salaryTarget, p.regions, p.includeRemote, p.needsSponsorship, p.licensedOnly, p.hideAgencies, p.similarTitles].join('|');

export function closing(job, today) {
  const n = Math.round((Date.parse(`${job.expires}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 864e5);
  return Number.isNaN(n) || n < 0 || n > 7 ? '' : n === 0 ? 'Closes today' : n === 1 ? 'Closes tomorrow' : `Closes in ${n} days`;
}

// Roles that ask for one sex or a certain language suit some people only. They stay in the lists but are not recommended to everyone.
export const isNarrow = (job) => /\b(fe)?male\b|\bspeak(ing|er)\b/i.test(job.title || '');
