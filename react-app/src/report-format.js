const number = options => {
  const format = new Intl.NumberFormat('en-US', options);
  return value => format.format(value);
};
const usd = {style: 'currency', currency: 'USD'};

export const whole = number({maximumFractionDigits: 0});
export const dollars = number({...usd, maximumFractionDigits: 0});
export const compactDollars = number({
  ...usd,
  notation: 'compact',
  maximumFractionDigits: 1,
});
export const percent = number({
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
