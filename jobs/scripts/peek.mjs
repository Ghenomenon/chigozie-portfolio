// Looping peek card: one card in focus, with part of the next one showing on each side.
// Every setting lives in one place, on .peek in elements.css: times, sizes and colours.
import { el, moving } from './ui.mjs';

const mod = (a, n) => ((a % n) + n) % n;
// Where card i sits when `pos` is in the middle: 0 is the middle, -1 and 1 the sides. It wraps, so the row has no ends.
export const offset = (i, pos, n) => mod(i - pos + n / 2, n) - n / 2;
// Steps from one card to another, the short way round.
export const shortest = (from, to, m) => { const d = mod(to - from, m); return d > m / 2 ? d - m : d; };
// A move needs five cards on the row to leave no gap, so a short list is repeated in whole sets.
export const copies = (m) => (m < 2 ? 1 : Math.ceil(5 / m));

const inOut = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const out = (t) => 1 - (1 - t) ** 3;
const PAUSE = '<path d="M9 6v12M15 6v12"/>', PLAY = '<path d="M8 5.500v13l10.500-6.500z"/>';

export function peek(root, { label, onChange = () => {}, paused = false, onPause = () => {} }) {
  const stage = el('div', { class: 'peek-stage' });
  const place = el('p', { class: 'peek-place' });
  const btn = el('button', { type: 'button', class: 'btn ic peek-play', onclick: () => { paused = !paused; onPause(paused); paint(); rest(); } });
  const bar = el('div', { class: 'peek-bar' }, place, btn);
  root.classList.add('peek');
  root.setAttribute('role', 'region');
  root.setAttribute('aria-roledescription', 'carousel');
  root.setAttribute('aria-label', label);
  root.append(stage, bar);

  let items = [], m = 0, n = 0, pos = 0, target = 0, frame = 0, timer = 0, key = null;
  let hover = false, keys = false, drag = null, seen = true, moved = false;
  const setting = (name) => parseFloat(getComputedStyle(root).getPropertyValue(name));

  function layout() {
    if (m < 2) return;
    const side = setting('--peek-side'), wide = setting('--peek-width'), show = setting('--peek-show');
    const step = .5 + side * wide * (.5 - show);           // puts exactly `show` of a side card inside the panel
    const w = stage.clientWidth;
    items.forEach((it, i) => {
      const o = offset(i, pos, n), near = Math.min(1, Math.abs(o));
      it.style.transform = `translateX(${(o * step * w).toFixed(2)}px) scale(${(1 - (1 - side) * near).toFixed(4)})`;
      it.style.setProperty('--near', (1 - near).toFixed(3));
      it.style.zIndex = near < .5 ? 1 : 0;
    });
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
  function paint() {
    if (!m) return;
    place.textContent = `Card ${now() + 1} of ${m}`;
    items.forEach((it, i) => it.classList.toggle('main', i % m === now()));
    const auto = m > 1 && moving();
    btn.hidden = !auto;
    btn.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paused ? PLAY : PAUSE}</svg>`;
    btn.setAttribute('aria-label', paused ? 'Play' : 'Pause');
    onChange(now());
  }
  // Once a move ends, the row slips back by whole sets, so the card in the middle is always the real one and not its copy.
  function settle() { pos = target = mod(Math.round(target), m); layout(); paint(); rest(); }
  function slide(to, ms, ease) {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    target = to;
    paint();
    if (!moving() || !ms) { settle(); return; }
    const from = pos, t0 = performance.now();
    const run = (t) => {
      const p = Math.min(1, Math.max(0, t - t0) / ms);
      pos = from + (to - from) * ease(p);
      layout();
      if (p < 1) frame = requestAnimationFrame(run); else settle();
    };
    frame = requestAnimationFrame(run);
  }
  const by = (d, ms = setting('--peek-move'), ease = inOut) => slide(Math.round(target) + d, ms, ease);
  const goTo = (i) => { const d = shortest(now(), i, m); if (d) by(d); };

  const held = () => paused || hover || keys || drag || !seen || document.hidden || !moving() || m < 2 || document.querySelector('.menu, dialog[open]');
  function rest() {
    clearTimeout(timer);
    if (m < 2) return;
    timer = setTimeout(() => { if (held()) rest(); else by(1); }, setting('--peek-rest'));
  }

  // ---------- hands ----------
  root.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
  root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hover = false; rest(); } });
  stage.addEventListener('pointerdown', (e) => {
    moved = false;
    if (m < 2 || e.button) return;
    cancelAnimationFrame(frame);
    drag = { x: e.clientX, y: e.clientY, from: pos, at: e.timeStamp, base: Math.round(target), live: false };
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.live) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      drag.live = moved = true;
      stage.classList.add('dragging');
    }
    const step = .5 + setting('--peek-side') * setting('--peek-width') * (.5 - setting('--peek-show'));
    pos = Math.min(drag.base + 1, Math.max(drag.base - 1, drag.from - dx / (step * stage.clientWidth)));
    layout();
  });
  const drop = (e) => {
    if (!drag) return;
    const d = drag, dx = e.clientX - d.x;
    drag = null;
    stage.classList.remove('dragging');
    const flick = Math.abs(dx) / Math.max(1, e.timeStamp - d.at) > .35;
    const turn = d.live && e.type === 'pointerup' && (flick || Math.abs(pos - d.base) > .22) ? -Math.sign(dx) : 0;
    slide(d.base + turn, pos === d.base + turn ? 0 : 320, out);
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  // A tap on a side card brings it to the middle. Its own buttons work only once it is there.
  stage.addEventListener('click', (e) => {
    if (m < 2) return;
    const r = stage.getBoundingClientRect(), half = setting('--peek-width') / 2, x = (e.clientX - r.left) / r.width - .5;
    const side = e.detail === 0 ? 0 : x < -half ? -1 : x > half ? 1 : 0;   // detail 0 is a key press or a screen reader
    if (!moved && !side) return;
    e.preventDefault();
    e.stopPropagation();
    if (!moved) by(side);
    moved = false;
  }, true);

  // ---------- keyboard ----------
  root.addEventListener('focusin', (e) => {
    keys = e.target.matches(':focus-visible');
    const i = items.findIndex((it) => it.contains(e.target));
    if (i >= 0 && m > 1 && keys) goTo(i % m);
  });
  root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) { keys = false; rest(); } });
  root.addEventListener('keydown', (e) => {
    if (m < 2) return;
    const to = { ArrowRight: now() + 1, ArrowLeft: now() - 1, Home: 0, End: m - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (e.key.startsWith('Arrow')) by(to - now()); else goTo(to);
    if (stage.contains(document.activeElement)) items[mod(to, m)].focus({ preventScroll: true });
  });

  new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; if (seen) rest(); }, { threshold: .4 }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) rest(); });
  new ResizeObserver(size).observe(root);
  document.fonts?.ready.then(size);

  return {
    // cards: [{ id, name, node }]. The same list again changes nothing, so the row does not jump while the app redraws.
    show(cards) {
      const next = cards.map((c) => c.id).join('|');
      if (next === key) return;
      key = next;
      cancelAnimationFrame(frame);
      const keep = now() || 0;
      m = cards.length;
      const real = cards.map((c, i) => el('div', { class: 'peek-item', ...(m > 1 ? { tabindex: '0' } : {}), role: 'group', 'aria-label': `Card ${i + 1} of ${m}. ${c.name}` }, c.node));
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
      bar.hidden = m < 2;
      stage.replaceChildren(...items);
      if (!m) return;
      pos = target = Math.min(keep, m - 1);
      size();
      settle();
    },
    refresh() { paint(); rest(); },
  };
}
