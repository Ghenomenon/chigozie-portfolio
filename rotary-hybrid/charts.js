// The two charts. Each draws itself and can say in words what sits under a finger or pointer.
const css = (n) => getComputedStyle(document.querySelector('.sim')).getPropertyValue(n).trim();
const FONT = '500 13px "Hanken Grotesk",system-ui,sans-serif';
const probe = document.createElement('i'); probe.hidden = true;
const colour = (n) => { if (!probe.isConnected) document.querySelector('.sim').append(probe); probe.style.color = css(n); return getComputedStyle(probe).color; };
const M = { l: 44, r: 8, t: 12, b: 40 }, rpm = [1000, 7000], load = [.1, 1];
const night = () => (document.documentElement.dataset.theme || 'light') === 'dark';
// One hue: faint where petrol is wasted, strong where it is used well.
const DAY = [[233, 238, 243], [226, 170, 201], [158, 7, 93]], DARK = [[33, 53, 78], [126, 52, 112], [255, 122, 186]];
const shade = (t) => { const s = night() ? DARK : DAY, k = Math.min(1, Math.max(0, t)) * 2, i = k < 1 ? 0 : 1; return `rgb(${s[i].map((v, j) => Math.round(v + (s[i + 1][j] - v) * (k - i)))})`; };
const rate = (eta) => (eta - .08) / .34;

export function drawMap({ x, w, h }, { eng, S, drive }, at) {
  const pw = w - M.l - M.r, ph = h - M.t - M.b, X = (n) => M.l + (n - rpm[0]) / (rpm[1] - rpm[0]) * pw, Y = (v) => M.t + (1 - (v - load[0]) / (load[1] - load[0])) * ph;
  const ink = colour('--ink'), muted = colour('--muted'), step = 6;
  for (let i = 0; i < pw; i += step) for (let j = 0; j < ph; j += step) {
    x.fillStyle = shade(rate(eng.eta(rpm[0] + (i + 3) / pw * (rpm[1] - rpm[0]), load[1] - (j + 3) / ph * (load[1] - load[0]))));
    x.fillRect(M.l + i, M.t + j, Math.min(step, pw - i) + .5, Math.min(step, ph - j) + .5);
  }
  x.font = FONT; x.fillStyle = muted; x.textAlign = 'center';
  for (const n of [1000, 3000, 5000, 7000]) { x.textAlign = n === 7000 ? 'right' : n === 1000 ? 'left' : 'center'; x.fillText(n.toLocaleString('en-GB'), X(n), h - 22); }
  x.textAlign = 'center'; x.fillText('Engine speed, rpm', M.l + pw / 2, h - 4);
  x.textAlign = 'right'; for (const v of [.25, .5, .75, 1]) x.fillText(`${v * 100}%`, M.l - 8, Y(v) + (v === 1 ? 10 : 4));
  x.save(); x.beginPath(); x.rect(M.l, M.t, pw, ph); x.clip(); x.fillStyle = ink; x.globalAlpha = .55;
  drive.dots.forEach(([n, v], i) => { if (i % 3 === 0) { x.beginPath(); x.arc(X(Math.max(rpm[0] + 40, n)), Y(Math.max(.115, v)), 2.4, 0, 7); x.fill(); } });
  x.restore();
  const px = X(S.speed), py = Math.max(M.t + 10, Y(S.load)), paper = colour('--paper');
  x.beginPath(); x.arc(px, py, 9, 0, 7); x.lineWidth = 7; x.strokeStyle = paper; x.stroke(); x.lineWidth = 3.5; x.strokeStyle = ink; x.stroke();
  if (at) { const cx = Math.min(w - M.r, Math.max(M.l, at[0])), cy = Math.min(M.t + ph, Math.max(M.t, at[1])); x.lineWidth = 1.5; x.strokeStyle = ink; x.beginPath(); x.moveTo(cx, M.t); x.lineTo(cx, M.t + ph); x.moveTo(M.l, cy); x.lineTo(M.l + pw, cy); x.stroke(); }
}
export function readMap({ eng, S, gen, drive }, at, c) {
  const pc = (v) => `${Math.round(v * 100)}%`, turns = (n) => n.toLocaleString('en-GB');
  if (!at) return `Charging a battery, it turns ${pc(gen.eta)} of its petrol into work at ${turns(S.speed)} rpm. Driving the wheels, it averages ${pc(drive.eta)}. Touch the map to read any point.`;
  const b = c.getBoundingClientRect(), n = rpm[0] + Math.min(1, Math.max(0, (at[0] - M.l) / (b.width - M.l - M.r))) * (rpm[1] - rpm[0]), v = load[1] - Math.min(1, Math.max(0, (at[1] - M.t) / (b.height - M.t - M.b))) * (load[1] - load[0]);
  return `At ${turns(Math.round(n / 50) * 50)} rpm and ${pc(v)} load, the engine turns ${pc(eng.eta(n, v))} of its petrol into work.`;
}

const T = { l: 44, r: 44, t: 24, b: 28 };
const span = (charge) => { const lo = Math.floor((Math.min(...charge) - .01) * 20) / 20, hi = Math.ceil((Math.max(...charge) + .01) * 20) / 20; return [Math.max(0, lo), Math.min(1, hi)]; };
export function drawTrip({ x, w, h }, { cycle, gen }, at) {
  const pw = w - T.l - T.r, ph = h - T.t - T.b, n = cycle.length - 1, X = (t) => T.l + t / n * pw, [lo, hi] = span(gen.charge);
  const Y = (v) => T.t + (1 - v / 130) * ph, C = (v) => T.t + (1 - (v - lo) / (hi - lo)) * ph, muted = colour('--muted'), hot = colour('--hot'), ink = colour('--ink');
  x.fillStyle = hot; x.globalAlpha = night() ? .26 : .15;
  for (let t = 1, from = -1; t <= n + 1; t += 1) { if (gen.ran[t] && from < 0) from = t - 1; if (!gen.ran[t] && from >= 0) { x.fillRect(X(from), T.t, X(t - 1) - X(from), ph); from = -1; } }
  x.globalAlpha = 1;
  const line = (f, c, wide) => { x.beginPath(); for (let t = 0; t <= n; t += 1) x[t ? 'lineTo' : 'moveTo'](X(t), f(t)); x.lineWidth = wide; x.lineJoin = 'round'; x.strokeStyle = c; x.stroke(); };
  line((t) => Y(cycle[t]), colour('--quiet'), 1.5); line((t) => C(gen.charge[t]), hot, 3);
  x.font = FONT; x.fillStyle = muted; x.textAlign = 'right'; for (const v of [0, 60, 120]) x.fillText(v, T.l - 8, Y(v) + 4);
  x.textAlign = 'left'; x.fillText('km/h', 0, 12); x.fillStyle = hot; x.fillText(`${Math.round(hi * 100)}%`, w - T.r + 8, T.t + 8); x.fillText(`${Math.round(lo * 100)}%`, w - T.r + 8, T.t + ph); x.textAlign = 'right'; x.fillText('Battery', w, 12);
  x.fillStyle = muted; x.textAlign = 'left'; x.fillText('Start', T.l, h - 6); x.textAlign = 'right'; x.fillText(`${Math.round(n / 60)} minutes`, w - T.r, h - 6);
  if (at) { const cx = Math.min(w - T.r, Math.max(T.l, at[0])); x.lineWidth = 1.5; x.strokeStyle = ink; x.beginPath(); x.moveTo(cx, T.t); x.lineTo(cx, T.t + ph); x.stroke(); }
}
export function readTrip({ cycle, gen }, at, c) {
  const n = cycle.length - 1;
  if (!at) return gen.on ? `The shaded parts show when the engine runs: ${Math.round(gen.on * n / 60 * 10) / 10} of ${Math.round(n / 60)} minutes. Touch the chart to read any moment.` : 'The battery covers this whole trip, so the engine never starts. The petrol to refill it is still counted.';
  const b = c.getBoundingClientRect(), t = Math.round(Math.min(1, Math.max(0, (at[0] - T.l) / (b.width - T.l - T.r))) * n);
  return `${Math.floor(t / 60)} min ${t % 60} s: ${Math.round(cycle[t])} km/h, battery at ${Math.round(gen.charge[t] * 100)}%, engine ${gen.ran[t] ? 'charging' : 'off'}.`;
}
