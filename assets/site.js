// Shared by every page: theme, menu, fold-outs and scenes that play once when they come into view.
{
const root = document.documentElement, $ = (id) => document.getElementById(id);
const moves = root.classList.contains('move');
const still = document.body.hasAttribute('data-still'); // this page shows its content at once, with no entrance scenes

const hold = (el, ms) => { // keep a pressed heading still while something above it folds away
  const y = el.getBoundingClientRect().top, end = performance.now() + ms;
  const f = () => { const d = el.getBoundingClientRect().top - y; if (Math.abs(d) > .5) scrollBy({ top: d, behavior: 'instant' }); if (performance.now() < end) requestAnimationFrame(f); };
  requestAnimationFrame(f);
};
const tween = (ms, step) => {
  let id, t0; const f = (t) => { t0 ??= t; const p = Math.min(1, (t - t0) / ms); step(1 - (1 - p) ** 3); if (p < 1) id = requestAnimationFrame(f); };
  id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
};
const play = (el) => { el.classList.remove('wait', 'run'); void el.offsetWidth; el.classList.add('run'); };
const scene = (el, go, at) => {
  if (!el || !moves || !('IntersectionObserver' in window)) return;
  new IntersectionObserver((es, io) => es.forEach((e) => { if (e.isIntersecting) { io.disconnect(); go(el); } }), { threshold: at }).observe(el);
};
const stops = new Map();
const countUp = (b, ms) => { // figures climb to the value already in the page
  const text = b.dataset.t ??= b.textContent, m = text.match(/\d[\d,.]*/)?.[0].replace(/[,.]$/, '');
  if (!m || !moves) return;
  const to = +m.replace(/,/g, ''), dp = (m.split('.')[1] || '').length;
  stops.get(b)?.();
  stops.set(b, tween(ms, (p) => { b.textContent = p === 1 ? text : text.replace(m, (to * p).toLocaleString('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp })); }));
};
window.site = { hold, tween, play, scene, countUp, moves };

// Theme: follows the device until the visitor chooses.
const mode = $('theme-toggle');
const dark = () => (root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
const name = () => { root.classList.toggle('night', dark()); mode?.setAttribute('aria-checked', String(dark())); };
mode?.addEventListener('click', () => { root.dataset.theme = dark() ? 'light' : 'dark'; try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {} name(); });
name();

// Menu on small screens.
const menu = $('site-menu'), nav = $('site-nav');
const shut = () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); };
menu?.addEventListener('click', () => menu.setAttribute('aria-expanded', nav.classList.toggle('open')));
nav?.querySelectorAll('a').forEach((a) => a.addEventListener('click', shut));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav?.classList.contains('open')) { shut(); menu.focus(); } });
document.addEventListener('click', (e) => { if (nav?.classList.contains('open') && !e.target.closest('.mast')) shut(); });

// Fold-outs are native <details>, so they work with a keyboard and without this script.
document.querySelectorAll('.fold>summary').forEach((s) => s.addEventListener('click', () => hold(s, 520)));
const reveal = () => { // a link to something inside a closed fold-out opens it
  let t; try { t = location.hash.length > 1 && $(decodeURIComponent(location.hash.slice(1))); } catch (e) {}
  const d = t && t.closest('details.fold'); if (d && !d.open) { d.open = true; } if (d) requestAnimationFrame(() => t.scrollIntoView());
};
addEventListener('hashchange', reveal); reveal();
if (location.hash) addEventListener('load', () => setTimeout(() => { reveal(); }, 350)); // dashboards above may have grown
document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', () => { if (a.hash === location.hash) reveal(); }));
addEventListener('beforeprint', () => document.querySelectorAll('.fold').forEach((d) => { d.removeAttribute('name'); d.open = true; }));

// Workflow race, chart bars and headline figures.
const race = $('race');
if (race) { if (moves) race.classList.add('wait'); scene(race, play, .35); $('again')?.addEventListener('click', () => play(race)); }
document.querySelectorAll('.pc,.rd,.dashboard,.cr-panel,.tm-panel,.explorer,.tz,.wm-steps').forEach((e) => { if (!moves) return; e.classList.add('wait'); scene(e, play, .12); });
document.querySelectorAll('.case-kpis').forEach((e) => scene(e, () => e.querySelectorAll('strong').forEach((b, i) => countUp(b, 700 + i * 120)), .4));
document.querySelectorAll('.fold h2').forEach((h) => { if (!moves) return; h.classList.add('wait'); scene(h, () => h.classList.remove('wait'), .6); });
document.querySelectorAll('.habit>summary').forEach((e) => { if (!moves || still) return; e.classList.add('wait'); scene(e, () => e.classList.remove('wait'), .3); });
document.querySelectorAll('.triobody').forEach((e) => { if (!moves || still) return; e.classList.add('wait'); scene(e, play, .2); });
// Circular icon links send out three short rings the first time each one is seen.
document.querySelectorAll('.orb').forEach((e) => scene(e, () => e.classList.add('seen'), .8));
// Wide tables that scroll sideways can be reached and scrolled with a keyboard.
const reach = () => document.querySelectorAll('main .table-wrap, main .pm-wrap, main .scroll, main .body > div').forEach((e, i) => {
  if (!/auto|scroll/.test(getComputedStyle(e).overflowX)) return;
  if (e.scrollWidth > e.clientWidth + 1) { const h = e.closest('.fold')?.querySelector('h2')?.textContent; e.tabIndex = 0; e.setAttribute('role', 'region'); e.setAttribute('aria-label', `${h || 'Table'}, scrolling area ${i + 1}`); }
  else if (e.getAttribute('role') === 'region') ['tabindex', 'role', 'aria-label'].forEach((a) => e.removeAttribute(a));
});
let reachT; const later = () => { clearTimeout(reachT); reachT = setTimeout(reach, 150); };
addEventListener('load', () => setTimeout(reach, 600)); addEventListener('resize', later); document.addEventListener('toggle', later, true);

// Mouse-only pointer effects: one main button per page leans or pulls toward the pointer, and clickable cards catch a soft light.
if (moves && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const pull = [...document.querySelectorAll('[data-lean],[data-magnet]')], pos = new Map();
  pull.forEach((el) => { if (el.hasAttribute('data-magnet')) [...el.childNodes].forEach((n) => { if (n.nodeType === 3 && n.textContent.trim()) { const s = document.createElement('span'); s.className = 'ml'; n.replaceWith(s); s.append(n); } }); });
  let pt, frame = 0;
  const clamp = (v, m) => Math.max(-m, Math.min(m, v));
  const aim = () => {
    frame = 0;
    pull.forEach((el) => {
      const r = el.getBoundingClientRect(), p = pos.get(el) || [0, 0], cx = r.left + r.width / 2 - p[0], cy = r.top + r.height / 2 - p[1], zone = 60;
      const near = pt && pt.x > r.left - p[0] - zone && pt.x < r.right - p[0] + zone && pt.y > r.top - p[1] - zone && pt.y < r.bottom - p[1] + zone;
      const lean = el.hasAttribute('data-lean'), k = lean ? .3 : .35, max = lean ? 10 : 12;
      const x = near ? clamp((pt.x - cx) * k, max) : 0, y = near ? clamp((pt.y - cy) * k, max) : 0;
      pos.set(el, [x, y]); el.classList.toggle('pulling', near);
      el.style.setProperty('--mx', x + 'px'); el.style.setProperty('--my', y + 'px');
    });
  };
  const ask = () => { if (!frame) frame = requestAnimationFrame(aim); };
  if (pull.length) {
    document.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; pt = { x: e.clientX, y: e.clientY }; ask(); });
    document.documentElement.addEventListener('pointerleave', () => { pt = null; ask(); });
  }
  document.querySelectorAll('.next a').forEach((a) => a.addEventListener('pointermove', (e) => {
    const r = a.getBoundingClientRect(); a.style.setProperty('--sx', e.clientX - r.left + 'px'); a.style.setProperty('--sy', e.clientY - r.top + 'px');
  }));
}
}
