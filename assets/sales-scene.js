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
const outTo = (x, row, end) => `M${x} 92V176Q${x} 190 ${x - 14} 190H32Q18 190 18 204V${ROWS[row][0] - 14}Q18 ${ROWS[row][0]} 32 ${ROWS[row][0]}H${end}`;
// Outlets light up as the van reaches them.
const visits = (leg, row, count) => Array.from({ length: count }, (_, n) => {
  const s = leg.len - (dotX(row, count - 1) + 20 - dotX(row, n)); let a = leg.start, b = leg.end;
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; leg.run.at(m - leg.start) < s ? a = m : b = m; }
  return { dot: dots[row][n], at: b };
});

const plan = (mode) => {
  const legs = [[], [], []], waits = [[], [], []], lit = []; let lorry = Infinity;
  if (mode === 'was') {
    const queue = [140, 192, 244], reach = [6, 5, 3];
    queue.forEach((x, i) => { const leg = move(`M${440 + i * 20} 190H${x}`, .3 + i * .55); legs[i].push(leg); });
    lorry = legs[2][0].end + 1.8; let free = lorry + .9;
    queue.forEach((x, i) => {
      const inn = move(inTo(x, 53), free), out = move(outTo(53, i, dotX(i, reach[i] - 1) + 20), inn.end + .9, { back: true, away: true });
      waits[i].push([legs[i][0].end, free], [inn.end, out.start]); legs[i].push(inn, out); lit.push(...visits(out, i, reach[i]));
      free = out.start + .95;
    });
  } else {
    [50, 102, 154].forEach((x, i) => {
      const inn = move(inTo(440 + i * 20, x), .3 + i * .5), row = 2 - i; legs[i].push(inn);
    });
    const go = legs[2][0].end + 1.6;
    [50, 102, 154].forEach((x, i) => {
      const row = 2 - i, out = move(outTo(x, row, dotX(row, ROWS[row][1] - 1) + 20), go + i * .65, { back: true, away: true });
      waits[i].push([legs[i][0].end, out.start]); legs[i].push(out); lit.push(...visits(out, row, ROWS[row][1]));
    });
  }
  lit.sort((a, b) => a.at - b.at);
  return { legs, waits, lit, lorry, end: Math.max(...legs.map((l) => l.at(-1).end)) + .4, first: lit[0].at };
};
const plans = { was: plan('was'), now: plan('now') };
const says = {
  was: [[0, 'Bulk breakers fill the loading area. My three reps wait.'], [plans.was.lorry, 'They load when a space opens.'], [plans.was.first, 'Some outlets are missed.']],
  now: [[0, 'I negotiate priority parking, 6:30am to 9:00am.'], [plans.now.first - .8, 'Loaded early, they reach more outlets.'], [plans.now.end - .4, 'My result: 125 more outlet visits a week.']],
};

const wheels = { was: [...$('[data-count="was"]').children], now: [...$('[data-count="now"]').children] };
const setCount = (which, n) => {
  const d = String(n).padStart(3, '0');
  wheels[which].forEach((w, i) => { w.style.setProperty('--d', d[i]); w.classList.toggle('nil', i < 2 && n < 10 ** (2 - i)); });
  $(`[data-bar="${which}"]`).style.transform = `scaleX(${n / 500})`;
};
let shown = '';
const put = (el, x, y, turn, on) => { el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)})`); el.style.opacity = on; };
const draw = (mode, t) => {
  const p = plans[mode], done = p.lit.filter((v) => v.at <= t);
  root.dataset.mode = mode;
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
  const g = clamp((t - p.lorry) / 1.3), e = g * g * (3 - 2 * g);
  lorries.forEach((l, i) => { const x = [53, 147, 243, 337][i]; l.style.opacity = mode === 'now' && i < 2 ? 0 : 1; l.setAttribute('transform', `translate(${i ? x : (x - 110 * clamp((e - .5) * 2)).toFixed(1)} ${i || mode === 'now' ? 0 : (105 * clamp(e * 2)).toFixed(1)})`); });
  dots.flat().forEach((d) => d.classList.toggle('lit', done.some((v) => v.dot === d)));
  setCount(mode, done.length * STEP); if (mode === 'was') setCount('now', 0); else setCount('was', 350);
  const say = says[mode].filter(([at]) => at <= t).at(-1)[1];
  if (say !== shown) { $('.say-now').textContent = shown = say; }
};

let mode = 'was', clock = 0, before = 0, held = false, seen = false, chosen = false, raf = 0;
const REST = 4.5, pick = [...root.querySelectorAll('input')];
const tick = (now) => {
  raf = 0; if (held || !seen || document.hidden) { before = 0; return; }
  clock += before ? Math.min(.05, (now - before) / 1000) : 0; before = now;
  const p = plans[mode], rest = mode === 'was' && !chosen ? 1.6 : REST;
  if (clock > p.end + rest) { if (!chosen) { mode = mode === 'was' ? 'now' : 'was'; pick.forEach((r) => { r.checked = r.value === mode; }); } clock = 0; }
  draw(mode, clock); raf = requestAnimationFrame(tick);
};
const wake = () => { if (!raf && !calm) raf = requestAnimationFrame(tick); };
const hold = (on) => { held = on; root.classList.toggle('held', on); wake(); };
$('.pick').hidden = false;
pick.forEach((r) => r.addEventListener('change', () => { mode = r.value; chosen = true; clock = calm ? 1e3 : 0; before = 0; hold(false); draw(mode, clock); }));
if (calm) draw('now', 1e3); else {
  mode = 'was'; pick[0].checked = true; draw('was', 0);
  const stage = $('svg.yard');
  stage.addEventListener('click', () => hold(!held));
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; before = 0; wake(); }, { threshold: .35 }).observe(stage);
  document.addEventListener('visibilitychange', wake);
}
root.sceneAt = (m, t) => { held = true; mode = m; draw(m, t); return plans[m].end; };
}
document.querySelectorAll('.packs,.sm').forEach((el) => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { el.classList.add('go'); o.disconnect(); } }, { threshold: .4 }).observe(el));
}
