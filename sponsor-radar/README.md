# Sponsor Radar

A phone app that lists new UK analyst roles every morning, with a Home Office sponsor-licence check on every employer. Built for people who need visa sponsorship, and useful for anyone searching UK analyst roles.

## How it works

- A GitHub Actions workflow (`.github/workflows/daily-sponsor-radar.yml`) runs once each morning. GitHub often starts scheduled runs hours late, so it is booked several times a day and only the first one after 04:00 UTC does the work. Adzuna's free plan allows 2,500 calls a month, so `adzunaCallsPerRun` in `config.json` caps each run.
- It searches Reed and Adzuna, checks each employer against the Home Office register of licensed sponsors, flags adverts that mention or refuse sponsorship, and saves a shared feed to `sponsor-radar/data/jobs.json`.
- The daily job reads three pages (300 adverts) of each search, so the feed is a deeper sample of Reed than one page. It is still a sample, not every advert. Change `pagesPerQuery` in `sponsor-radar/config.json`.
- A search for support worker also finds care assistant, care worker and healthcare assistant. People can turn this off in their search settings. The groups are in `SIMILAR_TITLES` in `sponsor-radar/scripts/lib.mjs`. The default "senior" filter applies to analyst roles only, because senior carer is an ordinary care grade.
- The All tab has a "Why are roles hidden?" panel that explains the gap between the feed size and the roles shown.
- **Full text.** Reed's search returns only a short snippet, so sponsorship wording is read from a second call per advert. Copies of one advert (same employer and title) share one read. An entry is marked `detail` once it has been read in full. A run reads at most `maxDetailFetches` (in `config.json`); new adverts go first, then the unread backlog, newest first, so a capped run never loses the rest. A failed read leaves the entry unread and the next run retries it. The run log reports reads, backlog and entries still unread.
- **Closed and missing adverts.** Each entry records `lastSeen`, the last day a search returned it, and Reed's closing date (`expires`). An advert past its closing date is dropped on arrival. A stored entry that Reed has not returned for `staleAfterDays` (3, in `config.json`) is removed. The grace period means a bad run cannot empty the feed. An entry that comes back is refreshed. Older entries without `lastSeen` count from the day they were first seen. The run log reports how many entries were removed.
- Folded adverts remember every advert id, so a role is new only the first day it appears and adverts are not read in full twice.
- The feed covers analyst roles plus four other families: support and care, customer service and admin, warehouse and logistics, and hospitality and retail. Edit `queries` and `titleMustMatch` in `sponsor-radar/config.json` to change this.
- **Three checks.** A sponsor licence shows only that the company can sponsor. So each role gets three separate answers: the company (on the register?), the role (is the job type open, and does the pay meet the rate?) and the advert (what does it say?). The rules are in `scripts/visa.mjs` and the figures in `data/visa-rules.json`. The job code is a guess from the title. Check the figures when the immigration rules change, and update `checked`.
- **Trade names.** The register uses legal names, so Tesco is listed as Tesco Stores Limited. `TRADE_NAMES` in `scripts/visa.mjs` holds a short checked list, and a test confirms each one is on the register.
- **Estimated pay.** Adzuna fills in a figure when an advert gives none. The app marks it as an estimate and never uses it in the visa check.
- **Duties, not titles.** The daily job reads the whole advert behind office titles such as administrator, coordinator and officer. When at least three signs of data, business or commercial analyst work are there, the role joins the feed and the card says so. The signs are in `scripts/duties.mjs`. Ordinary office adverts are read once and remembered in `data/office-checked.json` for 30 days. Reed gives the whole advert. Adzuna gives only a short extract, so most of its office roles cannot be judged this way.
- **Nearby roles.** A search for data analyst also finds roles the same skills fit, such as insight, pricing, operations and product analyst, BI developer and data engineer. Edit `SIMILAR_TITLES` in `scripts/lib.mjs`.
- Reed gives hourly, daily and weekly rates in the same field as yearly pay. The feed works out which unit the advert used, from the advert wording or the size of the number, and keeps both the quoted rate and a yearly figure. Cards show pay as advertised with the other form beside it, for example "£14.75 an hour (about £28,763 a year)" or "£28,000 a year (about £14.36 an hour)".
- Each advert is judged in its own unit. The yearly floor applies to adverts that quote a yearly salary. The hourly floor applies to adverts that quote an hourly, daily or weekly rate (a day counts as 7.5 hours and a week as 37.5). The hourly floor starts at the National Living Wage, set in `sponsor-radar/data/thresholds.json`.
- A role whose pay works out below the National Living Wage for over-21s gets a "Below the minimum wage" flag and a lower score. It is a flag only, because part-time or unstated hours can make it wrong. Keep the figures in `thresholds.json` current from gov.uk.
- The same advert posted for many places becomes one entry.
- Recruitment agencies are tagged, because the sponsor register lists the recruiter and not the employer behind the advert. The tag is a best guess from the company name and the advert wording. People can hide recruiters in their search settings.
- Each person sets their own search on first launch: roles, places, pay floor, remote and sponsorship need. Filtering and fit scoring run on their phone.
- Each person's search, CV and tracker stay on their own phone. Nothing about them is sent to a server.

Feed settings (search terms and noise filters) are in `sponsor-radar/config.json`. Visa figures are in `sponsor-radar/data/visa-rules.json` and the minimum wage in `sponsor-radar/data/thresholds.json`. Update them when gov.uk changes the figures.

## Apply button

Each role has an Apply button. It opens a full-screen page with three rows. Each row opens its own page, one task at a time, with a back button at the top left. The rows show where each part stands, for example Not written yet or Applied on 2026-11-27.

1. **Advert.** The advert text, read from its link when you open the sheet. Edit it, read it again, or add up to four screenshots.
2. **Documents.** Your tailored CV and cover letter. Copy the prompt, open Claude, then paste Claude's whole reply back. The app splits it into the CV and the letter.
   - Edit either one in the app. Copy it, or save it as a PDF through the phone's print menu.
   - **Keywords come first.** Claude lists the advert's 10 to 15 most important keywords, then uses the advert's exact wording in your CV and letter wherever your CV supports it, in the profile, the skills and the first bullet points. It never adds a keyword your CV does not support.
   - Advert keywords opens its own page, where you choose. Keywords your CV supports start chosen. The rest start left out, and you can switch any of them on, or add your own. Use one your CV does not show only if it is true.
   - Each chip shows ✓ (chosen and in your tailored CV), + (chosen, not in it yet) or – (left out). The count and the list of missing keywords update as you edit.
   - **Add to skills** puts the missing chosen keywords into the CV's skills section at once, or adds a Key skills section if there is none.
   - **Rewrite with Claude** works the chosen keywords into the CV and letter properly, keeping every fact from your CV. Keywords you switched on yourself are passed as ones you confirm are true. Without an API key, this button copies the rewrite prompt for Claude, and Paste reply brings the result back with your choices kept.
   - "Check before you send" lists what your CV does not cover and anything Claude was unsure about.
   - The documents are saved on the phone with the role. They are there when you open Apply again.
3. **Apply.** Open the advert and send the application on the employer's site. The app never sends anything. Then tap Mark as applied. The date goes into the tracker.

Sponsor Radar does not call Claude itself. A public app calling Claude on one key would let anyone spend that key's money. Writing in the app belongs with accounts in the paid tier. Job Radar, the personal app, can write in the app with your own API key.

The sheet is in `scripts/apply-sheet.mjs`. Job Radar uses the same file.

## Advert reader

The Apply sheet gets the advert in one of two ways:

1. **Read the advert from its link.** A small Netlify function (`netlify/functions/advert.mjs`) opens the job page and returns the advert text. It uses the job's structured data when the page has it, and the page text otherwise. Sites that block automated readers, such as Indeed and LinkedIn, fail with a clear message.
2. **Add a screenshot.** Up to four images. They stay in memory and are never stored. On an iPhone the Share button sends the prompt and the images to Claude together. Elsewhere, paste the prompt into Claude and attach the images. Claude reads the advert from the image.

The function only opens known job sites at first (Reed, Adzuna, Indeed, Greenhouse, Lever, Ashby, Workable, SmartRecruiters, Workday). It follows at most three redirects, refuses private and local addresses, caps the size and time of each page, and never caches a result. Edit `ALLOWED_FIRST_HOPS` in `netlify/lib/advert.mjs` to change the list.

After the first deploy, check it works: open `/.netlify/functions/advert?url=` followed by a Reed job link. You should see `"ok":true`. If you see a 404, Netlify has not picked up the `functions` line in `netlify.toml`.

Test it with `node --test netlify/lib/advert.test.mjs`.

## Set up your own copy

1. Fork this repository, or copy the `sponsor-radar` folder and `.github/workflows/daily-sponsor-radar.yml` into a site you control.
2. Publish the site (Netlify, GitHub Pages or any static host). The app lives at `/sponsor-radar/`.
3. Get a free Reed key at reed.co.uk/developers. Optional second source: Adzuna at developer.adzuna.com.
4. In the repo, open Settings, Secrets and variables, Actions. Add:
   - `REED_API_KEY`
   - `ADZUNA_APP_ID` and `ADZUNA_APP_KEY` (optional)
   - `SPONSOR_NTFY_TOPIC` (optional, for a morning notification). Pick a long random name.
5. In the Actions tab, run Daily Sponsor Radar once. Check that `sponsor-radar/data/jobs.json` fills.
6. On an iPhone, open the page in Safari, tap Share, then Add to Home Screen.

## Before you charge for it

- **Job data licence.** Free Reed and Adzuna keys are usually for personal use. Read both sets of terms. Get commercial permission before you take money.
- **Immigration advice.** In the UK, giving immigration advice is regulated. The app says it is information only. Keep that wording on every sponsorship screen.
- **Visa thresholds.** The figures in `thresholds.json` are indicative and dated. The real threshold depends on the job. Keep them current.
- **Sponsor register.** It is published under the Open Government Licence. Credit the source.
- **Privacy.** The app stores nothing about users on a server. If you add accounts, alerts or payments, you will hold personal data and need a privacy notice.

## Design

Both apps share one design system. Sponsor Radar loads its shared parts from Job Radar: `../jobs/elements.css`, `../jobs/glass.css` and the modules in `../jobs/scripts/`. A fix there reaches both apps.

- **What is its own.** `styles.css` holds the colours, `theme.css` the daylight glass, the logo and the search form. `scripts/certificate.mjs` runs the logo and `scripts/picks.mjs` decides why a role is picked.
- **Logo.** A certificate with a seal. An amber line travels along its edge through the hour and reaches the seal at the end. The three dots on it are the pick in the middle of the row and its neighbours. Tap it to check for new roles.
- **Picks.** Up to eight a day, chosen from the person's own search: the strongest match, a likely sponsor (or the best starting pay if they do not need sponsorship), the newest, one close to home, one with some home working, an entry-level role, then the next strongest. A changed search brings new picks.
- **Colour.** 60% pale blue-grey, 30% navy, 10% magenta, which marks the main button only. Amber marks things at night. Text pairs meet WCAG AA contrast.
- **Night.** Deep green under a bright moon at the top right, with first light low on the left.
- **Light and dark.** Settings can follow the phone or fix one. The dark colours live in two blocks in `styles.css`. They must stay identical, and `scripts/design.test.mjs` checks it.
- **Motion.** Every movement needs `data-motion="on"`, so it stops when the phone asks for reduced motion. Settings can keep it on.
- **Tablets.** `../jobs/wide.css` serves both apps. Upright, cards sit two across. On its side, the menu joins the header and a second pane sits beside the list: the map, or the role being read.
- **Type.** Hanken Grotesk, self-hosted in `fonts/` under the SIL Open Font Licence.

## Employer job boards

Many licensed sponsors publish their own adverts on Greenhouse, Lever, Ashby, SmartRecruiters or Workable. Those boards are open JSON, so the daily job reads them directly. No middleman and no API key.

- `scripts/boards.mjs` looks for a board for every licensed sponsor it sees in Reed and Adzuna, plus a slice of the register that moves on each day. Recruitment agencies are skipped. It tries the employer's name as a board name. The short name alone ("monzo" for Monzo Bank) is only tried when the rest of the name is a word like Bank, Labs or Technologies.
- A board is kept only when it clearly belongs to the employer. On Greenhouse the board's company name has to match. On Lever and Ashby the employer's name has to appear, with a capital letter, in most adverts. The board also needs at least one UK advert, and when only the short name matched, one in the town the register gives for the employer. Two employers can never share a board.
- Boards found under earlier, looser rules are checked again once (the `rules` number in `data/boards.json`). Of the first 63, 27 failed the new checks and were dropped.
- What it finds is saved in `data/boards.json`, so a board is searched for once. A miss is retried after 30 days. `config.json` sets how many employers are tried each run (`probesPerRun`, `registerSlicePerRun`) and can list known boards under `seeds`, for example `{ "name": "Monzo Bank Limited", "ats": "greenhouse", "slug": "monzo" }`.
- Each day it reads every known board and keeps the UK adverts. They come with their full text, so the sponsorship wording is read straight away. They show as "Employer site".
- They go through the same title, age and pay rules as Reed and Adzuna adverts. A role older than `maxAgeDays` is dropped.
- It finds boards slowly at first, because the register is large. The count in the run log (`Employer boards: N known`) grows over the first weeks.
- SmartRecruiters lists adverts without their text. The job reads the UK list (up to 300 adverts per employer) and the full text of the 25 most recent from the last 30 days.
- Workable limits how often its board API can be called. If it answers "too many requests", Workable is paused for the rest of that run and tried again the next day. The run log says so.
- When a board service is added, employers missed before are tried again once (the `services` list in `data/boards.json`).
- Workday is not read. Each employer's Workday site has its own address, so there is no name to guess.

## Add a role by link

Indeed and LinkedIn do not let apps read their adverts. The plus button in the header lets you save a role from any site yourself.

1. In the Indeed or LinkedIn app, open the job, tap Share, then Copy link.
2. In this app, tap the plus button, then Paste the copied link.
3. A LinkedIn link fills in the job title and the employer. For other sites, type them in.
4. Tap Save to my tracker. The role appears in your Tracker as Saved, with a Home Office sponsor check on the employer.

- The check uses `data/register.bin`, a compact copy of the register that the daily job writes (about 480 KB). If it cannot be loaded, the role is saved with Sponsor unchecked.
- On Android, the app also appears in the Share menu. On iPhone you can send a link to the app with an address like `/sponsor-radar/?add=<link>`, from a Shortcut.
- The link and details stay on your phone. The Apply button works on saved roles as it does on any other. If the site blocks the advert reader, add a screenshot.

## Near me

The Today and All tabs have a Near me filter. It is one control that moves with the tab you are on, and it applies to both lists. Switch it on, allow location when the phone asks, then pick a distance from 5 to 250 miles.

- The list shows roles within that distance, nearest first. Each card shows how far away it is. Remote roles stay in when your search includes remote, and follow the nearby ones.
- Distance is a straight line from you to the place named in the advert. Roads are longer. Adverts name a town, a county or a postcode district, so treat it as good to a few miles.
- A role that names no place we can measure ("United Kingdom", or a place outside Great Britain and Northern Ireland) is hidden while the filter is on. The note under the filter says how many.
- Your position is rounded to about 1 km and kept only on your phone. It is never sent to the site, the feed or any service.
- On iPhone, if you said no to location, allow it in Settings, Privacy and Security, Location Services, Safari Websites.
- Coordinates for towns and postcode districts are in `data/places.json`. `scripts/build-places.py` rebuilds it from the ONS Postcode Directory and OS Open Names (Open Government Licence v3.0). Contains OS data, Royal Mail data and National Statistics data, all Crown copyright and database right.

## Limits

- Without a Reed or Adzuna key the workflow finds nothing.
- iPhone web apps cannot receive scheduled push alerts without a push server. The icon badge shows new roles when the app opens. ntfy gives a morning alert.
- "Not on register" means the legal name did not match the Home Office list. It does not prove the employer refuses sponsorship.
- The data file is public when the site is public. It holds job adverts only.

## Test

```
node --test sponsor-radar/scripts/test.mjs
```
