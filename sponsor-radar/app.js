import { desk, el, moving, chevron, icon, announce, countTo, flip, toast, openMenu, dismissMenu, glide, setFold, holdButton, namePill, rollTo, fault, busy, copied, shrinkingHeader, pullToRefresh, canGrow, grow } from '../jobs/scripts/ui.mjs';
import { payControl, payFits, payLabel, isOpen } from '../jobs/scripts/pay.mjs';
import { drawMap, townOf } from '../jobs/scripts/map.mjs';
import { picksFor, because, partOfDay, greeting, CV_LANE, SHARED_LANES } from '../jobs/scripts/today.mjs';
import { rolePage, advertOf, opening } from '../jobs/scripts/role.mjs';
import { peek } from '../jobs/scripts/peek.mjs';
import { cvPanel, savedCv, searchWithCv, skillsIn, withCv } from '../jobs/scripts/cv.mjs';
import { readable } from '../jobs/scripts/text.mjs';
import { trackerSummary, dayKey } from '../jobs/scripts/progress.mjs';
import { DEFAULT_PROFILE, collapseDuplicates, matchesProfile, scoreJob, isRecruiter, normalisePay, belowMinimumWage, explainFilters, familyOf, milesBetween, manualJob, guessFromUrl } from './scripts/lib.mjs';
import { visaVerdict, rereadStored, payIsEstimate } from './scripts/visa.mjs';
import { initApplySheet, showWriter } from './scripts/apply-sheet.mjs';
import { certificate } from './scripts/certificate.mjs';
import { lanesFor, searchKey, closing, isNarrow } from './scripts/picks.mjs';

(() => {

  const STATUSES = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected', 'Not interested'];
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
    },
  };

  let feed = [];                        // every role in the shared feed
  let jobs = [];                        // the ones that match this person's search, scored
  let thresholds = null, rules = null;
  const visaOf = (j) => visaVerdict({ ...j, agency: isRecruiter(j) }, rules);
  let profile = store.get('sr.profile', null);
  let meta = {};
  let tracker = store.get('sr.tracker', {});   // id -> { status, note, job snapshot }
  let seen = new Set(store.get('sr.seen', []));
  let tab = 'today';
  let places = null;                    // rough coordinates for postcode districts and towns (data/places.json)
  let near = store.get('sr.near', { on: false, miles: 25 });   // the Near me filter
  let where = store.get('sr.where', null);                     // [lat, lon] of this device, rounded to about 1 km. Never leaves the phone.

  const $ = (id) => document.getElementById(id);

  const profileOf = () => ({ ...DEFAULT_PROFILE, ...(profile || {}) });
  const list = (t) => String(t || '').split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
  const num = (t) => { const n = Number(String(t).replace(/[^\d.]/g, '')); return Number.isFinite(n) && n > 0 ? n : 0; };

  // The feed, cut down to this person's search and scored against it.
  function match() {
    const p = profileOf(), mine = skillsIn(getCv());
    jobs = feed.filter((j) => matchesProfile(j, p)).map((j) => withCv({ ...j, ...scoreJob(j, p, thresholds, rules) }, mine));
    payUi?.draw(jobs);
  }

  const safeUrl = (u) => (/^https:\/\//i.test(u) ? u : '#');
  const gbp = (n) => '£' + Math.round(n).toLocaleString('en-GB');

  const money = (n) => '£' + (Math.round(n * 100) % 100 === 0 ? Math.round(n).toLocaleString('en-GB') : n.toFixed(2));
  const range = (lo, hi, f) => (lo && hi && lo !== hi ? `${f(lo)} to ${f(hi)}` : f(lo || hi));

  const RATE_WORDS = { hour: 'an hour', day: 'a day', week: 'a week' };
  // Pay as the advert quoted it (main), with the other form beside it (alt).
  function salaryParts(j) {
    const unit = j.salaryUnit;
    if (unit && unit !== 'year') return { main: `${range(j.rateMin, j.rateMax, money)} ${RATE_WORDS[unit]}`, alt: `(about ${gbp(j.salaryMax || j.salaryMin)} a year)` };
    if (j.salaryMin || j.salaryMax) {
      return {
        main: `${range(j.salaryMin, j.salaryMax, gbp)} a year${payIsEstimate(j) ? ' (estimate)' : ''}`,
        alt: `(about ${range(j.salaryMin && j.salaryMin / 1950, j.salaryMax && j.salaryMax / 1950, money)} an hour)`,
      };
    }
    return { main: 'Pay not stated', alt: '' };
  }
  // The same pay on two short lines, for a pick.
  function payPair(j) {
    const rated = j.salaryUnit && j.salaryUnit !== 'year', f = rated ? money : gbp;
    const lo = rated ? j.rateMin || j.rateMax : j.salaryMin || j.salaryMax, hi = (rated ? j.rateMax : j.salaryMax) || lo;
    if (!lo) return ['Pay', 'not stated'];
    return hi > lo ? [f(lo), `to ${f(hi)}${rated ? ` ${RATE_WORDS[j.salaryUnit]}` : ''}`] : [f(lo), rated ? RATE_WORDS[j.salaryUnit] : 'a year'];
  }
  const salaryText = (j) => { const { main, alt } = salaryParts(j); return alt ? `${main} ${alt}` : main; };
  const shortDate = (iso) => {
    const d = new Date(`${iso}T00:00:00Z`);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  };

  function latestFirstSeen() {
    return feed.reduce((m, j) => (j.firstSeen && j.firstSeen > m ? j.firstSeen : m), '');
  }
  const todayJobs = () => {
    const d = latestFirstSeen();
    return jobs.filter((j) => j.firstSeen === d && !isHidden(j));
  };
  const isHidden = (j) => tracker[j.id]?.status === 'Not interested';

  // Saves a status at once and offers a way back. `quiet` is for the Apply page, which shows its own message.
  function setStatus(job, status, { quiet = false } = {}) {
    const before = tracker[job.id];
    if ((before?.status || '') === status) return;
    if (!status) delete tracker[job.id];
    else tracker[job.id] = { ...before, status, job, ...(status === 'Applied' && !before?.applied ? { applied: dayKey() } : {}) };
    saveTracker();
    if (quiet) return;
    const undo = () => {
      if (before) tracker[job.id] = before; else delete tracker[job.id];
      saveTracker();
      const back = cardOf(job.id);
      if (back && moving()) back.animate([{ backgroundColor: 'var(--tint)' }, { backgroundColor: 'var(--card)' }], { duration: 700, easing: 'ease-out' });
    };
    if (status === 'Not interested') toast('Role hidden', { undo, undone: 'Role is back', countdown: true });
    else if (!status) toast('Removed from your Tracker', { undo, undone: 'Back in your Tracker', countdown: true });
    else toast(status === 'Saved' ? 'Saved to your Tracker' : `Marked as ${status}`, { undo, undone: 'Changed back' });
  }
  function saveTracker() {
    store.set('sr.tracker', tracker);
    flip(document.querySelector('.view:not([hidden])'), render);
  }
  const cardOf = (id) => document.querySelector(`.view:not([hidden]) :is(.job, .peek-card)[data-id="${CSS.escape(id)}"]`);

  function statusMenu(btn, j, before = () => {}) {
    const now = tracker[j.id]?.status || '';
    const items = STATUSES.map((s) => ({ value: s, label: s, on: s === now }));
    if (now) items.push({ value: '', label: 'Stop tracking', apart: true });
    openMenu(btn, items, (v) => { before(v); setStatus(j, v); }, 'Status');
  }

  const daysAgo = (iso) => {
    const n = Math.round((Date.parse(`${dayKey()}T00:00:00Z`) - Date.parse(`${iso}T00:00:00Z`)) / 864e5);
    return Number.isNaN(n) ? '' : n <= 0 ? 'Posted today' : n === 1 ? 'Posted yesterday' : n < 15 ? `Posted ${n} days ago` : `Posted ${shortDate(iso)}`;
  };

  function chipsFor(j) {
    const t = tracker[j.id];
    const chips = el('div', { class: 'chips' });
    const miles = nearActive() && j.workMode !== 'remote' ? milesTo(j) : null;
    if (miles !== null) chips.append(el('span', { class: 'chip', title: 'Straight-line distance from you to the place in the advert. Roads are longer.', text: miles < 1 ? 'Under a mile away' : `${Math.round(miles)} mi away` }));
    if (j.workMode && j.workMode !== 'onsite') chips.append(el('span', { class: 'chip good', text: j.workMode === 'remote' ? 'Remote' : 'Hybrid' }));
    if (isRecruiter(j)) chips.append(el('span', { class: 'chip warn', title: 'A recruiter advertises for clients. Its licence says little about the real employer.', text: 'Recruiter' }));
    else if (j.sponsorLicence === 'licensed') chips.append(el('span', { class: 'chip good', text: 'Licensed sponsor' }));
    else if (j.sponsorLicence === 'not-found') chips.append(el('span', { class: 'chip warn', text: 'Not on register' }));
    else chips.append(el('span', { class: 'chip warn', text: 'Sponsor unchecked' }));
    if (j.duties) chips.append(el('span', { class: 'chip good', title: `Signs in the advert: ${j.duties.signs.join(', ')}`, text: `${j.duties.as[0].toUpperCase()}${j.duties.as.slice(1)} duties` }));
    const p = profileOf();
    if (p.needsSponsorship) {
      const v = visaOf(j);
      const [cls, text] = { type: ['warn', 'Job type closed to visas'], low: ['warn', 'Pay too low for a visa'], reduced: ['warn', 'Lower visa rate only'], range: ['warn', 'Top of pay range only'], meets: ['good', v.level === 'no' ? '' : 'Pay meets visa level'], nopay: ['warn', 'Ask about pay'], contract: ['warn', 'Contract, rarely sponsored'], training: ['warn', 'Placement, rarely sponsored'], check: ['warn', 'Ask for the job code'] }[v.state] || [];
      if (text) chips.append(el('span', { class: `chip ${cls}`, text }));
      if (j.sponsorship === 'offered' && v.level !== 'no') chips.append(el('span', { class: 'chip good', text: 'Advert offers sponsorship' }));
      if (j.sponsorship === 'unclear') chips.append(el('span', { class: 'chip warn', text: 'Check advert wording' }));
    }
    if (belowMinimumWage(j, thresholds)) chips.append(el('span', { class: 'chip warn', title: `Compared with ${money(thresholds.minimumWage.over21)} an hour, the over-21 rate. Part-time or unstated hours can make this wrong.`, text: 'Below the minimum wage' }));
    if (t && t.status !== 'Applied' && tab !== 'tracker') chips.append(el('span', { class: 'chip done', text: t.status }));
    if (t?.applied) chips.append(el('span', { class: 'chip done', text: `Applied ${shortDate(t.applied)}` }));
    if (t?.followed) chips.append(el('span', { class: 'chip done', text: `Followed up ${shortDate(t.followed)}` }));
    return chips;
  }

  // A card holds what helps someone decide. A tap opens the role in full, and Apply waits there.
  function card(j) {
    const t = tracker[j.id];
    const { main, alt } = salaryParts(j);
    const fit = j.score >= 3.8 ? ' hi' : j.score < 2.5 ? ' lo' : '';
    const open = (e) => openRole(j, e.currentTarget.closest('.card'));
    const pick = el('button', { type: 'button', class: `btn ic pick${t ? ' on' : ''}`, 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-label': `Status: ${t?.status || 'not tracked'}`, title: t?.status || 'Save or hide', onclick: () => statusMenu(pick, j) }, icon('mark'));
    const reason = because(j), taste = opening(j.summary, j.title);
    return el('article', { class: 'card job', 'data-id': j.id, onclick: (e) => { if (!e.target.closest('button, a') && !String(getSelection())) open(e); } },
      el('div', { class: 'head' },
        el('div', {},
          el('h2', {}, el('button', { type: 'button', class: 'job-open', onclick: open, text: j.title })),
          el('p', { class: 'co', text: j.company }),
          el('p', { class: 'where', text: j.location || 'UK' })),
        j.score === undefined ? null : el('div', { class: `fit${fit}`, title: 'Fit out of 5', text: j.score.toFixed(1) })),
      el('div', { class: 'facts' },
        el('p', { class: 'pay' + (j.salaryMin || j.salaryMax ? '' : ' none') }, el('strong', { text: main }), alt ? el('span', { class: 'alt', text: ` ${alt.slice(1, -1)}` }) : null),
        chipsFor(j)),
      reason || taste ? el('div', { class: 'gist' }, reason ? el('p', { class: 'fits', text: reason }) : null, taste ? el('p', { class: 'taste', text: taste }) : null) : null,
      el('div', { class: 'job-foot' }, el('p', { class: 'src', text: [daysAgo(j.posted), closing(j, dayKey()) || j.source].filter(Boolean).join(', ') }), pick));
  }

  // Cards settle in only for a moment after a deliberate change, not while typing in a search box.
  let animateUntil = 0;
  let didFirstRender = false;
  const replay = () => { animateUntil = performance.now() + 900; };

  // Each list starts with six roles. Show more adds twelve at a time.
  const FIRST = 6, MORE = 12;
  const limits = { today: FIRST, all: FIRST };
  // The end of a list: the next role on top of a small stack, and how many wait under it. It is the count and the button in one.
  function moreStack(next, left, from, deal) {
    const n = el('span', { class: 'stack-n', 'aria-hidden': 'true' });
    rollTo(n, from ?? left);
    if (from) {   // the number rolls when someone reaches the stack, not while it is out of sight
      const watch = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { watch.disconnect(); rollTo(n, left, from); } }, { rootMargin: '0px 0px -90px' });
      watch.observe(n);
    }
    return el('div', { class: `stack s${Math.min(3, left)}` },
      el('button', { type: 'button', class: 'stack-top', 'aria-label': `Show ${Math.min(MORE, left)} more roles. ${left.toLocaleString('en-GB')} left. Next: ${next.title}, ${next.company}`, onclick: deal },
        el('span', { class: 'stack-next' }, el('small', { text: 'Next' }), el('strong', { text: next.title }), el('span', { text: next.company })),
        el('span', { class: 'stack-count' }, n, el('small', { text: left === 1 ? 'more role' : 'more roles' }), chevron())));
  }

  function fill(container, list, emptyText, opts = {}) {
    container.replaceChildren();
    if (!list.length) { container.append(el('p', { class: 'empty', text: emptyText })); return; }
    const key = opts.key;
    const shown = list.slice(0, limits[key]);
    shown.forEach((j, i) => {
      const c = card(j);
      c.style.setProperty('--i', Math.min(i, 5));
      container.append(c);
    });
    const left = list.length - shown.length;
    if (left) container.append(moreStack(list[shown.length], left, opts.from, () => {
      const at = limits[key];
      limits[key] += MORE;
      fill(container, list, emptyText, { ...opts, from: left });
      const added = [...container.querySelectorAll('.job')].slice(at);
      // The new cards come up out of the stack, one behind another.
      added.forEach((c, n) => { if (moving() && n < 6) c.animate([{ opacity: 0, transform: `translateY(${-60 - n * 26}px) scale(.94)` }, { opacity: 1, transform: 'none' }], { duration: 300, delay: n * 40, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }); });
      added[0]?.querySelector('.job-open').focus({ preventScroll: true });
      announce(`${added.length} more roles`);
    }));
    if (performance.now() < animateUntil) {
      container.classList.add('enter');
      setTimeout(() => container.classList.remove('enter'), 1100);
    }
  }

  // ---------- one role in full ----------
  const roleBox = $('role');
  function closeRole(quick) {
    const id = role.job?.id;
    if (!id) return;
    if (roleBox.classList.contains('pane')) {
      flip(document.querySelector('.view:not([hidden])'), () => { roleBox.close(); markReading(); });
      if (quick !== true) { const c = cardOf(id); c?.scrollIntoView({ block: 'nearest' }); (c?.querySelector('.job-open') || c?.closest('.peek-item'))?.focus({ preventScroll: true }); }
      return;
    }
    if (quick === true) roleBox.close(); else grow(roleBox, () => roleBox.close(), () => cardOf(id));
  }
  // The card whose role is open in the pane.
  function markReading() {
    const id = roleBox.classList.contains('pane') && role.job?.id;
    document.querySelectorAll('.card.reading').forEach((c) => c.classList.remove('reading'));
    if (id) document.querySelectorAll(`.job[data-id="${CSS.escape(id)}"]`).forEach((c) => c.classList.add('reading'));
  }
  // What to know before applying: the closing date, and any sponsorship or pay warning in full.
  function notesFor(j) {
    const p = profileOf(), notes = [];
    if (j.expires && j.expires >= dayKey()) notes.push(`Closes ${shortDate(j.expires)}.`);
    if (j.locations?.length > 1) notes.push(`Also in ${j.locations.length - 1} other place${j.locations.length > 2 ? 's' : ''}: ${j.locations.slice(1, 6).map((x) => x.replace(/^Near /, '')).join(', ')}${j.locations.length > 6 ? ' and more' : ''}.`);
    if (p.needsSponsorship) notes.push(...visaOf(j).notes);
    else if (j.duties) notes.push(`The title does not say it, but the duties read like ${j.duties.as} work: ${j.duties.signs.join(', ')}.`);
    if (payIsEstimate(j)) notes.push('The advert gives no pay. Adzuna estimated the figure shown.');
    if (belowMinimumWage(j, thresholds)) notes.push(`The pay works out below ${money(thresholds.minimumWage.over21)} an hour, the over-21 minimum. Part-time hours can make this wrong.`);
    return notes;
  }
  const role = rolePage(roleBox, {
    close: () => closeRole(),
    view: (j) => { const { main, alt } = salaryParts(j); return { pay: main, hourly: alt, chips: chipsFor(j), reasons: j.reasons || [], notes: notesFor(j), tracked: tracker[j.id]?.status || '' }; },
    onApply: (j) => openApply(j),
    onStatus: (btn, j) => statusMenu(btn, j, (v) => { if (v === 'Not interested') closeRole(true); }),
  });
  function openRole(j, from) {
    if (desk.matches) {
      const fresh = !roleBox.open;
      role.open(j, shortDate(j.posted));
      markReading();
      if (fresh && tab !== 'all') from?.scrollIntoView({ block: 'nearest' });   // the list has just become narrower
      return;
    }
    roleBox.classList.toggle('grows', canGrow());
    grow(from, () => role.open(j, shortDate(j.posted)), () => roleBox);
  }

  // ---------- the day's picks ----------
  let scope = null;
  let picks = [];
  let row = null;
  // Everything needed to decide whether to read on. Apply waits on the details page.
  function pickCard(j, why) {
    // Employer and place on the left, pay on the right, so the card stays wider than it is tall.
    const [payTop, payNext] = payPair(j);
    return el('article', { class: 'peek-card', 'data-id': j.id },
      el('p', { class: 'why-pick' }, el('em', { text: why }), el('b', { text: j.score.toFixed(1), title: 'Fit out of 5' })),
      el('h2', { text: j.title }),
      el('div', { class: 'peek-mid' },
        el('div', {}, el('p', { class: 'co', text: j.company }), el('p', { class: 'where', text: j.location || 'UK' })),
        el('p', { class: 'pay' }, el('strong', { text: payTop }), el('small', { text: payNext }))),
      el('p', { class: 'because', text: because(j) }));
  }
  const picksLeft = () => picks.filter((p) => !tracker[p.id]);
  // Remembers which cards have been in the middle, so a fresh feed swaps the others first.
  function looked(id) {
    const now = store.get('sr.picks', null);
    if (document.hidden || tab !== 'today' || !now || now.seen?.includes(id)) return;
    store.set('sr.picks', { ...now, seen: [...(now.seen || []), id] });
  }

  function renderPicks() {
    if (!feed.length) return;
    const saved = store.get('sr.picks', null);
    const p = profileOf();
    const now = picksFor(`${dayKey()} ${searchKey(p)}${cvPart()}`, saved, jobs, { skip: (j) => Boolean(tracker[j.id]) || isNarrow(j), isRecruiter, lanes: [...(jobs.some((j) => j.fits) ? [CV_LANE] : []), ...lanesFor(p, rules), ...SHARED_LANES], good: p.roles.length ? 3 : 2.5, stamp: meta.updated });
    const arrived = now !== saved && (now.day !== saved?.day || now.joined > 0);   // new picks start from the first card
    if (now !== saved) store.set('sr.picks', now);
    picks = now.picks.map((p) => ({ ...p, job: jobs.find((j) => j.id === p.id) })).filter((p) => p.job);
    const left = picksLeft();
    const words = partOfDay(new Date().getHours());
    scope?.show(picks.map((p) => ({ score: p.job.score, done: Boolean(tracker[p.id]) })));
    $('picks-head').hidden = false;
    $('picks-head').textContent = greeting(store.get('sr.name', ''));
    row?.show(left.map((p) => ({ id: p.id, name: `${p.why}, fit ${p.job.score.toFixed(1)}. ${p.job.title}, ${p.job.company}, ${p.job.location || 'UK'}. ${salaryParts(p.job).main}`, node: pickCard(p.job, p.why) })), { first: arrived });
    $('picks-done').hidden = Boolean(left.length || !picks.length);
    $('picks-done').textContent = words.done;
  }

  function renderToday() {
    renderPicks();
    const shown = new Set(picks.map((p) => p.id));
    const found = applyNear(todayJobs().filter((j) => !shown.has(j.id)));
    if (tab === 'today') renderNearNote(found);
    countTo($('today-n'), found.list.length);
    $('today-head').hidden = !feed.length;
    fill($('today-list'), found.list, !feed.length ? 'You are offline. Connect once to load the roles.' : jobs.length ? `Nothing else new today. ${jobs.length.toLocaleString('en-GB')} role${jobs.length === 1 ? ' matches' : 's match'} your search.` : 'No roles match your search yet. Try fewer words, more places or a lower pay floor.', { key: 'today' });
    // A quiet day still leads somewhere: to the roles that match, or to the search itself.
    if (feed.length && !found.list.length) $('today-list').append(el('button', { type: 'button', class: 'btn quiet-day', onclick: () => (jobs.length ? show('all') : openSetup()) }, document.createTextNode(jobs.length ? 'See all matches' : 'Change my search')));
    $('today-list').removeAttribute('aria-busy');
  }

  // Measured to the nearest town the advert names, the same ones the map shows.
  const townCache = new Map();
  function milesTo(j) {
    if (!townCache.has(j.id)) townCache.set(j.id, (j.locations?.length ? j.locations : [j.location]).map((l) => townOf(l, places)).filter(Boolean));
    const towns = townCache.get(j.id);
    return towns.length ? Math.min(...towns.map((t) => milesBetween(where, t.at))) : null;
  }
  const nearActive = () => Boolean(near.on && where && places);
  const distanceOf = (j) => {
    if (j.workMode === 'remote') return 1e6;               // remote roles have no distance, so they follow the nearby ones
    const d = milesTo(j);
    return d === null ? Infinity : d;
  };

  // Applies Near me to a list: drops what is too far or cannot be placed, then sorts nearest first.
  function applyNear(list) {
    if (!nearActive()) return { list, tooFar: 0, unplaced: 0 };
    let tooFar = 0, unplaced = 0;
    const kept = list.filter((j) => {
      if (j.workMode === 'remote') return true;
      const d = milesTo(j);
      if (d === null) { unplaced += 1; return false; }
      if (d > near.miles) { tooFar += 1; return false; }
      return true;
    });
    const sorted = kept.map((j, i) => [j, i]).sort((a, b) => distanceOf(a[0]) - distanceOf(b[0]) || a[1] - b[1]).map((x) => x[0]);
    return { list: sorted, tooFar, unplaced };
  }

  function renderNearNote(counts = {}) {
    $('near-row').hidden = !near.on && !nearNote;           // a refusal stays visible even though the filter is off
    $('f-near').checked = near.on;
    $('f-miles').value = String(near.miles);
    $('f-miles').parentElement.hidden = !near.on;
    if (nearNote) { $('near-note').textContent = nearNote; return; }
    if (!near.on) { $('near-note').textContent = ''; return; }
    if (!where) { $('near-note').textContent = 'Waiting for your location.'; return; }
    const bits = ['Straight-line distance. Your location stays on this device.'];
    if (counts.tooFar) bits.push(`${counts.tooFar} further away.`);
    if (counts.unplaced) bits.push(`${counts.unplaced} with no clear place.`);
    $('near-note').textContent = bits.join(' ');
  }
  let nearNote = '';

  async function loadPlaces() {
    if (places) return places;
    try {
      const r = await fetch('data/places.json');
      if (r.ok) places = await r.json();
    } catch { /* offline */ }
    return places;
  }

  // Asks the phone where it is. The answer is rounded to about 1 km and kept only on this device.
  function locate({ quiet = false } = {}) {
    return new Promise((resolve) => {
      if (!('geolocation' in navigator)) { nearNote = 'This browser cannot share a location.'; resolve(false); return; }
      if (!quiet || !where) { nearNote = 'Finding your location…'; renderNearNote(); }
      navigator.geolocation.getCurrentPosition((pos) => {
        where = [Math.round(pos.coords.latitude * 100) / 100, Math.round(pos.coords.longitude * 100) / 100];
        store.set('sr.where', where);
        nearNote = '';
        resolve(true);
      }, (err) => {
        if (quiet && where) { nearNote = ''; resolve(false); return; }   // keep the last position
        nearNote = err.code === 1
          ? 'Location is off for this app. On iPhone, open Settings, Privacy and Security, Location Services, then allow it for Safari Websites.'
          : 'Could not find your location. Try again outdoors or with Wi-Fi on.';
        resolve(false);
      }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 });
    });
  }

  async function setNear(on) {
    near = { ...near, on };
    store.set('sr.near', near);
    if (on) {
      await loadPlaces();
      if (!places) { near.on = false; store.set('sr.near', near); nearNote = 'The place list did not load. Check your connection.'; renderNearNote(); return; }
      if (!(await locate()) && !where) { near.on = false; store.set('sr.near', near); renderNearNote(); return; }
    } else nearNote = '';
    sortBy = on ? 'near' : sortBy === 'near' ? 'fit' : sortBy;
    store.set('sr.sort', sortBy);
    limits.all = limits.today = FIRST;
    replay();
    render();
  }

  // ---------- all roles: filters, order, list or map ----------
  const pay = store.get('sr.pay', null) || {};
  if (!(pay.lo < pay.hi)) { pay.lo = 20000; pay.hi = 100000; }
  let payUi = null;
  let sortBy = store.get('sr.sort', 'fit');
  let layout = 'list';
  let pickedPlace = null;
  const topPay = (j) => j.salaryMax || j.salaryMin || 0;
  const SORTS = {
    fit: { label: 'Best fit', by: (a, b) => (b.score ?? 0) - (a.score ?? 0) || (b.fits?.length || 0) - (a.fits?.length || 0) || (b.posted > a.posted ? 1 : b.posted < a.posted ? -1 : 0) },
    new: { label: 'Newest', by: (a, b) => (b.posted > a.posted ? 1 : b.posted < a.posted ? -1 : 0) || (b.score ?? 0) - (a.score ?? 0) },
    pay: { label: 'Highest pay', by: (a, b) => topPay(b) - topPay(a) || (b.score ?? 0) - (a.score ?? 0) },
    near: { label: 'Nearest', by: (a, b) => distanceOf(a) - distanceOf(b) || (b.score ?? 0) - (a.score ?? 0) },
  };
  const sortNow = () => (sortBy === 'near' && !nearActive() ? 'fit' : sortBy);
  let kind = 'all';                     // kind of work
  const filtersChanged = () => { limits.all = FIRST; renderAll(); };

  function renderAll() {
    const q = $('q').value.trim().toLowerCase();
    const minScore = Number($('f-score').value);
    $('f-score-out').textContent = minScore.toFixed(1);
    $('pay-now').textContent = payLabel(pay);
    $('pay-note').textContent = isOpen(pay) ? '' : 'Roles with no stated pay are left out.';
    const on = [$('f-sponsor').checked, $('f-remote').checked, near.on, kind !== 'all', !isOpen(pay), minScore > 0].filter(Boolean).length;
    $('filter-n').hidden = !on;
    $('filter-n').textContent = on;
    $('filter-btn').setAttribute('aria-label', on ? `Filters, ${on} on` : 'Filters');
    renderKinds();
    const kept = jobs.filter((j) => {
      if (isHidden(j)) return false;
      if (q && !(`${j.title} ${j.company}`.toLowerCase().includes(q))) return false;
      if ($('f-sponsor').checked && j.sponsorLicence !== 'licensed') return false;
      if ($('f-remote').checked && j.workMode === 'onsite') return false;
      if (kind !== 'all' && familyOf(j) !== kind) return false;
      return payFits(j, pay) && j.score >= minScore;
    });
    const near2 = applyNear(kept);
    const list = [...near2.list].sort(SORTS[sortNow()].by);
    if (tab !== 'today') renderNearNote(near2);
    countTo($('all-n'), list.length);
    $('all-of').textContent = list.length === 1 ? ' role' : ' roles';
    clearTimeout(renderAll.say);
    if (tab === 'all') renderAll.say = setTimeout(() => announce(`${list.length} roles`), 700);
    renderPlaces(list);
    renderWhy();
  }

  const KINDS = { all: 'All', analyst: 'Analyst', 'support-care': 'Care', 'service-admin': 'Service and admin', warehouse: 'Warehouse', 'hospitality-retail': 'Hospitality and retail' };
  function renderKinds() {
    const counts = { all: 0 };
    for (const j of jobs) if (!isHidden(j)) { counts.all += 1; counts[familyOf(j)] = (counts[familyOf(j)] || 0) + 1; }
    if (kind !== 'all' && !counts[kind]) kind = 'all';
    const shown = Object.keys(KINDS).filter((k) => counts[k]);
    $('kinds-box').hidden = shown.length < 3;             // with one kind there is nothing to choose
    $('kinds').replaceChildren(...shown.map((k) => el('button', { type: 'button', class: 'kind', 'data-kind': k, 'aria-pressed': String(kind === k), onclick: () => { kind = k; filtersChanged(); $('kinds').querySelector(`[data-kind="${k}"]`)?.focus({ preventScroll: true }); } }, document.createTextNode(KINDS[k]), el('b', { text: counts[k].toLocaleString('en-GB') }))));
  }

  const WHY = {
    words: (n) => `${n} hidden by your words to hide`,
    sponsorship: (n) => `${n} hidden because the advert says it will not sponsor`,
    pay: (n) => `${n} hidden by your pay floor`,
    place: (n) => `${n} are outside your places`,
    licence: (n) => `${n} are not on the sponsor list`,
    recruiter: (n) => `${n} are from recruiters`,
  };
  // Explains the gap between the feed and the roles shown.
  function renderWhy() {
    const p = profileOf(), x = explainFilters(feed, p), gone = x.total - x.shown;
    $('why').hidden = !gone || (layout === 'map' && !desk.matches);
    const matching = x.total - x.hidden.roles;
    const lines = [`${x.total} roles in the feed, across all kinds of work`, p.roles.length ? `${matching} have a title that matches ${p.roles.join(', ')}${p.similarTitles !== false ? ' or similar titles' : ''}` : `${matching} match, because you set no roles`];
    for (const step of Object.keys(WHY)) if (x.hidden[step]) lines.push(WHY[step](x.hidden[step]));
    lines.push(`${x.shown} shown`);
    $('why-list').replaceChildren(...lines.map((t) => el('li', { text: t })));
    $('why-summary').textContent = `Why ${gone} of ${x.total} roles are hidden`;
  }

  function renderSummary() {
    const p = profileOf();
    $('search-summary').textContent = !profile ? 'Not set up yet' : [p.roles.length ? p.roles.join(', ') : 'Any role', p.regions.length ? p.regions.join(', ') : 'UK-wide', p.needsSponsorship ? 'needs sponsorship' : ''].filter(Boolean).join(' · ');
    const w = thresholds?.minimumWage;
    $('threshold-note').textContent = rules ? `Visa rules checked ${shortDate(rules.checked)} ${rules.checked.slice(0, 4)}. Most roles need at least ${gbp(rules.general)} a year, or ${gbp(rules.reduced)} for some under-26s and recent graduates. Many jobs need more, and some job types are closed. The job code is our guess from the title, so confirm it with the employer.${w ? ` Minimum wage: ${money(w.over21)} an hour for over-21s, from ${shortDate(w.asOf)} ${w.asOf.slice(0, 4)}.` : ''}` : '';
  }

  // The list, or the map with the roles for the pin that was tapped.
  let groups = [];
  function renderPlaces(list) {
    const split = desk.matches, onMap = !split && layout === 'map';     // on a wide screen the map stays beside the list
    $('map-box').hidden = !onMap && !split;
    const label = onMap ? (pickedPlace || 'All places') : SORTS[sortNow()].label;
    $('sort').firstElementChild.textContent = label;
    $('sort').setAttribute('aria-label', `${onMap ? 'Place' : 'Sort'}: ${label}`);
    if (split) {
      if (tab === 'all' && !places) loadPlaces().then((ok) => { if (ok && desk.matches) renderAll(); });
      groups = tab === 'all' && places ? drawMap($('map'), { jobs: list, places, where: near.on ? where : null, picked: pickedPlace, onPick: pickPlace }) : [];
      const at = groups.find((g) => g.name === pickedPlace);
      $('place-head').hidden = !at;
      if (at) $('place-head').replaceChildren(el('span', { text: `${at.name} area, ${at.jobs.length} role${at.jobs.length === 1 ? '' : 's'}` }), el('button', { type: 'button', class: 'btn', text: 'Show all places', onclick: () => pickPlace(null) }));
      const here = at && new Set(at.jobs);
      fill($('list-all'), here ? list.filter((j) => here.has(j)) : list, 'No roles match these filters.', { key: 'all' });
      markReading();
      return;
    }
    if (!onMap) { $('place-head').hidden = true; fill($('list-all'), list, 'No roles match these filters.', { key: 'all' }); return; }
    if (tab !== 'all') return;
    if (!places) { $('map').replaceChildren(el('p', { class: 'empty', text: 'Loading the map' })); $('list-all').replaceChildren(); return; }
    groups = drawMap($('map'), { jobs: list, places, where: near.on ? where : null, picked: pickedPlace, onPick: pickPlace });
    const group = groups.find((g) => g.name === pickedPlace);
    $('place-head').hidden = !group;
    if (!group) { $('list-all').replaceChildren(); return; }
    $('place-head').textContent = `${group.name} area, ${group.jobs.length} role${group.jobs.length === 1 ? '' : 's'}`;
    const inGroup = new Set(group.jobs);
    fill($('list-all'), list.filter((j) => inGroup.has(j)), '', { key: 'all' });
  }
  function pickPlace(name) {
    pickedPlace = name || null;
    limits.all = FIRST;
    renderAll();
    if (name) { $('place-head').scrollIntoView({ behavior: moving() ? 'smooth' : 'auto', block: 'start' }); $('place-head').focus({ preventScroll: true }); }
  }

  async function setLayout(name) {
    layout = name;
    pickedPlace = null;
    limits.all = FIRST;
    $('map').replaceChildren();
    $('layout').replaceChildren(icon(name === 'map' ? 'list' : 'map'));
    $('layout').setAttribute('aria-label', name === 'map' ? 'Show as a list' : 'Show on a map');
    renderAll();
    if (name === 'map' && !places) {
      await loadPlaces();
      if (places) renderAll(); else $('map').replaceChildren(el('p', { class: 'empty', text: 'The map did not load. Check your connection.' }));
    }
  }

  let stage = 'Applied';   // the bar chosen in the Tracker chart
  function renderTracker() {
    const c = $('view-tracker');
    c.replaceChildren();
    if (tab !== 'tracker') return;   // drawn when the tab opens
    const entries = Object.values(tracker).filter((t) => t.status !== 'Not interested');
    if (!entries.length) { c.append(el('p', { class: 'empty', text: 'Nothing tracked yet. Choose a status on any role.' })); return; }
    const has = (s) => entries.some((t) => t.status === s);
    if (!has(stage)) stage = ['Applied', 'Interview', 'Offer', 'Saved', 'Rejected'].find(has);
    const list = el('div', { class: 'track-list' });
    c.append(el('div', { class: 'track-side' }, ...trackerSummary(tracker, {
      stage,
      onStage: (s) => { stage = s; renderTracker(); $('view-tracker').querySelector('.bars [aria-pressed="true"]')?.focus({ preventScroll: true }); },
      onFollowed: (t) => {
        const id = t.job.id;
        tracker[id] = { ...tracker[id], followed: dayKey() };
        saveTracker();
        toast('Follow-up noted', { undone: 'Changed back', undo: () => { const { followed, ...rest } = tracker[id]; tracker[id] = rest; saveTracker(); } });
      },
      onOpen: (j, from) => openRole(jobs.find((x) => x.id === j.id) || j, from),
    })), list);
    // Prefer the live job so scores refresh, fall back to the saved snapshot if it has expired.
    for (const t of entries.filter((x) => x.status === stage)) list.append(card(jobs.find((j) => j.id === t.job.id) || t.job));
  }

  function updateBadges() {
    const fresh = todayJobs().filter((j) => !seen.has(j.id)).length;
    const n = $('n-today');
    n.hidden = !fresh || tab === 'today';
    n.textContent = fresh;
    const active = Object.values(tracker).filter((t) => ['Applied', 'Interview', 'Offer'].includes(t.status)).length;
    $('n-tracker').hidden = !active;
    $('n-tracker').textContent = active;
    if ('setAppBadge' in navigator) {
      (fresh ? navigator.setAppBadge(fresh) : navigator.clearAppBadge()).catch(() => {});
    }
  }

  function render() {
    dismissMenu();
    renderToday();
    renderAll();
    renderTracker();
    renderSummary();
    updateBadges();
    role.refresh();
    markReading();
  }

  // ---------- add a role by link ----------
  let register;   // the packed sponsor register: an ArrayBuffer, null when it cannot be loaded, undefined until tried
  async function loadRegister() {
    if (register !== undefined) return register;
    try { const r = await fetch('data/register.bin'); register = r.ok ? await r.arrayBuffer() : null; } catch { register = null; }
    return register;
  }

  function openAdd(prefill = {}) {
    $('a-url').value = prefill.url || '';
    $('a-title').value = prefill.title || '';
    $('a-company').value = '';
    $('a-place').value = '';
    $('a-note').textContent = '';
    $('add-form').querySelectorAll('.field-err').forEach((n) => { n.textContent = ''; });
    $('add-form').querySelectorAll('[aria-invalid]').forEach((n) => n.removeAttribute('aria-invalid'));
    if (prefill.url) fillFromLink();
    const d = $('add-dialog');
    if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); } else d.setAttribute('open', '');
  }

  // A LinkedIn link names the job and the employer. Other links name only the site.
  function fillFromLink() {
    const g = guessFromUrl($('a-url').value);
    if (!g) { $('a-note').textContent = ''; return; }
    const said = [];
    if (g.title && !$('a-title').value) { $('a-title').value = g.title; said.push('title'); }
    if (g.company && !$('a-company').value) { $('a-company').value = g.company; said.push('employer'); }
    $('a-note').textContent = said.length ? `The link gave the ${said.join(' and ')}. Check ${said.length > 1 ? 'them' : 'it'} against the advert.` : `${g.source} does not share the job details in its links. Add the title and employer.`;
  }

  $('add-role').addEventListener('click', () => openAdd());
  $('add-close').addEventListener('click', () => $('add-dialog').close());
  $('a-url').addEventListener('input', fillFromLink);
  $('a-paste').addEventListener('click', async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      const url = /https:\/\/\S+/.exec(text)?.[0];
      if (!url) { $('a-note').textContent = 'The clipboard holds no link. Copy the job link first.'; return; }
      $('a-url').value = url;
      fillFromLink();
    } catch { $('a-note').textContent = 'Your device did not allow pasting. Press and hold in the link box instead.'; }
  });

  $('add-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const link = $('a-url').value.trim();
    if (!link) { fault($('a-url'), 'Add the link to the advert.'); return; }
    if (!/^https:\/\/[^\s.]+\.\S+$/i.test(link)) { fault($('a-url'), 'This needs to be a link that starts with https.'); return; }
    if (!$('a-title').value.trim()) { fault($('a-title'), 'Add the job title.'); return; }
    if (!$('a-company').value.trim()) { fault($('a-company'), 'Add the employer.'); return; }
    const today = dayKey();
    const job = manualJob({ url: $('a-url').value.trim(), title: $('a-title').value, company: $('a-company').value, location: $('a-place').value }, today, await loadRegister());
    if (!/^https:\/\//.test(job.url)) { fault($('a-url'), 'This needs to be a link that starts with https.'); return; }
    const already = tracker[job.id];
    if (!tracker[job.id]) {
      tracker[job.id] = { status: 'Saved', job: { ...job, ...scoreJob(job, profileOf(), thresholds, rules) } };
      store.set('sr.tracker', tracker);
    }
    $('add-dialog').close();
    render();
    show('tracker');
    toast(already ? `Already in your Tracker as ${already.status}` : 'Saved to your Tracker');
  });

  // A link handed to the app: ?add=<link>, or what the Android share sheet sends (url, text and title).
  function takeSharedLink() {
    const q = new URLSearchParams(location.search);
    const fromText = (t) => /https:\/\/\S+/.exec(t || '')?.[0];
    const url = fromText(q.get('add')) || fromText(q.get('url')) || fromText(q.get('text'));
    if (!url) return false;
    history.replaceState(null, '', location.pathname);
    openAdd({ url, title: q.get('title') || '' });
    return true;
  }

  // ---------- setting up a search ----------
  function openSetup() {
    const p = profileOf(), w = thresholds?.minimumWage;
    $('setup-close').hidden = !profile;
    $('s-name').value = store.get('sr.name', '');
    $('s-roles').value = p.roles.join(', ');
    $('s-exclude').value = p.exclude.join(', ');
    $('s-floor').value = p.salaryFloor || '';
    $('s-hfloor').value = p.hourlyFloor || w?.over21 || '';
    $('wage-hint').textContent = w ? `Minimum wage from ${shortDate(w.asOf)} ${w.asOf.slice(0, 4)}: ${money(w.over21)} for 21 and over, ${money(w.age18to20)} for 18 to 20, ${money(w.under18)} for under 18. Check gov.uk.` : '';
    $('s-lo').value = p.salaryTarget?.[0] || '';
    $('s-hi').value = p.salaryTarget?.[1] || '';
    $('s-regions').value = p.regions.join(', ');
    for (const [id, v] of [['s-remote', p.includeRemote], ['s-sponsor', p.needsSponsorship], ['s-licensed', p.licensedOnly], ['s-similar', p.similarTitles !== false], ['s-agencies', p.hideAgencies]]) $(id).checked = v;
    if (!$('setup').open) $('setup').showModal();
    $('setup').scrollTop = 0;
  }
  $('setup-close').addEventListener('click', () => $('setup').close());
  $('edit-search').addEventListener('click', openSetup);
  $('widen').addEventListener('click', openSetup);
  $('setup-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const lo = num($('s-lo').value), hi = num($('s-hi').value);
    if (lo && hi && lo > hi) { fault($('s-hi'), 'This needs to be more than the first figure.'); return; }
    const words = (id) => list($(id).value).map((x) => x.toLowerCase());
    profile = {
      roles: words('s-roles'), exclude: words('s-exclude'), regions: words('s-regions'),
      salaryFloor: num($('s-floor').value), hourlyFloor: num($('s-hfloor').value), salaryTarget: lo && hi ? [lo, hi] : null,
      includeRemote: $('s-remote').checked, needsSponsorship: $('s-sponsor').checked, licensedOnly: $('s-licensed').checked,
      hideAgencies: $('s-agencies').checked, similarTitles: $('s-similar').checked,
    };
    store.set('sr.profile', profile);
    store.set('sr.name', $('s-name').value.trim());
    $('setup').close();
    kind = 'all';
    limits.all = limits.today = FIRST;
    match();
    replay();
    render();
    show('today');
    toast(`${jobs.length.toLocaleString('en-GB')} role${jobs.length === 1 ? '' : 's'} match your search`);
  });

  const PAGE_TITLES = { today: 'Today', all: 'All roles', tracker: 'Tracker', settings: 'Settings' };

  const TAB_ORDER = ['today', 'all', 'tracker', 'settings'];
  function show(name) {
    dismissMenu();
    const forward = TAB_ORDER.indexOf(name) >= TAB_ORDER.indexOf(tab);
    const changed = name !== tab;
    if (changed && roleBox.classList.contains('pane')) closeRole(true);
    tab = name;
    for (const b of document.querySelectorAll('.tabs button')) {
      b.classList.toggle('on', b.dataset.tab === name);
      if (b.dataset.tab === name) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
    for (const v of document.querySelectorAll('.view')) {
      const on = v.id === `view-${name}`;
      v.hidden = !on;
      v.classList.remove('fade-in');
      if (on && changed) { v.style.setProperty('--from', forward ? '32px' : '-32px'); void v.offsetWidth; v.classList.add('fade-in'); }
    }
    const slot = name === 'today' ? $('today-slot') : name === 'all' ? $('all-slot') : null;
    if (slot && $('near-box').parentElement !== slot) slot.append($('near-box'));   // one Near me control, shown in whichever tab is open
    $('page-title').textContent = PAGE_TITLES[name] || name;
    if (name === 'today') {
      todayJobs().forEach((j) => seen.add(j.id));
      store.set('sr.seen', [...seen].slice(-500));
    }
    if (name === 'tracker') renderTracker();
    if (name === 'all') renderAll();
    updateBadges();
    window.scrollTo(0, 0);
  }

  async function load() {
    let changed = true;
    try {
      const [res, figures, visa] = await Promise.all([fetch('data/jobs.json', { cache: 'no-cache' }), fetch('data/thresholds.json', { cache: 'no-cache' }).catch(() => null), fetch('data/visa-rules.json', { cache: 'no-cache' }).catch(() => null)]);
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      changed = data.updated !== meta.updated;
      if (!changed && didFirstRender) return 'same';
      feed = collapseDuplicates((data.jobs || []).map(rereadStored).map(readable)).map(normalisePay);
      if (figures?.ok) thresholds = await figures.json();
      if (visa?.ok) rules = await visa.json();
      meta = data;
      match();
      const when = new Date(data.updated).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      $('updated').textContent = `Roles last updated ${when}`
        + (data.sponsorRegisterChecked ? '' : ' · sponsor check pending');
    } catch {
      $('updated').textContent = feed.length ? 'Offline. Showing the last roles loaded.' : '';
      if (didFirstRender) return 'offline';
    }
    if (!didFirstRender) { didFirstRender = true; replay(); }
    render();
    return 'new';
  }
  async function refresh() {
    scope.sweep();
    const [got] = await Promise.all([load(), near.on ? locate({ quiet: true }).then(() => render()) : null, new Promise((r) => { setTimeout(r, 600); })]);
    if (got === 'offline') toast('You are offline. Try again when connected.', { error: true });
    else toast(got === 'same' ? 'Up to date' : 'New roles loaded');
  }

  function exportTracker() {
    const blob = new Blob([JSON.stringify(tracker, null, 1)], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: 'sponsor-radar-tracker.json' });
    document.body.append(a); a.click(); a.remove();
  }

  function importTracker(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        let found = 0;
        for (const [id, t] of Object.entries(data)) {
          if (t && STATUSES.includes(t.status) && t.job && typeof t.job.title === 'string') { tracker[id] = t; found += 1; }
        }
        if (!found) throw new Error('no roles');
        store.set('sr.tracker', tracker);
        render();
        toast('Tracker imported');
      } catch { toast('That file is not a Sponsor Radar export. Choose sponsor-radar-tracker.json.', { error: true }); }
    };
    reader.readAsText(file);
  }

  // ---------- Apply flow ----------
  const getCv = () => savedCv('sr.cv')?.text || '';
  // A saved CV with different skills brings new picks the same day.
  const cvPart = () => { const cv = savedCv('sr.cv'); return cv?.stamp ? ` cv:${skillsIn(cv.text).join('|')}` : ''; };

  // The sheet lives in scripts/apply-sheet.mjs, shared with Job Radar. There is no API key here, so documents are written through copy and paste.
  showWriter('sr');
  let openSheet = null;
  let openId = null;
  // Back from Apply lands on the details, unless that role is now sent or Apply moved on to the next one.
  $('apply').addEventListener('close', () => { const j = role.job; if (j && (j.id !== openId || tracker[j.id]?.status === 'Applied')) closeRole(true); });
  const sheet = $('apply');
  // Next best role that has no status yet, offered after an application is sent.
  const nextRole = (j) => picks.map((p) => p.job).find((x) => x.id !== j.id && !tracker[x.id]) || [...jobs].sort(SORTS.fit.by).find((x) => x.id !== j.id && !tracker[x.id]);
  function celebrate(j) {
    const box = $('sent');
    const next = nextRole(j);
    box.hidden = false;
    box.classList.remove('play'); void box.offsetWidth; box.classList.add('play');
    $('sent-text').textContent = `Sent to ${j.company}. Follow up in a week if you hear nothing.`;
    $('sent-next').hidden = !next;
    if (next) { $('sent-next').textContent = `Open next: ${next.title}`; $('sent-next').onclick = () => { sheet.addEventListener('close', () => openRole(next), { once: true }); sheet.close(); }; }
  }
  function openApply(j, from = null) {
    if (!openSheet) {
      openSheet = initApplySheet({
        prefix: 'jr',
        getCv,
        describe: (x) => ({ title: x.title, company: x.company, location: `${x.location || 'UK'}${x.workMode && x.workMode !== 'onsite' ? ` (${x.workMode})` : ''}`, pay: salaryText(x), url: x.url, recruiter: isRecruiter(x) }),
        markApplied: (x) => { setStatus(jobs.find((j) => j.id === x.id) || x, 'Applied', { quiet: true }); celebrate(x); },
        busy,
        copied,
        closeWith: (close) => { if (roleBox.open) close(); else grow(sheet, close, () => cardOf(openId)); },
        appliedOn: (x) => tracker[x.id]?.applied || null,
      });
    }
    $('sent').hidden = true;
    openId = j.id;
    sheet.classList.toggle('grows', canGrow() && Boolean(from));
    grow(sheet.open ? null : from, () => openSheet({ ...j, summary: advertOf(j) }), () => sheet);
  }

  // CV in Settings: attach a file or paste the text. Scores and picks follow the skills in it.
  const cvUi = cvPanel({ own: 'sr.cv', toast, busy, search: (text) => searchWithCv({ text, load, roles: () => feed, match, matched: () => jobs.filter((j) => j.fits).length, home: () => { limits.all = FIRST; render(); show('today'); $('picks-head').focus({ preventScroll: true }); } }), changed: () => { match(); if (didFirstRender) render(); } });

  // ---------- appearance: match the phone, or choose light or dark ----------
  // The saved value is a plain string, because the script in the page head reads it before anything else runs.

  const rootEl = document.documentElement;
  const phoneDark = window.matchMedia('(prefers-color-scheme: dark)');
  const readTheme = () => { try { const t = localStorage.getItem('sr.theme'); return t === 'light' || t === 'dark' ? t : 'auto'; } catch { return 'auto'; } };

  // The browser bar takes its colour from the header paint, so it follows whichever theme is showing.
  function syncThemeColour() {
    const meta = document.querySelector('meta[name="theme-color"]');
    const colour = getComputedStyle(rootEl).getPropertyValue('--top').trim();
    if (meta && colour) meta.setAttribute('content', colour);
  }

  function applyTheme(choice) {
    if (choice === 'light' || choice === 'dark') rootEl.setAttribute('data-theme', choice); else rootEl.removeAttribute('data-theme');
    syncThemeColour();
  }

  const showValues = () => { for (const [id, name] of [['val-theme', 'theme']]) $(id).textContent = document.querySelector(`input[name="${name}"]:checked`)?.nextElementSibling.textContent || ''; };
  applyTheme(readTheme());
  document.querySelectorAll('input[name="theme"]').forEach((r) => {
    r.checked = r.value === readTheme();
    r.addEventListener('change', () => {
      if (!r.checked) return;
      try { if (r.value === 'auto') localStorage.removeItem('sr.theme'); else localStorage.setItem('sr.theme', r.value); } catch { /* private mode */ }
      applyTheme(r.value);
      showValues();
    });
  });
  phoneDark.addEventListener('change', syncThemeColour);   // matters when the choice is "match my phone"
  // Motion: plays when the phone allows it, or always when chosen here.
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const readMotion = () => { try { return localStorage.getItem('sr.motion') === 'on' ? 'on' : 'auto'; } catch { return 'auto'; } };
  function applyMotion() {
    if (readMotion() === 'on' || !reduceMotion.matches) rootEl.setAttribute('data-motion', 'on'); else rootEl.removeAttribute('data-motion');
  }
  applyMotion();
  reduceMotion.addEventListener('change', applyMotion);
  document.querySelectorAll('input[name="motion"]').forEach((r) => {
    r.checked = r.value === readMotion();
    r.addEventListener('change', () => {
      if (!r.checked) return;
      try { if (r.value === 'auto') localStorage.removeItem('sr.motion'); else localStorage.setItem('sr.motion', r.value); } catch { /* private mode */ }
      applyMotion();
      showValues();
      row.refresh();
      replay();
    });
  });
  showValues();

  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => show(b.dataset.tab)));
  ['q', 'f-sponsor', 'f-remote', 'f-score'].forEach((id) => $(id).addEventListener('input', filtersChanged));
  payUi = payControl($('pay-range'), pay, () => { store.set('sr.pay', pay); filtersChanged(); });
  $('sort').addEventListener('click', () => {
    if (layout === 'map' && !desk.matches) {
      openMenu($('sort'), [{ value: '', label: 'All places', on: !pickedPlace }, ...groups.map((g) => ({ value: g.name, label: `${g.name} (${g.jobs.length})`, on: g.name === pickedPlace }))], pickPlace, 'Place');
      return;
    }
    openMenu($('sort'), Object.entries(SORTS).filter(([k]) => k !== 'near' || nearActive()).map(([value, x]) => ({ value, label: x.label, on: value === sortNow() })), (v) => {
      sortBy = v;
      store.set('sr.sort', v);
      flip($('list-all'), renderAll);
      announce(`Sorted by ${SORTS[v].label.toLowerCase()}`);
    }, 'Sort by');
  });
  $('layout').addEventListener('click', () => setLayout(layout === 'map' ? 'list' : 'map'));
  $('f-near').addEventListener('change', (e) => setNear(e.target.checked));
  $('f-miles').addEventListener('change', (e) => { near = { ...near, miles: Number(e.target.value) }; store.set('sr.near', near); replay(); render(); });
  $('radar').addEventListener('click', refresh);
  $('export').addEventListener('click', exportTracker);
  $('import').addEventListener('change', (e) => e.target.files[0] && importTracker(e.target.files[0]));
  $('badge-btn').addEventListener('click', () => {
    if ('setAppBadge' in navigator && 'Notification' in window) Notification.requestPermission().then(updateBadges);
    else toast('Icon badges need iOS 16.4 or later, with the app on your Home Screen.', { error: true });
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
  // Turning the tablet: the open role moves between its own page and the pane.
  desk.addEventListener('change', () => {
    const j = role.job;
    if (j) roleBox.close();
    render();
    if (j) openRole(j);
  });

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

  document.querySelectorAll('.doc-tabs').forEach(glide);
  namePill(document.querySelector('.tabs'));
  row = peek($('picks'), {
    label: 'Picks for the day',
    onOpen: (i, item) => { const p = picksLeft()[i]; if (p) openRole(p.job, item.firstElementChild); },
    onChange: (i) => { const p = picksLeft()[i]; if (p) { scope?.point(picks.indexOf(p)); looked(p.id); } },
  });
  scope = certificate($('radar'), $('when'), () => renderPicks());
  shrinkingHeader($('top'));
  pullToRefresh(document.querySelector('main'), refresh);
  cvUi.draw();
  if (near.on) loadPlaces().then(() => locate({ quiet: true })).then(() => render());   // refreshes the position quietly on each open
  load().then(() => { show('today'); if (!profile) openSetup(); else takeSharedLink(); });
})();
