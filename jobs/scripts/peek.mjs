// Slow landscape peek card: short points take the stage one at a time, with a third of the next one showing on each side.
// Every setting lives in one place, on .peek in elements.css: times, sizes and colours.
import { el, moving, announce } from './ui.mjs';

const mod = (a, n) => ((a % n) + n) % n;
// Where card i sits when `pos` is in the middle: 0 is the middle, -1 and 1 the sides. It wraps, so the row has no ends.
export const offset = (i, pos, n) => mod(i - pos + n / 2, n) - n / 2;
// Steps from one card to another, the short way round.
export const shortest = (from, to, m) => { const d = mod(to - from, m); return d > m / 2 ? d - m : d; };
// A move needs five cards on the row to leave no gap, so a short list is repeated in whole sets.
export const copies = (m) => (m < 2 ? 1 : Math.ceil(5 / m));

// The same curve as cubic-bezier(a, 0, b, 1) in CSS: flat at both ends, so a move starts and stops with no jerk.
export function curve(a, b) {
  const at = (u, p, q) => 3 * (1 - u) ** 2 * u * p + 3 * (1 - u) * u * u * q + u ** 3;
  return (t) => {
    if (t <= 0 || t >= 1) return Math.min(1, Math.max(0, t));
    let lo = 0, hi = 1;
    for (let i = 0; i < 24; i += 1) { const u = (lo + hi) / 2; if (at(u, a, b) < t) lo = u; else hi = u; }
    return at((lo + hi) / 2, 0, 1);
  };
}
const out = (t) => 1 - (1 - t) ** 3;
const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
// How far a card has dived in, from its distance to the middle. Cards stay small while they pass, and grow only close to the middle.
export const depth = (o) => smooth(1 - Math.abs(o) / .46);

export function peek(root, { label, onChange = () => {}, onOpen = () => {} }) {
  const stage = el('div', { class: 'peek-stage' });
  root.classList.add('peek');
  root.setAttribute('role', 'region');
  root.setAttribute('aria-roledescription', 'carousel');
  root.setAttribute('aria-label', label);
  root.append(stage);

  let items = [], m = 0, n = 0, pos = 0, target = 0, frame = 0, timer = 0, key = null;
  let holding = 0, longPress = false;
  let hover = false, keys = false, drag = null, seen = false, moved = false, stopped = false;
  let dive = 0, dived = false;           // the first card dives in when the row is first seen
  const setting = (name) => parseFloat(getComputedStyle(root).getPropertyValue(name));

  const TURN = 18;
  const stride = () => {
    const seenWide = setting('--peek-side') * setting('--peek-width') * Math.cos(TURN * Math.PI / 180);
    return .5 + seenWide * (.5 - setting('--peek-show'));   // puts exactly that share of a side card inside the panel
  };
  function layout() {
    if (!m) return;
    const side = setting('--peek-side'), step = stride(), w = stage.clientWidth;
    items.forEach((it, i) => {
      const o = m > 1 ? offset(i, pos, n) : 0, near = depth(o) * dive;
      if (m > 1) it.style.transform = `translateX(${(o * step * w).toFixed(2)}px) perspective(${w * 2}px) rotateY(${(-Math.sign(o) * TURN * (1 - depth(o))).toFixed(2)}deg) scale(${(side + (1 - side) * near).toFixed(4)})`;
      it.style.setProperty('--near', near.toFixed(3));
      it.style.setProperty('--title', smooth((near - .3) / .55).toFixed(3));
      it.style.setProperty('--line-in', smooth((near - .5) / .5).toFixed(3));
      it.style.zIndex = near > .02 ? 1 : 0;
    });
  }
  function enter() {
    if (dived) return;
    dived = true;
    if (!moving()) { dive = 1; layout(); return; }
    const t0 = performance.now(), ms = 900;
    const run = (t) => { dive = out(Math.min(1, Math.max(0, t - t0) / ms)); layout(); if (dive < 1) requestAnimationFrame(run); };
    requestAnimationFrame(run);
  }
  function size() {
    stage.style.height = '';
    if (m > 1) {   // every card is as tall as the tallest
      stage.classList.add('measure');
      const h = Math.max(...items.map((it) => it.firstElementChild.offsetHeight));
      stage.classList.remove('measure');
      stage.style.height = `${h}px`;
    }
    layout();
  }
  const now = () => mod(Math.round(target), m);
  const shown = () => mod(Math.round(pos), m);     // the card people can see in the middle, also during a move
  function paint() { if (m) onChange(now()); }
  // Once a move ends, the row slips back by whole sets, so the card in the middle is always the real one and not its copy.
  function settle(wait) { pos = target = mod(Math.round(target), m); layout(); paint(); rest(wait); }
  function slide(to, ms, ease, wait = 0) {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    target = to;
    paint();
    if (!moving() || !ms) { settle(wait); return; }
    const from = pos, t0 = performance.now();
    const run = (t) => {
      const p = Math.min(1, Math.max(0, t - t0) / ms);
      pos = from + (to - from) * ease(p);
      layout();
      if (p < 1) frame = requestAnimationFrame(run); else settle(wait);
    };
    frame = requestAnimationFrame(run);
  }
  const extra = () => setting('--peek-after');
  const by = (d, wait = 0) => slide(Math.round(target) + d, setting('--peek-move'), curve(setting('--peek-in'), setting('--peek-out')), wait);
  const goTo = (i) => { const d = shortest(now(), i, m); if (d) by(d, extra()); };
  function toggle() { stopped = !stopped; announce(stopped ? 'Row stopped' : 'Row moving'); rest(); }

  const held = () => stopped || hover || keys || drag || !seen || document.hidden || !moving() || m < 2 || document.querySelector('.menu, dialog[open]:not(.pane)');
  function rest(wait = 0) {
    clearTimeout(timer);
    if (m < 2) return;
    timer = setTimeout(() => { if (held()) rest(); else by(1); }, setting('--peek-rest') + wait);
  }

  // ---------- hands ----------
  root.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
  root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hover = false; rest(); } });
  // Hold to pause: the row waits for as long as the finger is down, and letting go does not open anything.
  const HOLD = 350;
  const letGo = () => { clearTimeout(holding); stage.classList.remove('holding'); };
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  stage.addEventListener('pointerdown', (e) => {
    moved = longPress = false;
    clearTimeout(holding);
    if (!e.button) holding = setTimeout(() => { longPress = true; stage.classList.add('holding'); }, HOLD);
    if (m < 2 || e.button) return;
    cancelAnimationFrame(frame);
    drag = { x: e.clientX, y: e.clientY, from: pos, at: e.timeStamp, base: Math.round(target), live: false };
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!longPress && Math.hypot(dx, e.clientY - drag.y) > 8) clearTimeout(holding);
    if (!drag.live) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      drag.live = moved = true;
      stage.classList.add('dragging');
    }
    pos = Math.min(drag.base + 1, Math.max(drag.base - 1, drag.from - dx / (stride() * stage.clientWidth)));
    layout();
  });
  const drop = (e) => {
    letGo();
    if (!drag) return;
    const d = drag, dx = e.clientX - d.x;
    drag = null;
    stage.classList.remove('dragging');
    const flick = Math.abs(dx) > 18 && e.timeStamp - d.at < 260;   // short and quick counts as one step
    const turn = d.live && e.type === 'pointerup' && (flick || Math.abs(pos - d.base) > .22) ? -Math.sign(dx) : 0;
    slide(d.base + turn, pos === d.base + turn ? 0 : 450, out, d.live ? extra() : 0);
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  // A tap on a side card brings it to the middle. A tap on the main card opens it.
  stage.addEventListener('click', (e) => {
    if (moved || longPress) { moved = longPress = false; return; }
    if (e.detail === 0) { const i = items.findIndex((it) => it.contains(e.target)); if (i >= 0) { if (i % m === shown()) open(); else goTo(i % m); } return; }   // a screen reader
    const r = stage.getBoundingClientRect(), half = setting('--peek-width') / 2, x = (e.clientX - r.left) / r.width - .5;
    const side = m < 2 ? 0 : x < -half ? -1 : x > half ? 1 : 0;
    if (side) by(side, extra()); else open();
  });
  const open = () => onOpen(shown(), items[shown()]);

  // ---------- keyboard ----------
  root.addEventListener('focusin', (e) => {
    keys = e.target.matches(':focus-visible');
    const i = items.findIndex((it) => it.contains(e.target));
    if (i >= 0 && m > 1 && keys) goTo(i % m);
  });
  root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) { keys = false; rest(); } });
  root.addEventListener('keydown', (e) => {
    const onCard = e.target.classList.contains('peek-item');
    if (onCard && e.key === ' ') { e.preventDefault(); toggle(); return; }
    if (onCard && e.key === 'Enter') { e.preventDefault(); open(); return; }
    if (m < 2) return;
    const to = { ArrowRight: now() + 1, ArrowLeft: now() - 1, Home: 0, End: m - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (e.key.startsWith('Arrow')) by(to - now(), extra()); else goTo(to);
    if (stage.contains(document.activeElement)) items[mod(to, m)].focus({ preventScroll: true });
  });

  new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; if (seen) { enter(); rest(); } }, { threshold: .4 }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) rest(); });
  new ResizeObserver(size).observe(root);
  document.fonts?.ready.then(size);

  return {
    // cards: [{ id, name, node }]. The same list again changes nothing, so the row does not jump while the app redraws.
    // `first` starts from the front, for when new cards have joined there.
    show(cards, { first = false } = {}) {
      const next = cards.map((c) => c.id).join('|');
      if (next === key) return;
      key = next;
      cancelAnimationFrame(frame);
      const keep = first ? 0 : now() || 0;
      m = cards.length;
      const real = cards.map((c, i) => el('div', { class: 'peek-item', tabindex: '0', role: 'button', 'aria-label': `Card ${i + 1} of ${m}. ${c.name}` }, c.node));
      items = [...real];
      for (let k = 1; k < copies(m); k += 1) {
        for (const r of real) {
          const c = r.cloneNode(true);
          c.inert = true;
          c.setAttribute('aria-hidden', 'true');
          for (const x of c.querySelectorAll('[data-id], [id]')) { x.removeAttribute('data-id'); x.removeAttribute('id'); }
          items.push(c);
        }
      }
      n = items.length;
      root.hidden = !m;
      root.classList.toggle('single', m === 1);
      stage.replaceChildren(...items);
      if (!m) return;
      pos = target = Math.min(keep, m - 1);
      size();
      settle();
    },
    refresh() { layout(); rest(); },
  };
}
