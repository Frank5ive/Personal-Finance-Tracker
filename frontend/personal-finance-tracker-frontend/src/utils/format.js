export function formatMoney(amount, currency = "MWK") {
  try {
    const n = Number(amount ?? 0);
    // Whole amounts read cleaner without ".00"; fractional ones always show two decimals.
    const digits = Number.isInteger(n) ? 0 : 2;
    return new Intl.NumberFormat(undefined, { style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
  } catch {
    return `${currency} ${Number(amount ?? 0).toFixed(2)}`;
  }
}

// The year is omitted for dates in the current year.
export const formatDate = (d) => {
  const date = new Date(d);
  const sameYear = date.getUTCFullYear() === new Date().getUTCFullYear();
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }), timeZone: "UTC" });
};

export const toInputDate = (d = new Date()) => new Date(d).toISOString().slice(0, 10);

export const monthLabel = (key) =>
  new Date(`${key}-01T00:00:00Z`).toLocaleDateString(undefined, { month: "short", year: "numeric", timeZone: "UTC" });

export const currentMonth = () => new Date().toISOString().slice(0, 7);

// Bootstrap variant for a budget/goal progress percentage.
export const progressVariant = (pct) => (pct >= 100 ? "danger" : pct >= 80 ? "warning" : "success");

export const daysUntil = (d) => Math.ceil((new Date(d) - Date.now()) / 864e5);
