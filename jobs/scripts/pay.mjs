// The pay range filter: two handles over a small chart of what the roles pay.
import { el } from './ui.mjs';

export const LOW = 20000, HIGH = 100000, STEP = 1000, BIN = 5000;
const top = (j) => j.salaryMax || j.salaryMin || 0;
const bottom = (j) => j.salaryMin || j.salaryMax || 0;

export const isOpen = (r) => r.lo <= LOW && r.hi >= HIGH;
// A role fits when its own pay range touches the chosen one. The highest setting has no upper limit.
export function payFits(j, r) {
  if (isOpen(r)) return true;
  if (!top(j)) return false;
  return top(j) >= r.lo && (r.hi >= HIGH || bottom(j) <= r.hi);
}
// How many roles top out in each £5,000 band. The last band holds everything from £95,000 up.
export function payBins(jobs) {
  const bins = new Array((HIGH - LOW) / BIN).fill(0);
  for (const j of jobs) if (top(j)) bins[Math.min(bins.length - 1, Math.max(0, Math.floor((top(j) - LOW) / BIN)))] += 1;
  return bins;
}
const gbp = (n) => `£${n.toLocaleString('en-GB')}`;
export const payLabel = (r) => (isOpen(r) ? 'Any pay' : r.hi >= HIGH ? `${gbp(r.lo)} or more` : r.lo <= LOW ? `Up to ${gbp(r.hi)}` : `${gbp(r.lo)} to ${gbp(r.hi)}`);

export function payControl(root, range, onChange) {
  const bars = el('div', { class: 'pay-bars', 'aria-hidden': 'true' });
  const slider = (which, label) => el('input', { type: 'range', min: LOW, max: HIGH, step: STEP, value: range[which], 'aria-label': label });
  const box = (which, label) => el('input', { type: 'number', inputmode: 'numeric', min: LOW, max: HIGH, step: STEP, value: range[which], 'aria-label': `${label}, exact` });
  const lo = slider('lo', 'Lowest pay'), hi = slider('hi', 'Highest pay');
  const loBox = box('lo', 'Lowest pay'), hiBox = box('hi', 'Highest pay');
  const tip = el('span', { class: 'pay-tip', 'aria-hidden': 'true' });
  const track = el('div', { class: 'pay-track' }, el('span', { class: 'pay-fill' }), lo, hi, tip);
  root.append(bars, track, el('div', { class: 'pay-boxes' }, el('label', {}, document.createTextNode('From £'), loBox), el('label', {}, document.createTextNode('To £'), hiBox)));
  const pc = (n) => (n - LOW) / (HIGH - LOW);

  function paint() {
    lo.value = loBox.value = range.lo;
    hi.value = hiBox.value = range.hi;
    lo.setAttribute('aria-valuetext', gbp(range.lo));
    hi.setAttribute('aria-valuetext', range.hi >= HIGH ? `${gbp(HIGH)} or more` : gbp(range.hi));
    track.style.setProperty('--lo', pc(range.lo));
    track.style.setProperty('--hi', pc(range.hi));
    lo.style.zIndex = range.lo > (LOW + HIGH) / 2 ? 3 : 2;   // keeps both handles reachable when they meet
    [...bars.children].forEach((b, i) => b.classList.toggle('in', LOW + (i + 1) * BIN > range.lo && LOW + i * BIN < range.hi));
  }
  function set(which, value) {
    let n = Math.round((Number(value) || (which === 'lo' ? LOW : HIGH)) / STEP) * STEP;
    n = Math.min(HIGH, Math.max(LOW, n));
    range[which] = which === 'lo' ? Math.min(n, range.hi - STEP) : Math.max(n, range.lo + STEP);
    paint();
    onChange();
  }
  for (const [which, s, b] of [['lo', lo, loBox], ['hi', hi, hiBox]]) {
    s.addEventListener('input', () => {
      set(which, s.value);
      tip.textContent = which === 'hi' && range.hi >= HIGH ? `${gbp(HIGH)}+` : gbp(range[which]);
      tip.style.setProperty('--at', pc(range[which]));
      tip.classList.add('on');
    });
    for (const ev of ['change', 'blur', 'pointerup', 'touchend']) s.addEventListener(ev, () => tip.classList.remove('on'));
    b.addEventListener('change', () => set(which, b.value));
  }
  paint();
  return {
    draw(jobs) {
      const bins = payBins(jobs), max = Math.max(1, ...bins);
      bars.replaceChildren(...bins.map((n) => { const b = el('span'); b.style.height = `${n ? Math.max(4, (n / max) * 100) : 0}%`; return b; }));
      paint();
    },
    reset() { range.lo = LOW; range.hi = HIGH; paint(); },
  };
}
