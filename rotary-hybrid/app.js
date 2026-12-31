import { CYCLES, RX8, SETUPS, SPORT, apex, bestPoint, driveDirect, driveHybrid, engine, geometry, housing } from './model.js?v=1';
import { drawTrip, drawMap, readMap, readTrip } from './charts.js?v=1';

const $ = (id) => document.getElementById(id), TAU = Math.PI * 2;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const dials = ['R', 'L', 'K', 'CR', 'speed', 'load', 'battery'], ticks = ['DI', 'EGR', 'MIL', 'CER'];
const say = { R: (v) => `${v} mm`, L: (v) => `${v} mm`, K: (v) => (+v).toFixed(1), CR: (v) => `${(+v).toFixed(1)} : 1`, speed: (v) => `${(+v).toLocaleString('en-GB')} rpm`, load: (v) => `${Math.round(v * 100)}%`, battery: (v) => `${v} kWh` };
const trips = { mixed: 'Town, then open road. 10.9 km with a cold start.', city: 'Stop and start up to 50 km/h. 4 km with a cold start.', open: '70 to 120 km/h. 6.9 km with a cold start.' };
const notes = {
  stock: 'The RX-8 engine as Mazda built it: two rotors that drive the wheels. Tap “Charges a battery” and it saves about a quarter of the petrol.',
  city: 'One bigger rotor in the shape of Mazda’s newest engine. It only charges an 8 kWh battery. The trip is in town.',
  best: 'About the lowest fuel use I found with rotors close to Mazda’s sizes. It needs all four upgrades, and two of those are unproven.',
  own: 'Your own design. Pick a setup to start again.',
};
const S = { view: 'drive' };
let now, base, live;

// ---------- working it out ----------
function best() { Object.assign(S, (({ speed, load }) => ({ speed, load }))(bestPoint(engine(S, S.rotors), CYCLES[S.trip], S.battery) || { speed: 4000, load: 1 })); }
function work(rolling = false) {
  const cycle = CYCLES[S.trip], eng = engine(S, S.rotors);
  base = driveDirect(engine(RX8, 2), cycle);
  now = { eng, cycle, S, drive: driveDirect(eng, cycle), gen: driveHybrid(eng, cycle, S) };
  figures(rolling); table(); charts();
}
function figures(rolling) {
  const all = { base: base.litres, drive: now.drive.litres, gen: now.gen.litres }, top = Math.max(...Object.values(all));
  for (const [k, v] of Object.entries(all)) {
    const el = $(`f-${k}`), text = v.toFixed(1);
    if (el.textContent !== text) { el.textContent = text; if (rolling) window.site?.roll(el); }
    const change = Math.round((v / base.litres - 1) * 100);
    $(`m-${k}`).textContent = k === 'base' ? `${Math.round(282.48 / v)} mpg` : change === 0 ? 'the same' : `${Math.abs(change)}% ${change < 0 ? 'less' : 'more'}`;
    $(`b-${k}`).style.transform = `scaleX(${v / top})`;
  }
}
function table() {
  const all = [base, now.drive, now.gen], pc = (x) => `${Math.round(x * 100)}%`;
  const rows = [['Miles per gallon', (x) => Math.round(282.48 / x.litres)], ['Engine efficiency', (x) => pc(x.eta)], ['Time engine runs', (x) => pc(x.on)], ['Seal wear, RX-8 is 100', (x) => Math.round(x.wear / base.wear * 100)]];
  $('rows').innerHTML = rows.map(([name, f]) => `<tr><th scope="row">${name}</th>${all.map((x) => `<td>${f(x)}</td>`).join('')}</tr>`).join('');
  const weak = [];
  if (now.drive.short > .005) weak.push('This engine is too small to drive the wheels on this trip.');
  if (now.gen.short > .005) weak.push('The generator and battery cannot keep up on this trip. Raise the speed or load.');
  $('warn').hidden = !weak.length; $('warn').textContent = weak.join(' ');
}

// ---------- charts ----------
function ready(c) {
  const box = c.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1);
  if (c.width !== Math.round(box.width * dpr) || c.height !== Math.round(box.height * dpr)) { c.width = Math.round(box.width * dpr); c.height = Math.round(box.height * dpr); }
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, box.width, box.height);
  return { x, w: box.width, h: box.height };
}
const point = { map: null, cyc: null };
function charts() { map(); trip(); }
function map() { drawMap(ready($('map')), now, point.map); $('map-say').textContent = readMap(now, point.map, $('map')); }
function trip() { drawTrip(ready($('cyc')), now, point.cyc); $('trip-say').textContent = readTrip(now, point.cyc, $('cyc')); }
for (const [id, draw] of [['map', map], ['cyc', trip]]) {
  const c = $(id), at = (e) => { const b = c.getBoundingClientRect(); point[id] = [e.clientX - b.left, e.clientY - b.top]; draw(); };
  c.addEventListener('pointerdown', at); c.addEventListener('pointermove', at);
  c.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { point[id] = null; draw(); } });
  c.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
    if (e.key === 'Escape') { point[id] = null; draw(); }
    if (!step) return;
    e.preventDefault();
    const b = c.getBoundingClientRect(), p = point[id] || [b.width / 2, b.height / 2];
    point[id] = [Math.min(b.width, Math.max(0, p[0] + step[0])), Math.min(b.height, Math.max(0, p[1] + step[1]))]; draw();
  });
}

// ---------- the engine ----------
const COLOURS = { in: [95, 198, 232], squeeze: [242, 184, 75], burn: [255, 79, 163], out: [147, 162, 181] };
// A chamber is smallest at 90 degrees, where the plugs fire. Each of its four jobs then takes 270 degrees of shaft turn.
function job(a) {
  const t = (((a - Math.PI / 2) % (6 * Math.PI)) + 6 * Math.PI) % (6 * Math.PI) / (1.5 * Math.PI);
  return t < 1 ? ['burn', 1 - t * .55] : t < 2 ? ['out', .55 - (t - 1) * .25] : t < 3 ? ['in', .3 + (t - 2) * .3] : ['squeeze', .4 + (t - 3) * .55];
}
function rotor(a) {
  const { x, w, h } = ready($('rotor')), many = S.rotors, f = Math.min(w / (many > 1 ? many * 318 + 22 : 366), h / 326);
  // True to scale, so a bigger rotor looks bigger. Two rotors sit side by side, half a turn of the shaft apart.
  if (many > 1) { const bar = x.createLinearGradient(0, h * .51 - 13 * f, 0, h * .51 + 13 * f); bar.addColorStop(0, '#e3eaf1'); bar.addColorStop(1, '#5a6d84'); x.fillStyle = bar; x.fillRect(w * .25, h * .51 - 13 * f, w * .5, 26 * f); }
  for (let i = 0; i < many; i += 1) one(x, w * (i + .5) / many, h * .51, f, a + Math.PI * i);
}
function one(x, cx, cy, f, a) {
  const { R } = S, e = R / S.K, g = live, X = (p) => cx + p[0] * f, Y = (p) => cy - p[1] * f;
  const shape = (grow) => { x.beginPath(); for (let i = 0; i <= 180; i += 1) { const t = TAU * i / 180, p = housing(t, R, e), dx = -(R * Math.sin(t) + 3 * e * Math.sin(3 * t)), dy = R * Math.cos(t) + 3 * e * Math.cos(3 * t), n = Math.hypot(dx, dy); const q = [p[0] + dy / n * grow, p[1] - dx / n * grow]; x[i ? 'lineTo' : 'moveTo'](X(q), Y(q)); } x.closePath(); };
  const metal = x.createLinearGradient(0, cy - R * 1.1 * f, 0, cy + R * 1.1 * f); metal.addColorStop(0, '#d9e2ec'); metal.addColorStop(.45, '#7f91a6'); metal.addColorStop(1, '#3a4b61');
  // The body behind the face is as deep as the rotor is wide.
  const deep = S.L * .2; x.fillStyle = '#4a5f79'; for (let i = 8; i > 0; i -= 1) { x.save(); x.translate(deep * f * i / 8, -deep * .55 * f * i / 8); shape(15); x.fill(); x.restore(); }
  // Cooled exhaust gas: a pipe from the exhaust port back to the intake.
  if (S.EGR) { const at = (t) => { const p = housing(t, R, e), d = Math.hypot(...p); return [p[0] * (1 + 17 / d), p[1] * (1 + 17 / d)]; }, p = at(3.95), q = at(5.47), low = -(R + 20); for (const [c, wide] of [['#0d1c30', 13], ['#7fd6c2', 8]]) { x.beginPath(); x.moveTo(X(p), Y(p)); x.bezierCurveTo(X([p[0] * .8, 0]), Y([0, low]), X([q[0] * .8, 0]), Y([0, low]), X(q), Y(q)); x.lineWidth = wide * f; x.lineCap = 'round'; x.strokeStyle = c; x.stroke(); } }
  shape(15); x.fillStyle = metal; x.fill();
  x.fillStyle = 'rgb(8 18 32 / .55)'; for (let i = 0; i < 12; i += 1) { const t = TAU * (i + .5) / 12, p = housing(t, R, e), d = Math.hypot(...p), q = [p[0] * (1 + 8 / d), p[1] * (1 + 8 / d)]; x.beginPath(); x.arc(X(q), Y(q), 3.2 * f, 0, TAU); x.fill(); }
  shape(0); x.fillStyle = '#0a1626'; x.fill();
  // Ports on the lower side: exhaust, then intake, in the order the rotor passes them.
  for (const [t, c] of [[3.95, '#93a2b5'], [5.47, '#5fc6e8']]) { const p = housing(t, R, e), d = Math.hypot(...p), o = (k) => [p[0] * (1 + k / d), p[1] * (1 + k / d)]; x.beginPath(); x.moveTo(X(o(1)), Y(o(1))); x.lineTo(X(o(20)), Y(o(20))); x.lineWidth = (S.MIL && t > 5 ? 26 : 15) * f; x.lineCap = 'butt'; x.strokeStyle = c; x.stroke(); }
  // Direct injection: a nozzle in the housing where the squeeze starts.
  if (S.DI) { const p = housing(.55, R, e), d = Math.hypot(...p), o = (k) => [p[0] * (1 + k / d), p[1] * (1 + k / d)]; for (const [k, m, wide, c] of [[-2, 30, 7, '#7fd6c2'], [14, 32, 15, '#dff6f0']]) { x.beginPath(); x.moveTo(X(o(k)), Y(o(k))); x.lineTo(X(o(m)), Y(o(m))); x.lineWidth = wide * f; x.lineCap = 'butt'; x.strokeStyle = c; x.stroke(); } }
  const tips = [0, 1, 2].map((k) => apex(a, k, R, e));
  for (let k = 0; k < 3; k += 1) {
    const [name, strong] = job(a + TAU * k), c = COLOURS[name], from = a / 3 + TAU * k / 3;
    x.beginPath(); for (let i = 0; i <= 40; i += 1) { const p = housing(from + TAU / 3 * i / 40, R, e); x[i ? 'lineTo' : 'moveTo'](X(p), Y(p)); } x.closePath();
    x.fillStyle = `rgb(${c.join(' ')} / ${.25 + strong * .75})`; x.fill();
  }
  // The rotor's sides bulge by what the chosen compression leaves room for.
  const chord = R * Math.sqrt(3), bulge = Math.max(0, 1.5 * g.flank / chord), mid = [e * Math.cos(a), e * Math.sin(a)];
  x.beginPath(); tips.forEach((p, k) => { const q = tips[(k + 1) % 3], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d = Math.hypot(m[0] - mid[0], m[1] - mid[1]), c = [m[0] + (m[0] - mid[0]) / d * bulge * 2, m[1] + (m[1] - mid[1]) / d * bulge * 2]; if (!k) x.moveTo(X(p), Y(p)); x.quadraticCurveTo(X(c), Y(c), X(q), Y(q)); }); x.closePath();
  const face = x.createLinearGradient(X(mid) - R * f * .6, Y(mid) - R * f * .8, X(mid) + R * f * .5, Y(mid) + R * f * .8); face.addColorStop(0, '#f4f7fa'); face.addColorStop(.5, '#aebccb'); face.addColorStop(1, '#66788e');
  x.fillStyle = face; x.fill();
  tips.forEach((p) => { const d = Math.hypot(p[0] - mid[0], p[1] - mid[1]), q = [p[0] + (mid[0] - p[0]) / d * 7, p[1] + (mid[1] - p[1]) / d * 7]; x.beginPath(); x.moveTo(X(p), Y(p)); x.lineTo(X(q), Y(q)); x.lineWidth = 3.4 * f; x.lineCap = 'round'; x.strokeStyle = S.CER ? '#ffffff' : '#22344a'; x.stroke(); });
  // Gear: the rotor's ring rolls round the fixed one. Three teeth to two, so the rotor turns once for three turns of the shaft.
  const disc = (c, r, fill) => { x.beginPath(); x.arc(X(c), Y(c), r * f, 0, TAU); x.fillStyle = fill; x.fill(); };
  const teeth = (c, r, n, turn, fill) => { x.beginPath(); for (let i = 0; i <= n * 4; i += 1) { const t = turn + TAU * i / (n * 4), q = r + (i % 4 < 2 ? 1.3 : -1.3); x[i ? 'lineTo' : 'moveTo'](X(c) + Math.cos(t) * q * f, Y(c) - Math.sin(t) * q * f); } x.closePath(); x.fillStyle = fill; x.fill(); };
  teeth(mid, 3 * e, 36, a / 3, '#1d2f45'); teeth([0, 0], 2 * e, 24, 0, '#8799ad'); disc([0, 0], 2 * e - 5, '#16263a');
  disc([0, 0], e * 1.1, '#e3eaf1'); disc([mid[0] * .55, mid[1] * .55], 2.6, '#16263a');
  // Two plugs at the top. They light while a chamber beside them burns.
  const lit = Math.max(...[0, 1, 2].map((k) => { const [n, s] = job(a + TAU * k); return n === 'burn' ? Math.max(0, (s - .8) * 5) : 0; }));
  for (const t of [1.42, 1.72]) { const p = housing(t, R, e); x.beginPath(); x.moveTo(X(p), Y([0, p[1] + 1])); x.lineTo(X(p), Y([0, p[1] + 25])); x.lineWidth = 5 * f; x.strokeStyle = '#f4f7fa'; x.lineCap = 'round'; x.stroke(); if (lit) { x.beginPath(); x.arc(X(p), Y([0, p[1] - 1]), (2 + lit * 4) * f, 0, TAU); x.fillStyle = `rgb(255 240 200 / ${lit})`; x.fill(); } }
}
let turn = 2.3, last = 0, running = !still.matches, seen = true, frame = 0;
function spin(t) {
  frame = 0;
  if (!running || !seen || document.hidden) { last = 0; return; }
  if (last) turn = (turn + Math.min(50, t - last) / 1000 * (1.6 + S.speed / 1500)) % (6 * Math.PI);
  last = t; rotor(turn); frame = requestAnimationFrame(spin);
}
const go = () => { if (!frame) frame = requestAnimationFrame(spin); };
const name = () => { document.querySelector('.stage').classList.toggle('held', !running); $('hold').textContent = running ? 'Pause' : 'Play'; $('hold').setAttribute('aria-pressed', String(!running)); };
$('hold').addEventListener('click', () => { running = !running; name(); go(); });
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); }).observe($('rotor'));
document.addEventListener('visibilitychange', go);

// ---------- the car: where the power goes ----------
function car() {
  $('added').hidden = !(S.DI || S.EGR);
  // The battery pack grows with its size, one lit cell for each part of its charge.
  const gen = S.view === 'gen', wide = 54 + S.battery * 4.4, left = 478 - wide, count = Math.round(wide / 15), each = (wide - 14) / count;
  document.querySelector('.sim').dataset.view = S.view;
  $('cell').setAttribute('x', left); $('cell').setAttribute('width', wide); $('cell-name').setAttribute('x', left + wide / 2);
  $('cells').innerHTML = Array.from({ length: count }, (_, i) => `<rect x="${left + 7 + i * each + 1.5}" y="203" width="${each - 3}" height="28" rx="3" class="${i >= count * .4 ? 'lit' : 'dim'}"/>`).join('');
  $('feed').setAttribute('d', `M${left} 217C${left - 14} 217 326 192 316 190`);
  $('mini1').style.display = S.rotors === 1 ? '' : 'none'; $('mini2').style.display = $('mini3').style.display = S.rotors === 2 ? '' : 'none';
  const text = gen ? `The engine charges the ${S.battery} kWh battery. An electric motor turns the wheels.` : 'The engine turns the wheels through a gearbox. There is no battery to help.';
  if ($('car-say').textContent !== text) $('car-say').textContent = text;
  $('car').setAttribute('aria-label', gen ? 'A car with an engine, a battery and an electric motor' : 'A car with an engine joined to its wheels');
}
document.querySelectorAll('[name=view]').forEach((r) => r.addEventListener('change', () => { S.view = r.value; car(); }));

// ---------- controls ----------
function show() {
  for (const k of dials) { const el = $(k); el.value = S[k]; el.style.setProperty('--at', `${(S[k] - el.min) / (el.max - el.min) * 100}%`); $(`${k}-out`).textContent = say[k](S[k]); el.setAttribute('aria-valuetext', say[k](S[k])); }
  for (const k of ticks) $(k).checked = S[k];
  for (const k of ['trip', 'rotors']) document.querySelector(`[name=${k}][value="${S[k]}"]`).checked = true;
  $('trip-note').textContent = trips[S.trip]; live = geometry(S); document.querySelector(`[name=view][value=${S.view}]`).checked = true; car();
}
function mark(which) { document.querySelectorAll('[data-setup]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setup === which))); if ($('setup-note').textContent !== notes[which || 'own']) $('setup-note').textContent = notes[which || 'own']; }
let due = 0;
const later = () => { cancelAnimationFrame(due); due = requestAnimationFrame(() => { work(); if (!running) rotor(turn); }); };
function load(which) { Object.assign(S, SETUPS[which], { view: which === 'stock' ? 'drive' : 'gen' }); best(); show(); mark(which); work(true); rotor(turn); }
for (const k of dials) $(k).addEventListener('input', (e) => { S[k] = +e.target.value; mark(); show(); later(); });
for (const k of ticks) $(k).addEventListener('change', (e) => { S[k] = e.target.checked; mark(); show(); later(); });
document.querySelectorAll('[name=rotors]').forEach((r) => r.addEventListener('change', () => { S.rotors = +r.value; mark(); show(); later(); }));
// A new trip needs a new best speed, so the comparison stays fair.
document.querySelectorAll('[name=trip]').forEach((r) => r.addEventListener('change', () => { S.trip = r.value; best(); mark(); show(); work(true); }));
document.querySelectorAll('[data-setup]').forEach((b) => b.addEventListener('click', () => load(b.dataset.setup)));
$('auto').addEventListener('click', () => { best(); mark(); show(); work(true); });

// ---------- the check against real engines ----------
const rx8 = engine(RX8, 2), c8 = geometry({ K: 120 / 17.5, R: 120, L: 76, CR: 11.9 });
const proof = [
  ['13B rotor, size of one chamber', 654, geometry(RX8).swept / 1000, 'cc', 0], ['8C rotor, size of one chamber', 830, c8.swept / 1000, 'cc', 0],
  ['RX-8 engine at its best, petrol per kWh', 257, rx8.bsfc(2000, 6), 'g', 0], ['RX-8 engine at light load', 390, rx8.bsfc(2000, 2), 'g', 0],
  ['RX-8 in town, 100 km', 15.6, driveDirect(rx8, CYCLES.city).litres, 'L', 1], ['RX-8 on open road, 100 km', 8.7, driveDirect(rx8, CYCLES.open, { ...SPORT, cold: 0 }).litres, 'L', 1], ['RX-8 combined, 100 km', 11.2, driveDirect(rx8, CYCLES.mixed).litres, 'L', 1],
];
$('proof').innerHTML = proof.map(([what, real, model, unit, dp]) => { const gap = Math.round((model / real - 1) * 100); return `<tr><th scope="row">${what}</th><td>${real.toFixed(dp)} ${unit}</td><td>${model.toFixed(dp)} ${unit}</td><td>${gap > 0 ? '+' : gap < 0 ? '−' : ''}${Math.abs(gap)}%</td></tr>`; }).join('');

name(); load('stock'); go();
new ResizeObserver(() => { charts(); rotor(turn); }).observe(document.querySelector('.sim'));
new MutationObserver(() => charts()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
document.fonts?.ready.then(charts);
