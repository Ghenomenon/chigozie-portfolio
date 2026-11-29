# Fix trust gaps before polishing design

Claude can improve this portfolio most by fixing trust and sharing problems first and design last. The site is already well built. It has honest case studies, solid accessibility basics and zero broken internal links. The biggest weaknesses are not visual. A stale social preview image shows an old hero on every shared link. Private CV files with a home postcode sit in the public deploy folder. The home page leads with the least credible study. Three case-study descriptions are boilerplate. The best skills for the job are the audit and verification kind, not the design-generation kind. Use Playwright, `web-design-guidelines`, `redesign-existing-projects`, `dataviz`, `pdf`, `resume-builder` and the `superpowers` workflow skills. Avoid `high-end-visual-design`, `gpt-taste`, `industrial-brutalist-ui`, `image-to-code`, the imagegen skills, `stitch-design-taste` and `brandkit`. They add risk and invite fake visuals. A data analyst's credibility rests on real data and real charts. Do the work in a fixed order: plan, baseline, privacy and share fixes, home page order, case-study consistency, charts, CV, LinkedIn, review, deploy.

## The site is honest and sound, but five gaps cost it trust

What works:
- The case studies state their limits. The warehouse study says "simulated analysis, not a client engagement". The readmissions study says "not for clinical use".
- The readmissions page is the strongest. It has KPIs, swimlane diagrams, 15 requirements, an interactive dashboard and four downloads.
- The pricing-cost page has a clear "finding, interpretation, next decision" table and a sensitivity verdict (Robust, Likely, Fragile).
- Accessibility basics are in place. Every page has a skip link, landmarks, `lang`, focus outlines and `aria-expanded` on the menu. No image lacks an alt attribute.
- Performance is good. The main site loads no web fonts and lazy-loads below-fold images.
- The repo has no broken internal links or fragment anchors.

What is weak (source: the site audit, repo-only, HEAD 38ce5b8):
- Stale share image. `assets/social-preview.png` shows an old hero with the headline "Clear evidence. Better decisions.", the old green palette and no "Work with me" link. Every shared page uses it. LinkedIn is the main channel, so this hits first impressions hardest.
- Public private data. `/jobs/cv.md` and `/sponsor-radar/cv.md` are fetchable. They hold a home postcode, a phone number and a different LinkedIn slug. The Netlify setting `publish = "."` also ships scripts, docs, tests and an 8.3 MB job feed.
- Wrong lead project. The home page features the Stockroom study first. It uses synthetic data and reports a 90.82% stockout rate that looks like an artefact. The two strongest studies sit below it.
- Thin proof behind headline claims. The fulfilment study gives four outcomes (15% fewer discrepancies, 10% more orders per day, 12% higher on-time rate, 8% lower logistics cost). The page admits there is no baseline data. It has no charts and no downloads. The CV repeats the same numbers.
- Inconsistent templates. Three studies share one boilerplate meta description. Currency mixes USD and GBP. Each case page carries its own inline CSS. Only two studies have downloads. None has a next-case link or a link to Work with me.

Smaller issues:
- No JSON-LD structured data anywhere.
- No `og:image:alt` or `og:site_name`.
- Several og:title values differ from the page title.
- No `prefers-color-scheme` default, so dark-mode visitors see light.
- UI text at 10 to 13 px.
- The CSS is three palette passes in one file, with dead rules.
- No cache or security headers.
- A `netlify.app` domain.
- A stale `DEPLOYMENT.md`.
- No client proof on Work with me. The testimonial block is still commented out.

Two caveats apply. The audit did not render pages or run Lighthouse or axe, so contrast, tap-target and dark-mode statements are inferred from code. The audit also treats the three side apps (Job Radar, Sponsor Radar, Goal) as unlinked from the main site. They are real evidence of Python and Node pipelines and automation, yet recruiters never see them.

One conflict between the notes needs a ruling. The skills map suggested some chart images lack useful alt text and that the CV PDF might be defective at 6.9 KB. The audit read the pages in more depth. It found zero missing alt attributes, intentional empty alts on decorative card thumbnails, and a two-page PDF whose text matches the web CV. This report follows the audit. The one real alt-text gap is the generic alt on the USAID chart and the missing image on the pricing page.

## Hiring evidence says outcomes first, then method, then proof

The best-practice research backs the audit's priorities. The evidence is mostly guides and blogs, not surveys, so treat it as consistent advice and not hard proof.

- Reviewers want to see how you think. Each project should answer the problem, the approach and the outcome ([Edgewood University](https://online.edgewood.edu/blog/how-to-build-a-data-analyst-portfolio/)).
- Lead with the best three to five projects. Tutorial copies are a weak signal, and so are Titanic, Iris and House Prices projects ([BrainStation](https://brainstation.io/career-guides/data-analyst-portfolio), [Statology](https://www.statology.org/what-titanic-iris-and-house-prices-say-about-your-portfolio/)). The sponsor-radar and pricing studies use self-sourced data, which is the stronger signal.
- A bare dashboard with no written context is the commonly cited failure. Add a summary box stating goal, source and key questions ([The Bricks, Oct 2025](https://www.thebricks.com/resources/guide-can-i-make-a-portfolio-on-tableau), [Coderhouse](https://www.coderhouse.com/articles/tableau-portfolio-projects-dashboard-ideas-data-analysts)).
- Skills lists without results, one chart with no conclusion, and claimed skills the work does not show are the usual mistakes ([DEV Community](https://dev.to/adnan_arif_14ae4bc014267f/github-mistakes-that-make-data-analysts-look-amateur-5717), [Edgewood](https://online.edgewood.edu/blog/how-to-build-a-data-analyst-portfolio/)). The fulfilment page fits this pattern.
- Readers scan in an F-shaped pattern, so front-load meaning in headings and bullets ([NN/g](https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/)).
- Scan time is not well measured. The most rigorous figure covers CVs, not portfolios. A tracking study of 114 recruiters found an average CV review of 17 to 46 seconds ([StandOut CV](https://standout-cv.com/?p=4368)). The popular 6 to 9 second claim has no traceable source. Portfolio figures such as "3 minutes or less" come from design-field blogs with no study behind them.

The practical reading is a tiered page. Give a 5 to 10 second headline with role and best result. Give a one-minute view of three to five project cards, each led by a one-line outcome. Give depth on click.

For the small-business audience, evidence is thin and comes from freelancer marketplaces. Even so, the advice is consistent. Put real testimonials on the home or portfolio page ([AppSumo](https://appsumo.com/blog/optimize-freelancer-website)). Use tiered packages with "starting at" prices, which the site already does. The site is honest that no client work exists yet, so do not fake social proof. Keep the "None is for a paying client" line and replace the commented-out testimonial block only with a real quote.

For the visa angle, UK job-board guides advise one short line near the top of the CV, such as "Eligible for Skilled Worker sponsorship", and targeting licensed sponsors ([Jobrise](https://jobrise.io/en/blog/united-kingdom-data-analyst-application-guide-2026/), [SponsorCompanies](https://sponsorcompanies.co.uk/resources/cv-tips-for-uk-sponsor-visa-success)). The source quality is low and the country is assumed to be the UK. Check salary thresholds on GOV.UK. The site's CV already states UK right to work, so the main step is to confirm what status line the owner wants.

Technical standards give clear targets:
- Core Web Vitals "good" means LCP at or under 2.5 s, INP at or under 200 ms and CLS at or under 0.1 ([web.dev](https://web.dev/articles/defining-core-web-vitals-thresholds)).
- WCAG 2.2 AA needs 4.5:1 text contrast and 24 by 24 px pointer targets ([W3C](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/)).
- Google builds title links from the title element, headings and og:title, so unique descriptive titles matter ([Google Search Central](https://developers.google.com/search/docs/appearance/title-link)).

These sources were read as search summaries only. Re-check the live pages before quoting thresholds.

## Each fix has one best-fit skill

The table lists fixes in priority order. Effort is S (under an hour), M (a few hours) or L (a day or more). Risk is the risk to credibility or working code. Effort figures are estimates.

| Rank | Fix | Skill or tool | Effort | Risk |
|---|---|---|---|---|
| 1 | Remove private files from the deploy. Delete or relocate `jobs/cv.md` and `sponsor-radar/cv.md`. Narrow the publish folder. Move Goal out of the public deploy. | Direct edits, `security-review`, `verification-before-completion` | S | Low. Confirm with the owner first |
| 2 | Replace the stale social preview and add per-page cards. Add `og:image:alt`, `og:site_name`, and matching og:title values. | Playwright screenshots of real charts in an HTML template. `image-generation` only for abstract backgrounds | S-M | Low |
| 3 | Reorder the home page. Lead with readmissions, then pricing-cost. Demote Stockroom and fulfilment. Fix the filter that hides the featured card. | `brainstorming` to decide, `redesign-existing-projects` to apply | S-M | Medium. The owner must approve the ranking |
| 4 | Rewrite weak meta descriptions (USAID, warehouse, fulfilment, readmissions). Add Person and WebSite JSON-LD. Fix sitemap lastmod. | Direct edits, Playwright to check output | S | Low |
| 5 | Build one case-study template. Include a KPI strip, "what I did, found, recommend", a downloads row, a next-case link and a Work with me link. Move inline CSS into shared CSS. Fix USD against GBP. | `redesign-existing-projects` (its Fix Priority order), `code-review`, `simplify` | M-L | Medium. Test every explorer after each change |
| 6 | Strengthen the fulfilment study. Add a baseline definition, an evidence artefact or a clear "reported outcome" label. Mark the CV claims the same way. | `content-research-writer`, then the owner checks every number | M | Medium. Never invent metrics |
| 7 | Accessibility and type pass. Raise text under 12 px. Add a `prefers-color-scheme` default. Add `aria-pressed` to the theme toggle. Clean the palette tokens (rename `--green` to a brand token, delete dead rules). | `web-design-guidelines`, Playwright with axe, `redesign-existing-projects` | M | Low-medium |
| 8 | Chart polish. One palette, accessible colours, light and dark parity, text summaries and data-table fallbacks for explorers. Alt text for USAID and pricing images. | `dataviz` after the token cleanup | M-L | Medium. Check before and after values against the JSON |
| 9 | Performance. Convert PNGs to WebP, set width and height on home card images, split `site.js` into per-page files, add cache and security headers in `netlify.toml`. | Playwright with Lighthouse, direct edits | S-M | Low |
| 10 | CV refresh. Pick one source of truth, rewrite bullets in the "did X, measured by Y, by doing Z" form, regenerate the PDF, sync the `jobs/` copies. | `resume-builder` for content only, `pdf` and Chrome print for output | M | Medium. The skill is engineer-biased and bans graphics, so never use it to restyle `cv.html` |
| 11 | Surface a side project. Add Sponsor Radar as a "Tools I built" case. Keep Goal private. | `brainstorming`, then the case-study template | M | Medium. Check the 8.3 MB feed and privacy first |
| 12 | LinkedIn alignment. Match headline and About to the hero. Turn readmissions into a post and a carousel. | `li-profile`, `li-post`, `li-carousel`, optional `humanize` | S-M each | Low. Drafts only, the skills never auto-publish |
| 13 | Housekeeping. Rewrite `DEPLOYMENT.md` and the README page list. Consider a custom domain. | Direct edits | S | Low |
| 14 | Optional visual refresh | `redesign-existing-projects`, with `minimalist-ui` as a style reference only | M-L | Medium-high |

Three notes on skill choice.
- `web-design-guidelines` needs a fetch from raw GitHub, and the agent proxy may block it. Test the fetch first.
- Lighthouse and axe installs through npm may also be blocked. Playwright and google-chrome are installed, so fall back to Playwright screenshots and manual contrast checks.
- `dataviz` is not on disk, so its rules were not read. Load it before the chart work and rely on its palette validator.

## Eight skills would hurt this site and should stay unused

- `design-taste-frontend` says it is not for dashboards or data tables and calls serif type wrong for dashboards. The site uses Georgia headings and has dashboard-style case pages. Use it in audit mode on the home page only, if at all. It is 87 KB, so it also costs context.
- `high-end-visual-design` and `gpt-taste` force layout variance and heavy motion. That fights a stable, scannable portfolio and reduced-motion support.
- `industrial-brutalist-ui` adds scanlines and decay effects. They hurt legibility and make real dashboards look out of place.
- `image-to-code` and `imagegen-frontend-web` generate mock images of the site first. Mock dashboards can invent charts and numbers. That undercuts a claim built on real data.
- `stitch-design-taste` needs Google Stitch, which is not connected.
- `brandkit` builds logo and identity boards. The "CN" monogram is enough.
- `career-ops` cannot run its modes without a separate repo, and the repo already has its own job apps.
- `humanize` exists to beat AI detectors and needs a saved voice profile first. Use it only for voice matching and always run `voice-profiler` first.

Tools that cost money or publish elsewhere need an explicit owner request. Higgsfield and Kling charge per job. Higgsfield can also build and deploy a separate website. Artifact pages publish a second public copy on claude.ai. GitHub and Gmail tools can merge or send. None of these is needed for the portfolio.

Avoid AI-generated photos, avatars or dashboard images as evidence. Generated imagery is acceptable only as abstract background on a share card.

## Work in nine steps and verify at each gate

The order runs from measurement to low-risk fixes, then content, then reach, then review. Visual change comes last. Several accessibility and chart fixes may already remove the "dated or inconsistent" feel, so a redesign may prove unnecessary.

1. Plan. Use `brainstorming` to confirm the target role, the audience mix and what to keep. Then use `writing-plans`. Work in a `using-git-worktrees` branch. Daily GitHub Actions commit job feeds to main, so rebase before merging.
2. Baseline. Capture Playwright screenshots (desktop and mobile, light and dark) of all 8 pages. Run axe and Lighthouse if they install. Run `web-design-guidelines`. Save the results as the before record.
3. Trust and share fixes (ranks 1 to 4). These are small, low-risk and visible to every recruiter and every link preview.
4. Structure fixes (ranks 3, 5, 6, 11). Reorder the home page, build the shared case-study template, then strengthen the fulfilment study. The template comes before the chart and CV work so later edits land in one place.
5. Quality fixes (ranks 7 to 9). Clean the tokens first, then restyle charts with `dataviz`, then fix performance and headers.
6. CV (rank 10). Do this after the case studies settle so the bullets match the pages.
7. LinkedIn (rank 12). Do this last among content tasks. Posts and carousels quote the final case-study wording.
8. Review gate. Run `code-review`, `security-review` (focus on `netlify/functions/goal-sync.mjs`, a write endpoint, and `advert.mjs`, which fetches arbitrary URLs), then `simplify`. Re-run the baseline and compare under `verification-before-completion`.
9. Deploy. Use the Netlify MCP to make a deploy preview, check it, and promote only after the owner approves. Then do the optional visual pass and housekeeping.

Rules that apply throughout:
- Keep every analytical number unchanged unless the owner confirms the change.
- Test every explorer after each CSS or JS edit.
- Do not claim a fix works until the verification command has run.

## Conclusion

The main insight is that the portfolio's weakest points sit outside the design. A recruiter sees the stale share image, the netlify.app domain and a lead project with synthetic data before seeing the strong readmissions work. Fixing those costs hours, not days, and needs no design generation. The skill set is best used as a checklist and a safety net. Audit and verification skills do the heavy lifting. Generation skills mostly add risk.

Three questions stay open. First, the audit did not render pages, so contrast, tap targets and dark-mode behaviour need a real browser run before the accessibility work is scoped. Second, the owner must decide how to position the two audiences, because the home hero never mentions freelance work. Third, the hiring evidence is anecdotal. No study measures how analytics portfolios are reviewed, so treat the template advice as sound practice and not as proof. Start with the privacy and share-image fixes, then measure.
