// "YYYY-MM" for a Date (UTC).
const monthKey = (d) => d.toISOString().slice(0, 7);

// [start, end) UTC bounds of a "YYYY-MM" month.
function monthRange(key) {
  const [y, m] = key.split("-").map(Number);
  return { start: new Date(Date.UTC(y, m - 1, 1)), end: new Date(Date.UTC(y, m, 1)) };
}

module.exports = { monthKey, monthRange };
