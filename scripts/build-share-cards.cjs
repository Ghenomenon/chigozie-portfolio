// Builds one 1200x630 share card per page into assets/share/.
// Run from the repository root: node scripts/build-share-cards.cjs
// Needs Playwright (npm i playwright). Charts come from real files in assets/.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const img = (f) => 'file://' + path.join(ROOT, 'assets', f);
const font = (f) => 'file://' + path.join(ROOT, 'assets', 'fonts', f);

const cards = [
  { slug: 'readmissions', eyebrow: 'Case study · Healthcare analytics', title: 'Who should receive follow-up after discharge?',
    sub: '69,987 patients. Following up the highest-risk 20% reaches 37% of 30-day readmissions.', image: 'readmissions-dashboard.png' },
  { slug: 'pricing-cost', eyebrow: 'Case study · Pricing and cost', title: 'Where does an online shop actually make its money?',
    sub: 'Electronics brings 43% of revenue but 28% of estimated contribution.', image: 'pricing-cost-explorer.png' },
  { slug: 'usaid', eyebrow: 'Case study · Supply chain', title: 'Where are late deliveries concentrated?',
    sub: '10,324 USAID shipments across 43 countries. Late rate by fulfilment route.', image: 'usaid-fulfill-via-chart.png' },
  { slug: 'warehouse', eyebrow: 'Case study · Synthetic data', title: 'Which inventory issues deserve attention first?',
    sub: 'A simulated Power BI analysis, not a client engagement.',
    tiles: [['3,204', 'synthetic SKUs'], ['5 pages', 'Power BI report'], ['DAX', 'Power Query and data model'], ['No client', 'data is simulated']] },
  { slug: 'childcare', eyebrow: 'Case study · Business case', title: 'Keeping the people who make care work',
    sub: 'A staged 12-month retention pilot with release gates and measures.',
    tiles: [['£20,000', 'illustrative cost cap'], ['12 months', 'three gated phases'], ['76.4%', 'staff wages as a share of income'], ['14 hrs', 'extra paid hours a week']] },
  { slug: 'fulfilment', eyebrow: 'Case study · Work experience', title: 'How can earlier stock checks make deliveries more reliable?',
    sub: 'Reported results from branch tracking, 2020 to 2023.',
    tiles: [['15%', 'fewer stock discrepancies'], ['10%', 'more orders per day'], ['12%', 'higher on-time rate'], ['8%', 'lower logistics cost']] },
  { slug: 'cv', eyebrow: 'Curriculum vitae', title: 'Chigozie Nkwopara',
    sub: 'Business and Commercial Analyst. Reporting and MI. Power BI.',
    tiles: [['MSc', 'Business Analytics, with Commendation'], ['4 yrs', 'operational analytics in logistics'], ['Power BI', 'DAX, SQL, Python and Excel'], ['UK', 'right to work, open to relocation']] },
  { slug: 'work-with-me', eyebrow: 'Work with me', title: 'Power BI reporting for small UK businesses',
    sub: 'Clear dashboards and SQL reports built from the spreadsheets you already use.',
    tiles: [['£1,500', 'fixed prices from'], ['15 min', 'free call to start'], ['Week 1', 'first draft'], ['3', 'packages to choose from']] },
];

const html = (c) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:"Fraunces Variable";font-weight:100 900;src:url(${font('fraunces-wght.woff2')}) format("woff2")}
@font-face{font-family:"Bricolage Grotesque Variable";font-weight:200 800;src:url(${font('bricolage-wght.woff2')}) format("woff2")}
@font-face{font-family:"IBM Plex Mono";font-weight:400;src:url(${font('ibm-plex-mono-400.woff2')}) format("woff2")}
@font-face{font-family:"IBM Plex Mono";font-weight:500 700;src:url(${font('ibm-plex-mono-500.woff2')}) format("woff2")}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#F5EFE3;color:#16233A;font-family:'Bricolage Grotesque Variable',sans-serif;display:flex;overflow:hidden}
.l{width:610px;padding:60px 56px;display:flex;flex-direction:column;justify-content:space-between;background:#16233A;color:#F5EFE3}
.eyebrow{font:500 15px 'IBM Plex Mono',monospace;letter-spacing:.14em;text-transform:uppercase;color:#F0A23A}
h1{font:650 ${c.title.length > 48 ? 42 : 50}px/1.1 'Fraunces Variable',serif;letter-spacing:-.015em;margin-top:22px;text-wrap:balance}
.sub{font-size:21px;line-height:1.5;color:#CBD3E1;margin-top:22px}
.name{font:600 22px 'Bricolage Grotesque Variable',sans-serif;display:flex;gap:14px;align-items:center}
.mono{font:600 30px 'Fraunces Variable',serif}.mono span{color:#F0A23A}
.r{flex:1;padding:32px;background:#EBE2D0;display:flex;align-items:center;justify-content:center}
.chart{width:100%;background:#FBF7EE;border:1px solid #D3C8B3;border-radius:2px;overflow:hidden;box-shadow:0 8px 24px #16233A22;display:flex;align-items:center;justify-content:center}
.chart img{display:block;width:100%;height:auto}
.tiles{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:20px}
.tile{background:#FBF7EE;border:1px solid #D3C8B3;border-radius:2px;padding:28px 24px;box-shadow:0 8px 24px #16233A22}
.tile b{display:block;white-space:nowrap;font:650 40px 'Fraunces Variable',serif;letter-spacing:-.015em;color:#16233A}
.tile span{display:block;margin-top:8px;font-size:18px;line-height:1.35;color:#4F5A6E}
</style></head><body>
<div class="l"><div><div class="eyebrow">${c.eyebrow}</div><h1>${c.title}</h1><p class="sub">${c.sub}</p></div>
<div class="name"><span class="mono">CN<span>.</span></span>Chigozie Nkwopara</div></div>
<div class="r">${c.image ? `<div class="chart"><img src="${img(c.image)}"></div>` : `<div class="tiles">${c.tiles.map(([a, b]) => `<div class="tile"><b>${a}</b><span>${b}</span></div>`).join('')}</div>`}</div>
</body></html>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  fs.mkdirSync(path.join(ROOT, 'assets', 'share'), { recursive: true });
  for (const c of cards) {
    const tmp = path.join(ROOT, 'assets', 'share', '_' + c.slug + '.html');
    fs.writeFileSync(tmp, html(c));
    await page.goto('file://' + tmp);
    await page.waitForLoadState('load');
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(ROOT, 'assets', 'share', c.slug + '.png') });
    fs.unlinkSync(tmp);
    console.log('wrote assets/share/' + c.slug + '.png');
  }
  await browser.close();
})();
