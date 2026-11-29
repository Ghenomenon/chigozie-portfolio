# Mapping available Claude Code skills and tools to portfolio improvements (chigozie-portfolio)

Sources are local files, cited as paths. SKILL_ROOT = /root/.claude/skills/synced/3219210b-86e5-41fe-b443-0d85d86abe40_431c34fc-60ac-43b3-8dc6-786ccdb7bfd7. PLUGIN_ROOT = /root/.claude/plugins/synced/<same id>. The repo is /home/user/chigozie-portfolio. I read the SKILL.md heads and grepped key rules. I did not read every skill in full (design-taste-frontend is 87 KB). I could not read the dataviz, artifact-design and artifact-diagramming skills from disk; they exist only as built-in skills listed in the system prompt, so those rows rely on their descriptions. No web research was done, since the question is about local tooling.

## Q1. What does each relevant skill say it does, and when should it be used?

### Takeaway
Skills fall into four groups. (1) Design skills are mostly "generate premium or anti-generic UI" prompts that over-reach for a restrained analytics portfolio. The exceptions are `redesign-existing-projects` (audit-first, preserves function), `web-design-guidelines` (a review, not a rewrite) and `design-taste-frontend` (when run in audit mode). (2) Career and writing skills map onto the CV, the LinkedIn profile and the case-study prose. (3) Document skills (pdf, docx) map onto the CV PDF and downloads. (4) Engineering-process skills (brainstorming, writing-plans, verification, code review, run) give the safe workflow for edits to a live site.

### Cited Findings

Design

- `frontend-design:frontend-design` — Guidance for distinctive, intentional visual design: aesthetic direction, typography, and avoiding templated defaults. It tells the model to identify the subject and audience first and to open with "the most characteristic thing in the subject's world" (a live demo or interactive moment is listed as valid). It bans default typographic tells. — PLUGIN_ROOT/2ca4e30e-2482-4c94-8644-6c26adf27391/skills/frontend-design/SKILL.md
- `design-taste-frontend` (v2) — Anti-slop skill for landing pages, portfolios and redesigns. Section 0 infers brief, audience (it names "recruiter scanning a portfolio") and quiet constraints before designing. It has audit-first redesign rules (Section 11) and a pre-flight checklist. It explicitly says "NOT for dashboards, data tables, multi-step product UI" (lines 8 and 898-900). It bans div-built fake dashboards and decorative hero strips (lines 655-681). It says serif is "Not for dashboards" (line 609), and the site uses Georgia headings. 87 KB, so it is heavy context. — SKILL_ROOT/design-taste-frontend/SKILL.md
- `design-taste-frontend-v1` — The older version, kept only for backward compatibility. Not needed. — system skill list
- `redesign-existing-projects` — Sequence is Scan the codebase and styling method, Diagnose against a generic-AI-pattern audit, then fix by priority ("Fix Priority" at line 159). It works with vanilla CSS and states "Do not break existing functionality. Test after every change" (line 174). It flags things like inconsistent dark sections on light pages, perfectly even gradients and everything-centered layouts. — SKILL_ROOT/redesign-existing-projects/SKILL.md
- `web-design-guidelines` — A Vercel-authored review skill (1.2 KB). It fetches the current rules from https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md with WebFetch, reads the target files, and outputs terse `file:line` findings. It covers accessibility and UX. It edits nothing. — SKILL_ROOT/web-design-guidelines/SKILL.md
- `high-end-visual-design` — "$150k+ agency-level" Awwwards persona. It mandates cinematic motion, haptic depth and layout variance ("NEVER generate the exact same layout twice"). It is built for marketing sites, not analytics evidence. — SKILL_ROOT/high-end-visual-design/SKILL.md
- `minimalist-ui` — Editorial, warm monochrome, flat bento grids, muted pastels, no gradients or heavy shadows, off-black text, serif headings plus mono metadata, subtle fade-in via IntersectionObserver. It is the closest aesthetic match to the current site (serif headings, mono eyebrows, flat cards). It also suggests picsum placeholders, which are unsuitable for a portfolio. — SKILL_ROOT/minimalist-ui/SKILL.md
- `industrial-brutalist-ui` — Swiss print crossed with military-terminal styling, with analog degradation effects. Its description says it fits "data-heavy dashboards, portfolios". It is a strong stylistic statement. — SKILL_ROOT/industrial-brutalist-ui/SKILL.md
- `image-to-code` — Requires generating design images first with an image tool, then implementing the site to match them. It says "Do not skip image generation when image generation is available." It is written for Codex and generates many section images. — SKILL_ROOT/image-to-code/SKILL.md
- `imagegen-frontend-web` — Image-only: generates one horizontal reference image per section as design references. It writes no code. — SKILL_ROOT/imagegen-frontend-web/SKILL.md
- `stitch-design-taste` — Generates DESIGN.md files for Google Stitch. Stitch is not in this toolset. — SKILL_ROOT/stitch-design-taste/SKILL.md
- `brandkit` — Generates brand-guideline boards and logo systems as images (a premium identity-studio look). — SKILL_ROOT/brandkit/SKILL.md
- `gpt-taste`, `imagegen-frontend-mobile`, `full-output-enforcement` — Also present. gpt-taste is GSAP-heavy and randomizes layouts. imagegen-frontend-mobile is for app screens. full-output-enforcement bans truncation and placeholder output. — system skill list

Data and visuals

- `dataviz` — Described as "read BEFORE writing the first line of chart code". It covers a form heuristic, a color formula with a runnable validator, mark specs, stat tiles and KPI rows, accessible palettes, and light and dark consistency. — system skill list (not readable on disk)
- `artifact-design`, `artifact-diagramming`, `artifact-capabilities` — These are for Claude.ai Artifacts (hosted private pages), not for the Netlify static site. They are useful only if you want a design sandbox or a shareable review page. artifact-diagramming gives inline-SVG diagramming know-how that could inform the "how I got here" flow diagrams in case studies. — system skill list
- `image-generation` — Prompting best practices for text-to-image models (Imagen, GPT Image and others). Relevant for OG or hero imagery only. — PLUGIN_ROOT/e0d0aa6c-b9a4-4b6d-b858-e86805c838d4/skills/image-generation/SKILL.md

Career and writing

- `resume-builder` — Harvard and ATS-style CVs. It has reference files: format-and-structure, bullet-writing-guide (XYZ formula "Accomplished X as measured by Y by doing Z"), ats-and-keywords, common-mistakes. It prescribes a single column, Calibri 10.5 pt, 0.75 in margins, no graphics, and .docx plus .pdf output via the docx skill. It asks for domain context per role. It is written for engineer résumés (skills first). — SKILL_ROOT/resume-builder/SKILL.md
- `career-ops` — A job-search agent: JD evaluation, portal scanning, tracker, a CV-to-PDF mode, outreach drafting. It needs the separate career-ops repo (AGENTS.md and modes/); the skill alone cannot run modes (lines 16-20). It reads and writes a User Layer (cv.md and others). — SKILL_ROOT/career-ops/SKILL.md
- `content-research-writer` — A collaborative writing partner: outline, hooks, citations, section feedback, voice-preserving. — SKILL_ROOT/content-research-writer/SKILL.md
- `li-profile` (score out of 100 against a 12-part rubric, rewrite headline, about, featured, banner), `li-post` (21 hook formulas, humanized, never auto-published), `li-carousel` (document-post slides plus a PDF to upload), `li-audit` (post-mortem from the user's own analytics). — SKILL_ROOT/li-profile, li-post, li-carousel, li-audit /SKILL.md
- `humanize-kit:humanize` and `voice-profiler` — humanize rewrites AI text into the user's voice and requires a profile from voice-profiler. Its own text says classifier-passing is not guaranteed. — PLUGIN_ROOT/b2f81a03-182b-4a09-9eee-ff51480a9975/skills/humanize/SKILL.md

Documents

- `pdf` — Merge, split, extract, create, OCR, watermark, forms, via Python libs and CLI. Relevant for rebuilding or compressing `Chigozie-Nkwopara-CV.pdf` and `downloads/readmissions-case-study.pdf` (2.2 MB). — SKILL_ROOT/pdf/SKILL.md
- `docx`, `pptx`, `xlsx`, `docs` — Office formats. docx pairs with resume-builder. pptx is only useful for an optional slide version of a case study. xlsx is relevant only if you want a spreadsheet version of the CSVs in `downloads/`. — system skill list

Engineering process

- `superpowers:brainstorming` (required before creative or feature work), `writing-plans`, `executing-plans`, `verification-before-completion` ("Evidence before claims, always"), `requesting-code-review`, `receiving-code-review`, `test-driven-development`, `systematic-debugging`, `using-git-worktrees`, `finishing-a-development-branch`. — PLUGIN_ROOT/6ba53849-2ee0-4cf0-957e-31c122ea1dd1/skills/*/SKILL.md
- Built-in `code-review`, `simplify`, `security-review`, `run` — Review a diff, clean up code, review pending changes for security, and launch the app to see a change working. — system skill list
- Connectors: Netlify MCP (deploy, project, observability readers and updaters), Higgsfield and Kling (image and video generation, paid credits), Google Drive/Docs/Sheets/Slides, Gmail, Indeed, GitHub MCP. Playwright (/opt/node22/bin/playwright) and google-chrome (/usr/bin/google-chrome) are installed. — environment check via `which`

### Inferences
- The only design skills that fit "improve without breaking" are redesign-existing-projects, web-design-guidelines, and (in audit mode) design-taste-frontend. The rest are generation-first.
- Several skills assume capabilities that are absent: image-to-code and imagegen-* want an image tool inside the loop, stitch-design-taste needs Google Stitch, career-ops needs its own repo.

### Gaps
- dataviz, artifact-design and artifact-diagramming SKILL.md files are not on disk, so their rules were not read.
- web-design-guidelines depends on fetching a raw GitHub URL; the agent proxy may block it. I did not test the fetch.
- Higgsfield and Kling quotas and credit balances were not checked.

## Q2. Which skills fit a data-analyst portfolio best?

### Takeaway
Repo context: static HTML/CSS/JS on Netlify, no build step; six case study pages plus CV, a work-with-me page and side apps (`jobs/`, `sponsor-radar/`, `goal/`, `scriptable/`). Real chart screenshots and JSON-driven explorers exist already. The most valuable, lowest-risk work is a standards audit (accessibility, SEO, performance), chart and alt-text polish, CV PDF refresh, per-page OG images, and LinkedIn alignment. A visual redesign is optional and is the riskiest.

### Cited Findings

Repo facts that drive the mapping
- Stack and structure: plain HTML/CSS/JS, `netlify.toml` publishes the repo root, `_redirects` gives clean URLs, sitemap and robots exist, canonical and twitter:card are present on every page. — /home/user/chigozie-portfolio/README.md, netlify.toml, _redirects, sitemap.xml, robots.txt
- Theme: `assets/site.css` is 18 KB with an appended "Palette B" override (navy, mint, coral, yellow) layered over an earlier green palette, with light and dark modes via `data-theme`. Headings are Georgia, mono eyebrows, flat cards. — /home/user/chigozie-portfolio/assets/site.css (head and "Palette B" block)
- Charts: the readmissions page has interactive explorers on JSON (`overview-data.json` 66 KB, `capacity-data.json`), pricing has an explorer, USAID has a CSV-driven dashboard. Case-study pages otherwise use PNG screenshots (`readmissions-dashboard.png` 94 KB, `warehouse-overview.png` 139 KB, `pricing-cost-explorer.png`, `usaid-fulfill-via-chart.png`). — README.md; ls assets
- Possible a11y gap: index.html has only 3 `alt=` attributes, and some chart images use `alt=""` (usaid-fulfill-via-chart.png, readmissions-dashboard.png, pricing-cost-explorer.png), which hides meaningful chart content from screen readers. — grep on index.html
- Social image: a single shared `assets/social-preview.png` (1200x630, 229 KB) is used as og:image on all pages inspected; no JSON-LD (`"@type"`) was found in any page. — grep on *.html
- CV: three artifacts exist: `cv.html` (print CSS), `Chigozie-Nkwopara-CV.pdf` (6.9 KB, very small, so likely text-only), and `jobs/cv.md` and `sponsor-radar/cv.md` (copies feeding the job apps). — ls and repo tree
- Deploy and CI: GitHub Actions workflows refresh job lists and the sponsor feed daily (`.github/workflows/`), which means frequent commits to main; Netlify functions exist (`netlify/functions/advert.mjs`, `goal-sync.mjs`). — ls .github, netlify/functions
- Prior design process exists: docs/superpowers has specs and plans for work-with-me and the goal tracker, so the brainstorming and writing-plans workflow matches the owner's existing habit. — /home/user/chigozie-portfolio/docs/superpowers/

Skill-to-improvement map (effort: S under 1 hour, M a few hours, L a day or more; risk to site credibility or function)

| # | Improvement | Skill or tool | What it would do | Effort | Risk |
|---|---|---|---|---|---|
| 1 | Baseline audit (accessibility, SEO, performance) | Playwright and google-chrome (headless, with axe-core or Lighthouse via npx, subject to network access), plus `web-design-guidelines` | Run Lighthouse and axe on all 8 pages at desktop and mobile widths. `web-design-guidelines` adds `file:line` findings on HTML and CSS | S-M | Low. Read-only. Lighthouse and axe npm installs may be blocked by the proxy; the rules fetch for web-design-guidelines may also be blocked |
| 2 | Fix findings: alt text for chart images, contrast on Palette B colors (coral #ED553B text on light backgrounds), focus states, reduced motion, table scroll | `redesign-existing-projects` (Fix Priority list) plus `verification-before-completion` | Targeted CSS and HTML edits; re-run audit to prove improvement | M | Low-medium. Keep edits small; the stylesheet has overlapping palette layers |
| 3 | Chart upgrade: consistent palette, accessible categorical colors, tooltips, light and dark parity in the JSON-driven explorers; replace PNG screenshots with live SVG or canvas where data is already in JSON | `dataviz` (palette validator, mark specs, stat tiles), `artifact-diagramming` for process diagrams | Redo explorer visuals to one system; add data-table fallbacks and text summaries | M-L | Medium. Touches working interactive code; needs before and after screenshots and numeric parity checks |
| 4 | Case-study narrative polish: lead with the question, finding, method and impact; consistent KPI blocks; add "what I would do next" | `content-research-writer` (outline, hooks, feedback), then `humanize-kit:humanize` using a `voice-profiler` profile | Rewrite intros and takeaways in the owner's voice, keep every number unchanged | M | Medium. Risk of altering analytical claims or sounding generic; numbers and methods must be checked by the owner |
| 5 | CV refresh: single source (cv.html or cv.md), regenerate PDF, ATS check, XYZ-style bullets, a skills block | `resume-builder` (references), `pdf`, `docx` (for the editable copy); `career-ops` pdf mode only if the career-ops repo is installed | Rewrite bullets with measurable results; render to PDF through Chrome print or the pdf skill; fix the very small 6.9 KB PDF if it is missing fonts or links | M | Medium. Resume-builder is engineer-biased (skills first, Calibri). Do not invent metrics. Do not paste personal data into outside services |
| 6 | Per-page OG images (and a refreshed home one) | Playwright screenshots of real dashboards composed with HTML/CSS templates (preferred); `image-generation` and Higgsfield/Kling only for abstract backgrounds | Generate 1200x630 cards per case study from real chart crops plus the title | S-M | Low for the template approach. High for AI imagery (see Q3) |
| 7 | Structured data and share metadata | Direct edits, no skill needed; verified with Playwright and a JSON-LD validator | Add Person and CreativeWork JSON-LD, per-page og:title and description; fix sitemap lastmod | S | Low |
| 8 | LinkedIn alignment | `li-profile` (score and rewrite), `li-post` (case-study post), `li-carousel` (PDF carousel from a case study), `li-audit` (once analytics are pasted), plus `humanize` | Match headline and about to the site hero; turn the readmissions case study into a carousel; link to the site | S-M each | Low-medium. Content is drafted, never auto-published; needs the owner's profile text and analytics pasted in |
| 9 | Performance and assets | Playwright Lighthouse plus manual: compress PNGs to WebP/AVIF (the site already uses one webp), set width and height on images, preload the font if any, lazy-load below the fold, check the 66 KB and 137 KB JSON loads | S-M | Low |
| 10 | Optional visual refresh of the home page and case-study layout | `design-taste-frontend` in audit mode or `redesign-existing-projects`, with `minimalist-ui` as the style reference | Audit-first diagnosis; modest changes to spacing, type scale, hero and CTA consistency. design-taste's "one label per CTA intent" rule is relevant: the site has "Download CV", "Work with me" and others, which should be reviewed | M-L | Medium-high. Large CSS rewrite risks regressions in dashboards and the print CV |
| 11 | Side apps (jobs, sponsor-radar, goal) | `code-review`, `security-review`, `simplify`, `run` | Review client code, service-worker caching, Netlify functions (`advert.mjs`, `goal-sync.mjs`) for secrets and input handling | M | Low. Read-only first. Note: `goal-sync.mjs` is a write endpoint and deserves the security-review |
| 12 | Deploy and verify | Netlify MCP (deploy, project services reader, observability reader), `finishing-a-development-branch`, `verification-before-completion` | Deploy previews, check build status and function logs, confirm production URLs after merge | S | Medium. Production deploys go live; prefer a deploy preview and confirm with the owner before promoting |
| 13 | Process wrapper | `superpowers:brainstorming`, `writing-plans`, `executing-plans`, `using-git-worktrees`, `requesting-code-review` | Scope each batch, isolate in a worktree, and review diffs | S | Low |

### Inferences
- The best return comes from items 1, 2, 6, 7, 9 (accessibility, metadata, speed), which employers' tooling and recruiters' link-preview cards both see, and which do not change the owner's analytical content.
- Item 3 (charts) is the main place where a skill adds domain value for a data analyst: dataviz exists precisely for palettes, KPI tiles and accessibility.
- The existing palette layering suggests a color token cleanup before any chart restyle, otherwise dataviz colors will conflict with the Palette B override.
- The 6.9 KB CV PDF is small enough that fonts or layout are probably minimal; re-rendering from cv.html through Chrome would be a cheap check. This is an inference from file size only; I did not open the PDF.

### Gaps
- I did not run Lighthouse, axe or Playwright, so all accessibility, contrast and performance statements are hypotheses from file inspection.
- I did not inspect page content for the quality of case-study writing or the accuracy of metrics.
- I did not open the CV PDF, the webp or the existing social-preview.png.
- Whether npm and CDN access for Lighthouse or axe is allowed through the agent proxy is untested.
- The live site's actual deploy state was not queried through the Netlify MCP.

## Q3. Which skills are a poor fit or risky?

### Takeaway
Avoid generation-first design skills (high-end-visual-design, gpt-taste, industrial-brutalist-ui, image-to-code, imagegen-*, stitch-design-taste, brandkit) for this site, and avoid AI-generated imagery for anything that stands in for evidence. The portfolio's credibility rests on real dashboards and real data; the current design is already restrained and coherent.

### Cited Findings
- design-taste-frontend itself says it is not for dashboards or data tables and that serif is not for dashboards. The case-study pages are partly dashboards and the site uses Georgia headings, so applying it wholesale to case studies contradicts its own scope. — SKILL_ROOT/design-taste-frontend/SKILL.md lines 8, 609, 898-900
- high-end-visual-design mandates variation ("NEVER generate the exact same layout or aesthetic twice") and cinematic motion. That conflicts with a stable, scannable portfolio and with prefers-reduced-motion and a11y goals. — SKILL_ROOT/high-end-visual-design/SKILL.md
- industrial-brutalist-ui prescribes military-terminal styling and "analog degradation effects". Its description lists portfolios, but the effects (noise, scanlines, decay) hurt legibility and read as a gimmick next to a professional analytics brand. — SKILL_ROOT/industrial-brutalist-ui/SKILL.md
- image-to-code says "Do not skip image generation when image generation is available" and imagegen-frontend-web generates one image per section. These would send the design through mock images that may invent charts or numbers. design-taste itself calls fake div dashboards "the #1 LLM-design Tell". — SKILL_ROOT/image-to-code/SKILL.md lines 55-61; design-taste-frontend/SKILL.md line 655
- stitch-design-taste produces DESIGN.md for Google Stitch; no Stitch connector is available. — SKILL_ROOT/stitch-design-taste/SKILL.md
- brandkit generates logo and identity-board images. The site uses a "CN" monogram and a favicon.svg; a full brand system is out of proportion and AI logos can look generic. — SKILL_ROOT/brandkit/SKILL.md
- minimalist-ui is aesthetically close but suggests picsum placeholder photos and bans gradients and shadows that the current portrait and feature card use. Use it as a reference, not as an applied skill. — SKILL_ROOT/minimalist-ui/SKILL.md
- humanize states pasting output into a classifier "does not reliably pass". Its purpose (evading AI detectors) is also not what a portfolio needs; the legitimate use is voice matching. It requires a saved voice profile first. — PLUGIN_ROOT/b2f81a03-182b-4a09-9eee-ff51480a9975/skills/humanize/SKILL.md
- career-ops cannot run any mode without the separate career-ops repo, and its pdf mode and tracker write to a separate data root; it is built for job applications, not website content. The repo already has its own jobs/ and sponsor-radar/ apps. — SKILL_ROOT/career-ops/SKILL.md lines 16-27
- resume-builder bans graphics and tables and is engineer-oriented (skills first, Calibri). It should not restyle the web cv.html; use it for content and the downloadable PDF or docx only. — SKILL_ROOT/resume-builder/SKILL.md
- Higgsfield and Kling are paid and charge per job (Kling's server instructions say every image or video job is charged, and to ask before submitting trial jobs). They also have a website builder (Higgsfield create_website / publish_website / deploy_website) that would create a separate hosted site, which is not needed here. — MCP server instructions (Kling, Higgsfield)
- Artifact tools publish pages on claude.ai; they do not update the Netlify site and would create a second public copy of content. — Artifact tool description
- GitHub MCP and Gmail can write or send (create_pull_request, merge_pull_request, send_message). Not harmful by themselves, but nothing on the portfolio task needs sends or merges without the owner's approval.

### Inferences
- AI-generated photographs, avatars or "dashboard mock images" would undermine the central claim of a data-analyst portfolio (real data, reproducible work). Generated imagery is acceptable only as abstract decoration on OG cards, and even then optional.
- Switching to a brutalist or high-end agency look would make the existing real dashboards look out of place and would raise the effort to keep the print CV and explorers consistent.
- Wholesale redesign is not needed given the existing sensible structure; the risk of regression exceeds the likely gain.

### Gaps
- I did not verify how the current homepage renders in a browser, so claims about clash are based on the skill text and CSS, not visual review.
- I did not check whether the owner wants a visual redesign at all; that is a brief question for the brainstorming skill.

## Q4. What order of work makes sense?

### Takeaway
Measure first, fix cheap high-credibility issues, then polish content and assets, and only then consider visual change. Deploy through a preview and verify before promoting.

### Cited Findings
- superpowers workflow already used in this repo: specs and plans in docs/superpowers. — /home/user/chigozie-portfolio/docs/superpowers/
- verification-before-completion requires running verification commands and confirming output before any success claim. — PLUGIN_ROOT/6ba53849-2ee0-4cf0-957e-31c122ea1dd1/skills/verification-before-completion/SKILL.md
- redesign-existing-projects: "Do not break existing functionality. Test after every change." — SKILL_ROOT/redesign-existing-projects/SKILL.md line 174

Suggested order
1. Scope with `superpowers:brainstorming` (ask: target role and audience, what to keep, whether any redesign is wanted), then `writing-plans`. Work in a worktree on a branch. Note the daily Actions commits to main (jobs and sponsor feed), so rebase before merging.
2. Baseline: Playwright screenshots (desktop and mobile, light and dark) of all pages, plus Lighthouse and axe results, plus `web-design-guidelines` findings. Save as the before record. Effort S-M.
3. Quick wins: alt text, contrast, focus, image dimensions, lazy loading, JSON-LD, per-page og:image and sitemap lastmod. Effort S-M.
4. Chart and explorer polish with `dataviz` (after a palette token cleanup). Include data-table fallbacks and parity checks against the JSON. Effort M-L.
5. Content: case-study intros and takeaways (`content-research-writer`, then `voice-profiler` and `humanize` if desired) with the owner confirming every number. Effort M.
6. CV: unify one source, rewrite bullets (`resume-builder`), regenerate the PDF (`pdf` or Chrome print), update the copies in `jobs/` and `sponsor-radar/`. Effort M.
7. OG images from real chart crops via Playwright templates. Effort S-M.
8. LinkedIn alignment (`li-profile`, then `li-post` or `li-carousel` built from the polished case studies). Effort S-M. Do after the site is final so links and claims match.
9. Review gate: `code-review`, `security-review` (especially `netlify/functions/goal-sync.mjs` and `advert.mjs`), `simplify`, then re-run the baseline for an after comparison under `verification-before-completion`.
10. Deploy: Netlify MCP deploy preview, check, then promote on the owner's go-ahead.
11. Optional, last: a restrained visual pass with `redesign-existing-projects` (not the generation skills) if the baseline or the owner's brief justifies it.

### Inferences
- LinkedIn comes after the site because the carousel and post content depend on the final case-study wording.
- The visual redesign is last because accessibility and chart fixes may already resolve most of the "looks dated or inconsistent" concerns.

### Gaps
- Effort figures are rough estimates, not measured.
- Branch protection, Netlify build settings (which branch deploys to production) and whether deploy previews are enabled were not checked.
