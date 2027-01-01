// Runs before the page paints, so the saved theme shows at once.
let t; try { t = localStorage.getItem('theme'); } catch (e) {}
document.documentElement.dataset.theme = t || 'light';
// One press, one save.
document.addEventListener('submit', (e) => { const f = e.target; if (f.dataset.sent) e.preventDefault(); f.dataset.sent = '1'; });
addEventListener('pageshow', () => document.querySelectorAll('form').forEach((f) => { delete f.dataset.sent; }));
