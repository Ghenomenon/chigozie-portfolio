# Chigozie Nkwopara: Portfolio Website

Source for [chigozie-nkwopara.netlify.app](https://chigozie-nkwopara.netlify.app). A static site in plain HTML, CSS and JavaScript, with no build step.

## Pages

- A Work with me page (`/work-with-me`) for small-business reporting clients, with packages, terms and questions.
- Home, CV and six case studies: 30-day readmissions, USAID supply-chain delivery, warehouse inventory, fulfilment process improvement, online sales pricing and cost, and a desk-based staff retention business case (`/childcare-retention-case-study`, with the anonymised deck in `downloads/`).
- The readmissions page has an interactive patient dashboard and a follow-up capacity explorer. Both run on aggregate counts in `assets/overview-data.json` and `assets/capacity-data.json`, which are produced by [the analysis code](https://github.com/Ghenomenon/readmissions-case-study). No patient-level records are included.
- The pricing and cost scenario explorer runs on `assets/pricing-data.json`: order totals by category and month from a public 240-order sample, plus the stated cost assumptions. The SQL script and CSVs are in `downloads/`.
- The USAID dashboard runs on `assets/usaid-shipments.csv`, four fields derived from the public USAID Supply Chain Shipment Pricing dataset.

## Side apps

- `jobs/`: Job Radar. A daily job list with a sponsor check.
- `sponsor-radar/`: Sponsor Radar. Licensed sponsor employers and their job boards.
- `rotary-hybrid/`: a rotary engine simulator. `model.js` holds the geometry and the engine model, fitted to measured RX-8 figures and one MX-30 R-EV figure. `app.js` and `charts.js` run the page. `engine3d.js` is the 3D engine, built with esbuild from `src/engine3d.js` and three.js. `rotor.js` is the flat drawing for devices without 3D. `test.mjs` checks the model against the published RX-8 and engine size figures.
- `goal/` and `scriptable/`: personal tools, blocked on the live site.
- `netlify/functions/`: two functions, `advert.mjs` and `goal-sync.mjs`. Run their tests with `npm test`.

Job Radar and Sponsor Radar are not in the sitemap and carry `noindex`.

## Deploy

Netlify deploys from Git. `netlify.toml` sets the publish directory to the repository root, blocks repo internals and adds security headers. `_redirects` serves the clean page URLs. See `DEPLOYMENT.md`.

## Related repositories

[Readmissions analysis](https://github.com/Ghenomenon/readmissions-case-study) · [Readmissions Power BI report](https://github.com/Ghenomenon/readmissions-powerbi) · [USAID supply chain](https://github.com/Ghenomenon/usaid-supply-chain-analytics) · [Stockroom analytics](https://github.com/Ghenomenon/stockroom-analytics-powerbi) · [Online sales pricing and cost](https://github.com/Ghenomenon/online-sales-pricing-cost)
