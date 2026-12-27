# Deploying the site

The site is plain HTML, CSS and JavaScript. It has no build step.

## How it deploys

- Netlify builds from the Git repository. Pushing to the production branch publishes the site.
- `netlify.toml` sets the publish directory to the repository root and the functions folder to `netlify/functions`.
- `_redirects` serves the clean page URLs, such as `/cv` and `/work-with-me`.
- Branch pushes and pull requests can use Netlify deploy previews. Check the preview before you merge.

## What stays off the live site

`netlify.toml` returns 404 for repo internals that nothing on the site fetches:

- `/docs/`, `/netlify/` and `/.github/`
- `package.json`, `package-lock.json`, `README.md` and `DEPLOYMENT.md`
- the README and task files inside `jobs/`, `sponsor-radar/` and `goal/`

The apps still fetch their own data, service workers and iPhone scripts. Do not block `/scriptable/`, `/jobs/data/` or `/sponsor-radar/data/`.

## Keep out of the public repo

- Home address, postcode and other private details. `jobs/cv.md` is fetched by the Job Radar app, so write only what you are happy to publish.
- Secrets. Set them in Netlify environment variables. `.env*` is ignored by Git.

## Daily automation

Two GitHub Actions commit fresh data to the main branch each day: `daily-jobs.yml` and `daily-sponsor-radar.yml`. Rebase your branch on main before you merge.

## Checks before you deploy

1. Run `npm test`.
2. Open the home page, `/cv`, `/work-with-me` and all five case studies. Switch the theme and test the explorers.
3. Confirm the share preview shows the current `assets/social-preview.png`.
4. Open a private path such as `/docs/` and confirm it returns the 404 page.

## Styles and fonts

`assets/theme.css` holds the colours, type, glass, header and footer for every page. `portfolio-home.css` adds the home page and `inner-theme.css` adds the other pages. Icons live in `assets/icons.svg`.

The site loads Hanken Grotesk, Newsreader and IBM Plex Mono from `assets/fonts`. Job Radar and Sponsor Radar keep their own copy of Hanken Grotesk in `jobs/fonts` and `sponsor-radar/fonts`. After a deploy, check that a font file returns `Cache-Control: public, max-age=31536000, immutable`.

When you change `assets/social-preview.png`, raise the `?v=` number on the `og:image` URL in `index.html`. Social sites cache previews by URL.
