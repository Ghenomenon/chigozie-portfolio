// Small interface parts for Job Radar. Each one works without motion: the page sets data-motion="on" when motion is allowed.
export const moving = () => document.documentElement.getAttribute('data-motion') === 'on';
const EASE = 'cubic-bezier(.2, .7, .2, 1)';

export function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const kid of kids) if (kid) n.append(kid);
  return n;
}

const svg = (body, size = 20) => {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  return t.content.firstChild;
};
export const chevron = () => { const s = svg('<path d="M6 9l6 6 6-6"/>', 18); s.classList.add('chev'); return s; };
export const tick = (size = 20) => { const s = svg('<path class="tick-path" pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/>', size); s.classList.add('tick'); return s; };

// Success: the circle draws first, then the tick, 470ms in all.
export const done = (size = 20) => { const s = svg('<circle class="tick-ring" pathLength="1" cx="12" cy="12" r="10" transform="rotate(-90 12 12)"/><path class="tick-path" pathLength="1" d="M7.500 12.500l3 3 6-6.500"/>', size); s.classList.add('done'); return s; };

const ICONS = {
  mark: '<path d="M12 20.5C5.500 16 3 12.700 3 9.200A4.700 4.700 0 0 1 12 7a4.700 4.700 0 0 1 9 2.200c0 3.500-2.500 6.800-9 11.300z"/>',
  out: '<path d="M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4"/>',
  map: '<path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0C18.500 15.400 12 21 12 21z"/><circle cx="12" cy="10.500" r="2.200"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01"/>',
};
export const icon = (name) => svg(ICONS[name], 22);

// Anything that floats goes inside the open dialog, if there is one, because a dialog covers the rest of the page.
// A tablet on its side: room for a list and a second pane beside it (wide.css uses the same width).
export const desk = typeof matchMedia === 'function' ? matchMedia('(min-width: 1000px)') : { matches: false, addEventListener() {} };

const host = () => [...document.querySelectorAll('dialog[open]')].pop() || document.body;

export function announce(text) {
  const live = document.getElementById('live');
  live.textContent = '';
  setTimeout(() => { live.textContent = text; }, 60);
}

// ---------- a figure that changes ----------
// Each digit rolls to its new value, 100ms after the one before. Screen readers get the whole number.
export function countTo(node, to) {
  const from = Number(node.dataset.n ?? to);
  node.dataset.n = to;
  const see = el('span', { class: 'roll', 'aria-hidden': 'true' });
  node.replaceChildren(el('span', { class: 'sr', text: to.toLocaleString('en-GB') }), see);
  rollTo(see, to, from);
}

// ---------- sorting you can follow ----------
// Notes where each card is, applies the change, then glides the cards on screen from the old place to the new one.
export function flip(root, change) {
  if (!moving() || !root) { change(); return; }
  const before = new Map([...root.querySelectorAll('[data-id]')].map((n) => [n.dataset.id, n.getBoundingClientRect().top]));
  change();
  for (const n of root.querySelectorAll('[data-id]')) {
    const top = n.getBoundingClientRect().top;
    if (top > innerHeight + 200) continue;
    const old = before.get(n.dataset.id);
    if (old === top) continue;
    const near = old !== undefined && Math.abs(old - top) < innerHeight * 1.5;
    n.animate(near ? [{ transform: `translateY(${old - top}px)` }, { transform: 'none' }] : [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 400, easing: EASE });
  }
}

// ---------- saved message, and undo with a countdown ----------
let toastTimer = null;
let toastNode = null;
export function closeToast() {
  clearInterval(toastTimer);
  const old = toastNode;
  toastNode = null;
  if (!old) return;
  if (!moving()) { old.remove(); return; }
  old.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(16px)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).finished.then(() => old.remove(), () => old.remove());
}
export function toast(text, { undo = null, undone = 'Put back', countdown = false, error = false, seconds = undo ? 10 : 4 } = {}) {
  if (toastNode) { clearInterval(toastTimer); toastNode.remove(); }
  let left = seconds * 1000;
  let held = false;
  const num = el('span', { text: String(seconds) });
  const mark = el('span', { class: `toast-mark${countdown ? ' ring' : ''}`, 'aria-hidden': 'true' }, countdown ? num : error ? document.createTextNode('!') : done(22));
  mark.style.setProperty('--left', 1);
  const node = el('div', { class: `toast${error ? ' error' : ''}` }, mark, el('span', { class: 'toast-text', text }));
  if (undo) {
    node.append(el('button', { type: 'button', class: 'toast-btn', 'aria-label': `Undo: ${text}`, text: 'Undo', onclick: () => { undo(); toast(undone); } }));
  }
  if (error) node.append(el('button', { type: 'button', class: 'toast-btn', text: 'Close', onclick: closeToast }));
  for (const [ev, on] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]]) node.addEventListener(ev, (e) => { if (e.pointerType !== 'touch') held = on; });
  host().append(node);
  toastNode = node;
  announce(text);
  if (error) return;
  toastTimer = setInterval(() => {
    if (held) return;
    left -= 100;
    if (countdown) { mark.style.setProperty('--left', Math.max(0, left / (seconds * 1000))); num.textContent = String(Math.max(0, Math.ceil(left / 1000))); }
    if (left <= 0) closeToast();
  }, 100);
}

// ---------- a menu that opens from its button ----------
let closeMenu = () => {};
export function openMenu(btn, items, onPick, label) {
  const wasOpen = btn.getAttribute('aria-expanded') === 'true';
  closeMenu();
  if (wasOpen) return;
  const menu = el('div', { class: 'menu', role: 'menu', 'aria-label': label });
  for (const it of items) {
    const b = el('button', { type: 'button', role: 'menuitemradio', 'aria-checked': String(Boolean(it.on)), tabindex: '-1', class: it.apart ? 'apart' : '', onclick: () => { closeMenu(true); onPick(it.value); } }, el('span', { text: it.label }));
    if (it.on) b.append(tick(18));
    menu.append(b);
  }
  host().append(menu);
  const r = btn.getBoundingClientRect();
  menu.style.minWidth = `${Math.min(Math.max(r.width, 200), innerWidth - 24)}px`;
  const w = menu.offsetWidth, h = menu.offsetHeight;
  const below = innerHeight - r.bottom - 96 >= h || r.top < h + 72;
  const alignRight = r.left + w > innerWidth - 12;
  menu.style.left = `${Math.max(12, alignRight ? r.right - w : r.left)}px`;
  menu.style.top = `${below ? Math.min(r.bottom + 6, innerHeight - h - 12) : r.top - h - 6}px`;
  menu.style.transformOrigin = `${alignRight ? 'right' : 'left'} ${below ? 'top' : 'bottom'}`;
  btn.setAttribute('aria-expanded', 'true');
  const rows = [...menu.children];
  (rows.find((x) => x.getAttribute('aria-checked') === 'true') || rows[0]).focus({ preventScroll: true });
  const outside = (e) => { if (!menu.contains(e.target) && !btn.contains(e.target)) closeMenu(); };
  const y0 = scrollY;
  const scrolled = () => { if (Math.abs(scrollY - y0) > 24) closeMenu(); };
  const resized = () => closeMenu();
  const keys = (e) => {
    const i = rows.indexOf(document.activeElement);
    const go = { ArrowDown: (i + 1) % rows.length, ArrowUp: (i - 1 + rows.length) % rows.length, Home: 0, End: rows.length - 1 }[e.key];
    if (go !== undefined) { e.preventDefault(); rows[go].focus({ preventScroll: true }); }
    else if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); }
    else if (e.key === 'Tab') closeMenu(true);
  };
  menu.addEventListener('keydown', keys);
  document.addEventListener('pointerdown', outside, true);
  addEventListener('scroll', scrolled, { passive: true });
  addEventListener('resize', resized);
  closeMenu = (refocus = false) => {
    closeMenu = () => {};
    document.removeEventListener('pointerdown', outside, true);
    removeEventListener('scroll', scrolled);
    removeEventListener('resize', resized);
    btn.setAttribute('aria-expanded', 'false');
    if (refocus) btn.focus({ preventScroll: true });
    menu.inert = true;
    if (moving()) menu.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }], { duration: 120, fill: 'forwards' }).finished.then(() => menu.remove(), () => menu.remove());
    else menu.remove();
  };
}
export const dismissMenu = () => closeMenu();

// ---------- one highlight that slides between tabs ----------
export function glide(bar) {
  const pad = el('span', { class: 'glide', 'aria-hidden': 'true' });
  bar.prepend(pad);
  let ready = false;
  const place = () => {
    const on = bar.querySelector('.on');
    if (!on || !on.offsetWidth) return;
    if (!ready) pad.style.transition = 'none';
    pad.style.width = `${on.offsetWidth}px`;
    pad.style.height = `${on.offsetHeight}px`;
    pad.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
    if (!ready) { void pad.offsetWidth; pad.style.transition = ''; ready = true; bar.classList.add('has-glide'); }
  };
  new MutationObserver(place).observe(bar, { attributes: true, attributeFilter: ['class'], subtree: true });
  new ResizeObserver(place).observe(bar);
  place();
}

// ---------- name pill on the tab bar ----------
// Four icons in a glass bar. The chosen one sits in a tinted pill beside its name. The pill slides across and stretches on the way,
// the other icons move along to make room, and the new name arrives as the pill comes to rest.
export function namePill(bar) {
  const pane = el('span', { class: 'name-pill', 'aria-hidden': 'true' });
  bar.prepend(pane);
  const tabs = [...bar.querySelectorAll('button')], inside = tabs.map((b) => b.firstElementChild);
  const TIME = 450, LAG = 120;
  let left = 0, right = 0, frame = 0, was = null, spots = [];
  const chosen = () => tabs.find((b) => b.classList.contains('on')) || tabs[0];
  const where = () => inside.map((n, i) => tabs[i].offsetLeft + n.offsetLeft);
  const draw = () => { pane.style.transform = `translateX(${left}px)`; pane.style.width = `${right - left}px`; };
  const ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
  function go() {
    const now = chosen(), l = now.offsetLeft, r = l + now.offsetWidth;
    if (!now.offsetWidth || now === was) return;
    cancelAnimationFrame(frame);
    const old = was, before = spots;
    was = now;
    spots = where();
    if (!old || !moving()) { left = l; right = r; draw(); return; }
    inside.forEach((n, i) => { if (before[i] !== spots[i]) n.animate([{ transform: `translateX(${before[i] - spots[i]}px)` }, { transform: 'none' }], { duration: TIME, easing: 'cubic-bezier(.33, 1, .68, 1)' }); });
    old.querySelector('.tab-name').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 100 });
    now.querySelector('.tab-name').animate([{ opacity: 0, transform: 'translateX(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 190, delay: TIME - 170, easing: 'ease-out', fill: 'backwards' });
    const l0 = left, r0 = right, t0 = performance.now(), ahead = l > l0;
    const step = (t) => {
      const front = ease((t - t0) / (TIME - LAG)), back = ease((t - t0 - LAG) / (TIME - LAG));
      left = l0 + (l - l0) * (ahead ? back : front);
      right = r0 + (r - r0) * (ahead ? front : back);
      draw();
      if (t - t0 < TIME) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }
  const reset = () => { was = null; go(); };
  new MutationObserver(go).observe(bar, { attributes: true, attributeFilter: ['class'], subtree: true });
  new ResizeObserver(reset).observe(bar);
  document.fonts?.ready.then(reset);
}

// ---------- rolling counter ----------
// Only the digits that change roll. A falling number rolls down, a rising one rolls up. The parent carries the spoken value.
export function rollTo(node, to, from = to) {
  const next = to.toLocaleString('en-GB'), old = from.toLocaleString('en-GB').padStart(next.length, ' ');
  node.replaceChildren(...[...next].map((c, i) => {
    const was = old[old.length - next.length + i];
    const cell = el('span', { class: 'digit' }, el('span', { text: c }));
    if (moving() && from !== to && was !== c) {
      const d = to < from ? 1 : -1, ghost = el('span', { class: 'was', text: was.trim() });
      cell.append(ghost);
      const time = { duration: 400, delay: 100 * i, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' };
      cell.firstChild.animate([{ transform: `translateY(${-90 * d}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], time);
      ghost.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${90 * d}%)`, opacity: 0 }], time).finished.then(() => ghost.remove(), () => {});
    }
    return cell;
  }));
}

// ---------- folds ----------
export function setFold(btn, open) {
  btn.setAttribute('aria-expanded', String(open));
  const body = document.getElementById(btn.getAttribute('aria-controls'));
  body.classList.toggle('open', open);
  body.inert = !open;
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest?.('[data-fold]');
  if (!btn) return;
  const open = btn.getAttribute('aria-expanded') !== 'true';
  setFold(btn, open);
  btn.dispatchEvent(new CustomEvent('fold', { bubbles: true, detail: open }));
});

// ---------- hold to confirm ----------
export function holdButton(btn, act, question) {
  const MS = 1200;
  let timer = null, touched = false;
  btn.classList.add('hold');
  btn.prepend(el('span', { class: 'hold-fill', 'aria-hidden': 'true' }));
  const start = () => {
    if (timer) return;
    btn.classList.add('holding');
    timer = setTimeout(() => { stop(); act(); }, MS);
  };
  const stop = () => { clearTimeout(timer); timer = null; btn.classList.remove('holding'); };
  btn.addEventListener('pointerdown', (e) => { touched = true; if (e.button === 0) start(); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) btn.addEventListener(ev, stop);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); touched = true; if (!e.repeat) start(); } });
  btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); stop(); } });
  // A screen reader or switch sends a click with no press, so it gets a plain question instead.
  btn.addEventListener('click', () => { if (!touched && confirm(question)) act(); touched = false; });
}

// ---------- soft shake ----------
export function fault(input, message) {
  const id = `${input.id}-err`;
  let note = document.getElementById(id);
  if (!note) {
    note = el('span', { id, class: 'field-err', role: 'alert' });
    input.after(note);
    input.addEventListener('input', () => { note.textContent = ''; input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); });
  }
  note.textContent = message;
  input.setAttribute('aria-invalid', 'true');
  input.setAttribute('aria-describedby', id);
  input.focus();
  if (moving()) input.animate([0, -6, 6, -4, 4, -2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 400, easing: 'ease-out' });
}

// ---------- a button that shows it is working, and copy to tick ----------
export function busy(btn, on) {
  btn.classList.toggle('busy', on);
  if (on) btn.setAttribute('aria-busy', 'true'); else btn.removeAttribute('aria-busy');
}
export function copied(btn) {
  clearTimeout(btn.copyTimer);
  btn.dataset.label ||= btn.textContent;
  btn.style.minWidth = `${btn.offsetWidth}px`;
  btn.replaceChildren(el('span', { class: 'copied' }, done(20), document.createTextNode('Copied')));
  announce('Copied');
  btn.copyTimer = setTimeout(() => { btn.textContent = btn.dataset.label; btn.style.minWidth = ''; delete btn.dataset.label; }, 1600);
}

// ---------- shrinking headline ----------
// One logo and name: they move and scale with the scroll until they sit in the bar. The header sticks with only the bar showing.
export function shrinkingHeader(top) {
  const title = top.querySelector('.brand'), row = top.querySelector('.top-row'), name = top.querySelector('.name'), when = top.querySelector('.when');
  const BAR = 60;
  let shrink = 1, titleY = 0, rowY = 0, small = .4, frame = 0;
  const paint = () => {
    frame = 0;
    let p = desk.matches ? 0 : Math.min(1, Math.max(0, scrollY / shrink));   // the header is already small there
    top.style.setProperty('--head', Math.min(1, Math.max(0, scrollY) / shrink).toFixed(3));
    top.style.backgroundPositionY = `${Math.min(shrink, Math.max(0, scrollY))}px`;   // keeps the night sky in line with the page behind
    if (!moving()) p = p > .6 ? 1 : 0;
    title.style.transform = p ? `translateY(${titleY * p}px) scale(${1 - (1 - small) * p})` : '';
    row.style.transform = p ? `translateY(${rowY * p}px)` : '';
    when.style.opacity = p ? String(Math.max(0, 1 - p * 2)) : '';
    name.style.transform = p ? `translateY(${(when.offsetHeight / 2) * p}px)` : '';
  };
  const measure = () => {
    const safe = parseFloat(getComputedStyle(top).paddingTop) - 14;
    const h = top.offsetHeight;
    shrink = Math.max(1, h - BAR - safe);
    top.style.top = desk.matches ? '0px' : `${-shrink}px`;
    const centre = h - BAR / 2;
    titleY = centre - (title.offsetTop + title.offsetHeight / 2);
    rowY = centre - (row.offsetTop + row.offsetHeight / 2);
    small = 44 / title.offsetHeight;
    paint();
  };
  addEventListener('scroll', () => { frame ||= requestAnimationFrame(paint); }, { passive: true });
  new ResizeObserver(measure).observe(top);
  document.fonts?.ready.then(measure);
  measure();
}

// ---------- pull to refresh ----------
export function pullToRefresh(main, refresh) {
  const ring = el('div', { class: 'pull', 'aria-hidden': 'true' });
  ring.innerHTML = '<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="14" pathLength="100"/></svg>';
  main.before(ring);
  const LOCK = 56;   // reached after 160px of finger travel
  let startY = null, startX = 0, pull = 0, running = false;
  const set = (y, settle = false) => {
    main.style.transition = ring.style.transition = settle && moving() ? `transform .35s ${EASE}, opacity .35s` : 'none';
    main.style.transform = y ? `translateY(${y}px)` : '';
    ring.style.transform = `translateY(${Math.max(0, y / 2 - 16)}px)`;
    ring.style.opacity = String(Math.min(1, y / LOCK));
    ring.style.setProperty('--drawn', Math.min(1, y / LOCK) * 82);
    ring.classList.toggle('locked', y >= LOCK);
  };
  document.addEventListener('touchstart', (e) => {
    startY = null;
    if (running || e.touches.length > 1 || scrollY > 0 || document.querySelector('dialog[open], .menu')) return;
    if (e.target.closest('input[type=range], textarea, .strip, .tabs')) return;
    startY = e.touches[0].clientY; startX = e.touches[0].clientX; pull = 0;
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (startY === null) return;
    const dy = e.touches[0].clientY - startY;
    if (!pull && (dy < 6 || Math.abs(e.touches[0].clientX - startX) > dy)) { if (dy < -4 || Math.abs(e.touches[0].clientX - startX) > 10) startY = null; return; }
    if (e.cancelable) e.preventDefault();
    pull = Math.max(1, Math.min(90, dy * .35));
    set(pull);
  }, { passive: false });
  const end = async () => {
    if (startY === null) return;
    startY = null;
    if (pull < LOCK) { if (pull) set(0, true); pull = 0; return; }
    running = true;
    set(LOCK, true);
    ring.classList.add('spin');
    announce('Refreshing');
    try { await refresh(); } finally { ring.classList.remove('spin'); set(0, true); running = false; pull = 0; }
  };
  document.addEventListener('touchend', end);
  document.addEventListener('touchcancel', () => { if (startY !== null) { startY = null; pull = 0; set(0, true); } });
}

// ---------- growing card page ----------
export const canGrow = () => moving() && typeof document.startViewTransition === 'function';
export async function grow(from, change, to) {
  if (!canGrow() || !from) { change(); return; }
  let end = null;
  from.style.viewTransitionName = 'role';
  const t = document.startViewTransition(() => {
    from.style.viewTransitionName = '';
    change();
    end = to();
    if (end) end.style.viewTransitionName = 'role';
  });
  try { await t.finished; } catch { /* skipped */ }
  if (end) end.style.viewTransitionName = '';
}
