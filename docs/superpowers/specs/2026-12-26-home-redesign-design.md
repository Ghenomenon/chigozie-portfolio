# Home page redesign: infographics and subtle motion

## Intent
Make the home page win interviews from UK analyst recruiters while still pointing small businesses to Work with me. The owner likes infographics and motion blur. Content, URLs and brand (paper, teal, Bricolage, dark mode) stay.

## Goals
- Proof numbers visible in the first screen, each linking to its case study.
- Each case card carries a small chart drawn from its own data.
- Subtle motion on every section: short horizontal blur on entrance, sharp when settled.
- Nav ends with two buttons: Work with me and View CV.
- Fix layout gaps: hero whitespace, stretched fulfilment card, tools grid with an empty slot, thin Experience, floating About photo.

## Non-goals
- No new content claims. No build step. No new libraries.
- Other pages are out of scope until the home page is approved.

## Anti-goals
- Motion that hides or delays numbers. Blurred text at rest. Slower loads.

## Constraints
- Static HTML, CSS and plain JS. Inline SVG for charts.
- prefers-reduced-motion shows the final state with no animation.
- Blur effects run 0.45s or less, on entrance only. Animate transform, opacity and filter only.
- Chart numbers come from existing figures on the page and in assets/*.json.
- Keep contrast, focus rings, skip link and the theme toggle working.

## Approaches
1. Edit the current CSS and markup in place. Smallest risk. Chosen.
2. Rebuild with a framework. Adds a build step. Rejected.
3. New stylesheet beside the old one. Duplicates rules. Rejected.

## Design
- Hero: shorter headline, proof row of three count-up numbers (15% fewer discrepancies, 10,324 shipments analysed, 37.1% in the top-risk fifth).
- Selected work: one large lead case with its dashboard screenshot, then a four-card grid at equal height, each with a mini SVG chart.
- Tools: three equal columns.
- Experience and About: one section, a career timeline strip and a smaller photo.
- Motion: one shared script uses IntersectionObserver to add a class. CSS handles the blur and slide. SVG bars streak in from the left.

## Left to the builder
Exact spacing, chart styling and easing curve, within the limits above.
