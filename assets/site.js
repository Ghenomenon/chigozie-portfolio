// Shared by every page: theme, menu, fold-outs and scenes that play once when they come into view.
{
const root = document.documentElement, $ = (id) => document.getElementById(id);
const moves = root.classList.contains('move');

const hold = (el, ms) => { // keep a pressed heading still while something above it folds away
  const y = el.getBoundingClientRect().top, end = performance.now() + ms;
  const f = () => { const d = el.getBoundingClientRect().top - y; if (Math.abs(d) > .5) scrollBy({ top: d, behavior: 'instant' }); if (performance.now() < end) requestAnimationFrame(f); };
  requestAnimationFrame(f);
};
const play = (el) => { el.classList.remove('wait', 'run'); void el.offsetWidth; el.classList.add('run'); };
const scene = (el, go, at) => {
  if (!el || !moves || !('IntersectionObserver' in window)) return;
  new IntersectionObserver((es, io) => es.forEach((e) => { if (e.isIntersecting) { io.disconnect(); go(el); } }), { threshold: at }).observe(el);
};
// Figures arrive digit by digit, once. Screen readers get the whole figure.
const roll = (el) => {
  if (!moves || el.querySelector('.roll')) return;
  const text = el.textContent, say = document.createElement('span'), see = document.createElement('span'); let i = 0;
  say.className = 'sr sr-only'; say.textContent = text; see.className = 'roll'; see.setAttribute('aria-hidden', 'true');
  see.append(...[...text].map((c) => { if (!/\d/.test(c)) return c === ' ' ? '\u00a0' : c; const box = document.createElement('i'), d = document.createElement('i'); d.textContent = c; d.style.setProperty('--i', i++); box.append(d); return box; }));
  el.replaceChildren(say, see);
};
window.site = { hold, moves, roll };
document.querySelectorAll('.found strong, .ask strong').forEach((el) => scene(el, roll, .6));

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

// Workflow race.
const race = $('race');
if (race) { if (moves) race.classList.add('wait'); scene(race, play, .35); $('again')?.addEventListener('click', () => play(race)); }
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

// Wide tables and maps: fade the right edge while there is more to scroll to.
addEventListener('DOMContentLoaded',()=>{const boxes=document.querySelectorAll('.table-wrap,.scroll,.pm-wrap,.body>div:has(>table)');
const mark=(b)=>b.classList.toggle('fade-r',b.scrollWidth-b.clientWidth-b.scrollLeft>6),size='ResizeObserver' in window?new ResizeObserver((l)=>l.forEach((e)=>mark(e.target))):null;
boxes.forEach((b)=>{mark(b);b.addEventListener('scroll',()=>mark(b),{passive:true});size?.observe(b)})});
