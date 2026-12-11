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

export function formatMaeBadge(mae, { decimals = false } = {}) {
  const num = Number(mae);
  if (!Number.isFinite(num) || num <= 0) return '';
  return `±${formatINR(num, { decimals })} MAE`;
}

export function formatProjectedWithMae(projectedPrice, mae, { decimals = false } = {}) {
  const priceText = formatINR(projectedPrice, { decimals });
  const maeText = formatMaeBadge(mae, { decimals });
  return maeText ? `${priceText} (${maeText})` : priceText;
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

export function formatRelativeTime(input) {
  if (!input) return '—';
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '—';
  const diffMs = Date.now() - d.getTime();
  if (diffMs < 0) return formatDate(input, { day: '2-digit', month: 'short' });
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(input, { day: '2-digit', month: 'short' });
}

function escapeCsvCell(value) {
  const str = value == null ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(filename, rows = []) {
  if (!Array.isArray(rows) || rows.length === 0) return;
  const csv = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}