// The Tracker summary: follow-ups on a strip, where roles stand, and the days you applied.
import { el, countTo, moving, tick } from './ui.mjs';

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

export const STAGES = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'];
export function stageCounts(tracker) {
  return STAGES.map((s) => ({ stage: s, n: Object.values(tracker).filter((t) => t.status === s).length }));
}

// Five weeks, Monday to Sunday: three past, this one and next. Each day holds what was sent and what falls due.
// Overdue follow-ups sit on today, because that is when to act.
export function calendar(tracker, today = dayKey(), { past = 3, ahead = 1 } = {}) {
  const now = num(today), weekday = (new Date(now * DAY).getUTCDay() + 6) % 7;
  const first = now - weekday - past * 7;
  const sent = {}, due = {};
  for (const t of Object.values(tracker)) if (isDate(t.applied)) sent[t.applied] = (sent[t.applied] || 0) + 1;
  for (const f of followUps(tracker, today)) { const d = fromNum(now + Math.max(0, f.in)); due[d] = (due[d] || 0) + 1; }
  const days = Array.from({ length: (past + 1 + ahead) * 7 }, (_, i) => { const date = fromNum(first + i); return { date, n: sent[date] || 0, due: due[date] || 0, today: first + i === now, future: first + i > now }; });
  return { days, total: days.reduce((a, d) => a + d.n, 0) };
}

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const say = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

let lastTotal;
function calendarCard(tracker, today, { onFollowed, onOpen }) {
  const cal = calendar(tracker, today);
  const due = followUps(tracker, today).filter((x) => x.in <= 0);
  const figure = el('span', { class: 'big' });
  if (lastTotal !== undefined) figure.dataset.n = lastTotal;
  lastTotal = cal.total;
  countTo(figure, cal.total);
  const words = (d) => `${say(d.date)}: ${[d.n && `${plural(d.n, 'application')} sent`, d.due && `${plural(d.due, 'follow-up')} due`].filter(Boolean).join(', ') || (d.future ? 'still to come' : 'none')}`;
  const card = el('section', { class: 'card cal' },
    el('h3', { class: 'ask', text: 'How many have I sent?' }),
    el('p', { class: 'grid-head' }, figure, document.createTextNode(' in the last 4 weeks')),
    el('div', { class: 'grid-days', 'aria-hidden': 'true' }, ...'MTWTFSS'.split('').map((c) => el('span', { text: c }))),
    el('ol', { class: 'grid' }, ...cal.days.map((d) => el('li', { class: `l${Math.min(3, d.n)}${d.today ? ' today' : ''}${d.future ? ' future' : ''}${d.due ? ' due' : ''}`, title: words(d) }, el('span', { class: 'sr', text: words(d) })))));
  if (cal.days.some((d) => d.due)) card.append(el('p', { class: 'hint key' }, el('i', { 'aria-hidden': 'true' }), document.createTextNode('Follow-up due')));
  for (const { t, ago } of due.slice(0, 3)) {
    card.append(el('div', { class: 'due-row' },
      el('button', { type: 'button', class: 'due-open', onclick: (e) => onOpen(t.job, e.currentTarget.closest('.card')) }, el('strong', { text: `Chase ${t.job.company}` }), el('small', { text: `${t.job.title}, ${plural(ago, 'day')} ago` })),
      el('button', { type: 'button', class: 'btn ic', 'aria-label': `Followed up with ${t.job.company}`, title: 'I have followed up', onclick: () => onFollowed(t) }, tick(20))));
  }
  if (due.length > 3) card.append(el('p', { class: 'hint', text: `${due.length - 3} more due after these.` }));
  return card;
}

let shown = {};   // last drawn heights, so bars move from where they were
// The chart is also the way to choose a list: press a bar and its roles show below.
function stageChart(tracker, { stage, onStage }) {
  const rows = stageCounts(tracker), max = Math.max(1, ...rows.map((r) => r.n));
  return el('div', { class: 'bars', role: 'group', 'aria-label': 'Choose a stage' }, ...rows.map((r) => {
    const bar = el('i');
    const h = (r.n / max) * 100, from = shown[r.stage] ?? 0;
    bar.style.height = `${h}%`;
    if (moving() && from !== h) queueMicrotask(() => { if (bar.isConnected && bar.offsetParent) bar.animate([{ height: `${from}%` }, { height: `${h}%` }], { duration: 600, easing: 'cubic-bezier(.2,.7,.2,1)' }); });
    shown[r.stage] = h;
    const b = el('button', { type: 'button', 'aria-pressed': String(r.stage === stage), 'aria-label': `${r.stage}, ${plural(r.n, 'role')}`, onclick: () => onStage(r.stage) }, el('span', { class: 'bar' }, el('b', { text: String(r.n) }), bar), el('span', { class: 'bar-name', text: r.stage }));
    b.disabled = !r.n;
    return b;
  }));
}

export function trackerSummary(tracker, actions) {
  return [calendarCard(tracker, dayKey(), actions), el('div', {}, el('h3', { class: 'ask', text: 'Where does each role stand?' }), stageChart(tracker, actions))];
}
