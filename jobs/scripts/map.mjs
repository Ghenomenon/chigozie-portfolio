// Roles on a map. The outline is drawn from the postcode districts the app already holds, so nothing is fetched from a map service.
import { placeCoords, milesBetween } from './geo.mjs';
import { el, moving } from './ui.mjs';

const REGION = /(shire|england|scotland|wales|ireland|kingdom|midlands|yorkshire|somerset|sussex)$|^(uk|county .*|kent|surrey|essex|devon|cornwall|dorset|norfolk|suffolk|cumbria|merseyside|tyne and wear)$/;
const JOIN_MILES = 30;     // a pin covers about this much ground on a phone, so nearer places share one
const MAX_PINS = 20;

// The town in an advert's location. "Shaw, Swindon" means Swindon, so the last named town wins.
export function townOf(location, places) {
  const parts = String(location || '').toLowerCase().split(',').map((s) => s.replace(/\bnear\b/g, '').trim()).filter(Boolean);
  for (const part of parts.reverse()) {
    if (REGION.test(part)) continue;
    const name = part.replace(/^(central|north|south|east|west|greater|city of)\s+/, '');
    if (!REGION.test(name) && places.t[name]) return { name, at: places.t[name] };
  }
  const at = placeCoords(location, places);
  return at ? { name: null, at } : null;
}

const titled = (s) => s.replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/ (Upon|On|And|The|Of|Under|In|Le)(?=[ -])/g, (m) => m.toLowerCase());

function nearestTown(at, places) {
  let best = null, far = Infinity;
  for (const [name, c] of Object.entries(places.t)) { if (REGION.test(name)) continue; const d = (c[0] - at[0]) ** 2 + ((c[1] - at[1]) * SQUASH) ** 2; if (d < far) { far = d; best = name; } }
  return best;
}

export function groupByPlace(jobs, places) {
  const towns = new Map();
  let unplaced = 0;
  for (const j of jobs) {
    // An advert may name several places. It gets a pin at each one.
    const spots = j.workMode === 'remote' ? [] : (j.locations?.length ? j.locations : [j.location]).map((l) => townOf(l, places)).filter(Boolean);
    if (!spots.length) { unplaced += 1; continue; }
    for (const t of spots) {
      const key = t.at.join();
      if (!towns.has(key)) towns.set(key, { at: t.at, name: null, jobs: [] });
      const g = towns.get(key);
      g.name ||= t.name;
      if (!g.jobs.includes(j)) g.jobs.push(j);
    }
  }
  // An advert that gives only a postcode is named after the nearest town.
  for (const t of towns.values()) t.name ||= nearestTown(t.at, places);
  const groups = [];
  for (const t of [...towns.values()].sort((a, b) => b.jobs.length - a.jobs.length)) {
    const near = groups.map((g) => [milesBetween(g.at, t.at), g]).filter(([d]) => d < JOIN_MILES).sort((a, b) => a[0] - b[0])[0];
    if (near) { near[1].jobs.push(...t.jobs.filter((j) => !near[1].jobs.includes(j))); near[1].towns += 1; } else groups.push({ at: t.at, name: titled(t.name || 'Other'), jobs: [...t.jobs], towns: 1 });
  }
  groups.sort((a, b) => b.jobs.length - a.jobs.length);
  return { groups, unplaced };
}

// Flat projection, good enough at this size. Orkney and Shetland fall off the top and stay in the list.
const N = 58.8, S = 49.9, W = -8.2, E = 1.9, SQUASH = Math.cos(54 * Math.PI / 180), K = 55;
const WIDTH = Math.round((E - W) * SQUASH * K), HEIGHT = Math.round((N - S) * K);
const xy = ([lat, lon]) => [(lon - W) * SQUASH * K, (N - lat) * K];
let land = '';

export function drawMap(root, { jobs, places, where, picked, onPick }) {
  const { groups, unplaced } = groupByPlace(jobs, places);
  land ||= Object.values(places.d).filter((c) => c[0] < N).map((c) => { const [x, y] = xy(c); return `M${x.toFixed(1)} ${y.toFixed(1)}h0`; }).join('');
  const map = el('div', { class: 'map' });
  map.style.aspectRatio = `${WIDTH} / ${HEIGHT}`;
  const small = groups.slice(MAX_PINS).map((g) => { const [x, y] = xy(g.at); return `M${x.toFixed(1)} ${y.toFixed(1)}h0`; }).join('');
  map.innerHTML = `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" aria-hidden="true"><path class="land" d="${land}"/><path class="spots" d="${small}"/></svg>`;
  const drop = moving() && !root.childElementCount;
  const put = (n, at, i) => { const [x, y] = xy(at); n.style.left = `${(x / WIDTH) * 100}%`; n.style.top = `${(y / HEIGHT) * 100}%`; n.style.setProperty('--i', i); };
  if (where) { const you = el('span', { class: 'you', title: 'You' }); put(you, where, 0); map.append(you); }
  groups.slice(0, MAX_PINS).filter((g) => g.at[0] < N).sort((a, b) => b.at[0] - a.at[0]).forEach((g, i) => {
    const on = picked === g.name;
    const pin = el('button', { type: 'button', class: `pin${on ? ' on' : ''}${drop ? ' drop' : ''}`, 'aria-pressed': String(on), 'aria-label': `${g.name} area, ${g.jobs.length} role${g.jobs.length === 1 ? '' : 's'}`, onclick: () => onPick(on ? null : g.name) }, el('span', { text: String(g.jobs.length) }));
    put(pin, g.at, i);
    map.append(pin);
  });
  root.replaceChildren(map, el('p', { class: 'hint', text: `Pins show towns, not offices.${unplaced ? ` ${unplaced.toLocaleString('en-GB')} remote or unclear roles are not shown.` : ''}` }));
  return groups;
}
