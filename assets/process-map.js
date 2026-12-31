// Swimlane map: draws the lines between steps, opens a step's detail and runs a day along its path.
(() => {
  const root = document.getElementById('process-map'); if (!root) return;
  const $ = (s, el = root) => el.querySelector(s), all = (s, el = root) => [...el.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion: reduce)');
  // from, to, route, label, rework. Sides: b bottom, t top, l left, r right.
  const LINKS = {
    was: [['a1', 'a2', 'lt'], ['a2', 'a3', 'bt'], ['a3', 'a4', 'rt'], ['a4', 'a5', 'rt'], ['a5', 'a6', 'bt']],
    now: [['b1', 'b2', 'bt'], ['b2', 'b3', 'lt'], ['b3', 'b4', 'bt'], ['b4', 'b5', 'rt'], ['b5', 'b6', 'lt'], ['b6', 'b7', 'rt'], ['b7', 'b8', 'lt', 'No'], ['b7', 'b9', 'bt', 'Yes'], ['b8', 'b9', 'rt'], ['b9', 'b10', 'bt']],
  };
  const PATHS = {
    was: { fine: ['a1', 'a2', 'a3', 'a4', 'a5'], short: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'] },
    now: { fine: ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b9', 'b10'], short: ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'b10'] },
  };
  const SAY = {
    was: { short: 'As-is: one of the four vans loses an item. Nobody notices until the vans are back, and nobody can say which van or where.', fine: 'As-is: nothing is lost today. But no signed count exists, so nobody can prove it.' },
    now: { short: 'To-be: Driver 3 loses an item. The load was signed for, so step 7 shows which van is short, and Driver 3 accounts for it.', fine: 'To-be: the load equals sales plus returns. All four vans balance, and the signed counts prove it.' },
  };
  const state = { map: 'was', order: 'short' }, side = $('#pm-side'); let open = null, run = 0, seen = false;
  const board = (k = state.map) => $(`#map-${k}`), lines = {};

  all('.wires').forEach((w) => { const t = w.cloneNode(false); t.classList.add('trails'); w.after(t); });
  function wire(k) {
    const field = $('.field', board(k)), svg = $('.wires', field), box = field.getBoundingClientRect(); if (!box.width) return;
    const at = (id) => { const e = document.getElementById(id).firstElementChild, x = e.offsetLeft, y = e.offsetTop, w = e.offsetWidth, h = e.offsetHeight; return { x, y, w, h, cx: x + w / 2, cy: y + h / 2, r: x + w, b: y + h }; };
    const bend = (pts, rad = 10) => pts.reduce((d, p, i) => { if (!i) return `M${p}`; const n = pts[i + 1], q = pts[i - 1]; if (!n) return `${d}L${p}`; const la = Math.hypot(p[0] - q[0], p[1] - q[1]), lb = Math.hypot(n[0] - p[0], n[1] - p[1]), c = Math.min(rad, la / 2, lb / 2); return `${d}L${[p[0] - (p[0] - q[0]) / la * c, p[1] - (p[1] - q[1]) / la * c]}Q${p} ${[p[0] + (n[0] - p[0]) / lb * c, p[1] + (n[1] - p[1]) / lb * c]}`; }, '');
    lines[k] = {};
    svg.innerHTML = `<defs>${['', 'hot'].map((c) => `<marker id="tip-${k}${c}" class="${c}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 10 5 0 10z"/></marker>`).join('')}</defs>` + LINKS[k].map(([from, to, way, text, back]) => {
      const a = at(from), z = at(to), gap = 3; let p, t;
      if (way === 'bt') { p = [[a.cx, a.b], [a.cx, z.y - gap]]; t = [a.cx + 9, a.b + 21, 'start']; }
      else if (way === 'rt') { p = [[a.r, a.cy], [z.cx, a.cy], [z.cx, z.y - gap]]; t = [(a.r + z.cx) / 2 - 2, a.cy - 9, 'middle']; }
      else if (way === 'lt') { p = [[a.x, a.cy], [z.cx, a.cy], [z.cx, z.y - gap]]; t = [(a.x + z.cx) / 2, a.cy - 9, 'middle']; }
      else if (way === 'bl') p = [[a.cx, a.b], [a.cx, z.cy], [z.x - gap, z.cy]];
      else if (way === 'br') p = [[a.cx, a.b], [a.cx, z.cy], [z.r + gap, z.cy]];
      else if (way === 'rl') p = [[a.r, a.cy], [z.x - gap, z.cy]];
      else { const out = a.r + Math.min(26, box.width * .05), up = z.y - 17, x = z.cx + Math.min(22, z.w * .2); p = [[a.r, a.cy], [out, a.cy], [out, up], [x, up], [x, z.y - gap]]; t = [out + 8, (a.cy + up) / 2 + 5, 'start']; }
      const d = bend(p);
      // The van's own route has no gaps: it drives in at the top of a card, passes behind it and comes out where the line starts.
      lines[k][`${from}>${to}`] = bend([[a.cx, a.y - gap], ...(way === 'bt' ? [] : [[a.cx, a.cy]]), ...p.slice(1)]);
      return `<path d="${d}"${back ? ' class="back"' : ''} marker-end="url(#tip-${k}${back ? 'hot' : ''})"/>${text ? `<text x="${t[0]}" y="${t[1]}" text-anchor="${t[2]}">${text}</text>` : ''}`;
    }).join('');
    // The road home: up the right-hand edge to the main office at the top of the P.N. Igweh lane, and from there to step 1.
    const ids = PATHS[k][state.order], a = at(ids[0]), z = at(ids.at(-1)), top = $('.lanes', field).getBoundingClientRect().bottom - box.top, x = box.width - parseFloat(getComputedStyle(field).paddingRight) / 2, y = top + 44, cx = z.cx;
    lines[k].office = { x: cx, y }; lines[k].out = bend(Math.abs(a.cx - cx) < 4 ? [[cx, y], [cx, a.y - 3]] : [[cx, y], [a.cx, y], [a.cx, a.y - 3]]); lines[k].home = bend([[z.cx, z.y - 3], [z.cx, z.cy], [x, z.cy], [x, y], [cx, y]]);
    const road = bend([[z.r, z.cy], [x, z.cy], [x, y], [cx, y]]), dots = $('.wait', field); dots.style.left = `${cx + 40}px`; dots.style.top = `${y - 22}px`;
    const mid = (z.cy + y) / 2;
    svg.insertAdjacentHTML('beforeend', `<path d="${lines[k].out}"/><path class="road" d="${road}"/>`);
    $('.trails', field).innerHTML = `<text class="sign" x="${x}" y="${mid}" transform="rotate(-90 ${x} ${mid})" text-anchor="middle" dominant-baseline="central">Back to the main office</text>`;
  }

  // ---------- step detail: beside the map on a wide screen, under the step on a narrow one ----------
  const wide = matchMedia('(min-width:960px)');
  function rows() { all('li', board()).forEach((li) => { li.dataset.r ??= li.style.getPropertyValue('--r'); const r = +li.dataset.r; li.style.setProperty('--r', open && !wide.matches && r > +open.dataset.r ? r + 1 : r); }); }
  function show(li) {
    if (open) open.firstElementChild.setAttribute('aria-expanded', 'false');
    open = li; side.hidden = !li;
    if (li) {
      li.firstElementChild.setAttribute('aria-expanded', 'true'); side.replaceChildren($('.more', li).cloneNode(true));
      if (wide.matches) $('.pm-stage').append(side); else { side.style.setProperty('--r', +(li.dataset.r || li.style.getPropertyValue('--r')) + 1); li.after(side); }
    }
    rows(); wire(state.map);
  }
  all('.field li>button').forEach((b) => b.addEventListener('click', () => { pinned = true; if (!wide.matches) stop(); const li = b.parentElement; show(open === li && !wide.matches ? null : li); }));

  // ---------- running a day: four vans, one colour each, drive the lines. A van leaves a stop only when the next one is free.
  // Driver 3 loses an item where stock is lost, and on the to-be map only that van has to account for it. ----------
  const DROP = { was: 'a4', now: 'b6' }, CHECKS = ['b3', 'b4', 'b5', 'b7'], VANS = [1, 2, 3, 4], LOSES = 3;
  const SPEED = 200, PULL = 210, STOP = 3000;   // cruising speed in px a second, how hard it speeds up and brakes, and the time at each stop in ms
  // One drive: speed up, hold the same speed, brake to a stop. A road too short to reach full speed uses the same pull and brakes sooner.
  function trip(long) {
    const top = Math.min(SPEED, Math.sqrt(long * PULL)), ramp = top / PULL, total = long / top + ramp, part = (t) => { const u = t / ramp; return top * ramp * (u ** 3 - u ** 4 / 2); };
    return { ms: total * 1000, at: (s) => { const t = s * total; return t < ramp ? part(t) : t > total - ramp ? long - part(total - t) : top * (t - ramp / 2); } };
  }
  const DOTS = '<i class="dots" aria-hidden="true"><u></u><u></u><u></u></i>';
  all('.field li>button').forEach((b) => b.insertAdjacentHTML('beforeend', DOTS));
  all('.field').forEach((f) => f.insertAdjacentHTML('beforeend', `<div class="wait">${DOTS}</div>`));
  const icon = (n) => `<svg class="ic"><use href="${$('.lanes use').getAttribute('href').split('#')[0]}#i-${n}"/></svg>`;
  all('.field').forEach((f) => { $('.token', f).replaceWith(...VANS.map((n) => { const t = document.createElement('i'); t.className = `token van${n}`; t.setAttribute('aria-hidden', 'true'); t.innerHTML = `${icon('truck')}<s>${n}</s><b></b><b></b><b></b>`; return t; })); });
  $('.pm-stage').insertAdjacentHTML('beforebegin', `<ul class="pm-vans">${VANS.map((n) => `<li class="van${n}"><s>${n}</s>Driver ${n}</li>`).join('')}</ul>`);
  CHECKS.forEach((id) => document.getElementById(id).firstElementChild.insertAdjacentHTML('beforeend', '<svg class="stamp" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" pathLength="1"/><path d="m7.5 12.4 3 3 6-6.4" pathLength="1"/></svg>'));
  const button = $('#pm-run');
  let live = false, paused = false, inView = false, pinned = false;
  const held = () => paused || !inView || document.hidden;
  const label = () => { button.textContent = !live ? 'Run the day' : paused ? 'Continue' : 'Pause'; };
  function stop() {
    run += 1; live = paused = false; root.classList.remove('running', 'held'); label();
    all('.token').forEach((t) => t.classList.remove('on', 'dropped', 'empty', 'left', 'loading', 'parked')); all('.trail').forEach((t) => t.remove()); all('.wait').forEach((w) => w.classList.remove('on')); all('.at').forEach((l) => l.classList.remove('at', 'checked', ...VANS.map((n) => `van${n}`)));
  }
  const say = () => { $('#pm-say').textContent = SAY[state.map][state.order]; };
  // Time that only counts while the map is on screen and not paused. False once another run has taken over.
  const over = (ms, mine, draw) => new Promise((r) => { let spent = 0, last = performance.now(); (function f(t) { if (mine !== run) { r(false); return; } root.classList.toggle('held', held()); if (!held()) spent += Math.min(60, Math.max(0, t - last)); last = t; const s = Math.min(1, spent / ms); draw?.(s); if (s < 1) requestAnimationFrame(f); else r(true); })(last); });
  function go() {
    stop(); if (!wide.matches) show(null); wire(state.map); live = true; pinned = false; label(); say(); root.classList.add('running');
    const mine = run, field = $('.field', board()), lot = $('.wait', field), taken = {};
    const free = async (spot, n) => { while (taken[spot]) if (!await over(60, mine)) return false; taken[spot] = n; return true; };
    VANS.forEach(async (n) => {
      const van = $(`.token.van${n}`, field), loses = state.order === 'short' && n === LOSES, path = PATHS[state.map][state.order].filter((id) => id !== 'b8' || loses);
      const put = (p) => { van.style.transform = `translate(${p.x}px,${p.y}px)`; };
      async function drive(key) {
        const trail = document.createElementNS('http://www.w3.org/2000/svg', 'path'), line = () => lines[state.map][key];
        trail.setAttribute('d', line()); trail.setAttribute('class', `trail van${n}`); $('.trails', field).prepend(trail);
        const long = trail.getTotalLength(), way = trip(long); let was = trail.getPointAtLength(0).x; trail.style.strokeDasharray = long; trail.style.strokeDashoffset = long; van.classList.remove('parked');
        const ok = still.matches || await over(way.ms, mine, (s) => { const d = way.at(s), p = trail.getPointAtLength(d); if (Math.abs(p.x - was) > .2) { van.classList.toggle('left', p.x < was); was = p.x; } put(p); trail.style.strokeDashoffset = long - d; });
        if (!ok) return false;
        put(trail.getPointAtLength(long)); van.classList.add('parked'); trail.classList.add('fade'); setTimeout(() => trail.remove(), 700);
        return true;
      }
      if (!await free('office', n)) return;
      while (mine === run) {
        put(lines[state.map].office); van.classList.remove('empty', 'dropped', 'left'); van.classList.add('on', 'parked', 'loading'); lot.className = `wait on van${n}`;
        if (!await over(STOP, mine) || !await free(path[0], n)) return;
        van.classList.remove('loading'); lot.classList.remove('on');
        if (!await drive('out')) return;
        taken.office = 0;
        for (let i = 0; i < path.length; i += 1) {
          const id = path[i], next = path[i + 1], li = document.getElementById(id), lit = ['at', `van${n}`]; li.classList.add(...lit); if (n === 1 && wide.matches && !pinned) show(li);
          if (!await over(STOP * .4, mine)) return;
          if (loses && id === DROP[state.map]) van.classList.add('dropped');
          if (!await over(STOP * .4, mine)) return;
          if (CHECKS.includes(id)) li.classList.add('checked');
          if (!next) van.classList.add('empty');
          if (!await over(STOP * .2, mine) || !await free(next || 'office', n)) return;
          li.classList.remove(...lit, 'checked'); taken[id] = 0;
          if (!await drive(next ? `${id}>${next}` : 'home')) return;
        }
      }
    });
  }
  function choose() { all('.board').forEach((b) => { if (b.dataset.map === state.map) delete b.dataset.off; else b.dataset.off = ''; }); stop(); wire(state.map); show(wide.matches ? document.getElementById(state.map === 'was' ? 'a3' : 'b3') : null); say(); }
  const play = () => { seen = true; if (!still.matches) go(); };
  all('[name=pm-map]').forEach((r) => r.addEventListener('change', () => { state.map = r.value; if (open) show(null); choose(); play(); }));
  all('[name=pm-order]').forEach((r) => r.addEventListener('change', () => { state.order = r.value; stop(); wire(state.map); say(); play(); }));
  button.addEventListener('click', () => { seen = true; if (live) { paused = !paused; label(); } else go(); }); $('.pm-bar').hidden = false;
  all('input[type=radio]').forEach((r) => { r.checked = r.value === state.map || r.value === state.order; });
  choose();
  new ResizeObserver(() => wire(state.map)).observe($('.pm-stage')); wide.addEventListener('change', () => { const li = open; show(null); show(wide.matches ? li || document.getElementById(state.map === 'was' ? 'a3' : 'b3') : li); });
  new IntersectionObserver((e) => { inView = e.at(-1).isIntersecting; }).observe($('.pm-stage'));
  // Starts by itself when the map comes into view.
  const eye = new IntersectionObserver((e) => { if (!e.some((x) => x.isIntersecting)) return; eye.disconnect(); if (!seen) play(); }, { rootMargin: '0px 0px -40% 0px' }); eye.observe($('.pm-stage'));
  document.fonts?.ready.then(() => wire(state.map));
})();
