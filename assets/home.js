// Home page only. Loaded after site.js.
{
const $ = (id) => document.getElementById(id), { hold, moves } = window.site;

// Case index: a list beside its chart on wide screens, an accordion on phones.
const tabs = [...document.querySelectorAll('.row button')], phone = matchMedia('(max-width: 899px)');
const pick = (b) => tabs.forEach((t) => { t.setAttribute('aria-expanded', t === b); $(t.getAttribute('aria-controls')).classList.toggle('on', t === b); });
tabs.forEach((b) => b.addEventListener('click', () => { hold(b, 80); pick(phone.matches && b.getAttribute('aria-expanded') === 'true' ? null : b); }));
phone.addEventListener('change', () => { if (!phone.matches && !document.querySelector('.panel.on')) pick(tabs[0]); });

// Tools: press one to light up the case studies that used it. The links come from each case study page.
const kit = [...document.querySelectorAll('.kit button')], rows = [...document.querySelectorAll('.row')], idx = document.querySelector('.idx');
kit.forEach((b) => b.addEventListener('click', () => {
  const on = b.getAttribute('aria-pressed') !== 'true';
  kit.forEach((k) => k.setAttribute('aria-pressed', on && k === b));
  const hits = rows.filter((r) => { const hit = on && r.dataset.tools.split(' ').includes(b.dataset.tool); r.classList.toggle('hit', hit); return hit; });
  idx.classList.toggle('pick', on);
  $('kitnote').textContent = on ? `${b.textContent.trim()}: used in ${hits.length} case ${hits.length === 1 ? 'study' : 'studies'}` : '';
  if (on && !hits.some((r) => r.firstChild.getAttribute('aria-expanded') === 'true')) hits[0].firstChild.click();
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
  setTimeout(() => { $('copy').classList.remove('ok'); $('copyt').textContent = 'Copy'; }, 2600);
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
}
