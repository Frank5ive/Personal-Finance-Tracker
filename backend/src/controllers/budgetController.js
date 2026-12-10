const Budget = require("../models/Budget");
const Category = require("../models/Category");
const { spentByCategory } = require("../services/budgetAlerts");
const { monthKey } = require("../utils/dates");
const { round2 } = require("../utils/money");
const { HttpError } = require("../utils/httpError");

// Budgets for a month with spent / remaining / percent used.
exports.list = async (req, res) => {
  const month = req.valid.query.month || monthKey(new Date());
  const [budgets, spent] = await Promise.all([
    Budget.find({ userId: req.user.id }).sort({ category: 1 }),
    spentByCategory(req.user.id, month),
  ]);
  const items = budgets.map((b) => {
    const used = spent[b.category] || 0;
    return { ...b.toJSON(), spent: used, remaining: round2(b.limit - used), percent: Math.round((used / b.limit) * 100) };
  });
  res.json({ month, items });
};

// Create or update the budget for a category.
exports.upsert = async (req, res) => {
  const { category, limit } = req.valid.body;
  if (!(await Category.exists({ userId: req.user.id, name: category, type: "expense" }))) {
    throw new HttpError(400, "Budgets can only be set on an existing expense category");
  }
  const budget = await Budget.findOneAndUpdate(
    { userId: req.user.id, category },
    { limit },
    { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.status(201).json(budget);
};

exports.remove = async (req, res) => {
  const result = await Budget.deleteOne({ _id: req.valid.params.id, userId: req.user.id });
  if (!result.deletedCount) throw new HttpError(404, "Budget not found");
  res.json({ message: "Budget deleted" });
};
