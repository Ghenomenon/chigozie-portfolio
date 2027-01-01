// The same advert is often posted once for each place. This folds the copies into one role that lists its places.
const flat = (s) => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
const firm = (s) => flat(s).replace(/\b(limited|ltd|plc|llp|uk)\b/g, ' ').replace(/\s+/g, ' ').trim();
const ANYWHERE = /^(|uk|united kingdom|england|great britain)$/;     // says nothing about where the job is

export const placeName = (j) => j.town || j.location || 'UK';
const COUNTY = /(shire|england|scotland|wales|ireland|kingdom|midlands|yorkshire|somerset|sussex|^uk|^county .*|^kent|^surrey|^essex|^devon|^cornwall|^dorset|^norfolk|^suffolk|^cumbria|^merseyside|^tyne and wear|^greater manchester|^greater london)$/i;
// The town in a place, so "Chester, Cheshire" and "Higher Ferry, Chester" both count as Chester.
export function townIn(place) {
  const parts = String(place).split(',').map((s) => s.trim()).filter(Boolean);
  const named = parts.filter((s) => !COUNTY.test(s)).pop() || parts[0] || '';
  return named.replace(/ office$/i, '').replace(/^(central|greater|city of|(north|south)?[- ]?(east|west)|north|south) (?=london|manchester|birmingham|leeds|glasgow|edinburgh)/i, '');
}

// Same title, employer and opening words. Two adverts with no text count as one only when the pay and place match too.
function keyOf(j) {
  const words = flat(j.summary).slice(0, 160);
  return [flat(j.title), firm(j.company), words || `${j.salaryMin}|${j.salaryMax}|${flat(j.location)}`].join('|');
}

// `keep(id)` marks adverts the person has already saved, hidden or been shown, so that copy stands for the group.
export function foldRepeats(jobs, keep = () => false) {
  const groups = new Map();
  for (const j of jobs) { const k = keyOf(j); if (groups.has(k)) groups.get(k).push(j); else groups.set(k, [j]); }
  return [...groups.values()].map((list) => {
    if (list.length === 1) return list[0];
    const vague = (j) => ANYWHERE.test(flat(placeName(j)));
    const order = [...list].sort((a, b) => keep(b.id) - keep(a.id) || (b.score ?? 0) - (a.score ?? 0) || vague(a) - vague(b) || (b.posted > a.posted ? 1 : b.posted < a.posted ? -1 : 0));
    const lead = order[0], spots = new Map();
    for (const j of order) { const t = flat(townIn(placeName(j))); if (!vague(j) && !spots.has(t)) spots.set(t, j); }
    const places = [...spots.values()];
    const at = vague(lead) && places.length ? { location: places[0].location, town: places[0].town } : {};
    return {
      ...lead, ...at,
      ids: list.map((j) => j.id),
      posted: list.reduce((m, j) => (j.posted > m ? j.posted : m), lead.posted),
      firstSeen: list.reduce((m, j) => (j.firstSeen && (!m || j.firstSeen < m) ? j.firstSeen : m), lead.firstSeen),
      ...(places.length > 1 ? { locations: places.map((j) => j.location), towns: places.map((j) => townIn(placeName(j))) } : {}),
    };
  });
}

// ---------- age ----------
export const OLD_DAYS = 30;
export const isOld = (j, today) => (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${j.posted}T00:00:00Z`)) / 864e5 > OLD_DAYS;
