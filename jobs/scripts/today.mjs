// The top of the app: the logo as a working clock, and the day's picks.
import { moving } from './ui.mjs';

// ---------- picks ----------
// Three roles a day, each chosen for a different reason. They stay put all day, and a role is not picked again on a later day.
const GOOD = 3.8;
const floor = (j) => j.salaryMin || j.salaryMax || 0;
const has = (j, r) => (j.reasons || []).includes(r);
const newer = (a, b) => (b.posted > a.posted ? 1 : b.posted < a.posted ? -1 : 0);
const LANES = [
  { why: 'Strongest match', ok: () => true, by: (a, b) => b.score - a.score || newer(a, b) },
  { why: 'Best starting pay', ok: (j) => has(j, 'Pay in your range'), by: (a, b) => floor(b) - floor(a) || b.score - a.score },
  { why: 'Fresh in', ok: () => true, by: (a, b) => newer(a, b) || b.score - a.score },
];
export function choosePicks(jobs, { skip = () => false, isRecruiter = () => false } = {}) {
  const picks = [], firms = new Set();
  const pool = jobs.filter((j) => j.score >= GOOD && !isRecruiter(j) && !skip(j));
  for (const lane of LANES) {
    const best = pool.filter((j) => lane.ok(j) && !firms.has(j.company)).sort(lane.by)[0];
    if (best) { picks.push({ id: best.id, why: lane.why }); firms.add(best.company); }
  }
  return picks;
}
// Keeps today's picks, or makes new ones when the date has changed. `past` stops a role coming round again.
export function picksFor(day, saved, jobs, opts = {}) {
  if (saved?.day === day && saved.picks?.length) return saved;
  const past = [...(saved?.past || []), ...(saved?.picks || []).map((p) => p.id)].slice(-120);
  const old = new Set(past);
  const picks = choosePicks(jobs, { ...opts, skip: (j) => old.has(j.id) || opts.skip?.(j) });
  return { day, picks, past };
}

// The words on a pick: the job title and one sentence, never more than 18 words together.
const words = (s) => s.trim().split(/\s+/).filter(Boolean).length;
export function pitch(j, why, { pay = '', day = '' } = {}) {
  const firm = j.company || 'an employer';
  const tail = pay ? `, paying ${pay}` : '';
  const line = {
    'Strongest match': { before: 'A ', key: 'top match', after: ` at ${firm}${tail}.` },
    'Best starting pay': { before: '', key: 'Strong starting pay', after: `${pay ? ` of ${pay}` : ''} at ${firm}.` },
    'Fresh in': { before: '', key: `Posted ${day}`, after: ` by ${firm}${tail}.` },
  }[why];
  const room = Math.max(3, 18 - words(line.before + line.key + line.after));
  const t = j.title.trim().split(/\s+/);
  return { ...line, title: t.length > room ? `${t.slice(0, room).join(' ').replace(/[\s,&(-]+$/, '')}…` : j.title.trim() };
}

export function partOfDay(h) {
  if (h < 5) return { head: 'For the night shift', done: 'All looked at. Get some rest.' };
  if (h < 12) return { head: 'Start with these', done: 'All looked at. Good start.' };
  if (h < 17) return { head: 'Worth your afternoon', done: 'All looked at. New ones tomorrow.' };
  return { head: 'Worth your evening', done: 'All looked at. New ones tomorrow.' };
}

// ---------- the logo as a clock ----------
// The radar's hand is the minute hand. Each pick is a dot: nearer the middle is a stronger match, and it goes hollow once dealt with.
const SPOTS = [205, 310, 75];
export function radar(root, when, onHour) {
  const hand = root.querySelector('.hand'), blips = root.querySelector('.blips');
  const start = new Date();
  const t0 = start.getTime(), t0Part = (start.getMinutes() * 60 + start.getSeconds()) / 3600;   // so whole hours tick over on the hour
  let turns = 0, last = null, timer = null;
  function tick() {
    const now = new Date();
    const hours = Math.floor((now.getTime() - t0) / 3600000 + t0Part);
    when.replaceChildren(Object.assign(document.createElement('b'), { textContent: now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) }), ` ${now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')}`);
    when.dateTime = now.toISOString();
    // Counting whole hours keeps the hand moving forwards past twelve.
    hand.style.transform = `rotate(${(hours * 60 + now.getMinutes()) * 6 + turns * 360}deg)`;
    const hour = now.getHours();
    if (last !== null && hour !== last) onHour();
    last = hour;
    clearTimeout(timer);
    timer = setTimeout(tick, 60050 - (now.getTime() % 60000));
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  tick();
  return {
    sweep() { if (moving()) { turns += 1; tick(); } },
    point(i) { [...blips.children].forEach((c, k) => c.classList.toggle('now', k === i)); },   // marks the pick now in the middle of the row
    show(list) {   // [{ score, done }]
      blips.innerHTML = list.map((p, i) => {
        const r = 19 + Math.min(1.2, Math.max(0, 5 - p.score)) * 13, a = (SPOTS[i] - 90) * Math.PI / 180;
        return `<circle cx="${(50 + r * Math.cos(a)).toFixed(1)}" cy="${(50 + r * Math.sin(a)).toFixed(1)}" r="4"${p.done ? ' class="done"' : ''}/>`;
      }).join('');
    },
  };
}
