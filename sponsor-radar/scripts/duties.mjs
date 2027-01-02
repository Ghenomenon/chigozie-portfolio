// Reads what a job involves when its title does not say. "Administrator" can hide data, business or commercial analyst work,
// and a visa job code follows the duties, not the title. Runs in the daily fetch on the whole advert, and in the browser on older entries.

// [what to show, pattern, weak]. A weak sign is common in ordinary office adverts, so it never counts on its own.
const SIGNS = {
  'data analyst': [
    ['SQL', /\bsql\b/],
    ['Power BI or Tableau', /\b(power ?bi|tableau|looker|qlik\w*)\b/],
    ['dashboards', /\bdashboards?\b/],
    ['data analysis', /\bdata analysis\b|\b(analy[sz]\w+|interpret\w*|interrogat\w*)\b[^.;\n]{0,40}\b(data|trends?|figures|metrics|datasets?)\b/],
    ['advanced Excel', /\b(advanced|expert|intermediate)\b[^.;\n]{0,25}\bexcel\b|\b(pivot tables?|v-?lookups?|x-?lookups?|macros|vba)\b/],
    ['data quality', /\bdata (quality|accuracy|integrity|validation|cleansing|governance)\b/],
    ['Python', /\bpython\b/],
    ['regular reports', /\b(produc|creat|build|develop|prepar|generat|compil|deliver|run)\w*\b[^.;\n]{0,45}\b(reports?|reporting|management information)\b/, true],
    ['KPIs', /\bkpis?\b|\bkey performance indicators?\b/, true],
    ['insight', /\binsights?\b/, true],
  ],
  'business analyst': [
    ['gathering requirements', /\b(gather|elicit|captur|document|defin)\w*\b[^.;\n]{0,40}\brequirements\b/],
    ['process mapping', /\bprocess (mapping|maps|redesign|re-?engineering)\b/],
    ['user testing', /\buser stories\b|\buser acceptance\b|\buat\b/],
    ['gap or impact analysis', /\b(gap|impact|root cause|feasibility) analysis\b/],
    ['system changes', /\b(system|crm|erp) (implementation|migration|rollout)\b/],
    ['process improvement', /\bprocess improvements?\b|\bimprov\w*\b[^.;\n]{0,25}\bprocess(es)?\b/, true],
    ['stakeholders', /\bstakeholders?\b/, true],
  ],
  'commercial analyst': [
    ['forecasting', /\bforecast(s|ing)?\b/],
    ['sales analysis', /\bsales (data|performance|analysis|reports?|figures)\b/],
    ['market research', /\b(market|competitor) (research|analysis)\b/],
    ['cost or variance analysis', /\b(cost|variance|margin|pricing) analysis\b/],
    ['pricing', /\bpricing\b/, true],
    ['margins', /\b(profit|gross) margins?\b|\bprofitability\b/, true],
  ],
};

const OFFICE = /\b(admin|administrators?|administration|co-?ordinator|officer|executive|assistant|specialist|associate|controller|planner|secretary|clerk|advis[eo]r|receptionist|data entry|customer (service|support)|operations)\b/i;
const NOT_OFFICE = /\b(care|carer|support worker|health\w*|nurs\w*|medical|clinical|dental|teach\w*|nursery|kitchen|catering|chef|warehouse|driver|picker|packer|cleaner|security officer|retail|sales assistant|sales executive|store|shop|waiter|waitress|police|prison)\b/i;
export const isOfficeTitle = (title = '') => OFFICE.test(title) && !NOT_OFFICE.test(title);

// { as: 'data analyst', signs: [...] } when at least three signs are there and one is a firm one, or null.
export function findDuties(title, text) {
  if (!isOfficeTitle(title) || /\banalyst\b/i.test(title)) return null;
  const t = `${title}\n${text || ''}`.toLowerCase();
  const found = Object.entries(SIGNS).map(([as, list]) => ({ as, hits: list.filter(([, re]) => re.test(t)) }));
  const all = found.flatMap((f) => f.hits);
  if (all.length < 3) return null;
  const score = (f) => f.hits.reduce((n, h) => n + (h[2] ? 1 : 2), 0);
  const best = found.reduce((a, b) => (score(b) > score(a) ? b : a));
  if (!best.hits.some((h) => !h[2]) || best.hits.length < 2) return null;
  return { as: best.as, signs: best.hits.sort((a, b) => Boolean(a[2]) - Boolean(b[2])).slice(0, 4).map(([n]) => n) };
}
