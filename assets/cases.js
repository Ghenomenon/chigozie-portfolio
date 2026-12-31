// The one list of case studies. The menu and the previous and next links on every page come from it.
{
const cases = [
  {"file": "fulfilment-case-study", "icon": "i-clipboard-check", "name": "Order fulfilment process improvement", "key": "15% fewer discrepancies", "group": "Operations and supply chain"},
  {"file": "usaid-case-study", "icon": "i-truck", "name": "Delivery performance analysis", "key": "17.2% late by regional centre", "group": "Operations and supply chain"},
  {"file": "warehouse-case-study", "icon": "i-package-search", "name": "Inventory management dashboard", "key": "90.8% had a stockout", "group": "Operations and supply chain"},
  {"file": "sales-territory-case-study", "icon": "i-store", "name": "Territory sales growth", "key": "350 to 475 visits a week", "group": "Commercial and finance"},
  {"file": "pricing-cost-case-study", "icon": "i-tag", "name": "Pricing and margin analysis", "key": "39% less at a 10% discount", "group": "Commercial and finance"},
  {"file": "childcare-retention-case-study", "icon": "i-users", "name": "Staff retention business case", "key": "£20,000 cost cap", "group": "Commercial and finance"},
  {"file": "readmissions-case-study", "icon": "i-heart-pulse", "name": "Readmission risk and capacity analysis", "key": "37.1% of readmissions", "group": "Healthcare and customer insight"},
  {"file": "recommendation-systems-case-study", "icon": "i-shopping-basket", "name": "Customer adoption research", "key": "0.637 ease of use", "group": "Healthcare and customer insight"}];
const file = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, ''), nav = document.getElementById('site-nav'), top = nav && [...nav.querySelectorAll('a')].find((a) => a.hash === '#work');
const svg = (i) => `<svg class="ic" aria-hidden="true"><use href="/assets/icons.svg#${i}"/></svg>`, url = (c) => '/' + c.file;

if (top) {
  const list = document.createElement('div'); let g = '';
  list.className = 'caselist'; list.id = 'caselist'; list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Case studies');
  list.innerHTML = cases.map((c) => `${c.group !== g ? `<p>${g = c.group}</p>` : ''}<a href="${url(c)}"${c.file === file ? ' aria-current="page"' : ''}>${svg(c.icon)}<span>${c.name}</span><b>${c.key}</b></a>`).join('');
  top.insertAdjacentHTML('beforeend', svg('i-chevron-down')); top.after(list); top.dataset.cases = ''; top.setAttribute('role', 'button'); top.setAttribute('aria-controls', 'caselist'); top.setAttribute('aria-expanded', 'false');
  const open = (on) => { nav.classList.toggle('cs', on); top.setAttribute('aria-expanded', String(on)); };
  nav.addEventListener('click', (e) => { if (e.target.closest('a') !== top || e.metaKey || e.ctrlKey) return; e.preventDefault(); e.stopImmediatePropagation(); open(!nav.classList.contains('cs')); }, true);
  top.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); top.click(); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('cs')) { open(false); top.focus(); } });
  document.addEventListener('click', (e) => { if (!nav.contains(e.target)) open(false); });
  nav.addEventListener('focusout', (e) => { if (e.relatedTarget && !nav.contains(e.relatedTarget)) open(false); });
}

// Case study pages: previous and next, and a way back that keeps your place.
const at = cases.findIndex((c) => c.file === file), next = document.querySelector('.next');
if (at > -1) {
  const home = `/#case-${at + 1}`, before = cases[(at + cases.length - 1) % cases.length], back = next?.firstElementChild;
  document.querySelector('.crumb')?.setAttribute('href', home);
  if (back) { back.href = url(before); back.classList.add('back'); back.innerHTML = `${svg('i-arrow-left')}<span><small>Previous case study</small>${before.name}</span>${svg(before.icon)}`; }
}

// Fetch a case study as soon as someone points at it, so it opens at once.
const got = new Set(), fetchAhead = (e) => { const a = e.target.closest?.('a[href*="case-study"]'); if (!a || got.has(a.href) || a.target) return; got.add(a.href); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.append(l); };
['pointerover', 'focusin', 'touchstart'].forEach((t) => document.addEventListener(t, fetchAhead, { passive: true }));
}
