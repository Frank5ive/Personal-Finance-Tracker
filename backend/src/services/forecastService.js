const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const { monthKey } = require("../utils/dates");
const { round2 } = require("../utils/money");

// Personal finance data is short and noisy, so we deliberately use simple, explainable methods on
// monthly totals instead of heavy time-series models:
//   3-5 months of history  -> average of the last 3 months
//   6+ months of history   -> damped-trend exponential smoothing (Holt)
// Both come with an 80% range derived from how far past months deviated.
const MIN_MONTHS = 3;
const Z80 = 1.2816;
const ALPHA = 0.5; // level smoothing
const BETA = 0.2; // trend smoothing
const PHI = 0.9; // trend damping: trends fade instead of growing forever

const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const stdDev = (a) => (a.length < 2 ? 0 : Math.sqrt(a.reduce((s, x) => s + (x - mean(a)) ** 2, 0) / (a.length - 1)));

function addMonths(key, n) {
  const [y, m] = key.split("-").map(Number);
  return monthKey(new Date(Date.UTC(y, m - 1 + n, 1)));
}

// Inclusive list of "YYYY-MM" keys.
function monthsBetween(from, to) {
  const out = [];
  for (let k = from; k <= to; k = addMonths(k, 1)) out.push(k);
  return out;
}

const point = (value, spread) => ({
  value: round2(Math.max(0, value)),
  low: round2(Math.max(0, value - spread)),
  high: round2(Math.max(0, value + spread)),
});

// Forecast the next `steps` values of a monthly series. Returns null when there is too little history.
function forecastSeries(values, steps = 1) {
  const n = values.length;
  if (n < MIN_MONTHS) return null;

  if (n < 6) {
    const recent = values.slice(-3);
    const m = mean(recent);
    const spread = Z80 * stdDev(recent) * Math.sqrt(1 + 1 / recent.length);
    return { method: "average", points: Array.from({ length: steps }, () => point(m, spread)) };
  }

  let level = values[0];
  let trend = values[1] - values[0];
  const errors = [];
  for (let t = 1; t < n; t++) {
    const predicted = level + PHI * trend;
    errors.push(values[t] - predicted);
    const nextLevel = ALPHA * values[t] + (1 - ALPHA) * predicted;
    trend = BETA * (nextLevel - level) + (1 - BETA) * PHI * trend;
    level = nextLevel;
  }
  const rmse = Math.sqrt(mean(errors.map((e) => e * e)));

  const points = [];
  let damp = 0;
  for (let h = 1; h <= steps; h++) {
    damp += PHI ** h;
    points.push(point(level + trend * damp, Z80 * rmse * Math.sqrt(h)));
  }
  return { method: "damped-trend", points };
}

// rows: [{ month: "YYYY-MM", type, category, total }] covering COMPLETE months only.
// The forecast starts at the current month (a full-month expectation), then continues forward.
function forecastFromRows(rows, now = new Date(), months = 3) {
  const current = monthKey(now);
  const lastComplete = addMonths(current, -1);
  const history = [];
  const base = { sufficient: false, monthsOfHistory: 0, minMonths: MIN_MONTHS, method: null, currentMonth: current, history, forecast: [], categories: [] };
  if (!rows.length) return base;

  const first = rows.reduce((min, r) => (r.month < min ? r.month : min), rows[0].month);
  const range = monthsBetween(first, lastComplete);
  base.monthsOfHistory = range.length;

  // Months with no activity count as zero, not as missing.
  const totals = (filter) => range.map((m) => round2(rows.filter((r) => r.month === m && filter(r)).reduce((s, r) => s + r.total, 0)));
  const income = totals((r) => r.type === "income");
  const expenses = totals((r) => r.type === "expense");
  range.forEach((month, i) => history.push({ month, income: income[i], expenses: expenses[i] }));

  const inc = forecastSeries(income, months);
  const exp = forecastSeries(expenses, months);
  if (!inc || !exp) return base;

  const forecast = inc.points.map((_, i) => ({
    month: addMonths(current, i),
    income: inc.points[i],
    expenses: exp.points[i],
    // Conservative range: worst case pairs low income with high expenses.
    net: {
      value: round2(inc.points[i].value - exp.points[i].value),
      low: round2(inc.points[i].low - exp.points[i].high),
      high: round2(inc.points[i].high - exp.points[i].low),
    },
  }));

  const categories = [...new Set(rows.filter((r) => r.type === "expense").map((r) => r.category))]
    .map((category) => {
      const series = range.map((m) => round2(rows.filter((r) => r.month === m && r.type === "expense" && r.category === category).reduce((s, r) => s + r.total, 0)));
      const f = forecastSeries(series, 1);
      return { category, ...f.points[0], average: round2(mean(series.slice(-3))) };
    })
    .sort((a, b) => b.value - a.value);

  return { ...base, sufficient: true, method: exp.method, forecast, categories };
}

// Load up to 12 complete months of totals and forecast from them.
async function buildForecast(userId, { months = 3, now = new Date() } = {}) {
  const current = monthKey(now);
  const start = new Date(`${addMonths(current, -12)}-01T00:00:00Z`);
  const end = new Date(`${current}-01T00:00:00Z`);
  const rows = await Transaction.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId), date: { $gte: start, $lt: end } } },
    { $group: { _id: { month: { $dateToString: { format: "%Y-%m", date: "$date" } }, type: "$type", category: "$category" }, total: { $sum: "$amount" } } },
  ]);
  return forecastFromRows(rows.map((r) => ({ ...r._id, total: r.total })), now, months);
}

// Expected spend by the end of the current month for one category.
// With enough history: the larger of what's already spent and the typical month.
// Otherwise: today's pace carried to month end (only once a week of data exists).
function projectCategory({ spent, categoryForecast, now = new Date() }) {
  if (categoryForecast) return round2(Math.max(spent, categoryForecast.value));
  const day = now.getUTCDate();
  const days = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
  return round2(day >= 7 ? (spent / day) * days : spent);
}

module.exports = { forecastSeries, forecastFromRows, buildForecast, projectCategory, addMonths, monthsBetween, MIN_MONTHS };
