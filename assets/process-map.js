// Swimlane map: draws the lines between steps, opens a step's detail and runs a day along its path.
(() => {
  const root = document.getElementById('process-map'); if (!root) return;
  const $ = (s, el = root) => el.querySelector(s), all = (s, el = root) => [...el.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion: reduce)');
  // from, to, route, label, rework. Sides: b bottom, t top, l left, r right.
  const LINKS = {
    was: [['a1', 'a2', 'lt'], ['a2', 'a3', 'bt'], ['a3', 'a4', 'rt'], ['a4', 'a5', 'rt'], ['a5', 'a6', 'bt']],
    now: [['b1', 'b2', 'bt'], ['b2', 'b3', 'lt'], ['b3', 'b4', 'bt'], ['b4', 'b5', 'rt'], ['b5', 'b6', 'lt'], ['b6', 'b7', 'rt'], ['b7', 'b8', 'lt', 'No'], ['b7', 'b9', 'bt', 'Yes'], ['b8', 'b9', 'bl'], ['b9', 'b10', 'bt']],
  };
  const PATHS = {
    was: { fine: ['a1', 'a2', 'a3', 'a4', 'a5'], short: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'] },
    now: { fine: ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b9', 'b10'], short: ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'b10'] },
  };
  const SAY = {
    was: { short: 'As-is: an item is lost on the road. Nobody notices until the vans are back, and it could have gone at any of three points.', fine: 'As-is: nothing is lost today. But no signed count exists, so nobody can prove it.' },
    now: { short: 'To-be: an item is lost on the road. The load was signed for, so step 7 shows it went on the round, and the driver accounts for it.', fine: 'To-be: the load equals sales plus returns. Every van balances, and the signed counts prove it.' },
  };
  const state = { map: 'was', order: 'short' }, side = $('#pm-side'); let open = null, run = 0, seen = false; const gone = new Set();
  const board = (k = state.map) => $(`#map-${k}`), lines = {};

  function wire(k) {
    const field = $('.field', board(k)), svg = $('.wires', field), box = field.getBoundingClientRect(); if (!box.width) return;
    const at = (id) => { const r = document.getElementById(id).firstElementChild.getBoundingClientRect(), x = r.left - box.left, y = r.top - box.top; return { x, y, w: r.width, h: r.height, cx: x + r.width / 2, cy: y + r.height / 2, r: x + r.width, b: y + r.height }; };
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
      const d = bend(p); lines[k][`${from}>${to}`] = d;
      return `<path d="${d}"${back ? ' class="back"' : gone.has(`${from}>${to}`) ? ' class="gone"' : ''} marker-end="url(#tip-${k}${back || gone.has(`${from}>${to}`) ? 'hot' : ''})"/>${text ? `<text x="${t[0]}" y="${t[1]}" text-anchor="${t[2]}">${text}</text>` : ''}`;
    }).join('');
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
  all('.field li>button').forEach((b) => b.addEventListener('click', () => { stop(); const li = b.parentElement; show(open === li && !wide.matches ? null : li); }));

  // ---------- running a day: a van drives the lines, a crate falls where stock is lost, and each check draws a tick ----------
  const DROP = { was: 'a4', now: 'b6' }, CHECKS = ['b3', 'b4', 'b5', 'b7'];
  const icon = (n) => `<svg class="ic"><use href="${$('.lanes use').getAttribute('href').split('#')[0]}#i-${n}"/></svg>`;
  all('.token').forEach((t) => { t.innerHTML = `${icon('truck')}<b></b><b></b><b></b>`; });
  CHECKS.forEach((id) => document.getElementById(id).firstElementChild.insertAdjacentHTML('beforeend', '<svg class="stamp" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" pathLength="1"/><path d="m7.5 12.4 3 3 6-6.4" pathLength="1"/></svg>'));
  const token = () => $('.token', board());
  function stop() { run += 1; root.classList.remove('running'); all('.token').forEach((t) => t.classList.remove('on')); all('.trail').forEach((t) => t.remove()); all('.at').forEach((l) => l.classList.replace('at', 'done')); }
  const clear = () => { stop(); gone.clear(); all('.done').forEach((l) => l.classList.remove('done')); all('.checked').forEach((l) => l.classList.remove('checked')); all('.token').forEach((t) => t.classList.remove('dropped')); };
  const say = () => { $('#pm-say').textContent = SAY[state.map][state.order]; };
  // Keeps the van on screen when the visitor pressed Run.
  const follow = (el) => { const r = el.getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 40) scrollBy({ top: r.top - innerHeight * .36, behavior: still.matches ? 'auto' : 'smooth' }); };
  // auto: the page never scrolls by itself. The van waits until the visitor reaches the next step.
  async function go(auto) {
    clear(); if (!wide.matches) show(null); wire(state.map);
    const mine = run, path = PATHS[state.map][state.order], van = token(), step = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const put = (x, y) => { van.style.transform = `translate(${x}px,${y}px)`; };
    $('#pm-say').textContent = 'Running the day…'; root.classList.add('running');
    const first = step(path[0]).firstElementChild.getBoundingClientRect(), field = $('.field', board()).getBoundingClientRect();
    put(first.left - field.left + first.width / 2, first.top - field.top - 3); if (!still.matches) van.classList.add('on');
    for (let i = 0; i < path.length; i += 1) {
      const li = step(path[i]);
      while (auto && li.getBoundingClientRect().top > innerHeight - 70) { await wait(200); if (mine !== run) return; }
      li.classList.remove('done'); li.classList.add('at'); if (wide.matches) show(li); if (!auto) follow(li);
      if (CHECKS.includes(path[i])) li.classList.add('checked');
      if (state.order === 'short' && path[i] === DROP[state.map]) van.classList.add('dropped');
      await wait(li.classList.contains('pain') || li.classList.contains('checked') ? 1000 : 640); if (mine !== run) return;
      li.classList.replace('at', 'done'); if (!path[i + 1]) break;
      const key = `${path[i]}>${path[i + 1]}`, trail = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      trail.setAttribute('d', lines[state.map][key]); trail.setAttribute('class', 'trail'); $('.wires', board()).append(trail);
      const long = trail.getTotalLength(), took = Math.max(420, Math.min(1000, long * 3.2)); trail.style.strokeDasharray = long; trail.style.strokeDashoffset = long;
      if (still.matches) trail.style.strokeDashoffset = 0;
      else await new Promise((r) => { const t0 = performance.now(); let was = 0; (function f(t) { if (mine !== run) { r(); return; } const s = Math.min(1, Math.max(0, (t - t0) / took)), d = (s < .5 ? 2 * s * s : 1 - (2 - 2 * s) ** 2 / 2) * long, p = trail.getPointAtLength(d); if (Math.abs(p.x - was) > .4 && was) van.classList.toggle('left', p.x < was); was = p.x; put(p.x, p.y); trail.style.strokeDashoffset = long - d; if (s < 1) requestAnimationFrame(f); else r(); })(t0); });
      if (mine !== run) return; gone.add(key);
    }
    await wait(500); if (mine !== run) return;
    van.classList.remove('on'); root.classList.remove('running'); say(); if (!auto) follow($('#pm-say'));
  }
  function choose() { all('.board').forEach((b) => { if (b.dataset.map === state.map) delete b.dataset.off; else b.dataset.off = ''; }); clear(); show(wide.matches ? document.getElementById(state.map === 'was' ? 'a3' : 'b3') : null); say(); }
  const play = () => { seen = true; if (!still.matches) go(true); };
  all('[name=pm-map]').forEach((r) => r.addEventListener('change', () => { state.map = r.value; if (open) show(null); choose(); play(); }));
  all('[name=pm-order]').forEach((r) => r.addEventListener('change', () => { state.order = r.value; clear(); say(); play(); }));
  $('#pm-run').addEventListener('click', () => { seen = true; go(false); }); $('.pm-bar').hidden = false;
  all('input[type=radio]').forEach((r) => { r.checked = r.value === state.map || r.value === state.order; });
  choose();
  new ResizeObserver(() => wire(state.map)).observe($('.pm-stage')); wide.addEventListener('change', () => { const li = open; show(null); show(wide.matches ? li || document.getElementById(state.map === 'was' ? 'a3' : 'b3') : li); });
  // Plays once by itself when the map comes into view.
  const eye = new IntersectionObserver((e) => { if (!e.some((x) => x.isIntersecting)) return; eye.disconnect(); if (!seen) play(); }, { rootMargin: '0px 0px -40% 0px' }); eye.observe($('.pm-stage'));
  document.fonts?.ready.then(() => wire(state.map));
})();
