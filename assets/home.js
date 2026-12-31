// Home page only. Loaded after site.js.
{
const $ = (id) => document.getElementById(id), { hold, moves } = window.site;

// Case index: a list beside its chart on wide screens, an accordion on phones.
const tabs = [...document.querySelectorAll('.row button')], phone = matchMedia('(max-width: 899px)');
const pick = (b) => tabs.forEach((t) => { t.setAttribute('aria-expanded', t === b); $(t.getAttribute('aria-controls')).classList.toggle('on', t === b); });
tabs.forEach((b) => b.addEventListener('click', () => { hold(b, 80); pick(phone.matches && b.getAttribute('aria-expanded') === 'true' ? null : b); }));
phone.addEventListener('change', () => { if (!phone.matches && !document.querySelector('.panel.on')) pick(tabs[0]); });

// Tools: press one to light up the case studies that used it. The links come from each case study page.
const kit = [...document.querySelectorAll('.kit button')], rows = [...document.querySelectorAll('.feat,.row')], idx = document.querySelector('.idx');
kit.forEach((b) => b.addEventListener('click', () => {
  const on = b.getAttribute('aria-pressed') !== 'true';
  kit.forEach((k) => k.setAttribute('aria-pressed', on && k === b));
  const hits = rows.filter((r) => { const hit = on && r.dataset.tools.split(' ').includes(b.dataset.tool); r.classList.toggle('hit', hit); return hit; });
  document.getElementById('work').classList.toggle('pick', on);
  $('kitnote').textContent = on ? `${b.textContent.trim()}: used in ${hits.length} case ${hits.length === 1 ? 'study' : 'studies'}` : '';
  const inList = hits.filter((r) => r.matches('.row'));
  if (on && inList.length && !inList.some((r) => r.firstChild.getAttribute('aria-expanded') === 'true')) inList[0].firstChild.click();
}));

// One highlight sits behind the chosen case and slides to the next one. Phones use the accordion instead.
const here = document.createElement('i'); here.className = 'here'; here.setAttribute('aria-hidden', 'true'); idx.prepend(here);
const settle = () => {
  const on = tabs.find((t) => t.getAttribute('aria-expanded') === 'true')?.parentElement;
  idx.classList.toggle('slides', !phone.matches && !!on); if (phone.matches || !on) return;
  here.style.width = on.offsetWidth + 'px'; here.style.height = on.offsetHeight + 'px'; here.style.translate = `0 ${on.offsetTop}px`;
};
here.style.transition = 'none'; settle(); requestAnimationFrame(() => requestAnimationFrame(() => { here.style.transition = ''; }));
tabs.forEach((b) => b.addEventListener('click', settle)); new ResizeObserver(settle).observe(idx);

// Bars grow only when the visitor opens a case. On load they are already at their real length.
tabs.forEach((b) => b.addEventListener('click', () => idx.classList.add('used')));

// Discount model: contribution falls in a straight line, because product cost and fixed fees do not move.
const sets = { all: { rev: 80568, keep: 20221, perPoint: 782.2 }, el: { rev: 34982, keep: 5650, perPoint: 339.7 } };
const money = (n) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-GB');
const draw = (d = +$('cut').value) => {
  const s = sets[$('el').checked ? 'el' : 'all'], r = Math.round(d);
  const rev = s.rev * (1 - d / 100), keep = s.keep - s.perPoint * d, lost = Math.round((1 - keep / s.keep) * 100);
  $('cutv').value = r + '%';
  $('rv').textContent = money(rev); $('kv').textContent = money(keep);
  $('rs').textContent = r ? r + '% lower' : 'No discount';
  $('ks').textContent = !r ? 'No discount' : keep < 0 ? 'Costs exceed revenue' : lost + '% lower';
  $('rb').style.transform = `scaleX(${rev / s.rev})`;
  $('kb').style.transform = `scaleX(${Math.max(0, keep / s.keep)})`;
};
['cut', 'all', 'el'].forEach((id) => $(id).addEventListener('input', () => draw()));
draw();

// Copy the email address, and only confirm when it worked.
$('copy').addEventListener('click', async () => {
  let ok = true; try { await navigator.clipboard.writeText('nkwoparachigozie@gmail.com'); } catch (e) { ok = false; }
  $('copy').classList.toggle('ok', ok); $('copyt').textContent = ok ? 'Copied' : 'Press and hold the address to copy';
  setTimeout(() => { $('copy').classList.remove('ok'); $('copyt').textContent = 'Copy address'; }, 2600);
});

// One highlight slides between the tool buttons instead of each one switching on alone.
if (moves && document.querySelector('.kit')) {
  const box = document.querySelector('.kit'), pill = document.createElement('i'); pill.className = 'slide'; pill.setAttribute('aria-hidden', 'true'); box.prepend(pill); box.classList.add('sl');
  let shown = false;
  const place = () => {
    const on = kit.find((k) => k.getAttribute('aria-pressed') === 'true');
    if (!on) { pill.style.opacity = 0; shown = false; return; }
    if (!shown) pill.style.transition = 'none';
    pill.style.width = on.offsetWidth + 'px'; pill.style.translate = on.offsetLeft + 'px 0'; pill.style.opacity = 1;
    if (!shown) { void pill.offsetWidth; pill.style.transition = ''; shown = true; }
  };
  kit.forEach((b) => b.addEventListener('click', place)); addEventListener('resize', place);
}

// Case summary: a dialog that grows out of the open chart panel and shrinks back into it.
const peek = $('peek'); let from, opener;
const morph = (a, b, change) => {
  if (!moves || !document.startViewTransition) return change();
  a.style.viewTransitionName = 'case';
  document.startViewTransition(() => { a.style.viewTransitionName = ''; change(); b.style.viewTransitionName = 'case'; }).finished.finally(() => { b.style.viewTransitionName = ''; });
};
if (peek.showModal) document.querySelectorAll('.quick').forEach((q) => {
  const panel = q.closest('.panel'), parts = () => ['.say', '.bars', '.src>.note'].map((c) => panel.querySelector(c)?.cloneNode(true)), first = parts(), row = $(panel.getAttribute('aria-labelledby')).querySelector('span');
  q.hidden = false; q.setAttribute('aria-label', `Read the summary: ${row.firstChild.textContent}`);
  q.addEventListener('click', () => {
    from = panel; opener = q;
    $('peekt').textContent = row.firstChild.textContent; $('peekk').textContent = row.querySelector('small').textContent;
    const brief = panel.querySelector('.brief').cloneNode(true), best = document.createElement('p'), after = document.createElement('p'); brief.hidden = false;   // the result leads
    best.className = 'best'; best.textContent = $(panel.getAttribute('aria-labelledby')).querySelector('b').firstChild.textContent;
    after.className = 'after'; after.textContent = brief.lastElementChild.querySelector('dd').textContent; brief.lastElementChild.remove(); $('peekb').replaceChildren(best, after, brief);
    const now = parts(); $('peekpic').replaceChildren(...(now[1] ? now : first.map((n) => n.cloneNode(true))));   // charts that became interactive show their plain bars here
    $('peekgo').replaceChildren(panel.querySelector('.go').cloneNode(true));
    morph(panel, peek, () => { peek.showModal(); peek.scrollTop = 0; $('peekt').focus({ preventScroll: true }); });
  });
});
const back = () => { if (peek.open) morph(peek, from, () => { peek.close(); opener.focus({ preventScroll: true }); }); };
peek.querySelector('.shut').addEventListener('click', back);
peek.addEventListener('cancel', (e) => { e.preventDefault(); back(); });
peek.addEventListener('click', (e) => { if (e.target === peek) back(); });
}

// Glass menu over the hero, solid bar once the hero text reaches it.
{const m=document.querySelector('.mast'),h=document.querySelector('.uh .tag');new IntersectionObserver((e)=>m.classList.toggle('over',e[0].isIntersecting),{rootMargin:'-70px 0px 0px 0px'}).observe(h);}

// Hero, menu and chart effects. Figures are real: they come from the same data as each case study.
{
const $ = (id) => document.getElementById(id), { moves } = window.site, pc = (a, b) => (100 * a / b).toFixed(1) + '%', N = (n) => n.toLocaleString('en-GB');
const ease = (ms, step) => { if (!moves) return step(1); const t0 = performance.now(), f = (t) => { const q = Math.max(0, Math.min(1, (t - t0) / ms)); step(1 - (1 - q) ** 3); if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };

// Hero figures roll in digit by digit.
document.querySelectorAll('.uh .figs b').forEach(window.site.roll);

// The menu marks the section being read.
const nav = $('site-nav'), links = [...nav.querySelectorAll('a')], glide = document.createElement('i');
glide.className = 'glide'; glide.setAttribute('aria-hidden', 'true'); nav.prepend(glide); nav.classList.add('gl');
let was = null;
const mark = (id) => {
  const a = links.find((l) => l.hash === '#' + id) || null;
  links.forEach((l) => (l === a ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')));
  glide.style.opacity = a ? 1 : 0;
  if (a && nav.clientWidth) { const l = a.offsetLeft - 13, e = nav.clientWidth - a.offsetLeft - a.offsetWidth - 13; glide.className = 'glide' + (was ? (a.offsetLeft > was.offsetLeft ? ' fwd' : ' back') : ''); glide.style.setProperty('--l', l + 'px'); glide.style.setProperty('--e', e + 'px'); }
  was = a;
};
new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) mark(e.target.id || 'top'); }), { rootMargin: '-40% 0px -59% 0px' }).observe(document.querySelector('.uh'));
const watch = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) mark(e.target.id); }), { rootMargin: '-40% 0px -59% 0px' });
['work', 'skills', 'method', 'background', 'tools', 'contact'].forEach((id) => $(id) && watch.observe($(id)));

// Background results grow when seen.
const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { seen.unobserve(e.target); e.target.classList.add('seen'); } }), { threshold: .6 });
document.querySelectorAll('.ledger .res').forEach((r) => seen.observe(r));

// Delivery: switch transport mode. One scale, 0 to 30%, for every view.
const late = { All: [[927, 5404], [259, 4920]], Air: [[405, 2545], [182, 3568]], Truck: [[444, 1910], [11, 920]] };
const p1 = $('p1'), li = [...p1.querySelectorAll('.bars li')], modes = document.createElement('div');
modes.className = 'modes'; modes.setAttribute('role', 'group'); modes.setAttribute('aria-label', 'Transport mode');
modes.innerHTML = Object.keys(late).map((m) => `<button type="button" aria-pressed="false">${m}</button>`).join('');
const show = (m) => { [...modes.children].forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === m)));
  li.forEach((l, i) => { const [a, n] = late[m][i]; l.querySelector('b').textContent = pc(a, n) + ' late'; l.querySelector('.bar').style.width = 100 * a / n / .3 + '%'; });
  p1.querySelector('.note').textContent = `${N(late[m][0][0])} of ${N(late[m][0][1])} shipments against ${N(late[m][1][0])} of ${N(late[m][1][1])}. Bars run from 0 to 30%. An observed difference, not proof of cause.`; };
modes.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(b.textContent); });
p1.querySelector('.say').after(modes); show('All');

// Inventory: share of SKUs with a stockout, by category and zone. Shade runs from 0 to 100%.
const cats = ['Apparel', 'Automotive', 'Electronics', 'Groceries', 'Pharma'], zones = ['Zone A', 'Zone B', 'Zone C', 'Zone D'];
const heat = [[[153, 167], [163, 178], [130, 144], [119, 128]], [[156, 171], [175, 185], [134, 144], [143, 158]], [[162, 182], [156, 177], [131, 144], [130, 148]], [[146, 162], [166, 182], [120, 133], [129, 141]], [[153, 167], [180, 201], [135, 153], [129, 139]]];
const p3 = $('p3'), grid = document.createElement('div'), read = document.createElement('p');
grid.className = 'heat'; grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', 'Share of SKUs with a stockout by category and zone');
grid.innerHTML = '<span></span>' + zones.map((z) => `<span class="z">${z}</span>`).join('') + cats.map((c, i) => `<span class="c">${c}</span>` + heat[i].map(([a, n], j) => `<button type="button" data-c="${i}" data-z="${j}" aria-pressed="false" aria-label="${c}, ${zones[j]}: ${pc(a, n)}" style="--d:${i + j};--v:${(100 * a / n).toFixed(1)}">${Math.round(100 * a / n)}%</button>`).join('')).join('');
const base = 'Every square is 88% to 95%, so there is no single hotspot. Select one for its count.';
read.className = 'read'; read.setAttribute('aria-live', 'polite'); read.textContent = base;
grid.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true';
  grid.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(on && x === b))); const [a, n] = heat[b.dataset.c][b.dataset.z];
  read.innerHTML = on ? `<b>${pc(a, n)}</b> of ${cats[b.dataset.c]} SKUs in ${zones[b.dataset.z]} had a stockout: ${a} of ${n}.` : base; });
p3.querySelector('.say').textContent = 'Stockouts affect every category and zone'; p3.querySelector('.bars').replaceWith(grid, read);

// Readmissions: move the follow-up capacity and the dial answers.
const cap = { 5: [1050, 249], 10: [2100, 421], 15: [3150, 562], 20: [4200, 699], 25: [5250, 827], 30: [6299, 939], 35: [7349, 1034], 40: [8399, 1122], 45: [9449, 1208], 50: [10499, 1275] }, all = 1886;
const p4 = $('p4'), row = document.createElement('div'), D = 'M65.1 224.9A120 120 0 1 1 234.9 224.9'; row.className = 'dialrow';
row.innerHTML = `<svg id="gauge" viewBox="0 0 300 240" aria-hidden="true"><path class="k" d="${D}"/><path class="v" pathLength="100" d="${D}"/><g><path class="m" d="M252 140h36"/></g><text x="150" y="152"></text><text x="150" y="180" class="s">of readmissions</text></svg><div><label class="cap" for="capr"><span>Follow-up capacity <b></b></span><input type="range" id="capr" min="5" max="50" step="5" value="20"></label><p class="read" aria-live="polite"></p></div>`;
p4.querySelector('.bars').replaceWith(row);
const say = p4.querySelector('.say'), arc = row.querySelector('.v'), txt = row.querySelector('text'), r = $('capr'); let now = 0, turn = 0;
const paint = (v) => { now = v; arc.style.strokeDasharray = `${Math.max(.01, v * 100)} 200`; txt.textContent = (v * 100).toFixed(1) + '%'; };
const gauge = () => { const [f, c] = cap[r.value], to = c / all, from = now, me = ++turn;
  say.textContent = `Following up ${r.value}% of patients reaches ${(to * 100).toFixed(1)}% of readmissions`; row.querySelector('.cap b').textContent = r.value + '%'; r.setAttribute('aria-valuetext', r.value + '% of patients');
  row.querySelector('g').setAttribute('transform', `rotate(${135 + 270 * r.value / 100} 150 140)`);
  row.querySelector('.read').innerHTML = `<b>${N(c)}</b> of ${N(all)} readmissions, from ${N(f)} patients flagged. The thin mark shows an unranked list.`;
  ease(700, (q) => { if (me === turn) paint(from + (to - from) * q); }); };
r.addEventListener('input', gauge); paint(cap[20][1] / all); gauge();
$('c4').addEventListener('click', () => { if (p4.classList.contains('on')) { now = 0; gauge(); } });
}

// Each case has its own address, so Back returns to the case you left and a link can open one directly.
{
const go = () => { const n = location.hash.match(/^#case-(\d)$/)?.[1], el = n && document.querySelector(`[data-case="${n}"]`), b = el?.matches('.row') && el.firstChild; if (!el) return; if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); setTimeout(() => (b && innerWidth >= 900 ? document.querySelector('.more5') : el).scrollIntoView({ behavior: 'instant', block: 'start' }), 120); };
document.querySelectorAll('.row').forEach((r) => r.firstChild.addEventListener('click', () => { try { history.replaceState(null, '', '#case-' + r.dataset.case); } catch (e) {} }));
addEventListener('hashchange', go); go();
}
