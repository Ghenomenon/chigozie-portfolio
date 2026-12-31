// Draws the engine. Sizes are in millimetres with y pointing up, so the drawing follows the same geometry as the model.
// The fixed parts and the rotor are each painted once in detail, then the rotor's picture is turned and moved every frame.
import { apex, housing } from './model.js?v=2';

const TAU = Math.PI * 2, BOX = 440;
const COLOURS = { in: [95, 198, 232], squeeze: [242, 184, 75], burn: [255, 79, 163], out: [147, 162, 181] };
const PORTS = { out: 3.95, in: 5.47 }, NOZZLE = .27;
// Two finishes: a cast engine with twin plugs, and a machined concept with one igniter.
const CAST = { block: ['#e3e9f0', '#93a3b5', '#4a5b70'], rim: '#f7fafc', side: '#4a5f79', liner: '#dfe7ef', cool: '#31475f', bolt: ['#5b6d82', '#223349'], rotor: ['#fdfefe', '#c3ced9', '#8496aa'], ring: '#6f8196', plugs: [1.42, 1.72] };
const MILLED = { block: ['#5d738c', '#31445a', '#16233a'], rim: '#b9cde0', side: '#22344b', liner: '#ffffff', cool: '#6fdcc6', bolt: ['#f4f8fb', '#8fa3b8'], rotor: ['#ffffff', '#d3dee8', '#93a7bc'], ring: '#3fb89f', plugs: [Math.PI / 2] };

// A chamber is smallest at 90 degrees, where the plugs fire. Each of its four jobs then takes 270 degrees of shaft turn.
function job(a) {
  const t = (((a - Math.PI / 2) % (6 * Math.PI)) + 6 * Math.PI) % (6 * Math.PI) / (1.5 * Math.PI);
  return t < 1 ? ['burn', 1 - t * .5] : t < 2 ? ['out', .55 - (t - 1) * .2] : t < 3 ? ['in', .4 + (t - 2) * .25] : ['squeeze', .45 + (t - 3) * .5];
}
const store = new Map();
function picture(key, scale, paint) {
  if (!store.has(key)) {
    if (store.size > 6) store.clear();
    const c = document.createElement('canvas'); c.width = c.height = Math.ceil(BOX * scale);
    const g = c.getContext('2d'); g.setTransform(scale, 0, 0, -scale, c.width / 2, c.height / 2); paint(g); store.set(key, c);
  }
  return store.get(key);
}
const dot = (g, x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill(); };
const ringed = (g, x, y, r, wide, colour) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.lineWidth = wide; g.strokeStyle = colour; g.stroke(); };
const down = (g, top, low, stops) => { const f = g.createLinearGradient(0, top, 0, low); stops.forEach((c, i) => f.addColorStop(i / (stops.length - 1), c)); return f; };
function bolt(g, x, y, r, [light, dark]) {
  dot(g, x, y - r * .14, r * 1.3, 'rgb(4 10 20 / .5)'); dot(g, x, y, r, down(g, y + r, y - r, [light, dark]));
  g.beginPath(); for (let i = 0; i < 6; i += 1) g[i ? 'lineTo' : 'moveTo'](x + Math.cos(i * TAU / 6) * r * .52, y + Math.sin(i * TAU / 6) * r * .52); g.closePath(); g.fillStyle = '#0b1727'; g.fill();
}
function gear(g, r, n, high, turn = 0) {
  g.beginPath();
  for (let i = 0; i < n; i += 1) for (const [at, out] of [[-.32, -1], [-.16, 1], [.16, 1], [.32, -1]]) { const t = turn + TAU * (i + at) / n, q = r + out * high; g[i || at > -.3 ? 'lineTo' : 'moveTo'](Math.cos(t) * q, Math.sin(t) * q); }
  g.closePath();
}

// ---------- the housing ----------
function wall(R, e, t, grow) {
  const p = housing(t, R, e), dx = -(R * Math.sin(t) + 3 * e * Math.sin(3 * t)), dy = R * Math.cos(t) + 3 * e * Math.cos(3 * t), n = Math.hypot(dx, dy);
  return [p[0] + dy / n * grow, p[1] - dx / n * grow, Math.atan2(-dx, dy)];
}
function round(g, R, e, grow) { g.beginPath(); for (let i = 0; i < 240; i += 1) { const [x, y] = wall(R, e, TAU * i / 240, grow); g[i ? 'lineTo' : 'moveTo'](x, y); } g.closePath(); }
// Paints a part that stands on the wall at angle t. Inside, x runs outwards and y along the wall.
function on(g, R, e, t, grow, paint) { const [x, y, turn] = wall(R, e, t, grow); g.save(); g.translate(x, y); g.rotate(turn); paint(); g.restore(); }
function paintHousing(g, S, e, look) {
  const { R, L } = S, thick = 24, ears = [.62, Math.PI - .62, Math.PI + .62, TAU - .62], high = R - e + 32;
  const solid = (fill, edge) => { round(g, R, e, thick); const all = () => { if (edge) { g.lineWidth = 3; g.strokeStyle = edge; g.stroke(); } else { g.fillStyle = fill; g.fill(); } }; all(); ears.forEach((t) => { const [x, y] = wall(R, e, t, thick - 1); g.beginPath(); g.arc(x, y, 13, 0, TAU); all(); }); };
  for (let i = 10; i > 0; i -= 1) { g.save(); g.translate(L * .02 * i, L * .011 * i); solid(look.side); g.restore(); }
  // Cooled exhaust gas: a pipe from the exhaust port, through a finned cooler, back to the intake.
  if (S.EGR) {
    const p = wall(R, e, PORTS.out, 26), q = wall(R, e, PORTS.in, 26), low = -(R - e + 46);
    for (const [c, wide] of [['#06101d', 14], ['#3a9c88', 10], ['#a8f0df', 3]]) { g.beginPath(); g.moveTo(p[0], p[1]); g.bezierCurveTo(p[0] * 1.02, low, p[0] * .8, low, -24, low); g.lineTo(24, low); g.bezierCurveTo(q[0] * .8, low, q[0] * 1.02, low, q[0], q[1]); g.lineWidth = wide; g.lineCap = 'round'; g.strokeStyle = c; g.stroke(); }
    for (let i = -5; i <= 5; i += 1) { g.fillStyle = down(g, low + 11, low - 11, ['#dffaf3', '#2f7f6f']); g.fillRect(i * 5.6 - 1.7, low - 10, 3.4, 20); }
  }
  solid('', look.rim); solid(down(g, high, -high, look.block));
  round(g, R, e, thick - 4); g.lineWidth = 1; g.strokeStyle = 'rgb(255 255 255 / .28)'; g.stroke();
  // Coolant channels and bolts take turns round the wall, and leave room for the ports, plugs and nozzle.
  const busy = [PORTS.out, PORTS.in, Math.PI / 2, ...(S.DI ? [NOZZLE] : [])], free = (t) => busy.every((b) => Math.abs(Math.atan2(Math.sin(t - b), Math.cos(t - b))) > .24);
  for (let n = 0; n < 28; n += 1) {
    const i = n % 14, half = (i + .5) * Math.PI / 14 - Math.PI / 2, t = n < 14 ? half : Math.PI - half; if (!free(t)) continue;
    if (i % 4 === 1) { const [x, y] = wall(R, e, t, 13); bolt(g, x, y, 4.4, look.bolt); continue; }
    for (const [c, wide] of [['rgb(3 9 18 / .75)', 8.5], [look.cool, 5]]) { g.beginPath(); for (let j = 0; j <= 6; j += 1) { const [x, y] = wall(R, e, t + (j / 6 - .5) * .13, 13); g[j ? 'lineTo' : 'moveTo'](x, y); } g.lineWidth = wide; g.lineCap = 'round'; g.strokeStyle = c; g.stroke(); }
  }
  ears.forEach((t) => { const [x, y] = wall(R, e, t, thick + 1); bolt(g, x, y, 6, look.bolt); });
  round(g, R, e, 5); g.fillStyle = 'rgb(3 9 18 / .6)'; g.fill(); round(g, R, e, 3.6); g.fillStyle = look.liner; g.fill();
  round(g, R, e, 0); const bay = g.createRadialGradient(0, 0, 10, 0, 0, R + e); bay.addColorStop(0, '#14233a'); bay.addColorStop(1, '#060d18'); g.fillStyle = bay; g.fill();
  // Ports: a flange with two bolts, and a channel through the wall.
  for (const [name, t] of Object.entries(PORTS)) on(g, R, e, t, 0, () => {
    const wide = name === 'in' && S.MIL ? 26 : 17, c = COLOURS[name].join(' ');
    g.fillStyle = look.rim; g.beginPath(); g.roundRect(20, -wide / 2 - 11, 9, wide + 22, 3); g.fill(); g.fillStyle = look.block[1]; g.fillRect(22, -wide / 2 - 10, 5, wide + 20);
    g.fillStyle = 'rgb(3 9 18 / .8)'; g.fillRect(-.5, -wide / 2 - 1.5, 30, wide + 3); const flow = g.createLinearGradient(0, 0, 30, 0); flow.addColorStop(0, `rgb(${c} / .65)`); flow.addColorStop(1, `rgb(${c})`); g.fillStyle = flow; g.fillRect(-.5, -wide / 2, 30, wide);
    dot(g, 24.5, wide / 2 + 6, 2.4, '#0b1727'); dot(g, 24.5, -wide / 2 - 6, 2.4, '#0b1727');
  });
  const stack = (parts) => parts.forEach(([from, to, wide, c, r = 1]) => { const f = g.createLinearGradient(0, wide / 2, 0, -wide / 2); f.addColorStop(0, c[0]); f.addColorStop(1, c[1]); g.fillStyle = f; g.beginPath(); g.roundRect(from, -wide / 2, to - from, wide, r); g.fill(); });
  const steel = ['#f8fbfd', '#8295aa'], pale = ['#ffffff', '#cfdae5'], teal = ['#a8f0df', '#35937f'], dark = ['#31455c', '#0f1c2d'];
  look.plugs.forEach((t) => on(g, R, e, t, 0, () => stack(look === MILLED ? [[1, 10, 9, steel], [8, 28, 15, dark, 2], [24, 33, 19, steel, 2], [33, 45, 13, teal, 3], [45, 50, 7, dark, 2]] : [[1, 22, 6, steel], [22, 29, 11, steel, 1.5], [29, 43, 6.5, pale, 2], [43, 47, 4, steel]])));
  if (S.DI) on(g, R, e, NOZZLE, 0, () => stack([[1, 12, 5, steel], [10, 28, 11, dark, 2], [27, 42, 16, teal, 3], [42, 47, 10, steel, 1], [47, 53, 6, dark, 2]]));
}

// ---------- the rotor ----------
function flank(g, R, bulge, scale = 1) {
  g.beginPath();
  for (let k = 0; k < 3; k += 1) { const at = (t, r) => [Math.cos(t) * r * scale, Math.sin(t) * r * scale], p = at(TAU * k / 3, R), c = at(TAU * (k + .5) / 3, R / 2 + bulge * 2), q = at(TAU * (k + 1) / 3, R); if (!k) g.moveTo(...p); g.quadraticCurveTo(...c, ...q); }
  g.closePath();
}
function paintRotor(g, S, e, bulge, look) {
  const { R } = S, milled = look === MILLED, bore = 3 * e;
  flank(g, R, bulge); const f = g.createRadialGradient(0, 0, bore, 0, 0, R); look.rotor.forEach((c, i) => f.addColorStop(i / 2, c)); g.fillStyle = f; g.fill();
  // Fine machining: a sheen that turns with the rotor, and hairline tool marks.
  g.save(); flank(g, R, bulge); g.clip();
  if (g.createConicGradient) { const c = g.createConicGradient(.4, 0, 0); for (let i = 0; i <= 12; i += 1) c.addColorStop(i / 12, i % 2 ? 'rgb(255 255 255 / .34)' : 'rgb(40 62 88 / .2)'); g.fillStyle = c; g.fillRect(-R, -R, 2 * R, 2 * R); }
  if (milled) for (let r = bore + 14; r < R; r += 2.6) ringed(g, 0, 0, r, .35, 'rgb(30 50 74 / .3)');
  g.restore();
  flank(g, R, bulge, .985); g.lineWidth = 1.4; g.strokeStyle = 'rgb(255 255 255 / .9)'; g.stroke(); flank(g, R, bulge); g.lineWidth = 1; g.strokeStyle = 'rgb(12 26 44 / .7)'; g.stroke();
  // Side seals sit in a groove just inside the edge.
  flank(g, R, bulge, .925); g.lineWidth = 2; g.strokeStyle = 'rgb(16 32 52 / .75)'; g.stroke(); flank(g, R, bulge, .912); g.lineWidth = .8; g.strokeStyle = '#fff'; g.stroke();
  for (let k = 0; k < 3; k += 1) {
    g.save(); g.rotate(TAU * k / 3);
    const from = bore + 17, to = R - 27;
    if (to - from > 9) {
      // The milled rotor has two pockets each side of a rib, to save weight. The cast one has a plain hollow.
      const pocket = (side) => { g.beginPath(); g.moveTo(from + 3, side * 5); g.lineTo(to, side * 4.4); g.lineTo(from + 1, side * Math.min(30, (to - from) * .75 + 6)); g.closePath(); };
      if (milled) for (const side of [-1, 1]) { pocket(side); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgb(255 255 255 / .9)'; g.stroke(); g.lineWidth = 4; const p = g.createLinearGradient(from, 0, to, 0); p.addColorStop(0, '#22364e'); p.addColorStop(1, '#5a718a'); g.strokeStyle = g.fillStyle = p; g.stroke(); g.fill(); }
      else { const m = (from + to) / 2; g.beginPath(); g.ellipse(m, 0, (to - from) / 2, 10, 0, 0, TAU); g.fillStyle = 'rgb(58 78 102 / .55)'; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgb(255 255 255 / .8)'; g.stroke(); }
    }
    dot(g, R - 13, 0, 5.6, '#20344c'); dot(g, R - 13, 0, 4.4, down(g, 5, -5, ['#ffffff', '#91a4b9']));
    g.fillStyle = '#122439'; g.fillRect(R - 13, -2.5, 13, 5); g.fillStyle = S.CER ? '#ffffff' : '#8c9db1'; g.fillRect(R - 12, -1.5, 12.6, 3);
    g.restore();
  }
  ringed(g, 0, 0, bore + 10.5, 2.4, look.ring); ringed(g, 0, 0, bore + 7, .9, 'rgb(16 32 52 / .7)'); ringed(g, 0, 0, bore + 13.5, .7, 'rgb(16 32 52 / .5)');
  dot(g, 0, 0, bore + 5, down(g, bore, -bore, ['#8a9db2', '#3d5169'])); g.globalCompositeOperation = 'destination-out'; gear(g, bore, 36, -e * .13); g.fill(); g.globalCompositeOperation = 'source-over'; gear(g, bore, 36, -e * .13); g.lineWidth = .9; g.strokeStyle = '#e6eef5'; g.stroke();
}
function paintShaft(g, e, look) {
  gear(g, 2 * e, 24, e * .13, TAU / 48); g.fillStyle = down(g, 2 * e, -2 * e, ['#f3f7fb', '#8194aa']); g.fill(); g.lineWidth = .8; g.strokeStyle = '#1b2d44'; g.stroke();
  dot(g, 0, 0, 2 * e - 4.5, '#1a2c44'); for (let i = 0; i < 6; i += 1) dot(g, Math.cos(TAU * i / 6) * 1.55 * e, Math.sin(TAU * i / 6) * 1.55 * e, e * .1, look.ring);
}
function paintNut(g, e, look) {
  dot(g, 0, 0, e * 1.2, down(g, e, -e, ['#ffffff', '#7d91a7'])); ringed(g, 0, 0, e * 1.02, .8, 'rgb(20 38 60 / .55)');
  g.beginPath(); for (let i = 0; i < 6; i += 1) g[i ? 'lineTo' : 'moveTo'](Math.cos(i * TAU / 6) * e * .74, Math.sin(i * TAU / 6) * e * .74); g.closePath(); g.fillStyle = '#20354e'; g.fill(); dot(g, 0, 0, e * .4, '#dce6ef'); dot(g, e * .96, 0, e * .11, look.ring);
}

// ---------- each frame ----------
function one(x, cx, cy, f, dpr, a, S, g) {
  const { R } = S, e = R / S.K, look = S.concept ? MILLED : CAST, scale = f * dpr, bulge = Math.max(0, 1.5 * g.flank / (R * Math.sqrt(3)));
  const key = [R, S.K, scale.toFixed(3), S.concept].join(), put = (c) => x.drawImage(c, -BOX / 2, -BOX / 2, BOX, BOX), upright = (paint) => { x.save(); x.scale(1, -1); paint(); x.restore(); };
  x.save(); x.translate(cx, cy); x.scale(f, -f);
  upright(() => put(picture(`h${key},${S.L},${S.DI},${S.EGR},${S.MIL}`, scale, (c) => paintHousing(c, S, e, look))));
  const mid = [e * Math.cos(a), e * Math.sin(a)]; let lit = 0;
  for (let k = 0; k < 3; k += 1) {
    const [name, strong] = job(a + TAU * k), c = COLOURS[name].join(' '), from = a / 3 + TAU * k / 3, at = from + Math.PI / 3, out = housing(at, R, e);
    x.beginPath(); for (let i = 0; i <= 40; i += 1) x[i ? 'lineTo' : 'moveTo'](...housing(from + TAU / 3 * i / 40, R, e)); x.closePath();
    const fill = x.createRadialGradient(...mid, R * .45, ...mid, Math.hypot(out[0] - mid[0], out[1] - mid[1]) + 4); fill.addColorStop(0, `rgb(${c} / ${strong * .55})`); fill.addColorStop(1, `rgb(${c} / ${.2 + strong * .8})`); x.fillStyle = fill; x.fill();
    if (name === 'burn' && strong > .62) { lit = (strong - .62) / .38; const y = R - e, glow = x.createRadialGradient(0, y, 0, 0, y, 25 + 75 * (1 - lit)); glow.addColorStop(0, `rgb(255 246 214 / ${lit})`); glow.addColorStop(.4, `rgb(255 190 120 / ${lit * .7})`); glow.addColorStop(1, 'rgb(255 79 163 / 0)'); x.fillStyle = glow; x.fill(); }
  }
  // Behind the rotor's bore: the round lobe that carries it.
  dot(x, ...mid, 3 * e + 3, '#0b1626'); dot(x, ...mid, 2.7 * e, '#2c4058'); ringed(x, ...mid, 2.45 * e, .8, 'rgb(200 216 232 / .35)');
  x.save(); x.translate(...mid); x.rotate(a / 3); flank(x, R, bulge); x.lineWidth = 6; x.strokeStyle = 'rgb(2 7 15 / .4)'; x.stroke();
  upright(() => put(picture(`r${key},${S.CR},${S.CER}`, scale, (c) => paintRotor(c, S, e, bulge, look))));
  // Light stays above while the rotor turns under it.
  flank(x, R, bulge); x.rotate(-a / 3); const light = x.createLinearGradient(-R * .5, R * .8, R * .5, -R * .8); light.addColorStop(0, 'rgb(255 255 255 / .2)'); light.addColorStop(.5, 'rgb(255 255 255 / 0)'); light.addColorStop(1, 'rgb(6 16 32 / .42)'); x.fillStyle = light; x.fill(); x.restore();
  upright(() => put(picture(`s${key}`, scale, (c) => paintShaft(c, e, look))));
  x.save(); x.rotate(a); upright(() => put(picture(`n${key}`, scale, (c) => paintNut(c, e, look)))); x.restore();
  x.restore();
}
export function drawEngine({ x, w, h, dpr }, S, g, a) {
  const many = S.rotors, f = Math.min(w / (many > 1 ? many * 330 + 14 : 400), h / 356), cy = h * (S.EGR ? .5 : .53);
  if (many > 1) for (const [c, k] of [['#0c1a2d', 17], ['#8fa2b7', 14], ['#e9f0f6', 5]]) { x.fillStyle = c; x.fillRect(w * .25, cy - k * f - (k === 5 ? 4 * f : 0), w * .5, (k === 5 ? 4 : 2 * k) * f); }
  // True to scale, so a bigger rotor looks bigger. Two rotors sit side by side, half a turn of the shaft apart.
  for (let i = 0; i < many; i += 1) one(x, w * (i + .5) / many, cy, f, dpr, a + Math.PI * i, S, g);
}
