const Category = require("../models/Category");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");
const { HttpError } = require("../utils/httpError");

exports.list = async (req, res) => {
  res.json(await Category.find({ userId: req.user.id }).sort({ type: 1, name: 1 }));
};

exports.add = async (req, res) => {
  res.status(201).json(await Category.create({ ...req.valid.body, userId: req.user.id }));
};

// Renaming also renames the category on existing transactions and budgets.
exports.update = async (req, res) => {
  const category = await Category.findOne({ _id: req.valid.params.id, userId: req.user.id });
  if (!category) throw new HttpError(404, "Category not found");

  const oldName = category.name;
  const { name, type } = req.valid.body;
  if (type !== category.type && (await Transaction.exists({ userId: req.user.id, category: oldName }))) {
    throw new HttpError(409, "Cannot change the type of a category that has transactions");
  }
  category.set({ name, type });
  await category.save();

  if (name !== oldName) {
    await Transaction.updateMany({ userId: req.user.id, category: oldName, type }, { category: name });
    await Budget.updateMany({ userId: req.user.id, category: oldName }, { category: name });
  }
  res.json(category);
};

exports.remove = async (req, res) => {
  const category = await Category.findOne({ _id: req.valid.params.id, userId: req.user.id });
  if (!category) throw new HttpError(404, "Category not found");
  if (await Transaction.exists({ userId: req.user.id, category: category.name, type: category.type })) {
    throw new HttpError(409, "This category has transactions. Move or delete them first.");
  }
  await Budget.deleteOne({ userId: req.user.id, category: category.name });
  await category.deleteOne();
  res.json({ message: "Category deleted successfully" });
};
