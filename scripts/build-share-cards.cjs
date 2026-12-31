// Builds one 1200x630 share card per page into assets/share/.
// Run from the repository root: node scripts/build-share-cards.cjs [slug]
// Needs Playwright (npm i playwright). The home card is assets/social-preview.png.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const img = (f) => 'file://' + path.join(ROOT, 'assets', f);

const cards = [
  { slug: 'home', eyebrow: 'Business & Commercial Analyst', title: 'Business and commercial analysis for sales and operations',
    sub: 'Excel, SQL, Power BI and Python case studies with stated limits.',
    tiles: [['15%', 'fewer stock discrepancies'], ['12%', 'higher on-time delivery rate'], ['8', 'case studies'], ['UK', 'right to work']] },
  { slug: 'tools', eyebrow: 'Tools I built', title: 'Data tools and automation',
    sub: 'Two job search apps on scheduled data feeds, and a hybrid engine simulator.',
    tiles: [['Daily', 'data feeds'], ['0 to 5', 'fit score for each job'], ['2', 'phone apps'], ['1', 'engine simulator']] },
  { slug: 'readmissions', eyebrow: 'Case study, Healthcare analytics', title: 'Readmission risk and capacity analysis',
    sub: '69,987 patients. Following up the highest-risk 20% reaches 37% of 30-day readmissions.',
    tiles: [['37.1%', 'of readmissions in the highest-risk fifth'], ['69,987', 'patients, public research data'], ['0.65', 'test AUC'], ['15', 'prioritised requirements']] },
  { slug: 'pricing-cost', eyebrow: 'Case study, Pricing and cost', title: 'Pricing, margin and profitability analysis',
    sub: 'Electronics brings 43% of revenue but 28% of estimated contribution.',
    tiles: [['43%', 'electronics share of revenue'], ['28%', 'electronics share of contribution'], ['240', 'orders, public sample data'], ['10,000', 'cost scenarios tested']] },
  { slug: 'sales-territory', eyebrow: 'Case study, Work experience', title: 'Territory sales growth',
    sub: 'Brewery sales across 200+ outlets, 2015 to 2017.',
    tiles: [['475', 'outlet visits a week, up from 350'], ['15%', 'higher sales a year, approximate'], ['95–110%', 'of monthly targets'], ['30+', 'new outlets in 12 months']] },
  { slug: 'usaid', eyebrow: 'Case study, Supply chain', title: 'Supply chain delivery performance analysis',
    sub: '10,324 USAID shipments across 43 countries. Late rate by fulfilment route.',
    tiles: [['17.2%', 'late from regional distribution centres'], ['5.3%', 'late direct from the vendor'], ['10,324', 'shipments, public data'], ['43', 'countries']] },
  { slug: 'warehouse', eyebrow: 'Case study, Synthetic data', title: 'Inventory performance dashboard in Power BI',
    sub: 'A simulated Power BI analysis, not a client engagement.',
    tiles: [['3,204', 'synthetic SKUs'], ['5 pages', 'Power BI report'], ['DAX', 'Power Query and data model'], ['No client', 'data is simulated']] },
  { slug: 'childcare', eyebrow: 'MSc team project, Business case', title: 'Staff retention business case',
    sub: 'A staged 12-month retention pilot with release gates and measures.',
    tiles: [['£20,000', 'illustrative cost cap'], ['12 months', 'three gated phases'], ['76.4%', 'staff wages as a share of income'], ['14 hrs', 'extra paid hours a week']] },
  { slug: 'fulfilment', eyebrow: 'Case study, Work experience', title: 'Order fulfilment process improvement',
    sub: 'Reported results from branch tracking, 2020 to 2023.',
    tiles: [['15%', 'fewer stock discrepancies'], ['10%', 'more orders per day'], ['12%', 'higher on-time rate'], ['8%', 'lower logistics cost']] },
  { slug: 'recommendations', eyebrow: 'MSc dissertation, Survey analysis', title: 'Consumer adoption of product recommendations',
    sub: 'Survey of Gen Z online grocery shoppers in Nigeria. Convenience sample.',
    tiles: [['151', 'complete survey responses'], ['0.637', 'effect of ease of use on intention'], ['0.190', 'effect of usefulness on intention'], ['62.9%', 'of variation in intention explained']] },
  { slug: 'cv', eyebrow: 'Curriculum vitae', title: 'Chigozie Nkwopara',
    sub: 'Business & Commercial Analyst. Reporting and MI. Power BI.',
    tiles: [['MSc', 'Business Analytics, with Commendation'], ['Nearly 4', 'years of operational analytics'], ['Power BI', 'DAX, SQL, Python and Excel'], ['UK', 'right to work, open to relocation']] },
  { slug: 'work-with-me', eyebrow: 'Work with me', title: 'Power BI reporting for small UK businesses',
    sub: 'Clear dashboards and SQL reports built from the spreadsheets you already use.',
    tiles: [['£1,500', 'fixed prices from'], ['15 min', 'free call to start'], ['Week 1', 'first draft'], ['3', 'packages to choose from']] },
];

const font = (f) => 'file://' + path.join(ROOT, 'assets', 'fonts', f);
const html = (c) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Hanken;src:url(${font('hanken-grotesk-wght.woff2')});font-weight:100 900}
@font-face{font-family:News;src:url(${font('newsreader-opsz-wght.woff2')});font-weight:200 800}
@font-face{font-family:Plex;src:url(${font('ibm-plex-mono-500.woff2')});font-weight:500}
*{box-sizing:border-box;margin:0}
body{position:relative;width:1200px;height:630px;background:#e9ecf1;color:#141c2b;font-family:News,serif;display:grid;grid-template-columns:590px 1fr;gap:44px;padding:56px;overflow:hidden}
svg{position:absolute;inset:0;width:100%;height:100%}
.l{position:relative;display:flex;flex-direction:column;justify-content:space-between}
.eyebrow{font:600 21px Hanken;color:#96004f}
h1{font:600 ${c.title.length > 60 ? 45 : c.title.length > 44 ? 52 : 60}px/1.06 Hanken;letter-spacing:-.035em;margin-top:18px;text-wrap:balance}
.sub{font-size:25px;line-height:1.4;color:#414c5f;margin-top:22px;text-wrap:pretty}
.name{font:600 24px Hanken;display:flex;gap:14px;align-items:center}
.name img{width:52px;height:52px;border-radius:12px}
.r{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:16px;align-content:center}
.tile{min-height:204px;display:flex;flex-direction:column;justify-content:space-between;background:#fffffff0;border:1px solid #fff;border-radius:16px;padding:26px 22px;box-shadow:0 18px 40px -18px #1b2b4455}
.tile b{font:500 ${Math.max(...c.tiles.map(([a]) => a.length)) > 7 ? 38 : 46}px/1 Plex;letter-spacing:-.07em;white-space:nowrap}.tile:first-child b{color:#96004f}
.tile span{font-size:21px;line-height:1.25;color:#414c5f}
</style></head><body>
<svg viewBox="0 0 1200 630" preserveAspectRatio="none"><path d="M0 560 C200 500 420 420 640 300 S1040 120 1200 90 V630 H0Z" fill="#d5e2ef"/><path d="M0 560 C200 500 420 420 640 300 S1040 120 1200 90" fill="none" stroke="#a9c1d8" stroke-width="2"/></svg>
<div class="l"><div><div class="eyebrow">${c.eyebrow}</div><h1>${c.title}</h1><p class="sub">${c.sub}</p></div>
<div class="name"><img src="${img('face.jpg')}">Chigozie Nkwopara</div></div>
<div class="r">${c.tiles.map(([a, b]) => `<div class="tile"><b>${a}</b><span>${b}</span></div>`).join('')}</div>
</body></html>`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  fs.mkdirSync(path.join(ROOT, 'assets', 'share'), { recursive: true });
  const only = process.argv[2];
  for (const c of cards.filter((x) => !only || x.slug === only)) {
    const tmp = path.join(ROOT, 'assets', 'share', '_' + c.slug + '.html');
    fs.writeFileSync(tmp, html(c));
    await page.goto('file://' + tmp);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: c.slug === 'home' ? path.join(ROOT, 'assets', 'social-preview.png') : path.join(ROOT, 'assets', 'share', c.slug + '.png') });
    fs.unlinkSync(tmp);
    console.log('wrote ' + c.slug);
  }
  await browser.close();
})();
