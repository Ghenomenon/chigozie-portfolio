// The Tracker summary: follow-ups on a strip, where roles stand, and the days you applied.
import { el, countTo, moving } from './ui.mjs';

export const FOLLOW_UP_DAYS = 7;
const DAY = 86400000;
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const num = (iso) => Math.round(Date.parse(`${iso}T00:00:00Z`) / DAY);
const fromNum = (n) => new Date(n * DAY).toISOString().slice(0, 10);
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

// Roles marked Applied and not yet followed up, soonest first. `in` is days from today: 0 or less means it is time.
export function followUps(tracker, today = dayKey()) {
  return Object.values(tracker)
    .filter((t) => t.status === 'Applied' && isDate(t.applied) && !t.followed)
    .map((t) => ({ t, ago: num(today) - num(t.applied), in: num(t.applied) + FOLLOW_UP_DAYS - num(today) }))
    .sort((a, b) => a.in - b.in);
}

export const STAGES = ['Saved', 'Applied', 'Interview', 'Offer'];
export function stageCounts(tracker) {
  return STAGES.map((s) => ({ stage: s, n: Object.values(tracker).filter((t) => t.status === s).length }));
}

// Whole weeks, Monday to Sunday, ending with this week. Days still to come are marked.
export function activity(tracker, today = dayKey(), weeks = 6) {
  const now = num(today), weekday = (new Date(now * DAY).getUTCDay() + 6) % 7;
  const first = now - weekday - (weeks - 1) * 7;
  const per = {};
  for (const t of Object.values(tracker)) if (isDate(t.applied)) per[t.applied] = (per[t.applied] || 0) + 1;
  const days = Array.from({ length: weeks * 7 }, (_, i) => ({ date: fromNum(first + i), n: per[fromNum(first + i)] || 0, today: first + i === now, future: first + i > now }));
  return { days, total: days.reduce((s, d) => s + d.n, 0), active: days.filter((d) => d.n).length };
}

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const say = (iso, opts = { day: 'numeric', month: 'long' }) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' });

function followCard(list, today, { onFollowed, onOpen }) {
  const next = list[0];
  const j = next.t.job;
  const due = list.filter((x) => x.in <= 0).length;
  const when = next.in <= 0 ? 'Time to follow up' : next.in === 1 ? 'Follow up tomorrow' : `Follow up in ${next.in} days`;
  const BACK = 14, AHEAD = 14;
  const strip = el('div', { class: 'strip', tabindex: '0', role: 'group', 'aria-label': 'Follow-up dates, two weeks each way' });
  for (let d = -BACK; d <= AHEAD; d += 1) {
    const iso = fromNum(num(today) + d);
    const here = list.filter((x) => Math.max(-BACK, x.in) === d);
    strip.append(el('div', { class: `slot${here.length ? ' has' : ''}${d <= 0 && here.length ? ' due' : ''}${d === 0 ? ' now' : ''}` },
      el('small', { text: d === 0 ? 'Today' : say(iso, { day: 'numeric', month: 'short' }) }),
      el('i', { title: here.map((x) => `${x.t.job.title}, ${x.t.job.company}`).join('\n'), text: here.length ? String(here.length) : '' })));
  }
  const home = (smooth) => { const n = strip.querySelector('.now'); strip.scrollTo({ left: n.offsetLeft + n.offsetWidth / 2 - strip.clientWidth / 2, behavior: smooth && moving() ? 'smooth' : 'auto' }); };
  let back = null, ours = false;
  strip.addEventListener('scroll', () => { if (ours) return; clearTimeout(back); back = setTimeout(() => { ours = true; home(true); setTimeout(() => { ours = false; }, 700); }, 1600); }, { passive: true });
  strip.goHome = () => { ours = true; home(false); setTimeout(() => { ours = false; }, 100); };
  return el('section', { class: 'card follow' },
    el('p', { class: `follow-when${next.in <= 0 ? ' due' : ''}`, text: when }),
    el('h2', { text: j.title }),
    el('p', { class: 'muted', text: `${j.company}. Applied ${next.ago <= 0 ? 'today' : `${plural(next.ago, 'day')} ago`}.${due > 1 ? ` ${due - 1} more due.` : ''}` }),
    el('div', { class: 'strip-wrap' }, strip, el('span', { class: 'needle', 'aria-hidden': 'true' })),
    el('div', { class: 'row' },
      el('button', { type: 'button', class: 'btn', text: 'I have followed up', onclick: () => onFollowed(next.t) }),
      el('button', { type: 'button', class: 'btn', text: 'Open role', onclick: (e) => onOpen(j, e.currentTarget.closest('.card')) })));
}

let lastTotal;
let shown = {};   // last drawn heights, so bars move from where they were
function stageChart(tracker) {
  const rows = stageCounts(tracker), max = Math.max(...rows.map((r) => r.n));
  if (!max) return null;
  const lead = rows.find((r) => r.n === max);
  const applied = rows.slice(1).reduce((s, r) => s + r.n, 0);
  const title = lead.stage === 'Saved' ? (applied ? `${plural(lead.n, 'role')} saved and not sent` : `${plural(lead.n, 'role')} saved, none sent yet`) : lead.stage === 'Applied' ? `${plural(lead.n, 'application')} waiting for a reply` : lead.stage === 'Interview' ? `${plural(lead.n, 'role')} at interview` : `${plural(lead.n, 'offer')}`;
  const chart = el('ul', { class: 'bars' }, ...rows.map((r) => {
    const bar = el('i');
    const h = (r.n / max) * 100, from = shown[r.stage] ?? 0;
    bar.style.height = `${h}%`;
    if (moving() && from !== h) queueMicrotask(() => { if (bar.isConnected && bar.offsetParent) bar.animate([{ height: `${from}%` }, { height: `${h}%` }], { duration: 600, easing: 'cubic-bezier(.2,.7,.2,1)' }); });
    shown[r.stage] = h;
    return el('li', { class: r === lead ? 'lead' : '' }, el('span', { class: 'bar' }, el('b', { text: String(r.n) }), bar), el('span', { class: 'bar-name', text: r.stage }));
  }));
  return el('section', { class: 'card' }, el('h2', { text: title }), el('p', { class: 'muted', text: 'Where each role stands now' }), chart);
}

function activityGrid(tracker, today) {
  const a = activity(tracker, today);
  const figure = el('span', { class: 'big' });
  if (lastTotal !== undefined) figure.dataset.n = lastTotal;
  lastTotal = a.total;
  countTo(figure, a.total);
  const grid = el('ol', { class: 'grid' }, ...a.days.map((d) => el('li', {
    class: `l${Math.min(3, d.n)}${d.today ? ' today' : ''}${d.future ? ' future' : ''}`,
    title: `${say(d.date)}: ${d.future ? 'still to come' : d.n ? plural(d.n, 'application') : 'none'}`,
  }, el('span', { class: 'sr', text: `${say(d.date)}: ${d.future ? 'still to come' : d.n ? plural(d.n, 'application') : 'none'}` }))));
  return el('section', { class: 'card' },
    el('p', { class: 'grid-head' }, figure, document.createTextNode(` application${a.total === 1 ? '' : 's'} in 6 weeks`)),
    el('p', { class: 'muted', text: a.total ? `Sent on ${plural(a.active, 'day')}. Days off never reset this.` : 'Mark a role as Applied and its day fills in.' }),
    el('div', { class: 'grid-days', 'aria-hidden': 'true' }, ...'MTWTFSS'.split('').map((c) => el('span', { text: c }))),
    grid);
}

export function trackerSummary(tracker, actions) {
  const today = dayKey();
  const due = followUps(tracker, today);
  return [due.length ? followCard(due, today, actions) : null, stageChart(tracker), activityGrid(tracker, today)].filter(Boolean);
}
