// The top of the app: the logo as a working clock, and the day's picks.
import { moving } from './ui.mjs';

// ---------- picks ----------
// Up to eight roles a day. The first few each have their own reason, and the next strongest fill the rest. They stay put all day, and a role is not picked again on a later day.
const GOOD = 3.8;
const MOST = 8, FEWEST = 5;
const MOST_DAY_RATE = 2;                               // contract work paid by the day or week never takes more cards than this
// Paid by the day or week, or a contract by its title or wording. A fixed-term job on a yearly salary is not one.
export function isDayRate(j) {
  if (['day', 'week'].includes(j.salaryUnit)) return true;
  const title = String(j.title || ''), text = `${title} ${j.summary || ''}`;
  if (/\bIR35\b|\b(day|daily)[- ]rate\b/i.test(text)) return true;
  if (/[(|–-]\s*contract(or)?\b/i.test(title) && !/fixed[- ]term/i.test(title)) return true;
  if (j.salaryUnit) return false;
  return [...text.matchAll(/£\s?(\d[\d,.]*)(?:\s?(?:-|to|–)\s?£?\s?\d[\d,.]*)?\s*(?:per|a|\/)\s*day\b/gi)].some((m) => Number(m[1].replace(/,/g, '')) >= 100);
}
const floor = (j) => j.salaryMin || j.salaryMax || 0;
const has = (j, r) => (j.reasons || []).includes(r);
const newer = (a, b) => (b.posted > a.posted ? 1 : b.posted < a.posted ? -1 : 0);
const shared = (j) => j.fits?.length || 0;             // skills the advert and the CV have in common
// Reasons both apps share, after the main three.
export const SHARED_LANES = [
  { why: 'Close to home', ok: (j) => has(j, 'North East') || has(j, 'In your region'), by: (a, b) => b.score - a.score || shared(b) - shared(a) || newer(a, b) },
  { why: 'Some home working', ok: (j) => j.workMode === 'remote' || j.workMode === 'hybrid', by: (a, b) => b.score - a.score || shared(b) - shared(a) || newer(a, b) },
  { why: 'Good way in', ok: (j) => has(j, 'Entry-level title'), by: (a, b) => b.score - a.score || shared(b) - shared(a) || newer(a, b) },
];
// With a CV, the first card is the role that asks for the most of its skills.
export const CV_LANE = { why: 'Best for your CV', ok: (j) => shared(j) >= 2, by: (a, b) => shared(b) - shared(a) || b.score - a.score || newer(a, b) };
export const LANES = [
  { why: 'Strongest match', ok: () => true, by: (a, b) => b.score - a.score || shared(b) - shared(a) || newer(a, b) },
  { why: 'Best starting pay', ok: (j) => has(j, 'Pay in your range'), by: (a, b) => floor(b) - floor(a) || b.score - a.score },
  { why: 'Fresh in', ok: () => true, by: (a, b) => newer(a, b) || b.score - a.score },
  ...SHARED_LANES,
];
export function choosePicks(jobs, { skip = () => false, isRecruiter = () => false, lanes = LANES, good = GOOD, dayRates = 0 } = {}) {
  const picks = [], firms = new Set();
  let days = dayRates;                                 // how many day-rate roles the row holds already
  const room = (j) => days < MOST_DAY_RATE || !isDayRate(j);
  const open = jobs.filter((j) => j.score >= good - .8 && !isRecruiter(j) && !skip(j)), pool = open.filter((j) => j.score >= good);
  const add = (j, why) => { picks.push({ id: j.id, why }); firms.add(j.company); if (isDayRate(j)) days += 1; };
  for (const lane of lanes) {
    const best = pool.filter((j) => lane.ok(j) && !firms.has(j.company) && room(j)).sort(lane.by)[0];
    if (best) add(best, lane.why);
  }
  const fill = (list, upTo) => { for (const j of list.sort(LANES[0].by)) if (picks.length < upTo && !firms.has(j.company) && room(j)) add(j, j.score >= GOOD ? 'Strong match' : 'Worth a look'); };
  fill(pool, MOST);
  fill(open, FEWEST);   // a quiet day: slightly weaker roles make up the row
  return picks;
}
// A fresh feed arrived during the day. Roles first found today join at the front: they take free places, then the place of any card not looked at yet
// with a lower score, then at most three weaker cards already seen. Everything else keeps its place.
export function joinPicks(saved, jobs, { skip = () => false, isRecruiter = () => false, lanes = LANES, good = GOOD, most = MOST } = {}) {
  const date = saved.day.slice(0, 10), by = LANES[0].by, job = new Map(jobs.map((j) => [j.id, j]));
  const seen = new Set(saved.seen || []);
  let row = saved.picks.filter((p) => job.has(p.id) && !isRecruiter(job.get(p.id)) && !skip(job.get(p.id)));
  const firms = () => new Set(row.map((p) => job.get(p.id).company)), gone = [], joined = [];
  const fresh = jobs.filter((j) => j.firstSeen === date && j.score >= good && !isRecruiter(j) && !skip(j) && !row.some((p) => p.id === j.id)).sort(by);
  const dayCount = () => row.filter((p) => isDayRate(job.get(p.id))).length + joined.filter(isDayRate).length;
  let swaps = 3;
  for (const j of fresh) {
    if (firms().has(j.company) || joined.some((x) => x.company === j.company)) continue;
    if (isDayRate(j) && dayCount() >= MOST_DAY_RATE) continue;
    if (row.length + joined.length >= most) {
      const weaker = row.filter((p) => job.get(p.id).score < j.score && (!seen.has(p.id) || swaps > 0)).sort((a, b) => seen.has(a.id) - seen.has(b.id) || job.get(a.id).score - job.get(b.id).score)[0];
      if (!weaker) continue;
      if (seen.has(weaker.id)) { swaps -= 1; gone.push(weaker.id); }
      row = row.filter((p) => p !== weaker);
    }
    joined.push(j);
  }
  row = [...joined.map((j) => ({ id: j.id, why: 'New today' })), ...row];
  if (row.length < most) {                             // roles dealt with left room: the usual choice fills it
    const have = new Set(row.map((p) => p.id)), names = firms();
    row.push(...choosePicks(jobs, { lanes, good, isRecruiter, dayRates: row.filter((p) => isDayRate(job.get(p.id))).length, skip: (j) => have.has(j.id) || names.has(j.company) || gone.includes(j.id) || skip(j) }).slice(0, most - row.length));
  }
  return { picks: row, joined: joined.length, gone };
}
const used = (j, old) => old.has(j.id) || Boolean(j.ids?.some((id) => old.has(id)));   // any copy of a repeated advert counts
// Keeps today's picks, or makes new ones when the date has changed. `past` stops a role coming round again.
// `day` may carry more after the date, such as a search. A new search the same day makes new picks without using the old ones up.
export function picksFor(day, saved, jobs, opts = {}) {
  const { stamp = '' } = opts;                         // when the feed was made, so a fresh one is noticed
  if (saved?.day === day && saved.picks?.length && saved.most === MOST && saved.dayMost === MOST_DAY_RATE) {
    const wrong = new Set(opts.isRecruiter ? jobs.filter(opts.isRecruiter).map((j) => j.id) : []);   // a role since found to be a recruiter's gives up its place
    if ((saved.stamp || '') === stamp && !saved.picks.some((p) => wrong.has(p.id))) return saved;
    const old = new Set(saved.past), next = joinPicks(saved, jobs, { ...opts, skip: (j) => used(j, old) || opts.skip?.(j) });
    return { ...saved, stamp, picks: next.picks, joined: next.joined, past: [...saved.past, ...next.gone].slice(-320) };
  }
  const sameDate = saved?.day?.slice(0, 10) === day.slice(0, 10);
  const past = [...(saved?.past || []), ...(sameDate ? [] : saved?.picks || []).map((p) => p.id)].slice(-320);
  const old = new Set(past);
  const picks = choosePicks(jobs, { ...opts, skip: (j) => used(j, old) || opts.skip?.(j) });
  return { day, picks, past, most: MOST, dayMost: MOST_DAY_RATE, stamp, seen: [] };
}

const SAY = { 'Matches your roles': 'matches your search', 'In your region': 'in your area', 'Pay above your range': 'pays above your range', 'Core analyst title': 'core analyst role', 'Adjacent analyst title': 'close to analyst work', 'Entry-level title': 'entry level', 'Pay in your range': 'pay in your range', 'Pay above range, likely more senior': 'pays more, so likely more senior', 'North East': 'in the North East' };
export function because(j) {
  const line = (j.reasons || []).map((r) => SAY[r]).filter(Boolean).join(', ');
  const cv = j.fits?.length ? `Matches your CV: ${j.fits.slice(0, 2).join(', ')}.` : '';
  return [cv, line && `${line[0].toUpperCase()}${line.slice(1)}.`].filter(Boolean).join(' ');
}

// The line above the picks. It greets the person by the first name they gave.
export function greeting(name) {
  const n = String(name || '').trim().replace(/\s+/g, ' ');
  return n ? `Hi ${n[0].toUpperCase()}${n.slice(1)}` : 'Hi there';
}
// The first name at the top of a CV, as in "# CV: Ada B. Obi".
export const nameFromCv = (cv) => (String(cv || '').split('\n').find((l) => l.trim()) || '').replace(/^[#\s]*(cv\s*:)?\s*/i, '').split(/\s+/)[0] || '';

// What it says once every pick has been dealt with.
export function partOfDay(h) {
  if (h < 5) return { done: 'All looked at. Get some rest.' };
  if (h < 12) return { done: 'All looked at. Good start.' };
  if (h < 17) return { done: 'All looked at. New ones tomorrow.' };
  return { done: 'All looked at. New ones tomorrow.' };
}

// ---------- the logo as a clock ----------
// Writes the time and date, and calls `draw(now)` once a minute, on the minute.
export function clock(when, draw, onHour) {
  let last = null, timer = null;
  function tick() {
    const now = new Date();
    when.replaceChildren(Object.assign(document.createElement('b'), { textContent: now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) }), ` ${now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')}`);
    when.dateTime = now.toISOString();
    draw(now);
    const hour = now.getHours();
    if (last !== null && hour !== last) onHour();
    last = hour;
    clearTimeout(timer);
    timer = setTimeout(tick, 60050 - (now.getTime() % 60000));
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  tick();
  return tick;
}

// Job Radar's logo. The radar's hand is the minute hand. Each pick is a dot: nearer the middle is a stronger match, and it goes hollow once dealt with.
const SPOTS = [205, 310, 75, 160, 25, 250, 120, 345];
export function radar(root, when, onHour) {
  const hand = root.querySelector('.hand'), blips = root.querySelector('.blips');
  const start = new Date();
  const t0 = start.getTime(), t0Part = (start.getMinutes() * 60 + start.getSeconds()) / 3600;   // so whole hours tick over on the hour
  let turns = 0;
  // Counting whole hours keeps the hand moving forwards past twelve.
  const tick = clock(when, (now) => { hand.style.transform = `rotate(${(Math.floor((now.getTime() - t0) / 3600000 + t0Part) * 60 + now.getMinutes()) * 6 + turns * 360}deg)`; }, onHour);
  return {
    sweep() { if (moving()) { turns += 1; tick(); } },
    point: (i) => markNow(blips, i),
    show(list) {   // [{ score, done }]
      blips.innerHTML = list.map((p, i) => {
        const r = 19 + Math.min(1.2, Math.max(0, 5 - p.score)) * 13, a = (SPOTS[i] - 90) * Math.PI / 180;
        return `<circle cx="${(50 + r * Math.cos(a)).toFixed(1)}" cy="${(50 + r * Math.sin(a)).toFixed(1)}" r="4"${p.done ? ' class="done"' : ''}/>`;
      }).join('');
    },
  };
}
// Marks the pick now in the middle of the row.
export const markNow = (blips, i) => [...blips.children].forEach((c, k) => c.classList.toggle('now', k === i));
