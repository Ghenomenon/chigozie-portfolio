// Dashboard tables: press a column heading to sort the rows in view, and watch each row travel to its new place.
{
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const value = (row, i) => { const t = row.cells[i].textContent.trim(), n = parseFloat(t.replace(/[£,]/g, '')); return Number.isNaN(n) ? t : n; };
document.querySelectorAll('table[data-sort]').forEach((table) => {
  const body = table.tBodies[0], heads = [...table.tHead.rows[0].cells];
  const say = document.createElement('p'); say.className = 'sr-only'; say.setAttribute('role', 'status'); table.parentElement.after(say);
  let now = null; // {i, dir} once the visitor has chosen a column
  const mark = () => heads.forEach((h, i) => { if (now?.i === i) h.setAttribute('aria-sort', now.dir > 0 ? 'ascending' : 'descending'); else h.removeAttribute('aria-sort'); });
  const order = () => {
    const rows = [...body.rows];
    if (!now || rows.some((r) => r.cells.length !== heads.length)) return;
    rows.sort((a, b) => { const x = value(a, now.i), y = value(b, now.i); return now.dir * (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'en-GB')); });
    body.append(...rows);
  };
  // A filter redraws the rows, so the chosen order is put back without movement.
  const watch = new MutationObserver(() => { watch.disconnect(); order(); see(); }), see = () => watch.observe(body, { childList: true });
  see();
  heads.forEach((h, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.append(...h.childNodes); h.append(b);
    b.addEventListener('click', () => {
      const first = [...body.rows][0]; if (!first || first.cells.length !== heads.length) return;
      const from = new Map([...body.rows].map((r) => [r, r.getBoundingClientRect().top]));
      now = { i, dir: now?.i === i ? -now.dir : typeof value(first, i) === 'number' ? -1 : 1 };
      watch.disconnect(); order(); watch.takeRecords(); see(); mark();
      say.textContent = `Sorted by ${b.textContent.trim()}, ${typeof value(first, i) === 'number' ? (now.dir > 0 ? 'lowest first' : 'highest first') : (now.dir > 0 ? 'A to Z' : 'Z to A')}`;
      if (!calm.matches) from.forEach((top, r) => { const d = top - r.getBoundingClientRect().top; if (d) r.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.16,1,.3,1)' }); });
    });
  });
});
}
