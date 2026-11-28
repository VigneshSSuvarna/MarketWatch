const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(value, { decimals = false } = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '₹0';
  return decimals ? inrDecimalFormatter.format(num) : inrFormatter.format(num);
}

export function formatDeltaPercent(delta) {
  const num = Number(delta);
  if (!Number.isFinite(num) || num === 0) return '0.00%';
  const sign = num > 0 ? '+' : '';
  return `${sign}${num.toFixed(2)}%`;
}

export function formatDate(input, options = { day: '2-digit', month: 'short', year: 'numeric' }) {
  if (!input) return '—';
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', options).format(d);
}