// Decides if a scheduled fetch should run. GitHub starts scheduled runs hours late, so each workflow asks several times a day and the first ask after 04:00 UTC does the work.
import { readFileSync, appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const START_HOUR = 4;
export function isDue(updated, now = new Date()) {
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), START_HOUR);
  const last = Date.parse(updated || '');
  return now.getTime() >= start && !(last >= start);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  let updated = '';
  try { updated = JSON.parse(readFileSync(process.argv[2], 'utf8')).updated; } catch { /* no feed yet, so it is due */ }
  const due = process.env.GITHUB_EVENT_NAME === 'workflow_dispatch' || isDue(updated);
  console.log(due ? 'A fresh feed is due.' : `Nothing to do. Last updated ${updated}.`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `due=${due}\n`);
}
