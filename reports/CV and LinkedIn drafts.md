# CV and LinkedIn drafts

Nothing here is applied. Approve or edit each line. Then I update `cv.html`, regenerate the PDF and copy the same text into `jobs/cv.md`.

## Part 1. CV changes for approval

### Why change anything
- The fulfilment study says no baseline or counts are published. The CV says "relative to the pre-change baseline". Those two claims clash.
- The fix is to call these reported figures from branch tracking. It keeps the numbers and the honesty.

### Profile sentence

Now:
- "...used route and delivery analysis to lift on-time delivery by 12% and cut logistics costs by 8%."

Proposed:
- "...and used route and delivery analysis. Branch tracking showed 12% higher on-time delivery and 8% lower logistics costs."

### Experience bullets at P.N. Igweh Merchants

Now:
- Reduced stock discrepancies by 15% relative to the pre-change baseline by introducing regular inventory reconciliation
- Increased orders processed per day by 10% through changes to the picking and dispatch workflow
- Improved the on-time delivery rate by 12% relative to the baseline and cut logistics costs by 8% through route and delivery analysis

Proposed:
- Reduced stock discrepancies by 15% (relative change in branch tracking) by introducing regular inventory reconciliation
- Increased orders processed per day by 10% (relative change in branch tracking) through changes to the picking and dispatch workflow
- Raised the on-time delivery rate by 12% and cut logistics costs by 8% (relative changes in branch tracking) through route and delivery analysis

### Optional new project line
- Sponsor Radar and Job Radar. Built two phone apps fed by daily GitHub Actions jobs. They search Reed and Adzuna, score each advert and check employers against the Home Office sponsor register.
- Caution: the sponsor register check can lead a reader to guess that you need visa sponsorship. Your CV says UK right to work. Keep or drop this line on that basis.

### Things I found that need your answer
- `jobs/cv.md` is older than the public CV. It says "10% faster order fulfilment". The public CV says "orders processed per day by 10%". The public CV is the accurate one.
- `jobs/cv.md` says you graduated in June 2024. The public CV says Oct 2023 to Jun 2025. Which is right?
- `jobs/cv.md` says Country Style Foods from 2024. The public CV says Jun 2025. Which is right?
- LinkedIn URL: `linkedin.com/in/chigozie-nkwopara` or `linkedin.com/in/chigozie-nkwopara-52000469`?

## Part 2. LinkedIn drafts

Every figure comes from your case studies. Check each one before you post.

### Headline
Business and Commercial Analyst | Power BI, SQL, Python | Reporting and MI | Newcastle upon Tyne

### About
I am a business and commercial analyst with nearly four years of operational analytics in logistics and an MSc in Business Analytics from Northumbria University, with Commendation.

I build clear reports that show what to do next. My case studies cover pricing and margin, healthcare follow-up, delivery performance and inventory. Each one states its data source, its assumptions and its limits.

I work in Power BI, DAX, SQL, Python and Excel. I also write requirements, map processes and define acceptance checks.

I am open to UK Business, Commercial, Reporting and MI and Data and BI Analyst roles. I also build fixed-price reporting dashboards for small businesses.

Portfolio: chigozie-nkwopara.netlify.app

### Post 1. Readmissions
Who should get a follow-up call after leaving hospital?

I used public data on 69,987 diabetes patients to test one idea. A small team can only call so many people. Who should they call first?

What I found:
- A risk model reaches 37% of 30-day readmissions by following up the highest-risk 20% of patients.
- The model is weak. Its test AUC is 0.65.
- It flagged African American patients less often than white patients, even though their readmission rates were the same, at 9.1%.

So I wrote a quarterly fairness check into the requirements.

A weak model can still help plan capacity. It should not make clinical decisions.

How do you report a model that helps but is not strong?

Full case study: chigozie-nkwopara.netlify.app/readmissions-case-study

### Post 2. Pricing and cost
Which products make an online shop its money?

I built a SQL cost model over 240 orders from a public sample.

Electronics brings 43% of revenue. It brings 28% of contribution. A 5% electronics discount cuts its contribution by about 30%.

The dataset has no cost data. So I stated every cost assumption and tested them across 10,000 scenarios. The electronics finding held in 99.9% of them.

Before you cut a price, do you know what the item costs to sell?

You can test discount and shipping changes yourself in the scenario explorer. All money figures are in US dollars.

chigozie-nkwopara.netlify.app/pricing-cost-case-study

### Post 3. USAID deliveries
Where are late deliveries concentrated?

I looked at 10,324 USAID health-commodity shipments across 43 countries.

Shipments from regional distribution centres with no defined Incoterm were late 17.2% of the time. Direct vendor deliveries were late 5.3% of the time.

I also found two data faults. They distorted freight-cost averages by 30 to 40%. One doubled the row count in Power Query.

The first job in any analysis is to check the data.

What data fault has cost you the most time?

chigozie-nkwopara.netlify.app/usaid-case-study

### Posting plan
- Post 1 this week, post 2 next week, post 3 the week after.
- Reply to every comment within a day.
- Put the case study link in the first comment if you prefer. Some people find that reaches more readers.
- I have no voice profile for you. Read each draft aloud and change anything that does not sound like you.
