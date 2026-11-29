# Audit of the chigozie-portfolio site (repo-only, read-only)

Method note: all evidence is from repo files at /home/user/chigozie-portfolio (HEAD 38ce5b8). No web sources were used or needed. Most HTML is minified onto 1-6 lines (index.html = 6 lines, cv.html = 1 line, assets/site.js = 7 lines), so "line" citations are given as file + element/selector, with line numbers where meaningful (work-with-me.html, site.css blocks). "Source" links are repo paths.

## 1. Structure, positioning and target audience

### Takeaway
The site is a hiring-oriented portfolio for a UK Business/Commercial/Reporting-MI/BI analyst job search (open to relocation), with a late-added (27 Nov 2026) freelance "Work with me" sideline for small-business Power BI reporting. The two audiences (employers vs small-business clients) are served by one design and share the same five case studies, and the three side apps are not linked from the main site at all.

### Cited Findings
- Structure: 8 public pages (index, cv, work-with-me, 5 case studies) plus a Google-verification stub; clean URLs via 7 rewrite rules — [_redirects](/home/user/chigozie-portfolio/_redirects), [sitemap.xml](/home/user/chigozie-portfolio/sitemap.xml) (8 URLs, lastmod 2026-10-25 to 2026-11-27).
- Static, no build step, publish dir ".", functions dir netlify/functions; no [[headers]], caching or security-header config in [netlify.toml](/home/user/chigozie-portfolio/netlify.toml) (3 lines).
- Home positioning: title "Commercial reporting, Power BI & business analysis | Chigozie Nkwopara"; H1 "Clear reporting for commercial and operational decisions."; eyebrow "Business & Commercial Analyst · Newcastle upon Tyne, UK"; availability line "Open to UK Business, Commercial, Reporting / MI and Data / BI Analyst roles"; contact section repeats "Seeking UK Business Analyst, Commercial Analyst, Reporting / MI Analyst and Data / BI Analyst roles… relocation considered" — [index.html](/home/user/chigozie-portfolio/index.html) lines 1 and 7.
- Home page order: hero + MSc credential chip → evidence strip (Power BI & DAX / SQL & Python / Requirements & process analysis / Sales & operations) → featured Stockroom case study (dark card, 3 mini-metrics) → category filter + 4 project cards → Work-with-me band ("Fixed prices from £1,500. A first draft in week 1.") → About with a 4-column Descriptive/Diagnostic/Predictive/Prescriptive grid → Experience (3 rows + caption on current Hygiene Assistant job) → Contact — index.html lines 1-7.
- Work-with-me: H1 "Reporting that shows where your business makes and loses money."; 3 "who it's for" cards (online sellers, stock/delivery firms, clinics) each linking to a case study; packages Starter from £1,500 / Standard from £3,000 / Full from £5,000; monthly support £500/£800/£1,200; 4-step process; 4 examples; terms (50/50 payment, client owns dashboard, aggregate data only); 8-question FAQ; mailto CTA — [work-with-me.html](/home/user/chigozie-portfolio/work-with-me.html) lines 5-79. Page itself discloses "None is for a paying client" (line 43) and has a commented placeholder for testimonials (line 48).
- CV page is a web version with a PDF download; lists 4 projects (not the fulfilment study as a project), experience, career break 2017-2019, UK right to work, phone number shown — [cv.html](/home/user/chigozie-portfolio/cv.html), [Chigozie-Nkwopara-CV.pdf](/home/user/chigozie-portfolio/Chigozie-Nkwopara-CV.pdf) (2 pages, text matches web CV).
- README documents case-study data sources and related GitHub repos (5 repos under Ghenomenon) — [README.md](/home/user/chigozie-portfolio/README.md). [DEPLOYMENT.md](/home/user/chigozie-portfolio/DEPLOYMENT.md) is stale: describes a one-off "Chigozie-Portfolio-Revision.zip" manual-upload flow, "Six routes checked" (there are now 8 pages), and "Existing USAID, stockroom and fulfilment case studies retained"; contradicts netlify.toml/git-connected reality and omits Work with me, goal, jobs, sponsor-radar, functions.
- README "Pages" section omits the three side apps and the Netlify functions; README lists nothing about jobs/sponsor-radar/goal except in their own sub-READMEs.
- Positioning inconsistency across candidate documents: public site/CV say "Business & Commercial Analyst | Reporting / MI | Power BI"; the checked-in [jobs/cv.md](/home/user/chigozie-portfolio/jobs/cv.md) (and sponsor-radar/cv.md) say "Data analyst… Excel as a primary analysis tool… available for remote contract work", with a different LinkedIn slug (chigozie-nkwopara-52000469 vs chigozie-nkwopara).
- Dating oddities: readmissions project dated "Oct 2026" on CV; homepage "© 2026"; sitemap lastmod values for case studies pre-date later content changes (e.g. cv/usaid/warehouse/fulfilment all 2026-10-25) — cannot verify actual edits without per-file git diff.

### Inferences
- Primary audience is UK hiring managers/recruiters for BA/MI/BI roles; secondary is small UK businesses. Mixed positioning risks diluting both: the hero never mentions freelance, and the client page leans on the same "independent project" evidence with no client proof (testimonial placeholder still a comment).
- The thin real-world proof (one non-UK work-experience study with self-reported percentages, current job is Hygiene Assistant) is partly offset by the repo's honesty about limitations, which is the site's strongest differentiator.
- DEPLOYMENT.md and the README are maintenance debt; a new collaborator would be misled.

### Gaps
- No analytics, contact form or conversion tracking is in the repo, so which audience actually visits is unknown.
- Could not verify live Netlify behaviour (redirects, headers actually served) because the audit is repo-only.

## 2. Case studies (readmissions, pricing-cost, usaid, warehouse, fulfilment)

### Takeaway
The studies are unusually rigorous and candid about limits (explicit "not a client engagement", sensitivity analysis, data-fault write-ups), and two (readmissions, pricing-cost) are genuinely strong. But they are inconsistent in structure, depth, visuals, downloads, currency and metadata, and the fulfilment study carries the headline "results" with the weakest evidence and no visuals.

### Cited Findings
Readmissions — [readmissions-case-study.html](/home/user/chigozie-portfolio/readmissions-case-study.html) (80 lines, 41 KB, strongest)
- Hero KPIs: 69,987 patients, 9.0% readmission, AUC 0.65, 37.1% recall at 20% capacity; 5-stage Define/Prepare/Analyse/Validate/Communicate table; as-is and to-be swimlane diagrams (inline SVG with descriptive text); 6-gap table; requirements R1-R15 with acceptance criteria/priority/owner; interactive dashboard (#dashboard) and capacity explorer (#capacity-explorer); Power BI screenshot with long, informative alt text (1162x826, lazy); PDF (2.2 MB), capacity CSV, GitHub code, Power BI zip downloads.
- Candid limits: fictional "Meridian" baseline stated as assumed; "not for clinical use"; fairness finding (recall 32% vs 38%).
- Weak points: page is long (10 H2s); 0.65 AUC headline sits beside "37.1% recall" with limited plain-language framing for lay clients; Power BI zip is an external GitHub archive link.
Pricing-cost — [pricing-cost-case-study.html](/home/user/chigozie-portfolio/pricing-cost-case-study.html) (171 lines, 24 KB)
- Best-structured "finding → interpretation → next decision" tables; scenario explorer on assets/pricing-data.json; sensitivity table with Robust/Likely/Fragile verdicts (e.g. "Electronics… 43.4% of revenue but 27.9% of contribution… holds in 99.9% of cost scenarios"; "Books margin below 20%: 54%, Fragile"); downloads: SQL, cost-assumptions.csv, pricing-category-month.csv (all exist in downloads/).
- Weak points: no static image/alt anywhere on page (img count 0); the home card uses assets/pricing-cost-explorer.png (802x472) with empty alt; money in USD while stockroom uses GBP — mixed currency across the portfolio; "Items under $50 are 39.6% of orders" fine, but a 240-order Kaggle sample (marketplace dataset) limits credibility for a service page claiming to help real shops.
USAID — [usaid-case-study.html](/home/user/chigozie-portfolio/usaid-case-study.html) (482 lines, 18 KB)
- Hero line: 10,324 shipments, 43 countries; 17.2% late (no Incoterm via regional DC) vs 5.3% direct; two data faults found (30-40% freight averages; rows counted twice); RF ROC-AUC 0.82, 90% recall, 23% precision with explicit "not for deployment" caveat; interactive filter reads /assets/usaid-shipments.csv (286 KB).
- Weak points: CSS is a separate hand-written inline style block using its own :root variables inside @scope(.case-body) (line ~2-300) and 5 inline style attributes; only one image (usaid-fulfill-via-chart.png, 1050x525) displayed at width=420 with a generic alt "Late-delivery rates by fulfilment route" (no values); no on-page KPI strip like readmissions/pricing; no download links on the page (grep for downloads/ = none); meta description is the generic template "USAID supply-chain delivery performance — methods, evidence and decisions from Chigozie Nkwopara’s portfolio."; asset paths are relative (assets/…) unlike the root-relative paths elsewhere (works only because clean URL stays at root).
Warehouse/Stockroom — [warehouse-case-study.html](/home/user/chigozie-portfolio/warehouse-case-study.html) (44 lines, 12 KB)
- Honest: "simulated analysis, not a client engagement. No financial savings… were implemented or measured"; explorer on assets/stockroom-data.json (3,204 SKUs); findings: 90.82% SKUs with a stockout, 97.03% below threshold, correlation ≈ +0.008; admits £881,546.11 "confirms arithmetic… not economic realism".
- Weak points: the headline findings are dramatic but synthetic (90.82% stockout looks like an artefact of generated data); it is the FEATURED card on the home page ahead of the real-data studies, so the most prominent project is the least credible; only deliverable link is a GitHub-hosted PDF (external); generic meta description (same template); alt text on screenshot is fine but "Original Power BI overview" reads as internal.
Fulfilment — [fulfilment-case-study.html](/home/user/chigozie-portfolio/fulfilment-case-study.html) (1 line, 9 KB)
- Reports 15% fewer stock discrepancies, 10% more orders/day, 12% higher on-time rate, 8% lower logistics costs (2020–2023); page itself says these are reported outcomes with no baseline data ("KPI definitions for a future baseline", "What I would validate in a formal project"); no images, no charts, no downloads, no GitHub repo; its card on home uses a CSS text "process-art" placeholder instead of an image (index.html card 3).
- Weak points: these four numbers are the same ones in the CV and the generic jobs/cv.md, so the most-cited achievements rest on the least-evidenced study; acceptance tables are user-story templates rather than real artefacts.
Cross-study consistency
- Titles follow "X | Chigozie Nkwopara" but og:title is the bare page name; descriptions: readmissions, pricing, home and work-with-me are bespoke; usaid, warehouse, fulfilment use the identical template sentence.
- Every study has a "View CV" end CTA and a crumb back to #projects, and only pricing/readmissions have downloads; none has a "next case study" link or a clear "what to do with this" CTA to /work-with-me.
- Case pages share site.css but also each carry 1-2 inline <style> blocks wrapped in `@scope (.case-body)` (readmissions 2, warehouse 2, fulfilment 2, cv 2, usaid 1, pricing 1) — five slightly different mini design systems patched by overrides at the end of site.css ("Theme-aware overrides for page-level inline styles", "--blue:var(--green)").
- The home page says "Selected work / 01–05" but renders 1 featured + 4 cards, and the featured Stockroom card is visually dominant while the filter row sits below it and never filters it out in a meaningful way (feature has data-category="operations", so it does hide on other filters; see UX).

### Inferences
- Order by credibility should be readmissions > pricing-cost > usaid > fulfilment ≈ warehouse, but the home page leads with warehouse (synthetic data) and gives the readmissions headline no hero treatment.
- The fulfilment study should either become a short "experience" write-up with an evidence artefact, or be demoted, since it underpins the CV's headline metrics.
- A shared case-study template (KPI strip, "what I did / what I found / what to do", downloads row, next-case link, CTA) would remove the inline-style drift and fix inconsistent metadata.

### Gaps
- Did not render pages in a browser; visual quality inferred from markup and screenshots only.
- Cannot verify the correctness of the analytics (numbers are taken as stated; external repos not inspected).

## 3. Design and UX (site.css, site.js, typography, mobile, dark mode)

### Takeaway
A coherent editorial look (Georgia display serif, system sans, monospace eyebrows, navy/mint/coral palette) with working theme toggle, skip link and reduced-motion handling; but the CSS is a layered patch (three palette passes in one 76-line file), several overrides fight each other, text sizes are small, and the case pages' dark mode is likely patchy.

### Cited Findings
- [assets/site.css](/home/user/chigozie-portfolio/assets/site.css) is 76 lines/18 KB of minified rules with three successive overrides: original green palette (lines 1-2), "Portrait: clean rectangular frame" overriding the arch portrait (the original `.portrait{border-radius:180px…}` rules are dead), then "Palette B: navy, mint, coral and yellow" re-declaring :root vars and re-overriding `--green` to navy #1D3557 (so "green" tokens now mean navy; name/semantic mismatch). Dead/duplicate rules include two `.portrait` systems and `.skill-grid` + `.analytics-grid`.
- Typography: system-ui body 16px/1.65; headings Georgia 400 with letter-spacing -.045em; many UI texts are 10-13px (`.tag` 10px, `.mini-metrics span` 10px, `.eyebrow` 11px mono, `.project-card p` 13px, `.text-link` 12px, `.footer` 11px, `.explorer-result span` 11px, `.reset` 11px). Small sizes hurt readability and fail typical mobile comfort.
- No webfonts for the main site (good for performance; the Georgia serif is platform-dependent). Side apps self-host Archivo/Bricolage woff2 (90 KB + 41 KB, duplicated in jobs/fonts and sponsor-radar/fonts); goal/index.html loads Google Fonts (Fraunces, Inter) from fonts.googleapis.com.
- Dark mode: toggle only, driven by localStorage 'theme' and `data-theme`; there is NO `prefers-color-scheme` media query anywhere (grep returns 0 in site.css and all HTML), so first-time visitors with a dark OS see light. Early inline script prevents flash for stored dark preference — good.
- Dark mode coverage on case pages depends on @scope-wrapped inline styles with hard-coded colours (e.g. usaid `.tag` colour #355f5b, `--blue:#1d4f91` redefined inside scope; `.case-body{--blue:var(--green)…}`) plus `main.case-body .box{…}` overrides; cv.html inline CSS hard-codes `body{background:#edf1ed;color:#17212f}` and `main{background:white}` inside @scope(.case-body) — risk that case/CV pages are not fully dark-mode safe. (Not rendered; inferred from CSS.)
- Layout/mobile: breakpoints at 1000px and 700px; nav collapses to a Menu button at <=700px with aria-expanded, Escape-to-close, auto-close on link click; extra rule for 701-860px nav squeeze; `.project-grid` goes 3→2 cols (and is forced to 2 cols ≥1001px by the "Palette B" override, so the 3-column rule is never used on desktop); tables get `.table-wrap` overflow only where applied; README claims 390px mobile tests passed with no overflow.
- Visual consistency: index/work-with-me use the full design; case pages mix site tokens and per-page palettes (usaid blue --blue, red #b44b43 vs #ED553B); work-with-me reuses `.experience-row`/`.contact` and adds its own `.wm-*` set (clean, reuses tokens).
- Interaction: project filter buttons use aria-pressed and a visually-hidden status (`#filter-status.skip` with role=status — but `.skip` is `position:absolute;top:-80px`, so it is off-screen rather than visually hidden but still announced; fine). Filtering hides cards but the feature card (`data-category="operations"`) also hides under Healthcare/Commercial filters, leaving a project grid with no feature — and the filter row sits between feature and grid.
- Hero: "Explore my work ↘" and "View my CV ↗" buttons; availability dot; portrait with credential chip overlay at absolute left:-28px (can overflow on narrow viewports; mitigated with -14px at <=700px).
- site.js (assets/site.js, 7 lines, 8.9 KB) bundles code for four unrelated pages (readmissions capacity + dashboard, stockroom dashboard) loaded by every page, including home, CV and work-with-me, each guarded by element-ID checks. Everything is minified single-line code with no comments, hard to maintain; pricing and USAID pages carry their own inline scripts.
- `scroll-behavior:smooth` is disabled for prefers-reduced-motion — good. Focus-visible outlines (3px) defined; skip link present on all pages.

### Inferences
- A single design-token refactor (rename --green→--brand, delete dead rules, add `@media (prefers-color-scheme: dark)` default, bump min font-size to 12-13px) would reduce risk and size without a redesign.
- Splitting site.js into a small core + per-page modules would avoid shipping dashboards' code to every page.

### Gaps
- No screenshots/browser run: dark-mode contrast, wrap behaviour, tap-target size on mobile are inferred rather than observed.

## 4. SEO and social sharing

### Takeaway
Basics are in place (unique titles, canonical, OG image, sitemap, robots, one H1 per page) but the structured data, per-page social titles and a current preview image are missing, and the preview image is visibly stale.

### Cited Findings
- All 8 public pages have `<title>`, meta description, canonical, og:title/description/type/url/image and twitter:card=summary_large_image; no `og:image:alt`, `og:image:width/height`, `og:site_name`, `twitter:title/description/image` (twitter falls back to OG), no `<meta name="theme-color">` — e.g. [index.html](/home/user/chigozie-portfolio/index.html) line 1.
- No JSON-LD anywhere (ld+json = False on every page). No Person/WebSite/ProfilePage/ProfessionalService/CreativeWork schema, no breadcrumbs.
- [assets/social-preview.png](/home/user/chigozie-portfolio/assets/social-preview.png) (1200x630, 229 KB) is a screenshot of an OLD hero: headline "Clear evidence. Better decisions.", eyebrow "BUSINESS ANALYST · NEWCASTLE UPON TYNE", old green palette, nav without "Work with me", cut off mid-CTA. The live site now has a different H1, navy/coral palette and "Work with me" nav, so every share (incl. /work-with-me and all case studies) shows an outdated, generic image. DEPLOYMENT.md claims "Updated social preview" but the current image no longer matches.
- Same single OG image on all pages: the case studies and Work with me have no page-specific image.
- OG title differs from `<title>` (e.g. home og:title lacks " | Chigozie Nkwopara"; cv og:title is just "CV"; work-with-me og:title "Power BI reporting for small UK businesses | …" differs from its title "Work with me | …").
- Descriptions: usaid/warehouse/fulfilment use the same boilerplate "… — methods, evidence and decisions from Chigozie Nkwopara’s portfolio." (low click-through value); readmissions description is thin ("A healthcare analytics portfolio case study using…"). pricing-cost and work-with-me are the only truly keyword-rich ones.
- [robots.txt](/home/user/chigozie-portfolio/robots.txt): `User-agent: *  Allow: /` + Sitemap line; does NOT disallow /jobs/, /sponsor-radar/, /goal/, /netlify/, /downloads/ internals; those apps individually carry `<meta name="robots" content="noindex">` (jobs/index.html, sponsor-radar/index.html, goal/index.html) so they are blocked from indexing, but their static files (e.g. /jobs/cv.md, /sponsor-radar/data/jobs.json 8.3 MB, /jobs/data/jobs.json 925 KB) remain crawlable/public.
- [sitemap.xml](/home/user/chigozie-portfolio/sitemap.xml): 8 URLs, no priority/changefreq (fine); lastmod values appear hand-maintained; no sitemap entries for downloads (PDF/CSV).
- Google Search Console verification file googlee917b3614bd083d1.html at root (53 bytes) — fine, no lang/title.
- Canonical host is chigozie-nkwopara.netlify.app (a *.netlify.app subdomain): no custom domain, which limits professional credibility and SEO equity (README, canonical, sitemap all hard-code it).
- Alt text: home hero portrait alt="Chigozie Nkwopara" (weak but acceptable; no width/height mismatch issue); feature visual alt is descriptive; the 3 project-card thumbnails have `alt=""` and are wrapped in `aria-hidden="true" tabindex="-1"` links (intentionally decorative since the text link exists); case-study screenshots have good alts (readmissions excellent, warehouse good, usaid generic).
- Heading hierarchy: one H1/page; home H2s for sections, H3 for cards; the home eyebrow and "Selected work / 01–05" label are non-semantic text.
- Project pages are clean-URL (`/readmissions-case-study`) but the .html versions also resolve (Netlify serves both; `_redirects` rewrites with 200 not 301) — duplicate-URL risk mitigated only by canonical tags.

### Inferences
- Regenerating social-preview.png (and ideally one per case study with the headline stat) is the single highest-leverage fix for shared links (LinkedIn is the main channel per the contact section).
- Adding Person + WebSite JSON-LD, og:image:alt and per-page descriptions are low-effort wins.
- Custom domain would help both credibility (recruiters see "netlify.app") and indexing.

### Gaps
- Did not check Search Console, actual ranking or whether Google indexes the side-app assets; cannot validate the live OG rendering without fetching the deployed site.

## 5. Accessibility, performance, broken links and stale content

### Takeaway
Accessibility fundamentals are good (skip link, landmarks, lang, focus outlines, aria-pressed/expanded, reduced motion, alt text) and internal links all resolve; performance is fine for the main site but the repo ships ~25 MB of side-app data and a CV with personal contact details in public JSON/markdown files, and several documents are stale.

### Cited Findings
Accessibility
- Every public page: `lang="en"`, one `<main id="main">`, skip link, labelled nav (`aria-label="Main navigation"`), `aria-current="page"` on Work with me, `aria-expanded` menu button, focus-visible outline 3px, `<details>` FAQ on work-with-me (native keyboard support). 0 images missing alt attributes across all pages.
- Concerns: small text (10-13px) with muted colours — light-mode `--muted:#4A5B73` on #F1F1F1 is ≈6.5:1 (OK) but `.tag` 10px, `.mini-metrics span` 10px and footer 11px are below comfortable size; dark-mode `.theme-toggle` and `.menu-toggle` are small tap targets (12px text, ~6px padding); the theme toggle label changes ("Dark"/"Light") but there is no `aria-pressed`; the filter live region uses class `skip` (off-screen).
- Interactive explorers: slider `#capacity` and selects have labels (`.explorer-controls label`); bars (`.rd-bar`) are text-bearing spans — fine; capture bar sets aria-label dynamically; dashboards fail gracefully with an explanatory message if JSON fails to load (site.js catch handlers).
- Case pages' project-card links in index.html are `tabindex="-1" aria-hidden="true"`, leaving one focusable link per card (OK).
- No `prefers-contrast`/forced-colors handling; colour alone indicates Robust/Fragile/red margins in the pricing table (also has text verdicts).
Performance (sizes from `find -printf`)
- Images: social-preview 229 KB; warehouse-overview.png 139 KB (1494x864), readmissions-dashboard.png 94 KB, pricing-cost-explorer.png 55 KB, usaid-fulfill-via-chart.png 11 KB; hero portrait webp 38 KB (475x594 attrs) — good. PNGs are not converted to WebP/AVIF and not served with explicit width/height on home cards (only hero has width/height), risking layout shift; below-fold images use `loading="lazy"` (good).
- Data: assets/usaid-shipments.csv 287 KB, stockroom-data.json 137 KB, overview-data.json 67 KB, capacity-data.json, pricing-data.json — loaded only on their pages. CSS 18 KB and JS 8 KB unminified-ish single files, no hashing/caching headers (netlify.toml has none → Netlify default `max-age=0, must-revalidate`).
- Downloads: readmissions-case-study.pdf 2.2 MB linked from the case study (not preloaded).
- Fonts: none on the main site (system stack). Goal app depends on Google Fonts (third-party request, privacy/performance cost) while the other two apps self-host.
- Repo bulk: sponsor-radar/data/jobs.json 8.3 MB (daily-rewritten via GitHub Actions commits), jobs/data/jobs.json 925 KB, register.bin 484 KB, jobs/vendor/anthropic-sdk.min.mjs 403 KB, duplicated fonts and places.json (219 KB ×2). Total repo ≈ 23 MB; publish dir = repo root, so everything including READMEs, scripts, tests, docs/ and `research_notes` would be deployed (publish = ".").
Broken links / stale content
- Internal link check (all href/src and fragment targets across the 9 HTML files, clean-URL aware): 0 broken internal links or fragment anchors.
- External links not checkable offline; the warehouse PDF link points to GitHub blob (Stockroom%20Analytics.pdf), CV pages link github.com/Ghenomenon repos — unverified.
- Stale/inconsistent: DEPLOYMENT.md (see §1); README "Pages" omits apps; social-preview.png old hero; sitemap lastmod values; jobs/README refers to "Claude Opus 5.5" and an in-browser API key flow (not part of the portfolio narrative); `docs/superpowers/specs|plans` files shipped in the public root; fulfilment study outcomes stated as "2020–2023" while the CV describes the same role as "Jan 2020 – Oct 2023".
- Privacy/PII exposure on the deployed site: [jobs/cv.md](/home/user/chigozie-portfolio/jobs/cv.md) and sponsor-radar/cv.md are publicly fetchable at /jobs/cv.md and /sponsor-radar/cv.md and contain a home postcode ("NE6 2RP"), phone number and a different LinkedIn URL; the web CV deliberately publishes the phone but not the postcode. Also the committed `docs/superpowers/specs/2026-11-27-goal-countdown-design.md` and goal README describe a private revenue-goal tracker (README says no personal dates are stored).
- Security: no security headers (CSP, X-Content-Type-Options, Referrer-Policy) in netlify.toml; goal-sync function uses a bearer token env var (token is not in repo); advert.mjs function fetches arbitrary URLs for the job apps (SSRF/abuse surface; not reviewed in depth).

### Inferences
- The main-site performance profile is good (no web fonts, small JS, lazy images); the realistic risks are un-hashed caching, convert/resize PNGs, and an overly broad publish root.
- Moving the side apps to a separate Netlify site (or a `public/` publish dir) would avoid shipping cv.md, scripts, tests, docs, and 8 MB feed data with the portfolio and would fix the PII exposure.

### Gaps
- No Lighthouse/axe run; contrast ratios are estimated from token values, not measured.
- External-link status not verified (no network checks performed).
- Did not read netlify/functions/advert.mjs in depth for security.

## 6. Side projects surfaced from the main site (jobs, sponsor-radar, goal)

### Takeaway
They are not surfaced at all. No page, nav item, footer link, sitemap entry or README mention on the portfolio points to /jobs/, /sponsor-radar/ or /goal/; they exist as noindex PWAs for personal use, deployed under the same Netlify site.

### Cited Findings
- grep -il for "jobs/", "sponsor-radar", "/goal" across all root *.html files returned no matches, so no page links to the apps; nav = Work/About/Experience/Work with me/Contact/CV; footer = Email/LinkedIn/GitHub — [index.html](/home/user/chigozie-portfolio/index.html) lines 1, 7.
- Not in [sitemap.xml](/home/user/chigozie-portfolio/sitemap.xml); each app declares `<meta name="robots" content="noindex">` ([jobs/index.html](/home/user/chigozie-portfolio/jobs/index.html), [sponsor-radar/index.html](/home/user/chigozie-portfolio/sponsor-radar/index.html), [goal/index.html](/home/user/chigozie-portfolio/goal/index.html)); not in _redirects (served at /jobs/, /sponsor-radar/, /goal/ by directory index).
- Job Radar: daily UK analyst roles (Reed + Adzuna) with pay floor £26,000, Home Office sponsor register check and fit score 0-5, Apply flow with Claude-written CV and letter (user's own API key stored on-device); GitHub Action daily-jobs.yml at 06:30 UTC; own README — [jobs/README.md](/home/user/chigozie-portfolio/jobs/README.md). Sponsor Radar: similar feed aimed at visa-sponsorship seekers, deeper Reed sampling, 5 job families, ~8.3 MB feed — [sponsor-radar/README.md](/home/user/chigozie-portfolio/sponsor-radar/README.md). Goal Home: countdown to a revenue goal with daily tasks and payment ledger, Netlify Blobs sync, Scriptable iPhone scripts — [goal/README.md](/home/user/chigozie-portfolio/goal/README.md).
- Their design systems differ from the portfolio (Bricolage Grotesque/Archivo and blobs in jobs/sponsor-radar; dark purple/gold Fraunces/Inter in goal) — separate brands inside one deploy.
- Commit history shows most recent work is on these apps (daily automated "Update job list"/"Update Sponsor Radar feed" commits; goal tracker #21; Work with me #20), i.e. repo activity is dominated by side apps, not the portfolio.

### Inferences
- Job Radar and Sponsor Radar are real, working evidence of Python/Node data pipelines, automation (GitHub Actions), data quality logic and product thinking, directly relevant to a Data/BI Analyst role, yet invisible to recruiters; surfacing one as a "Tools I built" case (Sponsor Radar is the most distinctive and public-benefit one) could strengthen the site.
- Goal Home is personal/revenue-oriented and should stay private/unlinked; consider removing it from the public publish directory or protecting it (it syncs financial data behind a bearer token).
- Daily automated commits make the repo noisy; moving feed data to a separate branch/repo or Netlify Blobs would keep portfolio history clean.

### Gaps
- Could not tell whether the apps are intentionally private (README says "lives at /jobs/ on the portfolio site", with noindex, suggesting unlisted-by-design).
- No usage data to judge whether Sponsor Radar has users beyond the owner.

## Priority issue list (for the report writer)
1. Social preview image is stale and shared by all pages (assets/social-preview.png vs current hero/palette).
2. Public PII/unlisted material in the deploy root: /jobs/cv.md and /sponsor-radar/cv.md (postcode, phone), publish="." ships scripts/docs/data.
3. Home leads with the weakest-credibility study (synthetic Stockroom, 90.82% stockout) and fulfilment's headline metrics rest on the thinnest evidence with no visuals.
4. Inconsistent case-study template, metadata (3 boilerplate descriptions), currency (USD vs GBP) and per-page inline CSS drift.
5. No structured data, no og:image:alt/site_name, no prefers-color-scheme default, no cache/security headers, netlify.app domain.
6. Side apps (Sponsor Radar, Job Radar) are not surfaced; Goal should be made private.
7. Stale docs: DEPLOYMENT.md, README pages list, sitemap lastmod.
8. Work-with-me lacks client proof (testimonial placeholder commented out at work-with-me.html line 48); the freelance offer is not mentioned in the hero.
