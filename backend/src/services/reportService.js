const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const { round2 } = require("../utils/money");

const DAY = 86400000;

// Default period: the current calendar month so far.
function resolvePeriod({ startDate, endDate } = {}) {
  const now = new Date();
  const start = startDate || new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = endDate || now;
  return { start, end };
}

async function totals(userId, start, end) {
  const rows = await Transaction.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId), date: { $gte: start, $lte: end } } },
    { $group: { _id: "$type", total: { $sum: "$amount" } } },
  ]);
  const get = (t) => round2(rows.find((r) => r._id === t)?.total || 0);
  return { income: get("income"), expenses: get("expense") };
}

const pctChange = (now, before) => (before ? Math.round(((now - before) / before) * 1000) / 10 : null);

// Income/expense totals, savings rate, category breakdown, monthly trend, and comparison to the previous equal-length period.
async function buildSummary(userId, period) {
  const { start, end } = resolvePeriod(period);
  const span = end - start + 1;
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(start.getTime() - span);
  const uid = new mongoose.Types.ObjectId(userId);

  const [current, previous, byCategory, monthly] = await Promise.all([
    totals(userId, start, end),
    totals(userId, prevStart, prevEnd),
    Transaction.aggregate([
      { $match: { userId: uid, date: { $gte: start, $lte: end } } },
      { $group: { _id: { category: "$category", type: "$type" }, total: { $sum: "$amount" }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    Transaction.aggregate([
      { $match: { userId: uid, date: { $gte: new Date(end.getTime() - 365 * DAY), $lte: end } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$date" } }, income: { $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amount", 0] } }, expenses: { $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] } } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const net = round2(current.income - current.expenses);
  return {
    period: { startDate: start, endDate: end },
    income: current.income,
    expenses: current.expenses,
    net,
    savingsRate: current.income ? Math.round((net / current.income) * 1000) / 10 : null,
    changes: { income: pctChange(current.income, previous.income), expenses: pctChange(current.expenses, previous.expenses) },
    byCategory: byCategory.map((r) => ({ category: r._id.category, type: r._id.type, total: round2(r.total), count: r.count })),
    monthly: monthly.map((m) => ({ month: m._id, income: round2(m.income), expenses: round2(m.expenses) })),
  };
}

module.exports = { buildSummary, resolvePeriod };
