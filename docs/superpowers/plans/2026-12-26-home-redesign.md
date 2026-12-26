# Home Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Rebuild the home page layout with proof numbers, mini charts and subtle entrance motion.

**Architecture:** Edit `index.html` and `assets/portfolio-home.css` in place. Add one small script, `assets/home-motion.js`, that marks elements visible with IntersectionObserver and counts numbers up. CSS owns all motion.

**Tech Stack:** Static HTML, CSS, plain JS, inline SVG. No build step.

**Spec:** `docs/superpowers/specs/2026-12-26-home-redesign-design.md`

## Global Constraints
- Blur effects last 0.45s or less, entrance only, animate transform, opacity and filter only.
- `prefers-reduced-motion: reduce` shows the final state with no animation.
- No new claims. Numbers used: 15% fewer, 12% higher, 10,324, 3,204, 37.1%, 43%, 28%, £20,000, 12 months, 200+.
- Content must render fully with JavaScript off.
- Keep skip link, focus rings, theme toggle, dark mode, existing URLs.

## Review Focus
- JavaScript disabled: all text and numbers visible.
- Reduced motion on: no animation, final values shown.
- Dark theme: chart colours readable.
- 390px width: no horizontal scroll.
- Count-up ends on the exact stated number.

---

### Task 1: Motion layer
**Files:** Create `assets/home-motion.js`. Modify `assets/portfolio-home.css`, `index.html` (script tag).
**Interfaces:** Produces classes `.reveal` (element enters with blur), `.is-in` (added when visible), and `[data-count]` with `data-to` and optional `data-suffix`, `data-decimals`.
- [ ] Add CSS: `.js .reveal` starts at opacity 0, translateX(-14px), blur 6px. `.is-in` restores. Duration .45s. Reduced motion disables.
- [ ] Add script: set `js` class on `<html>`, observe `.reveal`, add `.is-in` once, count `[data-count]` up over 700ms, instant under reduced motion.
- [ ] Verify with Playwright: elements gain `is-in` after scroll, counts end at `data-to`.
- [ ] Commit.

### Task 2: Hero, nav and proof row
**Files:** Modify `index.html`, `assets/portfolio-home.css`.
- [ ] Nav: add `Work with me` button (`/work-with-me`) before `View CV`.
- [ ] Hero: single column headline, proof row of three links: 15% (to `/fulfilment-case-study`), 10,324 (to `/usaid-case-study`), 37.1% (to `/readmissions-case-study`), each a `[data-count]`.
- [ ] Move 200+ outlets and MSc into one line under the proof row. Fold "Rethinking sales routes" into Experience.
- [ ] Verify no console errors, screenshot desktop and 390px. Commit.

### Task 3: Selected work with mini charts
**Files:** Modify `index.html`, `assets/portfolio-home.css`.
- [ ] Lead card: fulfilment case with `assets/warehouse-overview.png` removed from scope, use the existing outcomes chart, equal card heights (`align-items:stretch`, content top aligned).
- [ ] Four small cards, equal height, each with an inline SVG: USAID count 10,324, inventory count 3,204, readmissions two bars (20% of patients, 37.1% of readmissions), childcare 12 month segments with £20,000.
- [ ] Bars draw with a left-to-right streak when `.is-in`. Verify dark theme. Commit.

### Task 4: Tools, Experience and About
**Files:** Modify `index.html`, `assets/portfolio-home.css`.
- [ ] Tools: three equal columns on desktop, one on mobile.
- [ ] Experience and About in one section: two roles (Nigerian Breweries sales route story, P.N. Igweh), About text beside a smaller portrait (max 220px).
- [ ] Add `.reveal` to every section heading and card. Verify 390px has no horizontal scroll. Commit.

### Task 5: Final check
- [ ] Playwright: JS off text check, reduced motion check, dark theme screenshot, 390px screenshot, zero console errors. Run `npm test`. Commit and push.
