// Behind the picks: Britain from above. Every light is a real place, the bright ones have roles in the feed, and the view flies to the town of the pick in front.
// Drawn from the postcode areas the app already holds, so nothing is fetched from a map service.
import { el, moving } from './ui.mjs';
import { curve } from './peek.mjs';
import { townOf } from './map.mjs';

const SQUASH = Math.cos(54 * Math.PI / 180);
const WHOLE = { lat: 53.6, lon: -2.4, zoom: 46 };     // the whole country, for a role that can be done from anywhere
const NEAR = 170;                                     // pixels to one degree when over a town
const ease = curve(.6, .8);

// Where the camera is part of the way through a flight. It rises in the middle of a long one, so the eye can follow.
export function flight(a, b, t) {
  const p = ease(t), far = Math.min(1, Math.hypot(a.lat - b.lat, (a.lon - b.lon) * SQUASH) / 3);
  const mix = (x, y) => x + (y - x) * p;
  return { lat: mix(a.lat, b.lat), lon: mix(a.lon, b.lon), zoom: mix(a.zoom, b.zoom) * (1 - .45 * far * Math.sin(Math.PI * p)) };
}
export function viewOf(job, places) {
  const t = job && job.workMode !== 'remote' && townOf(job.location, places);
  return t ? { lat: t.at[0], lon: t.at[1], zoom: NEAR, town: true } : { ...WHOLE, town: false };
}

// A soft light for the night, a clean dot for the day.
function glow(colour, night) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, a] of night ? [[0, 1], [.12, .62], [.3, .24], [.6, .06], [1, 0]] : [[0, 1], [.5, 1], [.62, 0], [1, 0]]) r.addColorStop(at, `rgba(${colour}, ${a})`);
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return c;
}

export function lights(root) {
  const canvas = el('canvas', { class: 'lights', 'aria-hidden': 'true' }), g = canvas.getContext('2d');
  root.prepend(canvas);
  let places = null, dots = [], hiring = [], view = null, frame = 0, w = 0, h = 0, paint = null, heat = 1;
  const edge = () => (w > 600 ? 170 : 58);
  const look = () => {
    const css = getComputedStyle(root), v = (n) => css.getPropertyValue(n).trim();
    const night = v('--lights') === 'night';
    paint = { night, lamp: glow(v('--lamp'), night), hire: glow(v('--lamp-hire'), night), here: glow(v('--lamp-here'), night), halo: glow(v('--lamp-here'), true) };
  };
  function draw() {
    if (!view || !w) return;
    if (!paint) look();
    const z = view.zoom, scale = Math.sqrt(z / NEAR), fx = view.fx ?? w - edge(), fy = view.fy ?? 34;
    const at = (lat, lon) => [fx + (lon - view.lon) * SQUASH * z, fy + (view.lat - lat) * z];
    const stamp = (img, x, y, r, a) => { g.globalAlpha = a; g.drawImage(img, x - r, y - r, r * 2, r * 2); };
    g.clearRect(0, 0, w, h);
    g.globalCompositeOperation = paint.night ? 'lighter' : 'source-over';
    for (const d of dots) {
      const [x, y] = at(d[0], d[1]);
      if (x < -30 || y < -30 || x > w + 30 || y > h + 30) continue;
      if (paint.night) { stamp(paint.lamp, x, y, 15 * scale * d[2], .13); stamp(paint.lamp, x, y, 3.6 * scale * d[2], .75); } else stamp(paint.lamp, x, y, 3 * scale, .5);
    }
    for (const t of hiring) {
      const [x, y] = at(t.at[0], t.at[1]), r = (6 + Math.min(6, 1.6 * Math.sqrt(t.n))) * scale;
      if (x < -40 || y < -40 || x > w + 40 || y > h + 40) continue;
      if (paint.night) { stamp(paint.hire, x, y, r * 1.6, .2); stamp(paint.hire, x, y, r * .7, .7); } else stamp(paint.hire, x, y, r * .62, .8);
    }
    if (view.town && heat > 0) {     // the pick's own town, brightest of all
      if (paint.night) { stamp(paint.halo, fx, fy, 60, .8 * heat); stamp(paint.here, fx, fy, 24, heat); } else stamp(paint.halo, fx, fy, 34, .34 * heat);
      stamp(paint.here, fx, fy, paint.night ? 13 : 9, heat);
    }
    g.globalAlpha = 1;
    // keep the greeting on calm ground
    g.globalCompositeOperation = 'destination-out';
    const quiet = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [s, a] of [[0, .92], [.6, .8], [1, 0]]) quiet.addColorStop(s, `rgba(0, 0, 0, ${a})`);
    g.save(); g.translate(w > 600 ? 130 : 70, 28); g.scale(170, 46); g.fillStyle = quiet; g.fillRect(-1, -1, 2, 2); g.restore();
    g.globalCompositeOperation = 'source-over';
  }
  // The whole country sits in the middle. A town sits in the open corner beside the greeting, where no card covers it.
  const aim = (v) => (v.town ? { ...v, zoom: w > 600 ? NEAR * 1.35 : NEAR, fx: w - edge(), fy: 34 } : { ...v, zoom: Math.max(WHOLE.zoom, h / 8), fx: w / 2, fy: h / 2 });
  new ResizeObserver(() => {
    const s = Math.min(2, devicePixelRatio || 1);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * s; canvas.height = h * s;
    g.setTransform(s, 0, 0, s, 0, 0);
    if (view) view = aim(view);
    draw();
  }).observe(root);
  const relook = () => { paint = null; draw(); };
  new MutationObserver(relook).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', relook);

  let last;
  return {
    ready: () => Boolean(places),
    load(p, jobs) {
      places = p;
      // the same place always gets the same brightness
      dots = Object.values(p.d).map((c, i) => [c[0], c[1], .6 + ((i * 37) % 23) / 28]);
      const towns = new Map();
      for (const j of jobs) {
        const t = j.workMode !== 'remote' && townOf(j.location, p);
        if (t) towns.set(t.at.join(), { at: t.at, n: (towns.get(t.at.join())?.n || 0) + 1 });
      }
      hiring = [...towns.values()];
      last = undefined;
    },
    go(job, ms = 1300) {
      if (!places || last === (job?.id ?? null)) return;
      last = job?.id ?? null;
      const to = aim(viewOf(job, places)), from = view;
      cancelAnimationFrame(frame);
      if (!from || !moving()) { view = to; heat = 1; draw(); return; }
      const t0 = performance.now();
      const run = (now) => {
        const t = Math.min(1, Math.max(0, now - t0) / ms), p = ease(t);
        view = { ...flight(from, to, t), town: t < .16 ? from.town : to.town, fx: from.fx + (to.fx - from.fx) * p, fy: from.fy + (to.fy - from.fy) * p };
        heat = t < .16 ? 1 - t / .16 : Math.max(0, (t - .7) / .3);     // the old light fades as the camera leaves, the new one comes on as it arrives
        draw();
        if (t < 1) frame = requestAnimationFrame(run); else { view = to; heat = 1; draw(); }
      };
      frame = requestAnimationFrame(run);
    },
  };
}
