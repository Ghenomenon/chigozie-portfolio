import sales from '../../assets/pricing-data.json' with {type: 'json'};

const {rows, categories, assumptions} = sales;

export const categoryNames = Object.keys(categories).sort();
export const source = sales.source;

export const months = [...new Set(rows.map(([, month]) => month))].sort();

const monthLabel = new Intl.DateTimeFormat('en-GB', {
  month: 'long',
  timeZone: 'UTC',
});

// Same method as the pricing case study: revenue less product cost,
// payment fees and shipping. The cost rates are assumptions.
export function summarise(category, inMonths) {
  const total = {orders: 0, units: 0, revenue: 0, contribution: 0};
  for (const [name, month, orders, units, revenue] of rows) {
    if (category && name !== category) continue;
    if (inMonths && !inMonths.includes(month)) continue;
    const [feeRate, feePerOrder] =
      assumptions.payment[categories[name].payment];
    const cost =
      revenue * (assumptions.category[name] + feeRate) +
      orders * (feePerOrder + assumptions.fulfilment);
    total.orders += orders;
    total.units += units;
    total.revenue += revenue;
    total.contribution += revenue - cost;
  }
  return {
    ...total,
    averageOrder: total.revenue / total.orders,
    margin: total.contribution / total.revenue,
  };
}

export function revenueByMonth(category) {
  return months.map(month => ({
    month,
    label: monthLabel.format(new Date(`${month}-01T00:00:00Z`)),
    revenue: rows
      .filter(([name, m]) => m === month && (!category || name === category))
      .reduce((sum, row) => sum + row[4], 0),
  }));
}

export function compareCategories() {
  const store = summarise();
  return categoryNames
    .map(name => {
      const summary = summarise(name);
      return {
        id: name,
        name,
        ...summary,
        revenueShare: summary.revenue / store.revenue,
        contributionShare: summary.contribution / store.contribution,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);
}
