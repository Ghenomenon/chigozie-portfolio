import data from '../../assets/stockroom-data.json' with {type: 'json'};

export const categories = data.categories;
export const zones = data.zones;

// Same measures as assets/stockroom.js on the warehouse case study.
export const items = data.rows.map(
  ([id, category, zone, stock, target, holdCost, stockouts, pickSeconds, popularity]) => ({
    id,
    category: categories[category],
    zone: zones[zone],
    stock,
    target,
    holdCost,
    stockouts,
    pickSeconds,
    popularity,
    holding: stock * holdCost,
    excess: Math.max(stock - target, 0) * holdCost,
  }),
);

export const views = {
  all: () => true,
  review: item => item.excess > 0 && item.stockouts === 0,
  stockout: item => item.stockouts > 0,
};

export function filterItems({query, category, zone, view}) {
  const term = query.trim().toLowerCase();
  return items.filter(
    item =>
      views[view](item) &&
      (!category || item.category === category) &&
      (!zone || item.zone === zone) &&
      item.id.toLowerCase().includes(term),
  );
}

export function summarise(rows) {
  const total = key => rows.reduce((sum, row) => sum + row[key], 0);
  const holding = total('holding');
  return {
    count: rows.length,
    stockoutShare: rows.filter(row => row.stockouts > 0).length / rows.length,
    excessShare: holding ? total('excess') / holding : 0,
    pickSeconds: total('pickSeconds') / rows.length,
  };
}
