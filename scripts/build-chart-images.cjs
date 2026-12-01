// Draws the static USAID chart image from the CSV, in the site palette.
// Run from the repository root: node scripts/build-chart-images.cjs
// Needs Playwright (npm i playwright). Rates are computed here, never typed in.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const rows = fs.readFileSync(path.join(ROOT, 'assets', 'usaid-shipments.csv'), 'utf8').trim().split(/\r?\n/).slice(1);
const groups = {};
for (const line of rows) {
  const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((c) => c.replace(/,$/, '').replace(/^"|"$/g, ''));
  const via = cells[2], delay = parseFloat(cells[3]);
  groups[via] = groups[via] || { n: 0, late: 0 };
  groups[via].n += 1;
  if (delay > 0) groups[via].late += 1;
}
const items = [
  ['From regional distribution centre', groups['From RDC']],
  ['Direct drop from vendor', groups['Direct Drop']],
];
const total = items.reduce((a, [, g]) => a + g.n, 0);
const pct = (g) => (g.late / g.n) * 100;
const MAX = 20; // axis maximum in percent
const fmt = (n) => n.toLocaleString('en-GB');
const font = (f) => 'file://' + path.join(ROOT, 'assets', 'fonts', f);
const top = Math.max(...items.map(([, g]) => pct(g))); // the higher rate is drawn in amber

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:"Fraunces Variable";font-weight:100 900;src:url(${font('fraunces-wght.woff2')}) format("woff2")}
@font-face{font-family:"Bricolage Grotesque Variable";font-weight:200 800;src:url(${font('bricolage-wght.woff2')}) format("woff2")}
@font-face{font-family:"IBM Plex Mono";font-weight:400;src:url(${font('ibm-plex-mono-400.woff2')}) format("woff2")}
@font-face{font-family:"IBM Plex Mono";font-weight:500 700;src:url(${font('ibm-plex-mono-500.woff2')}) format("woff2")}
*{box-sizing:border-box;margin:0}
body{width:1050px;height:525px;background:#FBF7EE;color:#16233A;font-family:'Bricolage Grotesque Variable',sans-serif;padding:34px 44px}
h1{font:650 30px 'Fraunces Variable',serif;letter-spacing:-.015em}
.sub{font-size:17px;color:#4F5A6E;margin-top:8px}
.plot{position:relative;margin-top:34px;margin-left:250px;margin-right:150px;height:230px}
.grid{position:absolute;top:0;bottom:30px;width:1px;background:#D3C8B3}
.tick{position:absolute;bottom:0;font:400 14px 'IBM Plex Mono',monospace;color:#4F5A6E;transform:translateX(-50%)}
.row{position:absolute;left:0;right:0;height:46px}
.lab{position:absolute;right:100%;margin-right:16px;top:0;height:46px;display:flex;flex-direction:column;justify-content:center;text-align:right;width:230px;font-size:17px;line-height:1.25}
.lab small{color:#4F5A6E;font-size:14px}
.bar{position:absolute;left:0;top:11px;height:24px;background:#16233A;border-radius:0}
.bar.hi{background:#BA680C}
.val{position:absolute;top:0;height:46px;display:flex;align-items:center;font:650 20px 'Fraunces Variable',serif;margin-left:10px;white-space:nowrap}
.axis{position:absolute;left:0;top:0;bottom:30px;width:1px;background:#4F5A6E}
.src{position:absolute;left:44px;right:44px;bottom:26px;font-size:14px;color:#4F5A6E;line-height:1.4}
</style></head><body>
<h1>Late-delivery rate by fulfilment route</h1>
<p class="sub">${fmt(total)} USAID shipments. Late means delivered after the scheduled date.</p>
<div class="plot">
${[0, 5, 10, 15, 20].map((t) => `<div class="grid" style="left:${(t / MAX) * 100}%"></div><div class="tick" style="left:${(t / MAX) * 100}%">${t}%</div>`).join('')}
<div class="axis"></div>
${items.map(([name, g], i) => `<div class="row" style="top:${24 + i * 74}px"><div class="lab">${name}<small>${fmt(g.late)} of ${fmt(g.n)} late</small></div><div class="bar${pct(g) === top ? ' hi' : ''}" style="width:${(pct(g) / MAX) * 100}%"></div><div class="val" style="left:${(pct(g) / MAX) * 100}%">${pct(g).toFixed(1)}%</div></div>`).join('')}
</div>
<p class="src">Source: USAID Supply Chain Shipment Pricing Data, observed records. Group differences are associations, not proof of cause.</p>
</body></html>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1050, height: 525 }, deviceScaleFactor: 1 });
  const tmp = path.join(ROOT, 'assets', '_usaid-chart.html');
  fs.writeFileSync(tmp, html);
  await page.goto('file://' + tmp);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(ROOT, 'assets', 'usaid-fulfill-via-chart.png') });
  fs.unlinkSync(tmp);
  console.log(items.map(([n, g]) => n + ': ' + g.late + '/' + g.n + ' = ' + pct(g).toFixed(1) + '%').join('\n'));
  await browser.close();
})();
