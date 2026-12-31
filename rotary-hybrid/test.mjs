import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from './model.js';

const near = (got, want, part, name) => assert.ok(Math.abs(got / want - 1) <= part, `${name}: ${got} against ${want}`);
const rx8 = M.engine(M.RX8, 2);

test('displacement matches the two engines Mazda published', () => {
  near(M.geometry(M.RX8).swept / 1000, 654, .005, '13B, cc');
  near(M.geometry({ K: 120 / 17.5, R: 120, L: 76, CR: 11.9 }).swept / 1000, 830, .005, '8C, cc');
});
test('the newer shape has about 12% less surface for its volume', () => {
  const change = 1 - M.geometry({ K: 120 / 17.5, R: 120, L: 76, CR: 10 }).surface / M.geometry(M.RX8).surface;
  assert.ok(change > .11 && change < .14, String(change));
});
test('petrol for each kWh follows the measured RX-8 engine', () => {
  for (const [rpm, bar, grams] of [[2000, 6, 257], [2000, 4, 280], [2000, 2, 390], [2000, 1, 500], [6000, 1, 820]]) near(rx8.bsfc(rpm, bar), grams, .07, `${rpm} rpm, ${bar} bar`);
});
test('the RX-8 lands within 5% of its official fuel figures', () => {
  near(M.driveDirect(rx8, M.CYCLES.city).litres, 15.6, .05, 'city');
  near(M.driveDirect(rx8, M.CYCLES.open, { ...M.SPORT, cold: 0 }).litres, 8.7, .05, 'open road, engine warm');
  near(M.driveDirect(rx8, M.CYCLES.mixed).litres, 11.2, .05, 'combined');
});
test('a drained battery is paid for, so the starting charge changes nothing much', () => {
  const at = (battery) => M.driveHybrid(rx8, M.CYCLES.mixed, { battery, speed: 3000, load: .8 }).litres;
  near(at(3), at(5), .06, 'battery size');
});
test('every slider position gives a finite answer', () => {
  for (const K of [6, 10]) for (const R of [80, 130]) for (const L of [50, 130]) for (const CR of [8, 13]) for (const on of [false, true]) {
    const e = M.engine({ K, R, L, CR, DI: on, EGR: on, MIL: on, CER: on }, 1);
    assert.ok(M.geometry({ K, R, L, CR }).flank >= 0);
    for (const trip of Object.keys(M.CYCLES)) for (const battery of [1, 20]) for (const speed of [1500, 6000]) for (const load of [.3, 1]) {
      const a = M.driveDirect(e, M.CYCLES[trip]), b = M.driveHybrid(e, M.CYCLES[trip], { battery, speed, load });
      for (const x of [a.litres, a.wear, a.eta, b.litres, b.wear, b.eta]) assert.ok(Number.isFinite(x) && x >= 0);
    }
  }
});
test('the quick setups rank as their names say', () => {
  const run = (s, trip) => { const e = M.engine(s, s.rotors), p = M.bestPoint(e, M.CYCLES[trip], s.battery); return p.litres; };
  const { stock, city, best } = M.SETUPS;
  assert.ok(run(best, 'mixed') < run(city, 'mixed') && run(city, 'mixed') < run(stock, 'mixed'));
});
