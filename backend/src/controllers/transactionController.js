const Transaction = require("../models/Transaction");
const { checkBudget } = require("../services/budgetAlerts");
const { HttpError } = require("../utils/httpError");

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

exports.list = async (req, res) => {
  const { page, limit, type, category, search, startDate, endDate, sort, order } = req.valid.query;
  const filter = { userId: req.user.id };
  if (type) filter.type = type;
  if (category) filter.category = category;
  if (search) filter.description = { $regex: escapeRegex(search), $options: "i" };
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = startDate;
    if (endDate) filter.date.$lte = endDate;
  }

  const dir = order === "asc" ? 1 : -1;
  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .sort({ [sort]: dir, _id: dir })
      .skip((page - 1) * limit)
      .limit(limit),
    Transaction.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
};

exports.add = async (req, res) => {
  const transaction = await Transaction.create({ ...req.valid.body, userId: req.user.id });
  await checkBudget(req.user.id, transaction);
  res.status(201).json(transaction);
};

exports.update = async (req, res) => {
  const transaction = await Transaction.findOneAndUpdate(
    { _id: req.valid.params.id, userId: req.user.id },
    req.valid.body,
    { returnDocument: "after", runValidators: true }
  );
  if (!transaction) throw new HttpError(404, "Transaction not found");
  await checkBudget(req.user.id, transaction);
  res.json(transaction);
};

exports.remove = async (req, res) => {
  const result = await Transaction.deleteOne({ _id: req.valid.params.id, userId: req.user.id });
  if (!result.deletedCount) throw new HttpError(404, "Transaction not found");
  res.json({ message: "Transaction deleted successfully" });
};
