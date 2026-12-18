const isEmpty = (v) => v === null || v === undefined || String(v).trim() === '';

export function formatValue(v) {
  return isEmpty(v) ? 'N/A' : String(v);
}

export function formatNumber(v) {
  if (isEmpty(v) || isNaN(Number(v))) return 'N/A';
  return Number(v).toLocaleString('en-PH');
}

export function formatPeso(v) {
  if (isEmpty(v) || isNaN(Number(v))) return 'N/A';
  return '₱' + Number(v).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// Values from the sheet may be fractions (0.85) or whole percentages (85 or "85%").
// Values of 1 or below are treated as fractions.
export function formatPercent(v) {
  if (isEmpty(v)) return 'N/A';
  const n = Number(String(v).replace('%', '').trim());
  if (isNaN(n)) return String(v);
  const pct = n <= 1 && String(v).indexOf('%') === -1 ? n * 100 : n;
  return `${Number(pct.toFixed(2))}%`;
}

export function formatDate(v) {
  if (isEmpty(v)) return 'N/A';
  const d = new Date(String(v).length === 10 ? `${v}T00:00:00` : v);
  if (isNaN(d.getTime())) return String(v);
  return d.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: '2-digit' });
}
