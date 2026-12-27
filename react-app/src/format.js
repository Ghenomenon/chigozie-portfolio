const number = options => {
  const format = new Intl.NumberFormat('en-GB', options);
  return value => format.format(value);
};

export const count = number({maximumFractionDigits: 0});
export const percent = number({
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
export const money = number({
  style: 'currency',
  currency: 'GBP',
  maximumFractionDigits: 0,
});
export const pence = number({style: 'currency', currency: 'GBP'});
const oneDecimal = number({
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
export const seconds = value => `${oneDecimal(value)} s`;
