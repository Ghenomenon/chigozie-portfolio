import {categoryNames, compareCategories, months, summarise} from './sales.js';

const label = (month, width) =>
  new Intl.DateTimeFormat('en-GB', {month: width, timeZone: 'UTC'}).format(
    new Date(`${month}-01T00:00:00Z`),
  );

// The case study tests product costs 10 points above and below the assumption.
const COST_RANGE = 0.1;
const FIRST_QUARTER = months.slice(0, 3);
const SECOND_QUARTER = months.slice(3, 6);

// Fixed by category so a filter never changes a category's color.
const LOOK = {
  Electronics: {short: 'Electronics', color: 'blue', ink: 'light'},
  'Home Appliances': {short: 'Appliances', color: 'orange', ink: 'dark'},
  Sports: {short: 'Sports', color: 'teal', ink: 'light'},
  Clothing: {short: 'Clothing', color: 'purple', ink: 'light'},
  'Beauty Products': {short: 'Beauty', color: 'green', ink: 'light'},
  Books: {short: 'Books', color: 'pink', ink: 'light'},
};

export const dataColor = name => `var(--color-data-categorical-${name})`;
// Dark mode uses lighter fills, so every tile takes dark text there.
export const tileInk = name =>
  LOOK[name].ink === 'dark' ? '#10131a' : 'light-dark(#ffffff, #10131a)';

export const comparison = compareCategories().map(c => ({
  ...c,
  short: LOOK[c.name].short,
  color: dataColor(LOOK[c.name].color),
}));

export function monthly(category) {
  return months.map(month => {
    const total = summarise(category, [month]);
    return {
      ...total,
      month,
      label: label(month, 'long'),
      short: label(month, 'short'),
      low: total.contribution - COST_RANGE * total.revenue,
      high: total.contribution + COST_RANGE * total.revenue,
    };
  });
}

export function quarterChange(category) {
  const before = summarise(category, FIRST_QUARTER);
  const after = summarise(category, SECOND_QUARTER);
  const change = key => after[key] / before[key] - 1;
  return {
    revenue: change('revenue'),
    units: change('units'),
    averageOrder: change('averageOrder'),
    marginPoints: (after.margin - before.margin) * 100,
  };
}

export const heatRows = comparison.map(c => ({
  ...c,
  cells: monthly(c.name),
}));

export {categoryNames, months, summarise};
