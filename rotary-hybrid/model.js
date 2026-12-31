// Rotary range extender model. The geometry is exact. The engine is fitted to measured figures: see FIT, HYBRID.real and test.mjs.
const TAU = Math.PI * 2;

// ---------- geometry ----------
export const housing = (t, R, e) => [R * Math.cos(t) + e * Math.cos(3 * t), R * Math.sin(t) + e * Math.sin(3 * t)];
export const apex = (a, k, R, e) => { const b = a / 3 + TAU * k / 3; return [e * Math.cos(a) + R * Math.cos(b), e * Math.sin(a) + R * Math.sin(b)]; };
// Area between the housing and the straight line joining two apex seals, and the length of housing it covers.
export function chamber(a, R, e, n = 80) {
  const t0 = a / 3;
  let area = 0, arc = 0, prev = housing(t0, R, e);
  const first = prev;
  for (let i = 1; i <= n; i += 1) {
    const p = housing(t0 + TAU / 3 * i / n, R, e);
    area += prev[0] * p[1] - p[0] * prev[1];
    arc += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    prev = p;
  }
  return { area: (area + prev[0] * first[1] - first[0] * prev[1]) / 2, arc };
}
export function geometry({ K, R, L, CR }) {
  const e = R / K;
  const top = chamber(Math.PI / 2, R, e, 160), full = chamber(Math.PI * 2, R, e, 160);   // smallest and largest chamber
  const swept = (full.area - top.area) * L, clearance = swept / (CR - 1);               // mm3
  let around = 0;
  for (let i = 0; i < 720; i += 1) { const t = TAU * i / 720; around += Math.hypot(R * Math.sin(t) + 3 * e * Math.sin(3 * t), R * Math.cos(t) + 3 * e * Math.cos(3 * t)) * TAU / 720; }
  return {
    e, swept, clearance, top: top.area, flank: top.area - clearance / L,
    surface: 2 * L * top.arc / clearance + 2 / L,                                       // surface to volume when the chamber is smallest, 1/mm
    tilt: Math.asin(Math.min(1, 3 / K)),                                                // most a seal leans, in radians
    slide: around / 1000 / 180,                                                         // seal speed in m/s for each rpm of the shaft
  };
}

// ---------- engine ----------
export const RX8 = { K: 7, R: 105, L: 80, CR: 10, DI: false, EGR: false, MIL: false, CER: false };
const REF = geometry(RX8).surface, RX8_SIZE = geometry(RX8).swept * 2e-9;
export const PETROL = { perLitre: 32.0e6, perKg: 43.0e6 };                              // J
// Fitted to dynamometer results for the RX-8 engine (Turner and others, 2021) and its rated torque.
export const FIT = { scale: .95, heat: .17, f0: .7, f1: .15, f2: .024, pump: .37, imep: 12.4, rich: .24 };
export function engine(p, rotors = 1, F = FIT) {
  const g = geometry(p), V = g.swept * 1e-9 * rotors;                                   // m3 for each turn of the shaft
  const full = F.imep * (p.MIL ? .86 : 1);
  const cycle = 1 - (p.CR + (p.MIL ? 2.5 : 0)) ** -.3;
  const pump = F.pump * (p.DI ? .75 : 1) * (p.EGR ? .7 : 1);
  const drag = (n) => (p.CER ? .85 : 1) * (F.f0 + F.f1 * n / 1000 + F.f2 * (n / 1000) ** 2);
  // Extra petrol used to cool the engine when it works hard. Direct injection with cooled exhaust gas removes it.
  const rich = F.rich * (p.DI && p.EGR ? 0 : p.DI || p.EGR ? .5 : 1);
  const gross = (n, load) => {
    const lost = Math.min(.5, F.heat * (g.surface / REF) * Math.sqrt(2500 / Math.max(n, 800)) * (p.EGR ? .95 : 1));
    return cycle * F.scale * (1 - lost) * (p.DI ? 1.02 : 1) * (1 - rich * Math.min(1, Math.max(0, (load - .55) / .45, (n - 4000) / 4500)));
  };
  const work = (bar, n) => bar * 1e5 * V * n / 60000;                                   // kW
  const brake = (n, load) => load * full - pump * (1 - load) - drag(n);                 // bar
  const most = (n) => work(full - drag(n), n);
  // Fuel, as kW of petrol, to make `kw` at the shaft. Null when the engine cannot.
  function fuel(n, kw) {
    const bar = kw * 60000 / (1e5 * V * n), inside = (bar + drag(n) + pump) / (1 + pump / full);
    if (inside > full * 1.0005) return null;
    return { kw: work(inside, n) / gross(n, inside / full), load: inside / full };
  }
  const eta = (n, load) => { const b = brake(n, load); return b <= 0 ? 0 : gross(n, load) * b / (load * full); };
  return { g, V, full, wear: p.CER ? .6 : 1, drag, brake, most, fuel, eta, power: (n, load) => work(brake(n, load), n), bsfc: (n, bar) => { const inside = (bar + drag(n) + pump) / (1 + pump / full); return 3.6e9 / PETROL.perKg / (gross(n, inside / full) * bar / inside); } };
}

// ---------- cars ----------
export const SPORT = { mass: 1450, drag: .65, roll: .012, gears: [3.76, 2.269, 1.645, 1.187, 1, .843], final: 4.444, wheel: 2.03, idle: 800, extra: .7, gearbox: .92, shiftAt: [15, 35, 50, 70, 100], cold: .13 };
const force = (car, v0, v1) => { const a = (v1 - v0) / 3.6, v = (v0 + v1) / 7.2; return (car.mass * 1.03 * a + .6 * car.drag * v * v + (v > .1 ? car.roll * car.mass * 9.81 : 0)) * v / 1000; };   // kW at the wheels

export function driveDirect(eng, cycle, car = SPORT) {
  let used = 0, km = 0, short = 0, need = 0, on = 0, wear = 0, out = 0; const dots = [];
  for (let t = 1; t < cycle.length; t += 1) {
    const v = (cycle[t - 1] + cycle[t]) / 2, wheel = force(car, cycle[t - 1], cycle[t]);
    km += v / 3600;
    let want = Math.max(0, wheel) / car.gearbox + car.extra;
    need += Math.max(0, wheel);
    // Gears change at the speeds the official test sets, and drop one when the engine needs more power.
    let n = car.idle;
    if (v > 8) {
      const turns = v / 3.6 / car.wheel * 60 * car.final;
      let g = car.shiftAt.filter((x) => v > x + .5).length;
      while (g > 0 && eng.most(car.gears[g] * turns) < want * 1.1 && car.gears[g - 1] * turns < 8500) g -= 1;
      n = Math.max(car.idle, car.gears[g] * turns);
    }
    if (wheel < 0 && v > 15) continue;                                                  // no fuel when slowing down
    if (want > eng.most(n)) { short += want - eng.most(n); want = eng.most(n); }
    const f = eng.fuel(n, want);
    used += f.kw; out += want; on += 1;
    wear += eng.g.slide * n * (1 + 4 * Math.tan(eng.g.tilt)) * (.4 + .6 * f.load) * eng.wear;
    dots.push([n, f.load]);
  }
  return { litres: (used * 1000 / PETROL.perLitre + car.cold * eng.V / RX8_SIZE) / km * 100, eta: out / used, on: on / (cycle.length - 1), wear: wear / km, short: short / Math.max(need, 1), km, dots };
}

// `real` lifts hybrid fuel use so that the same model gives the Mazda MX-30 R-EV its official 8.3 L/100 km with an empty battery.
export const HYBRID = { ...SPORT, added: 110, perKwh: 9, motor: .92, motorKw: 125, regen: .65, generator: .9, cell: .96, extra: .5, real: 1.26, lo: .45, hi: .58, perCell: 7 };
export function driveHybrid(eng, cycle, { battery, speed, load }, car = HYBRID) {
  const c = { ...car, mass: car.mass + car.added + car.perKwh * battery };
  const size = battery * 3600, start = .5 * size, limit = Math.max(12, battery * car.perCell);   // kJ and kW
  const make = Math.max(.1, Math.min(eng.most(speed) * .999, eng.power(speed, load))), burn = eng.fuel(speed, make);
  let left = start, running = false, used = 0, km = 0, short = 0, need = 0, on = 0, wear = 0;
  const charge = [.5], ran = [0];
  for (let t = 1; t < cycle.length; t += 1) {
    const wheel = force(c, cycle[t - 1], cycle[t]);
    km += (cycle[t - 1] + cycle[t]) / 7200;
    need += Math.max(0, wheel);
    if (wheel > c.motorKw * c.motor) short += wheel - c.motorKw * c.motor;
    const draw = (wheel > 0 ? Math.min(wheel, c.motorKw * c.motor) / c.motor : wheel * c.motor * c.regen) + c.extra;
    if (left < c.lo * size) running = true; else if (left > c.hi * size) running = false;
    const go = running || draw > limit;
    let flow = draw;
    if (go) { flow -= make * c.generator; used += burn.kw; on += 1; wear += eng.g.slide * speed * (1 + 4 * Math.tan(eng.g.tilt)) * (.4 + .6 * burn.load) * eng.wear; }
    if (flow > limit) { short += flow - limit; flow = limit; }
    left = Math.min(size, Math.max(0, left - (flow > 0 ? flow / c.cell : flow * c.cell)));
    charge.push(left / size); ran.push(go ? 1 : 0);
  }
  used -= (left - start) / (eng.eta(speed, load) * c.generator * c.cell);               // put back, or pay for, the change in charge
  return { litres: (car.real * Math.max(0, used) * 1000 / PETROL.perLitre + car.cold * eng.V / RX8_SIZE) / km * 100, eta: eng.eta(speed, load), on: on / (cycle.length - 1), wear: wear / km, short: short / Math.max(need, 1), km, charge, ran, make: make * c.generator, mass: c.mass };
}

// ---------- drive cycles, km/h each second ----------
const ramp = (legs) => { const v = [0]; for (const [to, secs] of legs) { const from = v.at(-1); for (let i = 1; i <= secs; i += 1) v.push(from + (to - from) * i / secs); } return v; };
const TOWN = [[0, 11], [15, 4], [15, 8], [0, 5], [0, 21], [32, 12], [32, 24], [0, 11], [0, 21], [50, 26], [50, 12], [35, 8], [35, 13], [0, 12], [0, 7]];
const OPEN = [[0, 20], [70, 41], [70, 50], [50, 8], [50, 69], [70, 13], [70, 50], [100, 35], [100, 30], [120, 20], [120, 10], [80, 16], [50, 8], [0, 10], [0, 20]];
export const CYCLES = { city: ramp([...TOWN, ...TOWN, ...TOWN, ...TOWN]), open: ramp(OPEN), mixed: ramp([...TOWN, ...TOWN, ...TOWN, ...TOWN, ...OPEN]) };

// ---------- best speed and load for the generator ----------
export function bestPoint(eng, cycle, battery) {
  let best = null;
  for (let speed = 1500; speed <= 6000; speed += 250) for (let load = .5; load < 1.001; load += .05) {
    const r = driveHybrid(eng, cycle, { battery, speed, load });
    if (r.short < .003 && (!best || r.litres < best.litres)) best = { litres: r.litres, speed, load: Math.round(load * 100) / 100 };
  }
  return best;
}
export const SETUPS = {
  stock: { K: 7, R: 105, L: 80, CR: 10, DI: false, EGR: false, MIL: false, CER: false, rotors: 2, battery: 4, trip: 'mixed' },
  city: { K: 6.9, R: 120, L: 76, CR: 11.9, DI: true, EGR: true, MIL: false, CER: false, rotors: 1, battery: 8, trip: 'city' },
  best: { K: 7, R: 130, L: 60, CR: 12, DI: true, EGR: true, MIL: true, CER: true, rotors: 1, battery: 4, trip: 'mixed' },
};
