const mongoose = require("mongoose");
const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");
const Notification = require("../models/Notification");
const User = require("../models/User");
const { monthKey, monthRange } = require("../utils/dates");
const { round2 } = require("../utils/money");

// Total expense per category for one month.
async function spentByCategory(userId, month, category) {
  const { start, end } = monthRange(month);
  const match = { userId: new mongoose.Types.ObjectId(userId), type: "expense", date: { $gte: start, $lt: end } };
  if (category) match.category = category;
  const rows = await Transaction.aggregate([{ $match: match }, { $group: { _id: "$category", total: { $sum: "$amount" } } }]);
  return Object.fromEntries(rows.map((r) => [r._id, round2(r.total)]));
}

// After a new expense, raise a (once-per-month) alert at 80% and 100% of the budget.
async function checkBudget(userId, transaction) {
  if (transaction.type !== "expense") return;
  const budget = await Budget.findOne({ userId, category: transaction.category });
  if (!budget) return;
  const user = await User.findById(userId).select("notifications currency");
  if (!user || !user.notifications) return;

  const month = monthKey(new Date(transaction.date));
  const spent = (await spentByCategory(userId, month, transaction.category))[transaction.category] || 0;
  const pct = (spent / budget.limit) * 100;
  const level = pct >= 100 ? 100 : pct >= 80 ? 80 : 0;
  if (!level) return;

  try {
    await Notification.create({
      userId,
      type: "alert",
      key: `budget:${budget.category}:${month}:${level}`,
      title: level === 100 ? `${budget.category} budget exceeded` : `${budget.category} budget at ${Math.floor(pct)}%`,
      message: `You have spent ${user.currency} ${spent.toLocaleString()} of ${user.currency} ${budget.limit.toLocaleString()} for ${month}.`,
    });
  } catch (err) {
    if (err.code !== 11000) throw err; // already alerted for this threshold
  }
}

module.exports = { spentByCategory, checkBudget };
