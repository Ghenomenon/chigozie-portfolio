import { CYCLES, RX8, SETUPS, SPORT, bestPoint, driveDirect, driveHybrid, engine, geometry } from './model.js?v=2';
import { drawTrip, drawMap, readMap, readTrip } from './charts.js?v=2';
import { drawEngine } from './rotor.js?v=2';

const $ = (id) => document.getElementById(id);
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
  return { x, w: box.width, h: box.height, dpr };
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
// A lit 3D engine once it has loaded. Until then, or on a phone that cannot run it, the flat drawing.
let solid = null, built = 0, sway = 0, sharp = 2, slow = 0;
function rotor(a) {
  if (!solid) { drawEngine(ready($('rotor')), S, live, a); return; }
  const box = $('rotor3d').getBoundingClientRect(), now = performance.now();
  if (now - built > 80) { solid.set({ ...S }, live); built = now; }
  if (running) solid.look(sway + Math.sin(now / 2600) * .07, Math.sin(now / 3400) * .025);
  solid.draw(a, box.width, box.height, Math.min(sharp, devicePixelRatio || 1));
  label(solid.marks(box.width, box.height), box.width, box.height);
}
// Name tags for the upgrades that are fitted. Each has a fixed home, and a line to the part as it moves.
const homes = { CER: [.03, .13, 0], DI: [.97, .1, 1], MIL: [.97, .93, 1], EGR: [.03, .93, 0] };
function label(at, w, h) {
  for (const k of ticks) {
    const p = at[k], tag = $(`tag-${k}`), line = $(`line-${k}`); tag.hidden = !p; line.style.display = p ? '' : 'none'; if (!p) continue;
    const [x, y, right] = homes[k], tx = x * w, ty = y * h; tag.style.transform = `translate(${tx}px, ${ty}px) translate(${right ? '-100%' : '0'}, -50%)`;
    const side = Math.abs(p[1] - ty) < 34, wide = tag.offsetWidth * (side ? 1 : .5), from = right ? tx - wide : tx + wide, top = side ? ty : ty + (p[1] > ty ? 11 : -11);
    line.setAttribute('d', `M${from.toFixed(1)} ${top.toFixed(1)}L${p[0].toFixed(1)} ${p[1].toFixed(1)}`);
  }
}
// The engine inside the car is a still of the one above, so it carries the same rotors and upgrades.
let shot = '', soon = 0;
function fit() {
  if (!solid) return;
  const key = JSON.stringify([S.R, S.L, S.K, S.CR, S.DI, S.EGR, S.MIL, S.CER, S.rotors, S.concept]); if (key === shot) return;
  clearTimeout(soon); soon = setTimeout(() => {
    if (!solid) return; shot = key; solid.set({ ...S }, live); built = performance.now();
    const url = solid.still(S.rotors > 1 ? 2.1 : 3.6, 480, 440); document.querySelectorAll('.car-engine').forEach((i) => i.setAttribute('href', url)); rotor(turn);
  }, 120);
}
// A phone that cannot keep up gets a softer picture first, then the flat drawing.
function pace(ms) {
  slow = solid && ms > 55 ? slow + 1 : Math.max(0, slow - 1); if (slow < 45) return;
  slow = 0; if (sharp > 1) sharp = 1; else { solid = null; document.querySelector('.stage').classList.remove('deep'); }
}
async function deepen() {
  try {
    const kit = await import('./engine3d.js?v=2'), c = $('rotor3d'); solid = kit.mount(c); solid.set({ ...S }, live); rotor(turn); fit();
    document.querySelector('.stage').classList.add('deep');
    c.addEventListener('webglcontextlost', () => { solid = null; document.querySelector('.stage').classList.remove('deep'); rotor(turn); });
    let from = null; c.addEventListener('pointerdown', (e) => { from = [e.clientX, sway]; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => { if (!from) return; sway = Math.max(-.7, Math.min(1.05, from[1] + (e.clientX - from[0]) / 160)); solid.look(sway, 0); if (!running) rotor(turn); });
    for (const end of ['pointerup', 'pointercancel']) c.addEventListener(end, () => { from = null; });
  } catch { solid = null; }
}
let turn = 2.3, last = 0, running = !still.matches, seen = true, frame = 0;
function spin(t) {
  frame = 0;
  if (!running || !seen || document.hidden) { last = 0; return; }
  if (last) pace(t - last);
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
  for (const k of ticks) document.querySelector(`[data-part=${k}]`).setAttribute('aria-pressed', String(S[k]));
  fit();
  // The pack gains modules as the battery grows.
  const gen = S.view === 'gen', count = 3 + Math.round(S.battery * .35), each = 34, left = 884 - count * each;
  document.querySelector('.sim').dataset.view = S.view;
  if ($('cells').childElementCount !== count) $('cells').innerHTML = Array.from({ length: count }, (_, i) => `<image href="img/module.webp" x="${left + i * each}" y="300" width="36" height="62.5"/>`).join('');
  $('cell-name').setAttribute('x', left + count * each / 2);
  for (const id of ['lead', 'feed']) $(id).setAttribute('d', `M${left + 6} 334C${left - 26} 334 570 296 540 292`);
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
const later = () => { cancelAnimationFrame(due); due = requestAnimationFrame(() => { work(); if (!running) { rotor(turn); setTimeout(() => rotor(turn), 100); } }); };
function load(which) { Object.assign(S, SETUPS[which], { view: which === 'stock' ? 'drive' : 'gen', concept: which !== 'stock' }); best(); show(); mark(which); work(true); rotor(turn); }
for (const k of dials) $(k).addEventListener('input', (e) => { S[k] = +e.target.value; mark(); show(); later(); });
for (const k of ticks) $(k).addEventListener('change', (e) => { S[k] = e.target.checked; if (S[k]) S.concept = true; mark(); show(); later(); });
document.querySelectorAll('[data-part]').forEach((b) => b.addEventListener('click', () => $(b.dataset.part).click()));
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
(window.requestIdleCallback || ((f) => setTimeout(f, 200)))(deepen);
new ResizeObserver(() => { charts(); rotor(turn); }).observe(document.querySelector('.sim'));
new MutationObserver(() => charts()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
document.fonts?.ready.then(charts);
