// Swimlane map: draws the lines between steps, opens a step's detail and runs an order along its path.
(() => {
  const root = document.getElementById('process-map'); if (!root) return;
  const $ = (s, el = root) => el.querySelector(s), all = (s, el = root) => [...el.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion: reduce)');
  // from, to, route, label, rework. Sides: b bottom, t top, l left, r right.
  const LINKS = {
    was: [['a1', 'a2', 'rt'], ['a2', 'a3', 'lt'], ['a3', 'a4', 'rt'], ['a4', 'a5', 'bt', 'No'], ['a4', 'a6', 'lt', 'Yes'], ['a5', 'a3', 'loop', 'Plan again', 1], ['a6', 'a7', 'rt']],
    now: [['b1', 'b3', 'bt', 'Yes'], ['b1', 'b4', 'rt', 'No'], ['b2', 'b3', 'bl'], ['b3', 'b4', 'rt', 'No'], ['b3', 'b5', 'bt', 'Yes'], ['b4', 'b5', 'br'], ['b5', 'b6', 'lt'], ['b6', 'b7', 'bt'], ['b7', 'b8', 'bt'], ['b8', 'b9', 'rl']],
  };
  const PATHS = {
    was: { fine: ['a1', 'a2', 'a3', 'a4', 'a6', 'a7'], short: ['a1', 'a2', 'a3', 'a4', 'a5', 'a3', 'a4', 'a6', 'a7'] },
    now: { fine: ['b2', 'b3', 'b5', 'b6', 'b7', 'b8', 'b9'], short: ['b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9'] },
  };
  const SAY = {
    was: { short: 'As-is, item missing: the picker finds the gap at step 4, after the delivery is planned. Planning and picking both happen twice.', fine: 'As-is, all in stock: the order goes through. But nobody knows the stock is right until picking.' },
    now: { short: 'To-be, item missing: the shelf count has already found the gap. The manager decides before anyone picks, and no step happens twice.', fine: 'To-be, all in stock: the shelf count has already confirmed it. The order goes straight to picking.' },
  };
  const state = { map: 'was', order: 'short' }, side = $('#pm-side'); let open = null, run = 0;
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
      return `<path d="${d}"${back ? ' class="back"' : ''} marker-end="url(#tip-${k}${back ? 'hot' : ''})"/>${text ? `<text x="${t[0]}" y="${t[1]}" text-anchor="${t[2]}">${text}</text>` : ''}`;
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

  // ---------- running an order ----------
  const token = () => $('.token', board());
  function stop() { run += 1; root.classList.remove('running'); all('.token').forEach((t) => t.classList.remove('on')); all('.at').forEach((l) => l.classList.replace('at', 'done')); }
  const clear = () => { stop(); all('.done').forEach((l) => l.classList.remove('done')); };
  const say = () => { $('#pm-say').textContent = SAY[state.map][state.order]; };
  // Keeps the moving order on screen.
  const follow = (el) => { const r = el.getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 40) scrollBy({ top: r.top - innerHeight * .36, behavior: 'smooth' }); };
  async function go() {
    clear(); if (!wide.matches) show(null); wire(state.map);
    const mine = run, path = PATHS[state.map][state.order], dot = token(), step = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    if (state.map === 'now') step('b1').classList.add('done');
    if (still.matches) { path.forEach((id) => step(id).classList.add('done')); say(); return; }
    $('#pm-say').textContent = 'Running the order…'; root.classList.add('running');
    const guide = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    for (let i = 0; i < path.length; i += 1) {
      const li = step(path[i]); li.classList.remove('done'); li.classList.add('at'); if (wide.matches) show(li); follow(li);
      await wait(li.classList.contains('pain') ? 1000 : 620); if (mine !== run) return;
      li.classList.replace('at', 'done'); if (!path[i + 1]) break;
      guide.setAttribute('d', lines[state.map][`${path[i]}>${path[i + 1]}`]); const long = guide.getTotalLength(), took = Math.max(260, Math.min(640, long * 2.4)); dot.classList.add('on');
      await new Promise((r) => { const t0 = performance.now(); (function f(t) { if (mine !== run) { r(); return; } const s = Math.min(1, Math.max(0, (t - t0) / took)), p = guide.getPointAtLength((1 - (1 - s) ** 3) * long); dot.style.transform = `translate(${p.x}px,${p.y}px)`; if (s < 1) requestAnimationFrame(f); else r(); })(t0); });
      if (mine !== run) return; dot.classList.remove('on');
    }
    root.classList.remove('running'); say(); follow($('#pm-say'));
  }
  function choose() { all('.board').forEach((b) => { if (b.dataset.map === state.map) delete b.dataset.off; else b.dataset.off = ''; }); clear(); show(wide.matches ? document.getElementById(state.map === 'was' ? 'a4' : 'b1') : null); say(); }
  all('[name=pm-map]').forEach((r) => r.addEventListener('change', () => { state.map = r.value; if (open) show(null); choose(); }));
  all('[name=pm-order]').forEach((r) => r.addEventListener('change', () => { state.order = r.value; clear(); say(); }));
  $('#pm-run').addEventListener('click', go); $('.pm-bar').hidden = false;
  all('input[type=radio]').forEach((r) => { r.checked = r.value === state.map || r.value === state.order; });
  choose();
  new ResizeObserver(() => wire(state.map)).observe($('.pm-stage')); wide.addEventListener('change', () => { const li = open; show(null); show(wide.matches ? li || document.getElementById(state.map === 'was' ? 'a4' : 'b1') : li); });
  document.fonts?.ready.then(() => wire(state.map));
})();
