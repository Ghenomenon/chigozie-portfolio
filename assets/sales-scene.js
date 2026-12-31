// The morning scene on the sales case study. Every frame is worked out from one clock,
// so holding the scene stops the clock and nothing else. Each outlet dot stands for 25 weekly visits.
{
const root = document.querySelector('.scene');
if (root) {
const NS = 'http://www.w3.org/2000/svg', MAX = 200, PULL = 300, ROWS = [[250, 7], [295, 6], [340, 6]], STEP = 25;
const $ = (s) => root.querySelector(s), vans = [...root.querySelectorAll('.van')], lorries = [...root.querySelectorAll('.lorry')];
const dots = ROWS.map((r, i) => [...root.querySelectorAll(`.outlet[data-row="${i}"]`)]);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (n) => Math.max(0, Math.min(1, n));
const dotX = (row, n) => 62 + n * (290 / (ROWS[row][1] - 1));

const line = (d) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); return { p, len: p.getTotalLength() }; };
// Speed up, hold a steady speed, then brake. Leaving a row skips the brake.
const travel = (len, brake) => {
  const ramp = MAX * MAX / (2 * PULL);
  if (brake && len < 2 * ramp) { const h = Math.sqrt(len / PULL); return { dur: 2 * h, at: (t) => t < h ? PULL * t * t / 2 : len - PULL * (2 * h - t) ** 2 / 2 }; }
  const up = MAX / PULL, flat = (len - ramp * (brake ? 2 : 1)) / MAX, dur = up + flat + (brake ? up : 0);
  return { dur, at: (t) => t <= 0 ? 0 : t >= dur ? len : t < up ? PULL * t * t / 2 : t < up + flat ? ramp + MAX * (t - up) : len - PULL * (dur - t) ** 2 / 2 };
};
const move = (d, start, opt = {}) => { const l = line(d), run = travel(l.len, !opt.away); return { ...l, run, start, end: start + run.dur, ...opt }; };
const inTo = (from, x) => `M${from} 190H${x + 14}Q${x} 190 ${x} 176V92`;
const OFF = 430, outTo = (x, row) => `M${x} 92V176Q${x} 190 ${x - 14} 190H32Q18 190 18 204V${ROWS[row][0] - 14}Q18 ${ROWS[row][0]} 32 ${ROWS[row][0]}H${OFF}`;
const lorryIn = (x) => `M470 190H${x + 20}Q${x} 190 ${x} 170V92`, lorryOut = (x) => `M${x} 92V170Q${x} 190 ${x - 20} 190H-70`;
// Outlets light up as the van reaches them.
const visits = (leg, row, count) => Array.from({ length: count }, (_, n) => {
  const s = leg.len - (OFF - dotX(row, n)); let a = leg.start, b = leg.end;
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; leg.run.at(m - leg.start) < s ? a = m : b = m; }
  return { dot: dots[row][n], at: b };
});

const plan = (mode) => {
  const legs = [[], [], []], waits = [[], [], []], lit = [], trucks = [[], []]; let open = 0;
  if (mode === 'was') {
    const queue = [140, 192, 244], reach = [6, 5, 3];
    trucks[0].push(move(lorryIn(53), .2)); trucks[1].push(move(lorryIn(147), .95));
    queue.forEach((x, i) => legs[i].push(move(`M${440 + i * 20} 190H${x}`, 2 + i * .5)));
    open = legs[2][0].end + 1.8; trucks[0].push(move(lorryOut(53), open, { away: true })); let free = open + 1;
    queue.forEach((x, i) => {
      const inn = move(inTo(x, 53), free), out = move(outTo(53, i), inn.end + .9, { back: true, away: true });
      waits[i].push([legs[i][0].end, free], [inn.end, out.start]); legs[i].push(inn, out); lit.push(...visits(out, i, reach[i]));
      free = out.start + .95;
    });
  } else {
    const bays = [50, 102, 154];
    trucks[1].push(move(lorryOut(147), .2, { away: true }));
    bays.forEach((x, i) => legs[i].push(move(inTo(440 + i * 20, x), 1 + i * .5)));
    open = legs[2][0].end + 1.4;
    bays.forEach((x, i) => {
      const row = 2 - i, out = move(outTo(x, row), open + i * .65, { back: true, away: true });
      waits[i].push([legs[i][0].end, out.start]); legs[i].push(out); lit.push(...visits(out, row, ROWS[row][1]));
    });
  }
  lit.sort((a, b) => a.at - b.at);
  return { legs, waits, lit, trucks, open, wait: legs[2][0].end, end: Math.max(...legs.map((l) => l.at(-1).end)), first: lit[0].at, last: lit.at(-1).at };
};
const plans = { was: plan('was'), now: plan('now') };
const says = {
  was: [[0, 'Bulk breakers fill the loading area first.'], [plans.was.wait - .8, 'My three reps wait for a space.'], [plans.was.open + .6, 'They load one at a time.'], [plans.was.first, 'Some outlets are missed.']],
  now: [[0, 'I negotiate priority parking for them.'], [plans.now.first - .8, 'Loaded early, they reach more outlets.'], [plans.now.last + .2, 'My result: 125 more outlet visits a week.']],
};

const wheels = { was: [...$('[data-count="was"]').children], now: [...$('[data-count="now"]').children] };
const setCount = (which, n) => {
  const d = String(n).padStart(3, '0');
  wheels[which].forEach((w, i) => { w.style.setProperty('--d', d[i]); w.classList.toggle('nil', i < 2 && n < 10 ** (2 - i)); });
  $(`[data-bar="${which}"]`).style.transform = `scaleX(${n / 500})`;
};
let shown = ''; const phase = $('.phase'), line2 = $('.say-now');
const put = (el, x, y, turn, on) => { el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)})`); el.style.opacity = on; };
const draw = (mode, t) => {
  const p = plans[mode], done = p.lit.filter((v) => v.at <= t);
  if (root.dataset.mode !== mode || !shown) { root.dataset.mode = mode; phase.textContent = mode === 'was' ? 'Before' : 'After'; phase.getAnimations().forEach((x) => x.cancel()); phase.animate({ opacity: [0, 1], transform: ['translateY(8px)', 'none'] }, { duration: 300, easing: 'ease-out' }); }
  p.legs.forEach((legs, i) => {
    let leg = legs[0]; for (const l of legs) if (t >= l.start) leg = l;
    const s = leg.run.at(t - leg.start), a = leg.p.getPointAtLength(s), b = leg.p.getPointAtLength(Math.min(leg.len, s + 1)), c = leg.p.getPointAtLength(Math.max(0, s - 1));
    let turn = Math.atan2(b.y - c.y, b.x - c.x) * 180 / Math.PI;
    if (leg === legs[0] && leg.p.getAttribute('d').indexOf('Q') < 0) turn = 180;
    if (turn < -90.5 || turn === -180) turn += 360;           // facing left is 180, facing up is 270
    if (turn > -91 && turn < -1 && !leg.back) turn += 360;
    if (leg.back && s < 104) turn = 270 - 90 * clamp((s - 80) / 24); // reverse out of the bay, then drive off
    const last = legs.at(-1), gone = clamp((t - last.end) / .3);
    put(vans[i], a.x, a.y, turn, t < legs[0].start ? 0 : 1 - gone);
    const w = p.waits[i].some(([from, to]) => t > from + .1 && t < to), d = vans[i].nextElementSibling;
    d.style.opacity = w ? 1 : 0;
    if (w) { d.setAttribute('transform', `translate(${a.x.toFixed(1)} ${(a.y > 150 ? 168 : 126).toFixed(1)})`); [...d.children].forEach((c, k) => { const q = (t * 1.1 - k * .15) % 1; c.setAttribute('cy', q > 0 && q < .5 ? (-5 * Math.sin(q * 2 * Math.PI)).toFixed(1) : 0); }); }
  });
  lorries.slice(0, 2).forEach((el, i) => {
    const x = [53, 147][i], runs = p.trucks[i]; let leg = null; for (const l of runs) if (t >= l.start) leg = l;
    if (!leg) { put(el, x, 92, 0, mode === 'now' && i ? 1 : 0); return; }
    const s = leg.run.at(t - leg.start), a = leg.p.getPointAtLength(s), k = clamp((a.y - 150) / 40);
    put(el, a.x, a.y, 90 * k, 1);
  });
  dots.flat().forEach((d) => d.classList.toggle('lit', done.some((v) => v.dot === d)));
  setCount(mode, done.length * STEP); if (mode === 'now') setCount('was', 350); else if (t > .7) setCount('now', 0);
  const say = says[mode].filter(([at]) => at <= t).at(-1)[1];
  if (say !== shown) { line2.textContent = shown = say; line2.animate({ opacity: [0, 1] }, { duration: 250, easing: 'ease-out' }); }
};

let mode = 'was', clock = 0, before = 0, held = false, seen = false, raf = 0;
const REST = { was: .4, now: 2.4 };
const tick = (now) => {
  raf = 0; if (held || !seen || document.hidden) { before = 0; return; }
  clock += before ? Math.min(.05, (now - before) / 1000) : 0; before = now;
  const over = clock - plans[mode].end - REST[mode];
  if (over > 0) { mode = mode === 'was' ? 'now' : 'was'; clock = over; }
  draw(mode, clock); raf = requestAnimationFrame(tick);
};
const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
// With motion turned off, the finished picture in the page stays as it is.
if (!calm) {
  draw('was', 0);
  const stage = $('svg.yard');
  stage.addEventListener('click', () => { held = !held; before = 0; wake(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; before = 0; wake(); }, { threshold: .35 }).observe(stage);
  document.addEventListener('visibilitychange', wake);
}
}
document.querySelectorAll('.packs,.sm').forEach((el) => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { el.classList.add('go'); o.disconnect(); } }, { threshold: .4 }).observe(el));
}
